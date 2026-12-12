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
export const EVOLUTION={greatsword:'iron_rod',bow:'white_stone',scales:'morning_star',wand:'life_book'};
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
 ephesus:[blessing('fruit','생명나무 과실','계 2:7','하나님의 낙원에 있는 생명나무 열매를 주시겠다는 약속입니다.','생명이 절반 아래일 때 적중하면 생명 20% 회복. 주변 일반 적을 2초간 묶습니다. (20초마다)')],
 smyrna:[
  blessing('crown','생명의 면류관','계 2:10','죽도록 충성하라는 말씀과 함께 주신 약속입니다.','완벽 회피에 성공하면 2초간 직접 공격이 모두 치명타로 적중합니다.'),
  blessing('second_life','둘째 사망의 해를 면함','계 2:11','이기는 자가 둘째 사망의 해를 입지 않으리라는 약속입니다.','지역마다 한 번, 치명상을 입으면 생명 50%로 부활하고 3초 동안 무적이 됩니다.')
 ],
 pergamum:[
  blessing('manna','감추었던 만나','계 2:17','이기는 자에게 감추었던 만나를 주시겠다는 약속입니다.','전투방을 정화할 때마다 생명 10%를 회복하고 마나를 가득 채웁니다.'),
  blessing('white_stone','흰 돌','계 2:17','받는 이만 아는 새 이름이 적힌 흰 돌을 주시겠다는 약속입니다.','생명이 가득 찬 적에게 첫 타격이 두 배의 피해를 줍니다. · 활 진화의 열쇠')
 ],
 thyatira:[
  blessing('iron_rod','철장','계 2:26–27','끝까지 예수님의 일을 지키는 이에게 만국을 다스리는 권세를 주시겠다는 약속입니다.','모아치기가 적중하면 충격파가 땅을 가르고 보스 경직을 30 더 쌓습니다. (3초마다) · 큰 칼 진화의 열쇠'),
  blessing('morning_star','새벽 별','계 2:28','이기는 자에게 새벽 별을 주시겠다는 약속입니다.','8회 적중할 때마다 가까운 적에게 별 세 개가 잇따라 떨어집니다. · 저울 진화의 열쇠')
 ],
 sardis:[
  blessing('white_robe','흰 옷','계 3:5','이기는 자에게 흰 옷을 입히시겠다는 약속입니다.','피격을 한 번 막고 1초 동안 무적이 됩니다. 12초마다 흰 옷이 복구됩니다.'),
  blessing('life_book','생명책 녹명','계 3:5','예수님이 그 이름을 생명책에서 지우지 않고 아버지와 천사들 앞에서 시인하시겠다는 약속입니다.','적을 처치할 때마다 모든 기술의 남은 대기 시간 0.8초 단축, 마나 4 회복. · 완드 진화의 열쇠')
 ],
 philadelphia:[
  blessing('pillar','성전의 기둥','계 3:12','이기는 자를 하나님의 성전 기둥이 되게 하시겠다는 약속입니다.','1초간 자리를 지키면 빛의 기둥이 솟습니다. 그 자리에 있는 동안 받는 피해 40% 감소, 밀려남 방지.'),
  blessing('seal','세 이름을 기록하는 복','계 3:12','하나님의 이름과 새 예루살렘의 이름과 예수님의 새 이름을 이기는 자 위에 기록하시겠다는 약속입니다.','일반 공격, 모아치기, 기술을 모두 쓰면 모든 기술이 즉시 준비되고 마나 30 회복. (10초마다)')
 ],
 laodicea:[blessing('throne','보좌에 함께 앉음','계 3:21','예수님이 이기는 자를 자기 보좌에 함께 앉게 하시겠다는 약속입니다.','정예와 보스를 5회 타격할 때마다 그 적의 최대 생명 3%만큼 피해를 추가합니다. (적마다 2초 간격)')],
 inner:[gift('new_person','새 사람','최대 생명이 15 증가합니다.')],
 babylon:[gift('fall_of_babylon','무너진 성의 증표','영계로 가는 길이 열립니다.')],
 spirit:[gift('last_victory','승리의 기록','마지막 싸움의 결말을 봅니다.')]
};

// A promise belongs to its original letter, even when found elsewhere.
export const allBlessings=CHURCH_IDS.flatMap(church=>PROMISES[church].map(gift=>({...gift,church})));
export function churchBlessings(state,id){
  return allBlessings.filter(gift=>(!id||id===gift.church)&&state.promises.includes(gift.id));
}
