import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createFight} from '../fight.js';
import {learnTechniqueForm} from '../technique-forms.js';

function arena({attack,utility,attackRank=0,utilityRank=0,canWalk=()=>true}={}){
  const techniques={first:'fault-hammer',second:'gathering-standard'};
  const hero={x:0,z:0,angle:0,weapon:'greatsword',hp:200,maxHp:200,maxMana:180,mana:180,
    critChance:0,techniques,learnedTechniques:Object.values(techniques)};
  if(attack)assert(learnTechniqueForm(hero,0,attack));
  if(utility)assert(learnTechniqueForm(hero,1,utility));
  if(attackRank)hero.artTraining[`refine:greatsword:0:fault-hammer:${attack}`]=attackRank;
  if(utilityRank)hero.artTraining[`refine:greatsword:1:gathering-standard:${utility}`]=utilityRank;
  const fight=createFight({hero,kind:'normal',room:{canWalk,enemySpawns:[{x:0,z:1.2}]}});
  const step=(frames=1)=>{for(let i=0;i<frames;i++)fight.update(1/60)};
  function waitFor(find){
    for(let i=0;i<225;i++){
      const found=find();
      if(found)return found;
      step();
    }
    assert.fail(`Fight did not reach the requested state at ${fight.elapsed}`);
  }
  step(25);
  const foes=fight.actors.filter(actor=>actor!==hero&&!actor.ally);
  foes.forEach((enemy,index)=>Object.assign(enemy,{x:20+index,z:24,hp:5000,maxHp:5000,ward:false,
    windLeft:0,recover:60,vx:0,vz:0,speed:0,anchor:true}));
  function cast(slot){
    assert(fight.useSkill(slot));
    waitFor(()=>fight.hud().skillCooldowns[slot]>.5);
  }
  function hold(level){
    assert(fight.attackDown());
    waitFor(()=>fight.hud().charge>=level);
    assert(fight.attackUp());
  }
  const eruptions=variant=>fight.fx.filter(effect=>effect.type==='eruption'&&effect.variant===variant);
  return {hero,fight,foes,step,waitFor,cast,hold,eruptions};
}

test('a drawn full charge breaks the planted anvil and opens both wings at rank three',()=>{
  const {foes,cast,hold,eruptions,waitFor}=arena({attack:'anvil-fault',attackRank:3});
  Object.assign(foes[0],{x:0,z:3.1});
  cast(0);
  const marker=eruptions('anvil-fault').find(effect=>effect.restingFault);
  assert(marker&&marker.z>2.7);
  hold(3);
  const release=waitFor(()=>{
    const fresh=eruptions('anvil-fault').filter(effect=>effect.strikeAt===.10||effect.strikeAt===.24);
    return fresh.length===3&&fresh;
  });
  assert(marker.life<=0);
  assert(release.every(effect=>Math.abs(effect.z-marker.z)<.1));
  assert.deepEqual(release.map(effect=>Math.sign(effect.x)),[0,-1,1]);
});

test('a ranked anvil can be broken by charging through a nearby standard from farther away',()=>{
  const {hero,fight,foes,cast,hold,waitFor,eruptions}=arena({
    attack:'anvil-fault',attackRank:1,utility:'line-standard'
  });
  Object.assign(foes[0],{x:0,z:2.07});
  cast(1);
  cast(0);
  Object.assign(foes[0],{z:6});
  fight.move(0,-1);
  waitFor(()=>hero.z<-1.95);
  fight.move(0,0);
  hold(2);
  waitFor(()=>eruptions('anvil-fault').some(effect=>effect.strikeAt===.10));
  assert.equal(fight.hud().linkHint,'깃발을 타고 단층 파쇄');
});

test('the ram physically closes a gap and opens a rear shock only on an actual front hit',()=>{
  const {hero,foes,cast,step,eruptions}=arena({attack:'ram-fault',attackRank:1});
  Object.assign(foes[0],{x:0,z:3.38});
  cast(0);
  assert(hero.z>1.55);
  Object.assign(foes[1],{x:0,z:-.35});
  step(17);
  assert(foes[0].hp<5000);
  assert(eruptions('ram-fault').some(effect=>effect.strikeAt===.16&&Math.abs(effect.z)<.1));
  step(16);
  assert(foes[1].hp<5000);
  const wall=arena({attack:'ram-fault',canWalk:(_x,z,radius)=>z+radius<1.10});
  wall.cast(0);
  assert(wall.hero.z<.72);
});

test('the line standard moves foes sideways and a real attack releases its two directional pulses',()=>{
  const {hero,foes,cast,step,eruptions}=arena({attack:'running-fault',utility:'line-standard'});
  Object.assign(foes[0],{x:0,z:3.1});
  cast(1);
  Object.assign(foes[1],{x:1.85,z:2.25,anchor:false});
  step(24);
  assert(foes[1].x<.65);
  assert(Math.abs(foes[1].z-2.25)<.1);
  cast(0);
  assert.equal(hero.utility.standardReady,false);
  const [rear,front]=eruptions('line-standard');
  assert(rear.z<hero.utility.z&&front.z>hero.utility.z&&front.strikeAt>rear.strikeAt);
  step(20);
  assert(foes[1].hp<5000);
});

test('a physical dash plants the second standard, allowing a charged bridge at rank three',()=>{
  const {hero,fight,foes,cast,hold,step,waitFor,eruptions}=arena({utility:'relay-standard',utilityRank:3});
  cast(1);
  assert(!hero.utility.relayEnd);
  fight.move(0,1);
  assert.equal(fight.mobilityDown(),true);
  fight.mobilityUp();
  const end=waitFor(()=>hero.utility.relayEnd);
  assert(end.z>=1.60&&Math.abs(end.x)<.01);
  fight.move(0,0);
  Object.assign(foes[0],{x:0,z:.40});
  step(16);
  hold(2);
  const effects=waitFor(()=>eruptions('relay-standard').length===4&&eruptions('relay-standard'));
  assert.equal(hero.utility.standardReady,false);
  assert(effects.some(effect=>effect.z>end.z+1));
  step(20);
  assert(foes[0].hp<5000);
});
