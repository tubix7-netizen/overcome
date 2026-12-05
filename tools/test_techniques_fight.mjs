import assert from 'node:assert/strict';
import {skillCost} from '../combat-builds.js';
import {createFight} from '../fight.js';
import {skillCooldownSeconds} from '../gear-builds.js';
import {equipTechnique,unlockTechnique} from '../techniques.js';

const arena={canWalk:()=>true};
const step=(sim,frames)=>{for(let i=0;i<frames;i++)sim.update(1/60)};
const near=(actual,expected)=>assert(Math.abs(actual-expected)<1e-7,`${actual} differs from ${expected}`);

function fight(weapon,ids,{room=arena,kind='normal',points=[[0,2.04]],stats={}}={}){
  const hero={weapon,x:0,z:0,hp:200,maxHp:300,maxMana:180,mana:180,...stats},hits=[];
  ids.forEach((id,i)=>{
    if(id){assert(unlockTechnique(hero,i,id));assert(equipTechnique(hero,i,id))}
  });
  const sim=createFight({hero,room,kind,onHit:hit=>hits.push(hit)});
  step(sim,24);
  const actors=sim.actors.filter(actor=>actor!==hero&&!actor.ally);
  actors.forEach((actor,i)=>{
    const [x,z]=points[i]??[24+i,25+i];
    Object.assign(actor,{x,z,hp:800,maxHp:800,anchor:true,ward:false,windLeft:0,recover:60,vx:0,vz:0});
  });
  function cast(slot){
    const mana=hero.mana,last=sim.hud().skillCooldowns[slot];
    assert.equal(last,0);
    assert(sim.useSkill(slot));
    for(let i=0;i<60;i++){
      step(sim,1);
      if(sim.hud().skillCooldowns[slot]>.6){
        near(sim.hud().skillCooldowns[slot],skillCooldownSeconds(hero,slot));
        if(mana===hero.maxMana)near(hero.mana,mana-skillCost(hero,slot));
        return;
      }
    }
    assert.fail('Selected spell did not cast');
  }
  return {hero,sim,actors,hits,cast};
}

for(const [weapon,id,type] of [
  ['sword','crosscut','slash'], ['greatsword','bell-breaker','slash'], ['greatsword','wheel-cleave','slash'],
  ['bow','needle','arrow'], ['bow','skyfall','starfall'], ['scales','verdict','judgment'], ['scales','confluence','judgment'],
  ['wand','guardian-spirit','summonSeal'], ['wand','spirit-bloom','summonSeal']
]){
  const {sim,hero,actors,cast}=fight(weapon,[id]);
  cast(0);step(sim,12);
  assert(sim.fx.some(fx=>fx.technique===id&&fx.type===type),`${id} has its own attack presentation`);
  const activeTimer=sim.hud().skillCooldowns[0];
  assert(equipTechnique(hero,0,'origin'));
  near(sim.hud().skillCooldowns[0],activeTimer);
  assert(!sim.useSkill(0),'equipping a technique does not reset an active slot timer');
  step(sim,45);
  assert(actors[0].hp<800,`${id} can hit a reachable enemy`);
  if(id==='guardian-spirit'){
    const guardians=sim.actors.filter(a=>a.role==='familiar');
    assert.equal(guardians.length,1);
    assert(guardians[0].life>9&&guardians[0].modelScale>1);
  }
}

for(const [weapon,id,applied,{contact,onset}={}] of [
  ['sword','pilgrim-guard',hero=>hero.aegisUntil>0&&hero.chill===0],
  ['sword','watchful-step',hero=>Math.abs(hero.x)>1.9&&hero.utility.reply>0,{contact:1.05,onset:'immediate'}],
  ['greatsword','iron-stance',hero=>hero.utility.counter>0&&hero.aegisUntil>0,{contact:2.04,onset:'immediate'}],
  ['greatsword','stone-step',hero=>hero.z>2&&hero.aegisUntil>0,{contact:3.15,onset:'immediate'}],
  ['greatsword','anchor',(hero,_,target)=>hero.utility.defense>0&&target.chill>0],
  ['greatsword','gathering-standard',hero=>hero.utility.standardReady,{contact:2.04,onset:'immediate'}],
  ['bow','feather-step',hero=>hero.z< -2],
  ['bow','snare',hero=>hero.utility.slow>.5],
  ['bow','hunter-mark',(hero,_,target)=>hero.utility.target===target&&hero.utility.mark>0],
  ['bow','trail-mark',(hero,_,target)=>hero.utility.trailMark?.target===target],
  ['scales','grounding',hero=>hero.utility.projectileDefense>0&&!hero.utility.defense],
  ['scales','condenser',(_,sim)=>sim.fx.some(fx=>fx.type==='water'&&fx.persistent),{contact:2.04,onset:'delayed'}],
  ['scales','repulse',hero=>hero.utility.slow>0],
  ['scales','weighing-field',hero=>hero.utility.slow>0&&!hero.utility.conducted],
  ['wand','attendant',hero=>hero.utility.defense>0&&hero.chill===0],
  ['wand','relay',(hero,_,target)=>hero.utility.focus===target,{contact:2.04,onset:'delayed'}],
  ['wand','spirit-haste',hero=>hero.utility.haste>.9],
  ['wand','spirit-lantern',hero=>hero.utility.familiarPower>1,{contact:2.04}]
]){
  const {hero,sim,actors,hits,cast}=fight(weapon,[null,id],{points:[[0,contact??2.04]],stats:{chill:3}});
  cast(1);
  assert.equal(hero.utility.technique,id);
  assert(applied(hero,sim,actors[0]),`${id} applies its specialized utility`);
  if(onset==='immediate')assert(actors[0].hp<800,`${id} hits within its opening strike`);
  if(onset==='delayed')assert.equal(actors[0].hp,800,`${id} waits for its placed effect`);
  step(sim,42);
  assert.equal(actors[0].hp<800,contact!==undefined,`${id} damages only with an authored contact effect`);
  assert.equal(hits.some(hit=>hit.who==='enemy'&&hit.kind==='skill'),contact!==undefined,id);
  assert(actors.slice(1).every(actor=>actor.hp===800),`${id} leaves distant enemies intact`);
  assert.equal(hero.hp,200,`${id} selection never generates free healing`);
  if(contact!==undefined){
    const missed=fight(weapon,[null,id],{points:[[0,16]]});
    missed.cast(1);step(missed.sim,68);
    assert(missed.actors.every(actor=>actor.hp===800),`${id} cannot damage an enemy outside its reach`);
  }
}

{
  const room={...arena,canWalk:(_x,z)=>z<1.15||z>1.60};
  const rain=fight('bow',['skyfall'],{room,points:[[0,2.5]]});
  rain.cast(0);step(rain.sim,55);
  assert.equal(rain.actors[0].hp,800,'a selected targeted area cannot be cast through a room wall');
  const movement=fight('greatsword',[null,'stone-step'],{room,points:[[0,2.5]]});
  movement.cast(1);
  assert(movement.hero.z>0&&movement.hero.z<1.15,'the forward utility stops before a wall');
  assert.equal(movement.actors[0].hp,800,'the forward utility cannot strike through a wall');
  const condenser=fight('scales',[null,'condenser'],{room,points:[[0,2.04]]});
  condenser.cast(1);step(condenser.sim,35);
  assert(condenser.hero.utility.z<1.15);
  assert.equal(condenser.actors[0].hp,800,'the placed surge cannot damage through a wall');
}

{
  const {sim,cast}=fight('scales',[null,'condenser'],{kind:'safe',stats:{artTraining:{'second-light':3}}});
  cast(1);step(sim,310);
  assert(sim.fx.some(fx=>fx.type==='water'&&fx.persistent),'trained light extends real conductive water beyond five seconds');
  step(sim,85);
  assert(!sim.fx.some(fx=>fx.type==='water'&&fx.persistent),'a temporary field cannot remain indefinitely');
}

{
  const {sim,cast}=fight('greatsword',['wheel-cleave'],{kind:'safe',stats:{mountUnlocked:true,mountCharge:100}});
  assert(sim.activateMount());
  cast(0);step(sim,12);
  assert(sim.fx.some(fx=>fx.type==='slash'&&fx.mounted));
  assert(!sim.fx.some(fx=>fx.technique==='wheel-cleave'),'mounted arts keep their authored form');
}

console.log('Learned variants, utility contact and misses, costs, cooldown continuity, wall collision, temporary fields and mounted arts passed.');
