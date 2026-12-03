export const equipmentLore={
  weapon:{
    sword:['에훗의 양날 칼','삿 3:16'],
    greatsword:['큰 칼','계 6:4'],
    bow:['요나단의 활','삼상 18:4'],
    wand:['모세의 지팡이','출 14:16'],
    scales:['공평한 저울','레 19:36']
  },
  helm:['놋 투구','삼상 17:38'],
  armor:['갑옷','대하 26:14'],
  belt:['베 띠','렘 13:1–2'],
  boots:['열두 제자의 신','막 6:7–9'],
  shield:['큰 방패','대하 14:8']
};

export const setLore={
  belt:'엡 6:14',armor:'엡 6:14',boots:'엡 6:15',shield:'엡 6:16',helm:'엡 6:17',weapon:'엡 6:17'
};

export const familyLore={
  watchman:'대상 9:17–27',scout:'민 13:1–2',cantor:'대상 25:1–6',
  warder:'삼상 14:6–7',kindler:'출 27:20–21',wayfarer:'출 13:21'
};

export const trophyLore={
  nicolas:['제사장의 수놓은 띠','출 28:39'],
  congregation:['다윗에게 씌운 놋 투구','삼상 17:38–39'],
  balak:['요나단의 군복','삼상 18:4'],
  balaam:['엘리야의 가죽 띠','왕하 1:8'],
  jezebel:['베드로의 신','행 12:8'],
  sardis:['유다 군대의 투구','대하 26:14'],
  philadelphia:['유다 군대의 큰 방패','대하 14:8'],
  laodicea:['요나단의 띠','삼상 18:4'],
  old_self:['베냐민의 방패','대하 14:8'],
  harlot:['세례 요한의 가죽 띠','마 3:4'],
  ten_kings:['유다 군대의 갑옷','대하 26:14'],
  eighth_king:['아론의 세마포 관','출 28:39'],
  fallen_angel:['바울의 띠','행 21:11'],
  dragon:['광야에서 낡지 않은 신','신 29:5'],
  serpent:['예레미야의 베 띠','렘 13:1–2'],
  sin:['요나단의 칼','삼상 18:4']
};

// Earlier saves stored the display name without the trophy key.
const formerTrophies={
  '니골라의 식어가는 등잔':'nicolas','참소를 이긴 면류관':'congregation','발락의 자주 겉옷':'balak',
  '발람의 갈대 인장':'balaam','이세벨의 풀무 신':'jezebel','깨어난 파수꾼의 투구':'sardis',
  '열린 문의 등불':'philadelphia','식은 물의 잔':'laodicea','금이 간 거울의 방패':'old_self',
  '무너진 성의 금잔':'harlot','열 왕의 갈라진 흉배':'ten_kings','여덟째 왕의 면류관':'eighth_king',
  '풀린 사슬의 인장':'fallen_angel','붉은 용의 불씨':'dragon','옛 뱀을 결박한 띠':'serpent',
  '마지막 밤을 지난 등불':'sin',
  '첫 사랑을 새긴 띠':'nicolas','충성의 면류관':'congregation','광야 순례자의 겉옷':'balak',
  '흰 돌을 품은 띠':'balaam','새벽 별을 새긴 신':'jezebel','깨어 있는 자의 투구':'sardis',
  '열린 문의 방패':'philadelphia','정금의 허리띠':'laodicea','얼굴을 비추는 방패':'old_self',
  '떠나는 자의 띠':'harlot','이기는 자의 흉배':'ten_kings','충성의 투구':'eighth_king',
  '굳게 선 자의 매듭':'fallen_angel','독수리 날개를 새긴 신':'dragon','무저갱 열쇠의 허리띠':'serpent',
  '생명수의 검':'sin'
};

export const trophyFromName=name=>Object.hasOwn(formerTrophies,name)?formerTrophies[name]:null;
export const supplyLore={potion:'왕상 17:12–16',ward:'삼상 25:18',bread:'요 6:9–13',reroll:'행 1:26',dust:'계 3:18'};
export const saddleLore={name:'아브라함의 나귀 안장',reference:'창 22:3'};
export const sourceNote=(reference,motif=false)=>reference?(motif?'본문 모티브 · ':'성경 본문 · ')+reference:'';
