import assert from 'node:assert/strict';
import {impactPose,impactOffset,posedEnemy} from '../enemy-motion.js';
import {createImpactResponse} from '../battle-feel.js';
import {drawModel} from '../models.js';
import {Rig,distance,practice} from './motion-rig.mjs';

const base={role:'shade',x:0,z:0,angle:0,hp:100,maxHp:100,phase:0,modelScale:1};
const strike={hit:1,hitTime:.17,hitForm:'slash',hitAngle:Math.PI/2,hitSide:.6,hitWeight:.55,
  hitDirection:1,hitDirect:true,squash:1};
const pose=(overrides={},age=0)=>impactPose({...base,...strike,hit:1-age,squash:1-3.3*.17*age,...overrides});
const first=pose();
assert(first.side>.55&&first.compression>.70);
assert(first.neckSide<first.side*.5);
assert(pose({},.42).neckSide>pose({},.42).side);
assert(first.depth<0&&pose({hitDirection:-1}).depth>0);
assert(pose({hitForm:'cleave'}).compression>first.compression);
assert(pose({hitForm:'pierce'}).compression<first.compression*.5);
assert(pose({hitForm:'pierce',hitThrough:true},.49).shoulder<0);
assert(pose({hitForm:'pierce'},.49).shoulder>0);
assert(pose({hitSide:-.6}).shoulder<0);
assert(pose({hitForm:'fire'},.46).sink<0);
assert(pose({hitForm:'cleave'},.46).sink>0);
assert(pose({hitForm:'frost'},.46).side<pose({},.46).side);
assert(pose({hitDirect:false}).weight<first.weight*.2);
assert(pose({reducedMotion:true}).weight<first.weight/3);
assert.equal(pose({reducedMotion:true}).shoulder,0);
assert.equal(pose({hit:0,squash:0}).weight,0); // a burn can reset hitTime only
assert.equal(pose({fall:1}).weight,0);
assert.deepEqual(impactOffset(base),{x:0,y:0,z:0});
const underAttack=Object.freeze({...base,...strike,role:'warden',boss:true,windup:.81,
  cast:{beat:{kind:'guard'}},bodyPose:{heading:-.67,wind:.81}});
const braced=posedEnemy(underAttack);
assert(braced.reaction.weight<first.weight*.5);
assert.deepEqual(braced.opponent,posedEnemy({...underAttack,hit:0,hitTime:0,squash:0}).opponent);
assert.deepEqual(impactOffset(underAttack),impactOffset(braced));

// Track actual transformed meshes. Detached flashes cannot satisfy these
// checks. The upper body must recoil immediately and settle over its feet.
class Probe extends Rig {
  points=[];
  mesh(v){
    super.mesh(v);
    this.points.push(this.worldPoint(0,0,0));
  }
}
function rig(actor){
  const g=new Probe();
  drawModel(g,Object.freeze(actor),0);
  assert.equal(g.stack.length,0);
  return g;
}
for(const role of ['shade','wisp','warden','seer','bell_keeper','nicolas','dragon','serpent','sin','congregation']){
  const boss=['nicolas','dragon','serpent','sin','congregation'].includes(role);
  const actor={...base,role,boss},struck={...actor,...strike};
  const before=rig(actor),after=rig(struck);
  assert.deepEqual(after.points,rig(struck).points); // same held frame
  const height=role==='shade'?.52:role==='wisp'?.20:.84;
  const upper=before.points.flatMap((p,i)=>p[1]>height?[p.map((v,j)=>after.points[i][j]-v)]:[]);
  const mean=[0,1,2].map(j=>upper.reduce((sum,p)=>sum+p[j],0)/upper.length);
  assert(mean[0]>(boss?.02:.09)&&mean[1]<-.02,role+' contact');
  assert(distance(mean,Object.values(impactOffset(struck)))<.10,role+' mark follows body');
  before.points.forEach((p,i)=>{
    if(p[1]<.15)assert(distance(p,after.points[i])<.06,role+' planted');
  });
  before.feet.forEach((p,i)=>assert(distance(p,after.feet[i])<.04,role+' boot'));
  assert.deepEqual(before.points,rig({...struck,hit:0,hitTime:0,squash:0}).points);
}
for(const angle of [0,.75,Math.PI/2,Math.PI]){
  const a={...base,...strike,angle,hitForm:'pierce',role:'wisp',modelScale:1.7};
  const p=impactOffset(a);
  assert(p.x>.18&&Math.abs(p.z)<1e-7);
}

// The first visible pose must arrive on the same update that drains HP.
for(const fps of [30,60,120]){
  const pinch={};
  for(const weapon of ['sword','greatsword','bow','wand','scales']){
    const {sim,hero}=practice(weapon);
    hero.critChance=0;
    const foe=sim.actors[1],hp=foe.hp;
    sim.attackDown();sim.attackUp();
    for(let i=0;i<fps&&foe.hp===hp;i++){
      assert.equal(posedEnemy(foe).reaction.weight,0);
      sim.update(1/fps);
    }
    assert(foe.hp<hp&&foe.hit===1&&foe.hitDirect,weapon+' at '+fps);
    const hit=posedEnemy(foe).reaction;
    assert(hit.weight>.4&&hit.compression>.20);
    pinch[weapon]=hit.compression;
  }
  assert(pinch.greatsword>pinch.sword&&pinch.sword>pinch.bow);
}

// One accent per sweep, preserving the user's pause and motion settings.
const hold=(impactForm,stop=100)=>{
  const feel=createImpactResponse({stop,shake:0});
  const h={who:'enemy',kind:'weapon',weight:.5,sweepId:21,impactForm};
  feel.hit(h,1);
  const duration=feel.pause;
  feel.consume(.1,.1);
  feel.hit(h,1.3);
  assert.equal(feel.pause,0);
  feel.hit({...h,sweepId:22},1.6);
  assert.equal(feel.consume(.016,.016,true),.016);
  assert.equal(feel.pause,0);
  return duration;
};
assert(hold('cleave')>hold('slash')&&hold('slash')>hold('pierce'));
assert.equal(hold('slash',0),0);
console.log('45 directional impacts, rig, body marks and hit pauses passed');
