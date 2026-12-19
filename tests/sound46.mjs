// Exercise the real combat mixer with an in-memory Web Audio clock.
import assert from 'node:assert/strict';
import {createFight} from '../fight.js';
import {audioStep,combatFeedback,enableMusic,enableSound,setHaptics,setVolumes,unlockSound} from '../sound.js';

let audio;
const starts=[],pulses=[];
const parameter=()=>({value:0,setValueAtTime(value){this.value=value},linearRampToValueAtTime(){},
  cancelScheduledValues(){},setTargetAtTime(){}});
const node=()=>({connect(){},disconnect(){}});
class Context {
  constructor(){audio=this;this.state='running';this.currentTime=0;this.destination=node()}
  createGain(){return {...node(),gain:parameter()}}
  createDynamicsCompressor(){
    return {...node(),threshold:{},knee:{},ratio:{},attack:{},release:{}};
  }
  createBuffer(_,length,rate){
    const samples=new Float32Array(length);
    return {getChannelData:()=>samples,duration:length/rate,rate};
  }
  createBufferSource(){
    return {...node(),playbackRate:parameter(),stop(){},start(at,lead,duration){
      starts.push({at,lead,duration,buffer:this.buffer,voice:this});
    }};
  }
  decodeAudioData(recording,done){done({recording,duration:.4})}
}
Object.defineProperty(globalThis,'navigator',{configurable:true,value:{vibrate(value){pulses.push(value);return true}}});
globalThis.AudioContext=Context;
const loaded=[];
let ready=false;
globalThis.fetch=async url=>{
  const name=url.split('/').pop().split('.')[0];
  if(!ready)await new Promise(done=>loaded.push(done));
  return {ok:true,arrayBuffer:async()=>name};
};
enableMusic(false);setHaptics(false);
unlockSound();
function advance(){
  for(const {voice} of starts)voice.onended?.();
  starts.length=0;
  audio.currentTime+=.5;
}
const hit=(hitForm='slash',extra={})=>combatFeedback({kind:'impact',hitKind:'weapon',weapon:'sword',strength:.4,hitForm,...extra});
const first=form=>{
  advance();hit(form);
  assert.equal(starts[0].at,audio.currentTime);
  const b=starts[0].buffer,data=b.getChannelData();
  assert.ok(data.some(n=>Math.abs(n)>.1));
  assert.ok(data.findIndex(n=>Math.abs(n)>.1)<.002*b.rate);
  assert.ok(data.every(n=>Number.isFinite(n)&&Math.abs(n)<.94));
  assert.ok(Math.abs(data.at(-1))<.001);
  return b;
};
const edge=first('slash');
const forms=[edge,...['cleave','pierce','fire','frost','shock','spirit'].map(first)];
assert.equal(new Set(forms).size,forms.length);
advance();
setHaptics(true);pulses.length=0;
// An empty shove, secondary hits and summoned helpers must not consume a
// player's contact lane, crit, or pulse. They may have a quiet wake.
combatFeedback({kind:'impact',weapon:'bow',self:true,attack:'heavy',strength:1});
combatFeedback({kind:'impact',weapon:'bow',role:'warden',strength:1});
hit('fire',{tick:true,critical:true});
hit('spirit',{passive:true,critical:true});
hit('slash',{hitKind:'companion',critical:true});
assert.equal(pulses.length,0);
const wake=starts.length;
hit();
assert.equal(starts.length,wake+1);
assert.equal(starts.at(-1).buffer,edge);
assert.equal(pulses.length,1);
for(let i=0;i<40;i++)hit();
assert.equal(starts.length,wake+1,'one full attack for a simultaneous crowd hit');

advance();setHaptics(false);pulses.length=0;
hit('slash',{guarded:true});
assert.equal(starts.length,2);
assert.equal(starts[0].buffer,edge);
assert.ok(starts[1].at>starts[0].at);
assert.equal(pulses.length,0);

// With the actual simulation, the first immediate contact sound is
// scheduled on the same step that the enemy loses HP.
for(const [weapon,range] of [['sword',1.85],['greatsword',1.85],['wand',1.85],['bow',4],['scales',4]]){
  advance();
  const hero={x:0,z:0,weapon,critChance:0};
  let contact;
  const sim=createFight({hero,room:{bellStage:{waves:[['shade']]},canWalk:()=>true},kind:'normal',training:true,
    onCue:cue=>{
      const before=starts.length;
      combatFeedback(cue);
      if(cue.hitKind==='weapon'&&!contact)contact={cue,voice:starts[before]};
    }});
  const step=()=>{audio.currentTime+=1/60;sim.update(1/60)};
  for(let i=0;i<24;i++)step();
  const foe=sim.actors[1];
  Object.assign(foe,{x:hero.x,z:hero.z+range,hp:10000,maxHp:10000,vx:0,vz:0,kitStunUntil:100});
  for(let i=0;i<24;i++)step();
  sim.attackDown();sim.attackUp();
  for(let i=0;i<60&&foe.hp===10000;i++)step();
  assert.ok(foe.hp<10000&&contact?.cue.hitForm,weapon);
  assert.equal(contact.voice.at,audio.currentTime);
}

// The first loaded sample should only reinforce the next real contact.
advance();ready=true;loaded.forEach(done=>done());
await new Promise(resolve=>setImmediate(resolve));
audioStep();assert.equal(starts.length,0);
hit();
const recording=starts.find(s=>s.buffer.recording);
assert.ok(recording?.buffer.recording.startsWith('hit'));
const peak={hit1:.180,hit2:.036,hit3:.063}[recording.buffer.recording];
assert.ok(peak-recording.lead>0&&peak-recording.lead<.020);
assert.ok(recording.duration<=.13);
advance();
setVolumes({effects:0});hit();
setVolumes({effects:1});enableSound(false);hit();
assert.equal(starts.length,0);
console.log('Contact audio timing, attack profiles, secondary hits, crowd routing, haptics, late loads and mute passed.');
