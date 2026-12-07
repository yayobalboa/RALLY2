import {CONFIG} from '../config.js';
import {standingsFor,isScoreValid} from './scoring.js';
import {sharedTournamentId} from './plus.js';
const ID=/^[A-Za-z0-9_-]{10,100}$/;
const TOKEN=/^[a-f0-9]{64}$/;
export function parseCredential(input,playerId,base){
 const text=String(input||'').trim();
 if(TOKEN.test(text)&&ID.test(playerId||''))return {playerId,accessToken:text};
 let u;try{u=new URL(text);}catch{throw Error('Pega tu enlace personal completo o selecciona tu nombre e introduce el código.');}
 const home=new URL('./',base);
 const m=u.hash.match(/^#mi-perfil\/([^/]+)\/([a-f0-9]{64})$/);
 if(u.origin!==home.origin||![home.pathname,home.pathname+'index.html'].includes(u.pathname)||!m)throw Error('El enlace personal no es válido para esta liga.');
 let id;try{id=decodeURIComponent(m[1]);}catch{throw Error('El enlace personal no es válido.');}
 if(!ID.test(id)||(playerId&&id!==playerId))throw Error('El enlace no coincide con el jugador seleccionado.');
 return {playerId:id,accessToken:m[2]};
}
export async function publicRequest(path,body,fetcher=globalThis.fetch){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
 try{
 const r=await fetcher(CONFIG.supabaseUrl.replace(/\/$/,'')+path,{method:'POST',headers:{apikey:CONFIG.supabaseKey,'Content-Type':'application/json'},body:JSON.stringify(body),credentials:'omit',cache:'no-store',signal:controller.signal});
 let data;try{data=await r.json();}catch{throw Error('Respuesta inválida del servidor (HTTP '+r.status+').');}
 if(!r.ok||data?.ok===false)throw Error(data?.error||data?.message||'No se pudo conectar (HTTP '+r.status+').');
 return data;
 }catch(e){if(e.name==='AbortError')throw Error('El servidor tardó demasiado. Reintenta con conexión.');throw e;}finally{clearTimeout(timer);}
}
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function publicTournament(feed,id){
 if(!feed?.data||!['players','groups','tournaments','rounds','matches'].every(k=>Array.isArray(feed.data[k])))throw Error('Datos públicos no disponibles.');
 const d=feed.data,t=d.tournaments.find(t=>t.id===id);if(!t)return null;
 const group=d.groups.find(g=>g.id===t.groupId);const members=new Set(group?.memberIds||[]);
 return {t,group,players:d.players.filter(p=>members.has(p.id)||t.playerIds.includes(p.id)),rounds:d.rounds.filter(r=>r.tournamentId===id).sort((a,b)=>a.number-b.number),matches:d.matches.filter(m=>m.tournamentId===id)};
}
function start(){
 const $=id=>document.getElementById(id),status=$('public-status'),content=$('public-tournament'),reg=$('public-registration'),form=$('public-join-form'),key=$('public-key'),select=$('public-player'),feedback=$('public-feedback');
 const id=sharedTournamentId(location.href),storageKey='rally212:personal:'+CONFIG.supabaseUrl;let credential=null,model=null,busy=false,refreshing=false,revision=Symbol('initial');
 const home=new URL('./',location.href); const manage=new URL(home);manage.searchParams.set('torneo',id||'');manage.searchParams.set('gestionar','1');
 try{const c=JSON.parse(localStorage.getItem(storageKey)||'null');if(c&&ID.test(c.playerId)&&TOKEN.test(c.accessToken))credential=c;}catch{}
 const clear=()=>{credential=null;try{localStorage.removeItem(storageKey);}catch{}key.value='';select.value='';};
 const name=x=>model?.players.find(p=>p.id===x)?.name||'Jugador';
 function renderIdentity(){const eligible=credential&&model?.group?.memberIds.includes(credential.playerId)&&model.players.some(p=>p.id===credential.playerId&&p.active!==false);$('public-credentials').hidden=!!eligible;key.required=!eligible;$('public-forget').hidden=!credential;$('public-identity').textContent=eligible?'Identidad guardada: '+name(credential.playerId)+(model.t.playerIds.includes(credential.playerId)?' · Inscrito':' · No inscrito'):'Identifícate con tu enlace personal. No necesitas iniciar sesión con Google.';$('public-join').disabled=busy||!model||model.t.status!=='registration'||!!(eligible&&model.t.playerIds.includes(credential.playerId));$('public-withdraw').disabled=busy||!model||model.t.status!=='registration'||!!(eligible&&!model.t.playerIds.includes(credential.playerId));}
 function render(){
 if(!model){content.innerHTML='<div class="empty"><h2>Torneo no disponible</h2><p>Comprueba el enlace con el organizador.</p></div>';reg.hidden=true;return;}
 const {t,group,rounds,matches}=model;const n=x=>esc(name(x)),team=a=>a.map(n).join(' + '),completed=matches.filter(m=>isScoreValid(t,m.scoreA,m.scoreB)).length;
 const label=t.status==='registration'?'Inscripciones abiertas':t.status==='finished'?'Finalizado':'En juego';
 const next=rounds.find(r=>matches.some(m=>m.roundId===r.id&&!isScoreValid(t,m.scoreA,m.scoreB)));
 content.innerHTML=`<div class="section-heading"><div><div class="eyebrow">${esc(group?.name||'RALLY')}</div><h1>${esc(t.name)}</h1><p>${esc(t.date)} · ${t.courts} cancha(s) · ${t.format==='timed'?esc(t.minutes)+' minutos':'Primero a '+esc(t.target)}</p></div><span class="tag blue">${label}</span></div><div class="card" style="margin-bottom:14px"><h2>${t.playerIds.length} ${t.status==='registration'?'inscritos':'jugadores'}</h2><p>${t.playerIds.map(n).join(' · ')||'Todavía no hay inscritos.'}</p>${t.status==='registration'?'':`<span class="tag">${completed} de ${matches.length} resultados</span>`}</div>${t.status==='registration'?'':`${next&&t.status==='active'?`<div class="card" style="margin-bottom:14px"><h2>Próxima ronda: ${next.number}</h2><p>Descansan: ${next.rests.map(n).join(', ')||'Nadie'}</p></div>`:''}<section class="card" style="margin-bottom:14px"><h2>Clasificación</h2><div style="overflow-x:auto"><table><thead><tr><th>Pos.</th><th>Jugador</th><th>PJ</th><th>PG</th><th>Puntos</th><th>Prom.</th></tr></thead><tbody>${standingsFor(t,matches).map((r,i)=>`<tr><td>${i+1}</td><td>${n(r.playerId)}</td><td>${r.played}</td><td>${r.won}</td><td>${r.points}</td><td>${r.average.toFixed(2)}</td></tr>`).join('')}</tbody></table></div></section><h2>Enfrentamientos</h2>${rounds.map(r=>`<div class="round-card"><h3>Ronda ${r.number}</h3>${matches.filter(m=>m.roundId===r.id).sort((a,b)=>a.court-b.court).map(m=>`<div class="court"><div class="court-head">CANCHA ${m.court}</div><div class="match"><div class="team">${team(m.teamA)}</div><strong>${isScoreValid(t,m.scoreA,m.scoreB)?`${m.scoreA} : ${m.scoreB}`:t.status==='finished'?'No jugado':'– : –'}</strong><div class="team">${team(m.teamB)}</div></div></div>`).join('')}<div class="rest-line">Descansan: ${r.rests.map(n).join(', ')||'Nadie'}</div></div>`).join('')}` }<p style="margin-top:16px"><a class="button button-outline button-sm" href="${esc(manage.href)}">Abrir como organizador</a></p>`;
 reg.hidden=t.status!=='registration';if(!reg.hidden){const chosen=select.value;select.innerHTML='<option value="">Selecciona tu nombre</option>'+model.players.filter(p=>p.active!==false&&group?.memberIds.includes(p.id)).sort((a,b)=>a.name.localeCompare(b.name,'es')).map(p=>`<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('');select.value=chosen;renderIdentity();}
 }
 async function refresh(){if(refreshing)return;refreshing=true;try{const feed=await publicRequest('/rest/v1/rpc/rally_feed',{});if(feed.revision!==revision){model=publicTournament(feed,id);revision=feed.revision;render();}status.textContent=model?'Actualizado · '+new Date().toLocaleTimeString('es-MX',{hour:'2-digit',minute:'2-digit',second:'2-digit'}):'El torneo no existe o fue eliminado.';}catch(e){status.textContent=(model?'Sin actualizar: ':'No se pudo abrir el torneo: ')+e.message;}finally{refreshing=false;}}
 async function change(join){if(busy||!model||model.t.status!=='registration')return;busy=true;renderIdentity();feedback.textContent='Verificando inscripción…';try{const c=credential&&model.group?.memberIds.includes(credential.playerId)&&model.players.some(p=>p.id===credential.playerId&&p.active!==false)?credential:parseCredential(key.value,select.value,location.href);const result=await publicRequest('/functions/v1/rally-api',{action:'joinRegistration',payload:{...c,tournamentId:id,join}});if(result?.ok!==true)throw Error('No se confirmó la inscripción.');const previous=credential;credential=c;if($('public-remember').checked){try{localStorage.setItem(storageKey,JSON.stringify(c));}catch{}}else if(previous&&(previous.playerId!==c.playerId||previous.accessToken!==c.accessToken)){try{localStorage.removeItem(storageKey);}catch{}}key.value='';feedback.textContent=join?'Inscripción confirmada.':'Inscripción retirada.';revision=null;await refresh();}catch(e){feedback.textContent=e.message;}finally{busy=false;renderIdentity();}}
 form.addEventListener('submit',e=>{e.preventDefault();change(true);});$('public-withdraw').addEventListener('click',()=>change(false));$('public-forget').addEventListener('click',()=>{clear();$('public-remember').checked=false;feedback.textContent='Identidad olvidada en este dispositivo.';renderIdentity();});
 if(!ID.test(id||'')){status.textContent='Enlace de torneo inválido.';return;}const retry=document.createElement('button');retry.textContent='Actualizar';retry.className='button button-outline button-sm';retry.style.marginBottom='12px';retry.addEventListener('click',refresh);status.after(retry);refresh();setInterval(()=>{if(!document.hidden&&!busy)refresh();},5000);window.addEventListener('online',refresh);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
}
if(typeof document!=='undefined')start();
