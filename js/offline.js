import {CONFIG} from '../config.js';
import {scoreVersion,sameScore,sameVersion} from './plus.js';
const prefix='rally21:'+CONFIG.supabaseUrl+':';
function read(key,fallback){try{return JSON.parse(localStorage.getItem(prefix+key))??fallback;}catch{return fallback;}}
function write(key,value){localStorage.setItem(prefix+key,JSON.stringify(value));}
export function cacheFeed(store){if(!store.demo&&store.revision>=0)try{write('feed',{revision:store.revision,data:store.data});}catch(e){console.warn('Caché no disponible',e);}}
export function restoreFeed(store){const f=read('feed',null);if(!f)return false;store.acceptFeed(f);return true;}
export function cacheAccess(store){if(store.authSession?.user?.id&&store.session?.canEdit)try{write('access',{uid:store.authSession.user.id,owner:store.session.owner,groupIds:store.session.groupIds,email:store.session.email,until:Date.now()+86400000});}catch{} }
export function clearAccess(){try{localStorage.removeItem(prefix+'access');}catch{}}
export function restoreAccess(store){const a=read('access',null);if(a&&a.uid===store.authSession?.user?.id&&a.until>Date.now())store.session={...a,canEdit:true,offlineOnly:true};}
export const queue=store=>read('queue:'+store.authSession?.user?.id,[]);
export function enqueue(store,payload,match){if(!store.authSession?.user?.id||!store.session?.canEdit)throw new Error('Necesitas una sesión previamente autorizada.');const q=queue(store),old=q.find(x=>x.matchId===match.id);const next=q.filter(x=>x.matchId!==match.id);next.push({...payload,base:old?.base||scoreVersion(match),queuedAt:new Date().toISOString()});write('queue:'+store.authSession.user.id,next);}
export function drop(store,id){write('queue:'+store.authSession.user.id,queue(store).filter(x=>x.matchId!==id));}
export function overlay(store,matches){const q=new Map(queue(store).map(x=>[x.matchId,x]));return matches.map(m=>q.has(m.id)?{...m,scoreA:q.get(m.id).scoreA,scoreB:q.get(m.id).scoreB}:m);}
export async function flush(store){if(!navigator.onLine||!store.authSession?.user?.id||!queue(store).length)return;await store.refreshAccess();if(!store.session?.canEdit)throw new Error('Permiso revocado. Los resultados pendientes no se enviaron.');await store.refresh();for(const op of queue(store)){const m=store.data.matches.find(x=>x.id===op.matchId);if(!m)throw new Error('Conflicto: el partido ya no existe. Revisa la cola.');if(sameScore(scoreVersion(m),op)){drop(store,op.matchId);continue;}if(!sameVersion(scoreVersion(m),op.base))throw new Error('Conflicto: otro organizador cambió un resultado pendiente. No se sobrescribió.');await store.write('saveScore',{matchId:op.matchId,scoreA:op.scoreA,scoreB:op.scoreB,expectedScore:op.base});drop(store,op.matchId);}}
