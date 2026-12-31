import {isScoreValid,getRatings,standingsFor,historicalRanking,RANK_POINTS,TIERS} from './scoring.js?v=310';
export const scoreVersion=m=>({scoreA:m.scoreA??null,scoreB:m.scoreB??null,updatedAt:m.updatedAt??null});
export const sameScore=(a,b)=>a.scoreA===b.scoreA&&a.scoreB===b.scoreB;
export const sameVersion=(a,b)=>sameScore(a,b)&&a.updatedAt===b.updatedAt;
export function pendingRound(data,t){return data.rounds.filter(r=>r.tournamentId===t.id).sort((a,b)=>a.number-b.number).find(r=>data.matches.some(m=>m.roundId===r.id&&!isScoreValid(t,m.scoreA,m.scoreB,m)));}
export function pairStats(data,id,group='all'){
 const partners=new Map(),rivals=new Map(),ts=new Map(data.tournaments.filter(t=>group==='all'||t.groupId===group).map(t=>[t.id,t]));
 const add=(map,k,win)=>{const x=map.get(k)||{id:k,played:0,won:0};x.played++;x.won+=win;map.set(k,x);};
 for(const m of data.matches){const t=ts.get(m.tournamentId);if(!t||!isScoreValid(t,m.scoreA,m.scoreB,m))continue;const a=m.teamA.includes(id),b=m.teamB.includes(id);if(!a&&!b)continue;const own=a?m.teamA:m.teamB,other=a?m.teamB:m.teamA,win=Number(a?m.scoreA>m.scoreB:m.scoreB>m.scoreA);own.filter(x=>x!==id).forEach(x=>add(partners,x,win));other.forEach(x=>add(rivals,x,win));}
 const sorted=m=>[...m.values()].sort((a,b)=>b.played-a.played||b.won-a.won||a.id.localeCompare(b.id));return {partners:sorted(partners),rivals:sorted(rivals)};
}
export function eloTimeline(data,id,group='all'){
 const tours=data.tournaments.filter(t=>group==='all'||t.groupId===group).sort((a,b)=>a.date.localeCompare(b.date)||a.createdAt.localeCompare(b.createdAt));
 const dates=[...new Set(tours.filter(t=>data.matches.some(m=>m.tournamentId===t.id&&[...m.teamA,...m.teamB].includes(id)&&isScoreValid(t,m.scoreA,m.scoreB,m))).map(t=>t.date))];
 return dates.map(date=>({date,elo:Math.round(getRatings({...data,tournaments:tours.filter(t=>t.date<=date)},group)[id]||1500)}));
}
export function medals(data,id,group='all'){
 const count=[0,0,0];for(const t of data.tournaments.filter(t=>t.status==='finished'&&(group==='all'||t.groupId===group))){const rows=standingsFor(t,data.matches).filter(x=>x.played);let rank=0;rows.forEach((r,i)=>{if(i===0||r.average!==rows[i-1].average||r.won!==rows[i-1].won||r.differential!==rows[i-1].differential)rank=i;if(r.playerId===id&&rank<3)count[rank]++;});}return count;
}
export function seasonRanking(data,group,from,to){
 const scores=new Map();
 for(const t of data.tournaments.filter(t=>t.status==='finished'&&(group==='all'||t.groupId===group)&&t.date>=from&&t.date<=to)){
  const rows=standingsFor(t,data.matches).filter(r=>r.played);let rank=0;
  rows.forEach((r,i)=>{if(i===0||r.average!==rows[i-1].average||r.won!==rows[i-1].won||r.differential!==rows[i-1].differential)rank=i;
   const points=Math.round(RANK_POINTS[Math.min(rank,RANK_POINTS.length-1)]*(TIERS[t.tier]||1));const a=scores.get(r.playerId)||[];a.push({tournamentId:t.id,points,date:t.date,rank:rank+1});scores.set(r.playerId,a);});
 }
 const eligible=data.players.filter(p=>group==='all'||data.groups.find(g=>g.id===group)?.memberIds.includes(p.id)||scores.has(p.id));
 return eligible.map(p=>{const results=scores.get(p.id)||[];return {playerId:p.id,name:p.name,points:results.reduce((n,r)=>n+r.points,0),tournaments:results.length,results};}).sort((a,b)=>b.points-a.points||b.tournaments-a.tournaments||a.name.localeCompare(b.name,'es'));
}

// Public tournament links contain only the tournament ID, never profile credentials.
export function tournamentUrl(id,base){const u=new URL('./espectador.html',base);u.searchParams.set('torneo',id);return u.href;}
export function sharedTournamentId(base){const u=new URL(base);if(u.hash.startsWith('#mi-perfil/'))return null;const m=u.hash.match(/^#torneo\/([^/]+)$/);if(m){try{return decodeURIComponent(m[1]);}catch{return null;}}return u.searchParams.get('torneo')||null;}
