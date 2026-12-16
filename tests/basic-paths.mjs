import assert from 'node:assert/strict';
import {createFight} from '../fight.js';
import {readFeel} from '../battle-feel.js';
import {attackPrompt} from '../rhythm.js';
import {newGame,normalizeState,chooseClass,evolveAtAltar} from '../journey.js';
import {weaponDeck,applyTrainingCard} from '../arts.js';
import {promotionWeapons} from '../campaign.js';
import {createLabMeter} from '../lab-meter.js';

function scene(weapon,attackMode,rank=0,extra={},targets=1){
  const hero={weapon,x:0,z:0,hp:500,maxHp:500,mana:18,maxMana:100,artTraining:{flurry:rank},...extra};
  const hits=[];
  const sim=createFight({hero,training:true,kind:'normal',controls:readFeel(JSON.stringify({attackMode})),
    room:{lab:true,spawn:{x:0,z:0},labMeter:createLabMeter(targets,weapon),canWalk:()=>true},
    onHit:h=>{if(h.who==='enemy')hits.push(h)}});
  const tick=n=>{for(let i=0;i<n;i++)sim.update(1/60)};
  tick(1);
  for(const f of sim.actors.slice(1))f.z=1.65;
  return {sim,hero,tick,hits};
}
for(const w of ['sword','greatsword','scales','bow','wand']){
  const sustained=rank=>{
    const {sim,tick,hits}=scene(w,'rapid',rank);
    assert.match(attackPrompt(sim.hud()),/평타/);
    assert(sim.attackDown());tick(180);
    assert.equal(sim.hud().charge,0);
    assert.equal(sim.hud().tempoStacks,rank?3:0,w);
    assert(sim.attackUp());tick(60);
    assert(hits.filter(h=>h.kind==='weapon').length>=6,w);
    assert(!hits.some(h=>h.charged),w);
    const n=hits.length;tick(90);
    assert.equal(hits.length,n,w);
    assert.equal(sim.hud().tempoStacks,0);
    return hits.reduce((sum,h)=>sum+h.damage,0);
  };
  const ordinary=sustained(0);
  assert(sustained(3)>ordinary*1.22,w);
  const {sim,tick,hits}=scene(w,'draw',3);
  assert(sim.attackDown());tick(86);
  assert.equal(hits.length,0);
  assert.equal(sim.hud().charge,3);
  assert(sim.attackUp());tick(56);
  assert(hits.some(h=>h.chargeLevel===3),w);
  assert.equal(sim.hud().tempoStacks,0);
}
{
  const {sim,tick}=scene('sword','draw',3,{},3);
  assert(sim.attackDown()&&sim.attackUp());tick(26);
  assert.equal(sim.hud().tempoStacks,1,'one sweeping release counts once');
  sim.attackDown();tick(62);sim.attackUp();tick(24);
  assert.equal(sim.hud().tempoStacks,0);
}
{
  const {sim,tick,hits}=scene('sword','rapid',3,{secret:'fourth-bell'});
  sim.attackDown();tick(180);sim.attackUp();
  assert(hits.some(h=>h.chargeLevel===3),'bell still strikes on the fourth beat');
}
{
  const a=scene('wand','rapid',3);
  a.sim.attackDown();a.tick(30);
  const hold=a.sim.takeAttackCharge(),b=scene('wand','rapid',3);
  assert(b.sim.restoreAttackCharge(hold));
  b.tick(60);assert(b.sim.attackUp());
  assert(b.hits.length>1&&!b.hits.some(h=>h.charged));
}
{
  const {sim,tick,hits}=scene('sword','rapid',0,{evolved:true});
  sim.attackDown();tick(49);sim.attackUp();
  const legs=new Set();
  for(let i=0;i<90;i++){tick(1);for(const f of sim.fx)if(f.lifeBlade)legs.add(f.returning)}
  assert.deepEqual(legs,new Set([true,false]));
  assert(hits.length>=5);
}
{
  const state=newGame(),run=state.run;
  run.clearedChurches=['ephesus','smyrna','pergamum'];run.phase='class';
  state.promises=['fruit'];run.celestialSaddle=true;
  const talents=state.talents;
  for(let i=1;i<=3;i++){
    const card=weaponDeck(run).find(c=>c.path==='flurry');
    assert.equal(card.rank,i);
    applyTrainingCard(run,card);
  }
  assert(!weaponDeck(run).some(c=>c.path==='flurry'));
  const before=structuredClone(state);
  for(const invalid of ['sword','unknown','constructor',null]){
    assert(!chooseClass(state,invalid));
    assert.deepEqual(state,before);
  }
  const pending=normalizeState(structuredClone(state));
  assert.equal(pending.run.phase,'class');
  assert.deepEqual(promotionWeapons,['bow','greatsword','scales','wand']);
  for(const weapon of promotionWeapons){
    const copy=structuredClone(pending);
    copy.run.graces=['opening-origin'];
    copy.run.secret='fourth-bell';
    assert(chooseClass(copy,weapon));
    assert.equal(copy.run.phase,'hub');
    assert.equal(copy.run.weapon,weapon);
    assert(!copy.run.secret&&copy.run.awaitingSecret);
    assert.equal(copy.talents,talents+1);
    assert(!chooseClass(copy,weapon));
    assert.equal(copy.talents,talents+1);
  }
  // Simulate a previously confirmed sword path from an older release.
  run.swordPath=true;
  run.phase='hub';
  assert.equal(state.talents,talents);
  assert(evolveAtAltar(state));
  const next=normalizeState(JSON.parse(JSON.stringify(state))).run;
  assert.equal(next.phase,'hub');
  assert(next.swordPath&&next.evolved&&next.celestialSaddle);
  assert.equal(next.artTraining.flurry,3);
  assert(weaponDeck(next).some(c=>c.path==='saddle'));
}
console.log('Basic paths, continuous input, independent draws, four promotions, legacy sword evolution, mastery and save round-trip passed.');
