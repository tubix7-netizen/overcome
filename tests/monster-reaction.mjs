// node tests/monster-reaction.mjs
import assert from 'node:assert/strict';
import {impactPose,posedEnemy} from '../enemy-motion.js';
import {drawModel} from '../models.js';
import {Rig,distance} from './motion-rig.mjs';

const actor={role:'shade',x:0,z:0,angle:0,hp:100,hitAngle:Math.PI/2,hitWeight:.8,
  windup:0,windDuration:.84,phase:.12,detail:'field',hitForm:'pierce',hitThrough:true};
const body=(t,options)=>({...actor,hitTime:Math.max(0,.17-t),squash:Math.max(0,1-3.3*t),...options});
const hit=(t,options)=>impactPose(body(t,options));

// At entry the chest leads. At exit the head follows through along the
// world-space line of travel, even if the creature has changed facing.
assert(hit(0).neckSide<hit(0).side*.36);
assert(hit(.07).neckSide>hit(.07).side);
assert(hit(.07).side>hit(.07,{hitThrough:false}).side*1.4);
assert(hit(0).compression<hit(0,{hitForm:'cleave'}).compression*.4);
assert(hit(.07,{hitForm:'fire'}).compression<hit(.07,{hitForm:'slash'}).compression);
assert(hit(.07,{hitForm:'frost'}).weight<hit(.07,{hitForm:'shock'}).weight);
assert(hit(0,{hitCritical:true}).weight>hit(0).weight);
const swing=hitDirection=>hit(.03,{hitAngle:0,hitForm:'slash',hitDirection}).twist;
assert(swing(1)>.1&&swing(-1)===-swing(1));
assert(hit(.07,{boss:true,cast:{}}).weight<hit(.07).weight*.55);
assert.equal(hit(.07,{reducedMotion:true}).twist,0);
assert.equal(hit(.07,{squash:.45-.07*3.3}).twist,0);
for(const hz of [30,60,120])for(let i=0;i<hz*.34;i++){
  const t=i/hz,angle=4*t-2;
  const aligned=hit(t),rotated=hit(t,{angle}),quiet=hit(t,{reducedMotion:true});
  assert(Math.abs(rotated.neckSide*Math.cos(angle)+rotated.neckDepth*Math.sin(angle)-aligned.neckSide)<1e-6);
  assert(quiet.side>=0&&quiet.neckSide===quiet.side);
  assert(Math.abs(aligned.neckSide)<1.35&&Math.abs(aligned.twist)<.26);
}
assert.deepEqual(hit(.31),impactPose(actor));

// Exercise the mesh sockets, including the dummy, field bow and stone arm.
class Sockets extends Rig{
  points=[];
  mesh(v){super.mesh(v);this.points.push(this.worldPoint(0,0,0))}
}
const travel=(a,b)=>Math.max(...a.points.map((point,i)=>distance(point,b.points[i])));
for(const role of ['shade','warden','seer','wisp','spring_archer','nicolas']){
  const target=Object.freeze(body(.07,{role,anchor:role==='shade',boss:role==='nicolas'}));
  function render(a){
    const g=new Sockets();
    drawModel(g,a,.21);
    assert.equal(g.stack.length,0);
    return g;
  }
  const rest=render({...target,hitTime:0,squash:0});
  const shaft=render({...target,hitThrough:false}),exit=render(target);
  assert(travel(exit,rest)>travel(shaft,rest),role);
  assert(travel(exit,shaft)>.03,role);
  assert.deepEqual(exit.points,render(target).points);
  assert.equal(posedEnemy(target).angle,target.angle);
}
console.log('Directional entry, exit, blade twist, spell responses and six monster rigs passed.');
