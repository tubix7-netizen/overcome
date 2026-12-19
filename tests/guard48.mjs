import assert from 'node:assert/strict';
import {newGame,startChurch,normalizeState,abandonChurch,chooseClass,claimPromise,rewardOptions} from '../journey.js';
import {churchRank,enemyGuard,forgeStatus} from '../church-balance.js';
import {gearStats,equipItem,upgradePreview,upgradeItem,rollFieldGear,claimFieldGear} from '../equipment.js';
import {CHURCH_IDS,promotionWeapons} from '../campaign.js';
import {createFight} from '../fight.js';
import {drawHealth} from '../direction.js';

const order=[...CHURCH_IDS].reverse();
const targets=[0,2,5,8,11,14,17,20];
for(const [rank,target] of targets.entries()){
  const clearedChurches=order.slice(0,rank);
  assert.equal(forgeStatus({clearedChurches},0).target,target);
  if(rank)assert(enemyGuard(rank,0)>enemyGuard(rank-1,0));
  for(let n=0;n<target;n++)assert(enemyGuard(rank,n)>enemyGuard(rank,n+1));
  assert.equal(enemyGuard(rank,target),0);
  assert.equal(enemyGuard(rank,target+2),0);
  for(const [i,id] of order.entries()){
    const run={clearedChurches,church:id};
    assert.equal(churchRank(run),Math.min(i,rank));
    assert.equal(forgeStatus(run,0).target,targets[Math.min(i,rank)]);
    assert.equal(churchRank(run,null),rank);
  }
  assert.equal(churchRank({clearedChurches,church:'inner'}),rank);
}
function piece(state,slot='armor'){
  const item=rollFieldGear(state,()=>.34,{quality:'rare',slot});
  assert(claimFieldGear(state,item));
  assert(equipItem(state,item.id));
  return item;
}
for(const weapon of promotionWeapons){
  const state=newGame(),r=state.run;
  const sword=piece(state,'weapon');
  r.gold=2000;
  for(let i=0;i<5;i++)assert(upgradeItem(state,sword.id));
  Object.assign(r,{gold:0,clearedChurches:order.slice(0,3),phase:'class'});
  assert(chooseClass(state,weapon));
  assert.equal(gearStats(state).forgeLevels,0);
  assert.equal(sword.level,5);
  assert.equal(churchRank(r),3);
  assert(startChurch(state,order[0],()=>.42));
  assert.equal(churchRank(r),0);
  assert(!r.map.rooms.some(q=>q.kind==='mid'));
  const saved=normalizeState(structuredClone(state));
  assert.equal(churchRank(saved.run),0);
  assert.equal(forgeStatus(saved.run,0).guard,0);
  assert(abandonChurch(saved));
  assert.equal(forgeStatus(saved.run,0).target,8);
  assert.equal(saved.run.gold,0);
  const affixes=s=>rollFieldGear(s,()=>.37,{quality:'epic',slot:'armor'}).aff;
  const early=newGame();early.run.weapon=weapon;
  assert.deepEqual(affixes(state),affixes(early));
  assert.notDeepEqual(affixes(saved),affixes(early));
  r.map.current=15;r.phase='reward';
  assert(claimPromise(state,rewardOptions(state)[0]?.id??null));
  assert.equal(r.phase,'hub');
  assert.equal(churchRank(r),3);
  assert.deepEqual(r.clearedChurches,order.slice(0,3));
  assert(startChurch(state,order[3],()=>.42));
  assert.equal(churchRank(r),3);
  assert(r.map.rooms.some(q=>q.kind==='mid'));
}
{
  const state=newGame(),r=state.run,item=piece(state);
  r.clearedChurches=order.slice(0,2);r.gold=2000;
  for(let i=0;i<5;i++){
    const change=upgradePreview(state,item).changes.find(c=>c.key==='enemyGuard');
    assert(change.up);
    assert.equal(change.before,forgeStatus(r,gearStats(state).forgeLevels).guard);
    assert(upgradeItem(state,item.id));
    assert.equal(change.after,forgeStatus(r,gearStats(state).forgeLevels).guard);
  }
  assert.equal(forgeStatus(r,gearStats(state).forgeLevels).guard,0);
}

function hit(rank,levels,exposed,training=false){
  const hitLog=[],hero={x:0,z:0,weapon:'sword',attackBonus:80,forgeLevels:levels};
  const sim=createFight({hero,rank,training,kind:'normal',room:{canWalk:()=>true},onHit:h=>hitLog.push(h)});
  const tick=()=>sim.update(1/60);
  for(let i=0;i<30;i++)tick();
  for(const [i,e] of sim.actors.slice(1).entries()){
    Object.assign(e,{x:i*15,z:1.8,hp:2000,maxHp:2000,kitStunUntil:10,exposedUntil:exposed?10:0});
  }
  assert.equal(sim.hud().guardPercent,training?0:enemyGuard(rank,levels));
  assert.equal(sim.hud().exposed,exposed);
  assert.equal(sim.hud().bossExposed,false);
  assert(sim.attackDown());assert(sim.attackUp());
  for(let i=0;i<40&&!hitLog.length;i++)tick();
  assert.equal(hitLog[0].who,'enemy');
  return hitLog[0].damage;
}
for(const [rank,target] of targets.entries()){
  const base=hit(rank,target,false);
  assert(Math.abs(hit(rank,0,false)-base*(1-enemyGuard(rank,0)/100))<=1);
  assert.equal(hit(rank,0,true),hit(rank,target,true));
}
assert.equal(hit(6,0,false,true),hit(6,17,false,true));

const foe={role:'shade',x:0,z:0,hp:20,maxHp:20,exposedUntil:4};
function bar(t){
  const boxes=[];
  drawHealth({translate(){},rotateY(){},push(){},pop(){},box(...args){boxes.push(args)}},foe,t);
  return boxes.find(b=>b[6]==='#6affdc')?.[3]??0;
}
const full=bar(2);
assert(full>0);
assert.equal(bar(3),full/2);
foe.exposedUntil=5;
assert.equal(bar(3.5),full);
assert.equal(bar(5),0);
console.log('48: guard, opening timers, upgrade previews, recovery after four promotions, reward depth and replay saves passed.');
