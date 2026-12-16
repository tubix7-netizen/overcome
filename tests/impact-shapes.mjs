// node tests/impact-shapes.mjs
import assert from 'node:assert/strict';
import {SpriteBatch} from '../sprite-batch.js';
import {drawMonsterImpact,drawHeroImpact} from '../hit-vfx.js';
import {drawContacts,drawFxSprites,resetFx} from '../effects.js';

const sb=new SpriteBatch();
const base={type:'impact',x:0,z:0,angle:Math.PI/2,progress:.18,weight:.5,height:1.3,
  targetId:1,impactStyle:'slash',impactBaseY:.3};
function capture(draw){
  sb.reset();draw();
  const points=[];
  for(let i=0;i<sb.n*24;i+=6){
    const p=Array.from(sb.data.slice(i,i+3));
    assert(p.every(Number.isFinite));
    points.push(p);
  }
  return {points,words:sb.words.slice(0,sb.n*24),n:sb.n};
}
const mark=(impactForm,props={},reduced=false)=>
  capture(()=>drawMonsterImpact(sb,{...base,impactForm,...props},true,1,reduced));
const extent=(points,axis)=>{
  const values=points.map(p=>p[axis]);
  return Math.max(...values)-Math.min(...values);
};
function size(form,progress){
  const {points}=mark(form,{progress});
  return Math.hypot(extent(points,0),extent(points,1));
}

// Changing the palette alone is insufficient. Even without colour or UVs
// the twelve silhouettes and their reduced-motion forms must read differently.
const forms=['slash','cleave','counter','pierce','familiar','spirit','fire','frost','shock','water','light','force'];
const full=new Set(),quiet=new Set();
for(const form of forms){
  const a=mark(form),b=mark(form,{},true);
  full.add(JSON.stringify(a.points));quiet.add(JSON.stringify(b.points));
  assert(a.n>b.n&&b.n>=3&&a.n<=28,form);
  assert(a.words[5]>>>24>0,'must have coverage over bright terrain');
  assert.deepEqual(mark(form).words,a.words,'paused frame');
  assert.notDeepEqual(mark(form,{progress:.34}).points,a.points,form);
  assert.deepEqual(mark(form,{progress:.34},true).points,b.points,form);
  assert.equal(mark(form,{progress:.79}).n,0);
}
assert.equal(full.size,forms.length);assert.equal(quiet.size,forms.length);
assert(size('pierce',.18)<size('slash',.18)*.65);
assert(size('slash',.18)<size('cleave',.18));
assert(size('fire',.18)>1.55*size('fire',0));
assert((mark('fire',{progress:.65}).words[5]>>>24)<(mark('fire').words[5]>>>24)*.4);
assert.notDeepEqual(mark('slash',{direction:1}).points,mark('slash',{direction:-1}).points);

// Embedded marks translate with the body on all three axes. Detached debris
// stays on its own trajectory even during a shove or a jump.
for(const form of ['slash','cleave','pierce']){
  const impactOwner={x:0,y:.3,z:0};
  const a=mark(form,{impactOwner});
  const delta=[1,.4,-.1];
  Object.assign(impactOwner,{x:1,y:.7,z:-.1});
  const b=mark(form,{impactOwner});
  let moved=0,fixed=0;
  for(const [i,p] of a.points.entries()){
    const shift=b.points[i].map((n,j)=>n-p[j]);
    if(shift.every((n,j)=>Math.abs(n-delta[j])<1e-5))moved++;
    else if(shift.every(n=>Math.abs(n)<1e-5))fixed++;
    else assert.fail('deformed '+form);
  }
  assert(moved>=20&&fixed>=12,form);
}
for(const sign of [-1,1]){
  const f={...base,heroHit:true,angle:sign*Math.PI/2,impactForm:'pierce'};
  const hurt=capture(()=>drawHeroImpact(sb,f));
  assert(hurt.points.slice(0,12).every(([x])=>x*sign<0),'notch on incoming side');
  assert.equal(capture(()=>drawHeroImpact(sb,{...f,progress:.94})).n,0);
}

resetFx();
const contacts=(events,inView)=>capture(()=>drawContacts(sb,events,null,inView));
const one=contacts([base]);
assert(one.n>0);
assert.deepEqual(capture(()=>drawFxSprites(sb,[base],0,null,[])),one);
assert.equal(capture(()=>drawFxSprites(sb,[base],0,null,[],undefined,true)).n,0);
const displaced={...base,impactOwner:{x:10,z:2}};
assert.equal(contacts([displaced],x=>x===0).n,0);
assert.equal(contacts([displaced],x=>x===10).n,one.n);
const burn={...base,periodicHit:true,impactForm:'fire',progress:0};
const old={...base,critical:true,charge:3,finisher:true,progress:.62};
assert.deepEqual(contacts([old,base,burn]),one);
assert.equal(contacts([burn]).n,1);
assert.equal(mark('shock',{tick:true,periodicHit:true},true).n,0);
for(const form of ['cleave','slash','pierce','shock']){
  const repeat={...base,impactForm:form,tick:true};
  const a=contacts([burn,repeat]);
  assert(a.n>=4&&a.n<=6,form);
  assert.deepEqual(contacts([repeat,burn]),a);
  assert.deepEqual(contacts([base,repeat]),one);
  assert(mark(form,{tick:true},true).n>=4);
}

// A fresh hit must get the same full detail independent of insertion order,
// even if fading marks have already filled the ordinary contact budget.
{
  const crowd=Array.from({length:22},(_,i)=>({...base,targetId:i+2,x:i+3,progress:.41+.014*i}));
  const frame=contacts([...crowd,base]);
  assert.deepEqual(contacts([base,...crowd.reverse()]),frame);
  assert.deepEqual(frame.points.slice(-one.points.length),one.points);
}

console.log('Impact geometry, recoil, particle separation, hit direction, repeated strikes and deferred rendering passed.');
