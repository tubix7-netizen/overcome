// node tests/cut-detail.mjs
import assert from 'node:assert/strict';
import {drawMonsterImpact,drawHeroImpact} from '../hit-vfx.js';
import {createFight} from '../fight.js';
import {SpriteBatch} from '../sprite-batch.js';

const batch=new SpriteBatch(40);
function paint(hit,reduced=false,detail=true){
  batch.reset();
  if(hit.heroHit)drawHeroImpact(batch,hit,reduced,detail);
  else drawMonsterImpact(batch,hit,detail,1,reduced);
  const points=[];
  for(let k=0;k<batch.n*24;k+=6){
    const p=Array.from(batch.data.slice(k,k+3));
    assert(p.every(Number.isFinite));
    points.push(p);
  }
  return {count:batch.n,points};
}
// The ends of the first three-segment ribbon give the direction of travel
// along the groove, independent of edge thickness and detached fragments.
function heading(f){
  const {points:p}=paint(f);
  const travel=k=>p[9][k]+p[10][k]-p[0][k]-p[3][k];
  return Math.atan2(travel(1),travel(0));
}
for(const weapon of ['sword','greatsword']){
  const hero={x:0,z:0,hp:200,maxHp:200,mana:200,weapon,angle:0};
  const sim=createFight({hero,kind:'normal',training:true,room:{practiceDrill:true,canWalk:()=>true}});
  const hits=new Set();
  function advance(n){
    for(let i=0;i<n;i++){
      sim.update(1/60);
      for(const f of sim.fx)if(f.type==='impact'&&f.side==='hero')hits.add(f);
    }
  }
  advance(30);
  Object.assign(sim.actors[1],{x:0,z:1.6,anchor:true,hp:1e5,maxHp:1e5,kitStunUntil:50});
  for(let i=0;i<3;i++){
    assert(sim.attackDown()&&sim.attackUp());
    advance(34);
  }
  assert.equal(hits.size,3);
  const [first,second,third]=[...hits].map(f=>({...f,angle:Math.PI/2,progress:.22}));
  for(const contact of [first,second,third]){
    assert(Number.isFinite(contact.edgeX)&&Number.isFinite(contact.edgeZ));
    assert(Math.hypot(contact.edgeX-contact.x,contact.edgeZ-contact.z)<.7);
  }
  assert(!first.heavyHit&&third.heavyHit);
  const length=f=>{
    const {points:q}=paint(f);
    return Math.hypot(...q[9].map((v,k)=>v-q[0][k]));
  };
  assert(length({...first,progress:0})<length(first)*.2,'touch before the cut opens');
  assert(heading(first)<-.5);
  assert(heading(second)>.30);
  assert(heading(third)<-1.24);
  assert(heading({...first,angle:-Math.PI/2})< -Math.PI/2);
  assert.notDeepEqual(paint({...first,impactSeed:.13}),paint({...first,impactSeed:.91}));
  assert.deepEqual(paint(first),paint(first));
  for(const form of [first,second,third,{...third,charge:3},{...first,impactForm:'counter'}]){
    const f={...form,guarded:true,critical:true};
    assert(paint(f).count<=28);
    assert(paint(f,false,false).count<=5);
    assert.deepEqual(paint(f,true),paint({...f,progress:.54},true));
    const incoming={...f,heroHit:true};
    assert(paint(incoming).count<=17);
    assert(paint(incoming,true).count<paint(incoming).count);
  }
  const counter={...first,impactForm:'counter'};
  assert(paint(counter).count>paint({...counter,progress:0}).count);
  assert(paint(third).count>paint({...third,progress:0}).count);
}
console.log('Blade timing, mirrored strikes, delayed fractures, counter and reduced-motion budgets passed.');
