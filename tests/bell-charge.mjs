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
  if(style==='auto')tick(1.85);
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
  assert(damage(rapid)>damage(auto)*1.2);
  const built={...options,extra:{artTraining:{focus:3},scriptureChargeDamage:.22,finisher:.17}};
  for(const style of ['tap','auto','manual']){
    const close=finish(built,style),far=finish({...built,range:5.45},style);
    assert(damage(close)>damage(auto)*2);
    assert(damage(far)>damage(auto)&&damage(far)<damage(close)*.65);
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
