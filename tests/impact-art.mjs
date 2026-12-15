// node tests/impact-art.mjs
import assert from 'node:assert/strict';
import {SpriteBatch} from '../sprite-batch.js';
import {drawHeroImpact,drawEnemyStatus} from '../hit-vfx.js';
import {captureBladePose,drawFxSprites,stepFx,resetFx,combatLights,resetCombatLights,screenFlash} from '../effects.js';
import {strokeShape,enemySlashPoint} from '../fx-shape.js';
import {createFight} from '../fight.js';

const b=new SpriteBatch();
function check(){
  assert.ok(b.n<b.limit);
  // Colour occupies the sixth slot and is an unsigned integer, not a float.
  for(let i=0;i<b.n*24;i+=6)for(let j=0;j<5;j++)assert.ok(Number.isFinite(b.data[i+j]));
  return b.n;
}
function render(events,hero,actors=[],quality=1,inView){
  resetFx();resetCombatLights();b.reset();
  stepFx(events,.3,hero,actors,quality);
  drawFxSprites(b,events,.3,hero,actors,inView);
  if(hero?.reducedMotion)assert.equal(screenFlash()[3],0);
  return check();
}
const silhouettes=new Set();
for(const weapon of ['sword','greatsword','bow','scales','wand']){
  for(const skillPose of [1,2]){
    const hero={x:0,z:0,role:'hero',angle:.7,weapon,hp:120,skillPose,attackStage:'strike',attackPhase:.4};
    const events=[];
    const count=render(events,hero);
    assert.ok(count>4&&count<=44);
    const shape=Buffer.from(b.data.buffer,0,b.n*24*4).toString('base64');
    silhouettes.add(shape);
    assert.ok(combatLights(events,hero,.3).length);
    assert.ok(render(events,{...hero,reducedMotion:true})<count);
    assert.equal(combatLights(events,{...hero,reducedMotion:true},.3).length,0);
    assert.equal(render(events,{...hero,attackStage:null}),0);
    for(const attackStage of ['gather','strike','recover']){
      for(const attackPhase of [0,.2,.5,.75,1])render(events,{...hero,attackStage,attackPhase,mounted:true},[],.5);
    }
  }
}
assert.equal(silhouettes.size,10);

// A held load lights the actual tip, even before the attack stage starts.
// Pausing cannot shift the ornaments or spawn a second edge.
const holdLooks=new Set();
function heldView(hero,quality,offset){
  resetFx();stepFx([],2,hero,[hero],quality);
  if(['sword','greatsword'].includes(hero.weapon)){
    const pose={worldPoint:(x,y,z)=>[x+offset,y,z]};
    captureBladePose(pose,hero,.12,1.2,1.75);
  }
  const draw=()=>{
    b.reset();drawFxSprites(b,[],2,hero,[hero]);check();
    return Buffer.from(b.words.slice(0,b.n*24).buffer);
  };
  const frame=draw();
  assert.deepEqual(draw(),frame);
  return frame;
}
for(const weapon of ['sword','greatsword','bow','scales','wand']){
  const h={weapon,hp:100,charge:1,x:0,z:0,angle:0};
  const full=heldView(h,1,0);
  holdLooks.add(full.toString('base64'));
  assert(b.n<=42);
  const mobile=heldView(h,.5,0);
  assert(b.n<=31&&mobile.length<full.length);
  assert(heldView({...h,reducedMotion:true},1,0).length<mobile.length);
  if(weapon==='sword'||weapon==='greatsword'){
    assert.notDeepEqual(heldView(h,1,.5),full);
    if(weapon==='sword')assert.notDeepEqual(heldView({...h,secret:'fourth-bell'},1,0),full);
  }
}
assert.equal(holdLooks.size,5);
const bell={type:'slash',secret:'fourth-bell',x:0,z:0,side:'hero',weapon:'sword',skill:1,
  color:'#ffe08a',radius:2.15,angle:.24,progress:.31};
const chime=render([bell],null);
assert(chime<=104&&chime>render([{...bell,color:'#9fe6ff'}],null));
assert(render([bell],null,[],.5)<chime);
assert(render([bell],{reducedMotion:true})<chime);

// Hit position is the side that was struck. Reversing the camera reverses
// screen coordinates, never the source of the force in world space.
const hurt={type:'impact',heroHit:true,side:'enemy',x:0,z:0,angle:Math.PI/2,weight:.81,height:1,progress:.13};
for(const c of [-1,1]){
  b.reset();b.setCamera([c,0,0],[0,1,0],[0,0,c]);
  drawHeroImpact(b,hurt);
  assert.ok(check()>=9);
  for(let i=0;i<4;i++)assert.ok(b.data[i*6]<0);
}
const incomingCount=render([hurt],null);
assert.ok(incomingCount>=9&&incomingCount<18);
assert.equal(render([{...hurt,progress:1}],null),0);
assert.ok(combatLights([hurt],null,.3).length);
assert.ok(render([hurt],{x:0,z:0,hp:0,reducedMotion:true})<incomingCount);
assert.equal(combatLights([hurt],{reducedMotion:true},.3).length,0);

const enemyHit={type:'impact',side:'hero',x:1,z:2,angle:.77,progress:.1,targetId:4,weight:.8,impactStyle:'slash'};
const guarded={...enemyHit,targetBoss:true,guarded:true};
const base=render([enemyHit],null);
assert.ok(render([guarded],null)>base);
assert.equal(render(Array.from({length:25},()=>({...enemyHit})),null),base);
assert.equal(combatLights(Array.from({length:25},()=>({...enemyHit})),null,.4).length,1);
assert.equal(render([guarded],null,[],1,()=>false),0);
assert.equal(render([{...guarded,progress:.82}],null),0);
for(const impactStyle of ['pierce','slash','shock','fire','frost','counter','spirit','familiar','force']){
  const f={...guarded,impactStyle,charge:3,critical:true};
  assert.ok(render([f],null)>render([f],{hp:0,reducedMotion:true}));
}

for(const pattern of ['swing','rush','bolt','turningBlade','rain','shatter','beam','circle']){
  const foe={role:'warden',id:2,x:1,z:1,aim:.34,hp:40,windup:.91,windLeft:.08,pattern};
  assert.ok(render([],null,[foe])>1,pattern);
  assert.equal(render([],null,[foe],1,()=>false),0);
  assert.ok(render([],null,[{...foe,windup:0,swingTime:.22,rushTime:pattern==='rush'?.15:0}])>0);
  assert.equal(render([],null,[{...foe,windup:0,swingTime:0}]),0);
  b.reset();
  drawEnemyStatus(b,[{...foe,kitBurn:{until:3},shockedUntil:.8,chill:1}],.2,.4,null,true);
  assert.equal(check(),3);
}

// Both layers cross the target on the release beat, before follow-through.
for(const direction of [1,-1]){
  const f={type:'slash',side:'enemy',x:0,z:0,radius:2.8,progress:0,angle:.28,direction,duration:.35};
  const q=strokeShape(f);
  const [x,,z]=enemySlashPoint(f,q,q.head,q.reach);
  assert.ok(Math.abs(Math.atan2(x,z)-f.angle)<1e-6);
  assert.equal(strokeShape({...f,progress:.084/.35}).head,1);
  assert.equal(strokeShape({...f,progress:.26/.35}).tail,1);
}

// Exercise real, unlocked skills, damage hooks and the complete sprite path.
for(const weapon of ['sword','greatsword','bow','scales','wand']){
  const hero={weapon,lab:true,techniques:{first:'origin',second:'origin'},artTraining:{},labSummons:['origin'],
    artUnlocks:{first:true,second:true},swordAttackOrigin:true,swordUtilityOrigin:true,
    x:0,z:0,angle:0,role:'hero',hp:5000,maxHp:5000,maxMana:200,mana:200};
  const fight=createFight({hero,kind:'normal',training:true,room:{canWalk:()=>true,practiceDrill:true}});
  resetFx();
  for(let i=0;i<28;i++)fight.update(1/60);
  const dummy=fight.actors[1];
  Object.assign(dummy,{hp:1e6,maxHp:1e6,x:0,z:1.7,anchor:true,kitStunUntil:30});
  let strike=false,hit=false;
  assert.ok(fight.useSkill(0));
  for(let i=0;i<56;i++){
    fight.update(1/60);
    const fx=fight.fx;
    b.reset();
    stepFx(fx,fight.elapsed,hero,fight.actors);
    drawFxSprites(b,fx,fight.elapsed,hero,fight.actors);
    check();
    if(hero.skillPose===1&&hero.attackStage==='strike')strike=true;
    if(fx.some(f=>f.type==='impact'&&f.targetId===dummy.id&&f.weapon===weapon))hit=true;
  }
  assert.ok(strike,weapon);
  if(weapon==='sword')assert.ok(hit,'missing direct hit identity');
}
console.log('Five professions, ten cast silhouettes, incoming hits, enemy tells and contact timing passed.');
