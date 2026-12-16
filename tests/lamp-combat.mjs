// node tests/lamp-combat.mjs
import assert from 'node:assert/strict';
import {createFight} from '../fight.js';

function arena(lamp,lampRank=1,weapon='sword',{extra,training,room,attackMode='rapid',fps=60}={}){
  const hits=[],cues=[],hero={x:0,z:0,lamp,lampRank,weapon,critChance:0,...extra};
  const sim=createFight({hero,training,kind:'normal',controls:{attackMode},
    room:{canWalk:()=>true,...room},onHit:h=>hits.push(h),onCue:c=>{if(c.kind==='lamp')cues.push(c.lamp)}});
  // Timings in sixtieths, driven through the real input and fixed-step loop.
  const tick=n=>{for(let i=0;i<n*fps/60;i++)sim.update(1/fps)};
  tick(24);
  const foes=sim.actors.slice(1);
  const place=(i,z,x=0)=>Object.assign(foes[i],{x:hero.x+x,z:hero.z+z,hp:1e4,maxHp:1e4,vx:0,vz:0,kitStunUntil:100});
  foes.forEach((_,i)=>place(i,20,i*2));
  tick(24);
  function tap(){assert(sim.attackDown());assert(sim.attackUp());tick(30)}
  function dash(dir=1){sim.move(0,dir);assert(sim.mobilityDown());sim.mobilityUp();sim.move(0,0)}
  const strikes=()=>hits.filter(h=>h.passive&&h.kind==='skill');
  const lights=()=>sim.fx.filter(f=>f.lamp===lamp&&f.shot);
  return {sim,hero,tick,place,tap,dash,strikes,lights,cues};
}

for(const weapon of ['sword','greatsword','bow','wand','scales']){
  const {sim,place,tap,dash,tick,lights,strikes,cues}=arena('tide',3,weapon);
  tap();
  assert.equal(sim.hud().lamp.ratio,0,'whiffs do not count');
  for(let i=1;i<=3;i++){
    place(0,1.7);place(1,1.8,.83);tap();
    assert.equal(sim.hud().lamp.ratio,i/3,'exactly one charge per released sweep or volley');
    assert.equal(sim.hud().tempoStacks,0,'lamp does not silently grant flurry');
  }
  assert(sim.hud().lamp.ready);
  place(0,5);place(1,7);dash();tick(40);
  assert.equal(sim.hud().lamp.ratio,0);
  assert(lights()[0].returning);
  tick(38);
  assert.equal(strikes().length,4,'one hit on each leg per target');
  assert.equal(lights().length,0);
  assert.deepEqual(cues,['tide']);

  const stars=arena('star',3,weapon);
  assert(stars.sim.useSkill(0));stars.tick(34);
  assert.equal(stars.lights().length,2);
  const foe=stars.place(0,6);
  stars.tap();
  foe.x+=2;stars.tick(36);
  assert.equal(stars.strikes().length,2,'flying stars steer after a moving target');
  assert(!stars.sim.hud().lamp.ready);
  assert.deepEqual(stars.cues,['star']);
}

// Wall blocks both way out and return. A lateral target can be caught by
// the second-rank wave even though the first would have skimmed past it.
for(const rank of [1,2,3]){
  const {sim,place,tap,tick,dash,strikes}=arena('tide',rank,'bow',{room:{canWalk:(_,z)=>z<6}});
  for(let i=0;i<3;i++){place(0,1.8);tap()}
  const near=place(0,4),far=place(1,7);
  near.x=1.35+(near.hurtRadius??near.radius);
  dash();tick(70);
  assert.equal(strikes().length,rank-1);
  assert.equal(far.hp,far.maxHp);
  assert(!sim.hud().lamp.ready);
}

// Only an actual near miss arms the afterimage, and its center is captured
// at contact, rather than being dragged along by the rest of the dash.
for(const rank of [1,2,3]){
  const {hero,sim,place,tick,dash,strikes,cues}=arena('echo',rank);
  const foe=place(0,1.7);
  Object.assign(foe,{kitStunUntil:0,windDuration:.45,windLeft:3.5/60,pattern:'swing',
    projectiles:[],swingReach:6,aim:Math.PI,profile:{sweep:Math.PI}});
  dash(-1);tick(4);
  const ghost=sim.fx.find(f=>f.type==='lampEcho');
  assert(ghost&&!sim.hud().lamp.ready);
  Object.assign(foe,{kitStunUntil:100,z:ghost.z+1.8});
  const edge=place(1,0);
  edge.x=2.7+(edge.hurtRadius??edge.radius);
  tick(14);
  assert.equal(strikes().length,0);
  assert(Math.abs(hero.z-ghost.z)>1.4);
  tick(38);
  assert.equal(strikes().length,[0,1,2,4][rank]);
  assert.deepEqual(cues,['echo']);
  tick(128);
  assert(sim.hud().lamp.ready);
}
for(const id of ['star','tide']){
  const {sim,tick,place,strikes,lights}=arena(id,2,'bow',{attackMode:'draw'});
  assert(sim.useSkill(0));tick(34);
  place(0,2);assert(sim.attackDown());tick(90);assert(sim.attackUp());tick(48);
  assert.equal(strikes().length,0,'charged attacks do not spend stars');
  assert.equal(lights().length,id==='star'?1:0);
  assert.equal(sim.hud().lamp.ratio,id==='star'?1/3:0);
}
for(const fps of [30,60,120]){
  const {sim,place,tap,lights,strikes}=arena('star',1,'sword',{fps,extra:{artUnlocks:{first:false,second:false}}});
  assert(!sim.useSkill(0));
  for(let i=0;i<4;i++){place(0,1.7);tap()}
  assert.equal(lights().length,1,'the opening room works before learning any arts');
  place(0,1.7);tap();
  assert.equal(strikes().length,1);
}
for(const [rank,count] of [[1,2],[2,2],[3,3]]){
  const {sim,tick,lights,tap}=arena('star',rank);
  assert(sim.useSkill(0));tick(40);
  assert(sim.useSkill(1));tick(40);
  assert.equal(lights().length,count);
  assert.equal(sim.hud().lamp.ratio,count/(rank===1?2:3));
  tap();
  assert.equal(lights().length,count,'no target, keep the orbit');
}
for(const skip of [{training:true},{room:{bellStage:true}},{room:{lab:true}},{room:{practiceDrill:true}}]){
  assert.equal(arena('tide',3,'sword',skip).sim.hud().lamp,null);
}
for(const id of [null,'unknown'])assert.equal(arena(id).sim.hud().lamp,null);
console.log('Campaign lamps: real dodges, pierce and return, tracking, sealed arts, five classes and practice isolation passed.');
