import {scripture} from './scripture.js';

const area = (name, reference, entry, letter, bosses, kicker='일곱 교회') => ({
  name, reference, entry, letter:letter.text, letterReference:letter.reference, bosses, foe:bosses.join(' · '), kicker
});
export const CAMPAIGN = {
  ephesus: area('에베소','계 2:1–7','에베소에 보낸 편지',scripture.ephesusLetter,['니골라당의 그림자','거짓 목자']),
  smyrna: area('서머나','계 2:8–11','서머나에 보낸 편지',scripture.smyrnaLetter,['참소의 그림자']),
  pergamum: area('버가모','계 2:12–17','버가모에 보낸 편지',scripture.pergamumLetter,['발람','발락']),
  thyatira: area('두아디라','계 2:18–29','두아디라에 보낸 편지',scripture.thyatiraLetter,['여자 이세벨']),
  sardis: area('사데','계 3:1–6','사데에 보낸 편지',scripture.bookOfLife,['잠든 파수꾼']),
  philadelphia: area('빌라델비아','계 3:7–13','빌라델비아에 보낸 편지',scripture.philadelphiaLetter,['문턱의 시험']),
  laodicea: area('라오디게아','계 3:14–22','라오디게아에 보낸 편지',scripture.laodiceaLetter,['미지근함의 그림자']),
  inner: area('나의 내면','엡 4:22–24','거울 앞의 성도',{text:'일곱 교회의 편지를 들은 성도 앞에 익숙한 걸음걸이와 무기를 든 그림자가 나타난다.'},['옛 사람'],'내면의 싸움'),
  babylon: area('바벨론','계 17–18장','바벨론의 문',{text:'황금빛 성의 장식이 떨어지고 그 안에 숨었던 세력들이 모습을 드러낸다.'},['큰 음녀','열 뿔','여덟째 왕'],'마지막 순례'),
  spirit: area('영계','계 20–21장','마지막 문',{text:'성도는 무저갱을 지나 마지막 싸움으로 나아간다.'},['범죄한 네 천사','큰 붉은 용','옛 뱀'],'마지막 순례')
};
export const CHURCH_IDS=Object.keys(CAMPAIGN).slice(0,7);
export const FINAL_IDS=['inner','babylon','spirit'];
export const weaponLabels={sword:'검',greatsword:'큰 칼',bow:'활',wand:'완드',scales:'저울'};
export const horseNames={bow:'흰 말',greatsword:'붉은 말',scales:'검은 말',wand:'청황색 말'};
export const EVOLUTION={greatsword:'iron_rod',bow:'white_stone',scales:'morning_star',wand:'life_book'};
const builds={
  male:{health:10,attack:2,mana:-5,speed:0,description:'생명 +10 · 공격력 +2 · 마나 −5'},
  female:{health:-6,attack:0,mana:8,speed:.06,description:'생명 −6 · 마나 +8 · 이동 속도 +6%'},
  neutral:{health:0,attack:0,mana:0,speed:0}
};
export const pilgrimBuild=gender=>builds[gender]||builds.neutral;
export const DIFFICULTIES=['normal','hard','truth'];
const gift=(id,label,description)=>({id,label,description});
const blessing=(id,label,description)=>({...gift(id,label,description),rar:'epic'});
export const PROMISES={
 ephesus:[blessing('fruit','생명나무 과실','최대 생명이 10 증가합니다.')],
 smyrna:[blessing('crown','생명의 면류관','최대 생명이 15 증가합니다.'),blessing('second_life','둘째 사망을 이기는 복','최대 생명이 12 증가합니다.')],
 pergamum:[blessing('manna','감추었던 만나','전투방을 정화하면 생명을 3 회복합니다.'),blessing('white_stone','흰 돌','흰 말의 활이 진화합니다.')],
 thyatira:[blessing('iron_rod','철장','붉은 말의 큰 칼이 진화합니다.'),blessing('morning_star','새벽 별','검은 말의 저울이 진화합니다.')],
 sardis:[blessing('white_robe','흰 옷','최대 생명이 12 증가합니다.'),blessing('life_book','생명책 녹명','청황색 말의 완드가 진화합니다.')],
 philadelphia:[blessing('pillar','성전의 기둥','최대 생명이 18 증가합니다.'),blessing('seal','하나님의 인','공격력이 3 증가합니다.')],
 laodicea:[blessing('throne','보좌에 함께 앉음','공격력이 5 증가합니다.')],
 inner:[gift('new_person','새 사람','최대 생명이 15 증가합니다.')],
 babylon:[gift('fall_of_babylon','무너진 성의 증표','영계로 가는 길이 열립니다.')],
 spirit:[gift('last_victory','승리의 기록','마지막 싸움의 결말을 봅니다.')]
};

const allBlessings=CHURCH_IDS.flatMap(church=>PROMISES[church]);
export function churchBlessings(state,id){
  const gifts=id?(CHURCH_IDS.includes(id)?PROMISES[id]:[]):allBlessings;
  return gifts.filter(gift=>state.promises.includes(gift.id));
}
