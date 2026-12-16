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
  spirit: area('영계','계 9·12·20장 모티프','마지막 문',{text:'성도는 여섯째 나팔과 용의 이야기를 차례로 마주한다.'},['유브라데의 네 천사','큰 붉은 용','옛 뱀'],'마지막 순례')
};
export const CHURCH_IDS=Object.keys(CAMPAIGN).slice(0,7);
export const FINAL_IDS=['inner','babylon','spirit'];
export const weaponLabels={sword:'검',greatsword:'큰 칼',bow:'활',wand:'완드',scales:'저울'};
export const horseNames={bow:'흰 말',greatsword:'붉은 말',scales:'검은 말',wand:'청황색 말'};
export const promotionWeapons=Object.freeze(Object.keys(horseNames));
export const EVOLUTION={sword:'fruit',greatsword:'iron_rod',bow:'white_stone',scales:'morning_star',wand:'life_book'};
const builds={
  male:{health:10,attack:2,mana:-5,description:'생명 +10 · 공격력 +2 · 마나 −5'},
  female:{health:-6,attack:0,mana:8,description:'생명 −6 · 마나 +8'},
  neutral:{health:0,attack:0,mana:0}
};
export const pilgrimBuild=gender=>builds[gender]||builds.neutral;
export const DIFFICULTIES=['normal','hard','truth'];
const gift=(id,label,description)=>({id,label,description});
const blessing=(id,label,reference,description,effect)=>({...gift(id,label,description),reference,effect,rar:'legend'});
export const PROMISES={
 ephesus:[blessing('fruit','생명나무 과실','계 2:7','하나님의 낙원에 있는 생명나무 열매를 주시겠다는 약속입니다.','전투 중 최대 모아치기가 발동하면 생명 10% 회복 (6초마다) · 최대 생명 +10')],
 smyrna:[
  blessing('crown','생명의 면류관','계 2:10','죽도록 충성하라는 말씀과 함께 주신 약속입니다.','생명이 70% 이상이면 모든 공격 피해 +25% · 최대 생명 +15'),
  blessing('second_life','둘째 사망의 해를 면함','계 2:11','이기는 자가 둘째 사망의 해를 입지 않으리라는 약속입니다.','여정당 한 번 치명상에서 생명과 마나를 모두 되찾고 3초간 무적 · 최대 생명 +12')
 ],
 pergamum:[
  blessing('manna','감추었던 만나','계 2:17','이기는 자에게 감추었던 만나를 주시겠다는 약속입니다.','전투방을 정화할 때마다 최대 생명의 20% 회복'),
  blessing('white_stone','흰 돌','계 2:17','받는 이만 아는 새 이름이 적힌 흰 돌을 주시겠다는 약속입니다.','적마다 첫 타격 피해 2배, 6초 뒤 다시 발동 · 기도 제단에서 활 진화')
 ],
 thyatira:[
  blessing('iron_rod','철장','계 2:26–27','끝까지 예수님의 일을 지키는 이에게 만국을 다스리는 권세를 주시겠다는 약속입니다.','최대 모아치기마다 발밑에 큰 충격파가 일어나 보스 경직 +30 · 기도 제단에서 큰 칼 진화'),
  blessing('morning_star','새벽 별','계 2:28','이기는 자에게 새벽 별을 주시겠다는 약속입니다.','기술을 쓰면 가까운 적에게 폭발하는 별이 떨어짐 (4초마다) · 기도 제단에서 저울 진화')
 ],
 sardis:[
  blessing('white_robe','흰 옷','계 3:5','이기는 자에게 흰 옷을 입히시겠다는 약속입니다.','피격을 한 번 막고 1.5초간 무적 (12초마다) · 최대 생명 +12'),
  blessing('life_book','생명책 녹명','계 3:5','예수님이 그 이름을 생명책에서 지우지 않고 아버지와 천사들 앞에서 시인하시겠다는 약속입니다.','완벽 회피 시 마나 +30, 모든 기술 대기 시간 3초 단축 · 기도 제단에서 완드 진화')
 ],
 philadelphia:[
  blessing('pillar','성전의 기둥','계 3:12','이기는 자를 하나님의 성전 기둥이 되게 하시겠다는 약속입니다.','모아치는 중에는 받는 피해가 60% 줄고 피격에 밀리지 않음 · 최대 생명 +18'),
  blessing('seal','세 이름을 기록하는 복','계 3:12','하나님의 이름과 새 예루살렘의 이름과 예수님의 새 이름을 이기는 자 위에 기록하시겠다는 약속입니다.','한 전투에서 기술을 세 번 쓸 때마다 방금 쓴 기술이 다시 준비되고 마나 +25 · 공격력 +3')
 ],
 laodicea:[blessing('throne','보좌에 함께 앉음','계 3:21','예수님이 이기는 자를 자기 보좌에 함께 앉게 하시겠다는 약속입니다.','보스에게 주는 피해 +20%, 보스 생명이 절반 이하면 +50% · 공격력 +5')],
 inner:[gift('new_person','새 사람','최대 생명이 15 증가합니다.')],
 babylon:[gift('fall_of_babylon','무너진 성의 증표','영계로 가는 길이 열립니다.')],
 spirit:[gift('last_victory','승리의 기록','마지막 싸움의 결말을 봅니다.')]
};

const allBlessings=CHURCH_IDS.flatMap(church=>PROMISES[church]);
export function churchBlessings(state,id){
  const gifts=id?(CHURCH_IDS.includes(id)?PROMISES[id]:[]):allBlessings;
  return gifts.filter(gift=>state.promises.includes(gift.id));
}
