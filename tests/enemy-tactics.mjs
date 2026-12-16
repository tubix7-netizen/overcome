// Exercise the real wave spawner, AI and warnings with isolated lineups.
import assert from 'node:assert/strict';
import {createFight} from '../fight.js';

function scene(roles,{rank=3,hz=60,kind='normal',champion=false,openingDrill=false,difficulty='normal'}={}){
  const hero={x:0,z:0,hp:1e5,maxHp:1e5,weapon:'sword'};
  const room={id:1,layoutSeed:1,openingDrill,canWalk:()=>true,bellStage:{waves:[Object.assign(roles,{champion})]}};
  const fight=createFight({hero,room,church:'ephesus',kind,training:true,rank,difficulty});
  const tick=(n=1)=>{for(let i=0;i<n;i++)fight.update(1/hz)};
  function until(done){
    for(let n=0;n<10*hz;n++){if(done())return;tick()}
    assert.fail('No action within ten seconds: '+roles);
  }
  const foes=()=>fight.actors.filter(a=>a!==hero&&a.hp>0);
  until(()=>foes().length===roles.length);
  const group=foes(),e=group[0];
  for(const [i,actor] of group.entries())Object.assign(actor,{x:0,z:-4-i,recover:0});
  const cues=()=>fight.fx.filter(p=>p.warningGroup===e.id);
  return {hero,fight,room,tick,until,e,group,cues};
}

// The parry lesson stays intact. Later squads use one, then two runners,
// without changing the number or order of their members.
for(const [rank,difficulty,count] of [[0,'normal',0],[1,'normal',1],[3,'normal',2],[0,'hard',2]]){
  const {group}=scene(['shade','shade','shade'],{rank,difficulty});
  assert.equal(group.filter(e=>e.interceptor).length,count);
}
{
  const {e,tick,fight,group}=scene(['opening_archer','shade','shade'],{rank:0,openingDrill:true});
  fight.move(1,0);tick();
  assert.equal(e.pattern,'bolt');
  assert.equal(e.projectiles.length,1);
  assert.equal(e.projectiles[0].speed,4.1);
  assert(!group.some(actor=>actor.interceptor));
}
// Existing heavy attack capacity still applies to the extra choices.
{
  const {group,tick}=scene(['shade','shade','warden']);
  Object.assign(group[0],{x:-2,z:-3});Object.assign(group[1],{x:2,z:-3});
  tick();
  assert.equal(group.filter(e=>e.windLeft>0).length,2);
  assert.equal(group[2].actions,0);
}
for(const hz of [30,60,120]){
  for(const stepAside of [true,false]){
    const {hero,e,cues,tick,until,fight}=scene(['shade'],{hz});
    until(()=>e.windLeft>0);assert.equal(e.pattern,'rush');assert(e.windDuration>=.64);
    const lane=cues()[0];
    assert.equal(lane.type,'dangerLane');assert(lane.range>=4);
    if(stepAside)fight.move(-1,0);
    tick(hz/3);
    assert.equal(cues()[0].angle,lane.angle);
    until(()=>e.rushTime>0);
    until(()=>!e.rushTime);
    assert.equal(hero.hp===hero.maxHp,stepAside);
  }
  // Seers move laterally between shots, then paint both a lead and a
  // direct ray. Reversing the stick cannot rotate the announced lanes.
  {
    const {e,fight,tick,until,cues}=scene(['seer'],{hz});
    e.recover=.36;fight.move(1,0);tick(hz/5);
    assert(Math.abs(e.x)>.02);
    until(()=>e.windLeft>0);
    const rays=()=>cues().map(p=>p.angle);
    const atStart=rays();
    assert.equal(atStart.length,2);
    fight.move(-1,0);tick(hz/5);
    assert.deepEqual(rays(),atStart);
    e.windLeft=0;e.recover=0;e.z=-4;
    until(()=>e.windLeft>0);assert.equal(e.pattern,'fan');
  }
  for(const reverse of [true,false]){
    const {hero,e,tick,fight,until,cues}=scene(['warden'],{hz});
    e.recover=.15;fight.move(1,0);
    until(()=>e.windLeft>0);
    assert.equal(e.pattern,'rain');
    const x=cues()[0].x;
    assert(x>hero.x+2);
    if(reverse)fight.move(-1,0);
    tick(hz/5);assert.equal(cues()[0].x,x);
    until(()=>!e.windLeft);
    assert.equal(hero.hp===hero.maxHp,reverse);
  }
}
// A named melee captain catches a running target on the follow-up.
{
  const {e,tick}=scene(['chain_hound'],{champion:true});
  Object.assign(e,{actions:1,pattern:'rush'});
  tick();assert.equal(e.pattern,'rain');
  assert(e.windDuration>=.60);
}
// A distant follow-up slash becomes a telegraphed landing. The replacement
// is chosen before display; it cannot follow a second change of direction.
for(const blocked of [true,false]){
  const {hero,e,fight,tick,until,room,cues}=scene(['nicolas'],{kind:'boss'});
  Object.assign(e,{stage:3,z:-6});
  until(()=>e.cast?.index===1);
  Object.assign(hero,{x:4,z:0});
  if(blocked)room.canWalk=(_x,z)=>Math.abs(z+3)>.45;
  until(()=>e.cast?.index===2);
  assert.equal(e.cast.beat.kind,blocked?'swing':'rain');
  if(!blocked){
    assert(e.cast.beat.leap&&e.windDuration>=.9);
    const x=cues()[0].x;
    fight.move(1,0);tick(20);
    assert.equal(cues()[0].x,x);
    until(()=>e.cast?.index===3);
    assert.equal(e.x,x);
  }
}
// The late reply forecasts uninterrupted movement. Turning beats it.
for(const reverse of [true,false]){
  const {hero,e,fight,tick,until,cues}=scene(['nicolas'],{kind:'boss'});
  e.rotation=['rain'];
  until(()=>e.cast?.index===1);
  hero.x=6;fight.move(1,0);
  until(()=>e.cast?.beat.intercept);
  const x=cues().at(-1).x;
  assert(x>hero.x+4);
  assert.match(fight.hud().bossTell,/방향을 바꿔/);
  const life=hero.hp;
  if(reverse)fight.move(-1,0);
  tick(15);assert.equal(cues().at(-1).x,x);
  until(()=>!e.cast);
  assert.equal(life===hero.hp,reverse);
}
console.log('Pursuit, crossfire, fixed predictions, time to evade, and late boss reprisals passed.');
