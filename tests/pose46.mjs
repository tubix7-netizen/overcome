import assert from 'node:assert/strict';
import {drawModel} from '../models.js';
import {impactOffset,impactPose,stepEnemyPose} from '../enemy-motion.js';
import {Rig,distance} from './motion-rig.mjs';

const actor={role:'shade',x:0,z:0,angle:0,hp:100,maxHp:100,phase:0,hitAngle:Math.PI,hitWeight:.6,
  hitDirection:1,hitSide:.95,hitForm:'slash',hitDirect:true};
function at(seconds,extra={}){
  return {...actor,hit:Math.max(0,1-seconds/.17),squash:Math.max(0,1-seconds*3.3),...extra};
}
const pose=(t,extra)=>impactPose(at(t,extra));
const mirror={hitDirection:-1,hitSide:-.95};
for(const time of [0,.032,.067,.12,.17,.2,.24]){
  const a=pose(time),b=pose(time,mirror);
  for(const property of ['side','twist','tilt','shoulder'])assert.ok(Math.abs(a[property]+b[property])<1e-6,property);
  assert.ok(Math.abs(a.depth-b.depth)<1e-6);
}
assert.ok(pose(0).shoulder>.50&&pose(.12).shoulder<0,'cut transfers across the shoulders');
assert.ok(pose(0).twist>0&&pose(.12).twist<0,'sweep follows the blade');
assert.ok(pose(.09).drag>pose(0).drag&&pose(.15).catch>pose(.09).catch,'arm trails before the knees catch');
assert.ok(pose(.15,{hitForm:'cleave'}).sink>pose(.15,{hitForm:'pierce'}).sink*2);
assert.ok(pose(0,{hitForm:'pierce',hitSide:0}).brace>.5,'center hit loads both arms');
for(const masked of [{reducedMotion:true},{hitDirect:false},{fall:1},{role:'hero'},{ally:true}]){
  const a=pose(.12,masked);
  assert.equal(a.drag+a.catch+a.brace,0);
}
assert.ok(pose(.12,{cast:{},boss:true}).drag<pose(.12).drag*.12);

// The visual rig must not start a backwards run when a blow pushes a
// walking enemy towards its rear. Rush attacks still use the true stride.
function reverse(dash){
  const a=at(0,{move:1,dash,phase:.36});
  stepEnemyPose(a,1/60);
  a.z-=.16;
  stepEnemyPose(a,1/60);
  return a.bodyPose;
}
assert.ok(Math.abs(reverse(0).phase-.36)<1e-6);
assert.ok(reverse(1).phase<.36);

// Measure the real transforms in both the normal and field rigs. Even
// after the flash has expired, there is a grounded recovery to see.
class Landmarks extends Rig{
  points=[];
  mesh(v){
    super.mesh(v);
    this.points.push(this.worldPoint(0,0,0));
  }
}
function sample(actor){
  const rig=new Landmarks();
  drawModel(rig,Object.freeze(actor),.10);
  assert.equal(rig.stack.length,0);
  return rig.points;
}
for(const role of ['shade','opening_archer','bell_keeper','warden','wisp']){
  for(const detail of ['field',undefined]){
    const props={role,detail},baseline=sample(at(.31,props));
    const yMin=role==='shade'?.45:role==='wisp'?.15:.8;
    for(const seconds of [0,.066,.13,.18,.22,.31]){
      const a=at(seconds,props),after=sample(a);
      const delta=[0,0,0];
      let count=0;
      for(const [i,p] of baseline.entries()){
        if(p[1]<.15)assert.ok(distance(p,after[i])<.06,role+' foot plant');
        if(p[1]>yMin){
          count++;
          delta.forEach((_,j)=>delta[j]+=after[i][j]-p[j]);
        }
      }
      const center=delta.map(v=>v/count);
      if(seconds===.18)assert.ok(distance(center,[0,0,0])>.067,role+' lost the recovery');
      if(seconds===.31)assert.deepEqual(after,sample({...props,x:0,z:0,angle:0,hp:100,phase:0}));
      assert.ok(distance(center,Object.values(impactOffset(a)))<.12,role+' detached impact');
    }
  }
}
console.log('Recoil transfer, planted stance, swing direction and post-flash recovery verified in both rig detail levels.');
