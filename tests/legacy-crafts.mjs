// node tests/legacy-crafts.mjs
import assert from 'node:assert/strict';
import {newGame,newRun,normalizeState} from '../journey.js';
import {inventoryItems} from '../equipment.js';
import {craftOptions,craftLegacy} from '../legacy-crafts.js';

function village(bosses=6){
  const state=newGame();
  state.bossKills=bosses;
  Object.assign(state.run,{gold:485,goldDust:7,potions:1,strideFlasks:0,galeFlasks:0,rerolls:0});
  return state;
}

function rejected(state,id){
  const before=structuredClone(state);
  const option=craftOptions(state).find(item=>item.id===id);
  if(option)assert(!option.canCraft&&option.reason);
  assert.equal(craftLegacy(state,id),false);
  assert.deepEqual(state,before);
}

for(const [id,requirement] of [['satchel',1],['lot',3],['boots',6]]){
  rejected(village(requirement-1),id);
  const state=village(requirement);
  const option=craftOptions(state).find(item=>item.id===id);
  assert.equal(option.requirement,requirement);
  assert(option.unlocked&&option.canCraft&&option.costLabel);
  for(const change of [{phase:'complete'},{phase:'map',map:{},visitingVillage:true},
    {map:{}},{hp:0},{visitingVillage:true},{gold:0},{gold:NaN}]){
    const blocked=village();
    Object.assign(blocked.run,change);
    rejected(blocked,id);
  }
}

for(const [id,change] of [['satchel',{vows:{fasting:true}}],['satchel',{potions:0}],
  ['satchel',{galeFlasks:Number.MAX_SAFE_INTEGER}],['lot',{rerolls:Number.MAX_SAFE_INTEGER}],
  ['lot',{goldDust:0}],['boots',{goldDust:5}],['boots',{gearSerial:Number.MAX_SAFE_INTEGER}]]){
  const state=village();
  Object.assign(state.run,change);
  rejected(state,id);
}
rejected(village(),'constructor');

const state=village(),run=state.run;
assert.match(craftLegacy(state,'satchel'),/들꿀/);
assert.deepEqual([run.strideFlasks,run.galeFlasks,run.potions,run.gold,run.goldDust],[1,1,0,465,7]);
rejected(state,'satchel');
assert.match(craftLegacy(state,'lot'),/제비/);
assert.deepEqual([run.rerolls,run.gold,run.goldDust],[1,420,6]);
assert.match(craftLegacy(state,'boots'),/제작/);
assert.deepEqual([run.gold,run.goldDust],[0,0]);
rejected(state,'boots');

const loaded=normalizeState(JSON.parse(JSON.stringify(state)));
const [item]=inventoryItems(loaded);
assert.equal(item.slot,'boots');
assert.equal(item.family,'wayfarer');
assert.equal(item.rar,'epic');
assert(item.greater&&!item.equipped&&item.saleValue<420);
assert.deepEqual([loaded.run.strideFlasks,loaded.run.galeFlasks,loaded.run.rerolls],[1,1,1]);
loaded.run.phase='defeat';
assert(newRun(loaded));
assert(craftOptions(loaded).every(recipe=>recipe.unlocked));
assert.equal(inventoryItems(loaded).length,0);
assert(!loaded.run.strideFlasks&&!loaded.run.galeFlasks);
console.log('Legacy craft checks passed');
