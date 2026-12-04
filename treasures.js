import {roomRandom} from './pilgrimage-economy.js';

// Primordial chapters are collected once per save slot. Their bonuses are derived from the collection.
export const scriptureChapters={
  matthew24:{name:'마태복음 24장',theme:'깨어 있으라',reference:'마 24:42–44',stat:'defense',bonus:.03,description:'피해 감소율 +3%p'},
  matthew25:{name:'마태복음 25장',theme:'달란트 비유',reference:'마 25:14–30',stat:'attackBonus',bonus:2,description:'공격력 +2'},
  deuteronomy28:{name:'신명기 28장',theme:'순종하여 받는 복',reference:'신 28:1–2',stat:'skillDamage',bonus:.05,description:'기술 피해 +5%'}
};
export function scriptureChapterIds(ids){
  return Array.isArray(ids)?[...new Set(ids.filter(id=>typeof id==='string'&&Object.hasOwn(scriptureChapters,id)))]:[];
}
export function scriptureBonuses(state){
  const bonus={defense:0,attackBonus:0,skillDamage:0};
  for(const id of scriptureChapterIds(state.scriptureChapters)){
    const chapter=scriptureChapters[id];
    bonus[chapter.stat]+=chapter.bonus;
  }
  return bonus;
}
export function claimScriptureChapter(state,room){
  const collected=scriptureChapterIds(state.scriptureChapters);
  const remaining=Object.keys(scriptureChapters).filter(id=>!collected.includes(id));
  if(!remaining.length)return null;
  const stream=room.layoutSeed==null?'scripture chapter '+(state.run.church??'')+' '+(room.id??0):'scripture chapter';
  const random=roomRandom(room.layoutSeed??state.run.map?.seed,stream);
  if(random()>=.10)return null;
  const id=remaining[Math.floor(random()*remaining.length)];
  state.scriptureChapters=[...collected,id];
  return scriptureChapters[id];
}

// Relics work while carried. A legendary inscription only works from its equipped slot.
export const relics={
  echo:['여리고의 양각나팔','적중한 자리에 두 번째 충격파가 일어납니다.','수 6:4–5, 20'],
  cinder:['제단 숯불','대시가 지나간 자리에 불씨가 남습니다.','사 6:6–7'],
  prism:['수정 같은 생명수','모은 공격에서 빛의 탄환이 갈라집니다.','계 22:1'],
  sling:['다윗의 물맷돌','열 번째 처치마다 가까운 적을 꿰뚫는 물맷돌을 던집니다.','삼상 17:40, 49'],
  trumpet:['기드온의 나팔','대시 공격의 직접 피해가 40% 증가합니다.','삿 7:16, 20'],
  locks:['삼손의 일곱 머리털','생명이 절반 이하일 때 기본 공격이 30% 빨라집니다.','삿 16:17, 19'],
  mannaJar:['사르밧의 가루통','전투방을 마칠 때 생명 5를 회복합니다.','왕상 17:12–16'],
  dove:['감람 잎사귀','대시를 시작할 때 서리 고리가 가까운 적을 냉각합니다.','창 8:11'],
  almond:['아론의 싹 난 지팡이','영을 불러낼 때 영의 수명이 5초 늘어납니다.','민 17:8'],
  linen:['바울의 손수건','치명타를 가하면 생명 1을 회복합니다.','행 19:11–12'],
  lampOil:['슬기로운 처녀의 등기름','불씨와 섞인 기술 폭발의 반경이 20% 커집니다.','마 25:3–4'],
  ramHorn:['희년의 나팔','다음 파도가 시작될 때 두 기술의 재사용 시간이 1초 줄어듭니다.','레 25:9–10'],
  clay:['기드온의 빈 항아리','벽에 부딪힌 적에게 주는 충돌 피해가 두 배가 됩니다.','삿 7:16, 19'],
  staff:['목자의 막대기','생명이 절반 이하일 때 빛 조각을 더 멀리서 흡수합니다.','시 23:4'],
  pearl:['값진 진주','보물 창고를 열 때 골드 20을 추가로 얻습니다.','마 13:45–46'],
  pitcher:['과부의 기름 그릇','기름병을 쓸 때 최대 생명의 10%를 더 회복합니다.','왕하 4:2–7'],
  plumb:['아모스가 본 다림줄','움직이지 않고 놓은 3단계 모아치기의 피해가 20% 증가합니다.','암 7:7–8'],
  hyssop:['유월절의 우슬초','서리 고리로 냉각된 적이 1초 더 느려집니다.','출 12:22'],
  sandal:['열두 제자의 신','대시 후 누른 채 달리는 속도가 12% 증가합니다.','막 6:8–9'],
  lampstand:['금 등잔대','두 번째 기술을 쓸 때 성도 발밑에 지연 폭발이 생깁니다.','출 25:31, 37']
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
export function claimSealedChest(state,room){
  const reward=claimRelicChest(state.run,room);
  return reward?{...reward,chapter:claimScriptureChapter(state,room)}:null;
}
export const legends={
  mantle:['엘리야의 겉옷','둘째 고유기 시전 지점에 0.4초 뒤 반경 3.5m 추가 충격파.','왕하 2:13–14'],
  jaw:['삼손의 나귀 턱뼈','검·큰 칼·저울의 기본 공격 3연타째에 목표 지점에서 충격파.','삿 15:15–17'],
  flint:['길갈의 부싯돌 칼','다섯 번째 기본 공격에 관통탄 추가.','수 5:2–3'],
  brazier:['제단 불의 향로','대시가 끝난 자리에 지연 불꽃.','민 16:46–48'],
  psalm:['다윗의 수금','첫 번째 기술에 부채꼴 빛살 세 발 추가.','삼상 16:23'],
  hail:['모세가 들어 올린 지팡이','두 번째 기술이 목표 근처를 냉각.','출 9:23–24'],
  star:['기브온의 해와 달','풀차지 공격으로 목표 지점에 빛 두 줄기 낙하.','수 10:12–13'],
  watch:['성벽을 지키는 파수','6초마다 적 투사체 한 발 무효화.','느 4:9, 16'],
  reed:['성전을 재는 갈대','자신이 쏘는 투사체에 기본 관통 +1 (영의 탄환 제외).','계 11:1'],
  kiln:['갈멜산의 제단 불','대시 공격에 맞은 자리에서 화염 폭발.','왕상 18:36–38'],
  spirit:['일곱 별','첫 번째 기술 사용 시 호위령 하나 소환.','계 1:16, 20'],
  balm:['길르앗의 유향','기름병을 사용하면 1초간 무적.','렘 8:22']
};
