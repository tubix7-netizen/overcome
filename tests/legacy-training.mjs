// node tests/legacy-training.mjs
import assert from 'node:assert/strict';
import {createFight} from '../fight.js';
import {trainingOptions,selectTraining,trainingFor} from '../legacy-training.js';

const hub={phase:'hub',hp:100,kills:1};
const state={totalKills:23,run:{...hub}};
assert.deepEqual(trainingOptions(state).map(t=>t.requirement),[25,150,350]);
assert.equal(selectTraining(state,'tailwind'),false);
for(const [id,kills] of [['tailwind',25],['opening',150],['rooted',350]]){
  state.totalKills=kills-1;
  assert.equal(selectTraining(state,id),true);
  assert.equal(trainingFor(state),id);
  assert.deepEqual(trainingOptions(state).filter(t=>t.selected).map(t=>t.id),[id]);
}
for(const change of [{phase:'combat'},{map:{}},{visitingVillage:true},{hp:0}]){
  assert.equal(selectTraining({...state,run:{...hub,...change}},'tailwind'),false);
}
assert.equal(selectTraining(state,'unknown'),false);
assert.equal(trainingFor({...state,training:'unknown'}),null);
assert.equal(trainingFor({...state,totalKills:348}),null);
const giant={...state,run:{...hub,weapon:'greatsword',artTraining:{'calling:greatsword':2}}};
assert.match(trainingOptions(giant).find(o=>o.selected).description,/거인의 뼈대/);
assert.equal(selectTraining(state,'rooted'),true);
assert.equal(trainingFor(state),null);

// Fight through the real contact, dodge and cooldown paths. Keep unrelated
// foes outside the lane so they cannot shove the hero or consume the hit.
function arena(legacyTraining,training=false){
  const hero={legacyTraining,x:0,z:0,critChance:0};
  const sim=createFight({hero,training,kind:'normal',room:{canWalk:()=>true}});
  const tick=n=>{for(let i=0;i<n;i++)sim.update(1/60)};
  tick(24);
  const foes=sim.actors.slice(1);
  foes.forEach((e,i)=>Object.assign(e,{x:i*2,z:19,hp:1e5,maxHp:1e5,kitStunUntil:100}));
  tick(24);
  function swing(dodge=false){
    const foe=foes[0];
    Object.assign(foe,{x:hero.x,z:hero.z+1.7,kitStunUntil:0,windDuration:.45,windLeft:3.5/60,
      pattern:'swing',projectiles:[],swingReach:6,aim:Math.PI,profile:{sweep:Math.PI}});
    if(dodge){
      sim.move(0,-1);
      assert.equal(sim.mobilityDown(),true);
      sim.mobilityUp();
    }
    tick(4);
    sim.move(0,0);
    Object.assign(foe,{z:19,kitStunUntil:100});
  }
  return {hero,sim,tick,foes,swing};
}
const close=(actual,expected)=>assert(Math.abs(actual-expected)<1e-6,actual+' vs '+expected);
for(const practice of [false,true]){
  const {hero,sim,tick,foes}=arena('tailwind',practice);
  Object.assign(foes[0],{x:0,z:1.7,hp:1});
  sim.attackDown();sim.attackUp();tick(25);
  assert.equal(foes[0].hp,0);
  assert.equal(sim.hud().linkHint.includes('순풍'),!practice);
  sim.move(1,0);tick(25);
  const x=hero.x;
  tick(30);close(hero.x-x,3.1*(practice?1:1.2));
  tick(90);
  const later=hero.x;
  tick(30);close(hero.x-later,3.1);
}
for(const practice of [false,true]){
  const {sim,tick,swing}=arena('opening',practice);
  assert.equal(sim.useSkill(0),true);
  tick(35);
  const before=sim.hud().skillCooldowns[0];
  swing(true);
  assert.equal(sim.hud().linkHint.includes('틈새 호흡'),!practice);
  close(sim.hud().skillCooldowns[0],before-4/60-(practice?0:1));
  tick(80);
  const second=sim.hud().skillCooldowns[0];
  swing(true);
  close(sim.hud().skillCooldowns[0],second-4/60);
}
{
  const {hero,sim,tick,swing}=arena('rooted');
  const control=arena(null);
  swing();control.swing();
  assert.equal(hero.hp,control.hero.hp);
  assert(hero.hp<hero.maxHp&&hero.vz===0&&control.hero.vz<0);
  assert.match(sim.hud().linkHint,/뿌리내림/);
  tick(60);swing();
  assert(hero.vz<0,'the second hit still pushes during the cooldown');
  tick(255);sim.move(1,0);tick(12);sim.move(0,0);swing();
  assert(hero.vz<0,'moving breaks the stance');
  tick(90);swing();
  assert.equal(hero.vz,0);
}
console.log('Cumulative training, single selection, campaign passives, cooldowns and practice isolation passed.');
