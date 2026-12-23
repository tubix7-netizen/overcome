// node tests/kept63.mjs part parts seeds
// A pilgrim who rises again with heroic gear walks the early churches. A
// measuring tool, not part of npm test: what does each hand of gear change?
import {fight,forge} from './combat47.mjs';
const [,,part=0,parts=1,N=3]=process.argv;
let answerOf=null;try{({keptAnswer:answerOf}=await import('../church-balance.js'))}catch{}
const slots=['weapon','armor','helm','shield','boots','belt'];
const hands={fresh:null,epic:{grade:'epic',each:1},strong:{grade:'epic',each:3},legend:{grade:'legend',each:5}};
let job=0;
for(let seed=701;seed<701+ +N;seed++)for(const w of ['sword','greatsword','bow','scales','wand'])for(const kind of ['normal','boss'])for(const rank of [0,1,2,4])for(const [name,h] of Object.entries(hands)){
  if(job++%parts!=part)continue;
  process.env.FULL=h?'1':'';if(!h)delete process.env.FULL;
  const total=h?Math.max(6*h.each,name==='epic'?0:forge[rank]):forge[rank];
  const r=fight(rank,seed,total,{weapon:w,kind,plan:{grade:h?.grade,adorn(hero){
    if(h&&answerOf&&!process.env.NOANSWER)hero.keptAnswer=answerOf(slots.map(slot=>({slot,rar:h.grade,level:Math.round(total/6),kept:true})),rank);
    if(kind==='boss'){hero.maxHp*=12;hero.hp=hero.maxHp}}}});
  console.log(JSON.stringify({w,kind,rank,name,seed,win:r.win,time:r.time,hurt:r.hurt,share:r.hurt/(kind==='boss'?r.max/12:r.max)}));
}
