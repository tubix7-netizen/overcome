// node tests/temper62.mjs root on|off part parts seeds
// The same fights with and without 단련. A measuring tool, not part of npm test.
// Bosses are fought with twelve lives of health, to compare whole fights.
import {pathToFileURL} from 'node:url';
const [,,root='.',mode='on',part=0,parts=1,N=2]=process.argv;
const base=pathToFileURL(root+'/').href;
const {fight,forge}=await import(new URL('tests/combat47.mjs',base));
const M=mode==='off'?null:await import(new URL('mastery.js',base));
const picks={sharp:{2:{strike:7,charge:4},4:{strike:10,charge:10,art:3},6:{strike:13,charge:12,art:7,dash:3}},
  // Both sides of three forks, as a lucky hand of cards can bring.
  cards:{2:{strike:6,charge:3,dash:3},4:{strike:12,charge:9,art:4,dash:4},6:{strike:15,charge:14,art:9,step:4,dash:8}},
  arts:{2:{art:7,step:4},4:{art:10,step:7,strike:5},6:{art:13,step:8,strike:8,dash:5}}};
const perks=[['wave','fell'],['rift','storm'],['ember','third'],['guard','burst'],['wake','land']],other=[['rush','gleam'],['breath','answer'],['well','seek'],['haste','hone'],['light','slip']];
let job=0;
for(let seed=901;seed<901+ +N;seed++)for(const w of ['sword','greatsword','bow','scales','wand'])for(const kind of ['normal','boss'])for(const rank of [2,4,6])for(const [name,set] of Object.entries(mode==='off'?{none:null}:picks)){
  if(job++%parts!=part)continue;
  let mastery=null;
  if(set){
    const ranks=set[rank],chosen={};let n=0;
    M.masterySkills.forEach((s,i)=>M.forks.forEach((at,t)=>{if((ranks[s.id]||0)>=at){chosen[(seed%2?perks:other)[i][t]]=true;n++}}));
    if(name==='cards')for(const p of rank===2?['rush']:rank===4?['rush','breath','light']:['rush','breath','light','gleam','well','slip'])if(!chosen[p]){chosen[p]=true;n++}
    mastery={ranks,perks:chosen,answer:M.masteryAnswer(Object.values(ranks).reduce((a,b)=>a+b),n)};
  }
  const r=fight(rank,seed,forge[rank],{weapon:w,kind,plan:{adorn(h){h.mastery=mastery;if(kind==='boss'){h.maxHp*=12;h.hp=h.maxHp}}}});
  console.log(JSON.stringify({w,kind,rank,name,seed,win:r.win,time:r.time,hurt:r.hurt}));
}
