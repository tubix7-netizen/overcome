import assert from 'node:assert/strict';
import {test} from 'node:test';
import {artUnlocked} from '../arts.js';
import {createFight} from '../fight.js';
import {growthHero} from '../growth.js';
import {abandonChurch,claimPromise,newGame,normalizeState,rewardOptions,startChurch} from '../journey.js';
import {chooseStarterUtility,starterUtilityChoices} from '../starter-utility.js';
import {equipTechnique,selectedTechnique,techniqueOwned,unlockTechnique} from '../techniques.js';

const ids=['origin','parry','afterimage'];
const choices=state=>starterUtilityChoices(state.run).map(technique=>technique.id);
const restore=state=>normalizeState(JSON.parse(JSON.stringify(state)));

function afterFirstChurch(){
  const state=newGame();
  assert(startChurch(state,'smyrna',()=>.21));
  assert.deepEqual(choices(state),[]);
  state.run.phase='reward';
  assert(claimPromise(state,rewardOptions(state)[0].id));
  assert(!artUnlocked(state.run,1));
  return state;
}

for(const id of ids){
  test(`${id} can be equipped once in the second church and survives retreat`,()=>{
    let state=afterFirstChurch();
    assert.deepEqual(choices(state),[]);
    assert(!startChurch(state,'smyrna',()=>.21));
    assert(startChurch(state,'ephesus',()=>.21));
    assert.deepEqual(choices(state),ids);
    assert(!chooseStarterUtility(state.run,'flash-thrust'));
    state=restore(state);
    assert.deepEqual(choices(state),ids);
    assert(abandonChurch(state));
    assert(startChurch(state,'pergamum',()=>.21));
    assert.deepEqual(choices(state),ids);

    const graceCount=state.run.gracePending;
    assert(chooseStarterUtility(state.run,id));
    assert.equal(state.run.gracePending,graceCount);
    assert.deepEqual(choices(state),[]);
    assert(!chooseStarterUtility(state.run,id));
    assert(artUnlocked(state.run,1));
    assert.deepEqual(state.run.learnedTechniques||[],id==='origin'?[]:[id]);
    for(const candidate of ids)assert.equal(techniqueOwned(state.run,1,candidate),candidate===id);

    state=restore(state);
    assert(artUnlocked(state.run,1));
    assert.equal(selectedTechnique(state.run,1).id,id);
    assert.equal(selectedTechnique({weapon:'sword',...growthHero(state)},1).id,id);
    assert.equal(equipTechnique(state.run,1,'origin'),id==='origin');
    const hero={weapon:'sword',x:0,z:0,angle:0,hp:100,maxHp:100,...growthHero(state)};
    const room={canWalk:()=>true,hazards:[],enemySpawns:[{x:0,z:4}]};
    const sim=createFight({hero,room,kind:'normal'});
    assert(sim.useSkill(1));
    for(let frame=0;frame<12;frame++)sim.update(1/60);
    assert(sim.hud().skillCooldowns[1]>0);
    if(id==='origin')assert(hero.utility.bladeReachScale>1);
    if(id==='parry')assert(sim.fx.some(effect=>effect.kit==='parry'));
    if(id==='afterimage'){
      assert(Math.hypot(hero.x,hero.z)<.5,'the light double does not move the pilgrim');
      assert(sim.fx.some(effect=>effect.kit==='mirror'));
      for(let frame=0;frame<60&&!sim.actors.some(actor=>actor!==hero&&actor.hp>0);frame++)sim.update(1/60);
      const foe=sim.actors.find(actor=>actor!==hero&&actor.hp>0);
      for(const other of sim.actors)if(other!==hero&&other!==foe)Object.assign(other,{x:30,z:30,recover:60});
      Object.assign(foe,{x:0,z:1.6,hp:500,maxHp:500,recover:60,anchor:true,ward:false});
      const before=foe.hp;
      sim.attackDown();sim.attackUp();
      let copied=false;
      for(let frame=0;frame<30;frame++){sim.update(1/60);copied||=sim.fx.filter(effect=>effect.kit==='mirror').length>=2}
      assert(copied,'the double copies the strike');
      assert(foe.hp<before);
    }

    assert(abandonChurch(state));
    assert.equal(selectedTechnique(state.run,1).id,id);
    assert(startChurch(state,'ephesus',()=>.21));
    assert.deepEqual(choices(state),[]);
    if(id!=='origin')assert(unlockTechnique(state.run,1,'origin'));
    assert(equipTechnique(state.run,1,'origin'));
  });
}

test('old known utilities remain equipped without a starter choice',()=>{
  const state=afterFirstChurch();
  assert(startChurch(state,'ephesus',()=>.21));
  delete state.run.artUnlocks;
  assert(unlockTechnique(state.run,1,'parry'));
  assert(equipTechnique(state.run,1,'parry'));
  const resumed=restore(state);
  assert.equal(selectedTechnique(resumed.run,1).id,'parry');
  assert(techniqueOwned(resumed.run,1,'origin'));
  assert.deepEqual(choices(resumed),[]);
});
