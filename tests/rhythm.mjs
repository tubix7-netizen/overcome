import assert from 'node:assert/strict';
import {attackPrompt,createRhythm} from '../rhythm.js';
import {createFight} from '../fight.js';
import {SpriteBatch} from '../sprite-batch.js';
import {drawFxSprites,stepFx,resetFx} from '../effects.js';
const h={who:'enemy',damage:24,kind:'weapon'},chain=createRhythm();
for(const extra of [{who:'hero'},{kind:'trap'},{passive:true},{tick:true},{damage:0}]){
  chain.hit({...h,...extra},0);assert.equal(chain.count(0),0);
}
chain.hit({...h,sweepId:1},.2);chain.hit({...h,sweepId:1},.34);
assert.equal(chain.count(.45),1);
chain.hit({...h,kind:'skill'},.5);chain.hit({...h,kind:'skill'},.51);
assert.equal(chain.count(.55),2);
assert.equal(chain.remaining(.5),1);
assert.equal(chain.count(2.2),0);
chain.hit({...h,kind:'deflect'},2.4);
assert.equal(chain.count(2.4),1);
chain.reset();assert.equal(chain.count(2.4),0);
assert.match(attackPrompt({chargePrimed:true}),/쾌속/);
assert.match(attackPrompt({charge:3,charging:true}),/최대/);
assert.match(attackPrompt({chargeStrike:4,nextStrike:4}),/4타/);

for(const weapon of ['sword','greatsword','bow','scales','wand']){
  const b=new SpriteBatch();
  for(const quality of [.5,1]){
    function render(charge,reducedMotion=false){
      const hero={x:0,z:0,hp:10,weapon,angle:.1,charge,reducedMotion};
      resetFx();b.reset();
      stepFx([],.28,hero,[hero],quality);
      drawFxSprites(b,[],.28,hero,[hero]);
      for(let i=0;i<b.n*24;i++)if(i%6<5)assert(Number.isFinite(b.data[i]));
      return b.n;
    }
    const full=render(1);
    assert(full>render(.4)&&full>render(1,true));
  }
}
// A buffered skill can start as soon as the last live part of a swing
// passes. The basic attack still resolves exactly once.
for(const rate of [30,60,120]){
  const hero={weapon:'sword',hp:500,x:0,z:0,mana:200,maxMana:200},hits=[];
  const sim=createFight({hero,training:true,kind:'normal',room:{canWalk:()=>true,practiceDrill:true},onHit:h=>hits.push(h)});
  const frames=n=>{for(let j=0;j<n;j++)sim.update(1/rate)};
  frames(rate/2);
  Object.assign(sim.actors[1],{anchor:true,x:0,z:1.8,hp:5000,maxHp:5000});
  assert(sim.attackDown());assert(sim.attackUp());assert(sim.useSkill(0));
  frames(Math.floor(rate*.27));
  assert.equal(hero.skillPose,1);
  frames(rate);
  assert.equal(hits.filter(h=>h.kind==='weapon').length,1);
  assert.equal(sim.queuedControls,0);
}
