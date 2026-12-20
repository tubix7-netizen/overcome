// SEED=501 N=2 node tests/church54.mjs > encounters.jsonl
// Compare decisions in live rooms with normal AI, collisions and phase gates.
// Reset HP/mana per room so losses do not hide downstream boss encounters.
import assert from 'node:assert/strict';
import {linkPlan} from './link-plan.mjs';
import {fight,forge} from './combat47.mjs';
import {CHURCH_IDS,promotionWeapons} from '../campaign.js';
import {gearFamilies} from '../gear-builds.js';
import {fusionFor} from '../weave-paths.js';

const env=process.env, ids=Object.keys(gearFamilies);
const pairs=ids.flatMap((a,i)=>ids.slice(i+1).map(b=>[a,b]));
assert.equal(pairs.length,15);
const rooms=['normal','elite','boss'];
const ranks=(env.RANKS||'1,2,3,4,5,6').split(',').map(Number);
const n=Number(env.N||1),first=Number(env.SEED||501);
const parts=Number(env.PARTS||1),part=Number(env.PART||0);
const layout=env.LAYOUT||'mixed';
assert(['mixed','4+2','3+3'].includes(layout));
assert(ranks.every(i=>Number.isInteger(i)&&i>=1&&i<=6));
assert([n,first,part,parts].every(Number.isSafeInteger)&&n>0&&part>=0&&part<parts);
assert(!env.ARENA&&!env.AREA&&!env.NO_SKILL&&!env.NO_DASH);
let job=0;
for(let seed=first;seed<first+n;seed++)for(const rank of ranks){
  for(const weapon of rank<3?['sword']:promotionWeapons){
    if(env.WEAPON&&!env.WEAPON.split(',').includes(weapon))continue;
    for(const [i,kind] of rooms.entries()){
      if(env.KIND&&env.KIND!==kind)continue;
      const roomSeed=(seed+Math.imul(i,0x9e3779b9))>>>0;
      for(const pair of pairs){
        const [a,b]=env.REVERSE?[pair[1],pair[0]]:pair;
        const move=fusionFor(a,b).id;
        if(env.MOVES&&!env.MOVES.split(',').includes(move))continue;
        if(job++%parts!==part)continue;
        const result=fight(rank,seed,forge[rank],{weapon,kind,id:[5,10,15][i],roomSeed,plan:linkPlan(a,b,layout,!!env.KITE)});
        assert(result.hits>0&&result.time>0);
        assert(kind!=='boss'||result.bossSamples>0);
        console.log(JSON.stringify({weapon,church:CHURCH_IDS[rank],kind,layout,a,b,move,...result}));
      }
    }
  }
}
