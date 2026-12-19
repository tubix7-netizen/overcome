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
const distance=(p,q)=>Math.hypot(...p.slice(0,3).map((n,i)=>n-q[i]));
function cut(f,detail=true){
  reset();
  drawImpactLight(batch,f,detail);
  const tip=sprites.find(args=>args[4]==='spark4');
  drawMonsterImpact(batch,f,detail);
  const path=ribbons[0][0];
  assert.ok(distance(path.at(-1),tip)<.0001,'emissive point and top-layer edge diverged');
  return path;
}
for(const detail of [false,true]){
  for(const direction of [-1,1]){
    for(const radius of [.25,.4,.68]){
      const f={...hit,direction,edgeX:-radius*direction,targetBoss:radius>.5};
      const atStart=cut({...f,progress:0},detail);
      assert.ok(distance(atStart[0],atStart.at(-1))<.18,'hit stop already shows a full cut');
      const path=cut(f,detail),end=path.at(-1);
      assert.ok(end[0]*direction>0,'blade must travel through the struck edge');
      assert.ok(path.every(([x])=>Math.abs(x)<radius+.20),'cut extends too far outside body');
      const graze=cut({...f,edgeX:0,edgeZ:2-radius},detail);
      assert.ok(distance(graze[0],graze.at(-1))<distance(path[0],end)*.85);
      const moved=cut({...f,impactOwner:{x:.73,z:2.34,hurtRadius:radius}},detail);
      assert.ok(distance(moved.at(-1),[end[0]+.73,end[1],end[2]+.34])<1e-6);
    }
  }
}
// Project an entire sweep through the field camera. Even for strokes
// travelling toward the viewer the cut should cross the body silhouette.
batch.setCamera([.865,0,-.502],[-.339,.737,-.585],[.370,.676,.638]);
for(const direction of [-1,1])for(let i=0;i<24;i++){
  const a=i*Math.PI/12;
  const f={...hit,direction,edgeAngle:a,edgeX:-.4*Math.cos(a)*direction,edgeZ:2+.4*Math.sin(a)*direction};
  const path=cut(f);
  const offsets=path.map(([x,y,z])=>{
    const project=v=>x*v[0]+(y-hit.height)*v[1]+(z-hit.z)*v[2];
    return Math.hypot(project(batch.right),project(batch.up));
  });
  assert.ok(Math.min(...offsets)<.20,'sweep missed the visible torso');
  assert.ok(Math.max(...offsets)<.57,'sweep grew beyond the target');
}
batch.setCamera([1,0,0],[0,1,0],[0,0,1]);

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
