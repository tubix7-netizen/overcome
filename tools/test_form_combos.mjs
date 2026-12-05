import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createFight} from '../fight.js';
import {learnTechniqueForm,techniqueRefinementCard} from '../technique-forms.js';

const targetHealth=1200;

function arena(weapon,loadout){
  const hero={x:0,z:0,angle:0,weapon,hp:200,maxHp:200,mana:240,maxMana:240,attackBonus:15,
    artUnlocks:{first:true,second:true},techniques:{},learnedTechniques:[]};
  for(const [slot,technique,form,rank] of loadout){
    if(technique!=='origin'){
      hero.techniques[slot?'second':'first']=technique;
      hero.learnedTechniques.push(technique);
    }
    assert(learnTechniqueForm(hero,slot,form),form);
    hero.artTraining[techniqueRefinementCard(hero,slot).path]=rank;
  }
  const room={canWalk:()=>true,enemySpawns:[{x:0,z:6},{x:-3,z:6},{x:3,z:6}]};
  const fight=createFight({hero,kind:'normal',room});
  const tick=count=>{for(let frame=0;frame<count;frame++)fight.update(1/60)};
  tick(30);
  const foes=fight.actors.filter(actor=>actor!==hero&&!actor.ally);
  foes.forEach((foe,index)=>Object.assign(foe,{x:24+index,z:25,hp:targetHealth,maxHp:targetHealth,anchor:true,
    ward:false,speed:0,recover:90,windLeft:0,vx:0,vz:0,hurtRadius:.4}));
  function waitFor(find){
    for(let frame=0;frame<150;frame++){
      const found=find();
      if(found)return found;
      tick(1);
    }
    assert.fail('Combat combo did not resolve');
  }
  function cast(slot){
    assert(fight.useSkill(slot));
    waitFor(()=>fight.hud().skillCooldowns[slot]>.5);
  }
  function fullCharge(){
    assert(fight.restoreAttackCharge({weapon,strike:3,progress:1}));
    assert.equal(fight.hud().charge,3);
    assert(fight.attackUp());
  }
  return {fight,hero,foes,tick,waitFor,cast,fullCharge};
}

test('Eden art contact plants a rank 3 furrow that returns from the marked point',()=>{
  const {fight,hero,foes:[target],tick,waitFor,cast,fullCharge}=arena('sword',[[1,'origin','kindled-furrow',3]]);
  cast(1);
  tick(25);
  Object.assign(target,{x:0,z:4.5});
  cast(0);
  const mark=waitFor(()=>hero.utility?.formMark);
  assert(target.hp<targetHealth);
  assert(Math.abs(mark.z-4.5)<.2);
  tick(20);
  fullCharge();
  const cut=waitFor(()=>fight.fx.find(effect=>effect.shot&&effect.variant==='kindled-furrow'));
  assert.equal(hero.utility,null);
  assert(cut.z>3.9);
  assert(Math.cos(cut.angle)<-.85);
});

test('relay crosswind reaches seam mark through a separate enemy and restores a spent dash',()=>{
  const {fight,hero,foes:[first,marked],tick,waitFor,cast}=arena('bow',[
    [0,'crosswind-volley','relay-crosswind',2],[1,'trail-mark','seam-mark',2]
  ]);
  Object.assign(marked,{x:2,z:5.6});
  cast(1);
  tick(25);
  assert.equal(hero.utility?.trailMark?.target,marked);
  Object.assign(first,{x:0,z:3});
  cast(0);
  const relay=waitFor(()=>fight.fx.find(effect=>effect.shot&&effect.variant==='relay-crosswind'&&effect.followUp));
  assert(relay.z>=2.55&&relay.x<.6);
  assert(first.hp<targetHealth);
  assert(fight.mobilityDown());
  fight.mobilityUp();
  assert.equal(fight.hud().dashCharges,0);
  waitFor(()=>marked.hp<targetHealth);
  assert.equal(fight.hud().dashCharges,1);
  assert.match(fight.hud().linkHint,/표식 관통/);
});

test('a greatsword charge can rupture a planted fault through a banner beyond direct blade reach',()=>{
  const {fight,hero,foes:[target],tick,waitFor,cast,fullCharge}=arena('greatsword',[
    [0,'fault-hammer','anvil-fault',3],[1,'gathering-standard','line-standard',1]
  ]);
  cast(1);
  assert(hero.utility.z>1.4&&hero.utility.z<1.9);
  tick(25);
  Object.assign(target,{x:0,z:3.3});
  cast(0);
  const fault=waitFor(()=>fight.fx.find(effect=>effect.variant==='anvil-fault'&&effect.restingFault));
  assert(fault.z>2.7);
  fight.move(0,-1);
  waitFor(()=>hero.z<-2.25);
  fight.move(0,0);
  fullCharge();
  const blast=waitFor(()=>fight.fx.find(effect=>effect.variant==='anvil-fault'&&effect.strikeAt===.10));
  const blade=fight.fx.find(effect=>effect.type==='slash'&&effect.blade&&effect.charge===3);
  assert(Math.hypot(blade.x-fault.x,blade.z-fault.z)>blade.radius+.42);
  assert(Math.hypot(blast.x-fault.x,blast.z-fault.z)<.05);
  assert.match(fight.hud().linkHint,/깃발/);
  const currentHealth=target.hp;
  waitFor(()=>target.hp<currentHealth);
});
