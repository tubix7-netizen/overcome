// SEED=501 N=2 node tests/church54.mjs > encounters.jsonl
// Compare decisions in live rooms with normal AI, collisions and phase gates.
// Reset HP/mana per room so losses do not hide downstream boss encounters.
import assert from 'node:assert/strict';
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
function plan(a,b){
  const fusion=fusionFor(a,b);
  const families=layout==='mixed'?ids:layout==='4+2'?[a,a,b,a,b,a]:[a,b,a,b,b,a];
  const weave={trigger:'rhythm',slots:[a,b,'basic']};
  function pilot(sim,hero){
    let h,previous,fusions=0,started=0,bossSamples=0,exposed=0;
    assert(hero.familyCounts[a]&&hero.familyCounts[b]);
    function observe(){
      h=sim.hud();
      if(!h.weave)return;
      const {result,used,slots}=h.weave;
      assert(slots[0]===a&&slots[1]===b);
      if(result?.name===fusion.name&&!previous?.result)fusions++;
      if(used&&!previous?.used)started++;
      previous=h.weave;
      for(const e of sim.actors)if(e.boss&&e.hp>0){
        bossSamples++;
        if(e.exposedUntil>sim.elapsed)exposed++;
      }
    }
    function cast(){
      if(hero.weapon==='greatsword'&&(h.autoChaining||h.charging)){
        if(h.charge>=2)sim.attackUp();
        return true;
      }
      if(!h.weave||hero.attackStage||sim.queuedControls)return false;
      if(h.bladeStep&&sim.useSkill(0))return true;
      const use=i=>h.skillCooldowns[i]<=0&&h.mana>=h.skillCosts[i]&&sim.useSkill(i);
      if(h.weave.follow)return use(1);
      if(h.weave.ready)return use(0);
      if(h.bladeStock===3)return sim.attackDown();
      if(hero.weapon==='scales'&&h.weave.wait>0)return use(2);
      return false;
    }
    function summary(){
      observe();
      return {started,fusions,bossSamples,exposed,ls:hero.lifeSteal};
    }
    return {observe,cast,summary,guard:()=>!!(h.weave?.followGuard||h.weave?.shield),
      dash:distance=>h.weave?.followDash&&distance<6.5};
  }
  return {families,weave,pilot,kite:!!env.KITE};
}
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
        const result=fight(rank,seed,forge[rank],{weapon,kind,id:[5,10,15][i],roomSeed,plan:plan(a,b)});
        assert(result.hits>0&&result.time>0);
        assert(kind!=='boss'||result.bossSamples>0);
        console.log(JSON.stringify({weapon,church:CHURCH_IDS[rank],kind,layout,a,b,move,...result}));
      }
    }
  }
}
