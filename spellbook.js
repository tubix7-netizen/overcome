// Only the element/role pairs and the current offers go in a save. Every other
// property is derived here so the cards, lab, codex and actual casts agree.
export const spellKeys=['U','L','O'];
export const spellRoles=['공격','방어','제어'];
export const elements={
  fire:['불','#ff9154','M12 2C14 9 4 8 4 15a8 8 0 0 0 16 0c0-4-2-6-3-7 0 3-2 4-3 4 2-4 0-8-2-10ZM9 20q-2-3 3-7 5 4 3 7',
    '유황비','표적에 불덩이 셋을 연달아 떨어뜨립니다.','화상','적을 3초 동안 태웁니다.'],
  water:['물','#56c6ff','M12 2Q4 12 4 15a8 8 0 0 0 16 0Q20 12 12 2ZM7 15q4-3 10 0',
    '갈라진 바다','앞으로 거센 물결을 두 번 보냅니다.','샘물','적을 밀어내고 명중 시 마나를 1 회복합니다.'],
  storm:['번개','#ceadff','M14 2 4 14h7l-2 8 11-13h-8Z',
    '하늘의 사슬','낙뢰가 떨어지고 번개가 최대 네 번 건너뜁니다.','감전','번개 피해를 2초간 20% 더 받게 합니다.'],
  wind:['바람','#70efcc','M2 9h12a3 3 0 1 0-3-3M2 13h16a3 3 0 1 1-3 3M3 17h5a2 2 0 1 1-2 2',
    '네 바람','표적을 향해 네 줄기 바람의 칼날을 교차시킵니다.','흡인','주변 적을 중심으로 끌어당깁니다.'],
  earth:['흙','#e7af7e','M1 18 8 6l4 6 3-8 8 14ZM6 21h12M9 18l3-6',
    '반석의 길','일직선으로 바위 기둥을 다섯 번 솟구치게 합니다.','진동','경직을 쌓고 일반 적을 잠시 기절시킵니다.'],
  poison:['독','#b4ee66','M8 3h8m-6 0v6L4 18q-2 3 2 3h12q4 0 2-3l-6-9V3M7 14h10M10 17h1',
    '쑥의 안개','적의 발밑에 맹독을 다섯 차례 퍼뜨립니다.','부식','적이 2초간 피해를 25% 더 받습니다.'],
  light:['빛','#ffe691','M12 1v6m0 10v6M1 12h6m10 0h6M4 4l4 4m8 8 4 4M4 20l4-4m8-8 4-4M12 8l3 4-3 4-3-4Z',
    '여명의 광선','전방 16m를 꿰뚫는 빛을 두 번 쏩니다.','섬광','적을 1.5초간 45% 느리게 합니다.'],
  frost:['얼음','#a4edff','M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3M3 11l4-2-1-4M21 13l-4 2 1 4',
    '유리 바다','표적 아래 얼음을 펼쳤다가 산산이 깨뜨립니다.','냉각','적을 냉각시켜 빙결을 유도합니다.'],
  moon:['달빛','#a3b8ff','M19 16A9 9 0 0 1 8 4a9 9 0 1 0 11 12Zm-3-14 1 4 4 1-4 1-1 4-1-4-4-1 4-1z',
    '기우는 달','달빛으로 벤 뒤 0.8초 후 그 자리와 내 새 위치 사이를 가릅니다.','달그림자','일반 적의 발을 0.65초 동안 묶습니다.'],
  spirit:['영혼','#f3abd7','M12 2Q2 8 6 17l-2 4 6-2 2 3 3-3 5 2-2-5Q21 8 12 2ZM10 11v2m4-2v2',
    '메아리의 장막','네 차례 가장 가까운 적에게 혼령이 달려듭니다.','생기','명중하면 생명을 1 회복합니다.']
};
export const elementIds=Object.keys(elements);
const ranks=[
  ['첫 일격 직후 별빛 파편이 표적을 추격합니다.','한 박자 뒤 파편이 한 발 더 따라갑니다.','세 번째 파편이 폭발해 주변 적에게도 피해를 줍니다.','시전한 방향에 관통 광선으로 마무리합니다.'],
  ['방벽이 열릴 때 적을 밀어냅니다.','방벽이 닫히면서 주변 적을 다시 공격합니다.','두 번째 파동이 적을 2초 동안 묶습니다.','방벽이 닫힐 때 가장 가까운 적에게 반격의 별을 떨어뜨립니다.'],
  ['결계가 열리는 순간 적을 중심으로 끌어당깁니다.','마지막 파동이 적을 2초 동안 묶습니다.','결계가 닫히며 속성 폭발을 일으킵니다.','결계가 사라지면 다른 적을 추적하는 두 번째 결계가 열립니다.']
];
export function makeSpell(element,role){
  const [label,color,icon,attack,action,trait,effect]=elements[element];
  return {id:'spell-'+element+'-'+role,element,role,label,color,icon,effect,style:spellRoles[role],
    name:[attack,label+'의 방벽',label+'의 결계'][role],
    description:[action,'0.9초 동안 피해를 막고 주변에 속성 파동을 일으킵니다.','표적에 3초간 속성 결계를 펼쳐 적을 늦추며 여섯 번 공격합니다.'][role]+' '+effect,
    cost:[18,14,20][role],cooldown:[4.5,8,6.5][role],instant:role===1,ranks:ranks[role],trait};
}
export const spellAt=(actor,slot)=>{
  const pick=actor.weapon==='scales'&&actor.spells?.[slot];
  return pick&&elementIds.includes(pick.element)&&Number.isInteger(pick.role)&&spellRoles[pick.role]?makeSpell(pick.element,pick.role):null;
};
export const hasSpells=actor=>actor.weapon==='scales'&&Array.isArray(actor.spells)&&actor.spells.length===3&&
  spellKeys.every((_,slot)=>{
    const pick=actor.spells[slot];
    return pick&&Object.hasOwn(elements,pick.element)&&Number.isInteger(pick.role)&&!!spellRoles[pick.role];
  });
export function draftElements(run,random=Math.random){
  if(run.weapon!=='scales')return [];
  const pool=elementIds.slice(),spells=[];
  for(let i=0;i<3;i++){
    const spell=spellAt(run,i);
    if(!spell||!pool.includes(spell.element))break;
    spells.push({element:spell.element,role:spell.role});
    pool.splice(pool.indexOf(spell.element),1);
  }
  if(spells.length===3)return [];
  run.spells=spells;
  const saved=run.spellOffers;
  if(!Array.isArray(saved)||saved.length!==3||new Set(saved).size!==3||!saved.every(id=>pool.includes(id))){
    run.spellOffers=spellKeys.map(()=>pool.splice(Math.floor(random()*pool.length),1)[0]);
  }
  return run.spellOffers;
}
// Each offered word comes with its role already written; the three never share one.
const turns=[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]];
export function draftSpells(run,random){
  const offers=draftElements(run,random),key=offers.join('/')+run.spells?.length;
  let sum=0;for(let i=0;i<key.length;i++)sum=(sum*31+key.charCodeAt(i))>>>0;
  return offers.map((element,i)=>makeSpell(element,turns[sum%6][i]));
}
export function chooseSpell(run,element,role){
  if(!Number.isInteger(role)||!spellRoles[role]||!draftElements(run).includes(element))return false;
  run.spells.push({element,role});
  delete run.spellOffers;
  return true;
}
export const spellGuide='서로 다른 세 주문을 5초 안에 이으면 마지막 속성으로 삼중주가 폭발합니다. 순서에 따라 앞선 두 속성의 효과도 이어집니다.';
export const spellEvolutionCooldown=8;
export const spellEvolution=`세 별의 합일 · 주문 세 칸을 모두 쓰면 새벽별 셋이 떨어지고 마나가 30 회복되며 모든 주문이 다시 준비됩니다. ${spellEvolutionCooldown}초 뒤부터 새로 쓴 주문을 셉니다.`;
export function spellLabel(text){
  return text.replaceAll('공격 고유기','첫째 주문(U)').replaceAll('유틸기','둘째 주문(L)').replaceAll('두 고유기','세 주문')
    .replaceAll('고유기','주문').replace(/(주문(?:\([UL]\))?)를/g,'$1을').replace(/(주문(?:\([UL]\))?)가/g,'$1이')
    .replace(/(주문(?:\([UL]\))?)로/g,'$1으로');
}
