// Mid-bosses (봉인의 수호자 and the watch rooms). Each church sends one strong
// guardian of its own, drawn from the letters of Revelation 2–3, instead of a
// squad. The seal room uses the first guardian, the later watch room the second.
// body: health, walk speed, damage, attack reach, telegraph time, recovery.
const guardian=(name,reference,line,visual,color,body,weapon)=>({name,reference,line,visual,color,body,weapon});

export const midBosses={
  mb_false_apostle:guardian('자칭 사도','계 2:2','“나도 사도다. 내 말을 시험할 자가 누구냐?”',
    'seer','#d8b47a',[520,1.95,8,3,.86,1.32],'sword'),
  mb_lamp_keeper:guardian('식어진 촛대지기','계 2:4–5','“첫사랑은 오래전에 꺼졌다. 이 촛대도 곧 옮겨지리라.”',
    'warden','#e2a46c',[680,1.85,9,3.1,.88,1.30]),
  mb_ten_day_jailer:guardian('열흘의 간수','계 2:10','“열흘이다. 열흘 동안 이 옥에서 나가지 못하리라.”',
    'warden','#9fc2d6',[540,1.8,8,7.5,.88,1.34]),
  mb_slanderer:guardian('훼방하는 자','계 2:9','“가난한 자들아, 너희를 향한 말이 얼마나 많은지 들어 보라.”',
    'seer','#b9a6d8',[660,1.75,8,7,.88,1.36],'scales'),
  mb_throne_guard:guardian('사단의 위를 지키는 자','계 2:13','“이곳은 보좌가 있는 곳이다. 무릎을 꿇어라.”',
    'warden','#8fb08a',[560,1.8,9,3.2,.9,1.30]),
  mb_idol_priest:guardian('우상 제물의 제사장','계 2:14','“한 입만 먹어라. 그러면 걸림돌도 사라진다.”',
    'seer','#d79a6a',[680,1.7,8,8,.9,1.38],'wand'),
  mb_deep_things:guardian('사단의 깊은 것','계 2:24','“더 깊이 내려오라. 아무도 알지 못한 것을 보여 주마.”',
    'wisp','#9a7ad6',[540,1.85,8,6.5,.88,1.34]),
  mb_jezebel_disciple:guardian('이세벨의 제자','계 2:20','“선생님께서 가르치신 대로 너도 꾀어 주마.”',
    'seer','#d88a8a',[680,1.85,8,7,.88,1.32],'wand'),
  mb_hollow_name:guardian('살았다 하는 이름','계 3:1','“나는 살아 있다. 모두가 내 이름을 그렇게 부른다.”',
    'seer','#cdb4e0',[600,1.8,8,7,.88,1.34],'sword'),
  mb_soiled_garment:guardian('더럽혀진 옷','계 3:4','“흰 옷이 무슨 소용이냐. 너도 곧 얼룩지리라.”',
    'shade','#8c8a74',[660,2.35,9,4.4,.84,1.26]),
  mb_door_shutter:guardian('문을 닫으려는 자','계 3:8','“열린 문이라고? 내가 지금 닫아 주마.”',
    'shade','#d8c38e',[600,2.2,9,4.6,.86,1.28]),
  mb_hour_of_trial:guardian('시험의 때','계 3:10','“온 세상에 임할 시간이 지금 네 앞에 왔다.”',
    'wisp','#e0d39a',[680,1.8,8,6,.9,1.34]),
  mb_self_rich:guardian('스스로 부요하다는 자','계 3:17','“나는 부자라. 부족한 것이 하나도 없다.”',
    'seer','#d9b25a',[620,1.75,9,7,.9,1.34],'scales'),
  mb_lukewarm:guardian('미지근한 물줄기','계 3:16','“차지도 덥지도 않다. 그래서 편하지 않으냐?”',
    'seer','#9ed8d6',[680,1.75,8,7,.9,1.36],'wand'),
  mb_double_mind:guardian('두 마음','약 1:8','“이쪽도 저쪽도 내 마음이다. 어느 쪽을 벨 테냐?”',
    'seer','#c7bde5',[640,1.9,8,7,.86,1.30],'scales'),
  mb_merchant:guardian('바벨론의 상인','계 18:11','“이 상품을 다시 사 줄 자가 없다니!”',
    'warden','#edc66d',[700,1.85,10,7,.88,1.30]),
  mb_locust:guardian('무저갱의 황충','계 9:3','“다섯 달 동안 우리는 쏘고 또 쏘리라.”',
    'shade','#c2aaff',[700,2.4,10,4.6,.82,1.24])
};

const roster={
  ephesus:['mb_false_apostle','mb_lamp_keeper'],
  smyrna:['mb_ten_day_jailer','mb_slanderer'],
  pergamum:['mb_throne_guard','mb_idol_priest'],
  thyatira:['mb_deep_things','mb_jezebel_disciple'],
  sardis:['mb_hollow_name','mb_soiled_garment'],
  philadelphia:['mb_door_shutter','mb_hour_of_trial'],
  laodicea:['mb_self_rich','mb_lukewarm'],
  inner:['mb_double_mind','mb_double_mind'],
  babylon:['mb_merchant','mb_merchant'],
  spirit:['mb_locust','mb_locust']
};

export const isMidBoss=role=>Object.hasOwn(midBosses,role);
// The seal room (elite) meets the first guardian; the later watch room (mid) the second.
export function midBossFor(area,kind){
  const pair=roster[area]||roster.ephesus;
  return pair[kind==='mid'?1:0];
}
