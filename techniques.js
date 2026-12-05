const origin=Object.freeze({id:'origin',manaDelta:0,cooldownScale:1});
const technique=(id,name,description,icon,manaDelta,cooldownScale)=>
  Object.freeze({id,name,description,icon,manaDelta,cooldownScale});
const choices=(...alternatives)=>Object.freeze([origin,...alternatives]);
const catalogue={
  sword:{
    first:choices(
      technique('crosscut','교차 참격','가까운 적을 향해 서로 엇갈리는 부채꼴 참격을 두 번 날립니다.',
        'M3 5c6 1 12 6 17 14M21 5C15 6 9 11 4 19m0-9 4-1m8 6 4-1',-2,.94),
      technique('dawn-reprisal','새벽의 되베기','정면으로 빛의 참격을 날립니다. 완벽 회피 후 쓰면 돌아오는 참격이 한 번 더 벱니다.',
        'M4 18 19 3m-5 0h5v5M20 14a7 7 0 0 1-7 7H7m3-4-4 4 4 2',0,1.03)),
    second:choices(
      technique('pilgrim-guard','순례자의 방패','잠시 공격을 막고 몸에 남은 냉각을 해제합니다.',
        'M12 2 4 6v6c0 4 3 8 8 10 5-2 8-6 8-10V6zM8 12l3 3 5-6',-2,.90),
      technique('watchful-step','파수의 옆걸음','적을 보며 옆으로 움직여 짧게 회피합니다. 이때 공격을 피하면 가까운 적에게 자동으로 반격합니다.',
        'M3 15h11m-4-4 4 4-4 4M14 4l6 3-3 5m-8-6 5-2m4 11 3-2',-1,.94))
  },
  greatsword:{
    first:choices(
      technique('bell-breaker','파쇄 강타','정면의 좁은 범위를 크게 내리칩니다. 보스의 경직을 빠르게 쌓습니다.',
        'M12 3v10m-4-5 4 5 4-5M5 21l2-5 3 2 2-3 2 3 3-2 2 5',1,1.10),
      technique('wheel-cleave','회전 가르기','큰 칼을 돌려 가까운 적을 모두 베고 바깥으로 밀어냅니다.',
        'M20 8a8 8 0 1 0 0 8m-4-8h4V4m-8 2v10m-3-4h6',3,1.15),
      technique('fault-hammer','균열 강타','정면의 조금 떨어진 지점을 잠시 뒤 내리쳐 주변 적을 밀고 보스의 경직을 쌓습니다.',
        'M5 4l4 4m-1-3 3-3 2 2-3 3m2 4 6 5m-14 4 3-5 4 2 2-4 3 5 4-1',2,1.10)),
    second:choices(
      technique('iron-stance','철갑 반격','잠시 피해를 막고 첫 근접 공격에 반격합니다. 정면 근접 공격을 막은 뒤 1.8초 안에 공격 고유기를 쓰면 한 번 더 벱니다.',
        'M12 2 5 5v7c0 4 3 8 7 10 4-2 7-6 7-10V5zM13 6l-4 6h4l-2 6 5-7h-4',1,1.17),
      technique('stone-step','돌파 걸음','전방으로 짧게 이동해 길을 열고 잠시 몸을 보호합니다.',
        'M3 17h11m-3-4 4 4-4 4M8 10h12m-4-4 4 4-4 4M4 6h5',-3,.86),
      technique('anchor','서리 보루','주변 적을 냉각시키고 제자리에 잠시 방어 장막을 펼칩니다.',
        'M4 21V11l4-2 4 2 4-2 4 2v10zM12 3v5M9 4l3 4 3-4M8 16h8',0,1.05),
      technique('gathering-standard','집결의 깃발','앞에 깃발을 꽂아 일반 적을 모읍니다. 깃발 주변에 적이 둘 이상 있을 때 공격 고유기를 쓰면 추가 충격이 일어납니다.',
        'M12 22V3l7 2-2 3 2 3-7-2M3 15h6m-3-3 3 3-3 3m15-3h-6m3-3-3 3 3 3',0,1.07))
  },
  bow:{
    first:choices(
      technique('needle','바늘 화살','먼 거리까지 곧장 날아가 여러 적을 꿰뚫는 화살을 쏩니다.',
        'M3 21 20 4m-6 0h6v6M4 15l5 5M4 11l9 9',-2,.86),
      technique('skyfall','하늘 화살비','표적 주변에 잠깐 간격을 두고 두 차례 화살비를 내립니다.',
        'M6 3v11m-3-3 3 3 3-3m9-8v11m-3-3 3 3 3-3m-9-4v14m-3-3 3 3 3-3',3,1.18),
      technique('crosswind-volley','교차 사격','정면과 양옆의 화살을 한 지점에 모읍니다. 양옆 화살이 먼 곳의 같은 일반 적을 맞히면 잠시 발을 묶습니다.',
        'M3 20 12 5 21 20M12 20V3m-3 3 3-3 3 3M5 15l2 4m12-4-2 4',1,1.04)),
    second:choices(
      technique('feather-step','깃털 후퇴','물러나며 출발한 자리에 한기를 남깁니다. 2.2초 안에 그 자리를 처음 통과한 화살은 한 명을 더 관통하고 맞힌 적을 냉각합니다.',
        'M20 4c-6 0-11 3-12 9l4 2c5-1 8-5 8-11zM8 13l8-6M12 19H3m4-4-4 4 4 3',-1,.88),
      technique('snare','올가미','지정한 자리에 덫을 놓아 그 안을 지나는 적을 느리게 합니다.',
        'M3 18 12 4l9 14zM7 18l5-8 5 8m-9-4h8M2 21h20',2,1.06),
      technique('hunter-mark','사냥꾼의 표식','한 적에게 표식을 붙여 그 적에게 주는 피해가 잠시 증가합니다.',
        'M12 3v5m0 8v5M3 12h5m8 0h5M7 7l5-2 5 2 2 5-2 5-5 2-5-2-2-5zM12 10v4m-2-2h4',1,1.16),
      technique('trail-mark','추적 표식','한 적에게 표식을 남깁니다. 옆으로 이동한 뒤 맞히면 화살 관통 +1과 대시 충전 1칸을 얻습니다.',
        'M3 18h18M3 18l4-4m-4 4 4 4m14-4-4-4m4 4-4 4M12 3l4 5-4 5-4-5z',-1,1.01))
  },
  scales:{
    first:choices(
      technique('verdict','번개의 판결','정면으로 묵직한 번개탄을 발사합니다. 처음 맞는 적 주변에서 폭발합니다.',
        'M14 2 5 13h7l-2 9 9-12h-7zM3 5l3 2m13 11 2 1',2,1.06),
      technique('confluence','연이은 벼락','표적 자리에 잠깐 간격을 두고 두 번 벼락이 떨어집니다.',
        'M8 2 3 10h5l-2 6 6-9H8zm10 4-5 8h5l-2 6 6-9h-4zM3 22h18',3,1.18),
      technique('forked-verdict','갈라지는 천벌','표적에 벼락을 내리고 주변의 다른 적 최대 두 명에게 번개를 보냅니다. 저울의 장 안에서는 한 명에게 더 퍼집니다.',
        'M12 2 8 9h5l-1 5m0 0-7 3-2 4m9-7 7 3 2 4m-9-7v8',1,1.05)),
    second:choices(
      technique('grounding','피뢰 장막','제자리에 장막을 펼쳐 안에서 받는 적 투사체 피해를 줄입니다.',
        'M3 18h18M5 18a7 7 0 0 1 14 0m-10 2h6m-2-17-4 6h4l-2 5',-2,.94),
      technique('condenser','전격 웅덩이','표적 자리에 물웅덩이를 만들어 그 안에서 번개가 퍼지게 합니다.',
        'M14 2 8 10h5l-2 6 6-9h-5zM3 18c3-2 5-2 8 0s5 2 10 0M5 21h14',-3,.86),
      technique('repulse','밀어내는 추','가까운 일반 적을 뒤로 밀고 잠시 느리게 만듭니다.',
        'M12 6v3m-3 7 1-7h4l1 7zM2 12h5m-2-3-3 3 3 3m12-3h5m-3-3 3 3-3 3',0,1),
      technique('weighing-field','저울의 장','일반 적을 중심으로 모읍니다. 장 안에 2단계 이상 모아치기를 맞히면 주변 물에 전류가 한 번 퍼집니다.',
        'M12 4v12M6 9h12m-5 5-1 2-1-2M3 12l3 2-3 2m18-4-3 2 3 2M5 21c5-4 9-4 14 0',0,1.06))
  },
  wand:{
    first:choices(
      technique('guardian-spirit','수호령','더 오래 머물며 강한 탄환을 쏘는 수호령 하나를 부릅니다.',
        'M12 3c-1 4-5 7-5 11a5 5 0 0 0 10 0c0-3-2-5-3-7l-2 3zM4 16v4m-2-2h4m14-7v4m-2-2h4',1,1.08),
      technique('spirit-bloom','영의 파동','표적 주변에 영의 파동을 일으킵니다. 간격을 두고 파동이 퍼지며 피해를 줍니다.',
        'M12 4c3 2 4 5 1 8s-7 1-6-2m5 10c-3-2-4-5-1-8s7-1 6 2M3 12h2m14 0h2',0,.95),
      technique('echo-seal','메아리 인장','영 하나를 부르고 적 하나에 인장을 새깁니다. 영이 표적에 피해를 주면 최대 두 번 주변으로 파동이 퍼집니다.',
        'M12 3 9 8l3 5 3-5zM6 7a7 7 0 0 0 0 10m12-10a7 7 0 0 1 0 10M4 20l2 1m12 0 2-1m-8-7v8',1,1.04)),
    second:choices(
      technique('attendant','길동무의 장막','가까이에서 받는 피해를 줄이는 장막을 펼치고 냉각을 해제합니다.',
        'M12 2 5 6v6c0 4 3 8 7 10 4-2 7-6 7-10V6zM12 8v8M8 12h8',-2,.90),
      technique('relay','영의 집결','불러 낸 영을 표적 가까이 옮겨 같은 적을 노리게 합니다.',
        'M4 17 9 5l3 6m3-6 5 12m-8-3v7m-3-3 3 3 3-3M4 17h4m8 0h4',-3,.86),
      technique('spirit-haste','영의 격려','주변의 영이 잠시 더 빠르게 공격하도록 돕습니다.',
        'M5 19V9m-3 3 3-3 3 3m4 2V4m-3 3 3-3 3 3m4 12V9m-3 3 3-3 3 3',2,1.10),
      technique('spirit-lantern','영의 등불','등불을 놓아 새 영이 그 근처에 나타나게 합니다. 등불 범위 안의 영이 쏘는 탄환이 강해집니다.',
        'M10 3h4l1 4H9zm-2 4h8l3 5-3 7H8l-3-7zm4 3-2 4 2 3 2-3zm-5 11h10',0,1.02))
  }
};

const linkedTechniques={
  sword:['dawn-reprisal','watchful-step'],
  greatsword:['fault-hammer','gathering-standard'],
  bow:['crosswind-volley','trail-mark'],
  scales:['forked-verdict','weighing-field'],
  wand:['echo-seal','spirit-lantern']
};
const classAlternatives={
  greatsword:['bell-breaker','iron-stance'],
  bow:['needle','feather-step'],
  scales:['verdict','condenser'],
  wand:['guardian-spirit','attendant']
};

export function techniquePair(weapon){
  return Object.hasOwn(linkedTechniques,weapon)?linkedTechniques[weapon]:[];
}

export function openingTechniques(){
  return catalogue.sword.first.filter(entry=>entry.id==='origin'||entry.id==='crosscut');
}

const slots=['first','second'];
const swordOrigins={first:'swordAttackOrigin',second:'swordUtilityOrigin'};
const slotKey=slot=>slots.includes(slot)?slot:Number.isInteger(slot)?slots[slot]:undefined;
const alternateIds=new Set(Object.values(catalogue).flatMap(group=>
  slots.flatMap(slot=>group[slot].slice(1).map(entry=>entry.id))));
const learned=run=>Array.isArray(run.learnedTechniques)?run.learnedTechniques:[];
const slotOpen=(run,key)=>run.artUnlocks==null||run.artUnlocks[key]===true;

export function techniqueChoices(weapon='sword',slot){
  return Object.hasOwn(catalogue,weapon)?catalogue[weapon][slotKey(slot)]||[]:[];
}

export function discoverableTechniques(run,slot){
  const options=techniqueChoices(run.weapon,slot);
  if(!Object.hasOwn(classAlternatives,run.weapon))return options;
  const index=slots.indexOf(slotKey(slot));
  const primary=classAlternatives[run.weapon][index],linked=linkedTechniques[run.weapon][index];
  return options.filter(({id})=>id==='origin'||id===primary||id===linked);
}

export function availableTechniqueChoices(run,slot){
  const available=new Set(discoverableTechniques(run,slot).map(({id})=>id));
  return techniqueChoices(run.weapon,slot).filter(({id})=>available.has(id)||techniqueOwned(run,slot,id));
}

export function techniqueOwned(run,slot,id){
  const key=slotKey(slot);
  if(!slotOpen(run,key)||!techniqueChoices(run.weapon,key).some(entry=>entry.id===id))return false;
  if(id!=='origin')return learned(run).includes(id);
  return run.weapon!=='sword'||run[swordOrigins[key]]!==false;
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
  if(id==='origin')delete run[swordOrigins[key]];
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
  if(run.weapon!=='sword'||run.artUnlocks?.first!==false||!openingTechniques().some(entry=>entry.id===id))return false;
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
  if(run.swordUtilityOrigin!==false||!catalogue.sword.second.slice(1).some(entry=>owned.includes(entry.id)))delete run.swordUtilityOrigin;
  const techniques={};
  for(const key of slots){
    const selected=selectedTechnique(run,key);
    if(selected&&selected.id!=='origin')techniques[key]=selected.id;
  }
  if(Object.keys(techniques).length)run.techniques=techniques;
  else delete run.techniques;
  return run;
}
