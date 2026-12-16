import assert from 'node:assert/strict';

const requests=[],voices=[];
let context,inFlight=0,peak=0;
const param=()=>({value:0,cancelScheduledValues(){},cancelAndHoldAtTime(){},setValueAtTime(){},linearRampToValueAtTime(){},setTargetAtTime(){}});
const audioNode=()=>({gain:param(),pan:param(),playbackRate:param(),threshold:param(),knee:param(),ratio:param(),attack:param(),release:param(),
  connect(target){this.target=target},disconnect(){},start(at,offset){voices.push({source:this,at,offset})},stop(at=0){this.shutoff=at}});

globalThis.document=new EventTarget();
document.hidden=false;
globalThis.AudioContext=class {
  constructor(){context=this}
  currentTime=0;
  state='suspended';
  destination=audioNode();
  createGain=audioNode;
  createDynamicsCompressor=audioNode;
  createBufferSource=audioNode;
  createStereoPanner=audioNode;
  createConvolver=audioNode;
  sampleRate=8000;
  createBuffer(channels,length,rate){
    const data=Array.from({length:channels},()=>new Float32Array(length));
    return {numberOfChannels:channels,length,sampleRate:rate,duration:length/rate,getChannelData:c=>data[c]};
  }
  async resume(){this.state='running'}
  async decodeAudioData(recorded){return recorded}
};
globalThis.fetch=async url=>{
  const key=new URL(url).pathname.split('/').at(-1);
  requests.push(key);peak=Math.max(peak,++inFlight);
  await new Promise(resolve=>setImmediate(resolve));
  inFlight--;
  if(key==='swing3.m4a')return {ok:false,status:404};
  return {ok:true,arrayBuffer:async()=>({duration:key.startsWith('music-')||key.startsWith('amb-')?48:.15,key})};
};

const {unlockSound,sound,combatFeedback,scoreScene,audioStep,enableMusic,enableSound}=await import('../sound.js');
async function ready(){for(let i=0;i<20;i++)await new Promise(resolve=>setImmediate(resolve));audioStep()}
function tick(seconds){
  context.currentTime+=seconds;
  for(const entry of voices)if(entry.source.shutoff<=context.currentTime||eventEnd(entry)<=context.currentTime)entry.source.onended?.();
  audioStep();
}
function eventEnd(entry){return entry.source.loop?Infinity:entry.at+entry.source.buffer.duration}
const activeRecording=name=>voices.findLast(v=>v.source.buffer.key===name);

unlockSound();
await ready();
assert.equal(peak,3);
const title=activeRecording('music-title.m4a');
assert(title.source.loop);
// The opening plays once on the first visit, then the loop returns to its measured start.
assert.equal(title.offset,0);
assert.equal(title.source.loopStart,9.5666);
assert.equal(title.source.loopEnd,48);
assert(requests.includes('dash.m4a'));
for(let i=0;i<3;i++){combatFeedback({kind:'swing',weapon:'sword',pan:-.45});tick(.24)}
await ready();
combatFeedback({kind:'swing',weapon:'bow',pan:-.4});
assert.equal(activeRecording('bow-release.mp3').source.target.target.pan.value,-.4);
assert.equal(requests.filter(key=>key==='swing3.m4a').length,1);
tick(.24);
const beforeExit=voices.length;
const arrowExit={kind:'arrowExit',weapon:'bow',attack:'through',strength:.5};
combatFeedback(arrowExit);
const pass=voices.at(-1);
assert(Math.abs(pass.at-context.currentTime-.026)<1e-6);
combatFeedback(arrowExit);
assert.equal(voices.length,beforeExit+1,'one exit sound for simultaneous hits');
tick(.10);
combatFeedback({...arrowExit,attack:'bank'});
const bounce=voices.at(-1);
assert.notEqual(pass.source.buffer,bounce.source.buffer);
assert(Math.abs(bounce.at-context.currentTime-.008)<1e-6);
tick(.24);
const windupVoices=voices.length;
combatFeedback({kind:'swing',weapon:'sword',self:true,attack:'finisher'});
const finishingSwing=voices.slice(windupVoices).map(voice=>voice.source.buffer.key).filter(Boolean);
assert(finishingSwing.includes('slash.m4a'));
assert(finishingSwing.some(name=>name.startsWith('step-')));
assert(!finishingSwing.some(name=>name.startsWith('heavy')),'a whiff does not play the finisher impact');
tick(.11);
const contactVoices=voices.length;
combatFeedback({kind:'impact',strength:.45,attack:'finisher'});
const finishingContact=voices.slice(contactVoices).map(voice=>voice.source.buffer.key).filter(Boolean);
assert(finishingContact.some(name=>name.startsWith('thud')),'a recorded body layer lands under the blow');
assert(finishingContact.some(name=>name.startsWith('hit')));
assert(finishingContact.some(name=>name.startsWith('heavy')),'even a light target has a separate third-strike impact');
for(const track of ['shrine','battle','boss']){
  scoreScene(track,{region:'ephesus',intensity:.8});await ready();
  assert(activeRecording('music-'+(track==='shrine'?'explore':track)+'.m4a').source.loop);
  tick(1);
}
assert(Number.isFinite(title.source.shutoff));
// Each place has its own bed of air under the score, and footsteps follow the ground.
assert(activeRecording('amb-ruins.m4a')?.source.loop,'church ruins have wind');
for(const [scene,region,bed,ground] of [['village','','amb-village.m4a','step-dirt'],['camp','home','amb-home.m4a','step-wood'],
  ['camp','ephesus','amb-camp.m4a','step-dirt'],['shore','','amb-shore.m4a','step-dirt'],['shrine','inner','amb-dark.m4a','step-stone']]){
  scoreScene(scene,{region});await ready();tick(.3);
  assert(activeRecording(bed)?.source.loop,bed);
  sound('step');await ready();tick(.3);sound('step');
  assert(voices.at(-1).source.buffer.key.startsWith(ground),scene+' footsteps');
  tick(3);
}
// Other churches and the inner sanctuaries draw their own scores, delivered as AAC.
for(const [scene,region,file] of [['shrine','smyrna','music-explore2.m4a'],['battle','pergamum','music-battle2.m4a'],['boss','inner','music-finale.m4a'],['camp','ephesus','music-camp.m4a']]){
  scoreScene(scene,{region,intensity:.6});await ready();
  assert(activeRecording(file)?.source.loop,file);
  tick(1);
}
scoreScene('boss',{region:'ephesus',intensity:.8});await ready();tick(1);
for(const [cue,clip] of [['buy','coin.m4a'],['campHit','pickup.m4a'],['bossClear','victory.m4a'],['barrel','break-wood.mp3'],['vase','break-clay.mp3'],
  ['chest','unlock.m4a'],['fallen','loss.m4a'],['ultimateReady','powerup.m4a']]){
  tick(.5);sound(cue);await ready();tick(.24);sound(cue);await ready();assert(activeRecording(clip),cue);
}
const boss=activeRecording('music-boss.m4a'),bed=activeRecording('amb-ruins.m4a');
assert.equal(boss.source.loopStart,5.0852);
document.hidden=true;document.dispatchEvent(new Event('visibilitychange'));
assert.equal(boss.source.shutoff,0);
assert.equal(bed.source.shutoff,0);
const muted=voices.length;sound('campHit');audioStep();assert.equal(voices.length,muted);
document.hidden=false;document.dispatchEvent(new Event('visibilitychange'));
enableSound(false);audioStep();assert(activeRecording('music-boss.m4a').offset>boss.offset);
assert.equal(activeRecording('amb-ruins.m4a'),bed,'muted effects keep the ambience silent');
const onlyMusic=voices.length;sound('campHit');assert.equal(voices.length,onlyMusic);
enableMusic(false);assert.equal(activeRecording('music-boss.m4a').source.shutoff,0);
console.log('Recorded score and ambience, transitions, panorama, footsteps, real SFX, missing clips, and foreground resume passed.');
