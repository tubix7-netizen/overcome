// node tests/mount-finale.mjs
import assert from 'node:assert/strict';
import {createFight} from '../fight.js';
import {newGame,startChurch,normalizeState} from '../journey.js';
import {createLabMeter} from '../lab-meter.js';
import {horseLoadout} from '../combat-builds.js';
import {SpriteBatch} from '../sprite-batch.js';
import {drawFxSprites,stepFx,resetFx} from '../effects.js';

const weapons=['sword','greatsword','bow','scales','wand'];
function arena(weapon,hz=60){
  const hero={x:0,z:0,weapon,mountUnlocked:true,mountCharge:100,hp:200,maxHp:200,mana:0};
  const room={canWalk:()=>true,spawn:{x:0,z:0},lab:true,labMeter:createLabMeter(3,weapon)};
  const hits=[],shots=new Map(),effects=new Set();
  const sim=createFight({hero,room,training:true,kind:'normal',onHit:h=>hits.push(h)});
  function step(seconds){
    for(let i=0;i<Math.round(seconds*hz);i++){
      sim.update(1/hz);
      for(const f of sim.fx)if(f.shot)shots.set(f.id,f);else effects.add(f);
    }
  }
  step(.1);
  const foes=sim.actors.slice(1);
  for(const [i,e] of foes.entries())Object.assign(e,{x:0,z:23+i,kitStunUntil:100});
  assert(sim.activateMount());
  assert(!sim.activateMount(),'a second pointer during mounting must not spend the ride');
  step(.5);
  effects.clear();
  function finish(){
    hero.mana=0;
    assert(sim.activateMount(),weapon);
    assert(!hero.mounted&&!hero.mountTime&&!hero.mountCharge);
    assert.equal(hero.mana,0);
    assert(hero.aegisUntil>sim.elapsed+.6);
    assert.equal(sim.hud().linkHint,horseLoadout(weapon).finale);
    assert(!sim.activateMount(),'double press must not repeat the strike');
  }
  return {hero,sim,room,foes,finish,step,hits,shots,fx:type=>[...effects].filter(f=>f.type===type)};
}

for(const hz of [30,60,120])for(const weapon of weapons){
  const {hero,sim,foes:[e],finish,step,hits,shots,fx}=arena(weapon,hz);
  e.z=weapon==='greatsword'?2.5:6;
  finish();
  // Walk away from the release point. The follow-ups already belong to it.
  sim.move(1,0);
  step(1.25);
  assert(hits.every(h=>h.kind==='skill'&&h.damage>0));
  const damage=e.maxHp-e.hp;
  assert(damage>=165&&damage<=235,weapon+' '+damage);
  if(weapon==='sword'){
    assert(hero.z>e.z);
    assert.equal(fx('blinkCut').length,1);
    assert.equal(fx('kit').filter(f=>f.kit==='mirror').length,2);
    assert.equal(hits.length,3);
  }else if(weapon==='greatsword'){
    assert.equal(fx('eruption').filter(f=>f.fissure).length,6);
    assert.equal(hits.length,2,'overlapping vents must share one impact');
  }else if(weapon==='bow'){
    assert.equal(shots.size,15);
    assert([...shots.values()].every(p=>p.type==='arrow'&&p.bowFlight==='homing'&&p.riding));
    assert.equal(hits.length,15);
  }else if(weapon==='scales'){
    assert.equal(fx('starfall').length,2);
    assert.equal(hits.length,2);
  }else{
    assert.equal(fx('summonSeal').length,2);
    assert.equal(hits.length,2,'even a summoner with no creatures has a finisher');
  }
}

for(const weapon of weapons)for(const committed of [false,true]){
  const {hero,sim,step,foes:[e]}=arena(weapon);
  e.z=4;
  hero.mana=hero.maxMana=100;
  assert(sim.useSkill(0),weapon);
  step(committed?.15:1/60);
  const mana=hero.mana,cd=sim.hud().skillCooldowns[0];
  assert(sim.activateMount());
  assert.equal(hero.mana,mana);
  // An interrupted windup spends nothing. An already landed skill keeps
  // its cooldown even when the player dismounts during recovery.
  assert.equal(sim.hud().skillCooldowns[0],committed?cd:0);
  step(.4);
  assert(hero.mana>=mana);
  assert.equal(sim.hud().skillCooldowns[0]>0,committed);
}

for(const weapon of weapons){
  const {hero,room,foes:[e],finish,step,hits,shots}=arena(weapon);
  room.canWalk=(x,z)=>z<1.6||z>2.4;
  e.z=3.2;
  finish();step(1);
  assert.equal(hits.length,0,weapon+' through a wall');
  assert.equal(shots.size,0);
  assert(hero.z<1.6);
}

{
  const {foes:[a,b],finish,step}=arena('scales');
  a.z=6;Object.assign(b,{x:4,z:6,anchor:false});
  finish();step(.18);
  assert(b.x<4,'the first star draws mobile foes before impact');
}
{
  const {sim,hero,step,hits}=arena('sword');
  hero.mountTime=.01;step(.1);
  assert(!hero.mounted&&!sim.activateMount());
  assert(!sim.fx.some(f=>f.type==='radiance'));
  assert.equal(hits.length,0);
}
{
  // Draw the real event stream after dismount, including the delayed
  // mirror images, the two star contacts and each wave of homing arrows.
  const batch=new SpriteBatch();
  batch.setCamera([.865,0,-.502],[-.34,.737,-.585],[.37,.676,.638]);
  for(const weapon of weapons){
    const {sim,hero,foes,finish,step}=arena(weapon);
    for(const [i,e] of foes.entries())Object.assign(e,{x:i-1,z:3});
    finish();
    resetFx();
    for(let i=0;i<20;i++){
      step(.05);
      const events=sim.fx;
      stepFx(events,sim.elapsed,hero,sim.actors,1);
      batch.reset();
      drawFxSprites(batch,events,sim.elapsed,hero,sim.actors);
      assert(batch.n<batch.limit);
      for(let j=0;j<batch.n*24;j+=6)
        for(let k=0;k<5;k++)assert(Number.isFinite(batch.data[j+k]),weapon);
    }
  }
}
{
  const hero={weapon:'wand',x:0,z:0,hp:100,maxHp:100,mountCharge:100,mountUnlocked:true,
    summonHost:[{id:'origin',hp:1},{id:'flock-sheep',hp:68}]};
  const sim=createFight({hero,kind:'normal',room:{id:1,layoutSeed:1,canWalk:()=>true}});
  assert(sim.activateMount());
  for(let i=0;i<30;i++)sim.update(1/60);
  const pets=sim.actors.filter(e=>e.summonId);
  assert.equal(pets.length,2);
  const expected=pets.map(a=>Math.min(a.maxHp,a.hp+Math.ceil(a.maxHp*.5)));
  assert(sim.activateMount());
  assert.deepEqual(pets.map(a=>a.hp),expected);
  assert(pets.every(a=>a.hostStage===0));
}
// The clock starts on dismount. Changing rooms never grants a fresh ride.
for(const rank of [0,1,2,3]){
  const actor={weapon:'sword',x:0,z:0,hp:100,maxHp:100,mountUnlocked:true,artTraining:{saddle:rank}};
  const build=extra=>{
    const hero={...actor,...extra};
    const sim=createFight({hero,kind:'normal',training:true,
      room:{spawn:{x:0,z:0},canWalk:()=>true,lab:true,labMeter:createLabMeter(1,'sword')}});
    const advance=frames=>{for(let i=0;i<frames;i++)sim.update(1/60)};
    return {hero,sim,advance};
  };
  const a=build({mountCharge:100});
  const duration=30+2*rank,cooldown=200-6*rank;
  assert(a.sim.activateMount());
  assert.equal(a.sim.hud().mountDuration,duration);
  assert.equal(a.sim.hud().mountCooldown,cooldown);
  a.advance(20);
  assert(!a.sim.hud().canFinishRide);
  a.advance(1);
  assert(a.sim.hud().canFinishRide);
  a.advance(99);
  const b=build({mountTime:a.hero.mountTime,mountCharge:a.hero.mountCharge});
  assert(b.hero.mounted);
  b.advance((duration-2)*60-1);
  assert(b.hero.mounted&&!b.hero.mountCharge);
  b.advance(1);
  assert(!b.hero.mounted&&!b.hero.mountCharge);
  b.advance(cooldown*60-1);
  assert(!b.sim.activateMount());
  b.advance(1);
  assert.equal(b.hero.mountCharge,100);
  assert(b.sim.activateMount());
}
{
  const s=newGame();
  s.run.celestialSaddle=true;
  assert(startChurch(s,'ephesus',()=>.23));
  s.run.mountTime=12.25;
  const reload=()=>normalizeState(structuredClone(s)).run;
  assert.equal(reload().mountTime,12.25);
  s.run.mountTime=500;
  assert.equal(reload().mountTime,30);
  s.run.phase='combat';
  assert.equal(reload().mountTime,undefined);
  assert.equal(reload().mountCharge,0);
}
console.log('Five mounted finishers, independent echoes, walls, empty targets, expiry and creature healing passed.');
