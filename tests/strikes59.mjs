// node tests/strikes59.mjs
// A blow has one look: it lies on the weapon's own path, it is bright, and it is gone at once.
import assert from 'node:assert/strict';
import {createFight} from '../fight.js';
import {drawHeroImpact,drawImpactLight,drawMonsterImpact,swingFrame} from '../hit-vfx.js';
import {swingRise} from '../fx-shape.js';
import {drawContacts,drawFxSprites,resetFx,stepFx} from '../effects.js';
import {clearParticles,drawParticles,stepParticles} from '../particles.js';
import {clearSparks,sparkStrike,strikeHeat,warmStrike} from '../strike-sparks.js';
import {SpriteBatch} from '../sprite-batch.js';
import {drawWrath,stepWrath} from '../wrath-vfx.js';
import {wallShapes,wraths,wrathScore} from '../boss-wrath.js';

const sb=new SpriteBatch(6000),ribbons=[];
{const draw=sb.ribbon.bind(sb);sb.ribbon=(...a)=>{ribbons.push(a);draw(...a)}}
const base={type:'impact',side:'hero',x:0,z:0,angle:1.2,height:1,weight:.6,impactSeed:.43,duration:.36,targetId:2,progress:.2,impactStyle:'slash'};
function capture(draw){
  sb.reset();ribbons.length=0;draw();
  for(let i=0;i<sb.n*24;i++)if(i%6!==5)assert(Number.isFinite(sb.data[i]));
  return Buffer.from(sb.words.slice(0,sb.n*24).buffer).toString('base64');
}
const mark=(f,detail=true,reduced=false)=>capture(()=>drawMonsterImpact(sb,{...base,...f},detail,1,reduced));

// 1. The cut runs the way the edge travels, whichever way anyone faces.
const along=(path,i)=>path.at(-1)[i]-path[0][i];
for(const weapon of ['sword','greatsword'])for(const combo of [1,2,3])for(let k=0;k<16;k++){
  const edgeAngle=k*Math.PI/8,direction=combo===2?-1:1;
  const f={...base,weapon,combo,finisher:combo===3,direction,edgeAngle,angle:edgeAngle,swing:{radius:3.4}};
  mark(f);
  const path=ribbons[1][0],T=[Math.cos(edgeAngle)*direction,-Math.sin(edgeAngle)*direction];
  const d=along(path,0)*T[0]+along(path,2)*T[1];
  assert(d>.9*Math.hypot(along(path,0),along(path,2)),'cut follows the swing');
  // Falls with a falling blade, rises with a rising one.
  assert(Math.sign(along(path,1))===Math.sign(swingRise(f)[1]));
  const mid=path[path.length>>1],{out}=swingFrame(f);
  assert((mid[0]-path[0][0])*out[0]+(mid[2]-path[0][2])*out[2]>0,'curves around the one who swings');
  // The light under it takes the same line.
  capture(()=>drawImpactLight(sb,f,true));
  const glow=ribbons[0][0];
  assert(Math.abs(along(glow,0)-along(path,0))<1e-6&&Math.abs(along(glow,2)-along(path,2))<1e-6);
}
// The first and third blows fall and the second comes back up in a real fight.
for(const weapon of ['sword','greatsword']){
  const hero={x:0,z:0,hp:200,maxHp:200,mana:200,weapon,angle:0};
  const sim=createFight({hero,kind:'normal',training:true,room:{practiceDrill:true,canWalk:()=>true}}),hits=new Set();
  const step=n=>{for(let i=0;i<n;i++){sim.update(1/60);for(const f of sim.fx)if(f.type==='impact'&&f.side==='hero')hits.add(f)}};
  step(30);Object.assign(sim.actors[1],{x:0,z:1.6,anchor:true,hp:1e5,maxHp:1e5,kitStunUntil:50});
  for(let i=0;i<3;i++){assert(sim.attackDown()&&sim.attackUp());step(34)}
  assert.deepEqual([...hits].map(f=>Math.sign(swingFrame(f).slope)),[-1,1,-1]);
  assert.deepEqual([...hits].map(f=>Math.sign(swingFrame(f).along[0])),[1,-1,1]);
  assert([...hits].every(f=>f.swing.radius>1));
}

// 2. Every form and variant has a silhouette of its own, bounded, still when paused, calm when asked.
const forms=[...['slash','cleave','counter','pierce','familiar','spirit','fire','frost','shock','water','light','force'].map(impactStyle=>({impactStyle})),
  ...['moon','wind','earth','poison','spirit','frog','fly','host'].map(impactVariant=>({impactStyle:'familiar',impactVariant}))];
const seen=new Set(),calm=new Set();
for(const f of forms){
  const name=f.impactVariant||f.impactStyle,a=mark(f),n=sb.n;
  assert(n>=4&&n<=46,name+' '+n);seen.add(a);
  assert.equal(mark(f),a,'paused '+name);
  assert.notEqual(mark({...f,progress:.4}),a,name+' moves');
  const shape=progress=>{mark({...f,progress},true,true);return Array.from(sb.data.slice(0,sb.n*24)).filter((_,i)=>i%6<3).join()};
  assert.equal(shape(.1),shape(.5),'reduced '+name);calm.add(shape(.1));
  for(const strikeTier of [0,1,2,3])for(const progress of [0,.05,.3,.6,.78]){
    mark({...f,strikeTier,progress,critical:true,guarded:true});assert(sb.n<=64,name+' tier '+sb.n);
    mark({...f,strikeTier,progress},false);assert(sb.n>0&&sb.n<=9,name+' far '+sb.n);
  }
  assert.equal((mark({...f,progress:.79}),sb.n),0,'gone in a third of a second');
  capture(()=>drawHeroImpact(sb,{...base,...f,heroHit:true}));assert(sb.n>4&&sb.n<=52);
}
assert.equal(seen.size,forms.length);assert.equal(calm.size,forms.length);

// 3. Nothing dark is painted over a struck foe and nothing at all waits on the floor.
resetFx();clearParticles();clearSparks();
for(const f of forms)for(const progress of [.05,.2,.5]){
  mark({...f,progress});
  for(let i=0;i<sb.n*24;i+=6){
    const c=sb.words[i+5],a=c>>>24,peak=Math.max(c&255,c>>8&255,c>>16&255);
    assert(a<8||peak>a*.3,'dark ink in '+(f.impactVariant||f.impactStyle)+' '+a+' '+peak+' '+progress);
  }
}
const heavy={...base,heavyHit:true,finisher:true,killed:true,targetBoss:true,critical:true,contactAt:1};
stepFx([heavy],1,null,[],1);
let thrown=0;for(let i=0;i<12;i++)thrown+=sparkStrike({...heavy},1+i*.02);
assert(thrown>20);
for(let i=0;i<50;i++)stepParticles(1/60);
capture(()=>drawParticles(sb));assert.equal(sb.n,0,'every spark is gone within .85 s');
capture(()=>drawFxSprites(sb,[],2,null,[]));assert.equal(sb.n,0,'no mark survives the blow');

// 4. One blow speaks once; only fresh, direct hits throw sparks.
clearSparks();
for(const bad of [{periodicHit:true},{side:'enemy'},{heroHit:true},{allyHit:true},{tick:true},{impactStyle:''},{type:'slash'}])
  assert.equal(sparkStrike({...base,...bad},3),0);
assert.equal(sparkStrike(base,3,1,true),0);
{let spoke=0;for(let i=0;i<30;i++)spoke+=sparkStrike(base,70)>0;assert(spoke<=3)}
clearSparks();assert.equal(strikeHeat(0),0);warmStrike(2,0);assert.equal(strikeHeat(0),0);warmStrike(8,1);
assert(strikeHeat(1)>.4&&strikeHeat(1)<=1);assert.equal(strikeHeat(9),0);

// 5. The newest hit on a body is the one drawn, in any order; crowds stay in budget.
resetFx();stepFx([],0,null,[],1);
const contacts=events=>capture(()=>drawContacts(sb,events,null));
const one=contacts([base]);
const burn={...base,periodicHit:true,impactStyle:'fire',progress:0},old={...base,critical:true,charge:3,finisher:true,progress:.62};
assert.equal(contacts([old,base,burn]),one);assert.equal(contacts([burn,base,old]),one);
contacts([burn]);assert.equal(sb.n,1);
contacts(Array.from({length:80},(_,targetId)=>({...base,targetId,strikeTier:3})));assert(sb.n<420,'crowd '+sb.n);
{ // The mark rides the body it struck.
  const owner={x:0,y:0,z:0},f={...base,impactOwner:owner};
  mark(f);const a=ribbons[0][0][0];owner.x=1;owner.z=-.5;mark(f);const b=ribbons[0][0][0];
  assert(Math.abs(b[0]-a[0]-1)<1e-6&&Math.abs(b[2]-a[2]+.5)<1e-6);
}
{ // Every wrath can be drawn at any moment, within its budget.
  const hero={x:0,z:0},rnd=()=>.37;
  for(const id of Object.keys(wraths))for(const reduced of [false,true])for(const q of [.5,1])for(const p of [0,.05,.5,.97,1.2]){
    const list=wrathScore(id,{count:Math.min(8,wraths[id].count+3),random:rnd}).map(n=>({...n.build({hero,boss:{x:0,z:-3},heading:0,ahead:()=>hero}),id,info:wraths[id],from:0,land:1})).filter(h=>!h.volley);
    for(const h of list)if(h.wall)h.frame=wallShapes(h.wall,h.u=Math.min(1,p/2));
    const b=new SpriteBatch(6000);drawWrath(b,list,p,p,null,reduced,q);stepWrath(list,p,q,reduced);assert(b.n<2600,id+' '+b.n);
  }
}
console.log('One bright strike along the true swing: directions, forms, silence on the floor, sparks and budgets passed.');
