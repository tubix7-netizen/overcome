'use strict';
// ───────── 축복 카드 (3장 중 1장 선택으로 빌드 완성) ─────────
// cls: 'all' 공용 / 직업 id 전용 / 'none' 풀에 안 나옴.  rar: c 일반, r 희귀, e 전설
const C = (id, cls, rar, icon, name, desc, mod, max = 5, verse = '') => ({ id, cls, rar, icon, name, desc, mod, max, verse });
G.RARITY = { c: { name: '일반', color: '#c9d1d9' }, r: { name: '희귀', color: '#4da3ff' }, e: { name: '전설', color: '#ffb020' }, d: { name: '연합', color: '#3ee0c0' } };
// 연합 카드: 두 카드를 모두 가지고 있어야 등장 (시너지)
const D = (id, cls, icon, name, desc, mod, req, verse = '') => ({ ...C(id, cls, 'd', icon, name, desc, mod, 1, verse), req });

G.CARDS = [
  // 공용 · 일반
  C('might', 'all', 'c', '💪', '힘의 축복', '공격력 +10%', (s, n) => s.atk *= 1 + 0.1 * n, 6),
  C('swift', 'all', 'c', '🕊️', '독수리 날개', '이동속도 +10%', (s, n) => s.moveSpd *= 1 + 0.1 * n, 4, '사 40:31'),
  C('vigor', 'all', 'c', '❤️', '강건함', '최대 체력 +20', (s, n) => s.maxHp += 20 * n, 6),
  C('haste', 'all', 'c', '⚡', '열심', '공격속도 +12%', (s, n) => s.atkSpd *= 1 + 0.12 * n, 5, '롬 12:11'),
  C('crit', 'all', 'c', '🎯', '분별', '치명타 확률 +8%', (s, n) => s.crit += 0.08 * n, 5, '히 5:14'),
  C('wind', 'all', 'c', '💨', '성령의 바람', '대시 쿨타임 -18%, 대시 거리 +10%', (s, n) => { s.dashCd *= Math.pow(0.82, n); s.dashDist *= 1 + 0.1 * n; }, 3, '요 3:8'),
  C('focus', 'all', 'c', '⏳', '인내', '특수기 쿨타임 -15%', (s, n) => s.skillCd *= Math.pow(0.85, n), 4, '약 1:4'),
  C('loaves', 'all', 'c', '🐟', '오병이어', '골드 획득 +30%', (s, n) => s.goldMul += 0.3 * n, 3, '요 6:9'),
  C('spring', 'all', 'c', '💧', '생수의 강', '방 클리어 시 체력 8 회복', (s, n) => s.roomHeal += 8 * n, 4, '요 7:38'),
  C('armor', 'all', 'c', '🧱', '견고한 반석', '받는 피해 -8%', (s, n) => s.dmgTaken *= Math.pow(0.92, n), 4, '마 7:24'),
  // 공용 · 희귀
  C('fire', 'all', 'r', '🔥', '성령의 불', '공격 시 화상: 3초간 추가 피해', (s, n) => s.burn += 0.45 * n, 3, '행 2:3'),
  C('thunder', 'all', 'r', '🌩️', '보좌의 번개', '공격 시 20% 확률로 연쇄 번개', (s, n) => s.chain += 0.2 * n, 3, '계 4:5'),
  C('wings', 'all', 'r', '🪽', '그 날개 아래', '방마다 피해 1회 무효 보호막', (s, n) => s.roomShield += n, 2, '시 91:4'),
  C('vine', 'all', 'r', '🍇', '포도나무 가지', '가한 피해의 3% 체력 회복', (s, n) => s.lifesteal += 0.03 * n, 3, '요 15:5'),
  C('rush', 'all', 'r', '🌪️', '돌진의 영', '대시로 지나간 적에게 피해', (s, n) => s.dashDmg += n, 3),
  C('thorns', 'all', 'r', '🌵', '가시 면류관', '피격 시 주변 적에게 큰 피해', (s, n) => s.thorns += n, 2),
  C('righthand', 'all', 'r', '💥', '능력의 오른손', '치명타 피해 +30%', (s, n) => s.critDmg += 0.3 * n, 3, '출 15:6'),
  // 공용 · 전설
  C('trumpet', 'all', 'e', '🎺', '일곱 나팔', '7초마다 주변에 강한 충격파', (s, n) => s.trumpet += n, 2, '계 8:6'),
  C('lamps', 'all', 'e', '🕯️', '일곱 금촛대', '내 주위를 도는 불꽃 +2', (s, n) => s.orbit += 2 * n, 3, '계 1:12'),
  C('lion', 'all', 'e', '🦁', '유다 지파의 사자', '공격력 +20%, 치명타 +10%', (s, n) => { s.atk *= 1 + 0.2 * n; s.crit += 0.1 * n; }, 2, '계 5:5'),

  // 순례자(검)
  C('word', 'base', 'r', '🌙', '좌우에 날선 검', '3타째에 검기 발사', (s, n) => s.swordWave += n, 3, '히 4:12'),
  C('spin', 'base', 'c', '🌀', '회전 강화', '회전베기 범위 +25%, 피해 +20%', (s, n) => { s.spinMul *= 1 + 0.25 * n; s.skillDmg *= 1 + 0.2 * n; }, 3),
  C('reach', 'base', 'c', '🗡️', '긴 칼날', '검 공격 범위 +15%', (s, n) => s.meleeRange *= 1 + 0.15 * n, 3),
  // 흰 말 · 궁수
  C('pierce', 'white', 'c', '➶', '꿰뚫는 화살', '화살이 적 1명 추가 관통', (s, n) => s.pierce += n, 3),
  C('multi', 'white', 'r', '🏹', '다중 사격', '기본 공격 화살 +1발', (s, n) => s.multishot += n, 3),
  C('crownshot', 'white', 'c', '👑', '면류관 화살비', '특수기 화살 +3발, 피해 +15%', (s, n) => { s.fanCount += 3 * n; s.skillDmg *= 1 + 0.15 * n; }, 3, '계 6:2'),
  C('conquer', 'white', 'e', '🐎', '이기고 또 이기려고', '처치 시 4초간 공격력 +4% (최대 15중첩)', (s, n) => s.conquer += n, 2, '계 6:2'),
  C('firearrow', 'white', 'r', '💣', '불화살', '화살 명중 시 작은 폭발', (s, n) => s.explodeShot += n, 2),
  // 붉은 말 · 전사
  C('heavy', 'red', 'c', '🪓', '큰 칼의 무게', '큰 칼 범위 +20%, 피해 +10%', (s, n) => { s.meleeRange *= 1 + 0.2 * n; s.atk *= 1 + 0.1 * n; }, 3, '계 6:4'),
  C('quake', 'red', 'r', '🌋', '땅울림', '내려찍기 후 여진 충격파 +1', (s, n) => s.aftershock += n, 2),
  C('nopeace', 'red', 'e', '🩸', '화평을 제하는 자', '체력 50% 이하일 때 피해 +40%', (s, n) => s.rage += 0.4 * n, 2, '계 6:4'),
  C('grit', 'red', 'c', '🍷', '투지', '적 처치 시 체력 2 회복', (s, n) => s.killHeal += 2 * n, 3),
  C('gale', 'red', 'r', '🌬️', '검풍', '3타째에 거대한 검풍 발사', (s, n) => s.swordWave += n, 2),
  // 검은 말 · 마법사
  C('denarius', 'black', 'c', '🪙', '한 데나리온', '상점 가격 -12%, 공격력 +10%', (s, n) => { s.shopDiscount += 0.12 * n; s.atk *= 1 + 0.1 * n; }, 3, '계 6:6'),
  C('oilwine', 'black', 'r', '🫒', '감람유와 포도주', '모든 회복량 +50%', (s, n) => s.healMul += 0.5 * n, 2, '계 6:6'),
  C('split', 'black', 'r', '🔮', '흩어지는 별', '마법구 명중 시 작은 마법구 2개로 분열', (s, n) => s.splitShot += n, 2),
  C('scales', 'black', 'c', '⚖️', '공의의 저울', '저울 장판 범위 +25%, 지속 +1초', (s, n) => { s.zoneMul *= 1 + 0.25 * n; s.zoneDur += n; }, 3),
  C('verdict', 'black', 'e', '⚜️', '공평한 판결', '받은 피해의 50%를 가까운 적에게 되갚음', (s, n) => s.reflect += 0.5 * n, 2),
  // 청황색 말 · 소환술사
  C('hades', 'pale', 'r', '👻', '그 뒤를 따르는 자', '소환수 최대 수 +1', (s, n) => s.maxSummons += n, 3, '계 6:8'),
  C('deathpow', 'pale', 'c', '💀', '사망의 권세', '소환수 피해 +25%', (s, n) => s.summonDmg *= 1 + 0.25 * n, 4),
  C('plague', 'pale', 'r', '☠️', '검과 흉년과 사망', '소환수 공격에 독 부여', (s, n) => s.summonPoison += n, 2, '계 6:8'),
  C('beasts', 'pale', 'e', '🐺', '땅의 짐승들', '적 처치 시 25% 확률로 임시 소환수', (s, n) => s.killSummon += 0.25 * n, 2, '계 6:8'),
  C('soulburst', 'pale', 'c', '💫', '영혼 폭발', '소환수가 사라질 때 폭발', (s, n) => s.summonBurst += n, 2),

  // 연합 카드 (조건: req 두 장 보유)
  D('stormfire', 'all', '⛈️', '불과 번개', '연쇄 번개가 화상을 옮기고, 번개 피해 +60%', s => { s.chainBurn = 1; s.chainMul *= 1.6; }, ['fire', 'thunder'], '계 8:5'),
  D('seraph', 'all', '👼', '스랍의 날개', '대시 무적시간 증가 · 대시 피해 2배 · 방마다 보호막 +1', s => { s.seraph = 1; s.roomShield += 1; }, ['wings', 'rush'], '사 6:2'),
  D('river', 'all', '🌊', '생명수의 강', '흡혈 +2%, 방 클리어 회복 2배', s => { s.lifesteal += 0.02; s.roomHeal *= 2; s.roomHealPct *= 2; }, ['spring', 'vine'], '계 22:1'),
  D('jubilee', 'all', '📯', '희년의 나팔', '나팔이 더 자주 울리고 불꽃탄 12발을 쏜다', s => { s.trumpetFast = 1; }, ['trumpet', 'lamps'], '레 25:9'),
  D('wrath', 'all', '🏺', '진노의 대접', '가시 피해 2.5배, 치명타 피해 +30%', s => { s.thornCrit = 1; s.critDmg += 0.3; }, ['thorns', 'righthand'], '계 16:1'),
  D('hosts', 'white', '🌠', '하늘의 군대', '화살 +1, 관통 +1, 공격속도 +10%', s => { s.multishot += 1; s.pierce += 1; s.atkSpd *= 1.1; }, ['multi', 'pierce'], '계 19:14'),
  D('shaker', 'red', '⛰️', '땅을 진동하는 자', '근접 범위 +20%, 여진 +1, 피해 +15%', s => { s.meleeRange *= 1.2; s.aftershock += 1; s.atk *= 1.15; }, ['quake', 'nopeace'], '계 6:12'),
  D('justice', 'black', '🔱', '공의와 심판', '특수기 피해 +50%, 저울 지속 +1초', s => { s.skillDmg *= 1.5; s.zoneDur += 1; }, ['split', 'scales'], '계 19:2'),
  D('legion', 'pale', '🕯️', '사망과 음부', '소환수 최대 +2, 소환수 피해 +20%', s => { s.maxSummons += 2; s.summonDmg *= 1.2; }, ['hades', 'beasts'], '계 20:13'),

  // 전직 시 검술 카드가 바뀌는 카드
  C('legacy', 'none', 'c', '📿', '검의 기억', '공격력 +6% (이전 검술 카드)', (s, n) => s.atk *= 1 + 0.06 * n, 99),
];
G.CARD = Object.fromEntries(G.CARDS.map(c => [c.id, c]));

// 카드 3장 뽑기: 공용 + 내 직업 전용(가중치↑), 최대 중첩 제외, 진행도가 오를수록 희귀/전설 확률↑
G.rollCards = (build, n = 3, tier = 0, opt = {}) => {
  const luck = (build.up && build.up.luck) || 0;
  let pool = G.CARDS.filter(c => (c.cls === 'all' || c.cls === build.cls) && (build.cards[c.id] || 0) < c.max && (!c.req || c.req.every(r => build.cards[r])));
  if (opt.rare) pool = pool.filter(c => c.rar !== 'c');
  const w = c => ({ c: 60, r: 26 + tier * 2.5 + luck * 5, e: 7 + tier * 2 + luck * 3, d: 40 }[c.rar]) * (c.cls === 'all' ? 1 : 1.7) * ((build.cards[c.id] || 0) ? 1.25 : 1);
  const out = [];
  while (out.length < n && pool.length) { const c = G.wpick(pool, w); out.push(c); pool.splice(pool.indexOf(c), 1); }
  return out;
};

// ───────── 이기는 자에게 주시는 약속 (교회 보스 처치 보상, 고정) ─────────
G.PROMISES = {
  tree: { name: '생명나무의 열매', icon: '🌳', verse: '계 2:7', desc: '최대 체력 +40, 방 클리어 시 체력 10% 회복', mod: s => { s.maxHp += 40; s.roomHealPct += 0.1; } },
  crown: { name: '생명의 면류관', icon: '👑', verse: '계 2:10', desc: '쓰러질 때 1회 부활 (체력 60%)', mod: s => { s.revive += 1; } },
  manna: { name: '감추었던 만나와 흰 돌', icon: '🍞', verse: '계 2:17', desc: '방마다 보호막 +1, 물약 최대 보유 +1', mod: s => { s.roomShield += 1; s.maxPotions += 1; } },
  star: { name: '새벽별', icon: '🌟', verse: '계 2:28', desc: '공격력 +15%, 치명타 확률 +10%', mod: s => { s.atk *= 1.15; s.crit += 0.1; } },
  robe: { name: '흰 옷', icon: '🥼', verse: '계 3:5', desc: '받는 피해 -20%, 피격 후 무적 시간 +50%', mod: s => { s.dmgTaken *= 0.8; s.iframe *= 1.5; } },
  pillar: { name: '열린 문과 성전 기둥', icon: '🚪', verse: '계 3:8,12', desc: '상점 가격 -25%, 최대 체력 +20, 넉백 면역', mod: s => { s.shopDiscount += 0.25; s.maxHp += 20; s.noKnock = 1; } },
  throne: { name: '보좌에 함께 앉음', icon: '🪑', verse: '계 3:21', desc: '모든 능력 +8%, 쿨타임 -15%', mod: s => { s.atk *= 1.08; s.atkSpd *= 1.08; s.moveSpd *= 1.05; s.maxHp *= 1.08; s.skillCd *= 0.85; s.dashCd *= 0.85; } },
  newman: { name: '새 사람', icon: '🕊️', verse: '엡 4:24', desc: '공격력 +12%, 받는 피해 -10%, 체력 완전 회복', mod: s => { s.atk *= 1.12; s.dmgTaken *= 0.9; } },
  exodus: { name: '바벨론에서 나오라', icon: '🏃', verse: '계 18:4', desc: '이동속도 +10%, 최대 체력 +30, 골드 +30%', mod: s => { s.moveSpd *= 1.1; s.maxHp += 30; s.goldMul += 0.3; } },
};
