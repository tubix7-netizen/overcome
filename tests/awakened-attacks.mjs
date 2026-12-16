// node tests/awakened-attacks.mjs
import assert from 'node:assert/strict';
import {createFight} from '../fight.js';
import {createLabMeter} from '../lab-meter.js';

function run(weapon,{evolved=false,mounted=false,canWalk=()=>true,hz=60}={}){
  const hero={x:0,z:0,angle:0,weapon,evolved,hp:400,maxHp:400,mana:10,maxMana:100,
    mountUnlocked:true,mountCharge:100};
  const events=new Set(),shots=new Map();
  const room={lab:true,labMeter:createLabMeter(3,weapon),spawn:{x:0,z:0},canWalk,practiceDrill:true};
  if(mounted)room.labMeter.score.seconds=60; // Allow a full ride before the measurement clock stops.
  const sim=createFight({hero,room,training:true,kind:'normal'});
  const step=seconds=>{
    for(let n=0;n<Math.round(hz*seconds);n++){
      sim.update(1/hz);
      for(const event of sim.fx){
        if(event.shot)shots.set(event.id,event);
        else events.add(event);
      }
    }
  };
  step(.1);
  const foes=sim.actors.slice(1);
  assert.equal(foes.length,3);
  for(const [j,e] of foes.entries())Object.assign(e,{x:0,z:23+j,kitStunUntil:100});
  if(mounted)assert(sim.activateMount());
  function tap(seconds=.7){
    assert(sim.attackDown());assert(sim.attackUp());step(seconds);
  }
  return {hero,foes,sim,step,tap,events:()=>[...events],shots:()=>[...shots.values()]};
}
const hurt=e=>e.hp<e.maxHp;
for(const hz of [30,60,120]){
  // The first two strikes set up the fire cross. Test a movable body,
  // then verify the third strike retains its original crossing blades.
  for(const evolved of [false,true]){
    const {foes:[a,b],tap,hero,shots}=run('greatsword',{evolved,hz});
    Object.assign(a,{z:2.8,anchor:false});
    Object.assign(b,{x:1.3,z:2.3});
    tap(.55);
    assert(hurt(a)&&hurt(b));
    assert(evolved?a.z<2.25:a.z>2.8);
    assert.equal(b.x,1.3);assert.equal(b.z,2.3);
    tap(.55);assert.equal(hero.combo,2);
    tap(.55);assert.equal(hero.combo,3);
    assert.equal(shots().filter(p=>p.art==='greatsword'&&p.type==='crescent').length,evolved?2:0);
  }
  // Only the nearest unobstructed enemy receives the bolt's discharge.
  for(const evolved of [false,true]){
    const {foes:[a,b,c],tap,events}=run('scales',{evolved,hz});
    a.z=3;
    Object.assign(b,{x:1.8,z:3});
    Object.assign(c,{x:-2.4,z:3});
    tap();
    assert(hurt(a));assert.equal(hurt(b),evolved);assert(!hurt(c));
    assert.equal(events().filter(f=>f.type==='shock'&&f.toX===b.x).length,+evolved);
  }
  // A single volley can only drop one star, even if all three bolts land.
  {
    const {foes:[a,b],tap,events}=run('scales',{mounted:true,hz});
    a.z=2;
    Object.assign(b,{x:2.7,z:2,anchor:false});
    tap();
    const stars=events().filter(f=>f.technique==='night-star');
    assert.equal(stars.length,1);
    assert(stars[0].strikeAt>0&&stars[0].strikeAt<stars[0].duration);
    assert(b.x<2.1&&hurt(b));
  }
  // Circle seams do not double-hit. The furthest enemy is out of blade range.
  {
    const {foes:[a,b,c],tap,events}=run('greatsword',{mounted:true,hz});
    a.z=1.9;b.z=3;c.z=6;
    tap();
    const fissures=events().filter(f=>f.technique==='crimson-fault');
    assert.equal(fissures.length,3);
    assert(fissures.every((f,i)=>!i||f.z>fissures[i-1].z&&f.strikeAt>fissures[i-1].strikeAt));
    for(const e of [a,b,c]){
      assert(hurt(e));
      assert.equal(events().filter(f=>f.impactOwner===e&&f.impactForm==='fire').length,1);
    }
  }
}
{
  const solo=evolved=>{
    const {foes:[a,b],hero,tap}=run('scales',{evolved,canWalk:x=>x<.8});
    a.z=3;Object.assign(b,{x:1.8,z:3});
    tap();assert(!hurt(b));
    return hero.mana;
  };
  assert(Math.abs(solo(true)-solo(false)-3)<1e-6);
}
{
  const {foes:[a,b],tap}=run('scales',{evolved:true});
  a.z=3;a.ward=true;Object.assign(b,{x:1.8,z:3});
  tap();assert(!a.ward&&!hurt(a)&&!hurt(b));
}
{
  // Pierce can make a second direct hit, not a second lightning discharge.
  const {foes:[a,b,c],hero,tap,events}=run('scales',{evolved:true});
  hero.familyCounts={scout:2};
  a.z=2;b.z=4;Object.assign(c,{x:1.6,z:2});
  tap();assert(hurt(a)&&hurt(b)&&hurt(c));
  assert.equal(events().filter(f=>f.type==='shock').length,1);
}
{
  const {foes:[a],tap}=run('greatsword',{evolved:true});
  Object.assign(a,{z:2.7,ward:true,anchor:false});
  tap();assert(!a.ward&&!hurt(a));assert.equal(a.z,2.7);
}
for(const weapon of ['greatsword','scales']){
  const {foes:[a,b],hero,tap,step,events}=run(weapon,{mounted:true,canWalk:(_,z)=>z<3.1});
  a.z=2;b.z=3.6;
  tap();assert(hurt(a)&&!hurt(b));
  step(hero.mountTime+.1);assert(!hero.mounted);
  const n=events().length;
  tap();
  assert(!events().slice(n).some(f=>f.technique==='night-star'||f.technique==='crimson-fault'));
}
console.log('Warrior pulls, three shared fissures, single-discharge bolts and mounted gravity stars passed.');
