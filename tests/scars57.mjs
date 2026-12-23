// node tests/scars57.mjs
// The mark a blow leaves: bounded, brief, silent for lingering damage and for reduced motion.
import assert from 'node:assert/strict';
import {clearScars,drawScars,scarCount,scarStrike,strikeHeat,warmStrike} from '../strike-scars.js';
import {drawWrath,stepWrath} from '../wrath-vfx.js';
import {SpriteBatch} from '../sprite-batch.js';
import {wallShapes,wraths,wrathScore} from '../boss-wrath.js';

const blow=o=>({type:'impact',side:'hero',impactStyle:'slash',impactForm:'slash',x:1,z:1,angle:.4,height:1,weight:.5,progress:0,...o});
const sound=sb=>{for(let i=0;i<sb.n*24;i++)if(i%6!==5)assert(Number.isFinite(sb.data[i]))};
clearScars();
for(const bad of [{periodicHit:true},{side:'enemy'},{heroHit:true},{allyHit:true},{tick:true},{impactStyle:''},{type:'slash'}])assert(!scarStrike(blow(bad),1));
assert.equal(scarCount(),0);
for(let i=0;i<200;i++)scarStrike(blow({impactForm:['slash','cleave','pierce','fire','force'][i%5],killed:i%3===0,finisher:i%7===0}),1+i*.02);
assert(scarCount()<=20);
const sb=new SpriteBatch(4000);drawScars(sb,5);assert(sb.n>0&&sb.n<900);sound(sb);
drawScars(sb,60);assert.equal(scarCount(),0,'marks fade');
{let kept=0;for(let i=0;i<30;i++)kept+=scarStrike(blow(),70);assert(kept<=4,'one sweep speaks a few times')}
clearScars();assert.equal(strikeHeat(0),0);warmStrike(2,0);assert.equal(strikeHeat(0),0);warmStrike(8,1);assert(strikeHeat(1)>.4);assert(strikeHeat(1)<=1);assert.equal(strikeHeat(9),0);
{ // Every wrath can be drawn at any moment, within its budget.
  const hero={x:0,z:0},rnd=()=>.37;
  for(const id of Object.keys(wraths))for(const reduced of [false,true])for(const q of [.5,1])for(const p of [0,.05,.5,.97,1.2]){
    const list=wrathScore(id,{count:Math.min(8,wraths[id].count+3),random:rnd}).map(n=>({...n.build({hero,boss:{x:0,z:-3},heading:0,ahead:()=>hero}),id,info:wraths[id],from:0,land:1})).filter(h=>!h.volley);
    for(const h of list)if(h.wall)h.frame=wallShapes(h.wall,h.u=Math.min(1,p/2));
    const b=new SpriteBatch(6000);drawWrath(b,list,p,p,null,reduced,q);stepWrath(list,p,q,reduced);sound(b);assert(b.n<2600,id+' '+b.n);
  }
}
console.log('Strike marks stay bounded and fade; every wrath can be drawn.');
