import {covenantGear} from './covenant-gear.js';
import {voyageGear} from './voyage-gear.js';
export const uniqueGear={
  lampblade:{name:'꺼지지 않는 등불검',slot:'weapon',rar:'legend',family:'kindler',
    effect:'공격 고유기 시전 후 4초 안에 첫 무기 공격이 적중하면 불꽃 파동을 일으킵니다.',
    aff:{atk:.15,skill:.10,nova:.08},finish:['#ae623c','#ffd09a','#ff9c4f']},
  thunderCrown:{name:'뇌성을 머금은 관',slot:'helm',rar:'legend',family:'cantor',
    effect:'완벽 회피 또는 탄 되받아치기로 마나와 기마 게이지를 각각 8씩 추가로 채웁니다.',
    aff:{hp:32,manaCapacity:12,cdr:.07},finish:['#507cb4','#d5efff','#88c9fa']},
  pilgrimCoat:{name:'파도를 건넌 겉옷',slot:'armor',rar:'legend',family:'wayfarer',
    effect:'전투 중 유틸기 시전 시 최대 생명의 5%를 회복합니다. 재발동 8초.',
    aff:{dr:.065,hp:38,manaRegen:.55},finish:['#3c807b','#eed590','#88dfd4']},
  patientGirdle:{name:'기다림의 모래띠',slot:'belt',rar:'legend',family:'watchman',
    effect:'3단계 모아치기 적중 시 공격 고유기 재사용 시간이 1.8초 줄어듭니다. 재발동 3초.',
    aff:{crit:.055,finisher:.18,aspd:.08},finish:['#70628a','#e8d3e7','#ce9cf0']},
  stormSandals:{name:'폭풍을 딛는 신',slot:'boots',rar:'legend',family:'scout',
    effect:'완벽 회피 또는 탄 되받아치기 시 대시 충전 1칸을 즉시 되돌려 받습니다. 재발동 4초.',
    aff:{spd:.085,evadeSkill:.085,rushSpeed:.14},finish:['#4b5e9b','#c4d8ff','#8da9ff']},
  dawnMirror:{name:'새벽을 비추는 방패',slot:'shield',rar:'legend',family:'warder',
    effect:'적 투사체를 막고 가까운 적을 빛으로 밀어냅니다. 재발동 8초.',
    aff:{dr:.07,hp:34,manaCapacity:10},finish:['#b97871','#ffe0ba','#ffa5aa']},
  splitEdge:{name:'갈라진 빛의 칼날',slot:'weapon',rar:'epic',family:'scout',
    effect:'노출된 적에게 가하는 무기 공격 피해가 18% 증가합니다.',
    aff:{atk:.12,finisher:.10},finish:['#bb9c60','#fff4cc','#f8d580']},
  dewHood:{name:'이슬을 모으는 두건',slot:'helm',rar:'epic',family:'cantor',
    effect:'마나가 절반 이하일 때 초당 마나 회복이 1.4 증가합니다.',
    aff:{hp:18,manaCapacity:10},finish:['#4e7199','#d7ecfa','#86dae8']},
  reedMail:{name:'꺾이지 않는 갈대갑옷',slot:'armor',rar:'epic',family:'watchman',
    effect:'생명이 60% 이하일 때 받는 피해가 10% 감소합니다.',
    aff:{dr:.060,hp:24},finish:['#7e854d','#d7c49a','#b3c582']},
  cinderKnot:{name:'불씨를 매단 허리끈',slot:'belt',rar:'epic',family:'kindler',
    effect:'불붙은 적에게 가하는 고유기 피해가 18% 증가합니다.',
    aff:{crit:.04,skill:.12},finish:['#8f4438','#f9c19c','#fb8454']},
  swiftSoles:{name:'바람매듭 순례화',slot:'boots',rar:'epic',family:'wayfarer',
    effect:'대시 충전에 걸리는 시간이 15% 줄어듭니다.',
    aff:{spd:.09,aspd:.07},finish:['#749b91','#eee1bb','#82dbc5']},
  stoneGate:{name:'현무암 성문 방패',slot:'shield',rar:'epic',family:'warder',
    effect:'적 투사체로 받는 피해가 16% 감소합니다.',
    aff:{dr:.073,poisePower:.105},finish:['#535666','#c6a883','#dbad71']},
  twinDawn:{name:'쌍둥이 새벽',slot:'weapon',shape:'sword',rar:'legend',family:'cantor',
    effect:'무기 공격을 세 번 쓸 때마다 양옆에서 검기 두 갈래가 교차하며 적을 관통합니다.',
    aff:{atk:.16,aspd:.09,crit:.05},finish:['#d58b79','#ffe8b1','#ffacb1']},
  quakingSun:{name:'해를 가르는 자',slot:'weapon',shape:'greatsword',rar:'legend',family:'warder',
    effect:'2단계 이상 모아치기로 전방에 세 번의 균열을 일으킵니다. 적마다 한 번 피해를 주고 약점을 2초간 노출합니다.',
    aff:{atk:.17,finisher:.17,poisePower:.085},finish:['#b84d37','#ffe38c','#ff923d']},
  seaWing:{name:'바다 제비',slot:'weapon',shape:'bow',rar:'legend',family:'scout',
    effect:'대시가 끝나면 가까운 적을 향해 깃털을 날립니다. 적 셋까지 관통하며 냉각합니다. 재발동 2초.',
    aff:{atk:.15,spd:.07,frostStrike:.16},finish:['#247a88','#e0fffa','#69eacd']},
  almondBough:{name:'싹튼 아몬드 가지',slot:'weapon',shape:'wand',rar:'legend',family:'kindler',
    effect:'첫째 기술로 가까운 적의 발밑에 꽃을 피웁니다. 꽃이 터지며 적을 맞히면 최대 생명의 4%를 회복합니다. 재발동 5초.',
    aff:{atk:.15,skill:.14,manaRegen:.48},finish:['#627945','#fff3ce','#a1dc79']},
  violetOrbit:{name:'자수정 궤도',slot:'weapon',shape:'scales',rar:'legend',family:'cantor',
    effect:'둘째 기술을 쓰면 자수정 세 개가 차례로 가까운 적을 찾아 날아갑니다. 재발동 4초.',
    aff:{atk:.14,skill:.13,cdr:.07},finish:['#7255a5','#f3defc','#cea2ff']},
  wellCrown:{name:'샘지기의 관',slot:'helm',shape:'helm',rar:'legend',family:'kindler',
    effect:'첫째 기술을 쓰면 2초 동안 0.5초마다 마나를 4씩 회복합니다. 재발동 4초.',
    aff:{hp:28,manaCapacity:14,skill:.11},finish:['#407591','#f6dfa7','#60f2e6']},
  cedarMail:{name:'백향목 판갑',slot:'armor',shape:'armor',rar:'legend',family:'warder',
    effect:'생명이 절반 이상일 때 받는 한 번의 피해를 35% 줄이고 밀려나지 않습니다. 재발동 5초.',
    aff:{dr:.07,hp:42,poisePower:.08},finish:['#536843','#f1ca88','#fca952']},
  ribbonOath:{name:'붉은 실의 맹약',slot:'belt',shape:'belt',rar:'legend',family:'wayfarer',
    effect:'2단계 이상 모아치기가 적중하면 둘째 기술의 재사용 시간이 1.5초 줄고 마나를 6 회복합니다. 재발동 3초.',
    aff:{crit:.055,finisher:.16,manaCapacity:12},finish:['#af3946','#ffdeb2','#ff7179']},
  mistSteps:{name:'안개를 밟는 신',slot:'boots',shape:'boots',rar:'legend',family:'scout',
    effect:'대시를 시작한 자리에 서리가 남습니다. 주변 적을 즉시 냉각하고 0.5초 뒤 얼음이 터집니다. 재발동 3초.',
    aff:{spd:.08,rushSpeed:.18,frostStrike:.17},finish:['#5984ac','#f4fafc','#90e6ff']},
  pearlWall:{name:'진주성벽 방패',slot:'shield',shape:'shield',rar:'legend',family:'warder',
    effect:'피해를 받으면 1초 뒤 진주가 터져 주변 적에게 피해를 주고 최대 생명의 6%를 회복합니다. 재발동 9초.',
    aff:{dr:.065,hp:35,manaRegen:.60},finish:['#484b83','#ffeed3','#e7dfff']},
  ...voyageGear,
  ...covenantGear
};

// Keep the vault's original ordered pool stable across existing room seeds.
export const lanternLegends=Object.keys(uniqueGear).filter(id=>uniqueGear[id].shape&&!Object.hasOwn(voyageGear,id)&&!Object.hasOwn(covenantGear,id));
export function uniqueGearDesign(item){
  const id=item?.unique;
  const design=typeof id==='string'&&Object.hasOwn(uniqueGear,id)?uniqueGear[id]:null;
  return design&&design.slot===item.slot&&design.rar===item.rar?design:null;
}

// Two possible motifs for each slot. Their names come from the same imagery
// as the combat trigger, while the base and family rolls stay independent.
export const gearPatterns={
  chime:{slot:'weapon',name:'뇌성',effect:'무기 공격이 네 번 적중할 때마다 2m 안에 벼락이 떨어집니다. 재발동 1초.',
    titles:['벼락이 쓴 글씨','네 번째 우레','구름 위의 종','요동치는 시내산','천둥의 지휘자']},
  breach:{slot:'weapon',name:'파성',effect:'적마다 첫 무기 공격이 1.6초간 약점을 노출합니다.',
    titles:['여리고의 균열','성벽이 무너진 날','새벽의 파성추','첫 나팔의 메아리','갑옷의 틈새']},
  glean:{slot:'helm',name:'이삭 줍기',effect:'적 셋을 처치할 때마다 최대 생명의 5%를 회복합니다.',
    titles:['보아스의 밭','이삭 줍는 손길','보리 추수의 노래','들판의 세 이삭','곡식 단의 축복']},
  spring:{slot:'helm',name:'샘물',effect:'마나 35% 이하에서 무기 공격 적중 시 마나 14를 회복합니다. 재발동 5초.',
    titles:['호렙의 물줄기','바위를 가른 샘','광야의 물소리','야곱의 우물','실로암의 물결']},
  rime:{slot:'armor',name:'서릿발',effect:'피격 시 3m 안의 적을 냉각합니다. 재발동 4초.',
    titles:['헤르몬의 눈','겨울밤의 입김','서리 맺힌 가지','한밤의 고드름','은빛 눈보라']},
  shelter:{slot:'armor',name:'피난처',effect:'생명 35% 이하에서 처음 맞는 피해를 막고 1.2초간 무적이 됩니다. 방마다 한 번.',
    titles:['엔게디의 동굴','날개 아래의 쉼','산 위의 도피성','밤을 지킨 장막','절벽 아래의 그늘']},
  draw:{slot:'belt',name:'탄력',effect:'3단계 모아치기 적중 시 대시 1회를 돌려받습니다. 재발동 3초.',
    titles:['풀려난 매듭','끊어진 결박','가젤의 도약','솟구치는 갈대','힘을 모은 세 가닥']},
  weave:{slot:'belt',name:'교차',effect:'기술 적중 후 3초 안에 다음 무기 공격이 45% 더 강해집니다.',
    titles:['홍색과 청색 실','두 줄로 짠 약속','늘 엇갈리는 길','두 강의 합류','휘장의 날실']},
  embers:{slot:'boots',name:'불길',effect:'대시를 시작한 곳에 0.4초 뒤 불꽃이 솟습니다. 재발동 2초.',
    titles:['풀무불 속의 발자국','불기둥의 행진','꺼지지 않는 떨기','광야의 열기','가마의 잔불']},
  dawn:{slot:'boots',name:'기습',effect:'대시 후 1초 안에 첫 무기 공격이 적중하면 1.5초간 약점을 노출합니다.',
    titles:['해 뜨기 전의 걸음','동틀 녘의 틈','파수꾼의 기척','첫빛을 앞질러','아침 별의 궤적']},
  recoil:{slot:'shield',name:'반향',effect:'근접 공격에 맞으면 주변 2.5m에 충격파를 일으킵니다. 재발동 3초.',
    titles:['성문을 두드린 손','거인의 발구름','산울림','돌아오는 함성','바위의 대답']},
  dew:{slot:'shield',name:'흡수',effect:'투사체에 맞으면 피해를 절반으로 줄이고 마나 10을 회복합니다. 재발동 3초.',
    titles:['기드온의 양털','이슬을 머금은 잎','화살비를 담은 잔','골짜기의 물안개','조용히 내린 단비']}
};
export function gearPattern(item){
  if(!['rare','epic'].includes(item?.rar)||item.unique||!Object.hasOwn(gearPatterns,item.pattern))return null;
  const pattern=gearPatterns[item.pattern];
  return pattern.slot===item.slot?pattern:null;
}
const commonTitles=[
  '엠마오의 저녁','감람산의 새벽','가나의 혼인잔치','배를 떠난 어부','에덴의 강가','석양의 종려길',
  '들판의 백합','가나안의 포도송이','숯불 곁의 아침','벧엘의 돌베개','사막의 길잡이','레바논의 백향목',
  '갈릴리의 물안개','좁은 길의 동행','문지방의 등잔','요단의 열두 돌','무화과 그늘','산비탈의 노래',
  '눈물로 뿌린 씨앗','아침에 핀 살구꽃','돌아온 탕자','별을 세던 밤','찬송의 골짜기','먼 땅의 편지'
];
export function rollGearTitle(item,base,inventory,random){
  if(['rare','epic'].includes(item.rar)){
    const ids=Object.keys(gearPatterns).filter(id=>gearPatterns[id].slot===item.slot);
    item.pattern=ids[Math.floor(random()*ids.length)];
  }
  const titles=gearPattern(item)?.titles||commonTitles;
  const names=titles.map(title=>title+' · '+base);
  const owned=new Set(inventory.map(gear=>gear.name));
  const fresh=names.filter(name=>!owned.has(name));
  const pool=fresh.length?fresh:names;
  return pool[Math.floor(random()*pool.length)];
}

export const mixBonuses=[
  {families:3,label:'혼합 착용 3계열',effect:'최대 생명 +18 · 최대 마나 +6',hp:18,mana:6},
  {families:4,label:'혼합 착용 4계열',effect:'이동 속도 +6% · 공격 속도 +8%',speed:.06,attackSpeed:.08}
];
