const wardSeconds = 5;
const wardReduction = 35;
const oilBase=35;
// Potions are consumables. Older save ranks no longer change their potency.
export function inheritOil(){return {oilRank:0,oilFailures:0,oilInherited:0}}
export function normalizeOil(run){Object.assign(run,inheritOil())}
export function oilHealing(){return oilBase}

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
  ember:draught('emberFlasks','화염 기름','주변 일반 적에게 화염 표식 · 4초 안에 처치 시 폭발',22,5,'#ff884b'),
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

export function potionDescription(run, id) {return potions[id].description}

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
