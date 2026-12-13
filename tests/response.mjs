// node tests/response.mjs
import assert from 'node:assert/strict';
import {createFight} from '../fight.js';
import {screenMovement,bindPointerControl,stickMotion,followStick} from '../landscape.js';
import {defaultFeel,readFeel,createImpactResponse,drawFocus} from '../battle-feel.js';
import {fieldFrame} from '../field-camera.js';

const close=(a,b,eps=1e-8)=>assert(Math.abs(a-b)<eps,[a,b].join(' vs '));
for(const bad of ['null','{',null,'true','"bad"','[]'])assert.deepEqual(readFeel(bad),defaultFeel);
assert.deepEqual(readFeel('{"stop":900,"aim":"bad","shake":-1,"instant":false,"marker":1,"sensitivity":2}'),
  {...defaultFeel,instant:false,stop:100,shake:0,sensitivity:65});
for(let degree=0;degree<360;degree++)for(const length of [.1,.65,1,1.4]){
  const x=Math.sin(degree*Math.PI/180)*length,y=Math.cos(degree*Math.PI/180)*length;
  const [vx,vz]=screenMovement(x,y);
  const u=vx-vz*.58,v=(vx*.58+vz)*1.06/Math.hypot(.58,1,1.06);
  close(Math.hypot(vx,vz),Math.min(1,length));close(u*y-v*x,0);assert(x*u+y*v>0);
}
assert.deepEqual(screenMovement(0,0),[0,0]);
const anchor={x:6,y:3};
assert.deepEqual(stickMotion(anchor,{x:8,y:4},45),[0,0]);
assert(followStick(anchor,{x:90,y:3},45));close(stickMotion(anchor,{x:90,y:3},45)[0],1);

// A silent finger holding the joystick stays down when a touchend reports
// only that finger, even if pointerup for the second contact was lost.
{
  const view=new EventTarget(),held=new Map(),ended=[];
  const make=id=>{
    const button=Object.assign(new EventTarget(),{id,tagName:'DIV',classList:{add(){},remove(){}},ownerDocument:{defaultView:view}});
    bindPointerControl(button,held,{enabled:()=>true,end:(_,ok)=>ended.push([id,ok])});
    return button;
  };
  const joystick=make('joystickZone'),attack=make('attack');
  function down(button,pointerId,clientX){
    const event=Object.assign(new Event('pointerdown'),{clientX,clientY:220,pointerId,pointerType:'touch'});
    view.dispatchEvent(event);button.dispatchEvent(event);
  }
  down(joystick,10,45);down(attack,11,685);
  view.dispatchEvent(Object.assign(new Event('touchend'),{touches:[{clientX:43,clientY:220}]}));
  assert.deepEqual(ended,[['attack',true]]);assert.equal(held.get('joystickZone'),10);
  view.dispatchEvent(Object.assign(new Event('touchcancel'),{touches:[]}));
  assert.deepEqual(ended[1],['joystickZone',false]);assert.equal(held.size,0);
}

const duel=(controls={},weapon='sword',extra={})=>{
  const hero={x:0,z:0,hp:300,maxHp:300,weapon,...extra},hits=[],cues=[];
  const sim=createFight({hero,kind:'normal',training:true,room:{canWalk:()=>true,practiceDrill:true},
    controls,onHit:h=>hits.push(h),onCue:c=>cues.push(c)});
  const tick=n=>{for(let i=0;i<n;i++)sim.update(1/60)};
  tick(26);
  Object.assign(sim.actors[1],{x:0,z:1.7,kitStunUntil:20,hp:9000,maxHp:9000,anchor:true});
  return {hero,sim,hits,cues,tick};
};
for(const weapon of ['sword','greatsword','wand']){
  const {hero,sim,hits,tick}=duel({},weapon);
  assert(sim.attackDown());assert.equal(hero.attackStage,'gather');assert.equal(hero.combo,1);
  tick(3);assert(sim.attackUp());tick(36);assert.equal(hits.filter(x=>x.kind==='weapon').length,1);
  const slow=duel({instant:false},weapon);
  assert(slow.sim.attackDown());slow.tick(4);assert(!slow.hero.attackStage);
  slow.sim.attackUp();assert.equal(slow.hero.attackStage,'gather');
}
for(const weapon of ['scales','bow']){
  const {sim,hero,tick}=duel({},weapon);
  assert(sim.attackDown());tick(28);assert(hero.charge>0);assert(!hero.attackStage);
  assert(sim.attackUp());assert.equal(hero.attackStage,'gather');
}
for(const instant of [true,false]){
  const {sim,tick,hits,cues}=duel({instant},'sword',{secret:'fourth-bell'});
  for(let k=0;k<4;k++){assert(sim.attackDown());tick(1);assert(sim.attackUp());tick(1)}
  assert(sim.queuedControls&1);tick(130);assert.equal(sim.queuedControls,0);
  assert.deepEqual(hits.filter(h=>h.kind==='weapon').map(h=>h.chargeLevel),[0,0,0,3]);
  assert.equal(cues.filter(c=>c.bell).length,1);
}
for(const cancel of ['none','pointer','pause','disabled','early']){
  const {sim,tick,cues}=duel({buffer:cancel!=='disabled'});
  sim.move(1,0);assert.equal(sim.mobilityDown(),true);sim.mobilityUp();tick(cancel==='early'?30:48);
  sim.move(0,-1);
  const willQueue=!['disabled','early'].includes(cancel);
  assert.equal(sim.mobilityDown(),willQueue?'queued':'hold');
  assert.equal(sim.queuedControls,willQueue?2:0);
  sim.mobilityUp(cancel!=='pointer');sim.move(-1,0);
  if(cancel==='pause')sim.cancelInput();
  tick(70);assert.equal(sim.queuedControls,0);
  const dashes=cues.filter(c=>c.kind==='dash'&&c.self);
  assert.equal(dashes.length,cancel==='none'?2:1);
  if(cancel==='none')close(Math.abs(dashes[1].angle),Math.PI);
}
{
  const {sim,hero,tick}=duel();
  sim.move(1,0);tick(10);const x=hero.x;
  sim.move(-1,0);tick(1);assert(hero.x<x);
  sim.move(0,0);tick(3);const z=hero.x;tick(10);assert(Math.abs(hero.x-z)<.003);
  const f=fieldFrame({...hero,move:1,travelX:1,travelZ:0,angle:Math.PI},[],'normal',2);
  assert(f.x>hero.x);close(f.z,hero.z);
}
{
  const controls={aim:'direction'};
  const hero={x:0,z:0,weapon:'sword',hp:100};
  const sim=createFight({hero,controls,kind:'normal',room:{canWalk:()=>true}});
  for(let i=0;i<28;i++)sim.update(1/60);
  const foes=sim.actors.slice(1).filter(a=>!a.ally);assert(foes.length>=2);
  foes.forEach((e,i)=>Object.assign(e,{x:i===0?1.8:0,z:i===0?1:i===1?2.7:9}));
  sim.move(0,1);assert.equal(sim.aimTarget,foes[1]);
  controls.aim='near';assert.equal(sim.aimTarget,foes[0]);
  controls.marker=false;assert.equal(sim.aimTarget,null);controls.marker=true;
  controls.aim='direction';sim.attackDown();assert.equal(sim.aimTarget,foes[1]);
  let bands=0;
  drawFocus({band(a,b){assert(a.flat().every(Number.isFinite)&&b.flat().every(Number.isFinite));bands++}},foes[1],hero,()=>true);
  assert.equal(bands,8);
}
for(const rate of [30,60,120]){
  const response=createImpactResponse({...defaultFeel,stop:100}),dt=1/rate;
  const hit={who:'enemy',kind:'weapon',weight:.65,sweepId:5,angle:.69};
  response.hit({...hit,tick:true},0);response.hit({...hit,passive:true},0);close(response.pause,0);
  response.hit(hit,0);close(response.pause,.014);
  for(let i=0;i<28;i++)response.hit({...hit,finisher:true},0);
  let paused=0;for(let i=0;i<rate;i++)paused+=dt-response.consume(dt,dt);
  close(paused,.064);response.hit(hit,1);close(response.pause,0);
  response.hit({...hit,sweepId:6,finisher:true},1);assert(response.pause>0);
  response.cue({kind:'dash',self:true},1.006);close(response.pause,0);
  assert.deepEqual(response.offset(1.01,true),{x:0,z:0,zoom:0});
  assert.deepEqual(response.offset(1.5),{x:0,z:0,zoom:0});
  response.reset();let used=0;
  for(let i=0;i<rate*3;i++){
    response.hit({...hit,sweepId:i,critical:true,killed:true},i*dt);
    used+=dt-response.consume(dt,dt);
  }
  assert(used<=.108+.19*3+.001);
}
console.log('Control response passed 1,440 angles/pressures, 5 weapons, chain, input loss, queue cancellation, aim, camera and contact budgets at 30/60/120Hz.');
