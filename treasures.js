// Relics work while carried. A legendary inscription only works from its equipped slot.
export const relics={
  echo:['메아리의 인장','적중한 자리에 두 번째 충격파가 일어납니다.'],
  cinder:['잿불 깃털','대시가 지나간 자리에 불씨가 남습니다.'],
  prism:['프리즘 조각','모은 공격에서 빛의 탄환이 갈라집니다.'],
  sling:['다윗의 물맷돌','열 번째 처치마다 가까운 적을 꿰뚫는 물맷돌을 던집니다.'],
  trumpet:['기드온의 나팔','대시 공격의 직접 피해가 40% 증가합니다.'],
  locks:['삼손의 머리카락','생명이 절반 이하일 때 기본 공격이 30% 빨라집니다.'],
  mannaJar:['만나 항아리','전투방을 마칠 때 생명 5를 회복합니다.'],
  dove:['노아의 비둘기','대시를 시작할 때 서리 고리가 가까운 적을 냉각합니다.'],
  almond:['아론의 싹 난 지팡이','영을 불러낼 때 영의 수명이 5초 늘어납니다.'],
  linen:['세마포 두루마리','치명타를 가하면 생명 1을 회복합니다.'],
  lampOil:['등잔의 기름','불씨와 섞인 기술 폭발의 반경이 20% 커집니다.'],
  ramHorn:['희년의 뿔','다음 파도가 시작될 때 두 기술의 재사용 시간이 1초 줄어듭니다.'],
  clay:['토기 조각','벽에 부딪힌 적에게 주는 충돌 피해가 두 배가 됩니다.'],
  staff:['목자의 지팡이','생명이 절반 이하일 때 빛 조각을 더 멀리서 흡수합니다.'],
  pearl:['값진 진주','보물 창고를 열 때 골드 20을 추가로 얻습니다.'],
  pitcher:['기름병','회복 물약을 쓸 때 최대 생명의 10%를 더 회복합니다.'],
  plumb:['다림줄','움직이지 않고 놓은 3단계 모아치기의 피해가 20% 증가합니다.'],
  hyssop:['우슬초','서리 고리로 냉각된 적이 1초 더 느려집니다.'],
  sandal:['순례자의 신','대시 후 누른 채 달리는 속도가 12% 증가합니다.'],
  lampstand:['작은 등대','두 번째 기술을 쓸 때 성도 발밑에 지연 폭발이 생깁니다.']
};
export function drawRelic(owned=[],random=Math.random){
  const carried=Array.isArray(owned)?owned:[];
  const pool=Object.keys(relics).filter(id=>!carried.includes(id));
  return pool.length?pool[Math.floor(random()*pool.length)]:null;
}
export function hasRelicChest(room){
  return !!(room?.relicDrop||room?.relicChestGold||Array.isArray(room?.relicChoices)&&room.relicChoices.length);
}
export function stockRelicChest(run,room,random=Math.random,fallback=true){
  if(room.relicChestOpened||hasRelicChest(room))return hasRelicChest(room);
  const id=drawRelic(run.items,random);
  if(id)room.relicDrop=id;
  else if(fallback)room.relicChestGold=true;
  return hasRelicChest(room);
}
export function claimRelicChest(run,room){
  if(!hasRelicChest(room))return null;
  if(!Array.isArray(run.items))run.items=[];
  const formerChoices=Array.isArray(room.relicChoices)?room.relicChoices:[];
  const id=[room.relicDrop,...formerChoices].find(key=>Object.hasOwn(relics,key)&&!run.items.includes(key));
  delete room.relicChoices;
  delete room.relicDrop;
  delete room.relicChestGold;
  room.relicChestOpened=true;
  if(id){
    run.items.push(id);
    return {id};
  }
  const gold=40;
  run.gold=(run.gold||0)+gold;
  return {gold};
}
export const legends={
  mantle:['엘리야의 겉옷','둘째 고유기 시전 지점에 0.4초 뒤 반경 3.5m 추가 충격파.'],
  jaw:['사사의 턱뼈','검·큰 칼·저울의 기본 공격 3연타째에 목표 지점에서 충격파.'],
  flint:['시냇가의 부싯돌','다섯 번째 기본 공격에 관통탄 추가.'],
  brazier:['불씨의 향로','대시가 끝난 자리에 지연 불꽃.'],
  psalm:['찬양의 현','첫 번째 기술에 부채꼴 빛살 세 발 추가.'],
  hail:['서리의 잔','두 번째 기술이 목표 근처를 냉각.'],
  star:['새벽의 띠','풀차지 공격으로 목표 지점에 별 두 개 낙하.'],
  watch:['파수의 면류관','6초마다 적 투사체 한 발 무효화.'],
  reed:['갈대의 인장','자신이 쏘는 투사체에 기본 관통 +1 (영의 탄환 제외).'],
  kiln:['풀무의 신','대시 공격에 맞은 자리에서 화염 폭발.'],
  spirit:['문지기의 등불','첫 번째 기술 사용 시 호위령 하나 소환.'],
  balm:['길르앗의 향유','회복 물약을 사용하면 1초간 무적.']
};
