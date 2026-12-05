import assert from 'node:assert/strict';
import {newGame,startChurch,clearRoom,loadSlot,saveSlot} from '../journey.js';
import {applyStartingGrowth,chooseGrace,graceOptions,grantExperience,grantRoomGrowth} from '../growth.js';
import {artReference} from '../arts.js';
import {createFight} from '../fight.js';

const oldCheckpoint=newGame();
oldCheckpoint.run.nextXp=9;
grantExperience(oldCheckpoint,100);
assert.equal(oldCheckpoint.run.level,1);
assert.equal(oldCheckpoint.run.nextXp,150);

const game=newGame();
game.run.level=11;
applyStartingGrowth(game);
for(const room of [{kind:'normal',doorReward:'card'},{kind:'elite'}])grantRoomGrowth(game,room);
assert.equal(game.run.gracePending,0);
grantExperience(game,game.run.nextXp-game.run.xp);
assert.equal(game.run.gracePending,1);
assert.equal(game.run.bossGracePending,0);
const midway={kind:'mid'};
grantRoomGrowth(game,midway);
grantRoomGrowth(game,midway);
assert.equal(game.run.gracePending,2);
assert.equal(game.run.bossGracePending,1);
grantRoomGrowth(game,{kind:'boss'});
assert.equal(game.run.bossGracePending,2);
game.run.artUnlocks={first:true,second:true};

for(let draft=0;draft<2;draft++){
  const offered=graceOptions(game).find(({art})=>art?.major&&art.rank===1);
  assert(offered&&chooseGrace(game,offered.id));
}
assert.equal(game.run.bossGracePending,0);
const learned=artReference(game.run).shared;
assert.equal(learned.length,3); // Two base awakenings and their discoverable boss link.
saveSlot(1,game);
assert.deepEqual(artReference(loadSlot(1).run).shared,learned);
assert(graceOptions(game).filter(({art})=>art?.major).every(({art})=>art.rank===2));

const pilgrimage=newGame();
pilgrimage.run.level=11;
applyStartingGrowth(pilgrimage);
assert(startChurch(pilgrimage,'ephesus',()=>.21));
const room=pilgrimage.run.map.rooms.find(({kind})=>kind==='normal');
Object.assign(room,{doorReward:'oil',omen:null});
pilgrimage.run.map.current=room.id;
pilgrimage.run.phase='combat';
const wards=pilgrimage.run.wardPotions;
assert(clearRoom(pilgrimage,90));
assert.equal(pilgrimage.run.wardPotions,wards+1);
assert.equal(pilgrimage.run.gracePending,0);

function fight(grace,rank=2){
  const hero={x:0,z:0,weapon:'sword',hp:500,maxHp:500,artTraining:{['major-'+grace]:rank}};
  const sim=createFight({hero,kind:'normal',room:{canWalk:()=>true,hazards:[],enemySpawns:[{x:0,z:2.25}]}});
  return {hero,sim,tick:frames=>{for(let i=0;i<frames;i++)sim.update(1/60)}};
}
{
  const {sim,tick}=fight('rift');tick(24);
  sim.move(0,1);sim.mobilityDown();tick(12);sim.mobilityUp();sim.move(0,0);
  assert(sim.fx.some(fx=>fx.type==='shock'&&fx.side!=='enemy'));
  tick(50);
  assert(sim.actors.some(actor=>actor.role!=='hero'&&actor.hp<actor.maxHp));
}
{
  const {sim,tick}=fight('gravity');tick(24);
  assert(sim.useSkill(1));tick(16);
  assert(sim.fx.some(fx=>fx.type==='summonSeal'&&fx.color==='#bc9cff'));
  tick(40);
  assert(sim.actors.some(actor=>actor.role!=='hero'&&actor.hp<actor.maxHp));
}
{
  const {sim,tick}=fight('stars');tick(24);
  assert(sim.restoreAttackCharge({weapon:'sword',strike:3,progress:0}));tick(72);sim.attackUp();tick(18);
  assert(sim.fx.filter(fx=>fx.type==='starfall').length>=4);
}
{
  const hero={x:0,z:0,weapon:'sword',hp:500,maxHp:500,artTraining:{'major-reprisal':2}};
  const sim=createFight({hero,kind:'normal',room:{canWalk:()=>true,hazards:[],enemySpawns:[{x:0,z:5.2}]}});
  let riposte=false;
  for(let step=0;step<800&&!riposte;step++){
    if(sim.fx.some(fx=>fx.shot&&fx.side==='enemy'&&Math.hypot(fx.x-hero.x,fx.z-hero.z)<1.2)){
      sim.move(0,1);sim.mobilityDown();sim.mobilityUp();sim.move(0,0);
    }
    sim.update(1/60);
    riposte=sim.fx.some(fx=>fx.shot&&fx.side==='hero'&&fx.type==='crescent'&&fx.color==='#bc9cff');
  }
  assert(riposte,'a returned projectile triggers the second wave of crescent shots');
}
console.log('Major grace drafts, saves, and four combat transformations passed.');
