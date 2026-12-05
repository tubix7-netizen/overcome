import assert from 'node:assert/strict';
import {createFight} from '../fight.js';
import {antipasEvacuationGoal,antipasTrialStages,createAntipasRescue} from '../pergamum-trial.js';

const arena={canWalk:(x,z,r)=>Math.abs(x)+r<10&&Math.abs(z)+r<10};
const step=(sim,count=1)=>{for(let i=0;i<count;i++)sim.update(1/60)};
const settings={room:arena,kind:'antipasTrial',church:'pergamum',difficulty:'hard',rank:2};
assert.equal(antipasTrialStages.length,8);
const events=[],deaths=[],hits=[],arrivals=[];
let wins=0,loses=0;
const hero={x:0,z:0,weapon:'wand',hp:800,maxHp:800,attackBonus:42,mana:90};
const sim=createFight({...settings,hero,onEncounter:e=>e.rescueProgress?arrivals.push(e.rescuedGroups):events.push(e),onHit:h=>hits.push(h),
  onKill:e=>deaths.push(e.role),onWin:result=>{assert.equal(result.rescuedGroups,antipasEvacuationGoal);wins++},onLose:()=>loses++});
assert.equal(sim.hud().antipasJoined,false);
assert(!sim.actors.some(a=>a.role==='antipas'));
let companion;
for(let wave=1;wave<=8;wave++){
  for(let i=0;i<200&&events.length<wave;i++)step(sim);
  assert.equal(events.length,wave);
  assert.equal(events.at(-1).trialWave,wave);
  assert.equal(events.at(-1).antipasJoined,wave===3);
  const hud=sim.hud();
  assert.equal(hud.wave,wave);
  assert.equal(hud.waves,8);
  assert.equal(hud.antipasJoined,wave>=3);
  const foes=sim.actors.filter(a=>!a.ally&&a!==hero&&a.hp>0);
  assert.deepEqual(foes.map(a=>a.role),antipasTrialStages[wave-1].foes);
  if(wave<=2){
    step(sim,60);
    assert(!sim.actors.some(a=>a.role==='antipas'));
    assert(!hits.some(h=>h.kind==='companion'));
  }
  if(wave===3){
    companion=sim.actors.find(a=>a.role==='antipas');
    assert(companion.ally&&companion.companion&&hud.companionName==='안디바');
    assert.equal(events.at(-1).speaker,'안디바');
    assert.equal(sim.actors.filter(a=>a.evacuee).length,2);
    Object.assign(companion,{x:.05,z:.92,angle:0});
    const victim=foes[0];
    for(const [i,foe] of foes.entries())Object.assign(foe,{x:i?7:.05,z:i?-7:1.85,speed:0,recover:120});
    Object.assign(foes[1],{x:-2.82,z:.61,anchor:true});
    const startHp=victim.hp;
    step(sim,125);
    assert(victim.hp<startHp&&hits.some(h=>h.kind==='companion'&&h.damage>0),'the ally must land real contact without a player attack');
    assert(sim.hud().rescueBlocked);
    assert.equal(sim.hud().rescuedGroups,0);
    for(const foe of foes)foe.hp=foe.maxHp=30000;
    const familiarIds=new Set();
    for(let i=0;i<6;i++){
      assert(sim.attackDown());
      for(let frame=0;frame<150&&sim.hud().charge<3;frame++)step(sim);
      assert.equal(sim.hud().charge,3,'the held first beat leaves enough time to fully charge the second');
      sim.attackUp();step(sim,114);
      const familiars=sim.actors.filter(a=>a.role==='familiar');
      assert(familiars.length<=3,'the charged orb respects the familiar cap');
      if(i>=1)assert.equal(familiars.length,3,'several fully charged orbs fill the cap');
      for(const familiar of familiars)familiarIds.add(familiar.id);
      assert(sim.actors.includes(companion),'summon eviction cannot remove Antipas');
    }
    assert(familiarIds.size>3,'test exercises familiar replacement at the cap');
  }
  if(wave>=3)assert.deepEqual(sim.actors.filter(a=>a.role==='antipas'),[companion]);
  if(wave===8){
    const leader=foes.find(a=>a.boss);
    assert.equal(leader.variantName,'놋풀무의 집행관');
    assert.equal(hud.bossName,leader.variantName);
    assert(leader.score.rush.beats.some(b=>b.kind==='ripple'));
  }
  // The real swing / real kill integration is exercised separately below.
  for(const foe of foes)foe.hp=0;
  step(sim,1);assert.equal(wins,0);
}
step(sim,30);
assert(sim.locked&&sim.hud().rescuedGroups<antipasEvacuationGoal,'the last kill cannot replace evacuation');
step(sim,220);assert.equal(wins,1);assert.equal(loses,0);
assert.equal(sim.locked,false);
assert.equal(sim.actors.find(a=>a.role==='antipas'),companion);
assert.deepEqual(arrivals,[1,2,3]);
assert(!sim.actors.some(a=>a.evacuee));

{
  const detour={canWalk:(x,z)=>Math.abs(x)>.35||z>1.40,findPath:(x,z,u,v)=>[{x:-.82,z:2.1},{x:.82,z:2.1},{x:u,z:v}]};
  const rescue=createAntipasRescue(detour);rescue.release(2);
  let passedBehindWall=false;
  for(let frame=0;frame<480&&rescue.rescuedGroups<1;frame++){
    rescue.step(1/60,[]);
    for(const actor of rescue.actors){
      assert(detour.canWalk(actor.x,actor.z));
      if(Math.abs(actor.x)<.30&&actor.z>1.40)passedBehindWall=true;
    }
  }
  assert(passedBehindWall&&rescue.rescuedGroups===1,'evacuees navigate around an obstructed direct route');
}

let fail=0,won=0;
const fragile={x:0,z:0,hp:1,maxHp:1,weapon:'sword'};
const doomed=createFight({...settings,hero:fragile,onLose:()=>fail++,onWin:()=>won++});
step(doomed,60*30);
assert.equal(fail,1);assert.equal(won,0);assert.equal(doomed.hud().antipasJoined,false);

const veteran={x:0,z:0,hp:5000,maxHp:5000,weapon:'scales',attackBonus:3000};
const waves=[],kills=[];let victorious=0;
const playable=createFight({...settings,hero:veteran,onEncounter:e=>{if(e.trialWave)waves.push(e.trialWave)},onWin:()=>victorious++,onKill:e=>kills.push(e)});
for(let i=0;i<60*160&&!victorious;i++){
  const nearest=playable.actors.filter(a=>a!==veteran&&!a.ally&&a.hp>0).sort((a,b)=>
    Math.hypot(a.x-veteran.x,a.z-veteran.z)-Math.hypot(b.x-veteran.x,b.z-veteran.z))[0];
  if(nearest){
    const x=nearest.x-veteran.x,z=nearest.z-veteran.z;
    playable.move(Math.hypot(x,z)>3?x:0,Math.hypot(x,z)>3?z:0);
    if(i%16===0){playable.attackDown();playable.attackUp()}
    if(i%90===0)playable.useSkill(0);
  }
  step(playable);
}
assert.equal(victorious,1,'all eight waves complete through normal controls');
assert.deepEqual(waves,[1,2,3,4,5,6,7,8]);
assert.equal(kills.length,antipasTrialStages.reduce((n,s)=>n+s.foes.length,0));
assert(kills.some(e=>e.boss&&e.variantName==='놋풀무의 집행관'));
assert.equal(new Set(kills.map(e=>e.rewardKey)).size,kills.length);
console.log('Eight waves, real companion attacks, blocked and routed evacuees, defeat, and full rescue passed.');
