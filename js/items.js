'use strict';
// ───────── 장비 (디아블로식 랜덤 옵션 + 하나님의 전신갑주 세트, 엡 6:13-17) ─────────
G.SLOTS = [
  { id: 'weapon', name: '무기', icon: '⚔️', main: 'atk' },
  { id: 'helm', name: '투구', icon: '⛑️', main: 'hp' },
  { id: 'armor', name: '갑옷', icon: '🦺', main: 'dr' },
  { id: 'belt', name: '허리띠', icon: '🎗️', main: 'crit' },
  { id: 'boots', name: '신발', icon: '👢', main: 'spd' },
  { id: 'shield', name: '방패', icon: '🛡️', main: 'dr' },
];
G.SLOT = Object.fromEntries(G.SLOTS.map(s => [s.id, s]));

G.IRAR = {
  common: { name: '일반', color: '#c9d1d9', n: 0, mul: 1, value: 8, w: 55 },
  rare: { name: '희귀', color: '#4da3ff', n: 1, mul: 1.15, value: 20, w: 30 },
  epic: { name: '영웅', color: '#b06cff', n: 2, mul: 1.3, value: 45, w: 12 },
  legend: { name: '전설', color: '#ff9f1c', n: 3, mul: 1.55, value: 90, w: 3 },
  set: { name: '세트', color: '#3ee07a', n: 2, mul: 1.5, value: 80, w: 0 },
};

// 옵션: v는 소수(0.06 = 6%) 또는 정수(체력)
G.AFFIX = {
  atk: { name: '공격력', min: 0.03, max: 0.07, pct: true },
  hp: { name: '최대 체력', min: 10, max: 24, pct: false },
  crit: { name: '치명타 확률', min: 0.02, max: 0.05, pct: true },
  critDmg: { name: '치명타 피해', min: 0.1, max: 0.22, pct: true },
  aspd: { name: '공격속도', min: 0.04, max: 0.09, pct: true },
  spd: { name: '이동속도', min: 0.03, max: 0.07, pct: true },
  cdr: { name: '쿨타임 감소', min: 0.04, max: 0.09, pct: true },
  dr: { name: '받는 피해 감소', min: 0.03, max: 0.06, pct: true },
  ls: { name: '흡혈', min: 0.005, max: 0.012, pct: true },
  gold: { name: '골드 획득', min: 0.08, max: 0.18, pct: true },
  skill: { name: '특수기 피해', min: 0.08, max: 0.16, pct: true },
};
G.affixText = a => {
  const d = G.AFFIX[a.k]; if (!d) return a.k;
  return d.pct ? `${d.name} +${(a.v * 100).toFixed(a.v < 0.02 ? 1 : 0)}%` : `${d.name} +${Math.round(a.v)}`;
};

const WEAPON_NOUN = { base: '검', white: '활', red: '큰 칼', black: '저울', pale: '완드' };
const SLOT_NOUN = { helm: ['두건', '투구', '관'], armor: ['겉옷', '흉갑', '세마포 옷'], belt: ['띠', '허리띠'], boots: ['샌들', '신'], shield: ['방패', '원형 방패'] };
const PREFIX = { common: ['평범한', '낡은', '소박한'], rare: ['단단한', '빛나는', '정결한'], epic: ['거룩한', '불타는', '영광의'], legend: ['보좌의', '천상의', '영원한'] };
const MATERIAL = { common: ['나무', '청동'], rare: ['무쇠', '은'], epic: ['금', '수정'], legend: ['벽옥', '진주'] };

const rollAffix = (k, mul) => { const d = G.AFFIX[k]; let v = G.rand(d.min, d.max) * mul; if (!d.pct) v = Math.round(v); return { k, v }; };

G.makeItem = (opt = {}) => {
  const tier = opt.tier || 0;
  const rar = opt.rar || G.wpick(Object.keys(G.IRAR).filter(r => r !== 'set' && r !== 'unique'), r => G.IRAR[r].w + (r !== 'common' ? tier * 1.5 : 0));
  const slot = opt.slot || G.pick(G.SLOTS).id;
  const R = G.IRAR[rar], S = G.SLOT[slot], mul = R.mul * (1 + tier * 0.08);
  const noun = slot === 'weapon' ? WEAPON_NOUN[opt.cls || 'base'] : G.pick(SLOT_NOUN[slot]);
  const aff = [rollAffix(S.main, mul * 1.2)];
  if (slot === 'armor') aff.push(rollAffix('hp', mul));
  const pool = Object.keys(G.AFFIX).filter(k => !aff.some(a => a.k === k));
  G.shuffle(pool).slice(0, R.n).forEach(k => aff.push(rollAffix(k, mul)));
  return { uid: G.uid(), slot, rar, name: `${G.pick(PREFIX[rar])} ${G.pick(MATERIAL[rar])} ${noun}`, icon: S.icon, aff, tier };
};

// 세트: 하나님의 전신갑주 (엡 6:13-17)
G.SET_ITEMS = {
  belt: { name: '진리의 허리띠', icon: '🎗️', aff: [{ k: 'crit', v: 0.08 }, { k: 'critDmg', v: 0.2 }] },
  armor: { name: '의의 흉배', icon: '🦺', aff: [{ k: 'dr', v: 0.1 }, { k: 'hp', v: 30 }] },
  boots: { name: '평안의 복음의 신', icon: '👟', aff: [{ k: 'spd', v: 0.1 }, { k: 'cdr', v: 0.08 }] },
  shield: { name: '믿음의 방패', icon: '🛡️', aff: [{ k: 'dr', v: 0.06 }, { k: 'faith', v: 1 }] },
  helm: { name: '구원의 투구', icon: '⛑️', aff: [{ k: 'hp', v: 45 }, { k: 'ls', v: 0.01 }] },
  weapon: { name: '성령의 검', icon: '🗡️', aff: [{ k: 'atk', v: 0.2 }, { k: 'aspd', v: 0.08 }] },
};
G.SET_BONUS = [
  { n: 2, desc: '최대 체력 +25' },
  { n: 4, desc: '공격력 +10%, 받는 피해 -10%' },
  { n: 6, desc: '하나님의 전신갑주: 모든 능력 +15%, 피격 20% 확률 무효' },
];
G.AFFIX.faith = { name: '믿음의 방패: 4초마다 적 탄환 1개 차단', min: 1, max: 1, pct: false };
G.makeSetItem = (slot, tier = 0) => {
  const d = G.SET_ITEMS[slot] || G.SET_ITEMS[G.pick(Object.keys(G.SET_ITEMS))];
  slot = Object.keys(G.SET_ITEMS).find(k => G.SET_ITEMS[k] === d);
  const mul = 1 + tier * 0.05;
  return { uid: G.uid(), slot, rar: 'set', set: 'armor', name: d.name, icon: d.icon, aff: d.aff.map(a => ({ k: a.k, v: a.k === 'faith' ? 1 : (G.AFFIX[a.k].pct ? a.v * mul : Math.round(a.v * mul)) })), tier };
};
G.randomSetItem = (build, tier) => {
  const owned = new Set([...Object.values(build.equip), ...build.bag].filter(i => i && i.set).map(i => i.slot));
  const left = Object.keys(G.SET_ITEMS).filter(k => !owned.has(k));
  return G.makeSetItem(left.length && G.chance(0.5) ? G.pick(left) : G.pick(Object.keys(G.SET_ITEMS)), tier); // 절반은 이미 가진 부위 (세트 완성은 어렵게)
};

G.itemValue = it => Math.round(G.IRAR[it.rar].value * (1 + (it.tier || 0) * 0.1));
G.sellValue = it => Math.max(1, Math.round(G.itemValue(it) * 0.5));
G.itemScore = it => it ? it.aff.reduce((t, a) => t + (G.AFFIX[a.k].pct ? a.v * 100 : a.v / 3), 0) : 0;

// 장비 + 세트 효과를 스탯에 반영
G.applyEquip = (s, build) => {
  const sum = {}; let setN = 0;
  for (const it of Object.values(build.equip)) {
    if (!it) continue;
    if (it.set) setN++;
    for (const a of it.aff) sum[a.k] = (sum[a.k] || 0) + a.v;
  }
  s.atk *= 1 + (sum.atk || 0); s.maxHp += sum.hp || 0; s.crit += sum.crit || 0; s.critDmg += sum.critDmg || 0;
  s.atkSpd *= 1 + (sum.aspd || 0); s.moveSpd *= 1 + (sum.spd || 0);
  s.skillCd *= 1 - Math.min(0.5, sum.cdr || 0); s.dashCd *= 1 - Math.min(0.3, (sum.cdr || 0) * 0.5);
  s.dmgTaken *= 1 - Math.min(0.6, sum.dr || 0); s.lifesteal += sum.ls || 0; s.goldMul += sum.gold || 0;
  s.skillDmg *= 1 + (sum.skill || 0); s.faithShield += sum.faith || 0;
  if (setN >= 2) s.maxHp += 25;
  if (setN >= 4) { s.atk *= 1.1; s.dmgTaken *= 0.9; }
  if (setN >= 6) { s.atk *= 1.15; s.atkSpd *= 1.15; s.moveSpd *= 1.08; s.maxHp *= 1.15; s.dmgTaken *= 0.85; s.fullArmor = 0.2; }
  s.setN = setN;
};

// ───────── 상점 품목 ─────────
G.SHOP_BASE = {
  potion: { name: '회복 물약', icon: '🧪', price: 35, desc: '보관 후 Q(패드 B)로 사용 · 체력 35% 회복' },
  bread: { name: '생명의 떡', icon: '🍞', price: 25, desc: '즉시 체력 40 회복' },
  reroll: { name: '제비뽑기', icon: '🎲', price: 30, desc: '카드 다시 뽑기 +1회' },
};
G.rollShop = (build, tier) => {
  const list = ['potion', 'bread', 'reroll'].map(k => ({ kind: k, ...G.SHOP_BASE[k] }));
  const eq = [G.makeItem({ tier, rar: 'rare', cls: build.cls }), G.makeItem({ tier, rar: G.chance(0.35) ? 'legend' : 'epic', cls: build.cls })];
  if (G.chance(0.05 + tier * 0.01)) eq[1] = G.randomSetItem(build, tier);
  for (const it of eq) list.push({ kind: 'equip', item: it, name: it.name, icon: it.icon, price: G.itemValue(it) * 3 });
  return list;
};
