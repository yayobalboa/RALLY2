import {CONFIG,isConfigured} from "../config.js";

import {cacheFeed,restoreFeed,cacheAccess,restoreAccess,clearAccess} from "./offline.js";

const KINDS=["players","groups","tournaments","rounds","matches"];
const KEY="rally2-demo-v1";
const uuid=()=>crypto.randomUUID();
const EMPTY=()=>({players:[],groups:[],tournaments:[],rounds:[],matches:[]});
const localDate=()=>new Date().toLocaleDateString("en-CA");

function exampleData(){
  const ids=["roberto","joe","chino","yair","jaime","yusuke"].map(n=>"demo-"+n);
  const names=["Roberto","Joe","Chino","Yair","Jaime","Yusuke"];
  const groupId="demo-amigos",tournamentId="demo-torneo";
  const players=names.map((name,i)=>({id:ids[i],name,active:true}));
  const groups=[{id:groupId,name:"La reta de los amigos",memberIds:ids,organizers:[],active:true}];
  const tournaments=[{id:tournamentId,name:"Americano inaugural",date:localDate(),groupId,
    playerIds:ids,courts:1,format:"firstTo",target:3,minutes:15,tier:"social",generationMode:"variety",priority:"balanced",status:"finished",createdAt:new Date().toISOString()}];
  const samples=[[[0,2],[1,5],3,2],[[1,4],[2,3],3,0],[[0,4],[2,5],3,1],[[0,1],[3,5],3,2],[[1,3],[2,4],3,1],[[0,5],[3,4],3,2]];
  const rounds=[],matches=[];
  samples.forEach(([a,b,scoreA,scoreB],i)=>{
    const roundId="demo-round-"+(i+1),active=[...a,...b];
    rounds.push({id:roundId,number:i+1,tournamentId,rests:ids.filter((_,j)=>!active.includes(j))});
    matches.push({id:"demo-match-"+(i+1),tournamentId,roundId,roundNumber:i+1,court:1,
      teamA:a.map(j=>ids[j]),teamB:b.map(j=>ids[j]),scoreA,scoreB});
  });
  return {players,groups,tournaments,rounds,matches};
}

export class PadelStore {
  constructor(){
    this.demo=!isConfigured();this.data=EMPTY();this.session=null;this.revision=-1;
    this.client=null;this.authSession=null;this.pendingRefresh=null;this.realtimeConnected=false;
  }
  async initialize(){
    if(this.demo){
      try{this.data=JSON.parse(localStorage.getItem(KEY))||exampleData();}catch{this.data=exampleData();}
      this.session={owner:true,canEdit:true,email:"demo@local",groupIds:this.data.groups.map(g=>g.id)};
      return this.data;
    }
    let createClient;
    try{({createClient}=await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm"));}
    catch(error){if(typeof navigator!=="undefined"&&!navigator.onLine&&restoreFeed(this))return this.data;throw error;}
    this.client=createClient(CONFIG.supabaseUrl,CONFIG.supabaseKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:"pkce",storageKey:"rally2-auth-"+new URL(CONFIG.supabaseUrl).hostname}});
    const restore=async()=>{
      const {data,error}=await this.client.auth.getSession();
      if(error){console.warn("RALLY: sesión no restaurada",error.message);return;}
      this.authSession=data.session;
      if(this.authSession){if(!navigator.onLine)restoreAccess(this);else await this.refreshAccess().catch(e=>console.warn("RALLY: permisos pendientes",e.message));}
    };
    await Promise.all([this.refresh().catch(e=>{if(!restoreFeed(this))throw e;}),restore()]);
    this.client.auth.onAuthStateChange((event,session)=>{
      const changed=this.authSession?.user?.id!==session?.user?.id;
      this.authSession=session;
      if(event==="SIGNED_OUT"){this.session=null;clearAccess();this.onAccessChange?.();}
      else if(session&&(changed||!this.session))setTimeout(()=>this.refreshAccess().then(()=>this.onAccessChange?.()).catch(console.warn),0);
    });
    return this.data;
  }
  async refreshAccess(){
    if(this.demo)return this.session;
    if(!this.authSession){this.session=null;return null;}
    if(typeof navigator!=="undefined"&&!navigator.onLine){restoreAccess(this);return this.session;}
    try{const r=await this.call("session",{});this.session=r.value;if(this.session?.canEdit)cacheAccess(this);else clearAccess();return this.session;}
    catch(e){this.session=null;throw e;}
  }
  async login(){
    if(this.demo)return this.session;
    const {error}=await this.client.auth.signInWithOAuth({provider:"google",options:{redirectTo:CONFIG.redirectUrl}});
    if(error)throw new Error(error.message);
  }
  async logout(){
    if(this.client){const {error}=await this.client.auth.signOut({scope:"local"});if(error)throw new Error(error.message);}
    this.authSession=null;this.session=null;clearAccess();
  }
  photoRecord(kind,p){
    if(kind!=="players"||!p)return p;
    const result={...p,photoData:""};
    if(p.photoAvailable===true&&p.showPhoto===true){
      const url=new URL(CONFIG.supabaseUrl.replace(/\/$/,"")+"/functions/v1/rally-api");
      url.searchParams.set("photo",p.id);url.searchParams.set("v",p.photoVersion||"");result.photoData=url.href;
    }
    return result;
  }
  async refresh(){
    if(this.demo)return this.data;
    if(this.pendingRefresh)return this.pendingRefresh;
    this.pendingRefresh=(async()=>{
      const {data,error}=await this.client.rpc("rally_feed");
      if(error)throw new Error("No se pudo leer RALLY: "+error.message);
      return this.acceptFeed(data);
    })().finally(()=>{this.pendingRefresh=null;});
    return this.pendingRefresh;
  }
  acceptFeed(feed){
    if(!feed||!Number.isSafeInteger(Number(feed.revision))||!KINDS.every(k=>Array.isArray(feed.data?.[k])))throw new Error("Respuesta inválida de RALLY.");
    const revision=Number(feed.revision);
    if(revision<this.revision)return this.data;
    this.data=Object.fromEntries(KINDS.map(k=>[k,feed.data[k].map(p=>this.photoRecord(k,p))]));this.revision=revision;cacheFeed(this);return this.data;
  }
  async applyDelta(reply){
    const revision=Number(reply.revision);
    if(!Number.isSafeInteger(revision)||!Array.isArray(reply.changes))throw new Error("Respuesta de escritura inválida.");
    if(revision<=this.revision)return;
    if(revision!==this.revision+1){await this.refresh();return;}
    const next={...this.data};
    for(const c of reply.changes){
      if(!KINDS.includes(c.kind)||typeof c.id!=="string"||(c.body!==null&&c.body?.id!==c.id))throw new Error("Cambio inválido.");
      const rows=next[c.kind].filter(x=>x.id!==c.id);
      if(c.body!==null)rows.push(this.photoRecord(c.kind,c.body));
      next[c.kind]=rows;
    }
    this.data=next;this.revision=revision;cacheFeed(this);
  }
  startRealtime(onChange){
    if(this.demo||!this.client||this.channel)return;
    this.channel=this.client.channel("rally-revision").on("postgres_changes",{event:"UPDATE",schema:"public",table:"rally_revision",filter:"id=eq.1"},event=>{
      if(Number(event.new?.revision)>this.revision)onChange();
    }).subscribe(status=>{this.realtimeConnected=status==="SUBSCRIBED";if(this.realtimeConnected)onChange();});
  }
  async call(action,payload,personal=false){
    if(this.demo){
      if(action==="joinRegistration"){
        const player=this.mockProfile("getMyProfile",payload),t=this.data.tournaments.find(t=>t.id===payload.tournamentId),g=this.data.groups.find(g=>g.id===t?.groupId);
        if(!t||t.status!=="registration"||!g?.memberIds.includes(player.id))throw new Error("Inscripción no disponible.");
        t.playerIds=t.playerIds.filter(id=>id!==player.id);if(payload.join)t.playerIds.push(player.id);localStorage.setItem(KEY,JSON.stringify(this.data));return {value:t,revision:this.revision,changes:[]};
      }
      if(action==="auditHistory")return {value:[]};
      if(action==="exportBackup")return {value:{version:"2.1-demo",data:this.data}};
    }
    if(!this.client)throw new Error("RALLY aún no está conectado.");
    const headers={"apikey":CONFIG.supabaseKey,"Content-Type":"application/json"};
    if(!personal){
      const {data,error}=await this.client.auth.getSession();
      if(error||!data.session?.access_token)throw new Error("Inicia sesión con Google.");
      headers.Authorization="Bearer "+data.session.access_token;
    }
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),action==="importLegacy"?120000:25000);
    try{
      const response=await fetch(CONFIG.supabaseUrl.replace(/\/$/,"")+"/functions/v1/rally-api",{method:"POST",headers,body:JSON.stringify({action,payload,expectedRevision:this.revision}),signal:controller.signal,credentials:"omit"});
      let result;try{result=await response.json();}catch{throw new Error("El servidor devolvió una respuesta no válida (HTTP "+response.status+").");}
      if(!response.ok||!result?.ok){const e=new Error(result?.error||result?.message||"Operación rechazada (HTTP "+response.status+").");e.status=response.status;throw e;}
      return result;
    }catch(e){if(e.name==="AbortError")throw new Error("No se confirmó la operación. Actualiza y comprueba los datos antes de repetirla.");throw e;}
    finally{clearTimeout(timer);}
  }
  async write(action,payload){
    if(this.demo){const result=this.mockWrite(action,payload);localStorage.setItem(KEY,JSON.stringify(this.data));return result;}
    if(!this.session?.canEdit)throw new Error("Inicia sesión como propietario u organizador.");
    if(this.pendingRefresh)await this.pendingRefresh.catch(()=>{});
    let reply;
    try{reply=await this.call(action,payload);}
    catch(e){if(e.status===409)await this.refresh().catch(()=>{});if(e.status===401||e.status===403)await this.refreshAccess().catch(()=>{});throw e;}
    try{await this.applyDelta(reply);}catch(e){console.warn(e);throw new Error("El servidor confirmó el cambio, pero no se pudo actualizar la vista. Recarga antes de repetirlo.");}
    return reply.value;
  }
  async readPersonalProfile(playerId,accessToken){
    if(this.demo)return this.mockProfile("getMyProfile",{playerId,accessToken});
    return (await this.call("getMyProfile",{playerId,accessToken},true)).value;
  }
  async savePersonalProfile(playerId,accessToken,changes){
    const payload={playerId,accessToken,...changes};
    if(this.demo){const result=this.mockProfile("saveMyProfile",payload);localStorage.setItem(KEY,JSON.stringify(this.data));return result;}
    const reply=await this.call("saveMyProfile",payload,true);
    await this.applyDelta(reply).catch(e=>console.warn("Perfil guardado; sincronización pendiente",e));
    return reply.value;
  }

  mockWrite(action,p){
    const data=this.data,find=(collection,id)=>data[collection].find(x=>x.id===id);
    if(action==="createGroup"){
      const group={id:uuid(),name:p.name,memberIds:[],organizers:[],active:true};data.groups.push(group);return group;
    }
    if(action==="updateGroup"){
      const g=find("groups",p.id);Object.assign(g,p);return g;
    }
    if(action==="setOrganizer"){
      const g=find("groups",p.groupId);
      g.organizers=g.organizers.filter(e=>e!==p.email);
      if(p.grant)g.organizers.push(p.email);
      return {groupId:g.id,organizers:g.organizers};
    }
    if(action==="createPlayer"){
      const player={id:uuid(),name:p.name,active:true,age:null,photoData:"",showPhoto:false,showAge:false,createdAt:new Date().toISOString()};
      data.players.push(player);
      if(p.groupId){const group=find("groups",p.groupId);if(group)group.memberIds.push(player.id);}
      return player;
    }
    if(action==="createProfileLink"){
      const player=find("players",p.playerId);
      const accessToken=Array.from(crypto.getRandomValues(new Uint8Array(32)),byte=>byte.toString(16).padStart(2,"0")).join("");
      player.profileToken=accessToken; // Solo en la demostración local, nunca en Google Sheets.
      return {playerId:player.id,accessToken};
    }
    if(action==="updatePlayer"){
      const player=find("players",p.id);Object.assign(player,p);return player;
    }
    if(action==="createTournament"||action==="createRegistration"){
      const t={...p.tournament,id:uuid(),status:action==="createRegistration"?"registration":"active",createdAt:new Date().toISOString()};
      data.tournaments.push(t);this.mockBatch(t.id,p.generated||[]);return t;
    }
    if(action==="startRegistration"){
      const t=find("tournaments",p.tournamentId);t.playerIds=p.playerIds;t.status="active";this.mockBatch(t.id,p.generated);return t;
    }
    if(action==="createSeason"||action==="deleteSeason"){
      const g=find("groups",p.groupId);g.seasons=g.seasons||[];
      if(action==="createSeason"){if(!p.name||p.from>p.to)throw new Error("Temporada inválida.");g.seasons.push({id:uuid(),name:p.name,from:p.from,to:p.to});}
      else g.seasons=g.seasons.filter(x=>x.id!==p.seasonId);return g;
    }
    if(action==="addRounds"){
      this.mockBatch(p.tournamentId,p.generated);return {created:p.generated.length};
    }
    if(action==="saveScore"){
      const m=find("matches",p.matchId);m.scoreA=p.scoreA;m.scoreB=p.scoreB;m.updatedAt=new Date().toISOString();return m;
    }
    if(action==="setTournamentStatus"){
      const t=find("tournaments",p.tournamentId),ms=data.matches.filter(m=>m.tournamentId===t.id);
      const played=ms.filter(m=>m.scoreA!=null&&m.scoreB!=null).length;
      if(p.status==="finished"&&(!played||(played!==ms.length&&!p.allowPartial)))throw new Error("Registra resultados o confirma el cierre anticipado.");
      t.status=p.status;t.partial=p.status==="finished"&&played!==ms.length;return t;
    }
    if(action==="deleteOrphanPlayers"){
      const ids=new Set(p.ids), used=new Set([...data.groups.flatMap(g=>g.memberIds||[]),...data.tournaments.flatMap(t=>t.playerIds||[]),...data.matches.flatMap(m=>[...m.teamA,...m.teamB]),...data.rounds.flatMap(r=>r.rests||[])]);
      if(p.confirm!=="ELIMINAR"||!ids.size||p.ids.some(id=>used.has(id)||!find("players",id)))throw new Error("No se pueden eliminar los jugadores seleccionados.");
      data.players=data.players.filter(x=>!ids.has(x.id));return {ids:p.ids};
    }
    if(action==="deleteGroup"||action==="deleteTournament"){
      const group=action==="deleteGroup",obj=find(group?"groups":"tournaments",p.id);
      if(!obj||obj.name!==p.confirmName)throw new Error("Confirmación incorrecta.");
      const ids=new Set(group?data.tournaments.filter(t=>t.groupId===p.id).map(t=>t.id):[p.id]);
      data.tournaments=data.tournaments.filter(t=>!ids.has(t.id));
      for(const key of ["rounds","matches"])data[key]=data[key].filter(m=>!ids.has(m.tournamentId));
      if(group)data.groups=data.groups.filter(g=>g.id!==p.id);
      return {id:p.id,tournamentIds:[...ids]};
    }
    throw new Error("Operación desconocida: "+action);
  }

  mockProfile(action,p){
    const player=this.data.players.find(x=>x.id===p.playerId);
    if(!player||!p.accessToken||player.profileToken!==p.accessToken)
      throw new Error("Enlace personal inválido. Solicita uno nuevo al organizador.");
    if(action==="saveMyProfile"){
      const {name,age,photoData,showAge,showPhoto}=p;
      if(typeof name!=="string"||name.trim().length<2)throw new Error("Escribe un nombre válido.");
      Object.assign(player,{name:name.trim(),age,showAge,showPhoto});
      if(photoData!==undefined)player.photoData=photoData;
    }
    return {id:player.id,name:player.name,age:player.age??null,photoData:player.photoData||"",
      showAge:player.showAge===true,showPhoto:player.showPhoto===true,active:player.active!==false};
  }

  mockBatch(tournamentId,batches){
    batches.forEach(batch=>{
      this.data.rounds.push({...batch.round,tournamentId});
      this.data.matches.push(...batch.matches.map(m=>({...m,tournamentId})));
    });
  }
}
