import assert from 'node:assert/strict';
import {createClash} from '../clash.js';
import {SpriteBatch} from '../sprite-batch.js';
const c=createClash(),batch=new SpriteBatch();
const hit={x:0,z:0,who:'enemy',kind:'weapon',finisher:true};
function render(t=0,q=1,visible=true){
  batch.reset();
  c.draw(batch,t,()=>visible,q);
  assert(batch.n<=16);
  for(let i=0;i<batch.n*24;i++)if(i%6<5)assert(Number.isFinite(batch.data[i]));
  return batch.n;
}
for(const skip of [{who:'hero'},{tick:true},{passive:true},{finisher:false},{kind:'hazard'}]){
  c.hit({...hit,...skip},0,'sword');
  assert.equal(render(),0);
}
c.hit(hit,0,'sword');
assert.equal(render(),13);
const x=batch.data[0];
c.hit({...hit,x:9},0,'sword');
assert.equal(render(),13);
assert.equal(batch.data[0],x);
assert.equal(render(.1,1,false),0);
assert.equal(render(.1,.5),8);
assert.equal(render(.3),0);
for(const kind of ['parry','evade','shatter','defeat']){
  c.reset();
  c.cue({kind,x:0,z:0,boss:true},1);
  c.hit(hit,1,'bow');
  assert.equal(render(1.1),kind==='defeat'?14:kind==='shatter'?15:13);
  if(kind==='defeat')assert.equal(render(1.7),14);
  assert.equal(render(2),0);
}
c.hit(hit,3,'wand');
c.reset();
assert.equal(render(3),0);
