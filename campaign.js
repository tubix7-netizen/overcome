// Entry readings paraphrase their cited passage. Enemies and player dialogue are game adaptations.
const area = (name, reference, entry, letter, bosses, kicker='일곱 교회') => ({
  name, reference, entry, letter, bosses, foe: bosses.join(' · '), kicker
});
export const CAMPAIGN = {
  ephesus: area('에베소','계 2:1–7','에베소에 보낸 편지','수고하며 견뎌 온 일을 안다. 처음 사랑을 기억하고 처음 행위를 회복하라. 이긴 이에게 생명나무의 열매가 약속되었다.',['니골라','거짓 목자']),
  smyrna: area('서머나','계 2:8–11','서머나에 보낸 편지','환난과 궁핍 가운데 있는 너를 안다. 다가올 고난을 두려워하지 말고 끝까지 충성하라. 이기는 자에게 둘째 사망이 미치지 않는다.',['참소의 그림자']),
  pergamum: area('버가모','계 2:12–17','버가모에 보낸 편지','어려움 속에서도 내 이름을 지켰다. 발람의 가르침에서 돌이키라. 감추었던 만나와 새 이름이 적힌 흰 돌을 주겠다.',['발람','발락']),
  thyatira: area('두아디라','계 2:18–29','두아디라에 보낸 편지','사랑과 믿음, 섬김과 인내를 안다. 미혹을 버리고 이미 가진 것을 굳게 붙들라. 끝까지 지킨 이에게 다스릴 권세와 새벽별을 주겠다.',['여자 이세벨']),
  sardis: area('사데','계 3:1–6','사데에 보낸 편지','살았다는 이름은 있으나 깨어날 때다. 남은 것을 굳건하게 하고 받은 말씀을 지키라. 이긴 자는 흰 옷을 입고 그 이름이 생명책에 남는다.',['잠든 파수꾼']),
  philadelphia: area('빌라델비아','계 3:7–13','빌라델비아에 보낸 편지','작은 힘으로도 내 말을 지켰다. 열어 둔 문이 네 앞에 있으니 가진 것을 굳게 잡으라. 이긴 자를 성전의 기둥으로 삼겠다.',['문턱의 시험']),
  laodicea: area('라오디게아','계 3:14–22','라오디게아에 보낸 편지','스스로 풍족하다 여기지만 미지근함에서 돌이키라. 문을 두드리는 음성을 듣고 열라. 이긴 이에게 함께 보좌에 앉는 약속이 있다.',['미지근함의 그림자']),
  inner: area('나의 내면','엡 4:22–24','거울 앞의 성도','일곱 교회의 편지를 들은 성도 앞에 익숙한 걸음걸이와 무기를 든 그림자가 나타난다.',['옛 사람'],'내면의 싸움'),
  babylon: area('바벨론','계 17–18장','바벨론의 문','황금빛 성의 장식이 떨어지고 그 안에 숨었던 세력들이 모습을 드러낸다.',['큰 음녀','열 뿔','여덟째 왕'],'마지막 순례'),
  spirit: area('영계','계 20–21장','마지막 문','성도는 무저갱을 지나 마지막 싸움으로 나아간다.',['범죄한 네 천사','큰 붉은 용','옛 뱀'],'마지막 순례')
};
export const CHURCH_IDS=Object.keys(CAMPAIGN).slice(0,7);
export const FINAL_IDS=['inner','babylon','spirit'];
export const weaponLabels={sword:'검',greatsword:'큰 칼',bow:'활',wand:'완드',scales:'저울'};
export const EVOLUTION={greatsword:'iron_rod',bow:'white_stone',scales:'morning_star',wand:'life_book'};
export const DIFFICULTIES=['normal','hard','truth'];
const gift=(id,label,description)=>({id,label,description});
export const PROMISES={
 ephesus:[gift('fruit','생명나무 과실','최대 생명이 10 증가합니다.')],
 smyrna:[gift('crown','생명의 면류관','최대 생명이 15 증가합니다.')],
 pergamum:[gift('manna','감추었던 만나','전투방을 정화하면 생명을 3 회복합니다.'),gift('white_stone','흰 돌','활이 즉시 진화합니다.')],
 thyatira:[gift('iron_rod','철장','큰 칼이 즉시 진화합니다.'),gift('morning_star','새벽별','저울이 즉시 진화합니다.')],
 sardis:[gift('white_robe','흰 옷','최대 생명이 12 증가합니다.'),gift('life_book','생명책 녹명','완드가 즉시 진화합니다.')],
 philadelphia:[gift('pillar','성전의 기둥','최대 생명이 18 증가합니다.'),gift('seal','하나님의 인','공격력이 3 증가합니다.')],
 laodicea:[gift('throne','보좌에 함께 앉음','공격력이 5 증가합니다.')],
 inner:[gift('new_person','새 사람','최대 생명이 15 증가합니다.')],
 babylon:[gift('fall_of_babylon','무너진 성의 증표','영계로 가는 길이 열립니다.')],
 spirit:[gift('last_victory','승리의 기록','마지막 싸움의 결말을 봅니다.')]
};
