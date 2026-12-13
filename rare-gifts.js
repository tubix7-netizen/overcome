import {roomRandom} from './pilgrimage-economy.js';
import {rareId} from './rare-sites.js';
import {uniqueGear,lanternLegends} from './unique-gear.js';
import {grantEventGear} from './equipment.js';
import {trainingUpgrades,applyTrainingCard} from './arts.js';

export const fruits=[
  {id:'ruby',name:'홍옥 석류',benefit:'공격력 +4',tint:'#e24e50'},
  {id:'pearl',name:'진주 석류',benefit:'최대 생명 +24 · 생명 48 회복',tint:'#f7d79c'},
  {id:'iris',name:'자주 석류',benefit:'공격력 +2 · 최대 생명 +12 · 생명 24 회복',tint:'#bb77ce'}
];
export function vaultChoices(room){
  const random=roomRandom(room.layoutSeed,'glass vault');
  return [true,false].map(weapon=>{
    const ids=lanternLegends.filter(id=>(uniqueGear[id].slot==='weapon')===weapon);
    return ids[Math.floor(random()*ids.length)];
  });
}
export function activeSite(state,room){
  const run=state?.run,map=run?.map;
  return !!(room&&rareId(room.kind)&&run?.phase==='map'&&!run.visitingVillage&&room.cleared&&
    room.offeringAvailable===true&&map?.current===room.id&&map.rooms.includes(room));
}
// Rotation counters are the only puzzle state in a save. Goals are
// reconstructed from the floor seed even after closing a half-solved dial.
export function resonance(room){
  const stars=room.kind==='observatory',base=stars?4:3,n=stars?3:4;
  const r=roomRandom(room.layoutSeed,stars?'polar sky':'lyre');
  const target=Array.from({length:n},()=>stars?0:Math.floor(r()*3));
  const values=target.map((goal,i)=>{
    const a=room.tones?.[i],fallback=(goal+1+Math.floor(r()*(base-1)))%base;
    return Number.isInteger(a)&&a>=0&&a<base?a:fallback;
  });
  return {target,values,base,solved:values.every((v,i)=>v===target[i])};
}
const puzzle=room=>['observatory','echoHall'].includes(room.kind);
export function turnSite(state,room,i){
  if(!activeSite(state,room)||!puzzle(room)||!Number.isInteger(i))return null;
  const {values,base,solved}=resonance(room);
  if(i<0||i>=values.length||solved)return null;
  values[i]=(values[i]+1)%base;room.tones=values;
  return resonance(room);
}
export function echoCard(run,room){
  const pool=trainingUpgrades(run);
  return pool[(room.layoutSeed>>>0)%pool.length];
}
export function takeGift(state,room,choice){
  if(!activeSite(state,room)||puzzle(room)&&!resonance(room).solved)return null;
  const run=state.run;
  let item,message;
  switch(room.kind){
    case 'vault':{
      if(!vaultChoices(room).includes(choice))return null;
      item=grantEventGear(state,room,'legend',{unique:choice});
      if(!item)return null;
      message=item.name;
      break;
    }
    case 'observatory':
      run.rerolls=(run.rerolls||0)+2;
      run.gracePending=(run.gracePending||0)+1;
      message='은사 선택 1회 · 다시 뽑기 +2';
      break;
    case 'orchard':{
      const fruit=fruits.find(v=>v.id===choice);if(!fruit)return null;
      const life=choice==='pearl'?24:choice==='iris'?12:0;
      run.attackBonus+=choice==='ruby'?4:choice==='iris'?2:0;
      run.maxHp+=life;run.hp=Math.min(run.maxHp,run.hp+life*2);
      message=fruit.name+' · '+fruit.benefit;
      break;
    }
    case 'echoHall':{
      const card=echoCard(run,room);
      const upgraded=card&&applyTrainingCard(run,card);
      if(!upgraded)run.rerolls=(run.rerolls||0)+2;
      run.goldDust=(run.goldDust||0)+8;
      message='정금 +8 · '+(upgraded?(card.name||card.title||'익힌 수련')+' 강화':'다시 뽑기 +2');
      break;
    }
    default:return null;
  }
  room.offeringAvailable=false;room.siteReceipt=message;delete room.tones;
  return {message,item};
}
