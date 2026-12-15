import assert from 'node:assert/strict';
import {createClash} from '../clash.js';
import {SpriteBatch} from '../sprite-batch.js';
import {combatLights,resetCombatLights} from '../effects.js';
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
assert.equal(render(),6);
const x=batch.data[0];
c.hit({...hit,x:9},0,'sword');
assert.equal(render(),6);
assert.equal(batch.data[0],x);
assert.equal(render(.1,1,false),0);
assert.equal(render(.1,.5),4);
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

// The centre belongs to the painted hit, including in the first frame.
for(const weapon of ['sword','greatsword','bow','scales','wand']){
  const bow=weapon==='bow';
  for(const finisher of [false,true]){
    c.reset();
    c.hit({...hit,finisher,critical:true},0,weapon);
    for(const t of [0,.04,.1,.17]){
      assert.equal(render(t),bow?4:6);
      for(let i=0;i<batch.n*24;i+=6){
        const radius=Math.hypot(batch.data[i],batch.data[i+1]-.93);
        assert(radius>.25&&radius<(bow?.70:1.16));
      }
      assert.equal(render(t,.5),bow?2:4);
    }
  }
}

const body={type:'impact',side:'hero',x:0,z:1,targetId:2,weight:1,progress:0};
function contact(f){
  resetCombatLights();
  const lights=combatLights([body,f],null,0);
  assert.equal(lights.length,1);
  const [peak]=lights;
  const [tail]=combatLights([{...f,progress:.32}],null,.1);
  assert((tail?.intensity||0)<peak.intensity*.5);
  assert.equal(combatLights([],null,.2).length,0);
  return peak;
}
const plain=contact(body),heavy=contact({...body,finisher:true});
const pierce=contact({...body,critical:true,weapon:'bow'});
assert(plain.intensity>0&&plain.intensity<pierce.intensity);
assert(pierce.intensity<heavy.intensity&&heavy.intensity<.30);
assert(pierce.radius<heavy.radius&&pierce.radius<1.7);
resetCombatLights();
const [hurt]=combatLights([{...body,side:'enemy',heroHit:true}],null,0);
assert(hurt.intensity>heavy.intensity);
resetCombatLights();
combatLights([body],null,0);
assert.equal(combatLights([body],{reducedMotion:true},1/60).length,0);
