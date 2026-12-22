// node tests/journey56.mjs [part parts seeds]
// The same fights with and without 생명나무 and 기초석. A measuring tool, not part of npm test.
import {boughs,trunkNodes,treeStats} from '../tree.js';
import {foundationStones,gateSides} from '../foundation.js';
const {fight,forge}=await import('./combat47.mjs');
const [,,part=0,parts=1,N=2]=process.argv;
const ids=a=>Object.fromEntries(a);
const k={atk:['attackBonus',20],crit:['critChance',1],critDmg:['critDamage',1],skill:['skillDamage',1],manaCapacity:['manaCapacity',1],cdr:['cooldownReduction',1],finisher:['finisher',1],aspd:['attackSpeed',1]};
const stones=(sides,t)=>foundationStones.filter(s=>sides.includes(s.side)&&k[s.key]).map(s=>[k[s.key][0],s.values[t]*k[s.key][1]]);
const plan={ // what a pilgrim can plausibly own by then
  2:w=>[ids(trunkNodes.filter(n=>!n.crown).slice(0,5).map(n=>[n.id,1])),[],[]],
  4:w=>[ids(trunkNodes.filter(n=>!n.crown).slice(0,12).map(n=>[n.id,n.max])),['east'],stones(['east'],0)],
  6:w=>[{...ids(trunkNodes.filter(n=>!n.crown||['sling','elijah','faith'].includes(n.id)).map(n=>[n.id,n.max])),...ids(boughs[w].nodes.filter(n=>!n.crown||n.id===w+6).map(n=>[n.id,n.max])),'fruit:iron_rod':1,'fruit:throne':1,'fruit:seal':1},['east','north'],stones(['east','north'],1)]
};
let job=0;
for(let seed=901;seed<901+ +N;seed++)for(const w of ['sword','greatsword','bow','scales','wand'])for(const kind of ['normal','boss'])for(const rank of [2,4,6])for(const on of [0,1]){
  if(job++%parts!=part)continue;
  const [tree,sides,add]=plan[rank](w),st=treeStats(tree);
  const r=fight(rank,seed,forge[rank],{weapon:w,kind,plan:on?{adorn(h){h.tree=tree;for(const x in st)h[x]=(h[x]||0)+st[x];h.gates=ids(sides.map(s=>[s,true]));for(const [x,n] of add)h[x]=(h[x]||0)+n}}:{}});
  console.log(JSON.stringify({w,kind,rank,on,win:r.win,time:r.time,hurt:r.hurt}));
}
