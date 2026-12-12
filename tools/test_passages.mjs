import assert from 'node:assert/strict';
import {test} from 'node:test';
import {makeWorld} from '../world.js';
import {CAMPAIGN,CHURCH_IDS} from '../campaign.js';
import {newGame,normalizeState,startChurch} from '../journey.js';
import {passagePlans} from '../passage-plans.js';
const neighbors=[{dx:1,dz:0},{dx:-1,dz:0},{dx:0,dz:1},{dx:0,dz:-1}].map((s,i)=>({...s,id:i+1,kind:'normal'}));
test('passages vary at the starting fork, never repeat next door and survive saves',()=>{
  const seen=new Set();
  for(let i=1;i<=140;i++){
    const s=newGame();
    assert(startChurch(s,CHURCH_IDS[i%7],()=>i/143));
    const rooms=s.run.map.rooms,byId=new Map(rooms.map(q=>[q.id,q]));
    const start=byId.get(0).neighbors.map(id=>byId.get(id).passage);
    assert.equal(start.filter(k=>['nave','bridge'].includes(k)).length,1);
    assert.equal(start.filter(k=>['switchback','cistern','wings','causeways'].includes(k)).length,1);
    const places=rooms.map(r=>r.passage);
    assert.deepEqual(normalizeState(structuredClone(s)).run.map.rooms.map(r=>r.passage),places);
    for(const room of rooms){
      if(!['normal','elite','mid'].includes(room.kind)){assert.equal(room.passage,undefined);continue}
      assert(room.passage==='district'||Object.hasOwn(passagePlans,room.passage));
      seen.add(room.passage);
      for(const n of room.neighbors)assert.notEqual(byId.get(n).passage,room.passage);
    }
  }
  assert.equal(seen.size,Object.keys(passagePlans).length+1);
});
test('the outer edge, collisions and routes agree in all eight combat floor plans',()=>{
  for(const [passage,profile] of Object.entries(passagePlans))for(const church of Object.keys(CAMPAIGN))for(let i=0;i<24;i++){
    const kind=profile.guardian?['normal','elite','mid'][i%3]:'normal';
    const w=makeWorld({kind,church,id:3,neighbors,layoutSeed:i*919+207,shapeIndex:i%6,decorVariant:i%4,archetype:i%10,passage,corruption:i%3,wrath:i>9});
    const id=[church,kind,passage,i].join(' ');
    assert(w.canWalk(w.spawn.x,w.spawn.z,.45),id);
    assert.equal(w.doors.length,4);
    assert(w.enemySpawns.length>=5,id);
    for(const p of w.enemySpawns)assert(w.isReachable(p.x,p.z),id);
    for(const d of w.doors){
      assert(w.isReachable(d.x,d.z),id);
      assert([1.6,2,2.5,3,3.5].some(k=>w.isReachable(d.x-d.dx*k,d.z-d.dz*k)),id);
      assert(w.findPath(w.spawn.x,w.spawn.z,d.x,d.z).length,id);
    }
    if(passage==='cistern'||passage==='switchback'){
      const path=w.findPath(0,-profile.depth+1,0,profile.depth-1);
      assert(path.some(p=>Math.abs(p.x)>2.5),'a route must bend around the void or bank');
    }
  }
});
