import assert from 'node:assert/strict';
import {createFight} from '../fight.js';

const room={canWalk:()=>true};
const dt=1/60;
function practice(weapon,attackSpeed=0){
  const hero={x:0,z:0,weapon,attackSpeed};
  const beats=[];
  const fight=createFight({hero,room,onCue(cue){
    if(cue.self&&['swing','slash','skill'].includes(cue.kind))
      beats.push({kind:cue.kind,time:fight.elapsed,combo:hero.combo,charge:hero.strikeCharge,dash:hero.strikeDash});
  }});
  const tick=(frames=1)=>{for(let i=0;i<frames;i++)fight.update(dt)};
  const tap=()=>{fight.attackDown();fight.attackUp()};
  function waitUntil(condition,input){
    for(let i=0;i<240;i++){
      if(condition())return;
      input?.();tick();
    }
    assert.fail('Attack sequence timed out');
  }
  return {hero,beats,fight,tick,tap,waitUntil};
}

for(const [weapon,recovery,firstBeat,secondBeat] of [['sword',.40,.24,.30],['greatsword',.45,.33,.38]]){
  for(const attackSpeed of [0,.60]){
    const {beats,tap,waitUntil}=practice(weapon,attackSpeed);
    waitUntil(()=>beats.length===5,tap);
    assert.deepEqual(beats.map(beat=>beat.combo),[1,2,3,1,2]);
    if(!attackSpeed){
      assert(beats[1].time-beats[0].time>=firstBeat);
      assert(beats[2].time-beats[1].time>=secondBeat);
    }
    assert(beats[3].time-beats[2].time>=recovery,weapon+' full third-swing recovery');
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

for(const action of ['skill','charge']){
  const {beats,fight,tap,tick,waitUntil}=practice('greatsword');
  waitUntil(()=>beats.length===3,tap);
  if(action==='skill')assert(fight.useSkill(0));
  else{fight.attackDown();tick(22);fight.attackUp()}
  assert.equal(beats.length,3);
  waitUntil(()=>beats.length===4);
  assert(beats[3].time-beats[2].time>=.45);
  if(action==='skill')assert.equal(beats[3].kind,'skill');
  else assert.equal(beats[3].charge,1);
}

for(const [weapon,combo] of [['bow',[1,1,1,1,1]],['wand',[1,1,1,1,1]],['scales',[1,2,3,4,1]]]){
  const {beats,tap,waitUntil}=practice(weapon);
  waitUntil(()=>beats.length===5,tap);
  assert.deepEqual(beats.map(beat=>beat.combo),combo);
  assert(beats.slice(1).every((beat,i)=>{
    const gap=beat.time-beats[i].time;
    return gap>=.29&&gap<=.36;
  }),weapon+' measured ranged cadence while buffering continuous taps');
}

console.log('Melee beat timing, finishing recovery, buffered attacks and skills, dash and ranged cadence passed.');
