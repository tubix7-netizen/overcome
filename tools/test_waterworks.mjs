import assert from 'node:assert/strict';
import {normalizeWaterworksTurns,turnWaterworks,waterworksProgress,waterworksReward} from '../waterworks.js';

for(const invalid of [null,[],[1,2],[1,2,3,0],[1,2,4],[0,-1,0],[0,1.5,0],[0,'2',3],Array(3)]){
  assert.equal(normalizeWaterworksTurns(invalid),null);
}
const saved=[3,1,2];
const normalized=normalizeWaterworksTurns(saved);
assert.deepEqual(normalized,saved);
assert.notEqual(normalized,saved);
assert.deepEqual(waterworksProgress({waterworksTurns:[0,4,0]},123).turns,[0,0,0]);

const routeEnds=new Set();
for(let seed=0;seed<256;seed++){
  const room={layoutSeed:seed};
  let progress=waterworksProgress(room);
  routeEnds.add(progress.inlet+':'+progress.outlet);
  assert.equal(progress.complete,false);
  for(const invalid of [-1,3,.5,'0'])assert.equal(turnWaterworks(progress,invalid),null);
  for(let index=0;index<3;index++){
    for(let attempt=0;attempt<3&&!progress.gates[index].connected;attempt++){
      const next=turnWaterworks(progress,index);
      const savedTurns=JSON.stringify(next.turns);
      progress=waterworksProgress({...room,waterworksTurns:JSON.parse(savedTurns)});
      assert.deepEqual(progress,next,'a single gate turn survives saving and reopening');
    }
    assert.equal(progress.connected,index+1);
  }
  assert(progress.complete);
  assert.equal(turnWaterworks(progress,0),null,'connected gates stay open while rewards are pending');
}
assert.equal(routeEnds.size,4);
assert.deepEqual(waterworksReward(101,'replenish'),{heal:41,potions:2,wards:0,dust:0});
assert.deepEqual(waterworksReward(101,'supply'),{heal:0,potions:0,wards:2,dust:3});
assert.equal(waterworksReward(101,'other'),null);
