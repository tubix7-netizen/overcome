const origin=Object.freeze({id:'origin',manaDelta:0,cooldownScale:1});
const technique=(id,name,description,icon,manaDelta,cooldownScale)=>
  Object.freeze({id,name,description,icon,manaDelta,cooldownScale});
const choices=(...alternatives)=>Object.freeze([origin,...alternatives]);
const catalogue={
  sword:{
    first:choices(
      technique('crosscut','교차 참격','가까운 적에게 짧게 파고들어 엇갈리는 참격을 두 번 날립니다.',
        'M3 5c6 1 12 6 17 14M21 5C15 6 9 11 4 19m0-9 4-1m8 6 4-1',-2,.94),
      technique('dawn-reprisal','새벽의 되베기','정면으로 빛의 참격을 날립니다. 완벽 회피하거나 순례자의 방패로 막은 뒤 쓰면 돌아오는 참격도 나갑니다.',
        'M4 18 19 3m-5 0h5v5M20 14a7 7 0 0 1-7 7H7m3-4-4 4 4 2',0,1.03)),
    second:choices(
      technique('pilgrim-guard','순례자의 방패','잠시 공격을 막으며 냉각을 풉니다. 다음 공격 고유기가 15% 강해집니다. 공격을 실제로 막으면 마나 7을 돌려받고 이 보너스가 38%로 커집니다.',
        'M12 2 4 6v6c0 4 3 8 8 10 5-2 8-6 8-10V6zM8 12l3 3 5-6',-2,.90),
      technique('watchful-step','파수의 옆걸음','적을 보며 옆으로 움직이고 가까운 적을 한 번 벱니다. 이동 중 공격을 실제로 피하면 더 강하게 반격합니다.',
        'M3 15h11m-4-4 4 4-4 4M14 4l6 3-3 5m-8-6 5-2m4 11 3-2',-1,.94))
  },
  greatsword:{
    first:choices(
      technique('bell-breaker','파쇄 강타','정면을 힘껏 내리칩니다. 가운데로 정확히 맞힐수록 보스 경직이 더 쌓입니다.',
        'M12 3v10m-4-5 4 5 4-5M5 21l2-5 3 2 2-3 2 3 3-2 2 5',1,1.10),
      technique('wheel-cleave','회전 가르기','큰 칼을 돌려 가까운 적을 베고 밀어냅니다. 둘 이상을 맞히면 일반 적이 더 크게 휘청입니다.',
        'M20 8a8 8 0 1 0 0 8m-4-8h4V4m-8 2v10m-3-4h6',3,1.15),
      technique('fault-hammer','균열 강타','정면으로 가까운 적의 자리에 균열을 열거나, 적이 멀면 앞으로 뻗어 내리칩니다. 주변 적을 밀고 보스 경직을 쌓습니다.',
        'M5 4l4 4m-1-3 3-3 2 2-3 3m2 4 6 5m-14 4 3-5 4 2 2-4 3 5 4-1',2,1.10)),
    second:choices(
      technique('iron-stance','철갑 반격','가까운 정면을 한 번 쳐내고 잠시 피해를 막습니다. 정면 근접 공격을 막은 뒤 2.4초 안에 공격 고유기를 쓰면 강한 후속 베기가 나갑니다.',
        'M12 2 5 5v7c0 4 3 8 7 10 4-2 7-6 7-10V5zM13 6l-4 6h4l-2 6 5-7h-4',1,1.17),
      technique('stone-step','돌파 걸음','벽과 낭떠러지 앞에서 멈추는 돌파로 전진한 뒤 정면을 벱니다. 1.35m 이상 전진해 적중하면 2.6초 안의 공격 고유기에 긴 베기가 이어집니다.',
        'M3 17h11m-3-4 4 4-4 4M8 10h12m-4-4 4 4-4 4M4 6h5',-3,.86),
      technique('anchor','서리 보루','발밑에 방어 장막을 펼치고 주변 적을 냉각시킵니다. 장막 속 냉각된 적에게 공격 고유기를 맞히면 서리 충격이 한 번 퍼집니다.',
        'M4 21V11l4-2 4 2 4-2 4 2v10zM12 3v5M9 4l3 4 3-4M8 16h8',0,1.05),
      technique('gathering-standard','집결의 깃발','깃발을 꽂으며 근처를 치고 일반 적을 모읍니다. 깃발 근처에 적 둘 이상 또는 보스가 있을 때 공격 고유기로 추가 충격을 일으킵니다.',
        'M12 22V3l7 2-2 3 2 3-7-2M3 15h6m-3-3 3 3-3 3m15-3h-6m3-3-3 3 3 3',0,1.07))
  },
  bow:{
    first:choices(
      technique('needle','바늘 화살','먼 거리까지 곧장 날아가 여러 적을 꿰뚫는 화살을 쏩니다.',
        'M3 21 20 4m-6 0h6v6M4 15l5 5M4 11l9 9',-2,.86),
      technique('skyfall','하늘 화살비','표적 자리에 화살비가 빠르게 떨어지고, 두 번째 화살비는 가까이 움직인 표적을 따라갑니다.',
        'M6 3v11m-3-3 3 3 3-3m9-8v11m-3-3 3 3 3-3m-9-4v14m-3-3 3 3 3-3',3,1.18),
      technique('crosswind-volley','교차 사격','정면과 양옆의 화살을 한 지점에 모읍니다. 양옆 화살은 일반 적의 발을 짧게 묶고, 먼 곳에서 두 발이 겹치면 더 오래 묶습니다.',
        'M3 20 12 5 21 20M12 20V3m-3 3 3-3 3 3M5 15l2 4m12-4-2 4',1,1.04)),
    second:choices(
      technique('feather-step','깃털 후퇴','안전한 곳으로 물러나며 잠시 공격을 피합니다. 3.2초 안에 맞힌 첫 화살은 적을 냉각합니다. 남긴 서리를 통과한 첫 화살은 관통하며 냉각합니다.',
        'M20 4c-6 0-11 3-12 9l4 2c5-1 8-5 8-11zM8 13l8-6M12 19H3m4-4-4 4 4 3',-1,.88),
      technique('snare','올가미','덫 안의 일반 적을 즉시 최대 둘까지 묶고, 지나가는 적을 느리게 합니다. 공격 고유기를 덫 안에 맞히면 덫이 한 번 조여듭니다.',
        'M3 18 12 4l9 14zM7 18l5-8 5 8m-9-4h8M2 21h20',2,1.06),
      technique('hunter-mark','사냥꾼의 표식','한 적에게 표식을 붙여 주는 피해를 높입니다. 표적을 맞히는 첫 세 발의 화살로 각각 마나를 4 회복합니다.',
        'M12 3v5m0 8v5M3 12h5m8 0h5M7 7l5-2 5 2 2 5-2 5-5 2-5-2-2-5zM12 10v4m-2-2h4',1,1.16),
      technique('trail-mark','추적 표식','표식을 남겨 잠시 이동이 빨라지고 표적에 적중한 첫 화살이 관통합니다. 옆으로 이동해 표적을 맞히면 관통이 더 늘고 대시가 한 칸 찹니다.',
        'M3 18h18M3 18l4-4m-4 4 4 4m14-4-4-4m4 4-4 4M12 3l4 5-4 5-4-5z',-1,1.01))
  },
  scales:{
    first:choices(
      technique('verdict','번개의 판결','정면으로 묵직한 번개탄을 발사합니다. 처음 맞는 적 주변에서 폭발합니다.',
        'M14 2 5 13h7l-2 9 9-12h-7zM3 5l3 2m13 11 2 1',2,1.06),
      technique('confluence','연이은 벼락','표적 자리에 두 번 벼락이 떨어집니다. 첫 벼락에 맞은 적이 가까이 움직이면 두 번째 벼락이 그 자리를 따라갑니다.',
        'M8 2 3 10h5l-2 6 6-9H8zm10 4-5 8h5l-2 6 6-9h-4zM3 22h18',3,1.18),
      technique('forked-verdict','갈라지는 천벌','표적에 벼락을 내리고 다른 적 둘에게 번개를 보냅니다. 건너갈 적이 없으면 첫 표적을 한 번 더 칩니다. 저울의 장 기본 형태와 반발·발걸음의 장 안에서는 한 명에게 더 퍼집니다.',
        'M12 2 8 9h5l-1 5m0 0-7 3-2 4m9-7 7 3 2 4m-9-7v8',1,1.05)),
    second:choices(
      technique('grounding','피뢰 장막','펼치는 순간 잠시 공격을 막습니다. 이후 장막 안에 있는 동안 적 투사체 피해를 크게 줄입니다.',
        'M3 18h18M5 18a7 7 0 0 1 14 0m-10 2h6m-2-17-4 6h4l-2 5',-2,.94),
      technique('condenser','전격 웅덩이','전기가 흐르는 웅덩이를 만들어 적을 늦춥니다. 웅덩이 안에 2단계 이상 모아치기를 맞히면 전류가 한 번 더 강하게 흐릅니다.',
        'M14 2 8 10h5l-2 6 6-9h-5zM3 18c3-2 5-2 8 0s5 2 10 0M5 21h14',-3,.86),
      technique('repulse','밀어내는 추','가까운 일반 적을 밀쳐 잠시 빈틈을 드러냅니다. 범위에 남은 적은 이동이 느려집니다.',
        'M12 6v3m-3 7 1-7h4l1 7zM2 12h5m-2-3-3 3 3 3m12-3h5m-3-3 3 3-3 3',0,1),
      technique('weighing-field','저울의 장','일반 적을 모으고 장 안의 적을 늦춥니다. 2단계 이상 모아치기가 장 안에 맞으면 근처 물이나 적에게 한 번 더 전격이 퍼집니다.',
        'M12 4v12M6 9h12m-5 5-1 2-1-2M3 12l3 2-3 2m18-4-3 2 3 2M5 21c5-4 9-4 14 0',0,1.06))
  },
  wand:{
    first:choices(
      technique('guardian-spirit','수호령','시전 직후 순례자를 잠깐 보호합니다. 불러낸 수호령은 곧바로 첫 사격을 하고 강한 탄환을 쏘며 오래 머뭅니다.',
        'M12 3c-1 4-5 7-5 11a5 5 0 0 0 10 0c0-3-2-5-3-7l-2 3zM4 16v4m-2-2h4m14-7v4m-2-2h4',1,1.08),
      technique('spirit-bloom','영의 파동','표적 자리에 빠르게 첫 파동을 내고, 잠시 뒤 더 넓은 두 번째 파동을 일으킵니다. 같은 적을 두 번 맞힐 수 있습니다.',
        'M12 4c3 2 4 5 1 8s-7 1-6-2m5 10c-3-2-4-5-1-8s7-1 6 2M3 12h2m14 0h2',0,.95),
      technique('echo-seal','메아리 인장','적 하나에 인장을 새기고 곧 사격할 영을 부릅니다. 영이 표적에 피해를 줄 때마다 최대 두 번 주변으로 파동이 퍼집니다.',
        'M12 3 9 8l3 5 3-5zM6 7a7 7 0 0 0 0 10m12-10a7 7 0 0 1 0 10M4 20l2 1m12 0 2-1m-8-7v8',1,1.04)),
    second:choices(
      technique('attendant','길동무의 장막','냉각을 해제하고 잠깐 공격을 막습니다. 순례자를 따라오는 장막이 이후 받는 피해를 줄입니다.',
        'M12 2 5 6v6c0 4 3 8 7 10 4-2 7-6 7-10V6zM12 8v8M8 12h8',-2,.90),
      technique('relay','영의 집결','표적 자리에 파동을 일으킵니다. 이미 부른 영은 길이 열린 자리에 집결해 같은 적을 빠르게 쏩니다.',
        'M4 17 9 5l3 6m3-6 5 12m-8-3v7m-3-3 3 3 3-3M4 17h4m8 0h4',-3,.86),
      technique('spirit-haste','영의 격려','장 안에서 다음 모아치기를 1단계부터 시작하고, 모아치기를 발사하면 추가 관통 영탄이 한 번 나갑니다. 장 안의 영도 빠르게 사격합니다.',
        'M5 19V9m-3 3 3-3 3 3m4 2V4m-3 3 3-3 3 3m4 12V9m-3 3 3-3 3 3',2,1.10),
      technique('spirit-lantern','영의 등불','기본 등불은 놓는 즉시 빛살을 한 발 쏩니다. 새 영은 등불 가까이에 나타나며, 등불 범위 안에서 쏘는 탄환이 강해집니다.',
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
