// The recipe is part of the loadout. Readiness belongs only to the current
// encounter and follows the simulation clock, including pause and hit stop.
export const weaveTriggers={
  rhythm:{name:'연타',description:'평타 3회 적중 · 간격 2.5초 이내',rest:4},
  charge:{name:'집중',description:'2단계 이상 모아치기 적중. 3단계면 쓴 기술 대기 −1초',rest:5},
  evade:{name:'반격',description:'완벽 회피 또는 탄환 반사. 다른 기술 대기 −1초',rest:2}
};
export const weaveEffects={
  basic:{name:'숨 고르기',description:'쓴 마나 중 최대 8을 돌려받습니다.',bonus:'',color:'#f0d8ab',icon:'chalice'},
  watchman:{name:'반격 방패',description:'0.8초간 피해를 막고, 처음 막은 순간 주위에 충격파를 냅니다.',bonus:'방어가 1.2초로 늘고 반격 시 대시 1회 회복',color:'#ffe08a',icon:'shield'},
  scout:{name:'추격 사격',description:'기술을 쓴 자리에서 표적을 향해 관통 화살 두 발을 잇달아 쏩니다.',bonus:'세 번째 화살을 발사해 적을 냉각',color:'#8ff1d9',icon:'pierce'},
  cantor:{name:'서리 소용돌이',description:'표적 주변 적을 끌어모아 냉각합니다. 이어서 번개로 깨뜨리거나 불로 녹이세요.',bonus:'0.65초 뒤 한 번 더 끌어모아 냉각',color:'#9fe6ff',icon:'frost'},
  warder:{name:'파쇄의 추',description:'표적 자리에 무거운 추가 떨어져 일반 적을 잠시 멈추고 보스의 경직을 24 쌓습니다.',bonus:'여진이 한 번 더 일어나 경직 12 추가',color:'#ddbcff',icon:'burst'},
  kindler:{name:'불길',description:'표적 자리에 불을 붙여 1.6초 동안 세 번 폭발시킵니다. 적을 불길 위에 붙잡아 두세요.',bonus:'첫 폭발로 맞힌 적마다 마나 3 회복, 최대 9',color:'#ffac73',icon:'fire'},
  wayfarer:{name:'바람길',description:'대시 1회 회복. 3초 안에 대시하면 출발점과 도착점에서 바람이 터집니다.',bonus:'도착점의 적을 냉각하고 안쪽으로 당김',color:'#a6f7c8',icon:'dash'}
};
const known=(list,key)=>typeof key==='string'&&Object.hasOwn(list,key);
export function normalizeWeave(raw){
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
  const pick=i=>Array.isArray(raw.slots)&&known(weaveEffects,raw.slots[i])?raw.slots[i]:'auto';
  return {trigger:known(weaveTriggers,raw.trigger)?raw.trigger:'rhythm',slots:[pick(0),pick(1),pick(2)]};
}
// An unequipped preference sleeps until the family is worn again. Pick the
// strongest available offensive/defensive alternatives, breaking ties by role.
const priorities=[
  ['scout','kindler','warder','cantor','wayfarer','watchman'],
  ['watchman','wayfarer','cantor','warder','scout','kindler'],
  ['cantor','warder','kindler','scout','wayfarer','watchman']
];
export function weavePlan(actor){
  const counts=actor.familyCounts||{},recipe=normalizeWeave(actor.weave);
  const slots=[],chosen=new Set();
  for(const [i,order] of priorities.entries()){
    const wanted=recipe?.slots[i];
    const available=order.filter(id=>counts[id]>0).sort((a,b)=>counts[b]-counts[a]);
    const auto=available.find(id=>!chosen.has(id))||available[0]||'basic';
    const id=wanted==='basic'||available.includes(wanted)?wanted:auto;
    slots.push(id);chosen.add(id);
  }
  return {trigger:recipe?.trigger||'rhythm',slots};
}
export function createWeave(actor,rapid=false){
  const {trigger:preferred,slots}=weavePlan(actor);
  const trigger=rapid&&preferred==='charge'?'rhythm':preferred;
  let steps=0,last=-Infinity,until=0,rest=0,empowered=false,notice=null;
  function prepare(time,event,entry,level=0){
    if(event!==trigger||actor.mounted)return false;
    // A spread, a piercing shot and a multi-target arc share one release.
    // Spend its token even if a previous link is still ready.
    if(event==='rhythm'){
      if(!entry||entry.counted)return false;
      entry.counted=true;
    }
    if(time<until||time<rest)return false;
    if(event==='rhythm'){
      steps=time-last<=2.5?steps+1:1;
      last=time;
      if(steps<3)return false;
    }
    if(event==='charge'&&level<2)return false;
    until=time+5;steps=0;empowered=event==='charge'&&level===3;
    return true;
  }
  function spend(time,index){
    if(actor.mounted||time>=until||!Number.isInteger(index)||!slots[index])return null;
    const id=slots[index];
    until=0;rest=time+weaveTriggers[trigger].rest;
    notice={id,until:time+1.1};
    return {id,paired:actor.familyCounts?.[id]>=2,refund:empowered?'self':trigger==='evade'?'others':null};
  }
  function hud(time){
    if(actor.mounted)return null;
    return {trigger,slots,steps:time-last<=2.5?steps:0,ready:time<until,seconds:Math.max(0,until-time),
      wait:Math.max(0,rest-time),empowered:time<until&&empowered,used:notice?.until>time?notice.id:null};
  }
  return {prepare,spend,hud,slots};
}
