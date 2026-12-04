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

for(const [weapon,id,applied] of [
  ['sword','pilgrim-guard',hero=>hero.aegisUntil>0&&hero.chill===0],
  ['greatsword','iron-stance',hero=>hero.utility.counter>0&&hero.aegisUntil>0],
  ['greatsword','stone-step',hero=>hero.z>2&&hero.aegisUntil>0],
  ['greatsword','anchor',(hero,_,target)=>hero.utility.defense>0&&target.chill>0],
  ['bow','feather-step',hero=>hero.z< -2],
  ['bow','snare',hero=>hero.utility.slow>.5],
  ['bow','hunter-mark',(hero,_,target)=>hero.utility.target===target&&hero.utility.mark>0],
  ['scales','grounding',hero=>hero.utility.projectileDefense>0&&!hero.utility.defense],
  ['scales','condenser',(_,sim)=>sim.fx.some(fx=>fx.type==='water'&&fx.persistent)],
  ['scales','repulse',hero=>hero.utility.slow>0],
  ['wand','attendant',hero=>hero.utility.defense>0&&hero.chill===0],
  ['wand','relay',(hero,_,target)=>hero.utility.focus===target],
  ['wand','spirit-haste',hero=>hero.utility.haste>.9]
]){
  const {hero,sim,actors,cast}=fight(weapon,[null,id],{stats:{chill:3}});
  cast(1);
  assert.equal(hero.utility.technique,id);
  assert(applied(hero,sim,actors[0]),`${id} applies its specialized utility`);
  assert.equal(actors[0].hp,800,'utility does not grant free opening damage');
  assert.equal(hero.hp,200,'utility selection never generates free healing');
}

{
  const room={...arena,canWalk:(_x,z)=>z<1.15||z>1.60};
  const rain=fight('bow',['skyfall'],{room,points:[[0,2.5]]});
  rain.cast(0);step(rain.sim,55);
  assert.equal(rain.actors[0].hp,800,'a selected targeted area cannot be cast through a room wall');
  const movement=fight('greatsword',[null,'stone-step'],{room,points:[[0,2.5]]});
  movement.cast(1);
  assert(movement.hero.z>0&&movement.hero.z<1.15,'the forward utility stops before a wall');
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

console.log('Learned attack and utility variants, costs, cooldown continuity, wall collision, temporary fields and mounted arts passed.');
