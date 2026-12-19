const starterScriptures=Object.freeze({male:'proverbs24',female:'matthew24'});
export const starterScriptureId=gender=>starterScriptures[gender];

// Starting chapters are awarded when a pilgrim is created.
export const collectableScriptureIds=Object.freeze([
  'john1','samuel17','psalm23','joshua6','ephesians6','matthew25','deuteronomy28','isaiah40','philippians4'
]);
export const maxScriptureSelection=0;

export const scriptureChapters={
  proverbs24:{name:'잠언 24장',theme:'다시 일어서는 의인',reference:'잠 24:16',icon:'shield',
    reflection:'의인은 일곱 번 넘어져도 다시 일어납니다.'},
  matthew24:{name:'마태복음 24장',theme:'깨어 있으라',reference:'마 24:42–44',icon:'lamp',
    reflection:'주님이 오실 때를 모르니 깨어 준비하라는 말씀입니다.'},
  john1:{name:'요한복음 1장',theme:'생명의 빛',reference:'요 1:1–5',icon:'light',
    reflection:'말씀 안에 생명이 있었고 그 생명은 사람들의 빛이었습니다.'},
  samuel17:{name:'사무엘상 17장',theme:'다윗과 골리앗',reference:'삼상 17:45–50',icon:'sling',
    reflection:'다윗은 여호와의 이름을 의지해 골리앗에게 맞섰습니다.'},
  psalm23:{name:'시편 23편',theme:'나의 목자',reference:'시 23:1–4',icon:'staff',
    reflection:'여호와께서 목자가 되셔서 어두운 골짜기에서도 함께하십니다.'},
  joshua6:{name:'여호수아 6장',theme:'여리고의 나팔',reference:'수 6:15–20',icon:'echo',
    reflection:'백성이 정해진 때에 나팔 소리를 듣고 외치자 여리고 성벽이 무너졌습니다.'},
  ephesians6:{name:'에베소서 6장',theme:'믿음의 방패',reference:'엡 6:10–17',icon:'shield',
    reflection:'믿음의 방패를 들어 악한 자의 불화살을 막으라고 권합니다.'},
  matthew25:{name:'마태복음 25장',theme:'달란트 비유',reference:'마 25:14–30',icon:'gold',
    reflection:'종들이 주인에게 맡은 것을 어떻게 사용했는지 돌아보는 비유입니다.'},
  deuteronomy28:{name:'신명기 28장',theme:'순종하여 받는 복',reference:'신 28:1–2',icon:'archive',
    reflection:'하나님의 말씀을 듣고 지키는 이에게 주신 약속입니다.'},
  isaiah40:{name:'이사야 40장',theme:'독수리처럼 새 힘을 얻다',reference:'사 40:28–31',icon:'dove',
    reflection:'여호와를 앙망하는 자는 새 힘을 얻어 독수리처럼 날개를 치며 올라갑니다.'},
  philippians4:{name:'빌립보서 4장',theme:'능력을 주시는 이',reference:'빌 4:11–13',icon:'light',
    reflection:'바울은 풍부할 때나 궁핍할 때나 자족하는 법을 배웠고 능력을 주시는 이를 의지했습니다.'}
};
for(const chapter of Object.values(scriptureChapters)){
  chapter.description=chapter.theme;
  chapter.effects={};
}
export const isScriptureChapter=id=>typeof id==='string'&&Object.hasOwn(scriptureChapters,id);

export function scriptureChapterIds(ids){
  return Array.isArray(ids)?[...new Set(ids.filter(isScriptureChapter))]:[];
}

export function availableScriptures(state){
  const acquired=new Set(scriptureChapterIds(state?.scriptureChapters));
  return Object.keys(scriptureChapters).filter(id=>acquired.has(id));
}

// Keep chapter history for the story without letting legacy loadouts grant stats.
export function scriptureSelection(){return []}
export function preferredScriptures(){return []}
export function scriptureBonuses(){
  return {maxHp:0,maxMana:0,attackBonus:0,defense:0,speedBonus:0,skillDamage:0,critChance:0,cooldownReduction:0,
    bossDamage:0,chargeDamage:0,roomHeal:0,projectileDefense:0};
}
export function claimScriptureChapter(state,id){
  if(!isScriptureChapter(id))return null;
  const collected=scriptureChapterIds(state.scriptureChapters);
  if(collected.includes(id))return null;
  state.scriptureChapters=[...collected,id];
  return scriptureChapters[id];
}

// Legacy IDs are still recognized when converting loot from older saves.
const archived=(name,source)=>[name,'이전 순례의 기록',source];
export const relics={
  echo:archived('여리고의 양각나팔','수 6:4–5, 20'),
  cinder:archived('제단 숯불','사 6:6–7'),
  prism:archived('수정 같은 생명수','계 22:1'),
  sling:archived('다윗의 물맷돌','삼상 17:40, 49'),
  trumpet:archived('기드온의 나팔','삿 7:16, 20'),
  locks:archived('삼손의 일곱 머리털','삿 16:17, 19'),
  mannaJar:archived('사르밧의 가루통','왕상 17:12–16'),
  dove:archived('감람 잎사귀','창 8:11'),
  almond:archived('아론의 싹 난 지팡이','민 17:8'),
  linen:archived('바울의 손수건','행 19:11–12'),
  lampOil:archived('슬기로운 처녀의 등기름','마 25:3–4'),
  ramHorn:archived('희년의 나팔','레 25:9–10'),
  clay:archived('기드온의 빈 항아리','삿 7:16, 19'),
  staff:archived('목자의 막대기','시 23:4'),
  pearl:archived('값진 진주','마 13:45–46'),
  pitcher:archived('과부의 기름 그릇','왕하 4:2–7'),
  plumb:archived('아모스가 본 다림줄','암 7:7–8'),
  hyssop:archived('유월절의 우슬초','출 12:22'),
  sandal:archived('열두 제자의 신','막 6:8–9'),
  lampstand:archived('금 등잔대','출 25:31, 37')
};
export function drawRelic(){return null}
export function hasRelicChest(room){
  return !!(room?.relicDrop||room?.relicChestGold||Array.isArray(room?.relicChoices)&&room.relicChoices.length);
}
export function stockRelicChest(run,room,random=Math.random,fallback=true){
  if(room.relicChestOpened||hasRelicChest(room))return hasRelicChest(room);
  if(fallback)room.relicChestGold=true;
  return hasRelicChest(room);
}
export function claimRelicChest(run,room){
  if(!hasRelicChest(room))return null;
  delete room.relicChoices;
  delete room.relicDrop;
  delete room.relicChestGold;
  room.relicChestOpened=true;
  const gold=40;
  run.gold=(run.gold||0)+gold;
  return {gold};
}
// Legendary powers change how a fight plays, not just its numbers: each is
// a moment from the passage it quotes. Heroic uniques add a stat or an
// extra hit; a legend bends a rule.
export const legends={
  mantle:['엘리야의 겉옷','갑절의 영감 · 유틸기를 쓰면 다음 공격 고유기가 0.4초 뒤 한 번 더 저절로 시전됩니다(마나 소모 없음 · 10초마다).','왕하 2:9–14'],
  jaw:['삼손의 나귀 턱뼈','천 명을 친 턱뼈 · 적을 쓰러뜨릴 때마다 공격력이 4%씩 쌓입니다(최대 10겹 · 처치마다 6초 갱신).','삿 15:15–17'],
  flint:['길갈의 부싯돌 칼','끊어 내는 칼 · 기본 공격이 생명 15% 이하의 일반 적을 단번에 베어 냅니다.','수 5:2–3'],
  brazier:['제단 불의 향로','염병을 멈춘 향로 · 생명이 30% 아래로 떨어지면 향로가 타올라 2.5초 동안 무적이 되고 둘레의 적을 크게 태웁니다(45초마다).','민 16:46–48'],
  psalm:['다윗의 수금','악령이 떠나는 노래 · 공격 고유기를 쓸 때 수금 소리가 퍼져 둘레 일반 적의 공격을 끊고 1초 기절시키며, 보스는 2초 동안 느려집니다.','삼상 16:23'],
  hail:['모세가 들어 올린 지팡이','우박 폭풍 · 유틸기를 쓰면 3초 동안 하늘에서 큰 우박이 가까운 적들에게 차례로 떨어져 냉각시킵니다.','출 9:23–24'],
  star:['기브온의 해와 달','해야 머무르라 · 3단계 모아치기가 발동하면 2초 동안 모든 일반 적이 멈추고 보스는 크게 느려집니다(20초마다).','수 10:12–13'],
  watch:['성벽을 지키는 파수','되돌리는 파수 · 6초마다 적 투사체 한 발을 막고, 그 탄을 가장 가까운 적에게 세 배로 되돌려 보냅니다.','느 4:9, 16'],
  reed:['성전을 재는 갈대','측량 · 가장 강한 적을 재어 표시합니다. 표시된 적은 모든 피해를 25% 더 받고, 쓰러지면 다음 적이 재어집니다.','계 11:1'],
  kiln:['갈멜산의 제단 불','하늘에서 내린 불 · 대시 공격이 맞힌 자리에 하늘의 불이 떨어져 크게 터지고 3초 동안 불길이 남습니다.','왕상 18:36–38'],
  spirit:['일곱 별','오른손의 일곱 별 · 일곱 별이 몸 주위를 돌며 1초마다 가까운 적에게 별빛을 쏩니다.','계 1:16, 20'],
  balm:['길르앗의 유향','상처를 낫게 하는 유향 · 기름병을 쓰면 2초 동안 무적이 되고, 6초 동안 매초 최대 생명의 3%를 회복합니다.','렘 8:22']
};
