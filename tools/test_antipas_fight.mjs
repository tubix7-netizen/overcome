import assert from 'node:assert/strict';
import {createFight} from '../fight.js';
import {antipasTrialStages} from '../pergamum-trial.js';

const arena={canWalk:(x,z,r)=>Math.abs(x)+r<10&&Math.abs(z)+r<10};
const step=(sim,count=1)=>{for(let i=0;i<count;i++)sim.update(1/60)};
const settings={room:arena,kind:'antipasTrial',church:'pergamum',difficulty:'hard',rank:2};
assert.equal(antipasTrialStages.length,8);
const events=[],deaths=[],hits=[];
let wins=0,loses=0;
const hero={x:0,z:0,weapon:'wand',hp:800,maxHp:800,attackBonus:42,mana:90};
const sim=createFight({...settings,hero,onEncounter:e=>events.push(e),onHit:h=>hits.push(h),
  onKill:e=>deaths.push(e.role),onWin:()=>wins++,onLose:()=>loses++});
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
    const victim=foes[0];
    for(const [i,foe] of foes.entries())Object.assign(foe,{x:i?7:.05,z:i?-7:1.85,speed:0,recover:120});
    const startHp=victim.hp;
    step(sim,125);
    assert(victim.hp<startHp&&hits.some(h=>h.kind==='companion'&&h.damage>0),'the ally must land real contact without a player attack');
    const familiarIds=new Set();
    for(let i=0;i<6;i++){
      sim.attackDown();step(sim,49);sim.attackUp();step(sim,38);
      for(const a of sim.actors)if(a.role==='familiar')familiarIds.add(a.id);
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
step(sim,220);assert.equal(wins,1);assert.equal(loses,0);
assert.equal(sim.locked,false);
assert.equal(sim.actors.find(a=>a.role==='antipas'),companion);

let fail=0,won=0;
const fragile={x:0,z:0,hp:1,maxHp:1,weapon:'sword'};
const doomed=createFight({...settings,hero:fragile,onLose:()=>fail++,onWin:()=>won++});
step(doomed,60*30);
assert.equal(fail,1);assert.equal(won,0);assert.equal(doomed.hud().antipasJoined,false);

const veteran={x:0,z:0,hp:5000,maxHp:5000,weapon:'scales',attackBonus:3000};
const waves=[],kills=[];let victorious=0;
const playable=createFight({...settings,hero:veteran,onEncounter:e=>waves.push(e.trialWave),onWin:()=>victorious++,onKill:e=>kills.push(e)});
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
console.log('Eight escalating trial waves, two solo waves, ally arrival at wave three, real companion attacks, familiar eviction, defeat and full combat victory passed.');
