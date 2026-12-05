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

// Sword attacks switched from the retired forms to the new three-technique kit.
// Changing the known technique in a slot must keep any running cooldown.
for(const [weapon,id] of [
  ['sword','host-blades'],['greatsword','cyclone'],['bow','sky-piercer'],
  ['scales','thunderfall'],['wand','soul-swarm']
]){
  const {sim,hero,actors,cast}=fight(weapon,[id]);
  cast(0);
  const activeTimer=sim.hud().skillCooldowns[0];
  assert(equipTechnique(hero,0,'origin'));
  near(sim.hud().skillCooldowns[0],activeTimer);
  assert(!sim.useSkill(0),'equipping a technique does not reset an active slot timer');
  step(sim,110);
  assert(actors[0].hp<800,`${id} can hit a reachable enemy`);
}

{
  const {hero,sim,hits,cast}=fight('sword',[null,'parry']);
  cast(1);step(sim,36);
  assert(sim.fx.some(effect=>effect.kit==='parry'));
  assert(!hits.some(hit=>hit.who==='enemy'),'the shield never counters absent an incoming hit');
  assert.equal(hero.hp,200);
  step(sim,15);
  assert(!sim.fx.some(effect=>effect.kit==='parry'),'an untriggered guard expires');
}

{
  const {hero,sim,actors,cast}=fight('scales',[null,'storm-step'],{points:[[0,2],[0,16]]});
  cast(1);step(sim,48);
  assert(actors[0].hp<800);
  assert.equal(actors[1].hp,800,'utility contact does not extend to distant foes');
  assert.equal(hero.hp,200);
}

{
  const room={...arena,canWalk:(_x,z)=>z<1.15||z>1.60};
  const rain=fight('bow',['arrow-rain'],{room,points:[[0,4]]});
  rain.cast(0);step(rain.sim,135);
  assert.equal(rain.actors[0].hp,800,'a targeted area cannot damage through a room wall');
  const movement=fight('scales',[null,'storm-step'],{room,points:[[0,4]]});
  movement.sim.move(0,1);
  movement.cast(1);
  assert(movement.hero.z>0&&movement.hero.z<1.15,'the forward utility stops before a wall');
  assert.equal(movement.actors[0].hp,800,'the forward utility cannot strike through a wall');
}

{
  const {hero,sim,cast}=fight('scales',[],{kind:'safe',stats:{artTraining:{'mastery:scales:1':2}}});
  cast(1);step(sim,60*9);
  assert(hero.utility&&hero.utility.until>sim.elapsed,'mastery extends the real field beyond its original eight seconds');
  step(sim,60*3);
  assert.equal(sim.hud().utilityTime,0,'the temporary field expires');
}

{
  const {sim,cast}=fight('greatsword',['cyclone'],{kind:'safe',stats:{mountUnlocked:true,mountCharge:100}});
  assert(sim.activateMount());
  cast(0);step(sim,12);
  assert(sim.fx.some(fx=>fx.type==='slash'&&fx.mounted));
  assert(!sim.fx.some(fx=>fx.kit==='cyclone'),'mounted arts keep their own behavior');
}

console.log('Technique swaps, cooldown continuity, utility contact, walls, temporary fields, and mounted arts passed.');
