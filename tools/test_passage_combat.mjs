import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createFight} from '../fight.js';
import {makeWorld} from '../world.js';
import {passagePlans} from '../passage-plans.js';

const neighbors=[[0,-1],[0,1],[1,0],[-1,0]].map(([dx,dz],id)=>({dx,dz,id,kind:'normal'}));
const inward=p=>({x:p.x-p.dx*1.05,z:p.z-p.dz*1.05});
const distance=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z);
const tick=sim=>sim.update(1/60);
function pursue(room,from,to,role){
  const hero={...to,hp:1000,maxHp:1000};
  const sim=createFight({hero,room:{...room,openingDrill:true,hazards:[]},kind:'normal'});
  for(let i=0;i<24;i++)tick(sim);
  const foe=sim.actors.find(actor=>actor.role===role);
  for(const other of sim.actors)if(other!==hero&&other!==foe)other.hp=0;
  Object.assign(foe,from,{recover:0,vx:0,vz:0,actions:0,path:[],routeGoal:null});
  assert(room.canWalk(foe.x,foe.z,foe.radius));
  for(let i=0;i<60*25&&!foe.actions;i++){
    const before={x:foe.x,z:foe.z};
    tick(sim);
    assert(distance(foe,before)<.17,'no teleport through the bend');
    assert(room.canWalk(foe.x,foe.z,foe.radius),'walk inside the room');
  }
  assert(foe.actions,room.passage+' '+role+' did not reach attack range');
  assert(distance(foe,hero)<=foe.reach+.05);
  return {hero,foe,sim};
}
test('melee and ranged pursuers can attack across each new floor plan',()=>{
  for(const passage of Object.keys(passagePlans)){
    const room=makeWorld({passage,kind:'normal',church:'ephesus',neighbors,layoutSeed:50,id:4,archetype:0});
    const axis=room.bounds.halfX>room.bounds.halfZ?'dx':'dz';
    const endpoints=[-1,1].map(dir=>inward(room.doors.find(door=>door[axis]===dir)));
    pursue(room,...endpoints,'shade');
    pursue(room,...endpoints.reverse(),'opening_archer');
  }
});

// Both ends are within bow range, but only the north turn has a clear lane.
function elbow(){
  return {
    id:4,layoutSeed:50,passage:'elbow',enemySpawns:[{x:-2,z:0}],
    canWalk:(x,z,r=.35)=>Math.abs(x)+r<6&&Math.abs(z)+r<6&&(Math.abs(x)>.2+r||z>1+r),
    findPath(ax,az,bx,bz){
      const side=Math.sign(ax);
      return [{x:side*.85,z:1.8},{x:-side*.85,z:1.8},{x:bx,z:bz}];
    }
  };
}
test('an archer rounds cover before shooting a hero hugging the wall',()=>{
  const {hero,foe,sim}=pursue(elbow(),{x:-2,z:0},{x:.56,z:0},'opening_archer');
  assert(foe.z>1);
  for(let i=0;i<180&&hero.hp===hero.maxHp;i++)tick(sim);
  assert(hero.hp<hero.maxHp);
});
test('a separated summon follows the path around a corner before falling back to recall',()=>{
  const room=elbow(),hero={x:2,z:0,weapon:'wand',summonHost:[{id:'origin',hp:60}]};
  const sim=createFight({hero,room,kind:'safe'});
  const ally=sim.actors.find(a=>a.summonId==='origin');
  Object.assign(ally,{x:-2,z:0});
  let corner=false;
  for(let frame=0;frame<92;frame++){
    const before={x:ally.x,z:ally.z};
    tick(sim);
    assert(distance(ally,before)<.13);
    assert(room.canWalk(ally.x,ally.z,.16));
    if(ally.z>1.2)corner=true;
  }
  assert(corner);
  assert(distance(ally,hero)<1.51);
});
