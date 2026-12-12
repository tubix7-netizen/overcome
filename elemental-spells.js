import {augments,augmentPath} from './augments.js';

// Three different elements per run, in the order drafted. Their forms are
// independent: the player can take three damage spells, three wards, etc.
export const spellKeys=['U','L','O'];
export const spellForms={
  attack:{name:'공격',cost:17,cooldown:4.6},
  ward:{name:'방어',cost:15,cooldown:9},
  field:{name:'제어',cost:13,cooldown:6.8}
};
const school=(label,color,glyph,attack,ward,field)=>({label,color,glyph,attack,ward,field});
export const schools={
  fire:school('불','#ff9e60','M13 2C14 8 20 9 20 15a8 8 0 1 1-16 0c0-3 2-6 4-8l1 5C12 9 13 6 13 2ZM12 14q-6 6 0 8 6-2 0-8Z',
    ['홍련 낙하','유성이 떨어져 터지고 적을 태웁니다.','착탄 지점에 불길이 남습니다.','작은 유성 두 개가 잇따라 떨어집니다.'],
    ['불수레','주변에 화염 고리를 터뜨립니다.','발밑에 3초 동안 불길이 남습니다.'],
    ['타는 덤불','표적 자리에 4초 동안 불길을 피우고 적을 붙잡습니다.','불길 위로 작은 유성이 떨어집니다.']),
  water:school('물','#9ce8e5','M12 2C9 7 4 11 4 15a8 8 0 0 0 16 0c0-4-5-8-8-13ZM7 15q4-4 10 0M8 18q3-3 7 0',
    ['갈라진 바다','직선의 적을 파도로 밀친 뒤 물결이 되돌아옵니다.','되돌아오는 파도가 적을 끌어옵니다.','양옆으로 물결 두 줄이 더 뻗습니다.'],
    ['샘물의 품','생명 5%를 회복하고 냉각을 풉니다.','두 번째 물결이 생명 4%를 더 회복합니다.'],
    ['물이 솟는 반석','물기둥이 적을 밀쳐내고 마나 9를 돌려줍니다.','두 번째 물기둥이 솟고 대시를 1회 채웁니다.']),
  storm:school('번개','#d9c2ff','M14 2 4 14h7l-1 8 10-13h-7l1-7ZM3 7l3-3M18 20l3-3',
    ['우레 사슬','번개가 가까운 적을 최대 다섯 번 건너뜁니다.','첫 적에게 낙뢰가 떨어집니다.','마지막 적에게서 사슬이 되돌아옵니다.'],
    ['뇌전의 방패','가장 가까운 적을 번개로 기절시킵니다.','주변 적 둘에게 낙뢰가 더 떨어집니다.'],
    ['섬광 도약','이동 방향으로 순간이동하며 경로를 감전시킵니다.','출발점과 도착점 사이를 번개가 다시 가릅니다.']),
  wind:school('바람','#bdf5e6','M2 8h11a3 3 0 1 0-3-3M3 12h15a3 3 0 1 0-3-3M4 16h8a3 3 0 1 1-3 3',
    ['바람의 낫','교차하는 세 줄기의 칼바람이 적을 꿰뚫습니다.','칼바람이 적을 중심으로 끌어모읍니다.','회오리가 맺혀 세 번 더 벱니다.'],
    ['날개 그늘','공기를 밀어내 적을 떼어 내고 대시를 채웁니다.','3초 동안 이동 속도가 40% 오릅니다.'],
    ['회오리 문','소용돌이가 적을 한곳으로 모읍니다.','소용돌이가 닫힐 때 적을 기절시킵니다.']),
  earth:school('흙','#ffcf8a','m2 18 8-14 5 8 2-3 5 9H2Zm3 3h14M7 11l3 2 3-3M13 16l2-4',
    ['갈라지는 반석','앞으로 바위 기둥 네 개가 솟아 적을 띄웁니다.','첫 기둥과 마지막 기둥에서 여진이 일어납니다.','표적을 중심으로 거대한 바위가 한 번 더 솟습니다.'],
    ['반석 성루','보호막이 2초간 지속되고 가까운 적을 기절시킵니다.','지진이 일어나 주변 적의 경직을 크게 쌓습니다.'],
    ['진흙 늪','진흙이 표적 주변의 적을 4초 동안 늦춥니다.','늪이 굳을 때 적을 기절시킵니다.']),
  poison:school('독','#9fe07a','M5 19C-1 8 10 6 21 3 21 13 14 24 5 19ZM3 22 16 9M8 17v-6m3 3h5',
    ['쑥의 장막','표적 위치에 독안개가 피어 다섯 번 타격합니다.','중독된 적을 느리게 만듭니다.','독안개가 걷힐 때 폭발합니다.'],
    ['가시옷','발밑에 독안개를 남깁니다.','주변 적이 3초간 받는 피해가 25% 늘어납니다.'],
    ['고욤의 가시','가시가 적을 붙잡고 4초간 받는 피해를 25% 늘립니다.','가시 아래 독안개가 생깁니다.']),
  light:school('빛','#ffe08a','m12 2 2 7 8 3-8 2-2 8-2-8-8-2 8-3 2-7ZM5 5l1 1m12 0 1-1M5 19l1-1m12 0 1 1',
    ['새벽 광선','눈부신 광선으로 일직선의 모든 적을 꿰뚫습니다.','표적에서 직각으로 빛이 갈라집니다.','광선의 궤적을 따라 두 번째 섬광이 터집니다.'],
    ['빛의 갑옷','주위에 섬광을 터뜨려 적의 행동을 멈춥니다.','가장 가까운 적을 향해 광선을 쏩니다.'],
    ['길 비추는 등불','빛으로 표적을 드러내 5초간 받는 피해를 25% 늘립니다.','표식 주변에서 두 번째 광선이 터집니다.']),
  ice:school('얼음','#9fe6ff','M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3M4 10l4-1-1-4m10 14-1-4 4-1M4 14l4 1-1 4M17 5l-1 4 4 1',
    ['우박의 면류관','얼음 파편이 표적을 얼린 뒤 산산이 부서집니다.','깨진 파편이 사방으로 날아갑니다.','파편이 터진 자리에 두 번째 우박이 떨어집니다.'],
    ['수정 장벽','얼음 고리로 근처 적을 얼립니다.','장벽이 깨질 때 얼음 파편이 사방으로 날아갑니다.'],
    ['서리 고개','얼음 지대를 만들어 적을 두 번 냉각합니다.','마지막 냉각이 적을 얼려 멈춥니다.'])
};
export const isMage=actor=>actor?.weapon==='scales'&&Array.isArray(actor.spells);
export const castingMage=actor=>isMage(actor)&&!actor.mounted;
export const spellChainText='5초 안에 서로 다른 세 주문을 쓰면 마나 12를 돌려받고 표적에 세 빛이 터집니다.';
export const spellEvolution='세 주문을 5초 안에 이으면 새벽 별이 첫 주문을 마나 없이 한 번 더 펼칩니다.';
export const resonancePairs=[
  ['water','storm','뇌우','표적에 번개가 떨어져 주변을 기절시킵니다.'],
  ['fire','wind','불바람','회오리 불길이 3초 동안 남습니다.'],
  ['ice','earth','빙하','얼음이 깨지며 보스 경직을 크게 쌓습니다.'],
  ['light','poison','정화','빛이 퍼지며 생명을 4% 회복합니다.']
];
export const spellPair=(a,b)=>a!==b&&resonancePairs.find(([x,y])=>(a===x&&b===y)||(a===y&&b===x));
export function spellInfo({element,form,rank=1}){
  const school=schools[element],role=spellForms[form];
  const [name,base,second,third]=school[form];
  const changes=[(form==='ward'?'보호막 1.2초. ':'')+base,second,third||'이어서 '+school.attack[0]+' 주문을 70% 위력으로 펼칩니다.'];
  if(element==='earth'&&form==='ward')changes[0]=base;
  return {name,element,form,rank,changes,...school,role:role.name,cost:role.cost,cooldown:role.cooldown,
    description:changes.slice(0,rank).join(' ')};
}
export function normalizeSpells(run){
  if(run.weapon!=='scales'){delete run.spells;return}
  delete run.firstRoomGracePending;
  if(!Array.isArray(run.spells)){
    // Retire only the two old active slots. A paid card from either slot
    // returns once; common training and basic/charge awakenings survive.
    const obsolete=new Set(['mastery:scales:0','mastery:scales:1',
      ...augments.filter(a=>a.slot==='first'||a.slot==='second').map(a=>augmentPath(a.id))]);
    const cards=Array.isArray(run.graces)?run.graces:[];
    run.graces=cards.filter(id=>typeof id!=='string'||(!/^technique-[01]-/.test(id)&&!(id.startsWith('art-')&&obsolete.has(id.slice(4)))));
    const returned=cards.length-run.graces.length;
    if(returned){
      run.gracePending=(Number(run.gracePending)||0)+returned;
      run.trainingRefundPending=(Number(run.trainingRefundPending)||0)+returned;
    }
    run.artTraining={...run.artTraining};
    for(const key of obsolete)delete run.artTraining[key];
    delete run.techniques;delete run.learnedTechniques;
  }
  const clean=[];
  for(const spell of Array.isArray(run.spells)?run.spells:[]){
    if(typeof spell?.element!=='string'||typeof spell?.form!=='string'||
      !Object.hasOwn(schools,spell.element)||!Object.hasOwn(spellForms,spell.form)||clean.some(s=>s.element===spell.element))continue;
    clean.push({element:spell.element,form:spell.form,rank:[2,3].includes(spell.rank)?spell.rank:1});
    if(clean.length===3)break;
  }
  run.spells=clean;
  // Never strand an old save without a draft. Preserve boss cards for the
  // first normal hand after the three slots have been filled.
  const owed=Math.max(0,3-clean.length-(Number(run.trainingRefundPending)||0));
  if(owed){
    run.gracePending=(Number(run.gracePending)||0)+owed;
    run.trainingRefundPending=(Number(run.trainingRefundPending)||0)+owed;
  }
  run.graceSeed??=Math.random().toString(36).slice(2);
}
function spellCard(spell,slot,pick=false){
  const info=spellInfo(spell),school=schools[spell.element],rank=spell.rank;
  const path='spell-'+slot+'-'+spell.element+'-'+rank;
  return {id:path,art:{path,target:'shared',targetLabel:spellKeys[slot]+' · '+(pick?'속성 선택':info.label+' / '+info.role),
    spell,slot,pick,rank,name:pick?info.label:info.name,description:pick?Object.keys(spellForms).map(f=>school[f][0]).join(' · '):info.changes[rank-1],
    before:pick?undefined:(rank-1)+'단계',after:rank+'단계'}};
}
export function spellDraft(run,random){
  const slot=run.spells.length;
  if(slot<3){
    const pool=Object.keys(schools).filter(element=>!run.spells.some(s=>s.element===element));
    return Array.from({length:3},()=>spellCard({element:pool.splice(Math.floor(random()*pool.length),1)[0],form:'attack',rank:1},slot,true));
  }
  const upgrades=run.spells.flatMap((spell,i)=>spell.rank<3?[spellCard({...spell,rank:spell.rank+1},i)]:[]);
  return upgrades.length?[upgrades[Math.floor(random()*upgrades.length)]]:[];
}
