import assert from 'node:assert/strict';
import {test} from 'node:test';
import {castSkill,run} from './skill-harness.js';
import {techniqueChoices,openingTechniques} from '../techniques.js';
import {promotionTalents,resetSwordTraining} from '../growth.js';
import {mountCooldown,mountDuration} from '../combat-builds.js';

test('every weapon carries three attack and three utility skills with four mastery steps', ()=>{
  for(const weapon of ['sword','greatsword','bow','scales','wand'])for(const slot of [0,1]){
    const choices=techniqueChoices(weapon,slot);
    assert.equal(choices.length,weapon==='wand'&&slot===0?6:3,`${weapon} slot ${slot}`);
    for(const skill of choices){
      assert.equal(skill.ranks.length,4,`${weapon}:${skill.id}`);
      assert.ok(skill.style,`${weapon}:${skill.id} has a playstyle tag`);
      assert.ok(skill.cost>0&&skill.cooldown>0);
    }
  }
  assert.deepEqual(openingTechniques().map(skill=>skill.id),['origin','flash-thrust','host-blades']);
});

test('every skill casts at rank 0 and rank 4 without errors', ()=>{
  for(const rank of [0,4])for(const row of run({rank})){
    assert.ok(!row.error,`${row.weapon}:${row.id} r${rank} ${row.error||''}`);
    assert.ok(row.cast,`${row.weapon}:${row.id} r${rank} cast`);
    assert.ok(row.cooldown>0||row.id==='flash-thrust'||row.weapon==='wand'&&row.slot===0,`${row.weapon}:${row.id} starts its cooldown`);
  }
});

test('attack skills hurt the enemies in front', ()=>{
  for(const weapon of ['sword','greatsword','bow','scales','wand'])
    for(const {id} of techniqueChoices(weapon,0)){
      if(weapon==='wand'&&id==='flock-sheep')continue; // the sheep blesses and never strikes
      const result=castSkill(weapon,0,id,{frames:300});
      assert.ok(result.dealt>0,`${weapon}:${id} dealt ${result.dealt}`);
    }
});

test('flash thrust carries the pilgrim forward', ()=>{
  const {hero}=castSkill('sword',0,'flash-thrust',{frames:60});
  assert.ok(hero.z>3,`moved to ${hero.z}`);
});

test('promotion counts learned and pending cards once, excluding paid training', ()=>{
  const run={weapon:'sword',maxHp:118,hp:118,graces:['vigor','strength','love','art-focus','technique-0-flash-thrust','opening-origin'],
    artTraining:{focus:1,'mastery:sword:0':2},fruitPower:{love:1},learnedTechniques:['flash-thrust'],
    gracePending:5,bossGracePending:2,trainingRefundPending:1,graceLotIssued:true};
  assert.equal(promotionTalents(run),11);
  resetSwordTraining(run);
  assert.equal(promotionTalents(run),0);
  assert.equal(run.graceLotIssued,undefined);
  assert.equal(run.bossGracePending,0);
  assert.equal(run.gracePending,0);
  assert.equal(run.trainingRefundPending,0);
  assert.deepEqual(run.graces,[]);
  assert.deepEqual(run.artTraining,{});
  assert.equal(run.maxHp,110);
  assert.equal(run.fruitPower,undefined);
});

test('the ultimate rides for a few seconds and then rests on a cooldown', ()=>{
  assert.equal(mountDuration({artTraining:{}}),7);
  assert.equal(mountCooldown({artTraining:{}}),40);
  assert.equal(mountCooldown({artTraining:{saddle:3}}),28);
});
