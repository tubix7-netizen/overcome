// Only first clears advance the pilgrimage. Existing ranks already increase
// enemy counts, wrath and speed. Keep telegraphs independent of equipment.
import {maxGearLevel} from './gear-builds.js';

const targets=[0,2,5,8,11,14,17,20];
const stage=rank=>Math.min(7,Math.max(0,Math.floor(rank)||0));

// Order is saved in the existing clear list. A replay keeps its original
// enemies and loot depth, even after promotion or a save and reload.
export function churchRank(run,area=run.church){
  const cleared=run.clearedChurches||[];
  const first=cleared.indexOf(area);
  return first<0?cleared.length:first;
}

export function enemyGuard(rank,levels=0){
  const n=stage(rank),target=targets[n];
  const guard=[0,28,44,51,57,62,67,70][n];
  return target?Math.round(guard*Math.max(0,target-levels)/target):0;
}

export function churchPressure(rank){
  // The third clear resets the card deck at promotion. Hold back a
  // portion of boss growth until the new class has had a chance to draft.
  const n=stage(rank),late=Math.max(0,n-3);
  return {
    field:1+.15*n+.042*n*n,
    boss:1+.115*n+.010*n*n+.20*late,
    damage:1+.150*n+.012*n*n+.32*late+.032*late*late
  };
}

// What one blow of a church lord costs, and how long it stands. The first is
// set so a mistake takes about a tenth of a well-dressed pilgrim's life, the
// second so that all three gates of its score are heard.
const might=[1.4,1.72,1.9,2.02,1.84,1.74,1.68,1.66,1.60,1.56];
const stature=[1.06,1.42,1.46,1.44,1.32,1.24,1.46,1.75,1.12,1.16];
export function lordScale(rank){
  const n=Math.max(0,Math.min(might.length-1,Math.floor(rank)||0));
  return {damage:might[n],life:stature[n]};
}

// Sheaves dress a pilgrim sooner than the road used to. The road answers in
// kind, so better gear is a joy to find and never an easier journey.
const answer=[[1,1.08],[1.12,1.20],[1.19,1.28],[1.26,1.34],[1.31,1.36],[1.33,1.38],[1.34,1.40],[1.34,1.42],[1.34,1.44],[1.34,1.46]];
export function roadAnswer(rank){
  const [life,damage]=answer[Math.max(0,Math.min(answer.length-1,Math.floor(rank)||0))];
  return {life,damage};
}

export function forgeStatus(run,levels,area=run.church){
  const rank=churchRank(run,area),target=targets[stage(rank)];
  return {rank,guard:enemyGuard(rank,levels),levels,target,short:Math.max(0,target-levels),
    label:'착용 강화 합계 +'+levels+(target?' · 권장 +'+target:'')};
}

// Safeguard the value of rare gear, even after changing class. Each rank
// contributes to both damage and survival, with two different emphases.
export function forgeStats(worn,baseDefense){
  let offense=0,guard=0;
  for(const item of worn){
    const level=Math.min(maxGearLevel,Math.max(0,Math.floor(item.level)||0));
    if(['helm','armor','shield'].includes(item.slot))guard+=level;
    else offense+=level;
  }
  const forgeLevels=offense+guard;
  const protection=.055*offense+.105*guard;
  return {forgeLevels,forgeAttack:3*offense+2*guard,openingBonus:.02*forgeLevels,
    defense:protection?Math.min(.85,(baseDefense+protection)/(1+protection)):baseDefense};
}

// Heroic gear crosses into the next journey, and the early churches were
// measured against bare hands. They answer what is worn, slot by slot, for as
// long as it outweighs what the road itself would have given by then.
const weight={epic:1,set:1.5,legend:1.7,transcend:2.2,origin:2.7};
const usual=[0,.45,.9,1.15,1.55,1.8,2.1,2.4];
export function keptAnswer(worn,rank){
  const expect=usual[stage(rank)];
  // A blade is answered with sturdier foes, a coat of mail with heavier blows.
  let edge=0,mail=0;
  for(const item of worn){
    if(item?.kept!==true||!weight[item.rar])continue;
    const level=Math.min(maxGearLevel,Math.max(0,Math.floor(item.level)||0));
    const over=Math.max(0,weight[item.rar]+.24*level-expect),guard=['helm','armor','shield'].includes(item.slot);
    edge+=over*(item.slot==='weapon'?2:guard?.667:1);
    mail+=over*(guard?1.5:.5);
  }
  if(!edge)return null;
  const damage=1+.20*mail+.030*mail*mail;
  // A pack falls before it lands many blows, so each of its blows weighs more.
  return {life:1+.10*edge+.023*edge*edge,lordLife:1+.10*edge+.025*edge*edge,damage:damage*(1+.07*mail),lordDamage:damage};
}
