import assert from 'node:assert/strict';
import {createFight} from '../fight.js';
import {strokeShape} from '../fx-shape.js';
const near=(actual,expected,tolerance=1e-6)=>assert(Math.abs(actual-expected)<=tolerance,`${actual} != ${expected}`);
function arena(weapon,fps=60,opts={}){
  const hero={x:0,z:0,weapon,critChance:0,...opts};
  const hits=[],room={bellStage:{waves:[['shade','shade','shade','shade']]},canWalk:()=>true};
  const sim=createFight({hero,room,kind:'normal',training:!opts.summonHost,controls:{attackMode:'draw'},onHit:h=>hits.push(h)});
  const step=()=>sim.update(1/fps);
  for(let i=0;i<fps*.4;i++)step();
  const foes=sim.actors.slice(1).filter(e=>!e.ally);
  const place=(i,z,x=0)=>Object.assign(foes[i],{x:hero.x+x,z:hero.z+z,hp:10000,maxHp:10000,vx:0,vz:0,kitStunUntil:100});
  foes.forEach((_,i)=>place(i,-22,i*2));
  for(let i=0;i<fps*.4;i++)step();
  function tap(){assert(sim.attackDown());assert(sim.attackUp())}
  function until(test){
    for(let i=0;i<fps*2;i++){step();if(test())return}
    assert.fail('expected contact');
  }
  return {hero,room,hits,step,place,tap,until,sim};
}
const impacts=sim=>sim.fx.filter(f=>f.type==='impact'&&f.impactOwner);
function checkSurface(f){
  near(Math.hypot(f.edgeX-f.x,f.edgeZ-f.z),f.impactOwner.hurtRadius);
}
function checkBlade(sim,f){
  const arc=sim.fx.find(a=>a.type==='slash'&&a.sweepId===f.sweepId);
  assert(arc);
  const {direction,head,sweep}=strokeShape(arc);
  const radius=Math.hypot(f.edgeX-arc.x,f.edgeZ-arc.z);
  assert(radius<=arc.radius+1e-6);
  near(f.edgeX,arc.x+Math.sin(f.edgeAngle)*radius);
  near(f.edgeZ,arc.z+Math.cos(f.edgeAngle)*radius);
  const phase=.5+direction*(f.edgeAngle-arc.angle)/sweep;
  assert(phase>=0&&phase<=head+1e-6,'damage appeared outside the visible cutting edge');
}

// Every rendered hit must already include the recoil, even when simulation
// takes several substeps before hit stop. Never advance the flash during pause.
for(const [weapon,form,range] of [['sword','slash',1.85],['greatsword','cleave',1.85],['wand','force',1.85],
    ['bow','pierce',4],['scales','shock',4]]){
  let reference;
  for(const fps of [15,30,60,120]){
    const {sim,hits,place,tap,until}=arena(weapon,fps);
    const e=place(0,range);
    tap();until(()=>hits.length);
    assert.equal(hits.length,1);
    const [h]=hits,[f]=impacts(sim);
    assert.equal(f.impactOwner,e);
    assert.equal(h.damage,10000-e.hp);
    assert.equal(h.contactAt,f.contactAt);
    assert.equal(h.impactForm,form);
    assert.equal(e.hitForm,form);
    assert.equal(e.hitDirect,true);
    assert.equal(e.hit,1);
    assert.equal(e.squash,1);
    checkSurface(f);
    near(f.edgeX,h.edgeX);near(f.edgeZ,h.edgeZ);
    assert(sim.fx.some(k=>k.type==='kit'&&k.x===f.edgeX&&k.z===f.edgeZ&&k.height===f.height&&k.progress===0));
    sim.update(0);
    assert.equal(f.progress,0);
    assert.equal(e.hit,1);
    const snapshot=[h.contactAt,h.damage,h.edgeX,h.edgeZ];
    reference??=snapshot;assert.deepEqual(snapshot,reference);
    if(range===4){
      assert(f.shotId&&f.shotEnd&&f.shotColor);
      assert.equal(f.shotType,weapon==='bow'?'arrow':'bolt');
      assert(!sim.fx.some(p=>p.shot&&p.id===f.shotId));
      near(f.shotZ,f.edgeZ-(weapon==='bow'?.29:.37));
      near(f.shotFromX,0);near(f.shotFromZ,0);near(f.shotFromY,f.shotY);
    }else{
      checkBlade(sim,f);
      assert(Math.abs(e.hitSide)>.9);
    }
    until(()=>!e.hit&&!e.squash);
    assert.equal(hits.length,1);
  }
}

// The return swing cuts from the opposite shoulder.
{
  const {sim,hits,place,tap,until,step}=arena('sword');
  const e=place(0,1.85);tap();until(()=>hits.length);
  const first=e.hitSide;
  for(let i=0;i<15;i++)step();
  place(0,1.85);tap();until(()=>hits.length===2);
  const f=impacts(sim).at(-1);
  checkBlade(sim,f);checkSurface(f);
  assert(first*e.hitSide<0);
  assert.equal(hits[0].direction,-hits[1].direction);
}

// A charged bow releases a single close-range repel, never a stray arrow.
{
  const {sim,hits,place,step}=arena('bow');
  place(0,1.85);assert(sim.attackDown());
  for(let i=0;i<74;i++)step();
  assert(sim.attackUp());
  for(let i=0;i<30;i++){
    step();
    assert(!sim.fx.some(f=>f.shot));
  }
  assert.equal(hits.length,1);assert.equal(hits[0].impactForm,'force');
  assert.equal(hits[0].chargeLevel,3);
}

// Move the target under the very tip once the origin has committed.
{
  const {sim,hits,place,tap,until}=arena('sword');
  tap();until(()=>sim.fx.some(f=>f.blade));
  const arc=sim.fx.find(f=>f.blade),e=place(0,1);
  Object.assign(e,{x:arc.x,z:arc.z+arc.radius+e.hurtRadius-.01});
  until(()=>hits.length);
  const [f]=impacts(sim);
  checkBlade(sim,f);checkSurface(f);
  near(Math.hypot(f.edgeX-arc.x,f.edgeZ-arc.z),arc.radius);
}

// These two shoulder grazes each start and end between the same pair of
// simulation samples. The farther target appears first in the enemy list.
for(const pierce of [false,true]){
  const {sim,hits,place,tap,step,until}=arena('bow',60,{legendPowers:pierce?['reed']:[]});
  tap();until(()=>sim.fx.some(p=>p.shot&&p.travel>2));
  const shot=sim.fx.find(p=>p.shot);
  const far=place(0,shot.z+.245,.686),close=place(1,shot.z+.125,-.686);
  step();
  const contacts=impacts(sim);
  assert.equal(hits.length,pierce?2:1);
  assert.equal(contacts[0].impactOwner,close);
  assert.equal(contacts[0].arrowMode,pierce?'through':'stick');
  assert.equal(close.hitThrough,pierce);
  if(pierce){
    assert.equal(contacts[1].impactOwner,far);
    assert.equal(contacts[1].arrowMode,'stick');
    assert.equal(contacts[1].passIndex,1);
    assert(contacts[0].shotZ<contacts[1].shotZ);
    assert.equal(contacts[0].shotEnd,false);
  }
  for(const f of contacts){
    assert.equal(f.shotId,shot.id);checkSurface(f);
    near(Math.hypot(f.shotX-f.edgeX,f.shotZ-f.edgeZ),shot.radius);
  }
  assert.equal(contacts.at(-1).shotEnd,true);
  step();assert.equal(hits.length,contacts.length);
}

// An evolved arrow must not rewrite the incoming heading when it banks.
{
  const {sim,hits,place,tap,until}=arena('bow',60,{evolved:true});
  place(0,4);place(1,5,1.7);tap();until(()=>hits.length===2);
  const [a,b]=impacts(sim);
  assert.equal(a.arrowMode,'bank');assert.equal(a.shotEnd,false);
  assert.equal(a.shotId,b.shotId);assert.equal(b.shotEnd,true);
  near(a.angle,0);near(a.exitAngle,b.angle);assert(b.angle>.3);
  near(a.shotX,b.shotFromX);near(a.shotZ,b.shotFromZ);
}

// A narrow collision surface inside a step must terminate travel.
{
  const {sim,hits,place,tap,room,until}=arena('bow');
  place(0,5);tap();until(()=>sim.fx.some(p=>p.shot&&p.travel>2));
  const wall=sim.fx.find(p=>p.shot).z+.17;
  room.canWalk=(_,z,r)=>Math.abs(z-wall)>r;
  until(()=>sim.fx.some(f=>f.wall));
  assert(sim.fx.some(f=>f.wall&&f.shotEnd&&f.shotId));
  assert.equal(hits.length,0);assert(!sim.fx.some(p=>p.shot));
}

// A host soldier attacks before stepEnemy; this used to consume the
// initial recoil sample and some of the burst before rendering.
{
  const {sim,hits,place,until}=arena('wand',30,{summonHost:[{id:'origin',hp:100}]});
  const a=sim.actors.find(e=>e.summonId);
  const target=place(0,a.z+1,a.x);a.ready=0;
  until(()=>hits.length);
  const f=impacts(sim).find(f=>f.impactOwner===target);
  assert(f&&hits[0].passive);
  assert.equal(f.progress,0);assert.equal(target.hit,1);assert.equal(target.squash,1);
  assert.equal(f.shotId,undefined);checkSurface(f);
}
console.log('Contact timing at 15/30/60/120 Hz, tip grazes, ordered pierce, bank shots, walls and summoned allies passed.');
