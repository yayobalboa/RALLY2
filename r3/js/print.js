// RALLY 3.0.3 — client-side printable score sheets. No network or database writes.
// The PDF pages are rendered at 216 dpi, preserving Spanish accents and system fonts.
import {isScoreValid} from './scoring.js';

const LETTER = {width:792,height:612};
const SCALE = 3, MARGIN = 30, PER_PAGE = 10;
const PREMIER_LOGO = 'data:image/png;base64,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';
const RALLY_PATH = 'M13 50V14h20c11 0 18 6 18 16 0 7-3 11-9 14l10 6H35l-9-7h-2v7H13zm11-18h9c4 0 6-1 6-5s-2-5-6-5h-9v10z';
const clean = value => String(value ?? '').replace(/\s+/gu,' ').trim();
const validCourt = value => Number.isInteger(Number(value)) && Number(value)>0;
const sortNum = (a,b) => a-b;
const unique = a => [...new Set(a)];

export function printablePages(tournament, matches, {pendingOnly=false}={}) {
  const ms = matches.filter(m=>m.tournamentId===tournament.id &&
    validCourt(m.court) && Number.isInteger(Number(m.roundNumber)) && Number(m.roundNumber)>0 &&
    (!pendingOnly || !isScoreValid(tournament,m.scoreA,m.scoreB,m)));
  if (!ms.length) return [];
  const courts = unique(ms.map(m=>Number(m.court))).sort(sortNum);
  const lookup = new Map();
  for (const m of ms) {
    const key = Number(m.court)+':'+Number(m.roundNumber);
    if (lookup.has(key)) throw new Error('Hay dos partidos en la misma cancha y ronda. Revisa la programación antes de imprimir.');
    lookup.set(key,m);
  }
  const pages = [];
  // Group a maximum of two courts per sheet, keeping the original round number.
  // Empty cells mean that court has no selected match in that round.
  for(let c=0;c<courts.length;c+=2){
    const group = courts.slice(c,c+2);
    const rs = unique(ms.filter(m=>group.includes(Number(m.court))).map(m=>Number(m.roundNumber))).sort(sortNum);
    for(let i=0;i<rs.length;i+=PER_PAGE){
      pages.push({courts:group,rows:rs.slice(i,i+PER_PAGE).map(number=>({
        number,matches:group.map(court=>lookup.get(court+':'+number)??null)
      }))});
    }
  }
  return pages;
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
  if (!s) return;
  font(ctx,size,bold);
  const measured=ctx.measureText(s).width;
  if(measured>width)font(ctx,Math.max(7.5,size*width/measured),bold);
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
  ink(ctx,info.tournamentName,MARGIN,92,W*.61,11,true);
  ink(ctx,info.pendingOnly?'Solo partidos pendientes':'Todos los partidos',headingX,92,W*.38,10,false,'right');
  const top=108, headH=30, rowH=42;
  const panelW=W/p.courts.length;
  for(let ci=0;ci<p.courts.length;ci++){
    const left=MARGIN+ci*panelW;
    const right=left+panelW;
    const roundW=32, scoreW=36, teamW=(panelW-roundW-2*scoreW)/2;
    const a=left+roundW, scoreA=a+teamW, b=scoreA+scoreW, scoreB=b+teamW;
    const bottom=top+headH+rowH*p.rows.length;
    // Narrow boxes are kept blank for handwriting.
    rect(ctx,left,top,panelW,bottom-top,'#333',.9);
    ctx.fillStyle='#f0f0f0';ctx.fillRect(left+.5,top+.5,panelW-1,headH-1);
    ink(ctx,clean(info.courtLabels[p.courts[ci]])||'CANCHA '+p.courts[ci],left+panelW/2,top+headH/2,panelW-12,15,true,'center');
    line(ctx,left,top+headH,right,top+headH,'#333',.9);
    for(const x of [a,scoreA,b,scoreB])line(ctx,x,top+headH,x,bottom);
    for(let ri=0;ri<p.rows.length;ri++){
      const r=p.rows[ri], m=r.matches[ci], y=top+headH+ri*rowH;
      if(ri)line(ctx,left,y,right,y);
      ink(ctx,String(r.number),left+roundW/2,y+(m&&info.format==='firstTo'?15:rowH/2),roundW-5,11,true,'center');
      if(m&&info.format==='firstTo')ink(ctx,'a '+(m.target??info.target),left+roundW/2,y+30,roundW-5,8,false,'center','#555');
      if(!m){
        ctx.fillStyle='#f5f5f5';ctx.fillRect(a+.5,y+.5,right-a-1,rowH-1);
        ink(ctx,'Sin partido',a+(right-a)/2,y+rowH/2,right-a-12,11,false,'center','#555');
        continue;
      }
      for(const [team,x] of [[m.teamA,a],[m.teamB,b]]){
        const players=(team||[]).map(id=>info.playerName(id)||'Jugador');
        const size=p.courts.length===1?15:12.5;
        ink(ctx,players[0]||'Jugador',x+7,y+13,teamW-14,size,true);
        ink(ctx,players[1]||'Jugador',x+7,y+29,teamW-14,size,false);
      }
      if(info.includeScores){
        if(m.scoreA!=null&&m.scoreA!=='')ink(ctx,m.scoreA,scoreA+scoreW/2,y+rowH/2,scoreW-5,18,true,'center');
        if(m.scoreB!=null&&m.scoreB!=='')ink(ctx,m.scoreB,scoreB+scoreW/2,y+rowH/2,scoreW-5,18,true,'center');
      }
    }
  }
  const bottom=top+headH+rowH*p.rows.length;
  const footerY=Math.max(bottom+15,566);
  line(ctx,MARGIN,footerY-8,headingX,footerY-8,'#aaa',.5);
  ink(ctx,'Generado '+info.generatedAt+' · Verifica cambios en RALLY',MARGIN,footerY+2,W-95,8.5,false,'left','#555');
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
  const info={
    venue:clean(tournament.venue)||clean(options.clubName)||clean(tournament.name)||'Reta',
    date:printableDate(tournament.date),
    tournamentName:clean(tournament.name)||'Reta',
    format:tournament.format,target:tournament.target,
    playerName:options.playerName||(()=> 'Jugador'),courtLabels:options.courtLabels||{},
    includeScores:!!options.includeScores,pendingOnly:!!options.pendingOnly,
    pendingSync:!!options.pendingSync,
    generatedAt:new Date().toLocaleString('es-MX',{dateStyle:'short',timeStyle:'short'})
  };
  const logo=await loadLogo();
  const canvas=document.createElement('canvas'), images=[];
  try{
    for(let i=0;i<pages.length;i++){
      drawPage(canvas,pages[i],i,pages.length,info,logo);
      images.push(await canvasJpeg(canvas));
    }
  }finally{canvas.width=canvas.height=1;}
  return makePdf(images);
}

export function pdfFilename(tournament){
  const venue=clean(tournament.venue||tournament.name||'reta')
    .normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,65)||'reta';
  const date=clean(tournament.date).replace(/[^\d-]/g,'').slice(0,10);
  return 'RALLY-'+venue+(date?'-'+date:'')+'.pdf';
}
