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
  async resume(){this.state='running'}
  async decodeAudioData(recorded){return recorded}
};
globalThis.fetch=async url=>{
  const key=new URL(url).pathname.split('/').at(-1);
  requests.push(key);peak=Math.max(peak,++inFlight);
  await new Promise(resolve=>setImmediate(resolve));
  inFlight--;
  if(key==='swing3.m4a')return {ok:false,status:404};
  return {ok:true,arrayBuffer:async()=>({duration:key.startsWith('music-')?48:.15,key})};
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
assert(activeRecording('music-refuge.mp3').source.loop);
assert(requests.includes('dash.m4a'));
for(let i=0;i<3;i++){combatFeedback({kind:'swing',weapon:'sword',pan:-.45});tick(.24)}
await ready();
combatFeedback({kind:'swing',weapon:'bow',pan:-.4});
assert.equal(activeRecording('bow-release.mp3').source.target.target.pan.value,-.4);
assert.equal(requests.filter(key=>key==='swing3.m4a').length,1);
tick(.24);
const windupVoices=voices.length;
combatFeedback({kind:'swing',weapon:'sword',self:true,attack:'finisher'});
const finishingSwing=voices.slice(windupVoices).map(voice=>voice.source.buffer.key);
assert(finishingSwing.includes('slash.m4a'));
assert(finishingSwing.some(name=>name.startsWith('step')));
assert(!finishingSwing.includes('heavy.m4a'),'a whiff does not play the finisher impact');
tick(.11);
const contactVoices=voices.length;
combatFeedback({kind:'impact',strength:.45,attack:'finisher'});
const finishingContact=voices.slice(contactVoices).map(voice=>voice.source.buffer.key);
assert(finishingContact.some(name=>name.startsWith('hit')));
assert(finishingContact.includes('heavy.m4a'),'even a light target has a separate third-strike impact');
const refuge=activeRecording('music-refuge.mp3');
for(const track of ['shrine','battle','boss']){
  scoreScene(track,{region:'ephesus',intensity:.8});await ready();
  assert(activeRecording('music-'+(track==='shrine'?'explore':track)+'.mp3').source.loop);
  tick(1);
}
assert(Number.isFinite(refuge.source.shutoff));
// Other churches and the inner sanctuaries draw their own scores, delivered as AAC.
for(const [scene,region,file] of [['shrine','smyrna','music-explore2.m4a'],['battle','pergamum','music-battle2.m4a'],['boss','inner','music-finale.m4a'],['camp','ephesus','music-camp.m4a']]){
  scoreScene(scene,{region,intensity:.6});await ready();
  assert(activeRecording(file)?.source.loop,file);
  tick(1);
}
scoreScene('boss',{region:'ephesus',intensity:.8});await ready();tick(1);
for(const [cue,clip] of [['buy','coin.m4a'],['campHit','pickup.m4a'],['bossClear','event.m4a'],['barrel','break-wood.mp3'],['vase','break-clay.mp3']]){
  tick(.5);sound(cue);await ready();tick(.24);sound(cue);await ready();assert(activeRecording(clip),cue);
}
const boss=activeRecording('music-boss.mp3');
document.hidden=true;document.dispatchEvent(new Event('visibilitychange'));
assert.equal(boss.source.shutoff,0);
const muted=voices.length;sound('campHit');audioStep();assert.equal(voices.length,muted);
document.hidden=false;document.dispatchEvent(new Event('visibilitychange'));
enableSound(false);audioStep();assert(activeRecording('music-boss.mp3').offset>boss.offset);
const onlyMusic=voices.length;sound('campHit');assert.equal(voices.length,onlyMusic);
enableMusic(false);assert.equal(activeRecording('music-boss.mp3').source.shutoff,0);
console.log('Recorded score, transitions, panorama, real SFX, missing clips, and foreground resume passed.');
