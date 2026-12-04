import assert from 'node:assert/strict';
import {newGame,startChurch,abandonChurch,saveSlot,loadSlot} from '../journey.js';
import {makeWorld} from '../world.js';
import {hiddenMissionFor,prepareHiddenMission,missionObjectVisible,beginSideMission,useMissionStation,spillMissionWater,sideMissionHint,drawSideMission} from '../hidden-missions.js';

const renderSpy=new Proxy({},{get:()=> (...args)=>{
  assert(args.every(arg=>typeof arg!=='number'||Number.isFinite(arg)));
}});
const solved={};
const loomSolutions={
  1:[1,2], 2:[1,2,3], 4:[2,3], 5:[1,3]
};
const solvedSamples=new Set();
for(const church of ['ephesus','smyrna','thyatira']){
  let numberEligible=0;
  for(let i=0;i<64;i++){
    const state=newGame();
    assert(startChurch(state,church,()=>(i+1)/65));
    const {map}=state.run;
    const eligible=map.rooms.filter(room=>hiddenMissionFor(church,map,room));
    assert(eligible.length<=1);
    if(!eligible.length)continue;
    numberEligible++;
    const room=eligible[0],neighbors=room.neighbors.map(id=>{
      const n=map.rooms.find(other=>other.id===id);
      return {id,dx:n.x-room.x,dz:room.y-n.y,kind:n.kind};
    });
    const world=makeWorld({...room,church,neighbors}),mission=prepareHiddenMission(state,room,world);
    assert(mission,'eligible room has enough reachable floor');
    assert(mission.stations.every(p=>world.canWalk(p.x,p.z,.48)&&world.findPath(world.spawn.x,world.spawn.z,p.x,p.z).length));
    if(church==='thyatira'){
      const projected=mission.stations.slice(1).map(p=>.865*p.x-.502*p.z);
      assert(projected[0]<projected[1]&&projected[1]<projected[2],'pedal labels follow the field camera from left to right');
    }
    assert.equal(hiddenMissionFor('pergamum',map,room),null);
    const [clue,first,second,third]=mission.stations;
    assert(!missionObjectVisible(state,room,mission,clue));
    room.cleared=true;map.checkpoint=map.current=room.id;
    assert(missionObjectVisible(state,room,mission,clue));
    assert(!missionObjectVisible(state,room,mission,first));
    if(church==='thyatira'?solvedSamples.has(mission.sample):solved[church])continue;
    assert(beginSideMission(state,room,mission));
    assert.equal(beginSideMission(state,room,mission),false);
    assert(mission.story.opening.some(([who])=>who==='hero')&&mission.story.opening.some(([who])=>who==='guide'));
    assert(mission.story.closing.some(([who])=>who==='hero')&&mission.story.closing.some(([who])=>who==='guide'));
    const pilgrim={x:first.x,z:first.z,dash:0,angle:1};
    if(church==='ephesus'){
      assert.match(useMissionStation(state,room,mission,second),/순서/);
      assert.match(sideMissionHint(room,mission),/한 줄/);
      useMissionStation(state,room,mission,first);
      assert.match(useMissionStation(state,room,mission,third),/순서/);
      useMissionStation(state,room,mission,first);
    }else if(church==='smyrna'){
      assert.equal(useMissionStation(state,room,mission,second),null);
      useMissionStation(state,room,mission,first);
      assert.match(spillMissionWater(room,mission,{...pilgrim,dash:1},0),/기울어/);
      assert.match(sideMissionHint(room,mission),/샘/);
      useMissionStation(state,room,mission,first);
      assert.match(spillMissionWater(room,mission,{x:(first.x+second.x)/2,z:(first.z+second.z)/2,dash:0},0),/잿바람/);
      useMissionStation(state,room,mission,first);
      assert.equal(spillMissionWater(room,mission,pilgrim,0),null);
    }else{
      assert(loomSolutions[mission.sample]);
      assert.match(sideMissionHint(room,mission),/견본 .*현재 흰·흰·흰/);
      assert.deepEqual(mission.stations.slice(1).map(p=>p.action),['왼발판 밟기','가운데 발판 밟기','오른발판 밟기']);
      for(const p of mission.stations.slice(1))assert(missionObjectVisible(state,room,mission,p));
      const hint=sideMissionHint(room,mission);
      useMissionStation(state,room,mission,third);
      assert.match(sideMissionHint(room,mission),/현재 흰·자주·자주/);
      useMissionStation(state,room,mission,third);
      assert.equal(sideMissionHint(room,mission),hint);
      useMissionStation(state,room,mission,mission.stations[loomSolutions[mission.sample][0]]);
      assert.equal(state.completedSideMissions?.loom,undefined);
    }
    drawSideMission(renderSpy,state,room,mission,pilgrim,2);
    saveSlot(1,state);
    const restored=loadSlot(1),active=restored.run.map.rooms.find(q=>q.id===room.id);
    const m=prepareHiddenMission(restored,active,world);
    assert.deepEqual(active.hiddenMission,room.hiddenMission);
    if(church==='ephesus')useMissionStation(restored,active,m,m.stations[2]);
    let final=m.stations.at(-1);
    if(church==='thyatira'){
      assert.equal(m.sample,mission.sample);
      assert.equal(sideMissionHint(active,m),sideMissionHint(room,mission));
      assert.deepEqual(m.stations,mission.stations);
      const solution=loomSolutions[m.sample];
      for(const i of solution.slice(1,-1))useMissionStation(restored,active,m,m.stations[i]);
      final=m.stations[solution.at(-1)];
      solvedSamples.add(m.sample);
    }
    assert.equal(useMissionStation(restored,active,m,final),'complete');
    const field=church==='smyrna'?'gold':'goldDust';
    const amount={ephesus:2,smyrna:35,thyatira:3}[church];
    assert.equal(restored.run[field],(state.run[field]||0)+amount);
    assert.equal(restored.run.entryLoadout[field],(state.run.entryLoadout[field]||0)+amount);
    assert.equal(useMissionStation(restored,active,m,final),null);
    const finished=prepareHiddenMission(restored,active,world);
    if(church==='ephesus'){
      assert.equal(active.hiddenMission.step,3);
      assert(finished,'lit lamps and the returning traveler stay visible');
      assert(finished.stations.every(station=>!missionObjectVisible(restored,active,finished,station)));
      drawSideMission(renderSpy,restored,active,finished,pilgrim,3);
    }else assert.equal(finished,null);
    saveSlot(1,restored);assert.equal(loadSlot(1).completedSideMissions[m.id],true);
    assert(!state.completedSideMissions);
    if(church==='thyatira'){
      assert(abandonChurch(restored));
      assert.equal(restored.run.goldDust,(state.run.goldDust||0)+3);
      saveSlot(2,state);
      assert(!loadSlot(2).completedSideMissions?.loom);
    }
    solved[church]=true;
  }
  assert(numberEligible>15&&numberEligible<45);
}
assert.deepEqual(solved,{ephesus:true,smyrna:true,thyatira:true});
assert.deepEqual([...solvedSamples].sort(),[1,2,4,5]);
console.log('Three optional missions passed seeded discovery, reachable stations, puzzles, dialogue, save/resume and one-time rewards. All four loom patterns solved.');
