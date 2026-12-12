// 각성: random grace cards that change how the four combat tools behave.
// Every effect starts where the tool itself lands (the struck foe, the
// swing's arc, the cast spot) and the elements leave marks that another tool
// can cash in, so a build reads as one chain of actions.
// Each tool (평타, 모아치기, 공격 고유기, 유틸기) holds up to two awakenings,
// each upgradeable to rank 3. Two on one tool fuse. Two awakenings of
// the same element resonate across tools.
export const augmentSlots={
  basic:{label:'평타',target:'basic'},
  charge:{label:'모아치기',target:'charge'},
  first:{label:'공격 고유기',target:'first'},
  second:{label:'유틸기',target:'second'}
};
export const elements={
  fire:{name:'불',color:'#ff9e60',icon:'fire',resonance:'불 공명 · 모든 화상 피해 +40%'},
  frost:{name:'서리',color:'#9fe6ff',icon:'frost',resonance:'서리 공명 · 냉각된 적이 받는 피해 +15%'},
  storm:{name:'번개',color:'#d9c2ff',icon:'lightning',resonance:'번개 공명 · 각성 번개가 한 명 더 튀고 피해 +20%'},
  light:{name:'빛',color:'#ffe08a',icon:'light',resonance:'빛 공명 · 두 고유기 피해 +12%'},
  spirit:{name:'영',color:'#a5f4c8',icon:'echo',resonance:'영 공명 · 메아리·영혼·표식 피해 +30%'},
  wind:{name:'바람',color:'#bdf5e6',icon:'dash',resonance:'바람 공명 · 이동 속도 +10% · 대시 충전 20% 빠르게'}
};
const aug=(id,slot,element,name,description,ranks)=>({id,slot,element,name,description,ranks:Object.freeze(ranks)});
// A calling-only awakening is offered (and works) only for that weapon.
const only=(weapon,entry)=>Object.freeze({...entry,weapon});
const forCalling=(actor,entry)=>!entry.weapon||!actor?.weapon||entry.weapon===actor.weapon;
export const callingOnlyLabel={scales:'마법사 전용',wand:'소환술사 전용'};
export const augments=Object.freeze([
  // 평타
  aug('ember-edge','basic','fire','불씨 타격','평타에 맞은 적이 3초 동안 불탑니다.',
    ['불타는 적이 쓰러지면 주변으로 불꽃이 터집니다.','화상 피해가 60% 늘어납니다.']),
  aug('frost-edge','basic','frost','서리 타격','평타에 맞은 적이 냉각되어 느려집니다.',
    ['냉각된 적을 평타로 치면 얼음 파편이 터집니다.','냉각이 길어지고 파편 피해가 50% 늘어납니다.']),
  aug('static-edge','basic','storm','정전 타격','평타에 맞은 적에게서 25% 확률로 번개가 옆의 적 둘에게 옮겨 갑니다.',
    ['확률이 40%가 되고 세 명에게 튕깁니다.','평타 세 번마다 반드시 번개를 튕깁니다.']),
  aug('dawn-edge','basic','light','새벽 타격','평타 세 번째 타격에 맞은 적의 몸에서 빛이 터져 그 둘레를 함께 칩니다.',
    ['빛이 터진 적은 3초 동안 공격 고유기 피해를 20% 더 받습니다.','빛 폭발의 범위가 넓어지고 피해가 60% 늘어납니다.']),
  aug('echo-edge','basic','spirit','메아리 타격','평타에 맞은 적에게 0.35초 뒤 메아리 타격이 한 번 더 울립니다.',
    ['메아리 피해가 45%에서 65%로 오릅니다.','메아리가 두 번 울립니다.']),
  aug('grace-edge','basic','light','은혜의 손','평타를 맞힐 때마다 마나를 더 회복하고, 여덟 번 맞힐 때마다 생명을 회복합니다.',
    ['회복하는 마나와 생명이 늘어납니다.','평타를 맞힐 때마다 공격 고유기 대기 시간이 0.25초 줄어듭니다.']),
  aug('gale-edge','basic','wind','질풍 타격','평타 공격 속도가 15% 빨라집니다.',
    ['공격 속도가 25% 빨라집니다.','공격 속도가 35% 빨라지고 평타가 적을 더 멀리 밀어냅니다.']),
  aug('spirit-edge','basic','spirit','영혼 모으기','평타를 맞힐 때마다 영혼을 하나 모읍니다(최대 5). 공격 고유기를 쓰면 모은 영혼 하나마다 그 고유기 피해가 8% 오릅니다.',
    ['영혼을 8개까지 모읍니다.','영혼을 쓸 때 하나마다 마나를 2 회복합니다.']),
  // 모아치기
  aug('blast-charge','charge','fire','작열 일격','2단계 이상 모아치기가 처음 맞힌 적의 자리에서 모은 열기가 터집니다.',
    ['폭발 자리에 3초 동안 불길이 남습니다.','폭발 범위와 피해가 크게 늘어납니다.']),
  aug('frost-charge','charge','frost','서리 모으기','무기에 서리를 모았다가, 모아치기가 발동할 때 몸 주위로 냉기가 퍼져 적을 냉각합니다.',
    ['서리 파동이 피해를 줍니다.','3단계 서리 파동은 적을 1초 동안 얼립니다.']),
  aug('thunder-charge','charge','storm','전류 축적','모으는 동안 무기에 전류가 쌓입니다. 2단계 이상 모아치기에 맞은 적에게서 전류가 옆의 적 하나에게 흘러갑니다.',
    ['전류가 두 명에게 흘러갑니다.','3단계 모아치기의 전류가 세 명에게 흐르고 맞은 적을 잠시 기절시킵니다.']),
  aug('meteor-charge','charge','fire','달군 무기','모으는 동안 무기가 달아오릅니다. 3단계 모아치기에 맞은 적이 4초 동안 깊게 그을려 크게 불탑니다.',
    ['그을린 적이 쓰러지면 불꽃이 터져 주변 적에게 옮겨붙습니다.','2단계 모아치기도 그을리고 그을림 피해가 50% 늘어납니다.']),
  aug('dash-charge','charge','wind','돌격 모아치기','모아치기가 발동할 때 바라보는 방향으로 짧게 돌진합니다. 돌진 중에는 피해를 받지 않습니다.',
    ['돌진 경로의 적에게 피해를 줍니다.','돌진 거리가 늘고 끝에서 충격파가 퍼집니다.']),
  aug('split-charge','charge','light','빛의 낙인','모아치기에 맞은 적에게 빛의 낙인이 6초 동안 새겨집니다. 낙인 찍힌 적을 공격 고유기로 맞히면 낙인이 터집니다.',
    ['낙인 폭발이 둘레의 적에게도 번집니다.','낙인 폭발 피해가 60% 늘고 마나를 4 회복합니다.']),
  aug('soul-charge','charge','spirit','영혼 수확','모아치기로 적을 쓰러뜨리면 그 영혼을 거두어 마나를 회복합니다.',
    ['모아치기를 맞힐 때마다 마나를 회복합니다.','거둔 영혼이 공격 고유기 대기 시간을 1초 줄입니다.']),
  aug('swift-charge','charge','storm','전류 집중','몸에 전류가 흘러 모으는 시간이 25% 짧아지고, 3단계 모아치기는 대시 한 칸을 채웁니다.',
    ['모으는 시간이 35% 짧아집니다.','모으는 시간이 45% 짧아지고 3단계를 놓는 순간 잠시 무적이 됩니다.']),
  // 공격 고유기
  aug('brand-art','first','fire','화염 낙인','공격 고유기에 맞은 적이 4초 동안 불탑니다.',
    ['불타는 적이 쓰러지면 주변 적에게 불이 옮겨붙습니다.','화상 피해가 60% 늘어납니다.']),
  aug('frost-art','first','frost','혹한','공격 고유기가 적을 냉각하고, 이미 냉각된 적에게는 얼음 파쇄를 일으킵니다.',
    ['얼음 파쇄가 주변으로 퍼집니다.','얼음 파쇄에 맞은 적이 1초 동안 기절합니다.']),
  aug('storm-art','first','storm','뇌전','공격 고유기에 맞은 적에게서 주변 적 둘에게 번개가 튑니다.',
    ['번개가 세 명에게 튑니다.','번개에 맞은 적은 2초 동안 번개 피해를 25% 더 받습니다.']),
  aug('echo-art','first','spirit','메아리 시전','공격 고유기를 쓰고 0.8초 뒤 시전한 자리에서 메아리 폭발이 일어납니다.',
    ['메아리 피해가 40% 늘어납니다.','메아리가 한 번 더 울립니다.']),
  aug('chain-art','first','wind','연쇄 시전','공격 고유기로 적을 쓰러뜨리면 재사용 대기 시간이 40% 줄어듭니다.',
    ['대기 시간이 60% 줄어듭니다.','적을 쓰러뜨릴 때 마나도 8 회복합니다.']),
  aug('siphon-art','first','light','은혜 흡수','공격 고유기를 맞힐 때마다 마나를 회복합니다.',
    ['회복하는 마나가 늘어납니다.','공격 고유기의 마나 소모가 30% 줄어듭니다.']),
  aug('ward-art','first','frost','서리 갑옷','공격 고유기를 쓰면 2초 동안 서리 갑옷을 둘러 받는 피해가 40% 줄어듭니다.',
    ['갑옷이 3초 동안 이어집니다.','쓰는 순간 냉기 파동이 주변 적을 밀어내고 냉각합니다.']),
  aug('mark-art','first','spirit','표적 각인','공격 고유기에 맞은 적에게 표식이 새겨집니다. 표식된 적을 평타로 치면 표식이 터집니다.',
    ['표식이 터질 때 주변 적에게도 피해가 번집니다.','표식 폭발 피해가 60% 늘어납니다.']),
  // 유틸기
  aug('flare-step','second','fire','화염 발자국','유틸기를 쓴 자리에서 화염 폭발이 일어납니다.',
    ['폭발 자리에 3초 동안 불길이 남습니다.','이동한 유틸기는 도착한 자리에서도 폭발합니다.']),
  aug('frost-step','second','frost','서리 걸음','유틸기를 쓰면 주변 적이 냉각됩니다.',
    ['2초 동안 서리 고리가 따라다니며 닿는 적을 냉각합니다.','냉각된 적이 1초 동안 얼어붙습니다.']),
  aug('thunder-step','second','storm','대전','유틸기를 쓰면 몸에 전기가 차, 다음 평타 세 번이 맞힌 적에게서 옆의 적 둘에게 번개를 옮깁니다.',
    ['평타 다섯 번까지 이어집니다.','옮겨 간 번개에 맞은 적이 잠시 기절합니다.']),
  aug('mirror-step','second','spirit','영혼 방패','유틸기를 쓰면 4초 동안 영혼이 몸을 감싸 다음 공격 한 번을 막고, 막는 순간 둘레로 터집니다.',
    ['영혼 폭발에 맞은 적이 잠시 기절합니다.','영혼이 두 번까지 막고 폭발 피해가 50% 늘어납니다.']),
  aug('arrival-shock','second','wind','도착 충격','유틸기를 쓴 뒤(이동하면 도착하는 순간) 충격파가 주변 적을 밀어냅니다.',
    ['충격파가 적을 잠시 기절시킵니다.','충격파 범위가 1m 넓어집니다.']),
  aug('haste-step','second','wind','바람 가호','유틸기를 쓰면 3초 동안 이동 속도와 공격 속도가 빨라집니다.',
    ['효과가 4초 동안 이어집니다.','그동안 처음 맞히는 평타가 치명타가 됩니다.']),
  aug('refresh-step','second','wind','재정비','유틸기를 쓰면 대시 한 칸이 차고 공격 고유기 대기 시간이 1.5초 줄어듭니다.',
    ['공격 고유기 대기 시간이 2.5초 줄어듭니다.','마나도 10 회복합니다.']),
  aug('sanctuary-step','second','light','성소의 빛','유틸기를 쓰면 잠시 무적이 되고 생명을 3% 회복합니다.',
    ['생명을 5% 회복합니다.','3초 동안 발밑에 성소가 열려 받는 피해가 30% 줄어듭니다.']),
  // 직업 전용 · 마법사(저울): the pilgrim's own spells grow.
  only('scales',aug('arcane-edge','basic','storm','마력 각인','평타 탄환에 맞은 적에게 각인이 쌓이고, 세 번째 각인에서 마력이 폭발합니다(120%).',
    ['폭발이 둘레 1.6m의 적에게도 번집니다.','각인 두 개만으로 터집니다.'])),
  only('scales',aug('overload-charge','charge','storm','과부하','2단계 이상 모아치기에 맞은 적 위로 0.4초 간격으로 낙뢰가 두 번 더 떨어집니다(각 50%).',
    ['낙뢰가 세 번 떨어집니다.','낙뢰 하나하나가 80%로 강해집니다.'])),
  only('scales',aug('surge-art','first','light','마력 증폭','공격 고유기를 쓰면 4초 동안 평타가 탄환을 두 발 더 쏩니다(60%).',
    ['증폭이 6초 동안 이어집니다.','더 쏘는 탄환이 적을 꿰뚫습니다.'])),
  only('scales',aug('mana-step','second','wind','마력 도약','유틸기를 쓰면 마나를 15 회복하고, 2초 동안 받는 피해가 25% 줄어듭니다.',
    ['마나를 25 회복합니다.','쓴 자리 둘레의 적이 감전되며 밀려납니다(60%).'])),
  // 직업 전용 · 소환술사(완드): the host obeys better.
  only('wand',aug('shepherd-edge','basic','spirit','목자의 지휘','지휘받은 적에게 소환수가 주는 피해가 20% 더 늘고, 지휘가 2초 더 이어집니다.',
    ['더 주는 피해가 35%가 됩니다.','지휘받은 적이 쓰러지면 마나를 6 회복합니다.'])),
  only('wand',aug('trumpet-charge','charge','light','나팔 신호','총공격 뒤 4초 동안 소환수가 받는 피해가 50% 줄어듭니다.',
    ['총공격 때 소환수의 생명을 25% 회복합니다.','총공격이 0.5초 뒤 한 번 더 몰아칩니다.'])),
  only('wand',aug('swarm-art','first','wind','떼 부름','소환할 때 역량이 남으면 25% 확률로 같은 소환수가 하나 더 옵니다.',
    ['확률이 40%가 됩니다.','확률이 60%가 됩니다.'])),
  only('wand',aug('veil-step','second','frost','보호의 장막','유틸기를 쓰면 모든 소환수의 생명을 30% 회복합니다.',
    ['50%를 회복합니다.','5초 동안 소환수가 받는 피해가 40% 줄어듭니다.']))
].map(entry=>Object.freeze(entry)));
const byId=new Map(augments.map(entry=>[entry.id,entry]));
export const augmentPath=id=>'aug:'+id;
export const isAugmentPath=path=>typeof path==='string'&&path.startsWith('aug:')&&byId.has(path.slice(4));
export const findAugment=id=>byId.get(id)||null;

export function augmentRank(actor,id){
  const value=actor?.artTraining?.[augmentPath(id)];
  return Number.isSafeInteger(value)?Math.max(0,Math.min(3,value)):0;
}
export function heldAugments(actor){
  return augments.filter(entry=>forCalling(actor,entry)&&augmentRank(actor,entry.id)>0).map(entry=>({...entry,rank:augmentRank(actor,entry.id)}));
}
// Each tool carries up to two awakenings; two together fuse into a new form.
export const slotCapacity=2;
export function heldInSlot(actor,slot){
  return heldAugments(actor).filter(entry=>entry.slot===slot);
}
export function heldAugment(actor,slot){
  return heldInSlot(actor,slot)[0]||null;
}

const fusion=(a,b,name,effect)=>[[a,b].sort().join('+'),Object.freeze({key:[a,b].sort().join('+'),elements:[a,b],name,effect})];
export const fusions=new Map([
  fusion('fire','frost','증기 폭발','뜨거운 증기가 터져 주변 적에게 피해를 주고 2초 동안 크게 느리게 합니다.'),
  fusion('fire','storm','플라즈마','불붙은 번개가 적 넷을 차례로 잇고 모두 불태웁니다.'),
  fusion('fire','light','태양 불꽃','작은 태양이 터지며 넓게 불사릅니다.'),
  fusion('fire','spirit','도깨비불','불붙은 영혼 셋이 날아가 적을 쫓습니다.'),
  fusion('fire','wind','화염 회오리','불의 회오리가 생겨 적을 빨아들이며 태웁니다.'),
  fusion('frost','storm','빙뢰','얼어 있는 적에게 번개가 꽂혀 산산조각 내고 기절시킵니다. 얼지 않은 적은 얼립니다.'),
  fusion('frost','light','수정 꽃','그 자리에 수정 꽃이 피어나 둘레의 적을 꿰뚫고 냉각하며, 빛을 반사해 0.5초 뒤 한 번 더 터집니다.'),
  fusion('frost','spirit','서리 망령','서리 망령 둘이 적을 쫓고, 주변을 얼어붙게 합니다.'),
  fusion('frost','wind','눈보라','그 자리에 눈보라가 몰아쳐 안의 적을 계속 얼리고 깎아 냅니다.'),
  fusion('light','storm','심판의 빛','잠시 뒤 하늘에서 빛의 벼락이 내리꽂힙니다.'),
  fusion('spirit','storm','번개 메아리','번개가 적 셋을 잇고, 0.5초 뒤 같은 길을 메아리가 한 번 더 내달립니다.'),
  fusion('storm','wind','뇌풍','번개 바람이 적 여섯을 휩쓸며 밀어냅니다.'),
  fusion('light','spirit','성령의 숨','빛의 숨결이 퍼져 둘레의 적을 태우고 생명을 조금 회복합니다.'),
  fusion('light','wind','빛 돌풍','눈부신 돌풍이 터져 둘레의 적을 날려 보내고 잠시 눈멀게(느리게) 합니다.'),
  fusion('spirit','wind','영혼 회오리','영혼 넷이 회오리치듯 흩어져 적을 쫓습니다.'),
  fusion('fire','fire','업화','땅에서 거대한 불길이 치솟고 적을 오래 태웁니다.'),
  fusion('frost','frost','절대영도','주변 적을 통째로 얼려 기절시킵니다.'),
  fusion('storm','storm','뇌우','가까운 적 셋에게 낙뢰가 연달아 떨어집니다.'),
  fusion('light','light','성광','눈부신 빛이 퍼지며 적을 태우고 생명을 회복합니다.'),
  fusion('spirit','spirit','망령 군단','영혼 다섯이 쏟아져 나와 적을 쫓습니다.'),
  fusion('wind','wind','질풍노도','돌풍이 주변 적을 날려 버리고 잠시 몸이 빨라집니다.')
]);
export const fusionTriggers={
  basic:'평타 세 번 맞힐 때마다',charge:'모아치기 발동 시',
  first:'공격 고유기를 쓸 때마다 처음 맞힌 적에게서',second:'유틸기를 쓸 때마다 내 자리에서'
};
const fusionKey=(a,b)=>[a,b].sort().join('+');
export function fusionFor(actor,slot){
  const [a,b]=heldInSlot(actor,slot);
  return a&&b?fusions.get(fusionKey(a.element,b.element))||null:null;
}
// Both awakenings and the ordinary fusion keep working after completion.
export const fusionBonuses=Object.freeze({
  basic:{name:'쌍섬',effect:'맞힌 적을 두 번 더 벱니다. 쓰러진 적 대신 가까운 적을 추적합니다.'},
  charge:{name:'진동파',effect:'넓은 충격파가 한 번 더 퍼져 일반 적을 1초 동안 기절시킵니다.'},
  first:{name:'빛의 기둥',effect:'처음 맞힌 자리에 0.45초 뒤 빛의 기둥이 떨어져 범위 피해를 주고 마나 8을 회복합니다.'},
  second:{name:'수호의 날개',effect:'대시 1회를 회복하고 4초 동안 다음 피해를 한 번 막습니다.'}
});
export function fusionBonusFor(actor,slot){
  const [a,b]=heldInSlot(actor,slot);
  return a?.rank===3&&b?.rank===3?fusionBonuses[slot]:null;
}
// Resonance needs the same element on two different tools.
export function resonances(actor){
  const slots={};
  for(const entry of heldAugments(actor))(slots[entry.element]??=new Set()).add(entry.slot);
  return Object.keys(slots).filter(id=>slots[id].size>=2);
}
const slotReady=(run,slot)=>slot==='basic'||slot==='charge'||
  (run.artUnlocks==null||run.artUnlocks[slot]===true);

// Text for the next rank a card would grant.
export function augmentCard(run,entry){
  const prior=augmentRank(run,entry.id),rank=prior+1;
  const partner=!prior?heldInSlot(run,entry.slot).find(other=>other.id!==entry.id):null;
  const fused=partner?fusions.get(fusionKey(partner.element,entry.element)):null;
  const element=elements[entry.element];
  const signature={fire:'맞은 자리에 불길이 남습니다',frost:'둘레가 얼어붙어 느려집니다',storm:'번개가 두 번 더 튑니다',
    light:'잠시 뒤 빛이 한 번 더 터집니다',spirit:'영혼 둘이 날아가 적을 찾습니다',wind:'작은 회오리가 적을 끌어당깁니다'}[entry.element];
  const flourish=rank===2?' · 숙련 2단계: '+element.name+' 속성 효과가 더 화려해집니다.'
    :rank===3?' · 숙련 3단계: '+element.name+' 고유 동작 — '+signature+'.':'';
  const description=(prior?entry.ranks[prior-1]:entry.description)+flourish;
  const slot=augmentSlots[entry.slot];
  const pairs=heldAugments(run).filter(other=>other.slot!==entry.slot&&other.element===entry.element);
  const resonance=!prior&&!resonances(run).includes(entry.element)&&pairs.length>=1?element.resonance:null;
  return {path:augmentPath(entry.id),augment:true,augmentId:entry.id,augmentSlot:entry.slot,element:entry.element,
    name:entry.name,rank,maxRank:3,description,target:slot.target,targetLabel:slot.label+' · '+element.name+(entry.weapon?' · '+callingOnlyLabel[entry.weapon]:''),
    tone:entry.element,behaviorIcon:element.icon,behavior:element.name+' 각성',
    before:prior?prior+'단계':'미각성',after:rank+'단계',replaces:null,resonance,firstLine:entry.description,
    fusion:fused?{name:fused.name,effect:fused.effect,partner:partner.name}:null};
}

// Weighted pick of awakening cards for a draft. Upgrades are favoured, a
// second awakening that would fuse comes often, and full tools only upgrade.
export function augmentOffers(run,random,count,exclude=new Set(),preferred=[]){
  const pool=[];
  for(const entry of augments){
    if(!slotReady(run,entry.slot)||exclude.has(entry.id)||!forCalling(run,entry))continue;
    const rank=augmentRank(run,entry.id);
    if(rank>=3)continue;
    const held=heldInSlot(run,entry.slot).length;
    if(!rank&&held>=slotCapacity)continue;
    const weight=rank?2:held===1?1.5:1.3;
    pool.push({entry,weight});
  }
  const picks=[],usedSlots=new Set();
  for(let n=0;n<count&&pool.length;n++){
    const fresh=pool.filter(item=>!usedSlots.has(item.entry.slot));
    // Reserve one eligible pick for a branch the player is building toward.
    // Never skip a locked slot or replace a filled slot to make a match.
    const match=n===0&&preferred.length?fresh.filter(item=>preferred.includes(item.entry.element)):[];
    const deck=match.length?match:fresh.length?fresh:pool;
    let roll=random()*deck.reduce((total,item)=>total+item.weight,0),chosen=deck[deck.length-1];
    for(const item of deck){roll-=item.weight;if(roll<=0){chosen=item;break}}
    pool.splice(pool.indexOf(chosen),1);
    usedSlots.add(chosen.entry.slot);
    picks.push(augmentCard(run,chosen.entry));
  }
  return picks;
}

// A full slot can be deepened, never silently overwritten.
export function learnAugment(run,id){
  const entry=byId.get(id);
  if(!entry||!forCalling(run,entry))return false;
  const rank=augmentRank(run,id);
  if(rank>=3||(!rank&&heldInSlot(run,entry.slot).length>=slotCapacity))return false;
  run.artTraining={...run.artTraining,[augmentPath(id)]:rank+1};
  return true;
}
