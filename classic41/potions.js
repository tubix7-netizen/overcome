const wardSeconds = 5;
const wardReduction = 35;
const oilBase=35,oilStep=10;
export const pitcherBonus=10;
// Each entry describes one attempt to move from the current rank to the next.
const oilSteps=[
  {price:30,chance:100},{price:50,chance:85},{price:75,chance:70},
  {price:105,chance:55},{price:140,chance:40}
];
const cap=(n,max)=>Number.isSafeInteger(n)?Math.max(0,Math.min(n,max)):0;
const oilRank=run=>cap(run.oilRank,oilSteps.length);
const failures=(run,rank)=>rank>0&&rank<oilSteps.length?cap(run.oilFailures,2):0;
// The bottle and its failure streak travel with the save. Only inherited
// upgrades ramp up with church progress. A purchase always adds ten now.
export function inheritOil(previous={}){
  const rank=oilRank(previous);
  return {oilRank:rank,oilFailures:failures(previous,rank),oilInherited:rank};
}
export function normalizeOil(run,saved=run){
  run.oilRank=oilRank(run);
  run.oilFailures=failures(run,run.oilRank);
  // A journey begun before inheritance already paid for all of its ranks.
  run.oilInherited=cap(saved.oilInherited,run.oilRank);
}
function activeOilRank(run){
  const rank=oilRank(run),inherited=cap(run.oilInherited,rank);
  if(inherited<=2)return rank;
  const cleared=new Set(run.clearedChurches||[]).size;
  return rank-Math.max(0,inherited-2-cleared);
}
export function oilHealing(run){
  return oilBase+oilStep*activeOilRank(run)+(Array.isArray(run.items)&&run.items.includes('pitcher')?pitcherBonus:0);
}
export function oilUpgrade(run){
  const rank=oilRank(run),misses=failures(run,rank),current=oilHealing(run);
  const step=oilSteps[rank],guaranteed=misses===2;
  return {rank,active:activeOilRank(run),misses,current,limit:oilSteps.length,guaranteed,maxed:!step,
    next:step?current+oilStep:null,price:step?.price??null,chance:guaranteed?100:step?.chance??null};
}
const draught=(stock,name,description,price,radius,color)=>({
  tactical:true,stock,name,description,price,radius,color,duration:wardSeconds
});

export const potions = {
  heal: {name:'기름병', duration:wardSeconds, description:`생명 ${oilBase} 회복`, stock:'potions'},
  ward: {name:'포도주 부대', description:`전투 중 ${wardSeconds}초간 받는 피해 ${wardReduction}% 감소`,
    stock:'wardPotions', duration:wardSeconds, damageScale:1-wardReduction/100},
  dew:draught('dewFlasks','새벽 이슬','마나 35% 회복 · 기술 대기 시간 1.4초 단축',26,1.6,'#97ceff'),
  stride:draught('strideFlasks','들꿀','냉각 해제 · 대시 1회 충전 · 0.8초 무적',23,1.8,'#ffcd6b'),
  frost:draught('frostFlasks','서리수','주변 적 3초 냉각 · 일반 적 1.4초 속박',24,4.2,'#82edff'),
  ember:draught('emberFlasks','불씨 기름','주변 일반 적에 불씨 · 4초 안에 처치 시 폭발',22,5,'#ff884b'),
  gale:draught('galeFlasks','바람의 향유','주변 일반 탄환 제거 · 탄환당 마나 +4, 최대 20',26,4.4,'#94ffcd')
};

export const draughtIds=Object.keys(potions).filter(id=>potions[id].tactical);
export function selectedPotion(state) {
  return Object.hasOwn(potions, state.potionSlot) ? state.potionSlot : 'heal';
}

export function equipPotion(state, id) {
  if (!Object.hasOwn(potions, id) || selectedPotion(state) === id) return false;
  state.potionSlot = id;
  return true;
}

export function potionCount(run, id) {
  const count = run[potions[id].stock];
  return Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0;
}

export function potionDescription(run, id) {
  if(id!=='heal')return potions[id].description;
  const rank=oilRank(run),active=activeOilRank(run);
  return '생명 '+oilHealing(run)+' 회복'+(rank?' · '+active+(active<rank?'/'+rank:'')+'강':'');
}

export function grantPotion(run, id) {
  run[potions[id].stock] = potionCount(run, id) + 1;
}

export function roomPotion(room) {
  // A room's reward preview and its cleared reward use the same seeded type.
  return Number.isSafeInteger(room.layoutSeed) && room.layoutSeed % 3 === 0 ? 'ward' : 'heal';
}

export function canUseQuickPotion(state, hp, inCombat, wardActive = false) {
  const run = state.run, id = selectedPotion(state);
  if (run.vows?.fasting || !(hp > 0) || !potionCount(run, id)) return false;
  if(inCombat&&wardActive)return false;
  return id==='heal'?hp<run.maxHp:inCombat;
}
