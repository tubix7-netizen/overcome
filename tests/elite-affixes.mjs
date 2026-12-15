// node tests/elite-affixes.mjs
import assert from 'node:assert/strict';
import {createFight} from '../fight.js';
import {fieldWaves} from '../field-enemies.js';

// Step the actual spawner through a marked door. Retire earlier waves so
// only the final captain and its assigned escorts remain under inspection.
function formation(id,{kind='normal',rank=0,cycle=0,roll=.99,layoutSeed=1}={}){
  const hero={x:0,z:0,hp:1000,maxHp:1000,weapon:'sword',cycle};
  const room={id,layoutSeed,doorReward:'gear',canWalk:()=>true};
  const plan=fieldWaves(room,'ephesus',kind,rank,'normal',false,cycle).at(-1);
  const saved=Math.random;
  Math.random=()=>roll;
  try{
    const fight=createFight({hero,room,kind,rank});
    for(let i=0;i<400;i++){
      fight.update(1/60);
      const foes=fight.actors.filter(actor=>actor!==hero);
      if(fight.elite){
        assert.deepEqual(foes.map(e=>e.role),[...plan]);
        return {leader:fight.elite,foes,guards:foes.filter(e=>e.captain===fight.elite)};
      }
      for(const e of foes)e.hp=0;
    }
    assert.fail('No captain spawned');
  }finally{Math.random=saved}
}

// A solo guardian can roll Bond as either its first or second trait.
for(const [id,rank,expected] of [[6,0,['ward']],[1,2,['thorns','ward']]]){
  const {leader,foes}=formation(id,{kind:'elite',rank});
  assert.equal(foes.length,1);
  assert.deepEqual(leader.traits,expected);
  assert(leader.ward);
}
const alone=formation(6,{layoutSeed:11}),escorted=formation(6);
assert.equal(alone.guards.length,0);
assert.deepEqual(alone.leader.traits,['ward']);
assert(alone.leader.ward);
assert(escorted.guards.length>0);
assert.deepEqual(escorted.leader.traits,['bond']);

// Force a repeat-journey Swift roll on both a plated captain and a swift
// captain, then compare with the same profile without that extra roll.
const base=formation(1,{cycle:1}),swift=formation(9,{cycle:1});
for(const id of [1,9]){
  const {leader,guards}=formation(id,{cycle:1,roll:0});
  assert.equal(leader.speed,base.leader.speed*1.4);
  assert.equal(leader.speed,swift.leader.speed);
  assert.equal(leader.title.match(/날랜/g)?.length,1);
  assert.deepEqual(leader.traits,id===1?['swift','plated']:['swift']);
  assert.equal(guards[0].speed,base.guards[0].speed*1.4);
}
console.log('Elite affixes passed: lone wards, escorted Bond, and single Swift scaling on repeat journeys.');
