// Playback and mixing only. All audible material comes from the files credited in sfx/CREDITS.md.
const variants={swing:['swing1','swing2','swing3'],hit:['hit1','hit2','hit3'],charge:['charge1'],chargeFull:['charge3'],
  step:['step1','step2','step3'],hoof:['hoof1','hoof2'],gallop:['gallop1','gallop2'],interact:['interact1','interact2']};
const singleClips=['slash','heavy','hurt','warning','windup','dash','skill','block','fire','steam','shock','frost','fall','mount',
  'open','coin','pickup','gift','event','travel','horn','shore','vision','scribe','letter','break-wood','break-clay','bow-release'];
const knownClips=new Set([...Object.values(variants).flat(),...singleClips]);
const mp3Clips=new Set(['bow-release','break-wood','break-clay']);
const locationMusic={menu:'refuge',village:'refuge',market:'refuge',camp:'camp',writing:'refuge',letter:'refuge',
  vision:'refuge',ending:'refuge',shore:'explore',shrine:'explore',battle:'battle',boss:'boss'};
// Churches alternate between two exploration and two battle scores so seven pilgrimages do not share one loop;
// the inner sanctuaries close with their own boss score.
const exploreAlt=new Set(['smyrna','thyatira','philadelphia','inner','babylon','spirit']);
const battleAlt=new Set(['pergamum','sardis','laodicea','babylon','spirit']);
const finaleRegions=new Set(['inner','babylon','spirit']);
const packedClip=url=>typeof url==='string'&&url.startsWith('data:application/gzip;base64,');
const canExpandClips=()=>typeof globalThis.DecompressionStream==='function';
function trackFor(scene,region){
  const base=locationMusic[scene]||locationMusic.menu;
  let track=base;
  if(scene==='shrine'&&exploreAlt.has(region))track='explore2';
  else if(base==='battle'&&battleAlt.has(region))track='battle2';
  else if(base==='boss'&&finaleRegions.has(region))track='finale';
  // The single-file edition retains the original tracks for older browsers.
  if(packedClip(globalThis.WAO_SFX?.[musicFile(track)])&&!canExpandClips())return base==='camp'?'refuge':base;
  return track;
}
// Newer recordings are mastered hotter, so their levels sit lower to match the original four.
const musicLevels={refuge:.285,explore:.255,battle:.33,boss:.35,camp:.21,explore2:.17,battle2:.19,finale:.33};
const m4aMusic=new Set(['music-camp','music-explore2','music-battle2','music-finale']);
const caches=new Map(), requested=new Set(), loads=new Set(), failures=new Map(), loadOrder=[];
const activeEffects=new Set(), activeMusic=new Set(), delayedEffects=new Map(), lastVariant=new Map(), effectTime=new Map();
const positions=new Map();
let ctx, master, effectBus, musicBus, musicFilter, music;
let muffle=0;
let musicScene='menu', musicRegion='', musicLevel=0, musicTrack='refuge';
let effectsEnabled=true,musicEnabled=true,vibrationEnabled=true,pageAway=false;
let effectVolume=1,musicVolume=1;
let retryAt=0,resumePending,lastVibration=-Infinity,lastVibrationStrength=0,lastVibrationKind;
const hidden=()=>typeof document!=='undefined'&&document.hidden;
const foreground=()=>!pageAway&&!hidden();
const wanted=()=>effectsEnabled||musicEnabled;
const running=()=>ctx?.state==='running'&&foreground();
const musicFile=name=>'music-'+name;
const isMusic=name=>name.startsWith('music-');
const clipNames=cue=>variants[cue]||(knownClips.has(cue)?[cue]:[]);

// Measured edits to the licensed recordings, applied once after decoding.
// Boss: the score falls to near silence from 20.6 s to 41.7 s, so that bridge is lifted out.
// Battle: the first 33 s are a quiet prelude most fights never outlast, so the loop starts at the build.
const musicEdits={'music-boss':{cut:[20.55,41.70]},'music-battle':{loopStart:32.7}};
// Silence before the attack in a few clips made them land late (a vase broke half a second before it sounded).
const clipLead={'break-clay':.49,'bow-release':.20,travel:.31,'break-wood':.045,open:.04,mount:.045,shore:.06,horn:.03,
  swing1:.018,swing2:.02,swing3:.028,slash:.035,warning:.04,skill:.028,fire:.03,
  interact1:.028,hit1:.025,hit2:.024,hit3:.029,heavy:.015,block:.006,dash:.059,hurt:.029};
// Loudness matched from measurement: blows now sit above the swing that throws them, and variants agree.
const clipLevel={hit1:1.85,hit2:2.25,hit3:1.5,swing1:1.12,swing2:.92,swing3:.92,interact1:1.12,interact2:.9,
  heavy:1.12,block:.92,charge1:1.25};
function shapeBuffer(name,buffer,context){
  // Baked AAC loops: ease the last few milliseconds onto the first sample so the wrap cannot click.
  if(m4aMusic.has(name)&&typeof buffer?.getChannelData==='function'){
    const span=Math.min(buffer.length>>2,Math.round(.005*buffer.sampleRate));
    for(let c=0;c<buffer.numberOfChannels;c++){
      const data=buffer.getChannelData(c),gap=data[0]-data[buffer.length-1];
      for(let i=1;i<=span;i++)data[buffer.length-span-1+i]+=gap*(i/span);
    }
    return buffer;
  }
  const edit=musicEdits[name];
  if(!edit?.cut||typeof buffer?.getChannelData!=='function'||typeof context?.createBuffer!=='function')return buffer;
  const rate=buffer.sampleRate,from=Math.round(edit.cut[0]*rate),to=Math.round(edit.cut[1]*rate),fade=Math.round(.09*rate);
  if(from<fade||to<fade||to>=buffer.length)return buffer;
  try{
    const out=context.createBuffer(buffer.numberOfChannels,buffer.length-(to-from),rate);
    for(let c=0;c<buffer.numberOfChannels;c++){
      const src=buffer.getChannelData(c),dst=out.getChannelData(c);
      dst.set(src.subarray(0,from-fade));
      // Equal-power crossfade across the join keeps the beat from stumbling.
      for(let i=0;i<fade;i++){
        const t=i/fade;
        dst[from-fade+i]=src[from-fade+i]*Math.cos(t*Math.PI/2)+src[to-fade+i]*Math.sin(t*Math.PI/2);
      }
      dst.set(src.subarray(to),from);
    }
    return out;
  }catch{return buffer}
}
function fileURL(name){
  if(globalThis.WAO_SFX?.[name])return globalThis.WAO_SFX[name];
  const extension=(isMusic(name)&&!m4aMusic.has(name))||mp3Clips.has(name)?'.mp3':'.m4a';
  try{return new URL('./sfx/'+name+extension,import.meta.url).href}catch{return null}
}
function enqueue(names,urgent=false){
  if(!ctx||typeof fetch!=='function')return;
  for(const name of names){
    if(caches.has(name)||loads.has(name)||(failures.get(name)??0)>Date.now())continue;
    if(requested.has(name)){
      if(!urgent)continue;
      loadOrder.splice(loadOrder.indexOf(name),1);
    }else requested.add(name);
    if(urgent)loadOrder.unshift(name);else loadOrder.push(name);
  }
  pump();
}
function pump(){
  if(!ctx||!foreground())return;
  while(loadOrder.length&&loads.size<3){
    const name=loadOrder.shift(),url=fileURL(name),target=ctx;
    requested.delete(name);
    if(!url)continue;
    const packed=packedClip(url);
    if(packed&&!canExpandClips()){failures.set(name,Infinity);continue}
    loads.add(name);
    fetch(url).then(response=>{
      if(response.ok){
        if(!packed)return response.arrayBuffer();
        return new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
      }
      if(response.status===404||response.status===410)failures.set(name,Infinity);
      throw Error('Audio file is unavailable');
    }).then(data=>new Promise((resolve,reject)=>{
      const decoding=target.decodeAudioData(data,resolve,reject);
      decoding?.then?.(resolve,reject);
    })).then(buffer=>{
      caches.set(name,shapeBuffer(name,buffer,target));failures.delete(name);
      if(isMusic(name)){
        const protectedFiles=[musicFile(musicTrack),musicFile(music?.track||'')];
        const stale=[...caches.keys()].filter(key=>isMusic(key)&&!protectedFiles.includes(key));
        for(const key of stale.slice(0,-1))caches.delete(key);
      }
    }).catch(()=>{
      if(!failures.has(name))failures.set(name,Date.now()+12000);
    }).finally(()=>{loads.delete(name);pump()});
  }
}

function setBus(bus,volume){
  if(!bus||!ctx)return;
  const gain=bus.gain,now=ctx.currentTime;
  gain.cancelScheduledValues(now);gain.setTargetAtTime(volume,now,.045);
}
function removeVoice(set,voice){
  if(!set.delete(voice))return;
  voice.source.onended=null;
  for(const node of [voice.source,voice.gain,voice.pan])node?.disconnect();
}
function stopVoice(set,voice){
  try{voice.source.stop()}catch{}
  removeVoice(set,voice);
}
function holdMusic(fade=false){
  if(!music)return;
  const voice=music,now=ctx.currentTime;
  const loop=voice.end-voice.start;
  positions.set(voice.track,voice.start+(voice.offset-voice.start+now-voice.at)%loop);
  music=null;
  if(!fade){stopVoice(activeMusic,voice);return}
  const gain=voice.gain.gain;
  if(gain.cancelAndHoldAtTime)gain.cancelAndHoldAtTime(now);else gain.cancelScheduledValues(now);
  gain.setTargetAtTime(0,now,.19);
  voice.source.stop(now+.82);
}
function stopOutput(){
  holdMusic();
  for(const voice of activeMusic)stopVoice(activeMusic,voice);
  for(const voice of activeEffects)stopVoice(activeEffects,voice);
  delayedEffects.clear();
}
function createAudio(){
  const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;
  if(!Audio)return;
  try{
    ctx=new Audio();
    const context=ctx;
    effectTime.clear();resumePending=null;retryAt=0;
    master=ctx.createGain();master.gain.value=.79;
    effectBus=ctx.createGain();effectBus.gain.value=effectsEnabled?effectVolume:0;
    musicBus=ctx.createGain();musicBus.gain.value=musicEnabled?musicVolume:0;
    const limiter=ctx.createDynamicsCompressor();
    Object.entries({threshold:-14,knee:11,ratio:4,attack:.004,release:.13}).forEach(([key,value])=>{limiter[key].value=value});
    // A low-pass on the score lets menus and near-death moments sound muffled without touching effects.
    musicFilter=ctx.createBiquadFilter?.()??null;
    if(musicFilter){musicFilter.type='lowpass';musicFilter.Q.value=.5;musicFilter.frequency.value=cutoff(muffle);musicBus.connect(musicFilter);musicFilter.connect(master)}
    else musicBus.connect(master);
    effectBus.connect(master);master.connect(limiter);limiter.connect(ctx.destination);
    ctx.addEventListener?.('statechange',()=>{if(ctx===context&&ctx.state!=='running')stopOutput()});
    if(effectsEnabled)preloadEffects();
    if(musicEnabled)enqueue([musicFile(musicTrack)],true);
  }catch{ctx=null}
}
function preloadEffects(){
  enqueue(['interact1','shore','horn','swing1','hit1','dash','warning','slash','heavy','coin','pickup','swing2','hit2','step1','block','skill','bow-release']);
}
function resumeAudio(gesture=false){
  if(!ctx||!wanted()||!foreground()||ctx.state==='running'||ctx.state==='closed')return;
  const now=performance.now();
  if(!gesture&&(now<retryAt||resumePending&&now-resumePending.at<5000))return;
  retryAt=now+850;
  const target=ctx;
  try{
    const attempt=target.resume(),pending={at:now};resumePending=pending;
    const done=()=>{if(resumePending===pending)resumePending=null};
    attempt?.then?.(done,done);
  }catch{}
}
export function unlockSound(){
  if(!wanted()||!foreground())return;
  if(!ctx||ctx.state==='closed')createAudio();
  resumeAudio(true);pump();
}
export function enableSound(value){
  const enabled=Boolean(value);
  if(effectsEnabled===enabled)return;
  effectsEnabled=enabled;
  if(enabled&&ctx)preloadEffects();
  else if(!enabled){for(const voice of activeEffects)stopVoice(activeEffects,voice);delayedEffects.clear()}
  setBus(effectBus,enabled?effectVolume:0);
}
export function enableMusic(value){
  const enabled=Boolean(value);
  if(musicEnabled===enabled)return;
  musicEnabled=enabled;
  if(!enabled)holdMusic();
  if(enabled&&ctx)enqueue([musicFile(musicTrack)],true);
  setBus(musicBus,enabled?musicVolume:0);
}
const level=value=>Number.isFinite(+value)?Math.max(0,Math.min(1,+value)):1;
// Player mix: 0..1 multipliers on the effect and music buses (toggles still mute).
export function setVolumes({effects=effectVolume,music=musicVolume}={}){
  effectVolume=level(effects);musicVolume=level(music);
  setBus(effectBus,effectsEnabled?effectVolume:0);
  setBus(musicBus,musicEnabled?musicVolume:0);
}
function resumePage(){if(foreground()){retryAt=0;resumeAudio();pump()}}
if(typeof document!=='undefined'){
  document.addEventListener('visibilitychange',()=>hidden()?stopOutput():resumePage());
  for(const type of ['pointerup','touchend','click','keydown'])
    document.addEventListener(type,event=>{if(event.isTrusted)unlockSound()},{capture:true,passive:true});
}
if(typeof window!=='undefined'){
  window.addEventListener('pagehide',()=>{pageAway=true;stopOutput()});
  window.addEventListener('pageshow',()=>{pageAway=false;resumePage()});
  window.addEventListener('focus',resumePage);
}

function desiredVolume(){
  const base=musicLevels[musicTrack];
  if(['battle','battle2','boss','finale'].includes(musicTrack))return base*(.90+.17*musicLevel);
  if(musicScene==='shore'||musicScene==='camp')return base*.82;
  return ['inner','spirit'].includes(musicRegion)&&musicTrack.startsWith('explore')?base*.91:base;
}
export function scoreScene(scene,{region='',intensity=0}={}){
  const next=trackFor(scene,region);
  const level=Number.isFinite(intensity)?Math.max(0,Math.min(1,intensity)):0;
  if(musicScene===scene&&musicRegion===region&&musicLevel===level)return;
  musicScene=scene;musicRegion=region;musicLevel=level;musicTrack=next;
  if(music?.track===next)music.gain.gain.setTargetAtTime(desiredVolume(),ctx.currentTime,.23);
  if(musicEnabled&&ctx&&music?.track!==next)enqueue([musicFile(next)],true);
}
function syncMusic(){
  if(!musicEnabled||music?.track===musicTrack)return;
  const key=musicFile(musicTrack),buffer=caches.get(key);
  if(!buffer){enqueue([key],true);return}
  holdMusic(true);
  const baked=m4aMusic.has(key);
  const at=ctx.currentTime,start=baked?0:Math.min(buffer.duration*.8,musicEdits[key]?.loopStart??.040),end=baked?buffer.duration:Math.max(start+.12,buffer.duration-.048);
  const source=ctx.createBufferSource(),gain=ctx.createGain(),offset=Math.max(start,Math.min(end-.07,positions.get(musicTrack)??start));
  source.buffer=buffer;source.loop=true;source.loopStart=start;source.loopEnd=end;
  source.connect(gain);gain.connect(musicBus);
  gain.gain.value=0;gain.gain.setTargetAtTime(desiredVolume(),at,.22);
  music={source,gain,track:musicTrack,start,end,offset,at};activeMusic.add(music);
  const voice=music;source.onended=()=>removeVoice(activeMusic,voice);
  source.start(at,offset);
}
function duck(force){
  if(!music||!musicEnabled)return;
  const gain=musicBus.gain,now=ctx.currentTime;
  if(gain.cancelAndHoldAtTime)gain.cancelAndHoldAtTime(now);else gain.cancelScheduledValues(now);
  // Dip relative to the player's chosen music level, then return to it.
  gain.setTargetAtTime(musicVolume*(1-.34*force),now,.018);
  gain.setTargetAtTime(musicVolume,now+.11,.17);
}
const cutoff=amount=>20000*Math.pow(650/20000,Math.max(0,Math.min(1,amount)));
// 0 leaves the score open; 1 sounds like it is heard through a closed door.
export function muffleMusic(amount=0){
  const next=Math.max(0,Math.min(1,Number(amount)||0));
  if(Math.abs(next-muffle)<.01)return;
  muffle=next;
  if(musicFilter&&ctx)musicFilter.frequency.setTargetAtTime(cutoff(muffle),ctx.currentTime,.16);
}
export function audioStep(){
  if(!ctx||!foreground()||!wanted())return;
  if(!running()){resumeAudio();return}
  syncMusic();
  const now=performance.now();
  for(const [key,effect] of delayedEffects){
    if(now>effect.until){delayedEffects.delete(key);continue}
    if(playClip(key,...effect.args,false))delayedEffects.delete(key);
  }
}

function playClip(cue,volume=.45,{rate=1,jitter=.035,delay=0,pan=0,priority=1,sampleLength}={},defer=true){
  if(!effectsEnabled||!running())return false;
  const names=clipNames(cue),ready=names.filter(name=>caches.has(name));
  if(ready.length<names.length)enqueue(names,true);
  if(!ready.length){
    if(defer&&priority>=3&&names.length)delayedEffects.set(cue,{until:performance.now()+335,args:[volume,{rate,jitter,delay,pan,priority,sampleLength}]});
    return false;
  }
  if(activeEffects.size>=20){
    const weakest=[...activeEffects].find(voice=>voice.priority<priority);
    if(!weakest)return false;
    stopVoice(activeEffects,weakest);
  }
  let index=Math.floor(Math.random()*ready.length);
  if(ready.length>1&&ready[index]===lastVariant.get(cue))index=(index+1)%ready.length;
  const key=ready[index],buffer=caches.get(key),speed=rate*(1+(Math.random()*2-1)*jitter);
  const lead=Math.min(clipLead[key]||0,(buffer.duration||0)*.5);
  volume*=clipLevel[key]||1;
  lastVariant.set(cue,key);
  const source=ctx.createBufferSource(),gain=ctx.createGain(),start=ctx.currentTime+delay;
  const span=Math.min(buffer.duration-lead,sampleLength??Infinity),end=start+span/speed;
  source.buffer=buffer;source.playbackRate.setValueAtTime(speed,start);
  // A short gain envelope avoids clicks without changing the recorded material.
  gain.gain.setValueAtTime(0,start);gain.gain.linearRampToValueAtTime(volume,start+Math.min(.006,(end-start)*.25));
  if(sampleLength){
    gain.gain.setValueAtTime(volume,end-Math.min(.008,(end-start)*.33));
    gain.gain.linearRampToValueAtTime(0,end);
  }
  source.connect(gain);
  const voice={source,gain,priority};
  if(pan&&ctx.createStereoPanner){voice.pan=ctx.createStereoPanner();voice.pan.pan.value=pan;gain.connect(voice.pan)}
  (voice.pan||gain).connect(effectBus);activeEffects.add(voice);
  source.onended=()=>removeVoice(activeEffects,voice);
  if(sampleLength)source.start(start,lead,span);else source.start(start,lead);
  return true;
}
function throttle(kind,seconds){
  const time=ctx.currentTime;
  if(time-(effectTime.get(kind)??-99)<seconds)return true;
  effectTime.set(kind,time);return false;
}
export function hapticsSupported(){return typeof globalThis.navigator?.vibrate==='function'}
export function setHaptics(value){
  vibrationEnabled=Boolean(value);
  if(!vibrationEnabled&&hapticsSupported())try{navigator.vibrate(0)}catch{}
}
export function tapPulse(){vibrate('press',.12)}
const controlTone={attack:1.32,mobility:1.10,skill1:1.52,skill2:1.42,mount:1.06,potion:1.26,pickup:1.36};
export function controlFeedback(id,{haptic=true}={}){
  if(!Object.hasOwn(controlTone,id))return false;
  if(haptic)tapPulse();
  if(!effectsEnabled||!running()||throttle('press:'+id,.065))return false;
  // A short excerpt of the existing page click acknowledges the finger down.
  // Leave the whole swing, spell or dash clip for the combat event itself.
  return playClip('interact1',.16,{rate:controlTone[id],jitter:0,sampleLength:.045},false);
}
function vibrate(kind,strength){
  if(!vibrationEnabled||!foreground()||!hapticsSupported()||navigator.userActivation?.hasBeenActive===false)return;
  const now=performance.now();
  const pulse=kind==='press'?6:kind==='impact'&&strength>.75?[21,23,14]:kind==='fall'?[14,19,10]:
    kind==='shock'?[13,13,9]:kind==='block'?[7,11,6]:['impact','dash','mount'].includes(kind)?Math.round(9+strength*16):null;
  const override=kind==='impact'&&strength>.78&&strength-lastVibrationStrength>.25;
  const afterPress=lastVibrationKind==='press'&&kind!=='press';
  if(!pulse||(!override&&!afterPress&&now-lastVibration<(kind==='press'?46:strength>.78?47:86)))return;
  try{if(navigator.vibrate(pulse)!==false){lastVibration=now;lastVibrationStrength=strength;lastVibrationKind=kind}}catch{}
}

export function combatFeedback({kind,strength=.41,weight=strength,self=false,pan=0,weapon,attack,role,boss=false}={}){
  const force=Math.max(0,Math.min(1,Math.max(strength,weight)));
  const finisher=attack==='finisher',finisherImpact=finisher&&kind==='impact';
  const heavyImpact=kind==='impact'&&(force>.72||finisher||attack==='heavy');
  vibrate(kind==='parry'||kind==='evade'?'block':kind,heavyImpact?Math.max(.79,force):force);
  if(!effectsEnabled||!running())return;
  const repeat=throttle('combat:'+kind+(self&&kind==='impact'?':hurt':''),kind==='impact'?.063:.10);
  if(repeat&&!heavyImpact)return;
  const stereo=Number.isFinite(pan)?Math.max(-.78,Math.min(.78,pan)):0;
  const play=(key,volume,rate=1,priority=2,delay=0)=>playClip(key,volume,{rate,priority,delay,pan:stereo});
  const weaponRate={sword:1,greatsword:.82,bow:1.13,scales:.94,wand:1.18}[weapon]||1;
  if(kind==='impact'){
    const solid=role==='warden'||role==='balak'||role==='ten_kings';
    const spectral=role==='wisp'||role==='abyss_lantern';
    const pitch=(boss?.88:solid?.91:spectral?1.16:1)*(.82+weaponRate*.2);
    if(!repeat)play(self?'hurt':'hit',self?.61+force*.25:.39+force*.39,self?.98:pitch,3);
    if(!self&&!repeat&&!throttle('combat:contact-tail',.145)){
      if(solid)play('block',.12+.1*force,.83,2,.022);
      else if(spectral)play('vision',.10+force*.055,1.53,2,.025);
      else if(boss&&!heavyImpact)play('heavy',.12+force*.12,.93,2,.018);
    }
    if(heavyImpact&&!throttle('combat:heavy',.085)){
      play('heavy',.19+force*.29,finisherImpact?.84:.89,4,.012);
      duck(finisherImpact?Math.max(.56,force):force);
    }
  }else if(kind==='swing'||kind==='slash'){
    const cast=attack==='cast'||attack==='mounted'&&(weapon==='wand'||weapon==='scales');
    if(self&&finisher){
      play('slash',.39+force*.25,weaponRate*.93,4);
      play('step',.25,weaponRate,2);
    }else{
      play(cast?'skill':weapon==='bow'?'bow-release':kind,cast?.22+force*.28:.32+force*.34,weaponRate,kind==='slash'?4:2);
      if(kind==='slash'&&weapon==='greatsword')play('heavy',.15,.81,2,.025);
    }
  }else if(kind==='charge'){
    play(force>.8?'chargeFull':'charge',.38+force*.28,1+(force%1)*.12,3);
  }else if(kind==='evade'){
    play('dash',.40,1.30,4);play('vision',.24,1.42,3,.028);
  }else if(kind==='parry'){
    play('block',.69,1.10,4);play('slash',.26,1.32,3,.037);duck(.55);
  }else if(kind==='block'){
    play('block',.46+force*.22,self?.90:1.16,4);
  }else if(kind==='skill'){
    if(attack==='utility'){
      const accent={sword:['fire',1.25],greatsword:['block',.77],bow:['dash',1.14],scales:['vision',1.13],wand:['gift',1.34]}[weapon];
      play('skill',.33+force*.17,weaponRate,3);
      if(accent)play(accent[0],.38,accent[1],4,.018);
    }else{
      play(weapon==='bow'?'bow-release':'skill',.49+force*.24,weaponRate,4);
      if(weapon==='bow')play('skill',.25,1.16,3,.025);
    }
  }else if(kind==='warning'||kind==='windup'){
    const rate=attack==='rush'?.76:attack==='bolt'?1.19:attack==='summon'?.88:1;
    play(kind,force>.52?.42:.26,rate,force>.52?3:2);
  }else if(kind==='mount'){
    play('mount',.60,.98,4);play('gallop',.32,.95,3,.077);duck(.46);
  }else{
    play(kind,.35+force*.20,1,['fall','dash'].includes(kind)?3:2);
  }
}
const foregroundCues={
  step:[['step',.19]],run:[['step',.27,1.17]],hoof:[['hoof',.31]],gallop:[['gallop',.34]],open:[['open',.45]],
  coin:[['coin',.39]],pickup:[['pickup',.48]],gift:[['gift',.50]],event:[['event',.49]],travel:[['travel',.43]],
  interact:[['interact',.40]],horn:[['horn',.61]],shore:[['shore',.48]],vision:[['vision',.52]],scribe:[['scribe',.39]],letter:[['letter',.43]],
  buy:[['coin',.35,1.14],['pickup',.22,1.13,.045]],sell:[['coin',.41,.88]],
  campStart:[['fire',.25,.81]],campHit:[['pickup',.27,1.16],['fire',.18,1.04,.04]],campFinish:[['gift',.45,.94]],
  roomClear:[['pickup',.37,.89]],bossClear:[['event',.50,1],['vision',.28,1.04,.13]],
  rareEvent:[['event',.51,.94]],dropRare:[['pickup',.48,1.14]],dropEpic:[['gift',.46,1.10]],
  dropSet:[['event',.41,1.05]],dropLegend:[['event',.51,.87],['vision',.32,1.08,.095]],
  heartbeat:[['heavy',.22,.56],['heavy',.12,.53,.15]],barrel:[['break-wood',.46]],vase:[['break-clay',.42]],
  noMana:[['block',.21,.73]],ultimateReady:[['chargeFull',.42,.87]],
  fall:[['fall',.52]],dash:[['dash',.47]],hit:[['hit',.47]],swing:[['swing',.40]]
};
const essential=new Set(['gift','event','horn','shore','vision','dropRare','dropEpic','dropSet','dropLegend','bossClear','buy','campHit','campFinish','rareEvent','ultimateReady']);
export function sound(type){
  if(!effectsEnabled||!ctx||!foreground()||!Object.hasOwn(foregroundCues,type))return;
  const urgent=essential.has(type);
  if(!running()){
    if(urgent)for(const [cue,volume,rate=1,delay=0] of foregroundCues[type]){
      delayedEffects.set(cue,{until:performance.now()+450,args:[volume,{rate,delay,priority:3}]});
      enqueue(clipNames(cue),true);
    }
    return;
  }
  const interval={step:.12,run:.10,interact:.095,coin:.08,hoof:.095,gallop:.095,noMana:.20}[type]??.07;
  if(throttle(type,interval))return;
  for(const [clip,volume,rate=1,delay=0] of foregroundCues[type])playClip(clip,volume,{rate,delay,priority:urgent?3:1});
  if(type==='bossClear')duck(.65);
}

// The three smith's bells use the existing effects volume and master limiter.
export function ringFairBell(index){
  const pitch=[523.251,659.255,783.991][index];
  if(!pitch||!effectsEnabled||!foreground())return;
  unlockSound();
  if(!ctx?.createOscillator||!effectBus||throttle('fair'+index,.04))return;
  const t=ctx.currentTime;
  for(const [ratio,level,life] of [[1,.162,1.18],[2.008,.066,.54],[3.006,.025,.22],[4.17,.009,.13]]){
    const tone=ctx.createOscillator(),env=ctx.createGain();
    tone.frequency.value=pitch*ratio;
    env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(level,t+.009);
    env.gain.exponentialRampToValueAtTime(.00005,t+life);
    tone.connect(env);env.connect(effectBus);tone.start(t);tone.stop(t+life+.01);
    tone.onended=()=>{tone.disconnect();env.disconnect()};
  }
}

// Two uneven breaths with a low flutter and a softer overtone that can
// still be heard through a small phone speaker. No extra sound download.
export function purr(){
  if(!effectsEnabled||!running()||!effectBus||!ctx.createBuffer||throttle('cat',.7))return;
  const hz=ctx.sampleRate,b=ctx.createBuffer(1,Math.floor(hz*1.62),hz),v=b.getChannelData(0),tau=2*Math.PI;
  let phase=0,flutter=0,breath=0;
  for(let i=0;i<v.length;i++){
    const t=i/hz,k=t<.95?t/.95:(t-.95)/.67;
    phase+=tau*(t<.95?132-17*k:122+15*k)/hz;
    flutter+=tau*(23+1.85*Math.cos(7*t))/hz;
    breath=.9*breath+.10*(Math.random()-.5);
    const env=Math.sin(Math.PI*k)**.64*(.34+.66*(.5+.5*Math.cos(flutter))**2);
    v[i]=env*(.094*Math.sin(phase)+.047*Math.sin(phase*2+.6)+.028*Math.cos(phase*3)+.21*breath);
  }
  const source=ctx.createBufferSource();
  source.buffer=b;source.connect(effectBus);source.onended=()=>source.disconnect();source.start();
}
