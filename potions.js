const wardSeconds = 5;
const wardReduction = 35;

export const potions = {
  heal: {name:'회복 물약', description:'최대 생명의 35% 회복', stock:'potions', icon:'ico-potion-heal'},
  ward: {name:'수호 물약', description:`전투 중 ${wardSeconds}초간 받는 피해 ${wardReduction}% 감소`,
    stock:'wardPotions', icon:'ico-potion-ward', duration:wardSeconds, damageScale:1-wardReduction/100}
};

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
  return id === 'heal' && run.items?.includes('pitcher') ? '최대 생명의 45% 회복' : potions[id].description;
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
  return id === 'heal' ? hp < run.maxHp : inCombat && !wardActive;
}
