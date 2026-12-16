import assert from 'node:assert/strict';
import {createFight} from '../fight.js';
import {makeSpell,elementIds} from '../spellbook.js';
import {unlockTechnique,equipTechnique} from '../techniques.js';
import {drawMonsterImpact} from '../hit-vfx.js';
import {SpriteBatch} from '../sprite-batch.js';

function contacts(spells,creature){
  const weapon=creature?'wand':'scales';
  const hero={x:0,z:0,weapon,angle:0,hp:500,maxHp:500,mana:200,maxMana:200,lab:true,
    artUnlocks:{first:true,second:true},spells};
  const sim=createFight({hero,kind:'normal',training:true,room:{canWalk:()=>true,practiceDrill:true}});
  const strikes=new Set();
  function step(n){
    for(let i=0;i<n;i++){
      sim.update(1/60);
      for(const fx of sim.fx)if(fx.type==='impact'&&fx.targetId!=null&&!fx.tick)strikes.add(fx);
    }
  }
  step(30);
  Object.assign(sim.actors[1],{x:0,z:1.6,hp:1e6,maxHp:1e6,anchor:true});
  if(creature&&creature!=='origin'){
    assert(unlockTechnique(hero,0,creature));
    assert(equipTechnique(hero,0,creature));
  }
  assert(sim.useSkill(0));step(60);
  if(spells)for(const slot of [1,2]){assert(sim.useSkill(slot));step(60)}
  return [...strikes];
}
const batch=new SpriteBatch(56);
function draw(hit,progress,detail=true,reduced=false,impactSeed=.33){
  batch.reset();
  drawMonsterImpact(batch,{...hit,x:0,z:0,height:1,angle:1,impactOwner:null,weight:.5,
    progress,critical:false,guarded:false,impactSeed},detail,1,reduced);
  assert(batch.n>0&&batch.n<=(detail&&!reduced?28:6),hit.impactVariant+' '+batch.n);
  const xyz=[];
  for(let i=0;i<batch.n*24;i+=6)xyz.push(...batch.data.subarray(i,i+3));
  assert(xyz.every(Number.isFinite));
  return xyz;
}

// Compare vertices only. Recolouring a sword cut shouldn't count as a
// fresh silhouette for moon and wind, even on a reduced-motion device.
const marks=new Map();
for(const element of elementIds){
  const spells=[element,...elementIds.filter(e=>e!==element).slice(0,2)].map(makeSpell);
  const events=contacts(spells);
  assert.equal(events[0].impactVariant,element);
  for(const spell of spells){
    const notes=events.filter(f=>f.color===spell.color);
    assert(notes.length>=2&&notes.every(f=>f.impactVariant===spell.element),spell.element+' trine');
  }
  marks.set(element,events[0]);
}
for(const [kind,id] of [['host','origin'],['fly','soul-swarm'],['frog','plague-field']]){
  const [hit]=contacts(undefined,id);
  assert.equal(hit.impactVariant,kind);
  marks.set(kind,hit);
}
const full=new Set(),quiet=new Set();
for(const [kind,f] of marks){
  const a=draw(f,.18),b=draw(f,.18,true,true);
  assert.deepEqual(draw(f,.42,true,true),b,kind+' reduced motion');
  assert.deepEqual(draw(f,.18),a,kind+' paused');
  assert.notDeepEqual(draw(f,.18,true,false,.72),a,kind+' seed');
  for(const t of [0,.04,.36,.68,.78]){draw(f,t);draw(f,t,false)}
  full.add(JSON.stringify(a));quiet.add(JSON.stringify(b));
}
assert.equal(full.size,marks.size);
assert.equal(quiet.size,marks.size);
console.log('Distinct impacts for all ten spell elements and three creatures passed, including trines and reduced motion.');
