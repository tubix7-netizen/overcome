// node tests/magic-timing.mjs
import assert from 'node:assert/strict';
import {drawSkillFx} from '../skill-fx.js';
import {SpriteBatch} from '../sprite-batch.js';

const batch=new SpriteBatch(64);
function frame(kit,progress,clock=0,reduced=false){
  batch.reset();
  drawSkillFx(batch,{type:kit==='orb'?undefined:'kit',kit,progress,x:1,z:2,toX:4,toZ:3,radius:1.5},clock,reduced);
  assert(batch.n<batch.limit);
  for(let j=0;j<batch.n*24;j+=6)assert(batch.data.slice(j,j+3).every(Number.isFinite));
  return batch.words.slice(0,batch.n*24);
}

// Redrawing a strike during hit stop must neither reroll the path nor
// advance the orb when the app's wall clock keeps ticking.
const saved=Math.random;
try{
  Math.random=()=>assert.fail('drawing a bolt should not roll the combat RNG');
  for(const kit of ['thunder','orb','bolt','crack']){
    assert.deepEqual(frame(kit,.15),frame(kit,.15,75),kit);
    assert.notDeepEqual(frame(kit,.15),frame(kit,.45),kit);
  }
  assert.deepEqual(frame('orb',.25,10,true),frame('orb',.75,11,true));
}finally{Math.random=saved}

// The white core gives way to a narrower residual arc or a floor mark.
for(const kit of ['bolt','beam','thunder']){
  const hot=frame(kit,.08),cool=frame(kit,.4);
  assert(hot.length>cool.length&&cool.length>0,kit);
}
const flight=frame('emberFall',.5);
assert.equal(flight.length,3*24);
// Quad 0 is the seal, 1 the orb, 2 the tail. Its leading edge must meet
// the orb exactly instead of pointing back toward the source.
const position=new Float32Array(flight.buffer);
for(let i=0;i<3;i++){
  const orb=(position[24+i]+position[36+i])*.5;
  const head=(position[54+i]+position[60+i])*.5;
  assert(Math.abs(head-orb)<1e-5);
}
for(const p of [.70,.75,.93])assert.equal(frame('emberFall',p).length,24,'only the floor mark remains');
console.log('Stable lightning, orb motion, beam handoff and falling ember contact passed.');
