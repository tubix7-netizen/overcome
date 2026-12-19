import assert from 'node:assert/strict';
import {impactOffset,impactPose,posedEnemy} from '../enemy-motion.js';
import {drawModel} from '../models.js';
import {createFight} from '../fight.js';
import {Rig,distance} from './motion-rig.mjs';

const actor={role:'shade',x:0,z:0,angle:0,hp:100,phase:0,hitAngle:Math.PI/2,
  hitDirection:1,hitWeight:.6,hitSide:.95,hitForm:'slash',hitDirect:true};
const at=(t,extra)=>Object.freeze({...actor,hit:Math.max(0,1-t/.17),squash:Math.max(0,1-t*3.3),...extra});
const pose=(t,extra)=>impactPose(at(t,extra));
const heavy={hitHeavy:true,hitForm:'cleave'};
const first=pose(0);
assert.ok(first.side>1&&first.neckSide<first.side*.5);
assert.ok(first.side<pose(0,{hitCritical:true}).side&&pose(0,{hitCritical:true}).side<pose(0,heavy).side);
assert.ok(pose(.13,heavy).sink>pose(.13).sink*2);
assert.ok(pose(.21,{hitForm:'pierce'}).side<0&&pose(.21).side>0);
assert.ok(pose(.24).side<0&&pose(.24,{hitForm:'frost'}).side>=0);
assert.ok(pose(.24,{hp:0}).side>=0);
assert.ok(pose(0,{hp:0}).side>pose(0,heavy).side);
assert.equal(pose(0,{hp:0,fall:1}).side,0);
assert.ok(pose(0,{reducedMotion:true}).side<first.side*.2);
assert.ok(pose(0,{hitDirect:false}).side<first.side*.1);
assert.ok(pose(.24,{reducedMotion:true}).side===0);

// Capture transformed mesh centres. Verify both the flinch and the contact
// point, including the first held pose and the return through neutral.
class Points extends Rig{
  points=[];
  mesh(v){super.mesh(v);this.points.push(this.worldPoint(0,0,0))}
}
function sample(a){
  const rig=new Points();
  drawModel(rig,a,.10);
  assert.equal(rig.stack.length,0);
  return rig;
}
// First-frame displacement in world units on 7df2639 for the same direct cut.
for(const [role,prior] of [['shade',.182],['wisp',.210],['opening_archer',.252],['warden',.171]]){
  const props={role,hitAngle:Math.PI};
  const before=sample(at(.31,props));
  const yMin=role==='shade'?.45:role==='wisp'?.15:.8;
  const upper=before.points.map((p,i)=>p[1]>yMin?i:-1).filter(i=>i>=0);
  for(const strike of [{},{...heavy,hitWeight:1},{hitAngle:0,hitForm:'force',hitWeight:1}]){
    for(const seconds of [0,.066,.13,.18,.24,.31]){
      const a=at(seconds,{...props,...strike}),after=sample(a);
      const delta=[0,1,2].map(k=>upper.reduce((sum,i)=>sum+after.points[i][k]-before.points[i][k],0)/upper.length);
      if(seconds===0&&a.hitForm==='slash')assert.ok(Math.hypot(...delta)>prior*1.38,role+' contact');
      for(const [i,p] of before.points.entries())if(p[1]<.15)
        assert.ok(distance(p,after.points[i])<.06,role+' foot slipped');
      assert.ok(distance(delta,Object.values(impactOffset(a)))<.13,role+' detached mark');
      if(seconds===.31)assert.deepEqual(after.points,before.points);
    }
  }
}

const boss={role:'warden',boss:true};
const warning={...boss,cast:{beat:{kind:'guard'},signature:true},windup:.8};
assert.ok(pose(.13,{...boss,hitBreak:true}).sink>pose(.13,boss).sink*3);
assert.deepEqual(pose(.13,warning),pose(.13,{...warning,hitBreak:true}));
assert.deepEqual(posedEnemy(at(0,warning)).opponent,posedEnemy(at(.31,warning)).opponent);

// The ordinary hit immediately after breaking a boss's poise must not
// re-trigger the break animation or extend its vulnerability.
const sim=createFight({hero:{x:0,z:0,weapon:'sword',critChance:0},training:true,kind:'normal',
  room:{canWalk:()=>true,bellStage:{waves:[['nicolas']]}}});
function step(n){for(let i=0;i<n;i++)sim.update(1/60)}
step(25);
const enemy=sim.actors[1];
Object.assign(enemy,{angle:Math.PI,hp:1200,maxHp:1200,recover:12,speed:.42,poise:99,poiseUntil:5});
function hit(){
  Object.assign(enemy,{x:0,z:2.1,vx:0,vz:0});
  const before=enemy.hp;
  assert.ok(sim.attackDown()&&sim.attackUp());
  for(let i=0;i<32&&enemy.hp===before;i++)step(1);
  assert.ok(enemy.hp<before);
}
hit();
assert.equal(enemy.hitBreak,true);
const deadline=enemy.poiseBreakUntil;
assert.ok(deadline>sim.elapsed);
step(16);
assert.ok(posedEnemy(enemy).opponent.buckle>.93);
assert.equal(posedEnemy({...enemy,reducedMotion:true}).opponent.buckle,0);
assert.equal(posedEnemy({...enemy,cast:warning.cast}).opponent.buckle,0);
hit();
assert.equal(enemy.hitBreak,false);
assert.equal(enemy.poiseBreakUntil,deadline);
step(25);
assert.ok(impactOffset(enemy).y<-.13,'the next hit stays on the lowered chest');
while(sim.elapsed<deadline-.10)step(1);
assert.ok(posedEnemy(enemy).opponent.buckle<.5);
step(7);
assert.equal(posedEnemy(enemy).opponent.buckle,0);
console.log('Stronger direct hits, planted feet, attached marks, gentle recovery and distinct poise breaks passed.');
