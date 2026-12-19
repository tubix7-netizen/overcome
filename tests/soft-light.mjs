// node tests/soft-light.mjs
import assert from 'node:assert/strict';
import {softwareDisplay} from '../flow-display.js';
import {packColor} from '../sprite-batch.js';
import {stepAfterimages,drawAfterimages,resetAfterimages} from '../afterimage.js';

let image;
const canvas={clientWidth:275,clientHeight:153,style:{},getContext(){
  return {canvas,createImageData:(width,height)=>({width,height,data:new Uint8ClampedArray(width*height*4)}),
    putImageData(img){image=img}};
}};
const display=softwareDisplay(canvas);
const floor=g=>g.box(0,-.1,0,30,.2,30,'#474b52');
const cam={x:0,y:0,z:0,size:8};
function frame(extra={},settings={},actors=()=>{}){
  display.render({...cam,...settings},1,floor,actors,null,null,extra);
  return image.data.slice();
}
function at(data,x,y,c=0){
  return data[(image.width*y+x)*4+c];
}
const base=frame(),x=137,y=76;
const light={x:0,y:.5,z:0,radius:2,color:'#ff560c',intensity:1};
const cast=frame({},{effectLights:[light]});
assert.ok(at(cast,x,y)-at(base,x,y)>40);
assert.ok(at(cast,x,y,2)-at(base,x,y,2)<10);
assert.equal(at(cast,x+44,y),at(base,x+44,y));
const block=g=>g.box(1.74,3.18,3,2,2,2,'#4a4e51');
const occluded=frame({},{effectLights:[light]},block);
assert.equal(at(occluded,x,y),at(frame({}, {},block),x,y));
// Real atlas emission has a halo outside the quad. No bloom on opaque
// sprites or high-priority warning outlines.
const orb=b=>b.billboard(0,0,0,.75,'orb',packColor(.22,1.85,1.66));
const plain=frame({sprites:orb}),lit=frame({sprites:orb,bloom:true});
const quiet=frame({sprites:orb,bloom:true},{reducedMotion:true});
assert.equal(at(plain,x+8,y,1),at(base,x+8,y,1));
assert.ok(at(lit,x+8,y,1)>at(plain,x+8,y,1));
assert.ok(at(quiet,x+8,y,1)<at(lit,x+8,y,1));
assert.equal(at(lit,x+30,y,1),at(base,x+30,y,1));
assert.deepEqual(frame({prioritySprites:orb,bloom:true}),plain);
const smoke=b=>b.billboard(0,0,0,1.6,'smoke',packColor(.64,.53,.41,.9));
assert.deepEqual(frame({sprites:smoke,bloom:true}),frame({sprites:smoke}));
assert.deepEqual(frame({sprites:()=>{},bloom:true}),base);
// Confirm cached pose and its expiration use the actual movement samples.
const actor={x:0,z:0,role:'hero',hp:100,dash:1,weapon:'bow'};
resetAfterimages();stepAfterimages(0,actor);
actor.dash=0;actor.x=2;stepAfterimages(.09,actor);
let copies=0;
const ghosts=b=>drawAfterimages(b,(g,a)=>{copies++;g.box(a.x,.8,a.z,.6,1.6,.55,'#fff')});
const echo=frame({ghosts});
assert.ok(at(echo,x,y-10,1)>at(base,x,y-10,1));
assert.deepEqual(frame({ghosts}),echo);
assert.equal(copies,1);
assert.deepEqual(frame({ghosts},{reducedMotion:true}),base);
stepAfterimages(.3,actor);
assert.deepEqual(frame({ghosts}),base);
console.log('Software lighting passed: local spill, occlusion, motion-safe glow, priority outlines and real dash afterimages.');

// Each cinematic uses a different camera basis. They deliberately omit
// optional render arguments used by the battlefield.
import {renderIntro} from '../cinema.js';
import {renderThirdBell} from '../third-bell.js';
import {renderEnding} from '../ending.js';
import {makeWorld} from '../world.js';
display.render({direction:[1,0,0]},'side',null,null);
assert.equal(display.project(0,0,0).x,image.width/2);
assert.ok(display.project(0,0,1).x<image.width/2);
const village=makeWorld({kind:'village'});
for(const t of [.2,.7,8.5,16,25,25.03])renderIntro(display,t,village);
renderThirdBell(display,3,false);
renderEnding(display,2,{weapon:'sword'});
renderEnding(display,10,{weapon:'sword'});
assert.deepEqual(frame(),base);
console.log('Software camera passed: sparse camera, moving prologue, village, bell, ending and return to combat.');
