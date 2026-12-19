// node tests/impact45.mjs
import assert from 'node:assert/strict';
import {drawFx,drawFxSprites,stepFx,resetFx,drawContacts,combatLights,resetCombatLights,captureBladePose} from '../effects.js';
import {drawMonsterImpact,drawImpactLight,impactPoint} from '../hit-vfx.js';
import {impactOffset} from '../enemy-motion.js';
import {strokeShape} from '../fx-shape.js';
import {SpriteBatch} from '../sprite-batch.js';

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} != ${b}`);
const batch=new SpriteBatch(),ribbons=[],sprites=[],bands=[];
for(const [name,items] of [['ribbon',ribbons],['billboard',sprites],['band',bands]]){
  const draw=batch[name].bind(batch);
  batch[name]=(...args)=>{items.push(args);return draw(...args)};
}
function clear(){batch.reset();ribbons.length=sprites.length=bands.length=0}
function check(){
  assert.ok(batch.n>0&&batch.n<batch.limit);
  for(let i=0;i<batch.n*24;i+=6)
    for(let j=0;j<5;j++)assert.ok(Number.isFinite(batch.data[i+j]));
}
const heroShot={type:'arrow',shot:true,id:84,x:1.2,z:2,angle:Math.PI/2,side:'hero',weapon:'bow',radius:.24};
const base={type:'impact',x:2.5,z:2,edgeX:2,edgeZ:2,height:.96,angle:Math.PI/2,
  side:'hero',progress:0,duration:.25,targetId:3,weight:.55,contactAt:0,impactStyle:'pierce',weapon:'bow'};
const shot={...base,arrowMode:'stick',shotId:84,shotX:1.76,shotZ:2,shotY:.96,shotSpeed:20,
  shotFromX:.7,shotFromZ:2,shotFromY:.96,shotColor:'#99e2ee',shotType:'arrow',shotEnd:true};
const bolt={...shot,shotType:'bolt',arrowMode:undefined,weapon:'scales',impactStyle:'shock'};
function render(events,t,quality,pose){
  clear();
  stepFx(events,t,null,[],quality);
  pose?.();
  drawFxSprites(batch,events,t,null,[],()=>true,true);
  drawContacts(batch,events,null);
  check();
}
for(const quality of [1,.45]){
  for(const hit of [shot,bolt]){
    resetFx();resetCombatLights();
    // A point-blank hit launches and lands between two renders, at t=0.
    render([hit],0,quality);
    const trails=()=>ribbons.filter(a=>a[3]==='trail');
    assert.equal(trails().length,1);
    assert.deepEqual(trails()[0][0].at(-1).slice(0,3),[2,.96,2]);
    assert.equal(sprites.filter(s=>s[4]==='glow').length,1);
    const n=batch.n;
    render([hit],0,quality);
    assert.equal(batch.n,n,'a hit stop cannot add another projectile or explosion');
    resetFx();
    const live={...heroShot,type:hit.shotType,weapon:hit.weapon};
    render([live],0,quality);
    combatLights([live],null,0);
    const landed={...hit,contactAt:.04};
    render([landed],.04,quality);
    assert.deepEqual(trails()[0][0].at(-1).slice(0,3),[2,.96,2]);
    const lights=combatLights([landed],null,.04);
    assert.equal(lights.length,1,'no lingering light at the previous projectile position');
    near(lights[0].x,2);
  }
  const through={...shot,shotEnd:false,arrowMode:'through'};
  // The far side is one world unit from entry, at 20 units/second.
  for(const progress of [.18,.22]){
    clear();
    const hit={...through,progress};
    drawImpactLight(batch,hit,quality>.5);
    const spark=sprites.find(a=>a[4]==='spark4');
    if(progress<.2)assert.ok(!spark);else near(spark[0],3);
    drawMonsterImpact(batch,hit,quality>.5);
    check();
  }
  const swing={type:'slash',side:'hero',angle:0,weapon:'sword',sweepId:9,sweep:2.6,blade:true,weight:.55,
    x:0,z:0,radius:3,combo:1,progress:.16,duration:.32};
  const cut={...base,weapon:'sword',impactStyle:'slash',sweepId:9,edgeAngle:0,edgeX:0,edgeZ:2};
  for(const direction of [-1,1]){
    resetFx();
    render([swing,{...cut,direction}],.1,quality,()=>{
      captureBladePose({worldPoint:(x,y,z)=>[x,.96,z]},{attackStage:'strike'},0,1,1.42);
    });
    assert.ok(ribbons.some(([pts,,,kind])=>kind==='trail'&&pts[0][2]===1.42&&pts.at(-1)[2]===2));
    const lens=sprites.find(a=>a[4]==='lens');
    assert.ok(Math.sign(Math.cos(lens[6]))===direction,'the cut follows the blade tangent');
  }
  const instant={...swing,progress:0,contactInstant:true,skill:1};
  assert.equal(strokeShape(instant).head,1);
  resetFx();
  render([instant],.1,quality);
  const arc=bands.find(b=>b[3]==='slash');
  assert.ok(arc[0][0][0]<0&&arc[0].at(-1)[0]>0&&arc[2][0]!==0,'full lit arc at skill contact');
}

const owner={x:3,y:.35,z:4,role:'shade',angle:.4,hit:.11,squash:.85,hitForm:'slash'};
const moving={...base,impactOwner:owner};
const pose=impactOffset(owner),attached=impactPoint(moving);
near(attached.x,2.5+pose.x);near(attached.y,1.31+pose.y);near(attached.z,4+pose.z);
near(impactPoint(moving,true).x,2.5);
const bank={...shot,arrowMode:'bank',shotEnd:false,impactOwner:owner,exitAngle:0};
assert.deepEqual(impactPoint(bank),{x:1.76,y:.96,z:2});
resetFx();
render([bank,{...heroShot,x:1.76,z:2.5,angle:0}],0,1);
const bend=ribbons.find(a=>a[3]==='trail')[0];
assert.deepEqual(bend.at(-2).slice(0,3),[1.76,.96,2]);
assert.deepEqual(bend.at(-1).slice(0,3),[1.76,.96,2.5]);

const old={...base,edgeX:5,critical:true,charge:3,progress:.015,contactAt:1};
const fresh={...base,contactAt:1.006};
for(const pair of [[old,fresh],[fresh,old]]){
  resetFx();resetCombatLights();
  render(pair,1.006,1);
  near(sprites.find(a=>a[4]==='glow')[0],2);
  near(combatLights(pair,null,1.006)[0].x,2);
}
for(const radius of [.17,.24,.38]){
  let z=0,scale=1,tip=-Infinity;
  const g={push(){},pop(){},rotateY(){},translate(x,y,d){z+=d},scale(x,y,s){scale=s},
    tri(points){for(const p of points)tip=Math.max(tip,z+p[2]*scale)}};
  drawFx(g,[{...heroShot,z:0,angle:0,radius}]);
  near(tip,radius);
}
console.log('Contact points, blade tangent, instant sectors, projectile paths, exit timing, recoil and mobile rendering passed.');
