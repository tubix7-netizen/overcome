import assert from 'node:assert/strict';
import {bladeFront} from '../arts.js';
import {createFight} from '../fight.js';

const room={canWalk:()=>true};
const dt=1/60;
function practice(weapon,attackSpeed=0){
  const hero={x:0,z:0,weapon,attackSpeed};
  const beats=[];
  const fight=createFight({hero,room,onCue(cue){
    if(cue.self&&['swing','slash','skill'].includes(cue.kind))
      beats.push({kind:cue.kind,time:fight.elapsed,combo:hero.combo,charge:hero.strikeCharge,dash:hero.strikeDash,
        finisher:cue.attack==='finisher',skill:hero.skillPose});
  }});
  const tick=(frames=1)=>{for(let i=0;i<frames;i++)fight.update(dt)};
  const tap=()=>fight.attackDown()&&fight.attackUp();
  function waitUntil(condition,input){
    for(let i=0;i<240;i++){
      if(condition())return;
      input?.();tick();
    }
    assert.fail('Attack sequence timed out');
  }
  return {hero,beats,fight,tick,tap,waitUntil};
}

for(const [weapon,combo] of [['sword',[1,2,3]],['greatsword',[1,2,3]],['wand',[1,2,1]],['bow',[1,1,1]],['scales',[1,2,3]]]){
  const {tap,tick,beats,waitUntil}=practice(weapon);
  assert(tap());tick(5);
  assert(tap());tick(5);
  assert(tap());
  assert.equal(tap(),false,'an extra tap cannot silently displace an accepted input');
  waitUntil(()=>beats.length===3);tick(80);
  assert.deepEqual(beats.map(beat=>beat.combo),combo,weapon+' preserves all three quick taps');
  assert(beats.every(beat=>beat.charge===0));
}

{
  const {tap,tick,beats,fight,waitUntil}=practice('sword');
  assert(tap());tick(6);
  assert(fight.useSkill(0));
  assert.equal(fight.useSkill(0),false,'a repeated press cannot queue another copy of the same art');
  tick(3);assert(fight.useSkill(1));
  waitUntil(()=>beats.length===3);tick(55);
  assert.deepEqual(beats.map(beat=>beat.skill),[0,1,2],'both accepted arts play in order after recovery');
}

{
  const {tap,tick,beats,fight}=practice('sword');
  assert(tap());tick(7);
  assert(tap());assert(fight.useSkill(0));
  fight.cancelInput();tick(75);
  assert.deepEqual(beats.map(beat=>beat.kind),['swing'],'input reset removes both pending actions');
}

{
  const {tap,tick,beats,fight}=practice('sword');
  assert(tap());tick(7);
  assert(tap());assert(fight.useSkill(0));
  assert.equal(fight.mobilityDown(),true);
  fight.mobilityUp();
  assert.equal(fight.mobilityDown(),'hold','an empty dash press can still start a sprint hold');
  fight.mobilityUp();tick(75);
  assert.deepEqual(beats.map(beat=>beat.kind),['swing'],'dash discards actions queued before it');
}

{
  const {tap,tick,beats,fight,waitUntil}=practice('wand');
  assert(tap());tick(5);assert(tap());
  assert(fight.attackDown());assert(!fight.hud().charging);
  waitUntil(()=>fight.hud().charging);
  assert.deepEqual(beats.map(beat=>[beat.combo,beat.charge]),[[1,0],[2,0],[1,0]]);
  tick(72);assert(fight.attackUp());waitUntil(()=>beats.length===4);
  assert.deepEqual(beats.map(beat=>[beat.combo,beat.charge]),[[1,0],[2,0],[1,0],[2,3]]);
}

for(const [weapon,recovery,firstBeat,secondBeat] of [['sword',.40,.24,.30],['greatsword',.45,.33,.38]]){
  for(const attackSpeed of [0,.60]){
    const {beats,tap,waitUntil}=practice(weapon,attackSpeed);
    waitUntil(()=>beats.length===5,tap);
    assert.deepEqual(beats.map(beat=>beat.combo),[1,2,3,1,2]);
    assert.deepEqual(beats.map(beat=>beat.finisher),[false,false,true,false,false]);
    if(!attackSpeed){
      assert(beats[1].time-beats[0].time>=firstBeat);
      assert(beats[2].time-beats[1].time>=secondBeat);
    }
    assert(beats[3].time-beats[2].time>=recovery,weapon+' full third-swing recovery');
  }
}

for(const [weapon,wind,bladeDuration] of [['sword',.208,.215],['greatsword',.238,.272]]){
  for(const [attackSpeed,haste] of [[0,1],[.60,1.42]]){
    const {hero,beats,fight,tap,waitUntil}=practice(weapon,attackSpeed);
    waitUntil(()=>hero.attackFinisher&&hero.attackStage==='gather',tap);
    const gatheredAt=fight.elapsed;
    assert.equal(beats.length,2,'the third swing gathers before the release cue');
    waitUntil(()=>beats.length===3);
    const releasedAt=beats[2].time;
    assert(Math.abs(releasedAt-gatheredAt-wind/haste)<=dt+1e-8);
    assert.equal(hero.attackStage,'strike');
    assert.equal(hero.attackPhase,0);
    assert.equal(hero.bladeProgress,bladeFront(0));
    waitUntil(()=>hero.attackStage==='recover');
    const contactTime=bladeDuration*(1-bladeFront(0))/2.52;
    const actualTime=fight.elapsed-releasedAt;
    assert(actualTime>=contactTime&&actualTime<=contactTime+dt+1e-8);
    assert.equal(hero.bladeProgress,1,'recovery begins when the third blade has crossed its full arc');
    assert.equal(hero.attackPhase,0);
    waitUntil(()=>!hero.attackStage);
    assert.equal(hero.attackFinisher,false);
  }
}

for(const weapon of ['sword','greatsword']){
  for(const attackSpeed of [0,.60]){
    for(const action of ['tap','dash','charge']){
      const {hero,fight,tick,waitUntil}=practice(weapon,attackSpeed);
      if(action==='dash'){
        fight.mobilityDown();fight.mobilityUp();tick(13);
      }
      if(action==='charge')assert(fight.restoreAttackCharge({weapon,strike:3,progress:1}));
      else assert(fight.attackDown());
      fight.attackUp();
      waitUntil(()=>fight.fx.some(fx=>fx.blade));
      const blade=fight.fx.find(fx=>fx.blade);
      assert.equal(blade.dash,action==='dash');
      assert.equal(blade.charge,action==='charge'?3:0);
      fight.move(1,0);
      const start=bladeFront(0);
      let turnedBeforeContactEnded=false;
      while(hero.bladeProgress<1){
        assert.equal(hero.attackStage,'strike',weapon+' '+action+' stays in contact through the hit arc');
        const progress=bladeFront((fight.elapsed-blade.contactStart)/blade.duration);
        assert(Math.abs(hero.attackPhase-(progress-start)/(1-start))<1e-8);
        if(hero.angle!==blade.angle)turnedBeforeContactEnded=true;
        tick();
      }
      assert.equal(hero.attackStage,'recover');
      assert.equal(hero.attackPhase,0);
      assert(turnedBeforeContactEnded,weapon+' '+action+' preserves early movement steering');
    }
  }
}

{
  const {hero,beats,tap,waitUntil}=practice('sword');
  waitUntil(()=>hero.combo===3&&hero.attackStage==='gather',tap);
  tap();
  waitUntil(()=>beats.length===4);
  assert.equal(beats[3].combo,1,'one early tap stays buffered until the next combo');
}

{
  const {hero,beats,fight,tap,tick,waitUntil}=practice('sword');
  waitUntil(()=>beats.length===3,tap);
  fight.move(1,0);fight.mobilityDown();fight.mobilityUp();tap();
  tick(20);
  assert(hero.x>1,'movement and dash remain available in the pause');
  assert.equal(beats.length,3,'dash does not cancel the pause');
  waitUntil(()=>beats.length===4);
  assert(beats[3].dash,'buffered dash attack still releases');
}

{
  const {hero,beats,fight,tap,tick,waitUntil}=practice('greatsword');
  waitUntil(()=>hero.attackFinisher&&hero.attackStage==='gather',tap);
  fight.move(1,0);tick(4);
  assert(hero.x>.15&&hero.attackStage==='gather','the player can still move during the third windup');
  fight.mobilityDown();fight.mobilityUp();tap();
  waitUntil(()=>beats.length===3);
  assert(beats[2].dash&&!beats[2].finisher,'dash can replace a third swing before the blade commits');
}

for(const action of ['skill','charge']){
  const {beats,fight,tap,tick,waitUntil}=practice('greatsword');
  for(let i=1;i<=3;i++){
    assert(tap());waitUntil(()=>beats.length===i);
  }
  if(action==='skill')assert(fight.useSkill(0));
  else{fight.attackDown();tick(22);fight.attackUp()}
  assert.equal(beats.length,3);
  waitUntil(()=>beats.length===4);
  assert(beats[3].time-beats[2].time>=.45);
  if(action==='skill')assert.equal(beats[3].kind,'skill');
  else assert.equal(beats[3].charge,0,'a hold after the third swing becomes the next normal attack');
}

{
  const {hero,beats,fight,tap,tick,waitUntil}=practice('greatsword');
  assert(tap());waitUntil(()=>beats.length===1);
  assert(tap());waitUntil(()=>hero.combo===2&&hero.attackStage==='gather');
  assert(fight.attackDown());tick(22);fight.attackUp();
  assert.equal(beats.length,2);
  waitUntil(()=>beats.length===3);
  assert.equal(beats[2].combo,3);
  assert.equal(beats[2].charge,1,'a legal charged third buffers during the second swing');
  assert.equal(beats[2].finisher,false);
}

for(const [weapon,combo] of [['bow',[1,1,1,1,1]],['wand',[1,2,1,2,1]],['scales',[1,2,3,4,1]]]){
  const {beats,tap,waitUntil}=practice(weapon);
  waitUntil(()=>beats.length===5,tap);
  assert.deepEqual(beats.map(beat=>beat.combo),combo);
  assert(beats.slice(1).every((beat,i)=>{
    const gap=beat.time-beats[i].time;
    return weapon==='bow'?gap>=.24&&gap<=.27:gap>=.29&&gap<=.36;
  }),weapon+' measured ranged cadence while buffering continuous taps');
}

const radians=degrees=>degrees*Math.PI/180;
const near=(actual,expected)=>assert(Math.abs(actual-expected)<1e-8,`${actual} differs from ${expected}`);
function contactPractice(weapon,points,stats={}){
  const hero={x:0,z:0,weapon,critChance:0,...stats},hits=[],impactCues=[];
  const fight=createFight({hero,room,kind:'normal',onHit(hit){hits.push({...hit,time:fight.elapsed})},
    onCue(cue){if(cue.kind==='impact')impactCues.push({...cue,time:fight.elapsed})}});
  const tick=(count=1)=>{for(let i=0;i<count;i++)fight.update(dt)};
  tick(24);
  const enemies=fight.actors.slice(1);
  assert(enemies.length>=points.length);
  enemies.forEach((enemy,i)=>{
    const [degrees,distance,hurtRadius=.04]=points[i]??[0,20+i];
    Object.assign(enemy,{x:Math.sin(radians(degrees))*distance,z:Math.cos(radians(degrees))*distance,hurtRadius,
      hp:1000,maxHp:1000,anchor:true,ward:false,recover:60,windLeft:0,vx:0,vz:0});
  });
  function slash(level=0){
    const last=fight.fx.findLast(fx=>fx.blade)?.sweepId??0;
    if(level)assert(fight.restoreAttackCharge({weapon,strike:3,progress:0}));
    else assert(fight.attackDown());
    tick([0,21,45,68][level]);fight.attackUp();
    for(let i=0;i<35;i++){
      tick();
      const blade=fight.fx.find(fx=>fx.blade&&fx.sweepId>last);
      if(blade)return blade;
    }
    assert.fail('The melee contact event was not emitted');
  }
  const hitOf=(i,blade)=>hits.filter(hit=>hit.sweepId===blade.sweepId&&hit.x===enemies[i].x&&hit.z===enemies[i].z);
  return {hero,fight,tick,slash,hitOf,impactCues};
}

{
  const points=[[0,1.4],[-87,2.2],[87,2.2],[-96,2.15],[96,2.15],[12,2.49],[12,2.55],[-22,2.52]];
  const {hero,fight,tick,slash,hitOf}=contactPractice('sword',points);
  const blade=slash();
  assert.equal(blade.sweep,Math.PI);
  assert.equal(blade.radius,2.50);
  assert.equal(blade.direction,1);
  assert.equal(blade.contactStart,fight.elapsed);
  assert.equal(hero.bladeSweep,blade.sweep);
  near(hero.bladeProgress,bladeFront(blade.progress));
  assert.equal(hitOf(1,blade).length,1,'the leading side contacts on the release frame');
  assert.equal(hitOf(2,blade).length,0,'the far side is untouched before the blade reaches it');
  tick(3);
  near(hero.bladeProgress,bladeFront(blade.progress));
  tick(10);
  assert.equal(hero.bladeProgress,1);
  for(const i of [0,1,2,5,7]){
    const landed=hitOf(i,blade);
    assert.equal(landed.length,1,`target ${i} takes exactly one sweep contact`);
    near(landed[0].angle,radians(points[i][0]));
    assert.equal(landed[0].sweepAngle,blade.angle);
  }
  for(const i of [3,4,6])assert.equal(hitOf(i,blade).length,0,'the sweep misses past the angle or radius');
  assert(hitOf(2,blade)[0].time>hitOf(1,blade)[0].time);
  assert(!fight.fx.some(fx=>fx.type==='ring'),'a sword contact creates no ground warning ring');
  const reverse=slash();
  assert.equal(reverse.direction,-1);
  assert(reverse.sweepId>blade.sweepId);
  assert.equal(reverse.sweep,Math.PI);
  tick(9);
  const finish=slash();
  assert.equal(finish.direction,1);
  assert.equal(finish.sweep,3.50);
}

for(const [weapon,radius] of [['sword',2.50],['greatsword',3.10]]){
  const {slash,tick,hitOf,impactCues}=contactPractice(weapon,[[0,.75],[-98,radius-.10],[98,radius-.10],[108,radius-.10],[0,radius+.18]]);
  const first=slash();tick(7);const normal=hitOf(0,first)[0];
  assert.equal(normal.finisher,false);
  const second=slash();tick(7);
  assert.equal(hitOf(0,second)[0].damage,normal.damage);
  const third=slash();tick(10);
  assert(third.finisher);
  assert.equal(third.sweep,3.50);
  assert.equal(third.radius,radius);
  for(const i of [0,1,2]){
    const [hit,...others]=hitOf(i,third);
    assert(hit.finisher&&others.length===0);
    assert(impactCues.some(cue=>cue.time===hit.time&&cue.x===hit.x&&cue.z===hit.z&&cue.attack==='finisher'));
  }
  assert.equal(hitOf(3,third).length+hitOf(4,third).length,0);
  assert(Math.abs(hitOf(0,third)[0].damage-normal.damage*1.28)<1.3,'the third keeps its damage multiplier');
}

for(const orbit of [false,true]){
  const {slash,tick,hitOf}=contactPractice('sword',[[0,1.4],[-160,2.7],[160,2.7],[-169,2.7],[169,2.7],[180,3.15],[0,4.8]],
    {modifications:orbit?['orbit']:[],bladeReach:.25});
  const blade=slash(3);
  near(blade.sweep,orbit?Math.PI*2:radians(326));
  near(blade.radius,4.07);
  tick(16);
  for(const i of [0,1,2])assert.equal(hitOf(i,blade).length,1);
  for(const i of [3,4,5])assert.equal(hitOf(i,blade).length,orbit?1:0,'only the full orbit hits the rear wedge');
  assert.equal(hitOf(6,blade).length,0,'full charge still stops at its visible outer edge');
}

{
  const {fight,slash,tick,hitOf}=contactPractice('greatsword',[[0,1.4],[-99,3.9],[99,3.9],[110,3.9],[0,5.2]],
    {mountUnlocked:true,mountCharge:100});
  assert(fight.activateMount());
  const blade=slash(3);
  assert(blade.contactInstant&&blade.mounted);
  near(blade.sweep,3.56);
  near(blade.radius,4.98);
  for(const i of [0,1,2])assert.equal(hitOf(i,blade)[0].time,blade.contactStart);
  tick(16);
  for(const i of [0,1,2])assert.equal(hitOf(i,blade).length,1);
  for(const i of [3,4])assert.equal(hitOf(i,blade).length,0);
}

console.log('Melee timing, buffering, swept contact geometry, one-hit identity, and ranged cadence passed.');
