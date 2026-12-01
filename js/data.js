'use strict';
// ───────── 난이도 ─────────
G.DIFFS = {
  normal: { id: 'normal', name: '기본', color: '#7bd389', sub: '처음 길을 나선 순례자', hp: 1, dmg: 0.85, hpG: 1.19, dmgG: 1.16, count: 1, spd: 1, heal: 0.4, price: 1, elite: 0.05, bossExtra: false, shot: 1, startPotions: 2,
    lines: ['시작 물약 2개', '교회 정화 시 체력 40% 회복', '정예 적 거의 없음', '보스 기본 패턴'] },
  hard: { id: 'hard', name: '하드', color: '#f4a259', sub: '좁은 길로 들어선 자', hp: 1.35, dmg: 1.25, hpG: 1.23, dmgG: 1.2, count: 1.2, spd: 1.08, heal: 0.2, price: 1.15, elite: 0.18, bossExtra: false, shot: 1.1,
    lines: ['적 체력 ×1.35 · 피해 ×1.25', '교회 정화 시 체력 20% 회복', '정예 적 18%', '상점 가격 +15%'] },
  truth: { id: 'truth', name: '트루', color: '#e5484d', sub: '죽도록 충성하는 자', hp: 1.6, dmg: 1.45, hpG: 1.26, dmgG: 1.23, count: 1.4, spd: 1.15, heal: 0, price: 1.3, elite: 0.32, bossExtra: true, shot: 1.2,
    lines: ['적 체력 ×1.6 · 피해 ×1.45 (뒤로 갈수록 급상승)', '교회 정화 시 회복 없음', '정예 적 32%', '보스 추가 패턴 · 탄속 증가'] },
};

// ───────── 직업 (계 6장, 네 말 탄 자) ─────────
G.CLASSES = {
  base: { id: 'base', name: '성도', role: '검사', weapon: '검', icon: '🗡️', color: '#f1ede0', accent: '#4f7cff', hair: '#6b4226',
    verse: '계 1:3', motto: '말씀을 듣고 지키는 이름 없는 한 사람', atkName: '3연 베기', skillName: '회전베기', desc: '균형 잡힌 3연타 검술. 특수기로 주변을 휩쓰는 회전베기.',
    apply: s => { } },
  white: { id: 'white', name: '궁수', role: '궁수', weapon: '활', icon: '🏹', color: '#ffffff', accent: '#f2c94c', hair: '#e8c872',
    verse: '계 6:2', motto: '활과 면류관, 이기고 또 이기는 자', atkName: '화살', skillName: '면류관 화살비', desc: '빠르고 멀리 쏘는 원거리. 치명타가 높고 발이 빠르다.',
    apply: s => { s.maxHp -= 10; s.moveSpd += 22; s.crit += 0.07; } },
  red: { id: 'red', name: '전사', role: '전사', weapon: '큰 칼', icon: '⚔️', color: '#d64541', accent: '#ffb4a2', hair: '#3b1f1f',
    verse: '계 6:4', motto: '큰 칼을 받아 땅의 화평을 거두는 자', atkName: '대검 베기', skillName: '내려찍기', desc: '느리지만 묵직한 광역 근접. 체력과 방어가 높다.',
    apply: s => { s.maxHp += 35; s.moveSpd -= 10; s.dmgTaken *= 0.88; } },
  black: { id: 'black', name: '마법사', role: '마법사', weapon: '저울', icon: '⚖️', color: '#2f2b45', accent: '#b18cff', hair: '#1a1a1a',
    verse: '계 6:5', motto: '손에 저울을 든 심판의 마법사', atkName: '마법구', skillName: '심판의 저울', desc: '유도 마법구와 지속 피해 장판. 쿨타임이 짧다.',
    apply: s => { s.maxHp -= 15; s.skillCd *= 0.9; } },
  pale: { id: 'pale', name: '소환술사', role: '소환술사', weapon: '완드', icon: '🪄', color: '#a8c69f', accent: '#6ee7b7', hair: '#d8e2dc',
    verse: '계 6:8', motto: '뒤따르는 영들을 부리는 자', atkName: '완드 탄', skillName: '영 소환', desc: '영들을 불러 대신 싸우게 한다. 본체는 약하지만 숫자로 압도.',
    apply: s => { s.maxHp -= 5; } },
};

// ───────── 일반 몹 기본값 ─────────
G.MOBS = {
  grunt: { hp: 30, spd: 115, dmg: 10, r: 18, ai: 'melee', gold: 2, xp: 3 },
  archer: { hp: 22, spd: 95, dmg: 9, r: 16, ai: 'ranged', gold: 2, xp: 3 },
  charger: { hp: 36, spd: 105, dmg: 14, r: 19, ai: 'charge', gold: 3, xp: 4 },
  caster: { hp: 30, spd: 85, dmg: 10, r: 17, ai: 'caster', gold: 3, xp: 4 },
  tank: { hp: 95, spd: 65, dmg: 18, r: 28, ai: 'tank', gold: 5, xp: 7 },
  bomber: { hp: 16, spd: 175, dmg: 22, r: 15, ai: 'bomber', gold: 1, xp: 2 },
  swarm: { hp: 10, spd: 195, dmg: 6, r: 11, ai: 'swarm', gold: 1, xp: 1 },
};

// 방 구성: 전투 → 전투 → 상점 → 정예 전투 → 보스
G.ROOMS = ['fight', 'fight', 'fight', 'shop', 'fight', 'elite', 'boss']; // v1.1: 교회마다 방 7개

const E = (t, name, c, a, hat) => ({ t, name, c, a, hat });
const T = (floorA, floorB, wall, wallTop, accent, dark, fog, deco) => ({ floorA, floorB, wall, wallTop, accent, dark, fog, deco });

// ───────── 스테이지 (계 2~3장 일곱 교회 + 내면 + 바벨론 + 영계) ─────────
G.STAGES = [
  { id: 'ephesus', no: 1, name: '에베소', verse: '계 2:1-7', pos: [300, 505], promise: 'tree',
    praise: '수고와 인내를 안다', rebuke: '처음 사랑을 버렸다', overcome: '생명나무의 열매를 주어 먹게 하리라',
    theme: T('#e9dcc0', '#ddcca8', '#9a7b58', '#c8a978', '#ffcf6b', '#2a1d14', 'rgba(60,30,10,0.5)', 'marble'),
    mobs: [E('grunt', '거짓 사도', '#b9a3d6', '#5d3f8a', 'hood'), E('archer', '니골라당 궁수', '#8fb3d9', '#3d5a80', 'helm'), E('charger', '우상의 황소', '#d9a066', '#7a4a1f', 'horns')],
    boss: { name: '니골라당 대제사장', title: '거짓 사도들의 우두머리', verse: '계 2:6', shape: 'robe', c: '#6b3fa0', a: '#f5d76e', hat: 'mitre', hp: 900, r: 46, spd: 110,
      patterns: ['aimed', 'summon', 'ring', 'charge'], minion: 0, quote: '행위 따윈 상관없다! 마음대로 누려라!' } },
  { id: 'smyrna', no: 2, name: '서머나', verse: '계 2:8-11', pos: [255, 335], promise: 'crown',
    praise: '환난과 궁핍을 안다, 그러나 실상은 부요한 자', rebuke: '책망 없음', overcome: '죽도록 충성하라, 생명의 면류관을 주리라',
    theme: T('#a9b4c2', '#97a3b3', '#4a5568', '#6b7a90', '#9ad0ff', '#12161f', 'rgba(10,20,40,0.55)', 'prison'),
    mobs: [E('grunt', '옥졸', '#8d99ae', '#2b2d42', 'helm'), E('tank', '쇠사슬 간수', '#6c757d', '#343a40', 'chain'), E('archer', '비방하는 자', '#c08497', '#6d2e46', 'hood')],
    boss: { name: '마귀 · 옥의 간수', title: '열흘 동안의 환난', verse: '계 2:10', shape: 'horned', c: '#8e2c3a', a: '#ffb703', hat: 'horns', hp: 950, r: 48, spd: 120,
      patterns: ['cage', 'slam', 'ring', 'summon'], minion: 0, quote: '너희 중 몇을 옥에 던지리라!' } },
  { id: 'pergamum', no: 3, name: '버가모', verse: '계 2:12-17', pos: [335, 150], promise: 'manna',
    praise: '내 이름을 굳게 잡았다', rebuke: '발람의 교훈을 지키는 자들이 있다', overcome: '감추었던 만나와 흰 돌을 주리라',
    theme: T('#d9b8a8', '#cba393', '#7d2e2e', '#a84a3c', '#ff7b54', '#1f0d0d', 'rgba(60,10,5,0.5)', 'altar'),
    mobs: [E('caster', '발람의 제자', '#e0a458', '#7f4f24', 'hood'), E('grunt', '우상 제물 장수', '#c97b63', '#6b2d1e', 'none'), E('bomber', '걸림돌', '#9c9184', '#4a443d', 'rock')],
    boss: { name: '거짓 선지자 발람', title: '사탄의 권좌가 있는 곳', verse: '계 2:14', shape: 'prophet', c: '#a0522d', a: '#ffd166', hat: 'hood', hp: 950, r: 46, spd: 105,
      patterns: ['spiral', 'aimed', 'summon', 'rain'], minion: 2, quote: '걸림돌 하나면 충분하지...' } },
  { id: 'thyatira', no: 4, name: '두아디라', verse: '계 2:18-29', pos: [525, 215], promise: 'star',
    praise: '사랑과 믿음과 섬김과 인내', rebuke: '이세벨을 용납하였다', overcome: '만국을 다스리는 권세와 새벽별을 주리라',
    theme: T('#cdb4db', '#bfa1cf', '#5a3d6b', '#8e6aa8', '#e0aaff', '#1a0f22', 'rgba(40,10,60,0.5)', 'purple'),
    mobs: [E('caster', '이세벨의 추종자', '#c77dff', '#5a189a', 'hood'), E('charger', '사탄의 깊은 것', '#7b2cbf', '#240046', 'horns'), E('swarm', '유혹의 나방', '#e0aaff', '#7b2cbf', 'antenna')],
    boss: { name: '자칭 선지자 이세벨', title: '종들을 꾀는 자', verse: '계 2:20', shape: 'robe', c: '#9d4edd', a: '#ffd60a', hat: 'crown', hp: 1000, r: 46, spd: 115,
      patterns: ['spiral', 'charm', 'ring', 'summon'], minion: 2, quote: '내 말을 들으면 깊은 것을 알게 되리라~' } },
  { id: 'sardis', no: 5, name: '사데', verse: '계 3:1-6', pos: [505, 350], promise: 'robe',
    praise: '옷을 더럽히지 않은 몇 명', rebuke: '살았다 하는 이름은 가졌으나 죽은 자', overcome: '흰 옷을 입고, 이름이 생명책에서 지워지지 않으리라',
    theme: T('#b8b8aa', '#a5a597', '#4f4f46', '#77776b', '#d9ed92', '#151512', 'rgba(20,20,15,0.6)', 'ash'),
    mobs: [E('grunt', '이름만 산 자', '#a3b18a', '#3a5a40', 'none'), E('tank', '잠든 파수꾼', '#8a8a7a', '#3d3d33', 'helm'), E('swarm', '옷을 먹는 좀', '#cfc6a8', '#6b6450', 'antenna')],
    boss: { name: '죽은 명성의 거상', title: '살았다 하는 이름', verse: '계 3:1', shape: 'golem', c: '#9a9a88', a: '#d9ed92', hat: 'none', hp: 1050, r: 54, spd: 95,
      patterns: ['slam', 'thief', 'ring', 'summon'], minion: 0, quote: '나는 살아 있다... 모두 그렇게 말하지.' } },
  { id: 'philadelphia', no: 6, name: '빌라델비아', verse: '계 3:7-13', pos: [655, 415], promise: 'pillar',
    praise: '작은 능력으로 말씀을 지켰다', rebuke: '책망 없음', overcome: '성전의 기둥이 되게 하리라 — 열린 문',
    theme: T('#e3eef7', '#cfe0ee', '#4f7ca8', '#7fa8cf', '#ffe066', '#0d1b2a', 'rgba(10,30,60,0.4)', 'door'),
    mobs: [E('archer', '자칭 유대인', '#a7c5eb', '#3a5f8a', 'hood'), E('caster', '회당의 서기관', '#9fb4c7', '#2c3e50', 'mitre'), E('charger', '시험의 때', '#7ea8be', '#1d3557', 'horns')],
    boss: { name: '사탄의 회당장', title: '거짓말하는 자들', verse: '계 3:9', shape: 'prophet', c: '#34495e', a: '#ffe066', hat: 'mitre', hp: 1050, r: 46, spd: 110,
      patterns: ['lines', 'aimed', 'summon', 'spiral'], minion: 0, quote: '그 열린 문, 내가 닫아 주마!' } },
  { id: 'laodicea', no: 7, name: '라오디게아', verse: '계 3:14-22', pos: [750, 545], promise: 'throne',
    praise: '칭찬 없음', rebuke: '차지도 뜨겁지도 아니하다', overcome: '내 보좌에 함께 앉게 하리라',
    theme: T('#cfe3d8', '#bcd6c8', '#7a6a3a', '#b89b4a', '#ffd166', '#141a12', 'rgba(30,40,10,0.45)', 'gold'),
    mobs: [E('tank', '부요한 자', '#e9c46a', '#8a6a14', 'crown'), E('bomber', '미지근한 물방울', '#8ecae6', '#3a7ca5', 'drop'), E('grunt', '눈먼 자', '#d4a373', '#6b4423', 'blind')],
    boss: { name: '황금 우상 · 부요의 골렘', title: '나는 부자라 부족한 것이 없다', verse: '계 3:17', shape: 'golem', c: '#e9c46a', a: '#fff3b0', hat: 'crown', hp: 1100, r: 56, spd: 95,
      patterns: ['gold', 'slam', 'ring', 'charge'], minion: 1, quote: '금이 있는데 무엇이 더 필요하지?' } },
  { id: 'inner', no: 8, name: '나의 내면', verse: '엡 4:22-24', pos: [935, 470], promise: 'newman', special: true,
    praise: '일곱 교회를 지나 마지막으로 마주하는 곳', rebuke: '가장 이기기 어려운 상대는 나 자신', overcome: '옛 사람을 벗고 새 사람을 입으라',
    theme: T('#3d3553', '#342d48', '#1e1a2e', '#2f2847', '#b8a1ff', '#07060c', 'rgba(5,0,20,0.6)', 'void'),
    mobs: [E('tank', '교만', '#9b5de5', '#3c096c', 'crown'), E('archer', '시기', '#80ed99', '#22577a', 'hood'), E('charger', '탐심', '#f15bb5', '#6a0f49', 'horns'), E('swarm', '두려움', '#adb5bd', '#343a40', 'antenna')],
    boss: { name: '옛 사람', title: '내 안의 그림자', verse: '엡 4:22', shape: 'shadow', c: '#1b1530', a: '#b8a1ff', hat: 'none', hp: 1500, r: 30, spd: 150,
      patterns: ['mirror', 'charge', 'ring', 'summon', 'mirror'], minion: 3, quote: '너는 결국... 나야.' } },
  { id: 'babylon', no: 9, name: '바벨론', verse: '계 17-18장', pos: [1035, 300], promise: 'exodus', special: true,
    praise: '큰 성 바벨론이 무너졌도다', rebuke: '사치와 음행의 포도주에 취한 성', overcome: '내 백성아, 거기서 나오라',
    theme: T('#e8c07d', '#dbae62', '#7b1e3a', '#a4243b', '#ffd700', '#1a0a10', 'rgba(60,0,20,0.45)', 'babylon'),
    mobs: [E('grunt', '바벨론 상인', '#e09f3e', '#540b0e', 'none'), E('bomber', '진노의 포도주', '#9e2a2b', '#540b0e', 'drop'), E('archer', '짐승의 표를 받은 자', '#c1121f', '#3d0a0a', 'hood'), E('tank', '바벨론 근위대', '#d4af37', '#5c4300', 'helm')],
    boss: { name: '큰 성 바벨론의 여왕', title: '나는 여왕으로 앉은 자', verse: '계 18:7', shape: 'queen', c: '#a4243b', a: '#ffd700', hat: 'crown', hp: 1800, r: 58, spd: 120,
      patterns: ['spiral', 'gold', 'charge', 'summon', 'rain'], minion: 0, quote: '나는 결코 애통하지 않으리라!' } },
  { id: 'heaven', no: 10, name: '영계', verse: '계 12, 20장', pos: [1115, 130], promise: null, special: true, final: true,
    praise: '하늘에 전쟁이 있으니', rebuke: '옛 뱀, 마귀라고도 하는 자', overcome: '새 하늘과 새 땅',
    theme: T('#2b2f5a', '#24284d', '#14163a', '#2a2e6b', '#ffe9a8', '#04040f', 'rgba(0,0,30,0.5)', 'heaven'),
    mobs: [E('caster', '타락한 천사', '#8d99ae', '#212529', 'halo'), E('swarm', '무저갱의 황충', '#c9a227', '#5c4300', 'antenna'), E('tank', '바다에서 나온 짐승', '#7f1d1d', '#2b0a0a', 'horns'), E('archer', '거짓 선지자', '#495057', '#e63946', 'mitre')],
    boss: { name: '큰 붉은 용, 옛 뱀', title: '온 천하를 꾀는 자', verse: '계 12:9', shape: 'dragon', c: '#d62828', a: '#ffd166', hat: 'horns', hp: 2300, r: 64, spd: 115,
      patterns: ['spiral', 'rain', 'charge', 'ring', 'summon', 'lines'], minion: 1, quote: '하늘에서 쫓겨났으나... 아직 끝나지 않았다!' } },
];
G.STAGE = Object.fromEntries(G.STAGES.map((s, i) => [s.id, Object.assign(s, { idx: i })]));

// 스테이지 해금 규칙: 1~7 자유 선택 / 8은 일곱 교회 모두 / 9는 8 / 10은 9
G.stageUnlocked = (run, s) => {
  if (run.cleared.includes(s.id)) return false;
  if (s.idx < 7) return true;
  if (s.idx === 7) return G.STAGES.slice(0, 7).every(c => run.cleared.includes(c.id));
  return run.cleared.includes(G.STAGES[s.idx - 1].id);
};
