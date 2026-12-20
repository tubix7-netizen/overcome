import assert from 'node:assert/strict';
import {createFight} from '../fight.js';

function arena(first,second,evadeSkill=0){
  const hero={weapon:'greatsword',x:0,z:0,angle:0,critChance:0,maxDashes:2,evadeSkill,
    artUnlocks:{first:true,second:true},techniques:{first,second},learnedTechniques:[first,second]};
  const hits=[],cues=[];
  const room={canWalk:()=>true,bellStage:{waves:[['shade']]}};
  const sim=createFight({hero,room,training:true,kind:'normal',controls:{attackMode:'rapid'},
    onHit:h=>hits.push(h),onCue:c=>cues.push(c.kind)});
  function tick(n){while(n--)sim.update(1/60)}
  tick(30);
  const foe=sim.actors[1];
  function place(){
    Object.assign(foe,{x:hero.x,z:hero.z+1.8,anchor:true,hp:10000,maxHp:10000,
      kitStunUntil:999,vx:0,vz:0,stagger:0});
  }
  place();
  tick(25); // Let the starting protection expire before any dodge.
  return {hero,sim,foe,hits,cues,tick,place};
}

// A distant peak or blocked first hit cannot grant the close-range cover.
for(const [z,ward,covered] of [[1.8,false,true],[1.8,true,false],[5.1,false,false]]){
  const {hero,sim,foe,hits,tick}=arena('origin','war-cry');
  Object.assign(foe,{z:hero.z+z,ward});
  assert(sim.useSkill(0));tick(24);
  if(!ward)assert(hits.length);
  assert.equal(hero.aegisUntil>sim.elapsed,covered);
  tick(20);
  assert(!(hero.aegisUntil>sim.elapsed));
}

// Time a complete 1-2-3 cycle between two first contacts, including recovery.
function cycle(cry,opening=false){
  const {sim,hits,tick,place,foe}=arena('origin','war-cry');
  if(opening)foe.exposedUntil=100;
  if(cry)assert(sim.useSkill(1));
  tick(24);
  assert(sim.attackDown());
  let hint=false;
  for(let i=0;i<110;i++){
    place();tick(1);
    const {linkHint}=sim.hud();
    assert(!linkHint.includes('모아치기'),'rapid mode cannot charge');
    if(linkHint.includes('직접 피해'))hint=true;
  }
  assert.equal(hint,opening);
  const strikes=hits.filter(h=>h.kind==='weapon');
  assert(strikes.length>=4);
  assert(strikes[2].damage>strikes[0].damage);
  return {frames:Math.round((strikes[3].contactAt-strikes[0].contactAt)*60),
    damage:strikes.slice(0,3).map(h=>h.damage)};
}
const plain=cycle(false),cry=cycle(true);
assert.deepEqual(cry.damage,plain.damage);
const exposed=cycle(false,true);
for(let i=0;i<3;i++){
  const expected=plain.damage[i]*1.12*(i===2?1.25:1);
  assert(Math.abs(expected-exposed.damage[i])<=1.1,'extra bonus on direct third swing only');
}
assert(Math.abs(cry.frames-plain.frames/1.25)<=2,'War Cry haste must include recovery');

// An early utility tap and a basic tap should both wait for the spin to end.
{
  const {sim,hits,tick}=arena('cyclone','war-cry');
  assert(sim.useSkill(0));tick(6);
  assert(sim.useSkill(1));tick(3);
  assert(sim.attackDown()&&sim.attackUp());tick(90);
  assert(sim.fx.some(f=>f.kit==='cyclone'));
  assert.equal(sim.hud().skillCooldowns[1],0);
  assert(hits.length>=7&&hits.every(h=>h.kind==='skill'&&h.damage===8));
  tick(60);
  assert(!sim.fx.some(f=>f.kit==='cyclone'));
  assert(sim.hud().skillCooldowns[1]>0);
  assert.equal(hits.filter(h=>h.kind==='weapon').length,1);
  assert.equal(sim.queuedControls,0);
}

// Evade an actual swing. A damaging utility spends the bonus even when its
// damage arrives later, while War Cry leaves it for the following fissure.
function evade(utility,bonus){
  const {hero,sim,foe,hits,cues,tick,place}=arena('origin',utility,bonus);
  Object.assign(foe,{anchor:false,angle:Math.PI,windLeft:.01,windDuration:.5,kitStunUntil:0,
    pattern:'swing',swingReach:2.1,aim:Math.PI,projectiles:[],damage:12});
  function dash(){assert.equal(sim.mobilityDown(),true);sim.mobilityUp()}
  dash();tick(15);
  assert(cues.includes('evade'));
  assert.equal(hero.hp,hero.maxHp);
  place();assert(sim.useSkill(1));tick(15);
  if(utility==='living-rock')dash();
  tick(65);
  const first=hits[0]?.damage;
  hits.length=0;
  hero.x+=10;place(); // Move both actors clear of remaining pillar ticks.
  assert(sim.useSkill(0));tick(14);
  assert.equal(hits.length,1);
  return {first,next:hits[0].damage};
}
for(const utility of ['origin','iron-stance','living-rock','war-cry']){
  const base=evade(utility,0),boost=evade(utility,.5);
  if(utility==='war-cry'){
    assert.equal(boost.first,undefined);
    assert(Math.abs(boost.next-base.next*1.5)<=1);
  }else{
    assert(base.first>0&&Math.abs(boost.first-base.first*1.5)<=1,utility);
    assert.equal(boost.next,base.next,utility+' must spend its evade bonus only once');
  }
}
console.log('Greatsword recovery, Cyclone queue, and perfect-dodge damage for four utilities passed.');
