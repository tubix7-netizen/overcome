import assert from 'node:assert/strict';
import {newGame,saveSlot,loadSlot} from '../journey.js';
import {consumeQuickPotion} from '../growth.js';
import {equipPotion,selectedPotion,canUseQuickPotion,potionCount,potions,draughtIds} from '../potions.js';
import {villageServiceOptions,prepareInVillage} from '../village-care.js';
import {spawnEnemyLoot,claimGroundLoot,sanitizeFieldLoot} from '../loot.js';
import {createFight} from '../fight.js';
import {applyBattlePotion} from '../battle-potions.js';

const state=newGame(),run=state.run;
run.gold=500;
for(const id of draughtIds){
  const gold=run.gold;
  assert.equal(potionCount(run,id),0);
  assert.ok(prepareInVillage(run,'supplies',id,{}));
  assert.equal(run.gold,gold-potions[id].price);
  assert.ok(equipPotion(state,id));
  assert.equal(canUseQuickPotion(state,run.hp,false),false);
  assert.equal(canUseQuickPotion(state,run.hp,true,true),false);
  assert.equal(canUseQuickPotion(state,run.hp,true),true);
}
saveSlot(1,state);
const recovered=loadSlot(1);
assert.equal(selectedPotion(recovered),selectedPotion(state));
for(const id of draughtIds){
  assert.equal(potionCount(recovered.run,id),1);
  equipPotion(recovered,id);
  assert.equal(consumeQuickPotion(recovered,run.hp,true),id);
  assert.equal(consumeQuickPotion(recovered,run.hp,true),null);
  assert.equal(potionCount(recovered.run,id),0);
}
assert.equal(recovered.run.wardPotions,run.wardPotions);
run.vows={fasting:true};
assert.ok(villageServiceOptions(run,'supplies',{}).every(o=>o.disabled));
assert.equal(consumeQuickPotion(state,run.hp,true),null);

const captain={role:'captain',midBoss:true,rewardKey:'1/1'},point={x:1,z:1};
const room={kind:'mid',layoutSeed:88};
run.phase='combat';
assert.ok(!spawnEnemyLoot(state,{...room},captain,point).some(d=>d.type==='fieldPotion'));
run.vows={};
spawnEnemyLoot(state,room,captain,point);
sanitizeFieldLoot(room);
const flask=room.fieldLoot.find(d=>d.type==='fieldPotion');
assert.ok(draughtIds.includes(flask.potion));
assert.ok(claimGroundLoot(state,room,flask.id));
assert.equal(potionCount(run,flask.potion),2);
assert.equal(claimGroundLoot(state,room,flask.id),null);
assert.deepEqual(spawnEnemyLoot(state,room,captain,point),[]);

const hero={weapon:'sword',hp:100,maxHp:100,x:0,z:0,mana:0,maxMana:100};
const sim=createFight({hero,kind:'normal',training:true,room:{canWalk:()=>true,practiceDrill:true}});
sim.onPotion('dew');
assert.equal(hero.mana,35);
assert.equal(sim.hud().potionCooldown,5);
assert.equal(sim.hud().potionWard,0);

const target={hp:10,x:1,z:1},boss={...target,boss:true},far={...target,x:15},blocked={...target,blocked:true};
const shot={side:'enemy',...point},counter={...shot,cast:{beat:{counterOnly:true}}},ally={...point,side:'hero'};
let guard=0,dashes=0;
const env={hero,time:3,enemies:[target,boss,far,blocked],shots:[shot,counter,ally],skillReady:[0,6],
  freeLine:(h,p)=>!p.blocked,noteTechnique(){},addDash(){dashes++},protect(t){guard=t},ring(){}};
applyBattlePotion('dew',env);
assert.deepEqual(env.skillReady,[0,4.6]);
hero.chill=1;
applyBattlePotion('stride',env);
assert.equal(hero.chill,0);
assert.equal(dashes,1);
assert.equal(guard,.8);
applyBattlePotion('frost',env);
assert.equal(target.kitRootUntil,4.4);
assert.equal(boss.chill,3);
assert.equal(boss.kitRootUntil,undefined);
applyBattlePotion('ember',env);
assert.equal(target.scorchedUntil,7);
assert.equal(boss.scorchedUntil,undefined);
for(const enemy of [far,blocked]){
  assert.equal(enemy.chill,undefined);
  assert.equal(enemy.scorchedUntil,undefined);
}
hero.mana=0;
applyBattlePotion('gale',env);
assert.deepEqual(env.shots,[counter,ally]);
assert.equal(hero.mana,4);
assert.equal(guard,.35);
console.log('Tactical potions, cooldowns, drops, supplies and saves passed.');
