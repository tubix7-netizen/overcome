const origin=Object.freeze({id:'origin',manaDelta:0,cooldownScale:1});
const technique=(id,name,description,icon,manaDelta,cooldownScale)=>
  Object.freeze({id,name,description,icon,manaDelta,cooldownScale});
const choices=(...alternatives)=>Object.freeze([origin,...alternatives]);
const catalogue={
  sword:{
    first:choices(
      technique('crosscut','교차 참격','가까운 적을 향해 서로 엇갈리는 부채꼴 참격을 두 번 날립니다.',
        'M3 5c6 1 12 6 17 14M21 5C15 6 9 11 4 19m0-9 4-1m8 6 4-1',-2,.94)),
    second:choices(
      technique('pilgrim-guard','순례자의 방패','잠시 공격을 막고 몸에 남은 냉각을 해제합니다.',
        'M12 2 4 6v6c0 4 3 8 8 10 5-2 8-6 8-10V6zM8 12l3 3 5-6',-2,.90))
  },
  greatsword:{
    first:choices(
      technique('bell-breaker','파쇄 강타','정면의 좁은 범위를 크게 내리칩니다. 보스의 경직을 빠르게 쌓습니다.',
        'M12 3v10m-4-5 4 5 4-5M5 21l2-5 3 2 2-3 2 3 3-2 2 5',1,1.10),
      technique('wheel-cleave','회전 가르기','큰 칼을 돌려 가까운 적을 모두 베고 바깥으로 밀어냅니다.',
        'M20 8a8 8 0 1 0 0 8m-4-8h4V4m-8 2v10m-3-4h6',3,1.15)),
    second:choices(
      technique('iron-stance','철갑 반격','잠시 방어 자세를 잡고 처음 맞는 근접 공격에 반격합니다.',
        'M12 2 5 5v7c0 4 3 8 7 10 4-2 7-6 7-10V5zM13 6l-4 6h4l-2 6 5-7h-4',1,1.17),
      technique('stone-step','돌파 걸음','전방으로 짧게 이동해 길을 열고 잠시 몸을 보호합니다.',
        'M3 17h11m-3-4 4 4-4 4M8 10h12m-4-4 4 4-4 4M4 6h5',-3,.86),
      technique('anchor','서리 보루','주변 적을 냉각시키고 제자리에 잠시 방어 장막을 펼칩니다.',
        'M4 21V11l4-2 4 2 4-2 4 2v10zM12 3v5M9 4l3 4 3-4M8 16h8',0,1.05))
  },
  bow:{
    first:choices(
      technique('needle','바늘 화살','먼 거리까지 곧장 날아가 여러 적을 꿰뚫는 화살을 쏩니다.',
        'M3 21 20 4m-6 0h6v6M4 15l5 5M4 11l9 9',-2,.86),
      technique('skyfall','하늘 화살비','표적 주변에 잠깐 간격을 두고 두 차례 화살비를 내립니다.',
        'M6 3v11m-3-3 3 3 3-3m9-8v11m-3-3 3 3 3-3m-9-4v14m-3-3 3 3 3-3',3,1.18)),
    second:choices(
      technique('feather-step','깃털 후퇴','표적 반대 방향으로 물러나며 출발한 자리에 한기를 남깁니다.',
        'M20 4c-6 0-11 3-12 9l4 2c5-1 8-5 8-11zM8 13l8-6M12 19H3m4-4-4 4 4 3',-1,.88),
      technique('snare','올가미','지정한 자리에 덫을 놓아 그 안을 지나는 적을 느리게 합니다.',
        'M3 18 12 4l9 14zM7 18l5-8 5 8m-9-4h8M2 21h20',2,1.06),
      technique('hunter-mark','사냥꾼의 표식','한 적에게 표식을 붙여 그 적에게 주는 피해가 잠시 증가합니다.',
        'M12 3v5m0 8v5M3 12h5m8 0h5M7 7l5-2 5 2 2 5-2 5-5 2-5-2-2-5zM12 10v4m-2-2h4',1,1.16))
  },
  scales:{
    first:choices(
      technique('verdict','번개의 판결','정면으로 묵직한 번개탄을 발사합니다. 처음 맞는 적 주변에서 폭발합니다.',
        'M14 2 5 13h7l-2 9 9-12h-7zM3 5l3 2m13 11 2 1',2,1.06),
      technique('confluence','연이은 벼락','표적 자리에 잠깐 간격을 두고 두 번 벼락이 떨어집니다.',
        'M8 2 3 10h5l-2 6 6-9H8zm10 4-5 8h5l-2 6 6-9h-4zM3 22h18',3,1.18)),
    second:choices(
      technique('grounding','피뢰 장막','제자리에 장막을 펼쳐 안에서 받는 적 투사체 피해를 줄입니다.',
        'M3 18h18M5 18a7 7 0 0 1 14 0m-10 2h6m-2-17-4 6h4l-2 5',-2,.94),
      technique('condenser','전격 웅덩이','표적 자리에 물웅덩이를 만들어 그 안에서 번개가 퍼지게 합니다.',
        'M14 2 8 10h5l-2 6 6-9h-5zM3 18c3-2 5-2 8 0s5 2 10 0M5 21h14',-3,.86),
      technique('repulse','밀어내는 추','가까운 일반 적을 뒤로 밀고 잠시 느리게 만듭니다.',
        'M12 6v3m-3 7 1-7h4l1 7zM2 12h5m-2-3-3 3 3 3m12-3h5m-3-3 3 3-3 3',0,1))
  },
  wand:{
    first:choices(
      technique('guardian-spirit','수호령','더 오래 머물며 강한 탄환을 쏘는 수호령 하나를 부릅니다.',
        'M12 3c-1 4-5 7-5 11a5 5 0 0 0 10 0c0-3-2-5-3-7l-2 3zM4 16v4m-2-2h4m14-7v4m-2-2h4',1,1.08),
      technique('spirit-bloom','영의 파동','표적 주변에 영의 파동을 일으킵니다. 간격을 두고 파동이 퍼지며 피해를 줍니다.',
        'M12 4c3 2 4 5 1 8s-7 1-6-2m5 10c-3-2-4-5-1-8s7-1 6 2M3 12h2m14 0h2',0,.95)),
    second:choices(
      technique('attendant','길동무의 장막','가까이에서 받는 피해를 줄이는 장막을 펼치고 냉각을 해제합니다.',
        'M12 2 5 6v6c0 4 3 8 7 10 4-2 7-6 7-10V6zM12 8v8M8 12h8',-2,.90),
      technique('relay','영의 집결','불러 낸 영을 표적 가까이 옮겨 같은 적을 노리게 합니다.',
        'M4 17 9 5l3 6m3-6 5 12m-8-3v7m-3-3 3 3 3-3M4 17h4m8 0h4',-3,.86),
      technique('spirit-haste','영의 격려','주변의 영이 잠시 더 빠르게 공격하도록 돕습니다.',
        'M5 19V9m-3 3 3-3 3 3m4 2V4m-3 3 3-3 3 3m4 12V9m-3 3 3-3 3 3',2,1.10))
  }
};

const slots=['first','second'];
const slotKey=slot=>slots.includes(slot)?slot:Number.isInteger(slot)?slots[slot]:undefined;
const alternateIds=new Set(Object.values(catalogue).flatMap(group=>
  slots.flatMap(slot=>group[slot].slice(1).map(entry=>entry.id))));
const learned=run=>Array.isArray(run.learnedTechniques)?run.learnedTechniques:[];
const slotOpen=(run,key)=>run.artUnlocks==null||run.artUnlocks[key]===true;

export function techniqueChoices(weapon='sword',slot){
  return Object.hasOwn(catalogue,weapon)?catalogue[weapon][slotKey(slot)]||[]:[];
}

export function techniqueOwned(run,slot,id){
  const key=slotKey(slot);
  if(!slotOpen(run,key)||!techniqueChoices(run.weapon,key).some(entry=>entry.id===id))return false;
  if(id!=='origin')return learned(run).includes(id);
  return !(run.weapon==='sword'&&key==='first'&&run.swordAttackOrigin===false);
}

export function selectedTechnique(run,slot){
  const key=slotKey(slot), options=techniqueChoices(run.weapon,key);
  const selected=run.techniques?.[key];
  if(selected&&techniqueOwned(run,key,selected))return options.find(entry=>entry.id===selected);
  return options.find(entry=>techniqueOwned(run,key,entry.id))||options[0];
}

export function unlockTechnique(run,slot,id){
  const key=slotKey(slot);
  if(!slotOpen(run,key)||!techniqueChoices(run.weapon,key).some(entry=>entry.id===id)||techniqueOwned(run,key,id))return false;
  if(id==='origin')delete run.swordAttackOrigin;
  else run.learnedTechniques=[...learned(run),id];
  return true;
}

export function equipTechnique(run,slot,id){
  const key=slotKey(slot);
  if(!techniqueOwned(run,key,id))return false;
  const techniques={...run.techniques};
  if(id==='origin')delete techniques[key];
  else techniques[key]=id;
  if(Object.keys(techniques).length)run.techniques=techniques;
  else delete run.techniques;
  return true;
}

export function learnOpeningTechnique(run,id){
  if(run.weapon!=='sword'||run.artUnlocks?.first!==false||!techniqueChoices('sword',0).some(entry=>entry.id===id))return false;
  run.artUnlocks={...run.artUnlocks,first:true};
  if(id==='origin')delete run.swordAttackOrigin;
  else{
    run.swordAttackOrigin=false;
    unlockTechnique(run,0,id);
  }
  return equipTechnique(run,0,id);
}

export function normalizeTechniques(run){
  const owned=[...new Set(learned(run).filter(id=>alternateIds.has(id)))];
  if(owned.length)run.learnedTechniques=owned;
  else delete run.learnedTechniques;
  if(run.swordAttackOrigin!==false||!owned.includes('crosscut'))delete run.swordAttackOrigin;
  const techniques={};
  for(const key of slots){
    const selected=selectedTechnique(run,key);
    if(selected&&selected.id!=='origin')techniques[key]=selected.id;
  }
  if(Object.keys(techniques).length)run.techniques=techniques;
  else delete run.techniques;
  return run;
}
