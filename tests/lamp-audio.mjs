// node tests/lamp-audio.mjs
// Render each cadence on a virtual clock with all recording downloads stalled.
import assert from 'node:assert/strict';

let clock;
const voices=new Set(),buzz=[];
globalThis.fetch=()=>new Promise(()=>{});
globalThis.document=new EventTarget();
Object.defineProperty(globalThis,'navigator',{configurable:true,value:{vibrate:pattern=>{buzz.push(pattern);return true}}});
const parameter=()=>({setValueAtTime(v){this.value=v},linearRampToValueAtTime(v){this.value=v},cancelScheduledValues(){},setTargetAtTime(v){this.value=v}});
function wire(){return {connect(target){this.to=target},disconnect(){delete this.to}}}
globalThis.AudioContext=class{
  state='running';currentTime=0;
  constructor(){clock=this}
  createDynamicsCompressor(){return {...wire(),threshold:{},knee:{},ratio:{},attack:{},release:{}}}
  createGain(){return {...wire(),gain:parameter()}}
  createStereoPanner(){return {...wire(),pan:parameter()}}
  createBuffer(n,length,sampleRate){
    const pcm=new Float32Array(length);
    return {length,sampleRate,duration:length/sampleRate,getChannelData:()=>pcm};
  }
  createBufferSource(){return {...wire(),playbackRate:parameter(),
    start(at){this.at=at-clock.currentTime;voices.add(this)},stop(){voices.delete(this)}
  }}
};
const {enableMusic,unlockSound,sound,combatFeedback,enableSound,setVolumes,setHaptics}=await import('../sound.js');
enableMusic(false);
unlockSound();
function finish(){
  for(const voice of voices)voice.onended();
  voices.clear();clock.currentTime+=2;
}

// Peak is measured after folding the notes to mono, before the master limiter.
function render(){
  const mix=new Float32Array(24000);
  const line=[];
  for(const voice of voices){
    const rate=voice.playbackRate.value,gain=voice.to.gain.value;
    const data=voice.buffer.getChannelData(0),start=Math.round(voice.at*24000);
    assert(start>=0&&voice.at+voice.buffer.duration/rate<=1);
    assert.equal(voice.buffer.sampleRate,24000);
    for(let i=0;i*rate<data.length;i++)mix[start+i]+=data[Math.floor(i*rate)]*gain;
    line.push([start,rate,gain,voice.buffer.length]);
  }
  const peak=mix.reduce((max,v)=>Math.max(max,Math.abs(v)),0);
  const rms=Math.sqrt(mix.reduce((total,v)=>total+v*v,0)/mix.length);
  assert(peak<.45&&rms>.014&&rms<.085,'Cadence peak '+peak+' RMS '+rms);
  assert(mix.slice(0,120).some(v=>Math.abs(v)>.025));
  return JSON.stringify(line);
}

const cues=['lampEcho','lampTide','lampStar','lampRise','trialBegin','trialWin','roomClear','eliteClear','bossClear'];
const melodies=new Set(),samples=new Set();
for(const cue of cues){
  sound(cue);
  const signature=render();
  assert(voices.size>=3&&voices.size<=5);
  for(const voice of voices)samples.add(voice.buffer);
  melodies.add(signature);
  sound(cue);
  assert.equal(render(),signature);
  finish();
  sound(cue);
  assert.equal(render(),signature,'pitch and timing stay tuned across visits');
  finish();
}
assert.equal(melodies.size,cues.length);
assert.equal(samples.size,2,'all nine cadences reuse two instruments');
sound('trialWin');
const won=render();
sound('eliteClear');sound('roomClear');
assert.equal(render(),won);
finish();
sound('lampEcho');sound('lampTide');sound('lampStar');
assert.equal(voices.size,3,'rapid browsing does not layer several melodies');
document.hidden=true;
document.dispatchEvent(new Event('visibilitychange'));
sound('lampRise');assert.equal(voices.size,0);
document.hidden=false;
document.dispatchEvent(new Event('visibilitychange'));
setVolumes({effects:0});
sound('lampRise');assert.equal(voices.size,0);
setVolumes({effects:.32});
sound('lampRise');assert.equal(voices.size,5);
enableSound(false);
sound('bossClear');assert.equal(voices.size,0);
combatFeedback({kind:'defeat',boss:true});
assert.deepEqual(buzz,[[19,35,26]]);
setHaptics(false);
enableSound(true);
combatFeedback({kind:'defeat',boss:true});
assert.equal(voices.size,1);
assert.deepEqual(buzz,[[19,35,26],0]);
console.log('Nine lamp, challenge and sanctuary cadences passed, including offline mix, mute, foreground and boss feedback.');
