import assert from 'node:assert/strict';
import {test} from 'node:test';
import {beginSideMission,hiddenMissionFor,prepareHiddenMission,useMissionStation} from '../hidden-missions.js';
import {abandonChurch,chooseClass,claimPromise,clearRoom,discoverAntipas,newGame,normalizeState,rewardOptions,setPilgrim,startChurch,visitRoom} from '../journey.js';
import {antipasEvacuationGoal} from '../pergamum-trial.js';
import {scriptureMilestoneList} from '../scripture-milestones.js';
import {availableScriptures,claimScriptureChapter,collectableScriptureIds,preferredScriptures,scriptureBonuses} from '../treasures.js';
import {makeWorld} from '../world.js';

function pilgrim(){
  const state=newGame();
  assert(setPilgrim(state,{gender:'female',name:'샘물'}));
  return state;
}

function travelTo(state,target){
  const map=state.run.map;
  const bossId=map.rooms.find(room=>room.kind==='boss').id;
  const paths=[[map.current]],visited=new Set([map.current]);
  for(const path of paths){
    const id=path.at(-1);
    if(id===target){
      for(const step of path.slice(1)){
        assert(visitRoom(state,step));
        if(state.run.phase==='combat')assert(clearRoom(state,80));
      }
      return;
    }
    for(const next of map.rooms.find(room=>room.id===id).neighbors){
      if(visited.has(next)||(next===bossId&&target!==bossId))continue;
      visited.add(next);
      paths.push([...path,next]);
    }
  }
  assert.fail(`Room ${target} is unreachable`);
}

function reachAltar(state){
  travelTo(state,state.run.map.sealRoomId);
  travelTo(state,state.run.map.rooms.find(room=>room.kind==='boss').id);
  assert.equal(state.run.phase,'reward');
}

const owns=(state,id)=>availableScriptures(state).includes(id);

test('recording the Ephesus blessing and a third distinct church unlocks their chapters',()=>{
  const state=pilgrim();
  assert(startChurch(state,'ephesus',()=>.21));
  reachAltar(state);
  assert(!owns(state,'ephesians6'));
  assert(claimPromise(state,rewardOptions(state)[0].id));
  assert(owns(state,'ephesians6'));
  assert.deepEqual(preferredScriptures(state),['matthew24']);

  assert(startChurch(state,'smyrna',()=>.21,['ephesians6']));
  assert.equal(scriptureBonuses(state).projectileDefense,.20);
  reachAltar(state);
  assert(claimPromise(state,rewardOptions(state)[0].id));
  assert(!owns(state,'samuel17'));
  assert(chooseClass(state,'bow'));

  assert(startChurch(state,'pergamum',()=>.21));
  reachAltar(state);
  assert(!owns(state,'samuel17'));
  assert(claimPromise(state,rewardOptions(state)[0].id));
  assert(owns(state,'samuel17'));
  assert.deepEqual(preferredScriptures(state),['ephesians6']);
  assert(startChurch(state,'thyatira',()=>.21,['samuel17']));
  assert.equal(scriptureBonuses(state).bossDamage,.22);

  const journal=scriptureMilestoneList(state);
  assert.deepEqual(new Set(journal.map(entry=>entry.id)),new Set(['ephesians6','john1','psalm23','samuel17']));
  assert(journal.every(entry=>entry.condition.length>0&&entry.acquired===owns(state,entry.id)));
});

test('only completing the Ephesus lamp puzzle unlocks John 1',()=>{
  const state=pilgrim();
  assert(startChurch(state,'ephesus',()=>1/65));
  const map=state.run.map;
  const room=map.rooms.find(room=>hiddenMissionFor('ephesus',map,room)==='lamps');
  assert(room);
  travelTo(state,room.id);
  const neighbors=room.neighbors.map(id=>{
    const adjacent=map.rooms.find(candidate=>candidate.id===id);
    return {id,kind:adjacent.kind,dx:adjacent.x-room.x,dz:room.y-adjacent.z};
  });
  const mission=prepareHiddenMission(state,room,makeWorld({...room,church:'ephesus',neighbors}));
  assert(mission);
  const [,first,second,third]=mission.stations;
  assert(beginSideMission(state,room,mission));
  assert.match(useMissionStation(state,room,mission,second),/순서/);
  useMissionStation(state,room,mission,first);
  useMissionStation(state,room,mission,second);
  assert(!owns(state,'john1'));
  assert.equal(useMissionStation(state,room,mission,third),'complete');
  assert(owns(state,'john1'));
  assert.equal(useMissionStation(state,room,mission,third),null);
  assert.deepEqual(state.run.scriptureLoadout,['matthew24']);
  assert(abandonChurch(state));
  assert(owns(state,'john1'));
});

test('evacuating all three groups in the witness trial unlocks Psalm 23',()=>{
  const state=pilgrim();
  assert(startChurch(state,'pergamum',()=>.21));
  travelTo(state,state.run.map.antipas.host);
  const witness=discoverAntipas(state);
  assert(witness);
  assert(visitRoom(state,witness.id));
  witness.fieldLoot=['psalm23','joshua6'].map(scripture=>({id:'scripture:'+scripture,type:'fieldScripture',scripture,x:0,z:0}));
  assert(!clearRoom(state,80,{rescuedGroups:antipasEvacuationGoal-1}));
  assert(!owns(state,'psalm23'));
  assert.equal(witness.fieldLoot.length,2);
  assert(clearRoom(state,80,{rescuedGroups:antipasEvacuationGoal}));
  assert(owns(state,'psalm23'));
  assert.deepEqual(witness.fieldLoot.map(drop=>drop.scripture),['joshua6']);
  assert.equal(scriptureBonuses(state).roomHeal,0);
  assert(abandonChurch(state));
  assert(owns(state,'psalm23'));
});

test('loading older records grants milestones once and preserves chosen chapters',()=>{
  const legacy=pilgrim();
  assert(claimScriptureChapter(legacy,'john1'),'older records can already own a chapter from a drop');
  const loadout=['matthew24','john1'];
  assert(startChurch(legacy,'thyatira',()=>.21,loadout));
  legacy.promises=['crown','second_life','manna','white_stone','new_person','crown'];
  legacy.completedSideMissions={lamps:true};
  legacy.pergamumWitnessWon=true;
  const entry=legacy.run.map.rooms[0];
  entry.fieldLoot=[
    {id:'scripture:psalm',type:'fieldScripture',scripture:'psalm23',x:1,z:1},
    {id:'scripture:joshua',type:'fieldScripture',scripture:'joshua6',x:2,z:2}
  ];
  const twoChurches=normalizeState(structuredClone(legacy));
  assert(!owns(twoChurches,'samuel17'),'extra blessings from the same church and the finale do not count');
  assert(owns(twoChurches,'psalm23'));
  assert.deepEqual(twoChurches.run.map.rooms[0].fieldLoot.map(drop=>drop.scripture),['joshua6']);

  legacy.promises.push('fruit');
  const first=normalizeState(structuredClone(legacy));
  const second=normalizeState(structuredClone(first));
  assert.deepEqual(new Set(first.scriptureChapters),new Set(['matthew24','john1','psalm23','ephesians6','samuel17']));
  assert.equal(first.scriptureChapters.length,5);
  assert.deepEqual(second.scriptureChapters,first.scriptureChapters);
  assert.deepEqual(second.run.scriptureLoadout,loadout);
  assert.deepEqual(preferredScriptures(second),loadout);
  assert.equal(second.run.maxHp,legacy.run.maxHp);
  assert(second.scriptureChapters.filter(id=>id!=='matthew24').every(id=>collectableScriptureIds.includes(id)));
});
