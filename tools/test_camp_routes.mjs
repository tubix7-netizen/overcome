import assert from 'node:assert/strict';
import {campBenefits,campProgress,campWarmth,stepCamp} from '../pilgrimage-economy.js';

function routes(camp){
  if(camp.ready)return [camp];
  return camp.tiles.flatMap((_,id)=>{
    const next=stepCamp(camp,id);
    return next?routes(next):[];
  });
}

const seen=new Set();
for(let seed=0;seed<256;seed++){
  const camp=campProgress({},seed);
  const key=camp.tiles.join(' ');
  if(seen.has(key))continue;
  seen.add(key);
  const finished=routes(camp);
  assert.deepEqual([...new Set(finished.map(campWarmth))].sort(),[0,1,2,3]);
  for(const route of finished){
    const trail=route.path.slice(1);
    const restored=campProgress({campTrail:[...trail,9,123]},seed);
    assert.deepEqual(restored,route);
    assert.equal(stepCamp(restored,9),null);
    const undone=campProgress({campTrail:trail.slice(0,-1)},seed);
    assert(!undone.ready);
    assert.deepEqual(stepCamp(undone,trail.at(-1)),route);
  }
}
assert.equal(seen.size,16);
assert.equal(campWarmth(campProgress({campTending:{turns:2,hits:2}},42)),2);
assert.deepEqual(campBenefits(101,0,'rest'),{heal:66,dust:0,ward:true});
assert.deepEqual(campBenefits(101,3,'rest'),{heal:96,dust:0,ward:true});
assert.deepEqual(campBenefits(101,3,'provision'),{heal:71,dust:5,ward:true});
console.log('All camp boards have four reward routes, and saved routes replay safely.');
