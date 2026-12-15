import assert from 'node:assert/strict';
import {createFight} from '../fight.js';
import {attackPrompt} from '../rhythm.js';

function duel({range=1.65,extra={},rate=60,instant=true}={}){
  const hero={x:0,z:0,weapon:'sword',hp:600,maxHp:600,secret:'fourth-bell',...extra};
  const hits=[],cues=[];
  let wall=false;
  const sim=createFight({hero,training:true,kind:'normal',controls:{instant},
    room:{canWalk:(x,z)=>!wall||z<2||z>3,practiceDrill:true},
    onHit:h=>hits.push(h),onCue:c=>cues.push(c)});
  const tick=sec=>{for(let i=0;i<Math.round(sec*rate);i++)sim.update(1/rate)};
  tick(.5);
  const target=sim.actors[1];
  Object.assign(target,{x:0,z:range,hp:100000,maxHp:100000,anchor:true,kitStunUntil:99});
  const tap=()=>{assert(sim.attackDown());assert(sim.attackUp())};
  const charged=()=>hits.filter(h=>h.kind==='weapon'&&h.chargeLevel===3);
  return {hero,target,sim,tick,tap,hits,charged,cues,block:()=>{wall=true}};
}
function finish(options,style='manual'){
  const x=duel(options),{sim,tick,tap,cues,charged}=x;
  if(style!=='auto'){
    for(let i=0;i<3;i++){tap();if(style!=='rapid')tick(.36)}
  }
  assert(sim.attackDown());
  if(style==='manual'||style==='rapid'){
    tick(1.6);
    const h=sim.hud();
    assert.equal(h.charge,3);
    assert.match(attackPrompt(h),/30%/);
    assert.equal(charged().length,0);
  }
  if(style==='auto'){
    tick(3.6);
    assert.equal(sim.hud().charge,3);
    assert.equal(sim.hud().nextStrike,4);
    assert.equal(sim.hud().autoChaining,false);
    assert.equal(cues.filter(c=>c.bell).length,0);
    assert.equal(charged().length,0);
    assert.match(attackPrompt(sim.hud()),/30%.*놓기/);
  }
  assert(sim.attackUp());tick(1);
  assert.equal(cues.filter(c=>c.bell).length,1);
  assert.equal(charged().length,1);
  assert(charged()[0].charged);
  return x;
}
// A release awakening and an on-contact awakening should both survive
// changing to the bell. The three spectral cuts must not triple-proc them.
for(const range of [1.65,5.45])for(const style of ['tap','auto','manual']){
  const extra={artTraining:{'aug:meteor-charge':1},familyCounts:{watchman:2}};
  const {target,hero}=finish({range,extra},style);
  assert(target.kitBurn?.sources.has('sear'),style+' should ignite at '+range);
  assert(hero.aegisUntil>0,style+' should trigger watchman at '+range);
  const skills=options=>finish(options,style).hits.filter(h=>h.kind==='skill').length;
  assert.equal(skills({range,extra:{artTraining:{'aug:blast-charge':1}}}),skills({range})+1);
}
for(const rate of [30,60,120])for(const instant of [true,false]){
  const options={rate,instant};
  const auto=finish(options,'auto'),tapped=finish(options,'tap'),held=finish(options),rapid=finish(options,'rapid');
  const damage=x=>x.charged()[0].damage;
  assert(damage(held)>damage(tapped)*1.2);
  assert.equal(damage(rapid),damage(auto));
  assert.equal(damage(held),damage(auto));
  const built={...options,extra:{artTraining:{focus:3},scriptureChargeDamage:.22,finisher:.17}};
  for(const style of ['tap','auto','manual']){
    const close=finish(built,style),far=finish({...built,range:5.45},style);
    assert(damage(close)>damage(tapped)*2);
    // Compare charge investment at the same range. A remote half-hit
    // need not outdamage an untrained melee hit after the focus rebalance.
    const distant=finish({...options,range:5.45},style);
    assert(damage(far)>damage(distant)*1.8);
    assert(damage(far)>damage(close)*.39&&damage(far)<damage(close)*.55);
  }
}
// A room change creates a fresh fight while the same pointer is still down.
function crossRoom(from,options){
  const hold=from.sim.takeAttackCharge();
  assert(hold);
  from.sim.cancelInput();
  assert.equal(from.sim.attackUp(),false);
  assert.equal(from.sim.takeAttackCharge(),null);
  const to=duel(options);
  assert(to.sim.restoreAttackCharge(hold));
  assert.equal(to.sim.hud().nextStrike,hold.strike);
  assert.equal(to.sim.hud().autoChaining,!!hold.chain);
  if(hold.progress!==null)assert.equal(to.hero.charge,hold.progress);
  return to;
}
for(const rate of [30,60,120])for(const instant of [true,false]){
  const options={rate,instant};
  // Leave on contact, including the brief recovery before the fourth draw.
  for(const beat of [1,3]){
    const start=duel(options);
    assert(start.sim.attackDown());
    for(let i=0;i<rate*2&&start.hits.length<beat;i++)start.tick(1/rate);
    assert.equal(start.hits.length,beat);
    assert(start.sim.hud().autoChaining);
    const mid=crossRoom(start,options);
    for(let i=0;i<rate*2&&mid.hero.charge<.4;i++)mid.tick(1/rate);
    assert(mid.hero.charge>=.4&&mid.hero.charge<1);
    assert.equal(mid.hits.length,3-beat);
    assert.equal(mid.charged().length,0);
    const end=crossRoom(mid,options);
    end.tick(2);
    assert.equal(end.sim.hud().charge,3);
    assert.equal(end.hits.length,0);
    assert(end.sim.attackUp());
    assert.equal(end.sim.attackUp(),false);
    end.tick(1);
    assert.equal(end.hero.bellDraw,3);
    assert.equal(end.charged().length,1);
    assert.equal(end.cues.filter(c=>c.bell).length,1);
  }
  // A cancelled pointer or a cleared input state may be followed by a stale up.
  for(const cancel of ['cancelAttack','cancelInput'])for(const progress of [0,.4,1]){
    const {sim,tick,hero,hits,cues,tap}=duel(options);
    assert(sim.attackDown());
    for(let i=0;i<rate*3&&(hits.length<3||hero.charge<progress);i++)tick(1/rate);
    assert.equal(hits.length,3);
    assert.equal(sim.hud().autoChaining,progress===0);
    assert(hero.charge>=progress);
    sim[cancel]();
    assert.equal(sim.attackUp(),false);
    assert.equal(sim.takeAttackCharge(),null);
    tick(2);
    assert.equal(hits.length,3);
    assert.equal(hero.charge,0);
    tap();tick(.5);
    assert.equal(hits.length,4);
    assert.equal(hits.at(-1).chargeLevel,0);
    assert(!cues.some(c=>c.bell));
  }
}
{
  const {sim,tick,tap,charged,cues,block}=duel({range:5.45});
  for(let i=0;i<3;i++){tap();tick(.36)}
  assert(sim.attackDown());tick(.45);
  const hold=sim.takeAttackCharge();assert(hold.progress>.4);
  assert(sim.restoreAttackCharge(hold));tick(.6);
  assert.equal(sim.hud().charge,3);
  block();sim.attackUp();tick(1);assert.equal(charged().length,0);
  assert.equal(cues.filter(c=>c.bell).length,1);
}
{
  const {sim,tap,tick,cues}=duel();
  for(let i=0;i<3;i++){tap();tick(.37)}
  sim.attackDown();tick(.4);sim.cancelInput();tick(2);
  assert(!sim.attackUp());assert(!cues.some(c=>c.bell));
}
console.log('Fourth bell: tap, auto, reserved hold, range, modifiers, walls, cancellation and room transfer passed.');
