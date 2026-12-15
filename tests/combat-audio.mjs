// node tests/combat-audio.mjs
// Runs the live combat hooks, real sample generation and mixing against a
// virtual Web Audio clock. No network, speakers, clock sleeps or audio driver.
import assert from 'node:assert/strict';
import {mock} from 'node:test';
import {createFight} from '../fight.js';

const live=new Set(),played=[],printed=[],gains=[],buzz=[],hooks=new Map();
let ctx,release;
const offline=new Promise(done=>release=done);
globalThis.fetch=async()=>{await offline;return {ok:true,arrayBuffer:()=>new ArrayBuffer(8)}};
globalThis.document={hidden:false,addEventListener:(k,f)=>hooks.set(k,f)};
Object.defineProperty(globalThis,'navigator',{configurable:true,value:{vibrate:v=>{buzz.push(v);return true}}});
function param(){
  return {value:1,events:[],setValueAtTime(v,t){
    assert(Number.isFinite(v)&&Number.isFinite(t));this.events.push([t,v]);this.value=v;
  },linearRampToValueAtTime(v,t){this.setValueAtTime(v,t)},
  setTargetAtTime(v,t){this.setValueAtTime(v,t)},cancelScheduledValues(){}};
}
function wire(){return {connect(target){this.next=target},disconnect(){this.next=null}}}
globalThis.AudioContext=class {
  state='running';currentTime=0;sampleRate=48000;
  constructor(){ctx=this}
  createGain(){const v={...wire(),gain:param()};gains.push(v);return v}
  createStereoPanner(){return {...wire(),pan:param()}}
  createDynamicsCompressor(){return {...wire(),threshold:{},knee:{},ratio:{},attack:{},release:{}}}
  createBuffer(ch,length,sampleRate){
    assert.equal(ch,1);
    const data=new Float32Array(length);
    const buffer={length,sampleRate,duration:length/sampleRate,getChannelData:()=>data};
    printed.push(buffer);return buffer;
  }
  decodeAudioData(data,success){success({duration:2,sampleRate:48000,recording:true})}
  createBufferSource(){
    return {...wire(),playbackRate:param(),start(at,lead=0,length=this.buffer.duration-lead){
      assert(at>=ctx.currentTime&&this.next?.gain);
      this.at=at;this.end=at+length/this.playbackRate.value;
      played.push(this);live.add(this);assert(live.size<=20);
    },stop(){live.delete(this)}};
  }
};
const {combatFeedback,controlFeedback,audioStep,enableMusic,enableSound,setVolumes,setHaptics,unlockSound}=await import('../sound.js');
enableMusic(false);
unlockSound();
const [,effects,music]=gains;
assert.equal(music.gain.value,0);
const tick=(dt=.3)=>{
  ctx.currentTime+=dt;
  for(const v of live)if(v.end<=ctx.currentTime){live.delete(v);v.onended()}
};
function send(kind,options={}){
  const n=played.length;
  combatFeedback({kind,...options});
  return played.slice(n);
}
// Haptics use performance.now(), while the audio uses the simulated clock.
// A busy test runner can take longer than the 46 ms haptic cooldown.
let pressMs=0;
const clock=mock.method(performance,'now',()=>pressMs);
try {
  assert(controlFeedback('attack'));
  assert(!controlFeedback('attack'));
  pressMs=45;
  assert(!controlFeedback('attack'));
  assert.deepEqual(buzz,[6]);
  pressMs=46;
  assert(!controlFeedback('attack'));
  assert.deepEqual(buzz,[6,6]);
} finally {
  clock.mock.restore();
}
setHaptics(false);assert.equal(buzz.at(-1),0);
const vibrations=buzz.length;
const once=()=>{for(let i=0;i<45;i++){const n=printed.length;audioStep();assert(printed.length<=n+1)}};
once();
const count=printed.length;
assert(count>=20);
assert(printed.reduce((n,b)=>n+b.length*4,0)<512*1024);
for(const b of printed){
  const a=b.getChannelData(0);
  assert.equal(a[0],0);
  assert(Math.abs(a.at(-1))<.0001);
  assert(a.every(v=>Number.isFinite(v)&&Math.abs(v)<1));
  assert(a.slice(0,b.sampleRate*.004).some(v=>Math.abs(v)>.04),'late start');
  assert(a.some(v=>Math.abs(v)>.9));
}
const swings=new Set(),contacts=new Set();
for(const weapon of ['sword','greatsword','bow','scales','wand']){
  tick(1);
  const hero={x:0,z:0,hp:50,maxHp:100,weapon,critChance:1},cues=[];
  const sim=createFight({hero,kind:'normal',training:true,room:{practiceDrill:true,canWalk:()=>true},onCue:event=>{
    const voices=send(event.kind,{...event,pan:event.self?0:.3});
    cues.push({event,voices});
    if(event.kind==='swing')swings.add(voices[0].buffer);
    if(event.kind==='impact'){
      assert(event.critical&&event.weapon===weapon);
      assert.equal(voices[0].at,ctx.currentTime);
      assert(voices.length>=2);
      assert.equal(voices[0].next.next.pan.value,.3);
      assert.equal(voices[0].next.next.next,effects);
      contacts.add(voices[0].buffer);
    }
  }});
  const step=n=>{while(n--){tick(1/60);sim.update(1/60)}};
  step(27);
  Object.assign(sim.actors[1],{hp:1,maxHp:1,x:0,z:1.75,anchor:false,kitStunUntil:60});
  assert(sim.attackDown());step(2);assert(sim.attackUp());step(44);
  assert.deepEqual(cues.map(c=>c.event.kind),['swing','impact','defeat']);
}
// The bronze chime is emitted by a single release, even on a held combo.
// Regular attacks and three-hit finishers keep their own shorter accents.
for(const secret of ['fourth-bell',undefined]){
  tick(1);
  const hero={x:0,z:0,hp:50,maxHp:100,weapon:'sword',secret};
  const chimes=[];
  const sim=createFight({hero,kind:'normal',training:true,room:{practiceDrill:true,canWalk:()=>true},onCue:event=>{
    const voices=send(event.kind,event);
    for(const v of voices)if(v.buffer.duration>.5)chimes.push([hero.combo,event.kind,event.bell]);
  }});
  const step=n=>{while(n--){tick(1/60);sim.update(1/60)}};
  step(27);
  Object.assign(sim.actors[1],{hp:10000,maxHp:10000,x:0,z:1.7,anchor:true,kitStunUntil:30});
  assert(sim.attackDown());step(210);assert.equal(chimes.length,0);sim.attackUp();step(40);
  assert.deepEqual(chimes,secret?[[4,'slash',true]]:[]);
}
assert.equal(swings.size,5);assert.equal(contacts.size,5);
assert.equal(new Set([...swings,...contacts]).size,10);
assert.equal(printed.length,count);
tick(1);
const hurt=send('impact',{self:true,hurt:true})[0].buffer;
const slam=send('impact',{self:true,attack:'heavy'})[0].buffer;
assert.notEqual(hurt,slam);
assert(!contacts.has(slam));
assert(contacts.has(send('impact',{weapon:'bow'})[0].buffer));
tick();
assert.equal(send('impact',{tick:true,critical:true,strength:1}).length,1);
assert.equal(send('impact',{strength:.5,pan:-20})[0].next.next.pan.value,-.78);
assert.equal(send('impact',{strength:.97,critical:true}).length,2);
for(let n=0;n<30;n++)assert.equal(send('impact',{strength:1,critical:true}).length,0);
const special=new Set();
for(const kind of ['evade','parry','block','charge','dash','shatter','defeat']){
  tick(1);
  special.add(send(kind,{self:true})[0].buffer);
}
special.add(send('defeat',{boss:true})[0].buffer);
assert.equal(special.size,8);
assert.equal(buzz.length,vibrations);
const before=played.length;
// Resolve the downloads inside the original deferral window. Missed combat
// events must stay in the past, even when the recording is now available.
release();await new Promise(resolve=>setImmediate(resolve));audioStep();
assert.equal(played.length,before);
tick(1);
assert(send('parry').some(v=>v.buffer.recording));
tick(1);
// Trigger many events without delivering onended callbacks. Existing samples
// and the synthesized layers must share a single 20-voice ceiling.
for(let i=0;i<30;i++){
  ctx.currentTime+=.17;
  send('impact',{strength:1,weapon:'bow',critical:true});
  send('swing',{self:true,weapon:'greatsword'});
}
assert.equal(live.size,20);
assert(send('parry').length);
enableSound(false);
assert.equal(live.size,0);
assert.equal(send('impact').length,0);
assert.equal(effects.gain.value,0);
enableSound(true);
setVolumes({effects:0,music:.23});
assert(!controlFeedback('attack'));assert.equal(send('impact').length,0);
setVolumes({effects:.31});assert.equal(effects.gain.value,.31);assert.equal(music.gain.value,0);
tick();
assert(send('impact').length);
document.hidden=true;hooks.get('visibilitychange')();
assert.equal(live.size,0);
assert.equal(send('block').length,0);
console.log('Combat audio passed',count,'PCM scores, five weapon pairs, cold/warm playback, mute, haptics and 20-voice budget.');
