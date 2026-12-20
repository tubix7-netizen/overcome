import assert from 'node:assert/strict';
import {createFight} from '../fight.js';
import {finishers,fusionFor} from '../weave-paths.js';

// Two durable targets share each sweep. Run actual input, animation timing,
// projectile travel, mana and cooldowns on the simulation's 60 Hz clock.
function room({weapon='sword',attackMode='chain',slots=['scout','cantor','kindler'],
    trigger='rhythm',lab=false,labWeave=false,training=lab}={}){
  const hits=[],hero={x:0,z:0,weapon,artUnlocks:{first:true,second:true},critChance:0,
    mountUnlocked:true,mountCharge:100,labWeave,weave:{trigger,slots},
    familyCounts:Object.fromEntries(slots.filter(id=>id!=='basic').map(id=>[id,1]))};
  if(weapon==='scales')hero.spells=['fire','frost','storm'].map((element,role)=>({element,role}));
  const sim=createFight({hero,training,controls:{attackMode},kind:'normal',
    room:{canWalk:()=>true,lab,practiceDrill:lab},onHit:h=>hits.push(h)});
  const tick=n=>{while(n-->0)sim.update(1/60)};
  const status=()=>sim.hud().weave;
  tick(30);
  const foes=sim.actors.filter(e=>e!==hero&&!e.ally);
  assert.ok(foes.length>=2);
  const place=(distance=1.85)=>foes.forEach((foe,i)=>Object.assign(foe,{
    x:hero.x+(i<2?i*.7:8*i),z:hero.z+distance,kitStunUntil:999,anchor:true,vx:0,vz:0,hp:5000,maxHp:5000}));
  function tap(){
    place();assert(sim.attackDown()&&sim.attackUp());tick(39);
  }
  function prepare(){
    tap();tap();tap();
    assert(status().ready);
    place();
  }
  function cast(index){
    place();assert(sim.useSkill(index));tick(35);
    assert(sim.hud().skillCooldowns[index]>0);
  }
  function open(index=0){
    prepare();cast(index);
    const {used,ready,follow}=status();
    assert.equal(used,slots[index]);
    assert(!ready&&follow&&!status().result);
    assert.equal(follow.id,used);
    assert.equal(follow.slot,index);
    assert(follow.seconds>3&&follow.seconds<4);
    assert.equal(follow.rapid,attackMode==='rapid');
  }
  function charge(level=2,distance=1.85){
    assert(sim.attackDown());
    for(let i=0;i<150&&sim.hud().charge<level;i++)tick(1);
    assert.equal(sim.hud().charge,level);
    place(distance);assert(sim.attackUp());
  }
  function expectResult(expected){
    assert.equal(status().result?.name,expected.name);
    assert(!status().follow&&!status().ready);
  }
  return {hero,sim,foes,hits,tick,tap,place,prepare,cast,open,charge,status,expectResult};
}

const originalRandom=Math.random;
let seed=53;
Math.random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
try{
  for(const weapon of ['sword','greatsword','bow','wand','scales']){
    const f=room({weapon});
    f.open();f.charge();f.tick(35);
    assert(f.hits.some(h=>h.charged&&h.chargeLevel===2&&!h.passive),weapon);
    f.expectResult(finishers.scout);
    f.cast(1); // A second skill cannot claim the already-spent opportunity.
    assert(!f.status().follow);
    assert.notEqual(f.status().result?.name,fusionFor('scout','cantor').name);

    const r=room({weapon,attackMode:'rapid',trigger:'charge'});
    r.open();
    for(const count of [1,2]){
      r.tap();
      assert.equal(r.status().follow?.steps,count,weapon+' spread or summon counted twice');
    }
    r.tap();r.expectResult(finishers.scout);
  }

  for(const trigger of ['charge','evade']){
    const f=room({trigger});
    f.place();
    if(trigger==='charge'){
      f.charge(3);f.tick(35);
      assert(f.status().empowered);
    }else{
      f.tap();
      Object.assign(f.foes[0],{x:f.hero.x,z:f.hero.z+1.35,angle:Math.PI,windLeft:.05,windDuration:.5,
        pattern:'swing',swingReach:4,aim:Math.PI,projectiles:[],damage:12,anchor:false,stagger:0,kitStunUntil:0});
      f.sim.move(0,-1);assert(f.sim.mobilityDown());f.sim.mobilityUp();f.tick(22);f.sim.move(0,0);
    }
    assert(f.status().ready);
    f.cast(0);f.cast(1);f.expectResult(fusionFor('scout','cantor'));
  }
  const families=['scout','watchman','warder','cantor','wayfarer','kindler'];
  for(const a of families)for(const b of families)if(a!==b){
    const f=room({slots:[a,b]});
    f.open();f.cast(1);f.expectResult(fusionFor(a,b));
    f.tick(95);
    assert(!f.status().result&&!f.status().follow);
  }
  for(const [from,to] of [[0,2],[2,1]]){
    const f=room({weapon:'scales'});
    f.open(from);
    const ids=f.status().slots;
    f.cast(to);f.expectResult(fusionFor(ids[from],ids[to]));
  }
  {
    const f=room();
    f.open();
    assert(!f.sim.useSkill(0)); // still cooling down
    f.hero.mana=0;
    assert(!f.sim.useSkill(1));
    assert(f.status().follow&&!f.status().result);
    f.sim.restoreMana(50);
    const before=f.hero.mana,cost=f.sim.hud().skillCosts[1];
    assert(f.sim.useSkill(1));
    assert(f.status().follow&&!f.status().result); // not yet committed
    f.tick(12);
    assert(Math.abs(f.hero.mana-(before-cost))<1,'pay the normal cast cost once');
    f.expectResult(fusionFor('scout','cantor'));
  }
  {
    const f=room({weapon:'greatsword'});
    f.open();
    assert(f.sim.hud().bladeStep&&f.sim.useSkill(0));
    f.tick(35);
    assert(f.status().follow&&!f.status().result,'extra blade tap');
  }
  for(const slots of [['scout','scout'],['scout','basic'],['basic','cantor']]){
    const f=room({slots});
    f.open();f.cast(1);
    assert(f.status().follow&&!f.status().result);
    f.charge();f.tick(35);f.expectResult(finishers[slots[0]]);
  }
  {
    const f=room({attackMode:'draw'});
    f.open();f.charge(1);f.tick(35);
    assert(f.status().follow&&!f.status().result,'one tier too low');
    f.charge(2,18);f.tick(35);
    assert(f.status().follow&&!f.status().result,'miss');
    f.charge(2);f.tick(30);f.expectResult(finishers.scout);
  }
  {
    // A slow projectile released before the opener must not advance rapid fire.
    const f=room({weapon:'bow',attackMode:'rapid'});
    f.prepare();f.place(12);f.hits.length=0;
    assert(f.sim.attackDown()&&f.sim.attackUp());f.tick(9);
    assert(f.sim.useSkill(1));f.tick(12);
    assert(!f.hits.some(h=>h.kind==='weapon')&&f.status().follow);
    f.tick(25);
    assert(f.hits.some(h=>h.kind==='weapon'&&!h.passive));
    assert.equal(f.status().follow.steps,0);
  }
  {
    // Conversely the scales' falling weight qualifies at impact, not launch.
    const f=room({weapon:'scales',attackMode:'draw'});
    f.prepare();f.charge(2,7);f.tick(12);
    assert(f.sim.useSkill(1));f.tick(8);
    assert(f.status().follow);
    f.tick(20);f.expectResult(finishers.cantor);
  }
  {
    // The second art can be locked during the first church.
    const f=room({slots:['basic','basic']});
    f.hero.artUnlocks.second=false;f.open();
    assert(!f.sim.useSkill(1));
    f.charge();f.tick(35);f.expectResult(finishers.basic);
  }
  {
    const f=room();
    f.open();f.tick(218);
    assert(!f.status().follow);
    f.cast(1);assert(!f.status().result);
  }
  {
    const f=room();
    f.open();
    assert(f.sim.activateMount());assert.equal(f.status(),null);
    f.cast(1);assert.equal(f.status(),null);
  }
  {
    const f=room();
    f.open();
    const next=createFight({hero:f.hero,kind:'normal',room:{canWalk:()=>true}});
    next.update(.10);
    const state=next.hud().weave;
    assert(!state.ready&&!state.follow&&!state.result);
  }
  assert.equal(room({lab:true}).status(),null);
  assert.equal(room({training:true,labWeave:true}).status(),null);
  const lab=room({lab:true,labWeave:true});
  lab.open();lab.cast(1);lab.expectResult(fusionFor('scout','cantor'));
}finally{Math.random=originalRandom}
console.log('Five weapons, repeat mode, all 30 ordered pairings, late hits, spell slots, costs, timeout, room change and lab passed.');
