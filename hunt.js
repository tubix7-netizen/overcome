import {gearQuality,gearSlotNames,rollFieldGear} from './equipment.js';
import {gearFamilies,preferredFamily} from './gear-builds.js';
import {roomRandom} from './pilgrimage-economy.js';

const families=Object.entries(gearFamilies).map(([id,entry])=>({id,name:entry.name,description:entry.effect}));
const slots=Object.entries(gearSlotNames).map(([id,name])=>({id,name}));

function targetRooms(map){
  const rooms=new Map(map.rooms.filter(room=>room.kind!=='boss').map(room=>[room.id,room]));
  const distance=new Map([[map.current,0]]);
  for(const [id,steps] of distance){
    for(const next of rooms.get(id)?.neighbors||[]){
      if(rooms.has(next)&&!distance.has(next))distance.set(next,steps+1);
    }
  }
  return [...rooms.values()].filter(room=>room.kind==='normal'&&!room.cleared&&distance.has(room.id))
    .sort((a,b)=>Number(b.neighbors.length===1)-Number(a.neighbors.length===1)||
      distance.get(a.id)-distance.get(b.id)||a.id-b.id)
    .slice(0,2).map(room=>room.id);
}

export function huntOptions(state){
  const run=state.run,map=run.map;
  if(run.phase!=='map'||!map||!['shop','workshop'].includes(map.rooms.find(room=>room.id===map.current)?.kind))return null;
  const hunt=map.hunt;
  if(hunt){
    const remaining=hunt.targets.filter(id=>!map.rooms.find(room=>room.id===id)?.cleared).length;
    return {status:remaining?'active':'completed',family:gearFamilies[hunt.family].name,slot:gearSlotNames[hunt.slot],
      remaining,total:hunt.targets.length};
  }
  const targets=targetRooms(map),cost=targets.length===2?32:24;
  return {status:targets.length?'ready':'unavailable',available:targets.length>0&&(run.gold||0)>=cost,
    total:targets.length,cost,families:families.filter(({id})=>!gearFamilies[id].weapons||gearFamilies[id].weapons.includes(run.weapon)),
    slots,preferred:preferredFamily(run.weapon)};
}

export function commissionHunt(state,family,slot){
  const offer=huntOptions(state);
  if(offer?.status!=='ready'||!offer.available||!offer.families.some(entry=>entry.id===family)||!Object.hasOwn(gearSlotNames,slot))return false;
  const run=state.run,targets=targetRooms(run.map);
  run.gold-=offer.cost;
  run.map.hunt={family,slot,targets};
  return true;
}

export function huntTarget(map,room){
  const index=map?.hunt?.targets.indexOf(room?.id)??-1;
  if(index<0||room.cleared)return null;
  return index===map.hunt.targets.length-1?'captain':'trail';
}

export function recordHuntClear(state,room){
  const run=state.run,map=run.map,hunt=map.hunt;
  if(!hunt?.targets.includes(room.id))return;
  const remaining=hunt.targets.filter(id=>!map.rooms.find(q=>q.id===id)?.cleared).length;
  if(remaining){
    room.huntResult='수색 의뢰 · 표식 '+remaining+'곳 남음';
    return;
  }
  const random=roomRandom(map.seed,'hunt '+hunt.family+' '+hunt.slot);
  const quality=gearQuality('hunt',random(),run.tribulation);
  room.lootGear=rollFieldGear(state,random,{quality,family:hunt.family,slot:hunt.slot});
  const dust=hunt.targets.length+1;
  run.goldDust=(run.goldDust||0)+dust;
  room.huntResult='수색 의뢰 완료 · '+gearFamilies[hunt.family].name+' '+gearSlotNames[hunt.slot]+' · 정금 '+dust+'개';
}

export function sanitizeHunt(map){
  const hunt=map.hunt;
  if(!hunt||!Object.hasOwn(gearFamilies,hunt.family)||!Object.hasOwn(gearSlotNames,hunt.slot)||!Array.isArray(hunt.targets)){
    delete map.hunt;
    return;
  }
  const targets=[...new Set(hunt.targets)].filter(id=>map.rooms.some(q=>q.id===id&&q.kind==='normal')).slice(0,2);
  if(targets.length)map.hunt={family:hunt.family,slot:hunt.slot,targets};
  else delete map.hunt;
}
