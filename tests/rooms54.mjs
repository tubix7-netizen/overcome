// Continuous normal -> elite -> boss sample. First church uses the starter
// sword with no gear. Later churches test both untempered and recommended
// gear on the same layout. Early deaths end a route, not a free restart.
import assert from 'node:assert/strict';
import {fight,forge} from './combat47.mjs';
import {CHURCH_IDS,promotionWeapons} from '../campaign.js';

const env=process.env,first=Number(env.SEED||901),n=Number(env.N||4);
assert(Number.isSafeInteger(first)&&Number.isSafeInteger(n)&&n>0);
assert(!env.ARENA&&!env.AREA&&!env.FULL);
for(const [rank,church] of CHURCH_IDS.entries()){
  for(const weapon of rank<3?['sword']:promotionWeapons){
    if(env.WEAPON&&env.WEAPON!==weapon)continue;
    for(const total of new Set([0,forge[rank]])){
      for(let seed=first;seed<first+n;seed++){
        const carry={};
        for(const [i,kind] of ['normal','elite','boss'].entries()){
          const roomSeed=(seed+Math.imul(i,0x9e3779b9))>>>0;
          const start=carry.hp;
          const result=fight(rank,seed,total,{weapon,kind,id:[5,10,15][i],roomSeed,carry});
          assert.equal(result.hp,carry.hp);
          console.log(JSON.stringify({church,weapon,kind,start:start??result.max,...result}));
          if(!result.win)break;
        }
      }
    }
  }
}
