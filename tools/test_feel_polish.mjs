import assert from 'node:assert/strict';
import {newGame} from '../journey.js';
import {FRUIT_BLOOMS,fruitBlooms,graceOptions,grantExperience,grantShards} from '../growth.js';
import {gearFamilies,familyStatus} from '../gear-builds.js';
import {createFight} from '../fight.js';

// Faster card pacing: the first level now needs 150 experience.
const pacing=newGame();
grantExperience(pacing,150);
assert.equal(pacing.run.level,2);
assert.equal(pacing.run.gracePending,1);
const clearedRoom={};
const drop={key:'last-shard',value:2};
assert.equal(grantShards(pacing,clearedRoom,[drop,drop]),1);
assert.equal(grantShards(pacing,clearedRoom,[drop]),0);

// A fruit picked twice offers its bloom on the third card, then blooms.
const game=newGame();
game.run.graces=['joy','joy'];
assert.deepEqual(fruitBlooms(game.run),[]);
let offered=null;
for(let roll=0;roll<200&&!offered;roll++){
  game.run.gracePending=1;game.run.graceRoll=roll;
  offered=graceOptions(game).find(card=>card.id==='joy');
}
assert(offered,'joy shows up in some draft');
assert.equal(offered.fruitStep,3);
assert.equal(offered.bloom,FRUIT_BLOOMS.joy);
game.run.graces.push('joy');
assert.deepEqual(fruitBlooms(game.run),['joy']);

// Restraint in bloom lifts every later fruit card to heroic quality or better.
const patient=newGame();
patient.run.graces=['restraint','restraint','restraint'];
for(let roll=0;roll<40;roll++){
  patient.run.gracePending=1;patient.run.graceRoll=roll;
  for(const card of graceOptions(patient))if(card.fruit)assert(card.quality>=2);
}

// Each family names a four-piece behavior and reports its progress.
for(const [id,family] of Object.entries(gearFamilies)){
  assert(family.fullEffect,id+' has a four-piece effect');
  const status=familyStatus(id,{familyCounts:{[id]:4},[family.stat]:family.base});
  assert(status.includes('4부위 (4/4)'));
}

const arena={canWalk:()=>true,hazards:[],enemySpawns:[{x:0,z:6}]};
const tick=(sim,frames)=>{for(let i=0;i<frames;i++)sim.update(1/60)};

// Kindness feeds mana through the public hook without exceeding the cap.
const mana={x:0,z:0,weapon:'sword',hp:100,maxHp:100,mana:0};
const manaSim=createFight({hero:mana,room:arena,kind:'safe'});
manaSim.restoreMana(3);
assert.equal(mana.mana,3);
manaSim.restoreMana(1e6);
assert(mana.mana<1e6);

function combat(weapon,stats={},kind='normal',distance=3){
  const hero={x:0,z:0,weapon,hp:200,maxHp:200,mana:120,maxMana:120,critChance:0,...stats};
  const hits=[];
  const sim=createFight({hero,room:arena,kind,onHit:hit=>hits.push({...hit,at:sim.elapsed})});
  tick(sim,24);
  const [target,...others]=sim.actors.slice(1);
  [target,...others].forEach((enemy,index)=>Object.assign(enemy,{
    x:index?10+index:0,z:index?20+index:distance,hp:800,maxHp:800,anchor:true,ward:false,
    windLeft:0,recover:60,vx:0,vz:0,speed:0
  }));
  return {hero,sim,hits,target};
}

{
  const {sim,hits}=combat('scales',{blooms:['joy'],attackSpeed:.6},'normal',8);
  sim.attackDown();sim.attackUp();
  assert(sim.restoreAttackCharge({weapon:'scales',strike:1,progress:1}));
  sim.attackUp();tick(sim,96);
  const [tap,charged,shock]=hits;
  assert.equal(tap.chargeLevel,0);
  assert.equal(charged.chargeLevel,3);
  assert(charged.at-tap.at<.13,'the independently timed damage numbers merge');
  assert.equal(shock?.kind,'skill','merging a damage number must not suppress the bloom shockwave');
}

function attackAtMana(mana,kindler){
  const {sim,hits}=combat('sword',{mana,familyCounts:{kindler}});
  assert(sim.useSkill(0));tick(sim,34);
  return hits[0].damage;
}
assert.equal(attackAtMana(56,4),attackAtMana(56,0));
assert(attackAtMana(61,4)>attackAtMana(61,0),'mana is checked before the cast spends it');

function hitStagger(warder,breakPoise){
  const {sim,hits,target}=combat('sword',{familyCounts:{warder}},'boss',1.7);
  if(breakPoise){
    Object.assign(target,{poise:95,poiseUntil:sim.elapsed+3});
    assert(sim.useSkill(0));tick(sim,25);
    assert(target.poiseBreakUntil>sim.elapsed,'an actual attack broke boss poise');
  }else target.exposedUntil=sim.elapsed+1.65;
  sim.attackDown();sim.attackUp();tick(sim,20);
  return hits.at(-1).damage;
}
assert.equal(hitStagger(4,false),hitStagger(0,false),'exposure alone is not a poise break');
assert(hitStagger(4,true)>hitStagger(0,true),'warder benefits during the actual poise-break window');

{
  const {sim,target}=combat('scales',{familyCounts:{scout:4}},'boss',3.6);
  assert(sim.restoreAttackCharge({weapon:'scales',strike:1,progress:1}));
  sim.attackUp();tick(sim,32);
  assert(target.exposedUntil>sim.elapsed&&target.poise>0,'scout exposes after the charged hit builds poise');
}

for(const cantor of [2,4]){
  const {hero,sim}=combat('bow',{
    familyCounts:{cantor},techniques:{second:'feather-step'},learnedTechniques:['feather-step']
  });
  assert(sim.useSkill(1));tick(sim,10);
  assert(hero.z<-2);
  const radius=cantor===4?2.4*1.4:2.4;
  assert(sim.fx.some(f=>f.type==='frost'&&f.radius===radius&&f.z===hero.z),'cantor pulse follows the resolved utility position');
}

console.log('Feel polish passed: card pacing, fruit blooms, restraint quality, four-piece families, mana hook.');
