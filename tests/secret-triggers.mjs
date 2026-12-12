// node tests/secret-triggers.mjs
import assert from 'node:assert/strict';
import {createFight} from '../fight.js';

function practice(loadout){
  const hero={x:0,z:0,...loadout};
  const sim=createFight({hero,kind:'normal',training:true,room:{practiceDrill:true,canWalk:()=>true}});
  const effects=new Set();
  function advance(frames){
    for(let i=0;i<frames;i++){
      sim.update(1/60);
      for(const fx of sim.fx)if(fx.kit)effects.add(fx);
    }
  }
  advance(27);
  const foe=sim.actors[1];
  Object.assign(foe,{x:0,z:1.75,hp:10000,maxHp:10000,anchor:true,kitStunUntil:60});
  function attack(){assert(sim.attackDown());advance(2);assert(sim.attackUp());advance(42)}
  return {sim,foe,advance,attack,seen:kit=>[...effects].some(fx=>fx.kit===kit)};
}

// The seven stars strike automatically, but cannot wind the clock.
{
  const {foe,advance,attack,seen}=practice({weapon:'scales',secret:'sky-clock',legendPowers:['spirit']});
  advance(90);
  assert(foe.hp<foe.maxHp);
  assert(!seen('orbit'));
  attack();
  assert(seen('orbit'));
}

// The drum commands combat summons only, leaving the sheep as support.
for(const first of ['flock-sheep','origin']){
  const {sim,advance,attack,seen}=practice({weapon:'wand',secret:'ranks-of-dawn',
    techniques:{first},learnedTechniques:[first]});
  assert(sim.summonPress());advance(21);sim.summonRelease();advance(35);
  assert(sim.summonHost().some(a=>a.id===first));
  attack();attack();attack();
  assert.equal(seen('thrust'),first==='origin');
}
