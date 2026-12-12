export const uniqueGear={
  lampblade:{name:'꺼지지 않는 등불검',slot:'weapon',rar:'legend',family:'kindler',
    effect:'공격 고유기 또는 첫째 주문 시전 후 4초 안에 첫 무기 공격이 적중하면 불꽃 파동을 일으킵니다.',
    aff:{atk:.15,skill:.10,nova:.08},finish:['#ae623c','#ffd09a','#ff9c4f']},
  thunderCrown:{name:'뇌성을 머금은 관',slot:'helm',rar:'legend',family:'cantor',
    effect:'완벽 회피 또는 탄 되받아치기로 마나와 기마 게이지를 각각 8씩 추가로 채웁니다.',
    aff:{hp:32,manaCapacity:12,cdr:.07},finish:['#507cb4','#d5efff','#88c9fa']},
  pilgrimCoat:{name:'파도를 건넌 겉옷',slot:'armor',rar:'legend',family:'wayfarer',
    effect:'전투 중 유틸기 또는 둘째·셋째 주문 시전 시 최대 생명의 5%를 회복합니다. 재발동 8초.',
    aff:{dr:.065,hp:38,manaRegen:.55},finish:['#3c807b','#eed590','#88dfd4']},
  patientGirdle:{name:'기다림의 모래띠',slot:'belt',rar:'legend',family:'watchman',
    effect:'3단계 모아치기 적중 시 공격 고유기 또는 첫째 주문의 재사용 시간이 1.8초 줄어듭니다. 재발동 3초.',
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
    effect:'불붙은 적에게 가하는 고유기·주문 피해가 18% 증가합니다.',
    aff:{crit:.04,skill:.12},finish:['#8f4438','#f9c19c','#fb8454']},
  swiftSoles:{name:'바람매듭 순례화',slot:'boots',rar:'epic',family:'wayfarer',
    effect:'대시 충전에 걸리는 시간이 15% 줄어듭니다.',
    aff:{spd:.09,aspd:.07},finish:['#749b91','#eee1bb','#82dbc5']},
  stoneGate:{name:'현무암 성문 방패',slot:'shield',rar:'epic',family:'warder',
    effect:'적 투사체로 받는 피해가 16% 감소합니다.',
    aff:{dr:.073,poisePower:.105},finish:['#535666','#c6a883','#dbad71']}
};

export function uniqueGearDesign(item){
  const id=item?.unique;
  const design=typeof id==='string'&&Object.hasOwn(uniqueGear,id)?uniqueGear[id]:null;
  return design&&design.slot===item.slot&&design.rar===item.rar?design:null;
}

export const mixBonuses=[
  {families:3,label:'혼합 착용 3계열',effect:'최대 생명 +18 · 최대 마나 +6',hp:18,mana:6},
  {families:4,label:'혼합 착용 4계열',effect:'이동 속도 +6% · 공격 속도 +8%',speed:.06,attackSpeed:.08}
];
