import {pitcherBonus} from './potions.js';

const starterScriptures=Object.freeze({male:'proverbs24',female:'matthew24'});
export const starterScriptureId=gender=>starterScriptures[gender];

// Starting chapters are awarded when a pilgrim is created.
export const collectableScriptureIds=Object.freeze([
  'john1','samuel17','psalm23','joshua6','ephesians6','matthew25','deuteronomy28','isaiah40','philippians4'
]);
export const maxScriptureSelection=3;

export const scriptureChapters={
  proverbs24:{name:'잠언 24장',theme:'다시 일어서는 의인',reference:'잠 24:16',icon:'shield',
    reflection:'의인은 일곱 번 넘어져도 다시 일어납니다.',
    description:'피해 감소율 +5%p',effects:{defense:.05}},
  matthew24:{name:'마태복음 24장',theme:'깨어 있으라',reference:'마 24:42–44',icon:'lamp',
    reflection:'주님이 오실 때를 모르니 깨어 준비하라는 말씀입니다.',
    description:'이동 속도 +8%',effects:{speedBonus:.08}},
  john1:{name:'요한복음 1장',theme:'생명의 빛',reference:'요 1:1–5',icon:'light',
    reflection:'말씀 안에 생명이 있었고 그 생명은 사람들의 빛이었습니다.',
    description:'최대 생명 +9 · 최대 마나 +6 · 공격력 +2 · 피해 감소율과 치명타 확률 +3%p · 이동 속도와 기술 피해 +4% · 재사용 시간 −3%',
    effects:{maxHp:9,maxMana:6,attackBonus:2,defense:.03,speedBonus:.04,skillDamage:.04,critChance:.03,cooldownReduction:.03}},
  samuel17:{name:'사무엘상 17장',theme:'다윗과 골리앗',reference:'삼상 17:45–50',icon:'sling',
    reflection:'다윗은 여호와의 이름을 의지해 골리앗에게 맞섰습니다.',
    description:'보스 피해 +22%',effects:{bossDamage:.22}},
  psalm23:{name:'시편 23편',theme:'나의 목자',reference:'시 23:1–4',icon:'staff',
    reflection:'여호와께서 목자가 되셔서 어두운 골짜기에서도 함께하십니다.',
    description:'전투방 정화 시 생명 7 회복',effects:{roomHeal:7}},
  joshua6:{name:'여호수아 6장',theme:'여리고의 나팔',reference:'수 6:15–20',icon:'echo',
    reflection:'백성이 정해진 때에 나팔 소리를 듣고 외치자 여리고 성벽이 무너졌습니다.',
    description:'모아치기 피해 +22%',effects:{chargeDamage:.22}},
  ephesians6:{name:'에베소서 6장',theme:'믿음의 방패',reference:'엡 6:10–17',icon:'shield',
    reflection:'믿음의 방패를 들어 악한 자의 불화살을 막으라고 권합니다.',
    description:'투사체 피해 −20% · 피해 감소율 +2%p',effects:{projectileDefense:.20,defense:.02}},
  matthew25:{name:'마태복음 25장',theme:'달란트 비유',reference:'마 25:14–30',icon:'gold',
    reflection:'종들이 주인에게 맡은 것을 어떻게 사용했는지 돌아보는 비유입니다.',
    description:'공격력 +4 · 치명타 확률 +4%p',effects:{attackBonus:4,critChance:.04}},
  deuteronomy28:{name:'신명기 28장',theme:'순종하여 받는 복',reference:'신 28:1–2',icon:'archive',
    reflection:'하나님의 말씀을 듣고 지키는 이에게 주신 약속입니다.',
    description:'기술 피해 +12% · 최대 생명 +6',effects:{skillDamage:.12,maxHp:6}},
  isaiah40:{name:'이사야 40장',theme:'독수리처럼 새 힘을 얻다',reference:'사 40:28–31',icon:'dove',
    reflection:'여호와를 앙망하는 자는 새 힘을 얻어 독수리처럼 날개를 치며 올라갑니다.',
    description:'이동 속도 +8% · 재사용 시간 −5%',effects:{speedBonus:.08,cooldownReduction:.05}},
  philippians4:{name:'빌립보서 4장',theme:'능력을 주시는 이',reference:'빌 4:11–13',icon:'light',
    reflection:'바울은 풍부할 때나 궁핍할 때나 자족하는 법을 배웠고 능력을 주시는 이를 의지했습니다.',
    description:'최대 마나 +8 · 기술 피해 +8%',effects:{maxMana:8,skillDamage:.08}}
};
export const isScriptureChapter=id=>typeof id==='string'&&Object.hasOwn(scriptureChapters,id);

export function scriptureChapterIds(ids){
  return Array.isArray(ids)?[...new Set(ids.filter(isScriptureChapter))]:[];
}

export function availableScriptures(state){
  const acquired=new Set(scriptureChapterIds(state?.scriptureChapters));
  return Object.keys(scriptureChapters).filter(id=>acquired.has(id));
}

export function scriptureSelection(state,ids){
  if(!Array.isArray(ids))return [];
  const owned=availableScriptures(state);
  return [...new Set(ids.filter(id=>owned.includes(id)))].slice(0,maxScriptureSelection);
}

export function preferredScriptures(state){
  return scriptureSelection(state,state?.scripturePreference);
}

export function scriptureBonuses(state){
  const bonus={maxHp:0,maxMana:0,attackBonus:0,defense:0,speedBonus:0,skillDamage:0,critChance:0,cooldownReduction:0,
    bossDamage:0,chargeDamage:0,roomHeal:0,projectileDefense:0};
  for(const id of scriptureSelection(state,state?.run?.scriptureLoadout)){
    for(const [stat,amount] of Object.entries(scriptureChapters[id].effects))bonus[stat]+=amount;
  }
  return bonus;
}
export function claimScriptureChapter(state,id){
  if(!isScriptureChapter(id))return null;
  const collected=scriptureChapterIds(state.scriptureChapters);
  if(collected.includes(id))return null;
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
  almond:['아론의 싹 난 지팡이','소환 역량이 2 늘고, 영을 불러낼 때 영의 수명이 5초 늘어납니다.','민 17:8'],
  linen:['바울의 손수건','치명타를 가하면 생명 1을 회복합니다.','행 19:11–12'],
  lampOil:['슬기로운 처녀의 등기름','불씨와 섞인 기술 폭발의 반경이 20% 커집니다.','마 25:3–4'],
  ramHorn:['희년의 나팔','다음 파도가 시작될 때 두 기술의 재사용 시간이 1초 줄어듭니다.','레 25:9–10'],
  clay:['기드온의 빈 항아리','벽에 부딪힌 적에게 주는 충돌 피해가 두 배가 됩니다.','삿 7:16, 19'],
  staff:['목자의 막대기','생명이 절반 이하일 때 빛 조각을 더 멀리서 흡수합니다. 소환 역량이 1 늘어납니다.','시 23:4'],
  pearl:['값진 진주','보물 창고를 열 때 골드 20을 추가로 얻습니다.','마 13:45–46'],
  pitcher:['과부의 기름 그릇',`기름병 한 병의 생명 회복량이 ${pitcherBonus} 늘어납니다.`,'왕하 4:2–7'],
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
