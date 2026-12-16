// node tests/impact-ground.mjs
import assert from 'node:assert/strict';
import {drawFxSprites,resetFx,stepFx} from '../effects.js';
import {SpriteBatch} from '../sprite-batch.js';

const sb=new SpriteBatch(80);
sb.setCamera([.865,0,-.502],[-.34,.737,-.585],[.37,.676,.638]);
const hit={type:'impact',side:'hero',impactForm:'cleave',impactStyle:'slash',heavyHit:true,
  progress:.25,duration:.39,angle:1.63,targetId:1,impactSeed:.21,x:1.5,z:1.5,height:.95};
function frame(events,quality=1,reducedMotion=false,inView){
  const h={reducedMotion,hp:0,role:'hero',x:0,z:0,weapon:'greatsword'};
  resetFx();stepFx(events,.13,h,[],quality);
  sb.reset();drawFxSprites(sb,events,.13,h,[],inView,true);
  const xyz=[];
  for(let i=0;i<24*sb.n;i+=6)xyz.push(...sb.data.subarray(i,i+3));
  assert(xyz.every(Number.isFinite));
  return xyz;
}
const quiet=frame([]),one=frame([hit]);
assert(one.length>quiet.length&&one.length-quiet.length<=26*12);
assert.deepEqual(frame([hit]),one);
assert.notDeepEqual(frame([{...hit,angle:0}]),one);
assert.deepEqual(frame([hit],.5),quiet);
assert.deepEqual(frame([hit],1,true),quiet);
assert.deepEqual(frame([hit],1,false,()=>false),quiet);
for(const options of [{progress:0},{progress:1},{tick:true},{periodicHit:true},{impactBaseY:1}]){
  assert.deepEqual(frame([{...hit,...options}]),quiet);
}
const crowd=Array.from({length:20},(_,targetId)=>({...hit,x:targetId,targetId}));
assert.deepEqual(frame(crowd),frame(crowd.slice(-2)));
console.log('Ground fragments follow strike direction, freeze, budget, motion and visibility limits passed.');
