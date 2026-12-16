// node tests/arrow-impact.mjs
import assert from 'node:assert/strict';
import {createFight} from '../fight.js';
import {createLabMeter} from '../lab-meter.js';
import {drawMonsterImpact} from '../hit-vfx.js';
import {SpriteBatch} from '../sprite-batch.js';

function arena(options={},rate=60){
  const hero={weapon:'bow',x:0,z:0,hp:100,maxHp:100,mana:100,maxMana:100,critChance:0,
    artUnlocks:{first:true,second:true},...options};
  const cues=[],hits=[],seen=new Set(),contacts=[];
  const sim=createFight({hero,kind:'normal',training:true,onCue:c=>cues.push(c),
    onHit:h=>{if(h.who==='enemy')hits.push(h)},
    room:{lab:true,labMeter:createLabMeter(3,'bow'),spawn:{x:0,z:0},canWalk:()=>true}});
  function tick(n=rate){
    for(let i=0;i<n;i++){
      sim.update(1/rate);
      for(const f of sim.fx)if(f.type==='impact'&&f.targetId!=null&&!seen.has(f)){
        seen.add(f);contacts.push(f);
      }
    }
  }
  tick(Math.ceil(rate/30));
  const foes=sim.actors.slice(1);
  foes.forEach((e,i)=>Object.assign(e,{x:0,z:3+i*2.1}));
  function fire(hold=0){
    assert(sim.attackDown());
    for(let n=0;sim.hud().charge<hold&&n<rate*3;n++)tick(1);
    assert(sim.attackUp());
    tick();
  }
  return {foes,sim,hits,contacts,fire,tick,exits:()=>cues.filter(c=>c.kind==='arrowExit')};
}
const sb=new SpriteBatch(42);
function paint(f,progress,detail=true,reduced=false){
  sb.reset();
  drawMonsterImpact(sb,{...f,progress},detail,1,reduced);
  assert(sb.n>0&&sb.n<=32);
  if(!detail||reduced)assert(sb.n<=6);
  const points=[];
  for(let i=0;i<sb.n*24;i+=6)points.push(...sb.data.slice(i,i+3));
  assert(points.every(Number.isFinite));
  return points;
}
for(const hz of [30,60,120]){
  const a=arena({legendPowers:['reed']},hz);
  a.fire();
  assert.deepEqual(a.contacts.map(c=>c.arrowMode),['through','stick']);
  assert.equal(a.hits.length,2);
  assert.deepEqual(a.exits().map(c=>c.attack),['through']);
  assert.equal(a.foes[0].hitThrough,true);
  assert.equal(a.foes[1].hitThrough,false);
  const [entry,end]=a.contacts;
  assert(entry.shotSpeed>0&&Number.isFinite(entry.shotY));
  assert.equal(end.passIndex,1);
  assert(paint(entry,.03).length<paint(entry,.32).length,'exit opens after entry');
  const b=arena({evolved:true},hz);
  Object.assign(b.foes[1],{x:2,z:4});
  b.fire();
  assert.deepEqual(b.contacts.map(c=>c.arrowMode),['bank','stick']);
  assert.deepEqual(b.exits().map(c=>c.attack),['bank']);
  const pivot=b.contacts[0];
  assert(Math.abs(pivot.angle-pivot.exitAngle)>.6);
  for(const c of [pivot,entry,end]){
    paint(c,.21,false);
    assert.deepEqual(paint(c,.1,true,true),paint(c,.5,true,true));
    assert.deepEqual(paint(c,.35),paint(c,.35),'paused impacts must not shimmer');
    assert.notDeepEqual(paint(c,.15),paint(c,.4));
  }
}
{
  const a=arena();
  a.foes[0].ward=true;
  a.fire();
  assert.equal(a.foes[0].ward,false);
  assert.equal(a.contacts.length,0);
  assert.equal(a.exits().length,0);
}
for(const id of ['sky-piercer','arrow-rain']){
  const a=arena({techniques:{first:id,second:'origin'},learnedTechniques:[id]});
  assert(a.sim.useSkill(0));
  a.tick(75);
  if(id==='sky-piercer'){
    assert.deepEqual(a.contacts.map(c=>c.arrowMode),['through','through','through']);
    assert.equal(a.hits.length,3);
    assert(a.contacts.every(f=>f.arrowStyle==='needle'));
  }else{
    assert(a.contacts.some(f=>f.arrowMode==='rain'));
    assert.equal(a.exits().length,0);
  }
}
{
  const a=arena({secret:'bow-polaris'});
  a.fire(1);a.fire();a.fire();
  const stars=a.contacts.filter(f=>f.arrowStyle==='star');
  assert.deepEqual(new Set(stars.map(f=>f.impactElement)),new Set(['frost','shock']));
  assert(stars.every(f=>f.arrowMode==='through'));
}
console.log('Arrow impacts, wards, line shots, ricochet, rain, reduced motion and 30/60/120 Hz passed.');
