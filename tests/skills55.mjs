// Cross all four attack and utility choices for warriors and all six summons
// with all four support skills. Every weapon/skill pair gets the SAME gear
// rolls, church rank, arena and reaction schedule within each block.
import assert from 'node:assert/strict';
import {CHURCH_IDS} from '../campaign.js';
import {equipTechnique,selectedTechnique,techniqueChoices,unlockTechnique} from '../techniques.js';
import {normalizeTechniqueTraining,techniqueRank} from '../technique-training.js';
import {fusionFor} from '../weave-paths.js';
import {fight,forge} from './combat47.mjs';
import {linkPlan} from './link-plan.mjs';

const env=process.env;
const precise=env.PRECISE==='1',mastery=Number(env.MASTERY||0);
assert(Number.isInteger(mastery)&&mastery>=0&&mastery<=4);
const ranks=(env.RANKS||'3,5,6').split(',').map(Number);
const kinds=(env.KINDS||'boss').split(',');
const weapons=['greatsword','wand'].filter(w=>!env.WEAPON||w===env.WEAPON);
const rooms=['normal','elite','boss'];
// The last three pairs are reserved for an independent rerun.
const builds=env.OTHER==='2'?[
  ['watchman','kindler','4+2'],['scout','cantor','3+3'],['warder','wayfarer','4+2']
]:env.OTHER==='1'?[
  ['warder','kindler','4+2'],['watchman','cantor','3+3'],
  ['wayfarer','scout','4+2'],['cantor','warder','3+3'],
  ['scout','watchman','4+2'],['kindler','wayfarer','3+3']
]:[
  ['watchman','warder','4+2'],['scout','kindler','3+3'],
  ['cantor','wayfarer','4+2'],['warder','scout','3+3'],
  ['kindler','cantor','4+2'],['wayfarer','watchman','3+3']
];
const start=Number(env.SEED||2101),offset=Number(env.OFFSET||0);
const n=Number(env.N||2),parts=Number(env.PARTS||1),part=Number(env.PART||0);
assert([start,n,parts,part,offset].every(Number.isSafeInteger)&&n>0&&part>=0&&part<parts&&offset>=0);
assert(weapons.length&&ranks.every(i=>[3,4,5,6].includes(i))&&kinds.every(k=>rooms.includes(k)));
assert(!env.ARENA&&!env.AREA&&!env.NO_SKILL&&!env.NO_DASH);
let job=0;
for(let j=0;j<n;j++)for(const rank of ranks)for(const [index,church] of CHURCH_IDS.entries()){
  const seed=start+j;
  // Rotate the set between progression tiers. Offset changes the gear
  // pairing independently of the layout/gear RNG seed.
  const [a,b,layout]=builds[(j+offset+2*(rank-3))%builds.length];
  for(const kind of kinds)for(const weapon of weapons){
    const i=rooms.indexOf(kind);
    const roomSeed=(seed+Math.imul(i+3*index,0x9e3779b9))>>>0;
    for(const {id:attack} of techniqueChoices(weapon,0))for(const {id:utility} of techniqueChoices(weapon,1)){
      if(job++%parts!==part)continue;
      const plan=linkPlan(a,b,layout,false,precise);
      plan.church=church;
      plan.prepare=run=>{
        // All seven destinations may be reached after promotion. Put only
        // OTHER churches in the first-clear list. Rank 4 keeps its extra wave.
        run.clearedChurches=CHURCH_IDS.filter(id=>id!==church).slice(0,rank);
        for(const [slot,id] of [attack,utility].entries()){
          if(mastery)run.artTraining['mastery:'+weapon+':'+slot]=mastery;
          if(id!=='origin')assert(unlockTechnique(run,slot,id));
          assert(equipTechnique(run,slot,id));
          assert.equal(selectedTechnique(run,slot).id,id);
        }
        normalizeTechniqueTraining(run);
      };
      const pilot=plan.pilot;
      plan.pilot=(sim,hero)=>{
        for(const slot of [0,1])assert.equal(techniqueRank(hero,slot),mastery);
        assert.equal(selectedTechnique(hero,0).id,attack);
        assert.equal(selectedTechnique(hero,1).id,utility);
        return pilot(sim,hero);
      };
      const result=fight(rank,seed,forge[rank],{weapon,kind,id:[5,10,15][i],roomSeed,plan});
      assert(result.hits>0&&result.time>0&&(!(kind==='boss')||result.bossSamples>0));
      console.log(JSON.stringify({church,kind,precise,mastery,weapon,attack,utility,layout,a,b,move:fusionFor(a,b).id,...result}));
    }
  }
}
