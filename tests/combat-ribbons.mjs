// node tests/combat-ribbons.mjs
import assert from 'node:assert/strict';
import {SpriteBatch} from '../sprite-batch.js';
import {resetFx,stepFx,drawFxSprites,drawFx,resetCombatLights,combatLights} from '../effects.js';
import {drawEnemyStatus,drawMonsterImpact} from '../hit-vfx.js';
import {drawAfterimages,stepAfterimages,resetAfterimages,holdGhost} from '../afterimage.js';
const sb=new SpriteBatch();
sb.setCamera([.865,0,-.502],[-.34,.737,-.585],[.37,.676,.638]);
const hero=weapon=>({x:0,z:0,angle:.35,role:'hero',hp:200,weapon});
function frame(){
  assert(sb.n<sb.limit);
  for(let i=0;i<sb.n*24;i+=6)
    for(let j=0;j<5;j++)assert(Number.isFinite(sb.data[i+j]));
  return Buffer.from(sb.words.slice(0,24*sb.n).buffer);
}
function tick(h,time,events=[],quality=1){
  stepFx(events,time,h,[h],quality);
  sb.reset();drawFxSprites(sb,events,time,h,[h]);return frame();
}
const w=['sword','greatsword','bow','scales','wand'];
const looks=new Set(),wakes=new Set();
const base={type:'impact',side:'hero',angle:.85,progress:.17,weight:.92,height:1,x:0,z:0,impactStyle:'slash',targetId:3};
for(const [i,weapon] of w.entries()){
  const f={...base,weapon,impactStyle:['slash','slash','pierce','shock','spirit'][i]};
  const h=hero(weapon);
  resetFx();const plain=tick(h,.1,[f]);
  assert(sb.n<29&&sb.n>=7);
  looks.add(plain.toString('base64'));
  // Same target, same frame. A damage-over-time tick cannot mask a strike.
  assert.deepEqual(tick(h,.1,[{...f,tick:true,critical:true,charge:3,progress:0},f]),plain);
  const crit=tick(h,.1,[{...f,critical:true}]);
  assert(crit.length>plain.length&&sb.n<=35);
  assert(tick({...h,reducedMotion:true},.1,[{...f,critical:true}]).length<plain.length);
  for(const rate of [30,60,120]){
    resetFx();tick(h,0);
    h.dash=1;
    let view;
    for(let j=1;j<=Math.round(rate*.15);j++){
      h.x=j*14/rate;h.z=Math.min(.31,h.x*.5);
      view=tick(h,j/rate);
      assert(sb.n<=70);
    }
    assert(view.length>0);
    if(rate===60)wakes.add(view.toString('base64'));
    const time=Math.round(rate*.15)/rate;
    assert.deepEqual(tick(h,time),view,'paused dash should not change');
    h.x=150;
    assert.equal(tick(h,time+.03).length,0,'warp must clear the wake');
    h.x=0;h.z=0;h.dash=0;
  }
  resetFx();h.reducedMotion=true;tick(h,.3);
  h.dash=.58;h.x=.32;
  assert.equal(tick(h,.33).length,0);delete h.reducedMotion;
  if(i>=2){
    const shot={shot:true,type:i===2?'arrow':'bolt',id:5,x:0,z:0,angle:Math.PI/2,charge:2,side:'hero',weapon};
    resetFx();
    for(let k=0;k<12;k++){shot.x=k*.21;tick(h,k/60,[shot])}
    assert(sb.n>12&&sb.n<=60);
    const first=frame();
    // An interrupted room must not leave a flight trail behind.
    resetFx();
    tick(h,.07,[shot]);assert(frame().length<first.length);
  }
}
assert.equal(looks.size,5);assert.equal(wakes.size,5);
const crowd=Array.from({length:100},(_,id)=>({...base,x:id,critical:true,targetId:id}));
const many=tick(hero('greatsword'),1,crowd);assert(sb.n<660);
assert(tick(hero('greatsword'),1,crowd,.5).length<many.length);
for(const angle of [0,1.5,Math.PI,4.7]){
  for(const direction of [-1,1])for(const progress of [0,.1,.3,.53,.77,.8]){
    sb.reset();drawMonsterImpact(sb,{...base,angle,direction,progress,guarded:true,critical:true},true);
    assert.equal(frame().length>0,progress<.79);
  }
}
const guard={hp:100,role:'warden',x:1,z:1,boss:true,poiseBreakUntil:1.65};
for(const reduced of [true,false]){
  sb.reset();drawEnemyStatus(sb,[guard],.12,.12,null,reduced);
  assert(frame().length>0);
  sb.reset();drawEnemyStatus(sb,[guard],1.65,1.65,null,reduced);assert.equal(sb.n,0);
}
// A decoy represents an active skill even when decorative ghosts are hidden.
const a=hero('sword');resetAfterimages();
stepAfterimages(.1,a);a.dash=.8;stepAfterimages(.16,a);
holdGhost(a,.17,'#feddb7',1.1,.8);
a.reducedMotion=true;stepAfterimages(.25,a);
let copies=0;
drawAfterimages({ghost:info=>{assert(info.skill);copies++}},()=>{});assert.equal(copies,1);
resetCombatLights();assert.equal(combatLights([base],a,1).length,0);
const labels=[false,true,false].map((critical,i)=>({type:'text',text:['25','22','90'][i],x:1,z:2,progress:.06,critical,heavy:i===2,healthHeight:3.47,target:3}));
function anchors(events){
  let open=false;const result=[];
  const g={tri(){},mesh(){},rotateZ(){},push(){open=true},pop(){},rotateY(){},rotateX(){},scale(){},
    translate(...p){if(open)result.push(p);open=false}};
  drawFx(g,events);
  return result;
}
const placed=anchors(labels);
assert(placed.every(p=>p[1]>3.47));
assert.equal(new Set(placed.map(p=>p.join('|'))).size,3);
assert.deepEqual(anchors(labels.slice(1)),placed.slice(1));
console.log('Contact silhouettes, dash at 30/60/120 Hz, 100-target burst cap, projectile wakes, poise, reduced motion and damage lanes passed.');
