// node tests/temper62.mjs root on|off part parts seeds
// The same fights with and without skill cards. A measuring tool, not part of npm test.
// Bosses are fought with twelve lives of health, to compare whole fights.
import {pathToFileURL} from 'node:url';
const [,,root='.',mode='on',part=0,parts=1,N=2]=process.argv;
const base=pathToFileURL(root+'/').href;
const {fight,forge}=await import(new URL('tests/combat47.mjs',base));
const M=mode==='off'?null:await import(new URL('mastery.js',base));
// A whole hand is drawn by lot, card by card, as a journey would. `any` takes a
// card without looking, `build` reaches for its own pairs and best tools, and
// `rich` buys every sealed card on the way as well.
const hands={any:{2:6,4:17,6:28},build:{2:6,4:17,6:28},rich:{2:8,4:22,6:37}},worn={2:['strike',1],4:['strike',2,'charge',1],6:['strike',3,'charge',2,'art',2]};
function hand(name,rank,seed,weapon){
  const run={graceSeed:'temper'+seed+weapon};M.normalizeMastery(run);let at=seed;
  for(let i=0;i<hands[name][rank];i++){
    if(i%3===2)run.mastery.golden=1;
    M.dealLot(run);const cards=M.lotOptions(run);if(!cards.length)break;
    const worth=c=>c.bond?9:c.perk?5+c.grade+(M.twinsOf(c.perk).some(t=>M.perkLevel(run,t))?2:0):c.gives.reduce((n,[id,k])=>n+k*(1+.12*M.cardRank(run,id)),0);
    M.chooseLot(run,(name==='any'?cards[at++%cards.length]:cards.reduce((a,b)=>worth(b)>worth(a)?b:a)).id);
  }
  const m=M.masteryBuild(run),w=worn[rank];
  for(let i=0;i<w.length;i+=2)m.ranks[w[i]]=Math.min(M.gearCap,(m.ranks[w[i]]||0)+w[i+1]);
  let powers=0;for(const id in m.perks)powers+=1+.4*(m.perks[id]-1);for(const id in m.bonds)powers+=1.2;
  m.answer=M.masteryAnswer(Object.values(m.ranks).reduce((a,b)=>a+b,0),powers);
  return m;
}
let job=0;
for(let seed=901;seed<901+ +N;seed++)for(const w of ['sword','greatsword','bow','scales','wand'])for(const kind of ['normal','boss'])for(const rank of [2,4,6])for(const [name,set] of Object.entries(mode==='off'?{none:null}:hands)){
  if(job++%parts!=part)continue;
  const mastery=set&&hand(name,rank,seed,w);
  const r=fight(rank,seed,forge[rank],{weapon:w,kind,plan:{adorn(h){h.mastery=mastery;if(kind==='boss'){h.maxHp*=12;h.hp=h.maxHp}}}});
  console.log(JSON.stringify({w,kind,rank,name,seed,win:r.win,time:r.time,hurt:r.hurt}));
}
