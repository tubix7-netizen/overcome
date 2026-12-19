import assert from 'node:assert/strict';
import {newGame,normalizeState} from '../journey.js';
import {createFight} from '../fight.js';
import {weaveEffects,weavePlan,createWeave,normalizeWeave} from '../weave.js';

const bad={trigger:'constructor',slots:['__proto__',5,'scout','any']};
assert.deepEqual(normalizeWeave(bad),{trigger:'rhythm',slots:['auto','auto','scout']});
const old=newGame();
old.run.weave={trigger:'charge',slots:['scout','kindler','basic']};
assert.deepEqual(normalizeState(JSON.parse(JSON.stringify(old))).run.weave,old.run.weave);
assert.deepEqual(weavePlan({weave:old.run.weave,familyCounts:{cantor:1,scout:2}}).slots,['scout','cantor','basic']);
const spec={weave:{trigger:'rhythm',slots:['warder','cantor']},familyCounts:{warder:2,cantor:1}};
const state=createWeave(spec),spread={};
for(let i=0;i<12;i++)state.prepare(.1,'rhythm',spread);
assert.equal(state.hud(.2).steps,1);
assert.equal(state.hud(3).steps,0);
state.prepare(4,'rhythm',{});state.prepare(5,'rhythm',{});state.prepare(6,'rhythm',{});
assert.equal(state.spend(11,1),null,'expired');
for(let t=12;t<=14;t++)state.prepare(t,'rhythm',{});
spec.mounted=true;
assert.equal(state.spend(14,0),null);
spec.mounted=false;
assert.deepEqual(state.spend(15,1),{id:'cantor',paired:false,refund:null});
assert.equal(state.spend(15,0),null);
assert.equal(state.prepare(16,'rhythm',{}),false);
assert.equal(state.hud(16).steps,0);

// Keep two targets inside the same sweep. The normal weapon, summons, buffs,
// shot travel, reaction system, cast costs and cooldowns run at 60 Hz.
function room({weapon='sword',id='basic',pieces=2,trigger='rhythm',training=false}={}){
  const hits=[],hero={x:0,z:0,weapon,artUnlocks:{first:true,second:true},critChance:0,
    familyCounts:{[id]:pieces},weave:{trigger,slots:[id,id,id]}};
  if(weapon==='scales')hero.spells=[{element:'fire',role:0},{element:'frost',role:1},{element:'storm',role:2}];
  const sim=createFight({hero,training,kind:'normal',room:{canWalk:()=>true},onHit:h=>hits.push(h)});
  const tick=n=>{while(n-->0)sim.update(1/60)};
  tick(30);
  const foes=sim.actors.filter(a=>a!==hero&&!a.ally);
  assert(foes.length>=2);
  const reset=()=>{for(const [i,enemy] of foes.entries())Object.assign(enemy,{
    x:hero.x+(i===0?0:i===1?.7:i*8),z:hero.z+1.85,kitStunUntil:999,anchor:true,vx:0,vz:0,hp:5000,maxHp:5000
  })};
  reset();
  function tap(){
    reset();
    assert(sim.attackDown()&&sim.attackUp(),weapon+' press');
    tick(39);
  }
  const status=()=>sim.hud().weave;
  function rhythm(){
    for(let i=1;i<=3;i++){
      tap();
      assert.equal(status()?.ready,i===3,weapon+' '+id+' tap '+i);
      if(i<3)assert.equal(status()?.steps,i,weapon+' spread');
    }
    reset();
  }
  function cast(slot=0){
    assert(sim.useSkill(slot),weapon+' '+slot+' skill');
    tick(9);
    assert.equal(status().used,id,weapon+' consumed');
    assert.equal(status().ready,false);
  }
  function swing(){
    Object.assign(foes[0],{x:hero.x,z:hero.z+1.35,angle:Math.PI,windLeft:.05,windDuration:.5,
      pattern:'swing',swingReach:4,aim:Math.PI,projectiles:[],damage:12,anchor:false,stagger:0,kitStunUntil:0});
  }
  return {sim,hero,hits,foes,cast,rhythm,status,tick,tap,swing,reset};
}
assert.equal(room({training:true}).status(),null);
for(const weapon of ['bow','wand','scales','sword','greatsword']){
  const f=room({weapon,id:'basic'});
  f.rhythm();
  f.hero.mana=0;assert.equal(f.sim.useSkill(0),false);
  assert.equal(f.status().ready,true);
  f.hero.mana=50;
  const slot=weapon==='scales'?2:0,cost=f.sim.hud().skillCosts[slot];
  f.cast(slot);
  assert.ok(f.hero.mana>=50-cost+7.9);
}
for(const id of Object.keys(weaveEffects).filter(id=>id!=='basic')){
  for(const pieces of [1,2]){
    const f=room({id,pieces});
    f.rhythm();
    f.cast(1);
    if(id==='watchman'){
      assert(f.status().shield>(pieces===2?1:.5));
      f.swing();f.tick(6);assert.equal(f.hero.hp,f.hero.maxHp);assert(!f.status().shield);
    }
    if(id==='wayfarer'){
      assert(f.status().dash>2);
      f.sim.move(0,1);f.sim.mobilityDown();f.sim.mobilityUp();f.tick(15);
      assert(!f.status().dash);
    }
    if(id==='cantor')assert(f.foes[0].chill>0);
    f.tick(110);
    const strikes=f.hits.filter(h=>h.passive&&h.who==='enemy');
    if(id!=='cantor')assert(strikes.length>0,id+' combat effect');
    if(id==='scout')assert.equal(strikes.length,pieces===1?2:3,'two/three follow-up arrows');
    assert.equal(f.status().steps,0,'passive hits must not prepare a new chain');
  }
}
{
  const f=room({trigger:'evade',id:'warder'});
  f.tap();assert(!f.status().ready);
  f.swing();f.sim.move(0,-1);assert(f.sim.mobilityDown());f.sim.mobilityUp();f.tick(7);
  assert(f.status().ready,'actual perfect dodge');
  f.tick(15);f.reset();f.cast(0);
}
for(const weapon of ['bow','wand','scales','sword','greatsword']){
  const f=room({weapon,trigger:'charge'});
  assert(f.sim.attackDown());f.tick(182);f.reset();
  assert.equal(f.sim.hud().charge,3,weapon+' charged');
  assert(f.sim.attackUp());f.tick(65);
  assert(f.status().ready&&f.status().empowered,weapon+' charged contact');
  f.cast(0);
}
console.log('Weave passed: release deduplication, save, timeout, commitment, six 1/2-piece families, five weapons, three spells and dodge.');
