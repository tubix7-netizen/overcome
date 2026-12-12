// Run with node tests/fourth-bell.mjs
import assert from 'node:assert/strict';
import {createFight} from '../fight.js';

function duel(secret,artTraining={}){
  const hero={x:0,z:0,hp:50,maxHp:100,weapon:'sword',secret,churchPowers:['fruit'],artTraining};
  const hits=[],effects=new Set(),bladeOrigins=new Map();
  const sim=createFight({hero,kind:'normal',training:true,room:{canWalk:()=>true,practiceDrill:true},
    onHit(hit){
      if(hit.kind==='weapon')hits.push([hero.combo,hit.chargeLevel]);
    }});
  function advance(frames){
    for(let i=0;i<frames;i++){
      sim.update(1/60);
      for(const fx of sim.fx){
        if(!fx.shot)effects.add(fx);
        else if(fx.followUp&&fx.art==='sword'&&!bladeOrigins.has(fx.id))bladeOrigins.set(fx.id,hero.combo);
      }
    }
  }
  advance(27);
  // Keep the training archer within reach for the whole sequence.
  Object.assign(sim.actors[1],{hp:10000,maxHp:10000,x:0,z:1.7,anchor:true,kitStunUntil:30});
  function tap(){
    sim.attackDown();
    advance(2);
    sim.attackUp();
    advance(40);
  }
  const count=name=>[...effects].filter(fx=>name==='slash'?
    fx.secret==='fourth-bell'&&fx.type==='slash':fx.kit===name).length;
  return {sim,hero,hits,advance,tap,count,bladeOrigins};
}

const firstThree=[[1,0],[2,0],[3,0]],fourBeats=[...firstThree,[4,3]];
for(const hold of [false,true]){
  const {sim,hero,hits,advance,tap,count,bladeOrigins}=duel('fourth-bell',{
    'aug:frost-charge':1,'aug:thunder-step':1,'mastery:sword:0':4
  });
  assert.equal(sim.hud().chargeStrike,4);
  if(hold){
    sim.attackDown();
    advance(210);
    assert.equal(sim.hud().charging,false);
    assert.deepEqual(hits,fourBeats);
    sim.attackUp();
    advance(40);
  }else{
    tap();tap();tap();
    assert.deepEqual(hits,firstThree);
    assert.equal(sim.hud().nextStrike,4);
    assert.equal(hero.hp,50);
    assert.equal(count('frostWave')+count('slash'),0);
    tap();
  }
  assert.deepEqual(hits,fourBeats);
  assert.equal(hero.hp,60); // Full-charge blessing
  assert.equal(count('frostWave'),1); // Charge awakening
  assert.deepEqual([...bladeOrigins.values()],[3,4,4,4]); // One basic crescent, then three charged
  assert.equal(count('slash'),3);
  assert.equal(count('shatter'),1);
  assert.equal(count('thunder'),1);
  assert.equal(sim.hud().nextStrike,1);
}

// After a timeout, four quick taps still queue a complete unmodified sequence.
{
  const {sim,tap,advance,hits,count}=duel('fourth-bell');
  tap();tap();tap();advance(90);
  for(let i=0;i<4;i++){
    sim.attackDown();advance(1);
    sim.attackUp();advance(1);
  }
  advance(130);
  assert.deepEqual(hits,[...firstThree,...fourBeats]);
  assert.equal(count('slash'),3);
  assert.equal(count('shatter')+count('thunder'),0);
}

// Without the vision, the regular sword still charges on the third press.
{
  const {sim,tap,advance,hits,count}=duel();
  tap();tap();
  sim.attackDown();advance(90);
  assert.equal(sim.hud().charge,3);
  sim.attackUp();advance(40);
  assert.deepEqual(hits,[[1,0],[2,0],[3,3]]);
  assert.equal(count('slash'),0);
}
