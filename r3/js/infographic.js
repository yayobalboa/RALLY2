// RALLY — Offline, deterministic social infographic. No server calls.
// The model uses player IDs (not display names) and the same scoring validator as the live standings.
import {isScoreValid,rulesLabel} from './scoring.js?v=313';
import {printableNames,printableCourts,servingSideFirst,printableTargetSummary,printablePages,pdfFilename} from './print.js?v=313';
const clean=v=>String(v??'').replace(/\s+/gu,' ').trim();
const uniq=a=>[...new Set(a)];
const pairKey=ids=>JSON.stringify([...ids].sort((a,b)=>String(a).localeCompare(String(b))));
const positive=v=>Number.isInteger(Number(v))&&Number(v)>0;
const sortNum=(a,b)=>a-b;

export function defaultCourtLabel(c,courts){
  if(courts.join(',')==='1,2')return ['IZQUIERDA','DERECHA'][c-1];
  if(courts.join(',')==='1,2,3')return ['IZQUIERDA','MEDIA','DERECHA'][c-1];
  return 'CANCHA '+c;
}
export function automaticHeader(t,matches){
  const p=printablePages(t,matches)[0];
  return p?printableTargetSummary(t,p):rulesLabel(t);
}
export function infographicFilename(t,final=false){
  return pdfFilename(t).replace(/\.pdf$/,final?'-reporte.png':'-infografia.png');
}
export function buildInfographic(t,roundRecords,matches,options={}){
  const final=!!options.final;
  const rs=(roundRecords||[]).filter(r=>r.tournamentId===t.id);
  const ms=(matches||[]).filter(m=>m.tournamentId===t.id);
  if(!ms.length)throw new Error('Primero genera los enfrentamientos de esta reta.');
  const byId=new Map(rs.map(r=>[r.id,Number(r.number)]));
  const roundOf=m=>byId.get(m.roundId)??Number(m.roundNumber);
  if(ms.some(m=>!positive(roundOf(m))||!positive(m.court)||m.teamA?.length!==2||m.teamB?.length!==2||new Set([...m.teamA,...m.teamB]).size!==4))
    throw new Error('Hay partidos con datos incompletos. Revisa el calendario antes de exportar.');
  const numbers=uniq([...rs.map(r=>Number(r.number)),...ms.map(roundOf)].filter(positive)).sort(sortNum);
  const courts=printableCourts(t,ms);
  const allIds=uniq([...(t.playerIds||[]),...(t.activePlayerIds||[]),...rs.flatMap(r=>r.rests||[]),...ms.flatMap(m=>[...m.teamA,...m.teamB,...(m.rests||[])])]).filter(id=>id!=null);
  // Additional roster IDs are used only to disambiguate print aliases, never to count matches.
  const labels=printableNames(t,ms,options.playerName,options.playerLabels,allIds);
  const label=id=>labels.get(id)||clean(options.playerName?.(id))||'Jugador';
  const participants=new Set(),pairs=new Map(),players=new Map(allIds.map(id=>[id,{id,name:label(id),played:0,points:0,partners:new Set(),cells:[]}]));
  const lookup=new Map();
  for(const m of ms){
    const key=roundOf(m)+':'+Number(m.court);
    if(lookup.has(key))throw new Error('Hay dos partidos en una misma cancha y ronda.');
    const done=isScoreValid(t,m.scoreA,m.scoreB,m);
    const ordered=servingSideFirst(m);
    const game={...ordered,number:roundOf(m),done};
    lookup.set(key,game);
    if(!final||done){
      for(const [team,score] of [[game.teamA,game.scoreA],[game.teamB,game.scoreB]]){
        const k=pairKey(team);const p=pairs.get(k)||{ids:team,count:0};p.count++;pairs.set(k,p);
        for(let i=0;i<team.length;i++){
          const player=players.get(team[i]);participants.add(team[i]);player.played++;player.partners.add(team[1-i]);
          if(done)player.points+=Number(score);
        }
      }
    }
  }
  const rows=numbers.map(n=>{
    const r=rs.find(r=>Number(r.number)===n);
    const games=courts.map(c=>lookup.get(n+':'+c)||null);
    const present=new Set(games.filter(Boolean).flatMap(m=>[...m.teamA,...m.teamB]));
    const actualRests=uniq(r?.rests??ms.find(m=>roundOf(m)===n)?.rests??[]).filter(id=>!present.has(id));
    // If older data has no round record or explicit rests, don't call unidentified players absent.
    const hasRestData=!!r&&Array.isArray(r.rests)||ms.some(m=>roundOf(m)===n&&Array.isArray(m.rests));
    const rests=hasRestData?actualRests:allIds.filter(id=>!present.has(id));
    for(const id of allIds){
      const player=players.get(id),gamesFor=games.filter(m=>m&&(m.teamA.includes(id)||m.teamB.includes(id)));
      const entries=gamesFor.map(m=>{
        const a=m.teamA.includes(id),team=a?m.teamA:m.teamB,partner=team.find(p=>p!==id);
        const scored=m.done,pts=a?m.scoreA:m.scoreB,other=a?m.scoreB:m.scoreA;
        return {partner,scored,pts,win:scored?Math.sign(Number(pts)-Number(other)):0,repeat:(pairs.get(pairKey(team))?.count||0)>1};
      });
      player.cells.push({number:n,entries,rest:rests.includes(id),absent:!entries.length&&!rests.includes(id)});
    }
    return {number:n,games,rests};
  });
  const played=ms.filter(m=>isScoreValid(t,m.scoreA,m.scoreB,m)).length;
  const n=participants.size,possible=n*(n-1)/2;
  const repeats=[...pairs.values()].filter(p=>p.count>1);
  const extras=[...pairs.values()].reduce((s,p)=>s+p.count-1,0);
  let unusedPair='';
  if(possible-pairs.size===1){
    const ids=[...participants];
    for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++)if(!pairs.has(pairKey([ids[i],ids[j]])))unusedPair=label(ids[i])+' / '+label(ids[j]);
  }
  const activePlayers=[...players.values()].filter(p=>p.played);
  const distinctCounts=activePlayers.map(p=>p.partners.size);
  const distribution=new Map();
  activePlayers.forEach(p=>{const a=distribution.get(p.played)||[];a.push(p.name);distribution.set(p.played,a);});
  const distributionLabels=[...distribution.entries()].sort((a,b)=>b[0]-a[0]).map(([num,ps])=>
    (ps.length<=2?ps.join(' y '):ps.length+' jugadores')+': '+num+(num===1?' partido':' partidos'));
  const countLabel=final?(t.status==='finished'?'Reporte final':'Reporte al momento'):'Calendario de la reta';
  let date=clean(t.date);
  if(/^\d{4}-\d{2}-\d{2}$/.test(date)){
    const d=new Date(date+'T12:00:00Z');
    const s=new Intl.DateTimeFormat('es-MX',{weekday:'long',day:'numeric',month:'long',year:'numeric',timeZone:'UTC'}).format(d);
    date=(s.charAt(0).toLocaleUpperCase('es-MX')+s.slice(1)).replace(',', '');
  }
  return {final,finished:t.status==='finished',title:countLabel,rows,courts,players:[...players.values()].sort((a,b)=>a.name.localeCompare(b.name,'es',{sensitivity:'base'})||String(a.id).localeCompare(String(b.id))),label,
    participantCount:n,rosterCount:allIds.length,played,scheduled:ms.length,roundsPlayed:rows.filter(r=>r.games.some(m=>m?.done)).length,
    uniquePairs:pairs.size,possible,unused:possible-pairs.size,unusedPair,repeats,extras,distributionLabels,
    minDistinct:distinctCounts.length?Math.min(...distinctCounts):0,maxDistinct:distinctCounts.length?Math.max(...distinctCounts):0,
    venue:clean(t.venue)||clean(options.clubName)||clean(t.name)||'Reta',date,
    header:clean(options.headerText)||automaticHeader(t,ms),courtLabels:Object.fromEntries(courts.map(c=>[c,(clean(options.courtLabels?.[c])||defaultCourtLabel(c,courts)).toLocaleUpperCase('es-MX')])),
    pendingSync:!!options.pendingSync,offline:!!options.offline,generatedAt:new Date().toLocaleString('es-MX',{dateStyle:'short',timeStyle:'short',timeZone:'America/Mexico_City'})};
}

const assets=new URL('../assets/',import.meta.url);
let fontsReady;
export async function loadInfographicAssets(){
  if(!fontsReady){
    fontsReady=Promise.all([
      ['Inter_400Regular.ttf','400','normal'],['Inter_700Bold.ttf','700','normal'],['Inter_700Bold_Italic.ttf','700','italic']
    ].map(async ([f,weight,style])=>{
      if(typeof FontFace==='undefined'||!document.fonts)return;
      const face=await new FontFace('Rally Inter','url('+new URL(f,assets).href+')',{weight,style}).load();
      document.fonts.add(face);
    })).catch(e=>{fontsReady=null;throw new Error('No se pudieron cargar las fuentes de la infografía. Vuelve a intentarlo.');});
  }
  await fontsReady;
  return new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(new Error('No se pudo cargar el logotipo de la infografía.'));img.src=new URL('infografia-logo.png',assets).href;});
}
function layout(m){
  const rounds=m.rows.length,cols=m.courts.length;
  const teamW=m.final?126:104;
  const maxBench=Math.max(2,...m.rows.map(r=>r.rests.length)),benchW=114;
  const benchCols=Math.max(1,Math.ceil(maxBench/2)),benW=Math.max(benchW,Math.min(4,benchCols)*78);
  const LW=24+52+cols*2*teamW+benW; // reference is 606px for 2 courts / 2 rests
  const perBlock=Math.max(11,Math.min(16,rounds)),RW=1124+(perBlock-11)*96, gap=16, W=27+LW+gap+RW+27;
  const blocks=Math.ceil(rounds/perBlock),ch=141+(blocks-1)*84;
  const rh=Math.max(52.8,12+20*Math.ceil(maxBench/Math.min(4,benchCols)));
  const scheduleHeight=62+40+rounds*rh+13;
  const LH=Math.max(696,scheduleHeight);
  const rightMin=77+Math.ceil(m.players.length/2)*(ch+9)+1;
  const RH=Math.max(LH+132,rightMin,828);
  const H=148+RH+18+131+25+(m.pendingSync||m.offline||m.final?30:0);
  return {W,H,LW,RW,LH,RH,teamW,benW,benchCols:Math.min(4,benchCols),rh,ch,blocks,perBlock};
}
// Export in a single PNG; the reference is 3600x2300. Larger retas expand the
// logical grid and wrap player branches after sixteen rounds to keep the typography legible.
export function renderInfographic(canvas,m,logo){
  const {W,H,LW,RW,LH,RH,teamW,benW,benchCols,rh,ch,blocks,perBlock}=layout(m);
  const S=Math.min(2,8192/W,8192/H,Math.sqrt(24000000/(W*H)));
  canvas.width=Math.round(W*S);canvas.height=Math.round(H*S);
  const c=canvas.getContext('2d');
  c.scale(canvas.width/W,canvas.height/H);
  const text=(x,y,t,n=18,color='#f2f6ff',b=false,align='left',it=false)=>{
    c.font=(it?'italic ':'')+(b?'700 ':'400 ')+n+'px "Rally Inter", Inter, Arial, sans-serif';
    c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.fillText(String(t),x,y);
  };
  const fit=(x,y,t,maxw,n=18,b=false,color='#f2f6ff',align='center',min=9,it=false)=>{
    t=String(t);const font=()=>c.font=(it?'italic ':'')+(b?'700 ':'400 ')+n+'px "Rally Inter", Inter, Arial, sans-serif';
    font();while(n>min&&c.measureText(t).width>maxw){n-=.5;font();}
    // Preserve the complete text rather than truncate custom names or labels.
    c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;c.fillText(t,x,y,Math.max(1,maxw));
  };
  function rect(x,y,w,h,fill,stroke=null,width=1,r=0){
    c.beginPath();if(r&&c.roundRect)c.roundRect(x,y,w,h,r);else if(r){
      const k=Math.min(r,w/2,h/2);c.moveTo(x+k,y);c.arcTo(x+w,y,x+w,y+h,k);c.arcTo(x+w,y+h,x,y+h,k);c.arcTo(x,y+h,x,y,k);c.arcTo(x,y,x+w,y,k);c.closePath();
    }else c.rect(x,y,w,h);
    if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
  }
  function line(points,stroke='#35537a',width=1){
    c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=stroke;c.lineWidth=width;c.stroke();
  }
  function circ(x,y,r,fill,stroke=null,width=1){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}}
  function check(x,y,r=10){circ(x,y,r,'#7fe6a1');line([[x-r*.43,y],[x-r*.12,y+r*.32],[x+r*.47,y-r*.34]],'#15442c',2.7);}
  function userIcon(x,y){circ(x,y,14,'#163d6c','#5e9de9',1.4);circ(x,y-4,4,'#ecf7ff');rect(x-7,y+2,14,6,'#ecf7ff',null,1,5);}
  const card=(x,y,w,h)=>rect(x,y,w,h,'#0b1a2d','#41638d',1.2,15);
  c.fillStyle='#050d1a';c.fillRect(0,0,W,H);
  for(const [x,y,r,color] of [[W*.72,H*.12,W*.7,'rgba(7,24,42,.82)'],[W*.1,H*.85,W*.65,'rgba(10,17,32,.75)']]){
    const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(0,0,W,H);
  }
  const poly=(points,fill)=>{c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();};
  poly([[W-510,0],[W-216,0],[W-415,136],[W-709,136]],'#0c233e');
  poly([[W-115,0],[W-77,0],[W-200,136],[W-238,136]],'#154883');
  poly([[W-50,0],[W-20,0],[W-143,136],[W-173,136]],'#2365b9');
  poly([[0,H-105],[100,H-105],[0,H]],'#0e2a48');
  if(logo)c.drawImage(logo,42,36,525,525*logo.height/logo.width);
  fit(W-40,49,m.venue,W-685,43,true,'#f2f6ff','right',16,true);
  fit(W-40,96,m.date,W-625,24,false,'#c6daef','right');
  line([[28,129],[W-28,129]],'#4675ab',1.5);
  const LX=27,LY=148,RX=LX+LW+16,RY=LY;
  card(LX,LY,LW,LH);
  // Keep the same title capsule as the reference. Long custom text gets more space.
  const pillW=Math.min(LW*.55,Math.max(176,m.header.length*7.4+18));
  fit(LX+21,LY+30,m.title,LW-pillW-58,27,true,'#f2f6ff','left',16);
  rect(LX+LW-pillW-20,LY+15,pillW,31,'#142d47','#577b9f',1,8);
  fit(LX+LW-pillW/2-20,LY+30,m.header.toLocaleUpperCase('es-MX'),pillW-14,13.7,true);
  const gy=LY+62,gx=LX+12,headerH=40,widths=[52,...m.courts.flatMap(()=>[teamW,teamW]),benW];
  const xs=[gx];widths.forEach(w=>xs.push(xs[xs.length-1]+w));
  rect(gx,gy,LW-24,headerH,'#18324f');
  text((xs[0]+xs[1])/2,gy+20,'R',15,'#f2f6ff',true,'center');
  m.courts.forEach((court,i)=>fit((xs[1+2*i]+xs[3+2*i])/2,gy+20,m.courtLabels[court],2*teamW-10,16,true));
  const benchStart=xs[xs.length-2],benchEnd=xs[xs.length-1];
  text((benchStart+benchEnd)/2,gy+20,'BANCA',16,'#f2f6ff',true,'center');
  m.rows.forEach((row,ri)=>{
    const y=gy+headerH+ri*rh;
    rect(gx,y,LW-24,rh,ri%2===0?'#101f33':'#0c192a');
    rect(benchStart,y,benW,rh,ri%2===0?'#19283a':'#142337');
    const rc=(xs[0]+xs[1])/2;circ(rc,y+rh/2,15.5,'#1b519b');text(rc,y+rh/2,row.number,17,'#f2f6ff',true,'center');
    row.games.forEach((g,ci)=>{
      const base=1+2*ci;
      if(!g){fit((xs[base]+xs[base+2])/2,y+rh/2,'Sin partido',2*teamW-12,15,false,'#8fabc3');return;}
      const done=m.final&&g.done;
      const pending=m.final&&!g.done;
      for(const [i,team,pts,other] of [[0,g.teamA,g.scoreA,g.scoreB],[1,g.teamB,g.scoreB,g.scoreA]]){
        const win=done&&Number(pts)>Number(other);
        const tx=xs[base+i],scoreWidth=m.final?30:0,center=tx+(teamW-scoreWidth)/2;
        team.forEach((id,j)=>{
          const bold=id===g.serverId;fit(center,y+rh*(j===0?.31:.70),m.label(id),teamW-scoreWidth-8,17,bold,pending?'#94a8be':bold?'#f8fbff':'#cbd9e9');
        });
        if(m.final){
          rect(tx+teamW-29,y+rh/2-14,25,28,win?'#1b513c':done?'#203a52':'#293649',null,1,5);
          fit(tx+teamW-16.5,y+rh/2,done?pts:'…',22,15,true,win?'#9df1b8':'#ccdaea');
        }
      }
    });
    if(!row.rests.length)text((benchStart+benchEnd)/2,y+rh/2,'—',16,'#99b5ce',false,'center');
    else row.rests.forEach((id,i)=>{
      const cols=Math.min(benchCols,row.rests.length),rowsN=Math.ceil(row.rests.length/cols),col=i%cols,k=Math.floor(i/cols);
      fit(benchStart+(col+.5)*benW/cols,y+(rowsN===2?(k===0?.31:.70):(k+.5)/rowsN)*rh,m.label(id),benW/cols-6,16,false,'#99b5ce');
    });
    line([[gx,y],[benchEnd,y]],'#365370',.8);
  });
  xs.forEach((x,i)=>line([[x,i>1&&i%2===0&&i<xs.length-2?gy+headerH:gy],[x,gy+headerH+m.rows.length*rh]],'#365370',1));
  line([[gx,gy+headerH+m.rows.length*rh],[benchEnd,gy+headerH+m.rows.length*rh]],'#365370',1);
  // Repetition checks: final reports use ONLY validated scores.
  const ry=LY+LH+16,vh=116;
  const repeats=m.repeats.length,hasGames=m.participantCount>0;
  rect(LX,ry,LW,vh,'#141d3c','#6d75af',1.2,15);
  for(let i=0;i<2;i++){
    const y=ry+29+i*54;
    if(!hasGames){circ(LX+29,y,11,'#506078');text(LX+29,y,'–',17,'#dae1ed',true,'center');}
    else if(repeats){circ(LX+29,y,11,'#efb46b');text(LX+29,y,'!',17,'#3d230f',true,'center');}
    else check(LX+29,y,11);
    text(LX+49,y-5,i===0?'¿Se repite alguna pareja?':'¿Se repite algún compañero?',19,'#f2f6ff',true);
    const desc=!hasGames?'No hay partidos contabilizados.':repeats?(i===0?repeats+(repeats===1?' pareja repetida · ':' parejas repetidas · ')+m.extras+(m.extras===1?' repetición extra.':' repeticiones extra.'):'Las repeticiones aparecen en ámbar en los árboles.'):
      i===0?'Las '+m.uniquePairs+' parejas utilizadas son únicas.':'Nadie juega dos veces con el mismo compañero.';
    fit(LX+49,y+16,desc,LW-78,15,false,'#c2d0e1','left');
    text(LX+LW-23,y-3,!hasGames?'—':repeats?'SÍ':'NO',27,!hasGames?'#a6b7c7':repeats?'#efb46b':'#8fe9ab',true,'right');
  }
  line([[LX+20,ry+58],[LX+LW-20,ry+58]],'#37466a');
  // Per-player branches with exactly one node per round (wrapped after 16).
  card(RX,RY,RW,RH);
  text(RX+22,RY+27,'Árbol de compañeros por jugador',27,'#f2f6ff',true);
  const subtitle=m.final?'Compañeros y puntos en cada ronda disputada':'Con quién juega cada jugador en las '+m.rows.length+' rondas';
  text(RX+22,RY+53,subtitle,17,'#b7cce2');
  const legend=m.final?'BANCA · … pendiente · — sin jugar':'BANCA = descanso';
  const legendW=m.final?248:128;
  rect(RX+RW-legendW-24,RY+16,legendW,30,'#192b3d','#57738d',1,7);
  fit(RX+RW-legendW/2-24,RY+31,legend,legendW-10,12.1,false,'#b5cbe0');
  const gap=13,cw=(RW-3*gap)/2;
  m.players.forEach((p,idx)=>{
    const x=RX+gap+(idx%2)*(cw+gap),y=RY+77+Math.floor(idx/2)*(ch+9);
    rect(x,y,cw,ch,'#0d2036','#4b6d97',1,12); userIcon(x+25,y+23);
    fit(x+49,y+23,p.name,cw-(m.final?320:205),24,true,'#f2f6ff','left');
    if(m.final)fit(x+cw-164,y+23,p.played+' PJ · '+p.points+' pts',116,14,true,'#b7cce2','right');
    const distinct=p.partners.size,repeat=p.played>distinct;
    if(repeat){circ(x+cw-146,y+23,9,'#efb46b');text(x+cw-146,y+23,'!',14,'#3d230f',true,'center');}
    else if(!p.played){circ(x+cw-146,y+23,9,'#506078');text(x+cw-146,y+23,'–',14,'#dae1ed',true,'center');}
    else check(x+cw-146,y+23,9);
    fit(x+cw-13,y+23,distinct+(distinct===1?' distinto':' distintos'),132,17,true,repeat?'#efb46b':'#88e9a9','right');
    for(let b=0;b<blocks;b++){
      const cells=p.cells.slice(b*perBlock,(b+1)*perBlock);if(!cells.length)break;
      const margin=9,nodeGap=3.5,nw=(cw-2*margin-(perBlock-1)*nodeGap)/perBlock;
      const centers=cells.map((_,i)=>x+margin+nw/2+i*(nw+nodeGap));
      const yy=y+b*84;
      const root=(centers[0]+centers.at(-1))/2;
      line([[root,yy+41],[root,yy+53]],'#7f9ab4',1.25);
      line([[centers[0],yy+53],[centers.at(-1),yy+53]],'#7f9ab4',1.25);
      cells.forEach((cell,i)=>{
        const cx=centers[i],nx=cx-nw/2,ny=yy+66;
        const entries=cell.entries,valid=entries.filter(e=>!m.final||e.scored);
        const pending=m.final&&entries.length>0&&valid.length<entries.length;
        const grey=!entries.length||m.final&&!valid.length;
        const repeated=valid.some(e=>e.repeat);
        const display=valid.length?valid.map(e=>m.label(e.partner)).join('/'):pending?'Pend.':cell.rest?'Banca':'—';
        const pts=m.final&&valid.length?valid.reduce((n,e)=>n+Number(e.pts),0):null;
        const desc='R'+cell.number+(pts!==null?' · '+pts+(pending?'…':''):'');
        line([[cx,yy+53],[cx,ny]],'#7f9ab4',1.2);
        rect(nx,ny,nw,62,repeated?'#4a3525':grey?'#203145':'#102d4c',repeated?'#e1ab65':grey?'#526b85':'#4974a0',1,7);
        fit(cx,ny+20,display,nw-4,12.6,true,grey?'#aec0d0':'#f5faff','center',9);
        fit(cx,ny+44,desc,nw-4,13,false,grey?'#9cb6cf':'#c2d9f1','center',9);
      });
    }
  });
  const fy=RY+RH+18,fh=131,mw=W-54-15-404;
  card(LX,fy,mw,fh);
  const metrics=[['JUGADORES',m.participantCount,m.final?'Con partido jugado':m.rosterCount===m.participantCount?(m.rows.every(r=>r.rests.length===m.rows[0].rests.length)?m.rows[0].rests.length+' descansan por ronda':'Descansos variables'):m.rosterCount+' registrados'],
    ['RONDAS',m.final?m.roundsPlayed:m.rows.length,m.final?'De '+m.rows.length+' programadas':''],
    ['PARTIDOS',m.final?m.played:m.scheduled,m.final?(m.scheduled-m.played)+((m.scheduled-m.played)===1?' pendiente':' pendientes'):m.rows.every(r=>r.games.filter(Boolean).length===m.rows[0].games.filter(Boolean).length)?m.rows[0].games.filter(Boolean).length+' por ronda':''],
    ['PAREJAS ÚNICAS',m.uniquePairs,repeats?m.extras+' repeticiones extra':''],
    ['PAREJAS POSIBLES',m.possible,''],
    ['SIN UTILIZAR',m.unused,m.unusedPair]];
  const u=mw/6;
  metrics.forEach(([name,val,sub],i)=>{
    const cx=LX+(i+.5)*u;if(i)line([[LX+i*u,fy+18],[LX+i*u,fy+fh-18]],'#456382',.9);
    fit(cx,fy+28,name,u-12,14.2,true,'#bdcfe4');
    fit(cx,fy+72,val,u-16,49,true);
    if(sub)fit(cx,fy+109,sub,u-14,14,false,'#aabfd5');
  });
  const cx=LX+mw+15,conW=W-27-cx;
  rect(cx,fy,conW,fh,repeats?'#392e22':'#112d2a',repeats?'#e1ab65':'#75d79f',1.7,15);
  if(repeats){circ(cx+26,fy+30,11,'#efb46b');text(cx+26,fy+30,'!',16,'#3d230f',true,'center');}
  else if(!hasGames){circ(cx+26,fy+30,11,'#506078');text(cx+26,fy+30,'–',17,'#dae1ed',true,'center');}
  else check(cx+26,fy+30,11);
  text(cx+46,fy+30,'Conclusión',22,repeats?'#ffd397':'#98ecae',true);
  fit(cx+conW/2,fy+65,!hasGames?'Sin partidos contabilizados.':repeats?repeats+(repeats===1?' pareja se repite.':' parejas se repiten.'):'Nadie repite compañero.',conW-25,19,true,'#ecfff0');
  const dist=m.distributionLabels.length<=2?m.distributionLabels:
    ['Partidos por jugador: '+Math.min(...m.players.filter(p=>p.played).map(p=>p.played))+'–'+Math.max(...m.players.map(p=>p.played)),m.final?'Solo marcadores válidos':'Consulta el árbol de cada jugador'];
  dist.forEach((s,i)=>fit(cx+conW/2,fy+92+i*19,s,conW-20,15,false,'#c5ead2'));
  if(m.final||m.pendingSync||m.offline){const note=m.demo?'RESULTADOS SIMULADOS · NO OFICIALES':(m.final?'Generado '+m.generatedAt+' · ':'')+(m.pendingSync?'Incluye resultados locales pendientes de sincronizar.':m.offline?'Copia local sin conexión.':'Datos registrados en RALLY.');fit(W/2,fy+fh+18,note,W-60,16,true,m.pendingSync||m.offline?'#ffd093':'#aabfd5');}
  return {width:canvas.width,height:canvas.height};
}
export async function createInfographic(t,rs,ms,options={}){
  const model=buildInfographic(t,rs,ms,options),logo=await loadInfographicAssets(),canvas=document.createElement('canvas');
  try{
    renderInfographic(canvas,model,logo);
    return await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('No se pudo crear la imagen.')),'image/png'));
  }finally{canvas.width=canvas.height=1;}
}
