// N=4 SEED=501 RANKS=3,4,5,6 node tests/route48.mjs
// Three consecutive encounters per sample. No potions, rest, refills, new
// cards, or replacement gear. This measures combat attrition, not a full run.
import assert from 'node:assert/strict';
import {fight,forge} from './combat47.mjs';
import {promotionWeapons} from '../campaign.js';

const env=process.env;
const weapons=env.WEAPON?env.WEAPON.split(','):promotionWeapons;
const ranks=(env.RANKS||'3,4,5,6').split(',').map(Number);
const count=Number(env.N||1),first=Number(env.SEED||101);
assert(weapons.every(w=>promotionWeapons.includes(w)),'Unknown WEAPON');
assert(ranks.every(r=>Number.isInteger(r)&&r>=3&&r<=7),'Expected RANKS from 3 to 7');
assert(Number.isSafeInteger(count)&&count>0&&Number.isSafeInteger(first)&&Number.isSafeInteger(first+count),'Invalid N or SEED');
const seconds=Number(env.LIMIT||210),dodge=Number(env.DODGE??.70);
assert(Number.isFinite(seconds)&&seconds>0&&dodge>=0&&dodge<=1,'Invalid LIMIT or DODGE');

const rooms=['normal','elite','boss'];
const empty=()=>({normalIn:0,normalWon:0,eliteIn:0,eliteWon:0,bossIn:0,bossWon:0,survived:0,died:0,timeouts:0});
const totals={base:empty(),half:empty(),target:empty()},rows=[];
for(const weapon of weapons)for(const rank of ranks){
  const target=forge[rank];
  for(const [grade,total] of Object.entries({base:0,half:Math.round(target/2),target})){
    const row={weapon,rank,grade,total,...empty()};
    for(let seed=first;seed<first+count;seed++){
      const carry={};
      for(const [i,kind] of rooms.entries()){
        row[kind+'In']++;
        // Keep the loadout seed fixed. Each room has its own repeatable
        // layout and reaction rolls, independent of previous fight duration.
        const roomSeed=(seed+Math.imul(i,0x9e3779b9))>>>0;
        const startHp=carry.hp;
        const result=fight(rank,seed,total,{weapon,kind,id:[5,10,15][i],roomSeed,carry});
        assert.equal(carry.hp,result.hp);
        if(env.DETAIL)console.error({weapon,rank,grade,total,seed,kind,startHp:startHp??result.max,endHp:result.hp,win:result.win,sec:result.time});
        if(!result.win){
          if(result.hp>0)row.timeouts++;
          else row.died++;
          break;
        }
        assert(result.hp>0);
        row[kind+'Won']++;
        if(kind==='boss')row.survived++;
      }
    }
    assert.equal(row.normalWon,row.eliteIn);
    assert.equal(row.eliteWon,row.bossIn);
    assert.equal(row.survived+row.died+row.timeouts,count);
    for(const key of Object.keys(totals[grade]))totals[grade][key]+=row[key];
    rows.push(row);
  }
}
if(env.JSON)console.log(JSON.stringify({rows,totals}));
else{
  console.table(rows);
  console.table(totals);
}
