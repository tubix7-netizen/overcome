import assert from 'node:assert/strict';
import {newGame,startChurch,visitRoom,clearRoom,abandonChurch,normalizeState,newRun,die} from '../journey.js';
import {CHURCH_IDS} from '../campaign.js';
import {makeWorld} from '../world.js';
import {beginTrial,hasLamp,lampRank,lightLamp,nextFlame,normalizeLamp,settleTrial,stepTrial,trialAt,trialKill,trialProgress} from '../lamp-journey.js';

const reload=s=>normalizeState(JSON.parse(JSON.stringify(s)));
const getRoom=(s,id)=>s.run.map.rooms.find(room=>room.id===id);
const firstTrial=s=>s.run.map.rooms.find(room=>trialAt(s.run,room)==='path'&&room.neighbors.includes(0));

for(const id of ['echo','tide','star']){
  let state=newGame();
  assert(!startChurch(state,'unknown',()=>0,[],id));
  assert(!hasLamp(state.run));
  assert(!startChurch(state,'ephesus',()=>0,[],'constructor'));
  assert(!startChurch(state,'ephesus',()=>0,[],[id]));
  assert(startChurch(state,'ephesus',()=>.2,[],id));
  assert(!lightLamp(state.run,id));
  const first=firstTrial(state).id;
  assert(visitRoom(state,first));
  assert(!clearRoom(state,0,{lampTrial:true}));
  assert.equal(state.run.lampTrials,0);
  state=reload(state);
  assert.equal(state.run.phase,'map');
  assert.equal(getRoom(state,first).cleared,false);
  assert(visitRoom(state,first));
  assert(clearRoom(state,state.run.hp,{lampTrial:true}));
  assert.equal(state.run.lampTrials,1);
  assert.equal(getRoom(state,first).emberReceipt,'불씨 1 / 2');
  assert(!clearRoom(state,state.run.hp,{lampTrial:true}));
  state=reload(state);
  assert.equal(state.run.lamp,id);
  assert.equal(trialAt(state.run,getRoom(state,first)),null);
  assert.equal(state.run.lampTrials,1);
  assert(abandonChurch(state));
  assert.equal(state.run.lamp,id);
  assert.equal(state.run.lampTrials,0);
  assert(!startChurch(state,'ephesus',()=>.7,[],id==='star'?'tide':'star'));
  assert(startChurch(state,'smyrna',()=>.4));
  assert(visitRoom(state,firstTrial(state).id));
  assert(clearRoom(state,50,{lampTrial:false}));
  assert.equal(state.run.lampTrials,0);
  assert(die(state));state=reload(state);
  assert.equal(state.run.lamp,id);
  assert(newRun(state));
  assert(!hasLamp(state.run));
  assert.equal(lampRank(state.run),0);
}
{
  const old=newGame();
  assert(startChurch(old,'ephesus'));
  const loaded=reload(old);
  assert(!hasLamp(loaded.run));
  assert(!firstTrial(loaded));
  assert(abandonChurch(loaded));
  assert(startChurch(loaded,'ephesus',()=>.1,undefined,'echo'));
  const run=loaded.run;
  const q=firstTrial(loaded);
  assert.equal(lampRank(run),1);
  run.lampTrials=1;
  assert.equal(settleTrial(run,q,true),'폭발 범위 확대');
  assert.equal(settleTrial(run,q,true),'');
  assert.equal(lampRank(run),2);
  assert.match(nextFlame(run),/불씨 3개/);
  run.lampTrials=5;
  assert.equal(lampRank(run),3);
  const before=run.rerolls;
  const next=run.map.rooms.find(other=>other!==q&&trialAt(run,other));
  if(next){
    assert.match(settleTrial(run,next,true),/다시 뽑기/);
    assert.equal(run.rerolls,before+1);
    assert.equal(settleTrial(run,next,true),'');
    assert.equal(run.rerolls,before+1);
  }
  run.lampTrials=-10;
  normalizeLamp(run);
  assert.equal(run.lampTrials,0);
  run.clearedChurches=['smyrna'];
  assert.equal(lampRank(run),2);
  run.clearedChurches=CHURCH_IDS.slice(0,3);
  assert.equal(lampRank(run),3);
  run.lamp='__proto__';
  normalizeLamp(run);
  assert(!hasLamp(run));
}
const rush={id:'rush',kills:[],won:false};
for(const at of [2,3,4,9])trialKill(rush,at);
assert(!rush.won);
assert.match(trialProgress(rush,9),/3 \/ 4/);
trialKill(rush,9);
assert(rush.won);
assert.match(trialProgress(rush,27),/확보/);
const keep={id:'keep',stations:[{x:0,z:0}],step:0,won:false};
stepTrial(keep,{x:0,z:1},2);
stepTrial(keep,{x:2,z:1},10);
assert.equal(keep.step,2);
stepTrial(keep,{x:1,z:1},2);
assert(keep.won);

// Challenge stations must actually be on reachable floor in all seven districts.
let walked=0;
for(const church of CHURCH_IDS)for(let seed=1;seed<=6;seed++){
  const state=newGame();
  assert(startChurch(state,church,()=>seed*.103,[],'star'));
  const q=firstTrial(state),entry=getRoom(state,0);
  const neighbors=q.neighbors.map(id=>{
    const n=getRoom(state,id);return {id,dx:n.x-q.x,dz:q.y-n.y,kind:'unknown'};
  });
  const w=makeWorld({...q,church,neighbors});
  const d=w.doors.find(door=>door.target===entry.id);
  const origin={x:d.x-2.05*d.dx,z:d.z-2.05*d.dz};
  const t=beginTrial(state.run,q,w,w.canWalk(origin.x,origin.z,.4)?origin:w.spawn);
  assert.equal(t.id,'path',church+' seed '+seed);
  for(const p of t.stations){
    assert(w.canWalk(p.x,p.z,.40));
    assert(w.isReachable(p.x,p.z));
    stepTrial(t,p,.03);walked++;
  }
  assert(t.won);
}
console.log('Lamp selection, rollback, restart, rank, optional trials and '+walked+' walkable stations passed.');
