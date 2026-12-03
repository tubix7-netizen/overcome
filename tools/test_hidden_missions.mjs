import assert from 'node:assert/strict';
import {newGame,startChurch,saveSlot,loadSlot} from '../journey.js';
import {makeWorld} from '../world.js';
import {hiddenMissionFor,prepareHiddenMission,missionObjectVisible,beginSideMission,useMissionStation,spillMissionWater,sideMissionHint,drawSideMission} from '../hidden-missions.js';

const renderSpy=new Proxy({},{get:()=> (...args)=>{
  assert(args.every(arg=>typeof arg!=='number'||Number.isFinite(arg)));
}});
const solved={};
for(const church of ['ephesus','smyrna']){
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
    assert.equal(hiddenMissionFor('pergamum',map,room),null);
    const [clue,first,second,third]=mission.stations;
    assert(!missionObjectVisible(state,room,mission,clue));
    room.cleared=true;map.checkpoint=map.current=room.id;
    assert(missionObjectVisible(state,room,mission,clue));
    assert(!missionObjectVisible(state,room,mission,first));
    if(solved[church])continue;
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
    }else{
      assert.equal(useMissionStation(state,room,mission,second),null);
      useMissionStation(state,room,mission,first);
      assert.match(spillMissionWater(room,mission,{...pilgrim,dash:1},0),/기울어/);
      assert.match(sideMissionHint(room,mission),/샘/);
      useMissionStation(state,room,mission,first);
      assert.match(spillMissionWater(room,mission,{x:(first.x+second.x)/2,z:(first.z+second.z)/2,dash:0},0),/잿바람/);
      useMissionStation(state,room,mission,first);
      assert.equal(spillMissionWater(room,mission,pilgrim,0),null);
    }
    drawSideMission(renderSpy,state,room,mission,pilgrim,2);
    saveSlot(1,state);
    const restored=loadSlot(1),active=restored.run.map.rooms.find(q=>q.id===room.id);
    const m=prepareHiddenMission(restored,active,world);
    assert.deepEqual(active.hiddenMission,room.hiddenMission);
    if(church==='ephesus')useMissionStation(restored,active,m,m.stations[2]);
    const final=m.stations.at(-1);
    assert.equal(useMissionStation(restored,active,m,final),'complete');
    const field=church==='ephesus'?'goldDust':'gold';
    const amount=church==='ephesus'?2:35;
    assert.equal(restored.run[field],(state.run[field]||0)+amount);
    assert.equal(restored.run.entryLoadout[field],(state.run.entryLoadout[field]||0)+amount);
    assert.equal(useMissionStation(restored,active,m,final),null);
    assert(!prepareHiddenMission(restored,active,world));
    saveSlot(1,restored);assert.equal(loadSlot(1).completedSideMissions[m.id],true);
    assert(!state.completedSideMissions);
    solved[church]=true;
  }
  assert(numberEligible>15&&numberEligible<45);
}
assert.deepEqual(solved,{ephesus:true,smyrna:true});
console.log('Two optional missions passed seeded room discovery, walkable stations, puzzle and transport, spills, dialogue, save/resume and one-time rewards.');
