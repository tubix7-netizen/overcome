import {ensureGear,equipItem,gearSlotNames,wornItems} from './equipment.js';
import {songSeats,setPiece,songStore} from './songs.js';
import {equipTechnique} from './techniques.js';
import {normalizeWeave} from './weave.js';

// 세팅: gear, songs, arts and weave kept together, so a build the pilgrim made
// can be put on again in one touch (엡 6:13). Its heroic pieces go on to the next run.
export const fitCount=3;
const plain=v=>v&&typeof v==='object'&&!Array.isArray(v);
const text=v=>typeof v==='string'&&v.length<80?v:null;
const texts=raw=>Object.fromEntries(Object.entries(plain(raw)?raw:{}).filter(([k,v])=>text(k)&&text(v)).slice(0,24));

function normalizeFit(raw){
  if(!plain(raw)||!plain(raw.gear))return null;
  const gear={};
  for(const slot of Object.keys(gearSlotNames))if(text(raw.gear[slot]))gear[slot]=raw.gear[slot];
  const songs=Array.isArray(raw.songs)?raw.songs.slice(0,3).map(s=>songSeats.map((_,i)=>text(Array.isArray(s)?s[i]:null))):[];
  return {weapon:text(raw.weapon)||'sword',gear,songs,techniques:texts(raw.techniques),forms:texts(raw.forms),
    weave:normalizeWeave(raw.weave)};
}
// Heroic pieces outlast a journey, so a set built from them does as well.
export function keepFits(raw,inventory){
  const held=new Set(inventory.map(i=>i.id));
  const kept=normalizeFits(raw).map(fit=>{
    if(!fit)return null;
    const gear=Object.fromEntries(Object.entries(fit.gear).filter(([,id])=>held.has(id)));
    return Object.keys(gear).length?{...fit,gear}:null;
  });
  return kept.some(Boolean)?kept:null;
}
export const normalizeFits=raw=>Array.from({length:fitCount},(_,i)=>normalizeFit(Array.isArray(raw)?raw[i]:null));

export function currentFit(state){
  const run=ensureGear(state);
  return {weapon:run.weapon||'sword',gear:Object.fromEntries(wornItems(run).map(i=>[i.slot,i.id])),
    songs:songStore(state).list.map(s=>[s.when,s.hue,s.form,...s.add]),
    techniques:{...run.techniques},forms:{...run.techniqueFormLoadout},
    weave:normalizeWeave(run.weave)};
}
const same=(a,b)=>{
  const keys=o=>Object.keys(o||{}).filter(k=>o[k]!=null).sort();
  if(a===b||a==null&&b==null)return true;
  if(typeof a!=='object'||typeof b!=='object'||!a||!b)return false;
  const x=keys(a),y=keys(b);
  return x.length===y.length&&x.every((k,i)=>k===y[i]&&same(a[k],b[k]));
};
// What a saved set would look like today: some of its gear may have been
// sold or melted since, and another calling cannot lift every weapon.
export function fitStates(state){
  const run=ensureGear(state),now=currentFit(state),held=new Set(run.inventory.map(i=>i.id));
  return normalizeFits(run.fits).map((fit,index)=>{
    if(!fit)return {index,saved:false,worn:false,missing:0,pieces:0};
    const ids=Object.values(fit.gear),missing=ids.filter(id=>!held.has(id)).length;
    const gear=Object.fromEntries(Object.entries(fit.gear).filter(([,id])=>held.has(id)));
    return {index,saved:true,pieces:ids.length,missing,worn:same({...fit,gear},now)};
  });
}
export function saveFit(state,index){
  const run=ensureGear(state);
  if(!Number.isInteger(index)||index<0||index>=fitCount)return false;
  run.fits=normalizeFits(run.fits);run.fits[index]=currentFit(state);
  return true;
}
export function wearFit(state,index){
  const run=ensureGear(state),fit=normalizeFits(run.fits)[index];
  if(!fit)return null;
  const held=new Set(run.inventory.map(i=>i.id));let changed=0,missing=0;
  for(const slot of Object.keys(gearSlotNames)){
    const want=fit.gear[slot],have=run.equipment[slot];
    if(want===have)continue;
    if(want&&!held.has(want)){missing++;continue}
    if(want?equipItem(state,want):equipItem(state,have))changed++;
  }
  // Two passes: a moment or melody traded between songs lands on the second.
  for(let pass=0;pass<2;pass++)fit.songs.forEach((seats,song)=>seats.forEach((id,seat)=>{
    const now=songStore(state).list[song];
    if((seat<3?now?.[songSeats[seat][0]]:now?.add[seat-3])!==id)setPiece(state,song,seat,id);
  }));
  if(fit.weapon===(run.weapon||'sword')){
    // Origins first: a slot the set left alone goes back to its own art.
    for(const key of new Set([...Object.keys(run.techniques||{}),...Object.keys(fit.techniques)])){
      if(fit.techniques[key])equipTechnique(run,key,fit.techniques[key]);
      else if(!equipTechnique(run,key,'origin')&&run.techniques)delete run.techniques[key];
    }
    if(Object.keys(fit.forms).length)run.techniqueFormLoadout={...fit.forms};else delete run.techniqueFormLoadout;
  }
  run.weave=fit.weave;
  return {changed,missing};
}
