// Render the two passes separately. Compare geometry and light, never frame
// counts: an otherwise correct effect can still hide the enemy underneath.
import assert from 'node:assert/strict';
import {SpriteBatch} from '../sprite-batch.js';
import {drawImpactLight,drawMonsterImpact} from '../hit-vfx.js';
import {combatLights,drawFxSprites,resetCombatLights,resetFx,stepFx} from '../effects.js';

const batch=new SpriteBatch(),ribbons=[],sprites=[];
for(const [key,record] of [['ribbon',ribbons],['billboard',sprites]]){
  const emit=batch[key].bind(batch);
  batch[key]=(...args)=>{record.push(args);emit(...args)};
}
const reset=()=>{sprites.length=ribbons.length=0;batch.reset()};
const hit={type:'impact',side:'hero',impactStyle:'slash',x:0,z:2,edgeX:-.4,edgeZ:2,edgeAngle:0,
  height:.9,weight:.61,targetId:1,sweepId:4,duration:.36,weapon:'sword',progress:.19};
const many=Array.from({length:6},(_,targetId)=>({...hit,targetId}));
const apart=many.map((f,i)=>({...f,x:i*3,edgeX:i*3-.4}));
function halos(events){
  reset();resetFx();stepFx([],0,null,[],1);
  drawFxSprites(batch,events,0,null,[],null,true);
  return sprites.filter(a=>a[4]==='glow').map(a=>a[5]&255);
}
const isolated=halos([hit])[0];
const sum=a=>a.reduce((n,v)=>n+v,0);
const overlaps=halos(many);
assert.equal(overlaps.length,6);
assert.equal(overlaps[0],isolated);
assert.ok(sum(overlaps)<2.6*isolated,'overlapping halos bleach a pack');
assert.equal(halos(apart)[1],isolated,'distant hits retain their own light');
function energy(events){
  resetCombatLights();
  return sum(combatLights(events,null,0).map(l=>l.intensity));
}
assert.ok(energy(many)<2.3*energy([hit]));
assert.ok(energy(apart)>5.8*energy([hit]));

// An arrow that stopped must leave its flight path at the actual hit
// but never carry a full-strength trail through the embedded shaft.
const stopped={...hit,impactStyle:'pierce',weapon:'bow',edgeX:0,arrowMode:'stick',progress:0,
  shotId:1,shotType:'arrow',shotEnd:true,shotSpeed:20,shotFromX:0,shotFromZ:.5,
  shotX:0,shotZ:1.75,shotY:.9,contactAt:1};
for(const t of [1,1.10]){
  reset();stepFx([stopped],t,null,[],1);
  drawFxSprites(batch,[stopped],t,null,[],null,true);
  const trail=ribbons.find(r=>r[3]==='trail');
  if(t===1){
    assert.ok(trail[1].at(-1)<.15);
    assert.deepEqual(trail[0].at(-1).slice(0,3),[0,.9,2]);
  }else assert.equal(trail,undefined);
}
console.log('Body-sized nicks, synchronized highlights, crowd exposure and arrow termination passed.');
