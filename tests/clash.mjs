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
for(const kind of ['parry','evade','shatter','defeat']){
  c.reset();
  c.cue({kind,x:0,z:0,boss:true},1);
  assert.equal(render(1.1),kind==='defeat'?14:kind==='shatter'?15:13);
  if(kind==='defeat')assert.equal(render(1.7),14);
  assert.equal(render(2),0);
}
c.cue({kind:'parry',x:0,z:0},3);c.reset();assert.equal(render(3),0);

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
