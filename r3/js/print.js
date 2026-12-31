// RALLY 3.0.13 — client-side printable score sheets. No network or database writes.
// The PDF pages are rendered at 216 dpi, preserving Spanish accents and system fonts.
import {isScoreValid,rulesLabel} from './scoring.js?v=313';

const LETTER = {width:792,height:612};
const SCALE = 3, MARGIN = 30;
const BODY_TOP = 108, BODY_BOTTOM = 558, BODY_HEIGHT = BODY_BOTTOM-BODY_TOP;
const PREMIER_LOGO = 'data:image/png;base64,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';
const RALLY_PATH = 'M13 50V14h20c11 0 18 6 18 16 0 7-3 11-9 14l10 6H35l-9-7h-2v7H13zm11-18h9c4 0 6-1 6-5s-2-5-6-5h-9v10z';
const clean = value => String(value ?? '').replace(/\s+/gu,' ').trim();
const validCourt = value => Number.isInteger(Number(value)) && Number(value)>0;
const sortNum = (a,b) => a-b;
const unique = a => [...new Set(a)];

// Exactly one vertical panel per court, all on one US Letter page.
// The same round stays horizontally aligned even if other courts have no match.
function panelDimensions(width){
  const scoreW=Math.min(33,width*.145);
  return {scoreW,teamW:(width-2*scoreW)/2};
}

// Export-only short labels. Keep known nicknames, disambiguate collisions,
// and allow printable aliases without changing the stored player profile.
const short=(v,n=10)=>Array.from(clean(v)).slice(0,n).join('');
const nameKey=v=>clean(v).normalize('NFD').replace(/\p{M}/gu,'').toLocaleLowerCase('es');
export function printableNames(tournament,matches,playerName=()=> 'Jugador',overrides={},additionalIds=[]){
  const ids=unique([...matches.filter(m=>m.tournamentId===tournament.id).flatMap(m=>[...(m.teamA||[]),...(m.teamB||[])]),...additionalIds]);
  const info=ids.map(id=>{
    const full=clean(playerName(id))||'Jugador',words=full.split(' ');
    const custom=Object.prototype.hasOwnProperty.call(overrides,id)?clean(overrides[id]):'';
    return {id,full,words,custom,base:short(custom||words[0],10)};
  });
  const counts=new Map(),used=new Set(),out=new Map();
  for(const a of info){const k=nameKey(a.base);counts.set(k,(counts.get(k)||0)+1);}
  // Reserve all unique short names first, so an automatically generated suffix
  // never steals another player's existing nickname.
  for(const a of info)if(counts.get(nameKey(a.base))===1){out.set(a.id,a.base);used.add(nameKey(a.base));}
  for(const a of info){
    if(out.has(a.id))continue;
    const initial=a.words.length>1?Array.from(a.words.at(-1))[0]:'';
    let candidate=initial&&!a.custom?short(a.base,8)+' '+initial.toLocaleUpperCase('es'):a.base;
    let n=2;
    while(used.has(nameKey(candidate))){const suffix=' '+n++;candidate=short(a.base,10-suffix.length)+suffix;}
    out.set(a.id,candidate);used.add(nameKey(candidate));
  }
  return new Map(ids.map(id=>[id,out.get(id)]));
}

function ranges(numbers){
  const sorted=unique(numbers).sort(sortNum),out=[];
  for(let i=0;i<sorted.length;){const start=sorted[i];let end=start;while(i+1<sorted.length&&sorted[i+1]===end+1)end=sorted[++i];out.push(start===end?String(start):start+'–'+end);i++;}
  return out.join(', ');
}
export function printableTargetSummary(tournament,page){
  const groups=new Map();
  for(let i=0;i<page.rounds.length;i++){
    const ms=page.panels.map(p=>p.rows[i].match).filter(Boolean);
    const labels=unique(ms.map(m=>rulesLabel(tournament,m)));
    for(const label of labels){
      if(!groups.has(label))groups.set(label,{rounds:[],specific:[]});
      const g=groups.get(label);
      if(labels.length===1)g.rounds.push(page.rounds[i]);
      else for(const m of ms.filter(m=>rulesLabel(tournament,m)===label))g.specific.push('R'+page.rounds[i]+'/C'+m.court);
    }
  }
  if(groups.size<=1)return groups.keys().next().value||rulesLabel(tournament);
  return [...groups].map(([label,g])=>label+' ('+[g.rounds.length?'R'+ranges(g.rounds):'',...g.specific].filter(Boolean).join(', ')+')').join(' · ');
}

export function printableCourts(tournament,matches){
  const count=Number(tournament.courts);
  const declared=Number.isInteger(count)&&count>0&&count<=100
    ? Array.from({length:count},(_,i)=>i+1):[];
  const actual=matches.filter(m=>m.tournamentId===tournament.id&&validCourt(m.court))
    .map(m=>Number(m.court));
  return unique([...declared,...actual]).sort(sortNum);
}

// Display-only layout shared by PDF, Excel and Word. Preserve stored A/B.
export function servingSideFirst(m){
  const id=m.serverId;
  if(!id || ![...m.teamA,...m.teamB].includes(id))return m;
  const swap=m.teamB.includes(id);
  const serving=swap?m.teamB:m.teamA;
  return {...m,teamA:serving[0]===id?[...serving]:[...serving].reverse(),
    teamB:[...(swap?m.teamA:m.teamB)],
    scoreA:swap?m.scoreB:m.scoreA,scoreB:swap?m.scoreA:m.scoreB};
}

export function printablePages(tournament,matches,{pendingOnly=false}={}){
  const ms=matches.filter(m=>m.tournamentId===tournament.id &&
    (!pendingOnly || !isScoreValid(tournament,m.scoreA,m.scoreB,m)));
  if(!ms.length)return [];
  const lookup=new Map();
  for(const m of ms){
    const court=Number(m.court),number=Number(m.roundNumber);
    if(!validCourt(m.court)||!Number.isInteger(number)||number<1)
      throw new Error('Hay un partido sin cancha o número de ronda válido. Revisa la programación.');
    const key=court+':'+number;
    if(lookup.has(key))throw new Error('Hay dos partidos en la misma cancha y ronda. Revisa la programación antes de imprimir.');
    lookup.set(key,servingSideFirst(m));
  }
  const courts=printableCourts(tournament,matches);
  const rounds=unique(ms.map(m=>Number(m.roundNumber))).sort(sortNum);
  const panels=courts.map(court=>({court,rows:rounds.map(number=>({
    number,match:lookup.get(court+':'+number)||null
  }))}));
  const bench=rounds.map(n=>matches.find(m=>m.tournamentId===tournament.id&&Number(m.roundNumber)===n)?.rests||[]);
  const benchW=bench.some(x=>x.length)?78:0;
  const columns=courts.length,roundW=28,panelW=(LETTER.width-2*MARGIN-roundW-benchW)/columns;
  const n=rounds.length,headH=1.5*Math.min(30,Math.max(18,BODY_HEIGHT/(n+1)*.9));
  const rowH=Math.min(42,(BODY_HEIGHT-headH)/n);
  const {teamW}=panelDimensions(panelW),pad=Math.min(7,teamW*.085);
  // For crowded rows and sufficiently wide columns, print the pair on a single
  // line rather than splitting the court; full names are still retained.
  const inlinePairs=rowH<24&&panelW>=150;
  const fontSize=inlinePairs?Math.min(16,rowH*.72)
    :Math.min(17,rowH*.40);
  return [{bench,benchW,columns,panels,rounds,roundW,panelW,headH,rowH,fontSize,inlinePairs}];
}

export function printableDate(value) {
  const s = clean(value);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return s || 'Fecha por confirmar';
  // A UTC date avoids printing the preceding day in Mexico.
  const d = new Date(s+'T12:00:00Z');
  return Number.isNaN(d.getTime())?s:new Intl.DateTimeFormat('es-MX',{
    day:'numeric',month:'long',year:'numeric',timeZone:'UTC'
  }).format(d);
}

function font(ctx,size,bold=false) {ctx.font=(bold?'700 ':'400 ')+size+'px Arial, Liberation Sans, DejaVu Sans, sans-serif';}
function ink(ctx,value,x,y,width,size=12,bold=false,align='left',color='#181818'){
  const s=clean(value);
  if (!s || width<=0 || size<=0) return;
  font(ctx,size,bold);
  const measured=ctx.measureText(s).width;
  if(measured>width)font(ctx,Math.max(.15,size*width/measured),bold);
  ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='middle';
  // maxWidth preserves every character, even for unusually long names.
  ctx.fillText(s,x,y,width);
}
function line(ctx,x1,y1,x2,y2,color='#555',weight=.65){
  ctx.strokeStyle=color;ctx.lineWidth=weight;ctx.beginPath();
  ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
}
function rect(ctx,x,y,w,h,color='#555',weight=.65){
  ctx.strokeStyle=color;ctx.lineWidth=weight;ctx.strokeRect(x,y,w,h);
}
function loadLogo(){
  return new Promise((resolve,reject)=>{
    const img=new Image();img.onload=()=>resolve(img);
    img.onerror=()=>reject(new Error('No se pudo cargar el logo del formato.'));
    img.src=PREMIER_LOGO;
  });
}
function markRally(ctx,x,y){
  ctx.save();ctx.translate(x,y);ctx.scale(.53,.53);
  ctx.fillStyle='#111';ctx.fillRect(0,0,64,64);
  ctx.fillStyle='#fff';ctx.fill(new Path2D(RALLY_PATH),'evenodd');
  ctx.restore();
  ink(ctx,'RALLY',x+41,y+17,82,20,true);
}
function drawPage(canvas,p,pageIndex,total,info,logo){
  const ctx=canvas.getContext('2d');
  canvas.width=LETTER.width*SCALE;canvas.height=LETTER.height*SCALE;
  ctx.scale(SCALE,SCALE);ctx.fillStyle='#fff';ctx.fillRect(0,0,LETTER.width,LETTER.height);
  const W=LETTER.width-2*MARGIN;
  markRally(ctx,MARGIN,32);
  line(ctx,MARGIN+120,34,MARGIN+120,65,'#aaa');
  ctx.drawImage(logo,MARGIN+132,34,112,112*logo.height/logo.width);
  const headingX=LETTER.width-MARGIN;
  ink(ctx,info.venue,headingX,40,W-260,22,true,'right');
  ink(ctx,info.date,headingX,61,W-260,12,false,'right');
  line(ctx,MARGIN,78,headingX,78,'#222',1.15);
  ink(ctx,info.tournamentName+(info.pendingOnly?' · Solo pendientes':''),MARGIN,92,W*.36,11,true);
  ink(ctx,info.targetSummary,headingX,92,W*.61,11,true,'right');
  const {headH,rowH,roundW,panelW,fontSize,inlinePairs}=p;
  const {scoreW,teamW}=panelDimensions(panelW);
  const weight=Math.min(.65,rowH*.1,panelW*.012);
  const pad=Math.min(7,teamW*.085);
  const top=BODY_TOP,n=p.rounds.length,bottom=top+headH+rowH*n;
  ctx.fillStyle='#f0f0f0';ctx.fillRect(MARGIN,top,roundW,headH);
  rect(ctx,MARGIN,top,roundW,bottom-top,'#333',weight);
  line(ctx,MARGIN,top+headH,MARGIN+roundW,top+headH,'#333',weight);
  ink(ctx,'RONDA',MARGIN+roundW/2,top+headH/2,roundW-3,9,true,'center');
  for(let ri=0;ri<n;ri++){
    const y=top+headH+ri*rowH;
    if(ri)line(ctx,MARGIN,y,MARGIN+roundW,y,'#555',weight);
    ink(ctx,p.rounds[ri],MARGIN+roundW/2,y+rowH/2,roundW-4,Math.min(13,rowH*.65),true,'center');
  }
  for(let ci=0;ci<p.panels.length;ci++){
    const panel=p.panels[ci];
    const left=MARGIN+roundW+ci*panelW,right=left+panelW;
    const a=left,scoreA=a+teamW,b=scoreA+scoreW,scoreB=b+teamW;
    ctx.fillStyle='#f0f0f0';ctx.fillRect(left,top,panelW,headH);
    const label=(clean(info.courtLabels[panel.court])||'CANCHA '+panel.court).toLocaleUpperCase('es-MX');
    const headPad=Math.min(6,panelW*.05);
    ink(ctx,label,left+panelW/2,top+headH/2,panelW-2*headPad,Math.min(15,headH*.58),true,'center');
    rect(ctx,left,top,panelW,bottom-top,'#333',weight);
    line(ctx,left,top+headH,right,top+headH,'#333',weight);
    for(const x of [scoreA,b,scoreB])line(ctx,x,top+headH,x,bottom,'#555',weight);
    for(let ri=0;ri<n;ri++){
      const r=panel.rows[ri],m=r.match,y=top+headH+ri*rowH;
      if(ri)line(ctx,left,y,right,y,'#555',weight);
      if(!m){
        // A blank/grey cell is not an extra match. It is an absent or filtered
        // pairing, with its original round number retained across the sheet.
        ctx.fillStyle='#f4f4f4';ctx.fillRect(a+weight,y+weight,right-a-2*weight,rowH-2*weight);
        ink(ctx,info.pendingOnly?'Sin pendiente':'Sin partido',a+(right-a)/2,y+rowH/2,
          (right-a)*.88,Math.min(9,rowH*.45),false,'center','#666');
        continue;
      }
      for(const [team,x] of [[m.teamA,a],[m.teamB,b]]){
        const players=(team||[]).map(id=>info.playerName(id)||'Jugador');
        if(inlinePairs){
          const parts=[players[0],' / ',players[1]],flags=[team[0]===m.serverId,false,team[1]===m.serverId];
          const widths=parts.map((v,i)=>{font(ctx,fontSize,flags[i]);return ctx.measureText(v).width;});
          const scale=Math.min(1,(teamW-2*pad)/widths.reduce((a,b)=>a+b,0));
          let dx=x+pad;parts.forEach((v,i)=>{ink(ctx,v,dx,y+rowH/2,widths[i]*scale,fontSize*scale,flags[i]);dx+=widths[i]*scale;});
        }else players.forEach((v,i)=>ink(ctx,v,x+pad,y+rowH*(i?.71:.29),teamW-2*pad,fontSize,team[i]===m.serverId));
      }
      if(info.includeScores){
        const scorePad=Math.min(3,scoreW*.12);
        const scoreSize=Math.min(18,rowH*.56,scoreW*.67);
        if(m.scoreA!=null&&m.scoreA!=='')ink(ctx,m.scoreA,scoreA+scoreW/2,y+rowH/2,scoreW-2*scorePad,scoreSize,true,'center');
        if(m.scoreB!=null&&m.scoreB!=='')ink(ctx,m.scoreB,scoreB+scoreW/2,y+rowH/2,scoreW-2*scorePad,scoreSize,true,'center');
      }
    }
  }
  if(p.benchW){
    const w=p.benchW,x=headingX-w;
    ctx.fillStyle='#f0f0f0';ctx.fillRect(x,top,w,headH);rect(ctx,x,top,w,bottom-top,'#333',weight);
    ink(ctx,'BANCA',x+w/2,top+headH/2,w-6,Math.min(15,headH*.58),true,'center');
    p.bench.forEach((ids,i)=>{
      const y=top+headH+i*rowH;line(ctx,x,y,headingX,y,'#555',weight);
      const items=ids.length?ids.map(info.playerName):['—'],h=rowH/items.length;
      items.forEach((v,j)=>ink(ctx,v,x+w/2,y+h*(j+.5),w-6,Math.min(fontSize,h*.78),false,'center'));
    });
  }
  const footerY=Math.max(bottom+15,566);
  line(ctx,MARGIN,footerY-8,headingX,footerY-8,'#aaa',.5);
  ink(ctx,'Saque inicial en negrita, arriba a la izquierda de cada cancha   ·   Generado '+info.generatedAt+' · Verifica cambios en RALLY',MARGIN,footerY+2,W-95,8.5,false,'left','#555');
  ink(ctx,'Hoja '+(pageIndex+1)+' de '+total,headingX,footerY+2,90,9,true,'right');
  if(info.pendingSync)ink(ctx,'Hay marcadores locales pendientes de sincronizar.',MARGIN,footerY+15,W,8.5,false,'left','#555');
}
const ascii = new TextEncoder();
function asBytes(x){return typeof x==='string'?ascii.encode(x):x;}
function canvasJpeg(canvas){
  return new Promise((resolve,reject)=>canvas.toBlob(async blob=>{
    if(!blob){reject(new Error('No se pudo generar la hoja PDF.'));return;}
    try{resolve(new Uint8Array(await blob.arrayBuffer()));}catch(e){reject(e);}
  },'image/jpeg',.94));
}

// Minimal standards-compliant PDF image-page writer. Offsets count bytes (not characters).
// The page is US Letter landscape in real PDF points, regardless of device screen dimensions.
function makePdf(images){
  const chunks=[],offsets=[0];let length=0;
  const append=part=>{const bytes=asBytes(part);chunks.push(bytes);length+=bytes.length;};
  const object=(id,...parts)=>{offsets[id]=length;append(id+' 0 obj\n');parts.forEach(append);append('\nendobj\n');};
  append('%PDF-1.4\n');append(new Uint8Array([37,226,227,207,211,10]));
  object(1,'<< /Type /Catalog /Pages 2 0 R >>');
  object(2,'<< /Type /Pages /Count '+images.length+' /Kids ['+images.map((_,i)=>(3+3*i)+' 0 R').join(' ')+'] >>');
  images.forEach((img,i)=>{
    const page=3+3*i, stream=page+1, image=page+2;
    object(page,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 792 612] /Resources << /XObject << /Im0 '+image+' 0 R >> >> /Contents '+stream+' 0 R >>');
    const commands='q\n792 0 0 612 0 0 cm\n/Im0 Do\nQ\n';
    object(stream,'<< /Length '+asBytes(commands).length+' >>\nstream\n',commands,'endstream');
    object(image,'<< /Type /XObject /Subtype /Image /Width '+LETTER.width*SCALE+' /Height '+LETTER.height*SCALE+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+img.length+' >>\nstream\n',img,'\nendstream');
  });
  const xref=length;
  append('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');
  for(let i=1;i<offsets.length;i++)append(String(offsets[i]).padStart(10,'0')+' 00000 n \n');
  append('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');
  return new Blob(chunks,{type:'application/pdf'});
}

export async function createRetaPdf(tournament,matches,options={}){
  const pages=printablePages(tournament,matches,options);
  if(!pages.length)throw new Error(options.pendingOnly?'No quedan partidos pendientes para imprimir.':'Primero genera los enfrentamientos de esta reta.');
  const labels=printableNames(tournament,matches,options.playerName,options.playerLabels);
  const info={
    venue:clean(tournament.venue)||clean(options.clubName)||clean(tournament.name)||'Reta',
    date:printableDate(tournament.date),
    tournamentName:clean(tournament.name)||'Reta',
    targetSummary:clean(options.headerText)||printableTargetSummary(tournament,pages[0]),
    playerName:id=>labels.get(id)||'Jugador',courtLabels:options.courtLabels||{},
    includeScores:!!options.includeScores,pendingOnly:!!options.pendingOnly,
    pendingSync:!!options.pendingSync,
    generatedAt:new Date().toLocaleString('es-MX',{dateStyle:'short',timeStyle:'short'})
  };
  const logo=await loadLogo();
  const canvas=document.createElement('canvas');
  try{
    drawPage(canvas,pages[0],0,1,info,logo);
    return makePdf([await canvasJpeg(canvas)]);
  }finally{canvas.width=canvas.height=1;}
}

export function pdfFilename(tournament){
  const venue=clean(tournament.venue||tournament.name||'reta')
    .normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,65)||'reta';
  const date=clean(tournament.date).replace(/[^\d-]/g,'').slice(0,10);
  return 'RALLY-'+venue+(date?'-'+date:'')+'.pdf';
}


// Individual points, by actual round, using the same validity rule and
// locally overlaid scores as the live classification. A pair's score is
// credited to BOTH players; pending and rest are never recorded as zero.
export function buildRoundReport(tournament,roundRecords,matches,playerName=()=> 'Jugador'){
  const rs=(roundRecords||[]).filter(r=>r.tournamentId===tournament.id);
  const ms=(matches||[]).filter(m=>m.tournamentId===tournament.id);
  const number=v=>{const n=Number(v);return Number.isInteger(n)&&n>0?n:null;};
  const byId=new Map(rs.map(r=>[r.id,number(r.number)]));
  const roundOf=m=>byId.get(m.roundId)??number(m.roundNumber);
  const roundNumbers=unique([...rs.map(r=>number(r.number)),...ms.map(roundOf)].filter(n=>n!==null)).sort(sortNum);
  const ids=unique([...(tournament.playerIds||[]),...(tournament.activePlayerIds||[]),...rs.flatMap(r=>r.rests||[]),...ms.flatMap(m=>[...(m.teamA||[]),...(m.teamB||[])])]);
  const index=new Map(roundNumbers.map((n,i)=>[n,i]));
  const rows=ids.map(id=>({id,name:clean(playerName(id))||'Jugador',played:0,total:0,cells:roundNumbers.map(()=>({scheduled:0,played:0,points:0}))}));
  const byPlayer=new Map(rows.map(r=>[r.id,r]));
  for(const m of ms){
    const ri=index.get(roundOf(m));
    if(ri===undefined)continue;
    const valid=isScoreValid(tournament,m.scoreA,m.scoreB,m);
    for(const [team,score] of [[m.teamA,m.scoreA],[m.teamB,m.scoreB]]){
      for(const id of unique(team||[])){
        const row=byPlayer.get(id),cell=row.cells[ri];
        cell.scheduled++;
        if(valid){const pts=Number(score);cell.played++;cell.points+=pts;row.played++;row.total+=pts;}
      }
    }
  }
  rows.sort((a,b)=>b.total-a.total||a.name.localeCompare(b.name,'es',{sensitivity:'base'})||String(a.id).localeCompare(String(b.id)));
  const roundTotals=roundNumbers.map((_,i)=>rows.reduce((sum,r)=>sum+r.cells[i].points,0));
  const total=roundTotals.reduce((a,b)=>a+b,0);
  return {roundNumbers,rows,roundTotals,total};
}
export function reportCellLabel(cell){
  if(!cell.scheduled)return '—';
  if(!cell.played)return '…';
  return cell.played<cell.scheduled?cell.points+'…':String(cell.points);
}
export function roundReportFilename(tournament){
  return pdfFilename(tournament).replace(/\.pdf$/i,'-puntos-por-ronda.pdf');
}

// Separate, single-page Letter landscape report. Navy heading and grid,
// alternating pale-blue rows, bold sum column and individual round totals.
export async function createRoundReportPdf(tournament,roundRecords,matches,options={}){
  const report=buildRoundReport(tournament,roundRecords,matches,options.playerName);
  if(!report.roundNumbers.length||!report.rows.length)throw new Error('No hay rondas disponibles para el reporte.');
  const canvas=document.createElement('canvas');
  canvas.width=LETTER.width*SCALE;canvas.height=LETTER.height*SCALE;
  const ctx=canvas.getContext('2d');
  ctx.scale(SCALE,SCALE);
  ctx.fillStyle='#fff';ctx.fillRect(0,0,LETTER.width,LETTER.height);
  const navy='#082653',grid='#21466d',blue='#dbeaf7',dark='#172c46';
  const left=24,right=LETTER.width-24,W=right-left,top=57;
  const venue=clean(tournament.venue)||clean(options.clubName)||'RALLY';
  ink(ctx,'Puntos por ronda',left,25,W*.45,18,true,'left',navy);
  const sub=clean(tournament.name)||'Reta';
  ink(ctx,sub+' · '+(tournament.status==='finished'?'Final':'En vivo'),left,43,W*.55,10,false,'left',dark);
  ink(ctx,venue,right,25,W*.52,15,true,'right',navy);
  ink(ctx,printableDate(tournament.date),right,43,W*.42,10,false,'right',dark);
  const n=report.roundNumbers.length;
  const nameW=Math.min(180,Math.max(120,W*.22)),jjW=Math.min(55,W*.075),sumW=Math.min(62,W*.085);
  const roundW=(W-nameW-jjW-sumW)/n;
  const widths=[nameW,jjW,sumW,...Array(n).fill(roundW)];
  const xs=[left];for(const w of widths)xs.push(xs.at(-1)+w);
  const count=report.rows.length+2;
  const rowH=Math.min(37,(LETTER.height-top-55)/count);
  const fontSize=Math.min(16,rowH*.56);
  const pad=Math.min(10,nameW*.06);
  const box=(j,i,value,bold=false,foreground=dark)=>{
    const width=widths[j],x=xs[j],y=top+i*rowH;
    const inset=j===0?pad:Math.min(4,width*.12);
    const size=Math.min(fontSize,j===0?fontSize:Math.max(.25,width*.75));
    ink(ctx,value,j===0?x+inset:x+width/2,y+rowH/2,width-2*inset,size,bold,j===0?'left':'center',foreground);
  };
  const headers=['Player','JJ','Sum',...report.roundNumbers];
  ctx.fillStyle=navy;ctx.fillRect(left,top,W,rowH);
  headers.forEach((v,j)=>box(j,0,v,true,'#fff'));
  report.rows.forEach((r,i)=>{
    ctx.fillStyle=i%2===0?blue:'#fff';ctx.fillRect(left,top+(i+1)*rowH,W,rowH);
    [r.name,r.played,r.total,...r.cells.map(reportCellLabel)].forEach((v,j)=>box(j,i+1,v,j===2));
  });
  const fi=count-1;
  ctx.fillStyle=blue;ctx.fillRect(left,top+fi*rowH,W,rowH);
  ['Total','',report.total,...report.roundTotals].forEach((v,j)=>box(j,fi,v,true,navy));
  const bottom=top+count*rowH;
  const weight=Math.min(.85,rowH*.10,roundW*.09);
  for(let i=1;i<=count;i++)line(ctx,left,top+i*rowH,right,top+i*rowH,grid,weight);
  for(const x of xs){line(ctx,x,top+rowH,x,bottom,grid,weight);line(ctx,x,top,x,top+rowH,'#e4edf9',weight);}
  rect(ctx,left,top,W,bottom-top,grid,weight);
  ink(ctx,'JJ: partidos jugados   ·   Sum: puntos acumulados   ·   —: no jugó   ·   …: marcador pendiente',left,bottom+13,W,9,false,'left',dark);
  if(options.pendingSync)ink(ctx,'Incluye marcadores locales pendientes de sincronizar.',left,bottom+27,W,9,true,'left',dark);
  try{return makePdf([await canvasJpeg(canvas)]);}finally{canvas.width=canvas.height=1;}
}
