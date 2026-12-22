// node tests/climb56.mjs [part parts seeds limit]
// Whole climbs of 야곱의 사다리 by the simple pilot. A measuring tool, not part of npm test.
import {foundationStones,gateSides} from '../foundation.js';
import {beginClimb,burdenOffer,clearRung,graceOffer,takeBurden,takeGrace} from '../ladder.js';
import {maxMana} from '../combat-builds.js';
import {newGame} from '../journey.js';
const {fight,forge}=await import('./combat47.mjs');
const [,,part=0,parts=1,N=1,limit=45]=process.argv;
const k={atk:['attackBonus',20],crit:['critChance',1],critDmg:['critDamage',1],skill:['skillDamage',1],manaCapacity:['manaCapacity',1],cdr:['cooldownReduction',1],finisher:['finisher',1],aspd:['attackSpeed',1],poisePower:['poisePower',1],dr:['defense',1],ls:['lifeSteal',1]};
const city=h=>{h.gates=Object.fromEntries([...gateSides,'city'].map(s=>[s,true]));for(const s of foundationStones)if(k[s.key])h[k[s.key][0]]=(h[k[s.key][0]]||0)+s.values[2]*k[s.key][1]};
const P={start:[1,null],middle:[3,null],late:[6,null],full:[6,city]};
let job=0;
for(let seed=701;seed<701+ +N;seed++)for(const w of ['sword','greatsword','bow','scales','wand'])for(const [name,[rank,adorn]] of Object.entries(P)){
  if(job++%parts!=part)continue;
  const s=newGame('sword');s.run.clearedChurches=['ephesus'];const c=beginClimb(s,{rung:1,seed:seed*977}),carry={};let time=0,last,trail=[];
  while(c.rung<=+limit){
    Object.assign(carry,{share:c.life,manaShare:c.mana});
    const r=last=fight(rank,seed,forge[rank],{weapon:w,roomSeed:seed*100+c.rung,carry,plan:{climb:c,adorn}});
    time+=r.time;trail.push([c.rung,r.time,r.life]);
    if(!r.win)break;
    clearRung(s,w,{life:r.hp/r.max,mana:carry.mana/200,seconds:r.time});
    if(c.stage==='bethel'){const o=burdenOffer(c);takeBurden(c,o.length?o[(seed+c.rung)%o.length].id:undefined)}else{const o=graceOffer(c);takeGrace(c,o.length?o[(seed+c.rung)%o.length].id:undefined)}
  }
  console.log(JSON.stringify({w,name,seed,top:c.rung-1,at:last.hp>0?'time':'fell',time:Math.round(time),trail}));
}
