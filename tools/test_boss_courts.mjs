import assert from 'node:assert/strict';
import {test} from 'node:test';
import {CAMPAIGN} from '../campaign.js';
import {makeWorld} from '../world.js';
import {createFight} from '../fight.js';

const cardinal=[[0,-1],[-1,0],[1,0],[0,1]];
const neighbors=cardinal.map(([dx,dz],id)=>({id,dx,dz,kind:'normal'}));

test('regional boss courts leave paths, spawns and authored attacks playable',()=>{
  const random=Math.random,contours=new Set();
  let seed=77;
  Math.random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  try{
    for(const church of Object.keys(CAMPAIGN)){
      for(let shapeIndex=0;shapeIndex<6;shapeIndex++){
        const name=church+'/'+shapeIndex;
        const room=makeWorld({kind:'boss',church,id:15,neighbors,layoutSeed:207,shapeIndex,decorVariant:shapeIndex%4});
        if(shapeIndex===0)contours.add(JSON.stringify(room.court.edges));
        assert.equal(room.doors.length,4,name);
        for(const {x,z,dx,dz} of room.doors){
          for(let i=0;i<=6;i++){
            const depth=.45*i;
            assert(room.canWalk(x-dx*depth,z-dz*depth,.58),name+' blocked door approach '+dx+','+dz);
          }
          assert(room.findPath(room.spawn.x,room.spawn.z,x-dx*.30,z-dz*.30).length,name+' unreachable door '+dx+','+dz);
        }
        for(let x=-5;x<=5;x+=.25)for(let z=-6;z<=6;z+=.25)
          assert(room.canWalk(x,z,.61),name+' blocked combat floor at '+x+','+z);
        assert(room.enemySpawns.filter(({x,z})=>room.canWalk(x,z,.68)).length>=4,name+' sparse boss spawns');

        const hero={...room.spawn,hp:1000,maxHp:1000,weapon:'scales',attackBonus:1600};
        const fight=createFight({kind:'boss',church,hero,room});
        let warning;
        for(let frame=0;frame<1200&&!warning;frame++){
          fight.update(1/60);
          const boss=fight.actors.find(actor=>actor.boss&&actor.hp>0);
          // Three companies first send an ordinary guard wave into the court.
          if(!boss&&frame%16===0){fight.attackDown();fight.attackUp();}
          if(boss&&fight.hud().bossTell){
            warning=fight.fx.find(({type})=>type==='dangerZone'||type==='dangerLane'||type==='summonSeal');
          }
        }
        assert(warning,name+' boss could not telegraph an attack');
        assert(Number.isFinite(warning.x)&&Number.isFinite(warning.z),name+' malformed warning');
      }
    }
  }finally{
    Math.random=random;
  }
  assert.equal(contours.size,Object.keys(CAMPAIGN).length);
});
