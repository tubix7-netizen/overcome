// Recorded music, ambience and effects, with original real-time accents and instrument tones.
const variants={swing:['swing1','swing2','swing3'],hit:['hit1','hit2','hit3'],thud:['thud1','thud2','thud3','thud4'],
  heavy:['heavy1','heavy2','heavy3'],clash:['clash1','clash2','clash3','clash4'],metal:['metal1','metal2'],
  swish:['swish1','swish2','swish3'],whoosh:['whoosh1','whoosh2','whoosh3'],gear:['gear1','gear2','gear3'],
  spell:['spell1','spell2'],beast:['beast1','beast2'],doom:['doom1','doom2'],coin:['coin','coin2'],
  charge:['charge1'],chargeFull:['charge3'],hoof:['hoof1','hoof2'],gallop:['gallop1','gallop2'],interact:['interact1','interact2'],
  'step-dirt':['step-dirt1','step-dirt2','step-dirt3','step-dirt4'],'step-stone':['step-stone1','step-stone2','step-stone3','step-stone4'],
  'step-wood':['step-wood1','step-wood2','step-wood3','step-wood4'],'run-stone':['run-stone1','run-stone2','run-stone3']};
const singleClips=['slash','hurt','warning','windup','dash','skill','block','fire','steam','shock','frost','fall','mount',
  'open','pickup','gift','event','travel','horn','shore','vision','scribe','letter','break-wood','break-clay','bow-release',
  'whisper','victory','fanfare','loss','powerup','chime','book','page','unlock','neigh','woodthud'];
const knownClips=new Set([...Object.values(variants).flat(),...singleClips]);
const mp3Clips=new Set(['bow-release','break-wood','break-clay']);
const locationMusic={menu:'title',writing:'title',letter:'title',vision:'title',ending:'title',
  village:'village',market:'village',camp:'camp',shore:'explore',shrine:'explore',battle:'battle',boss:'boss'};
// Churches alternate between two exploration and two battle scores so seven pilgrimages do not share one loop;
// the inner sanctuaries close with their own boss score.
const exploreAlt=new Set(['smyrna','thyatira','philadelphia','inner','babylon','spirit']);
const battleAlt=new Set(['pergamum','sardis','laodicea','babylon','spirit']);
const finaleRegions=new Set(['inner','babylon','spirit']);
function trackFor(scene,region){
  const base=locationMusic[scene]||locationMusic.menu;
  if(scene==='shrine'&&exploreAlt.has(region))return 'explore2';
  if(base==='battle'&&battleAlt.has(region))return 'battle2';
  if(base==='boss'&&finaleRegions.has(region))return 'finale';
  return base;
}
// Every score is a baked AAC loop: the opening plays once, then [loop start, end) repeats.
// The single-file edition carries shorter, lighter encodes with their own loop points.
const loopStarts={
  web:{title:9.5666,village:12.6781,camp:2.6703,explore:8.6378,explore2:1.1,battle:.9,battle2:.9,boss:5.0852,finale:.9},
  lite:{title:2.2,village:.8,camp:.9,explore:2,explore2:1.1,battle:.9,battle2:.9,boss:.8,finale:.9}};
const liteEdition=()=>Boolean(globalThis.WAO_SFX);
const loopStart=track=>(liteEdition()?loopStarts.lite:loopStarts.web)[track]??0;
// The recordings are loudness-matched, so these mostly set each scene's place in the mix.
const musicLevels={title:.36,village:.45,camp:.40,explore:.40,explore2:.62,battle:.40,battle2:.41,boss:.45,finale:.45};
// A quiet bed of air under each place: birds and wind in the village, crickets and a fire at camp,
// the hearth at home, surf on Patmos, wind through the church ruins and a low drone in the last sanctuaries.
const ambienceLevels={village:.46,camp:.62,home:.6,shore:.55,ruins:.5,dark:.5};
const churchScenes=new Set(['shrine','market','battle','boss']);
function ambienceFor(scene,region){
  if(scene==='village')return 'village';
  if(scene==='camp')return region==='home'?'home':'camp';
  if(scene==='shore')return 'shore';
  if(churchScenes.has(scene))return finaleRegions.has(region)?'dark':'ruins';
  return null;
}
// Reverb sends [stone hall, small room] for each place.
function spaceFor(scene,region){
  if(churchScenes.has(scene))return finaleRegions.has(region)?[.3,0]:[.22,0];
  if(scene==='ending'||scene==='vision')return [.18,0];
  if(scene==='camp')return region==='home'?[0,.17]:[0,.07];
  if(scene==='village'||scene==='shore')return [0,.08];
  return [0,0];
}
// Footsteps follow the ground: packed earth outdoors, floorboards at home, flagstones in the churches.
function groundFor(scene,region){
  if(scene==='camp'&&region==='home')return 'wood';
  return scene==='village'||scene==='shore'||scene==='camp'?'dirt':'stone';
}
const caches=new Map(), requested=new Set(), loads=new Set(), failures=new Map(), loadOrder=[];
const activeEffects=new Set(), activeMusic=new Set(), delayedEffects=new Map(), lastVariant=new Map(), effectTime=new Map();
const positions=new Map(), fadingBeds=new Set();
let ctx, master, effectBus, musicBus, musicFilter, ambienceBus, music, ambience, sends=[];
let muffle=0;
let musicScene='menu', musicRegion='', musicLevel=0, musicTrack='title', ambienceBed=null, space=[0,0];
let effectsEnabled=true,musicEnabled=true,vibrationEnabled=true,pageAway=false;
let effectVolume=1,musicVolume=1;
let retryAt=0,resumePending,lastVibration=-Infinity,lastVibrationStrength=0,lastVibrationKind;
const hidden=()=>typeof document!=='undefined'&&document.hidden;
const foreground=()=>!pageAway&&!hidden();
const wanted=()=>effectsEnabled||musicEnabled;
const running=()=>ctx?.state==='running'&&foreground();
const musicFile=name=>'music-'+name;
const ambienceFile=name=>'amb-'+name;
const isMusic=name=>name.startsWith('music-');
const isAmbience=name=>name.startsWith('amb-');
const clipNames=cue=>variants[cue]||(knownClips.has(cue)?[cue]:[]);
const loaded=cue=>clipNames(cue).some(name=>caches.has(name));

// Silence before the attack in a few clips made them land late (a vase broke half a second before it sounded).
// The peak of hit1 is 180 ms into the recording, heavy3 peaks at 68 ms.
// Keep the last 8–16 ms of lead-in so the body arrives with the synth attack.
const clipLead={'break-clay':.49,'bow-release':.225,travel:.31,'break-wood':.045,open:.04,mount:.045,shore:.06,horn:.03,
  swing1:.039,swing2:.039,swing3:.062,slash:.109,warning:.04,skill:.028,fire:.03,
  interact1:.028,hit1:.165,hit2:.028,hit3:.047,heavy3:.052,block:.006,dash:.059,hurt:.029};
// Loudness matched from measurement: blows now sit above the swing that throws them, and variants agree.
const clipLevel={hit1:1.85,hit2:2.25,hit3:1.5,swing1:1.12,swing2:.92,swing3:.92,interact1:1.12,interact2:.9,
  block:.92,charge1:1.25};
function shapeBuffer(name,buffer){
  // Baked AAC loops: ease the last few milliseconds onto the sample the loop returns to, so the wrap cannot click.
  const from=isMusic(name)?loopStart(name.slice(6)):isAmbience(name)?0:null;
  if(from===null||typeof buffer?.getChannelData!=='function')return buffer;
  const head=Math.min(buffer.length-1,Math.round(from*buffer.sampleRate));
  const span=Math.min(buffer.length>>2,Math.round(.005*buffer.sampleRate));
  for(let c=0;c<buffer.numberOfChannels;c++){
    const data=buffer.getChannelData(c),gap=data[head]-data[buffer.length-1];
    for(let i=1;i<=span;i++)data[buffer.length-span-1+i]+=gap*(i/span);
  }
  return buffer;
}
function fileURL(name){
  if(globalThis.WAO_SFX?.[name])return globalThis.WAO_SFX[name];
  const extension=mp3Clips.has(name)?'.mp3':'.m4a';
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
    loads.add(name);
    fetch(url).then(response=>{
      if(response.ok)return response.arrayBuffer();
      if(response.status===404||response.status===410)failures.set(name,Infinity);
      throw Error('Audio file is unavailable');
    }).then(data=>new Promise((resolve,reject)=>{
      const decoding=target.decodeAudioData(data,resolve,reject);
      decoding?.then?.(resolve,reject);
    })).then(buffer=>{
      caches.set(name,shapeBuffer(name,buffer));failures.delete(name);
      // Long recordings are large once decoded: keep the current and the last one of each kind.
      for(const [kind,keep] of [[isMusic,[musicFile(musicTrack),musicFile(music?.track||'')]],
        [isAmbience,[ambienceFile(ambienceBed||''),ambienceFile(ambience?.bed||'')]]]){
        if(!kind(name))continue;
        const stale=[...caches.keys()].filter(key=>kind(key)&&!keep.includes(key));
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
  const loop=voice.end-voice.start,elapsed=voice.offset+Math.max(0,now-voice.at);
  positions.set(voice.track,elapsed<voice.end?elapsed:voice.start+(elapsed-voice.start)%loop);
  music=null;
  if(!fade){stopVoice(activeMusic,voice);return}
  const gain=voice.gain.gain;
  if(gain.cancelAndHoldAtTime)gain.cancelAndHoldAtTime(now);else gain.cancelScheduledValues(now);
  gain.setTargetAtTime(0,now,.19);
  voice.source.stop(now+.82);
}
function holdAmbience(fade=false){
  const bed=ambience;
  if(!bed)return;
  ambience=null;
  const now=ctx.currentTime,end=now+2.6;
  if(fade){
    const gain=bed.gain.gain;
    if(gain.cancelAndHoldAtTime)gain.cancelAndHoldAtTime(now);else gain.cancelScheduledValues(now);
    gain.setTargetAtTime(0,now,.55);
  }
  fadingBeds.add(bed);
  for(const source of bed.sources)try{fade?source.stop(end):source.stop()}catch{}
  bed.sources[0].onended=()=>{fadingBeds.delete(bed);for(const node of bed.nodes)node.disconnect()};
  if(!fade)bed.sources[0].onended();
}
function stopOutput(){
  holdMusic();holdAmbience();
  for(const bed of [...fadingBeds])bed.sources[0].onended?.();
  for(const voice of activeMusic)stopVoice(activeMusic,voice);
  for(const voice of activeEffects)stopVoice(activeEffects,voice);
  delayedEffects.clear();
}
function createAudio(){
  const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;
  if(!Audio)return;
  try{
    try{ctx=new Audio({latencyHint:'interactive'})}catch{ctx=new Audio()}
    printed.clear();warmIndex=0;
    const context=ctx;
    effectTime.clear();resumePending=null;retryAt=0;
    master=ctx.createGain();master.gain.value=.79;
    effectBus=ctx.createGain();effectBus.gain.value=effectsEnabled?effectVolume:0;
    musicBus=ctx.createGain();musicBus.gain.value=musicEnabled?musicVolume:0;
    ambienceBus=ctx.createGain();ambienceBus.gain.value=effectsEnabled?effectVolume:0;
    const limiter=ctx.createDynamicsCompressor();
    Object.entries({threshold:-14,knee:11,ratio:4,attack:.004,release:.13}).forEach(([key,value])=>{limiter[key].value=value});
    // A low-pass on the score lets menus and near-death moments sound muffled without touching effects.
    musicFilter=ctx.createBiquadFilter?.()??null;
    if(musicFilter){musicFilter.type='lowpass';musicFilter.Q.value=.5;musicFilter.frequency.value=cutoff(muffle);musicBus.connect(musicFilter);musicFilter.connect(master)}
    else musicBus.connect(master);
    effectBus.connect(master);ambienceBus.connect(master);master.connect(limiter);limiter.connect(ctx.destination);
    // Effects ring in the place they happen: a long dark stone hall and a short bright room, blended per scene.
    sends=[];
    if(ctx.createConvolver&&ctx.createBuffer)for(const [seconds,damping,early] of [[2.3,1.25,true],[.5,.6,false]]){
      const reverb=ctx.createConvolver(),send=ctx.createGain(),index=sends.length;
      reverb.buffer=impulse(seconds,damping,early);send.gain.value=space[index];
      effectBus.connect(send);send.connect(reverb);reverb.connect(master);sends.push(send);
    }
    ctx.addEventListener?.('statechange',()=>{if(ctx===context&&ctx.state!=='running')stopOutput()});
    if(effectsEnabled)preloadEffects();
    if(musicEnabled)enqueue([musicFile(musicTrack)],true);
  }catch{ctx=null}
}
// A synthetic impulse: a few early reflections, then decorrelated noise whose top end dies first.
function impulse(seconds,damping,early){
  const rate=ctx.sampleRate,length=Math.max(1,Math.floor(rate*seconds)),buffer=ctx.createBuffer(2,length,rate);
  for(let c=0;c<2;c++){
    const data=buffer.getChannelData(c),delay=Math.floor(rate*(early?.019:.006));
    let seed=c?0x9e3779b9:0x2545f491,lo=0;
    for(let i=delay;i<length;i++){
      seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;
      const t=i/length,noise=(seed>>>0)/2147483648-1;
      lo+=(noise-lo)*Math.max(.04,.9-.86*Math.min(1,t*damping));
      data[i]=lo*Math.exp(-6.9*t);
    }
    if(early)for(const [ms,level] of [[11,.5],[23,.36],[37,.3],[52,.22],[71,.16]])data[Math.floor(rate*(ms+c*3.7)/1000)]+=level*(c?-1:1);
  }
  return buffer;
}
function preloadEffects(){
  enqueue(['interact1','shore','horn','swing1','thud1','hit1','dash','whoosh1','warning','slash','heavy1','clash1','coin','pickup',
    'swing2','thud2','hit2','step-'+groundFor(musicScene,musicRegion)+'1','block','skill','bow-release']);
  if(ambienceBed)enqueue([ambienceFile(ambienceBed)]);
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
  else if(!enabled){for(const voice of activeEffects)stopVoice(activeEffects,voice);delayedEffects.clear();if(ctx)holdAmbience(true)}
  setBus(effectBus,enabled?effectVolume:0);setBus(ambienceBus,enabled?effectVolume:0);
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
  setBus(effectBus,effectsEnabled?effectVolume:0);setBus(ambienceBus,effectsEnabled?effectVolume:0);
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
  const base=musicLevels[musicTrack]??.4;
  if(['battle','battle2','boss','finale'].includes(musicTrack))return base*(.90+.17*musicLevel);
  return musicScene==='shore'||musicScene==='camp'?base*.86:base;
}
// Combat thins the bed so blows stay in front.
const ambienceVolume=()=>(ambienceLevels[ambienceBed]??0)*(musicScene==='battle'||musicScene==='boss'?.62:1);
export function scoreScene(scene,{region='',intensity=0}={}){
  const next=trackFor(scene,region);
  const level=Number.isFinite(intensity)?Math.max(0,Math.min(1,intensity)):0;
  if(musicScene===scene&&musicRegion===region&&musicLevel===level)return;
  musicScene=scene;musicRegion=region;musicLevel=level;musicTrack=next;
  ambienceBed=ambienceFor(scene,region);space=spaceFor(scene,region);
  if(ctx){
    sends.forEach((send,index)=>send.gain.setTargetAtTime(space[index],ctx.currentTime,.35));
    if(ambience?.bed===ambienceBed)ambience.gain.gain.setTargetAtTime(ambienceVolume()*ambience.trim,ctx.currentTime,.5);
    else if(ambienceBed&&effectsEnabled)enqueue([ambienceFile(ambienceBed)]);
  }
  if(music?.track===next)music.gain.gain.setTargetAtTime(desiredVolume(),ctx.currentTime,.23);
  if(musicEnabled&&ctx&&music?.track!==next)enqueue([musicFile(next)],true);
}
function syncMusic(){
  if(!musicEnabled||music?.track===musicTrack)return;
  const key=musicFile(musicTrack),buffer=caches.get(key);
  if(!buffer){enqueue([key],true);return}
  holdMusic(true);
  // The first visit hears the opening; a return picks up where the loop was left.
  const at=ctx.currentTime,end=buffer.duration,start=Math.min(end*.8,loopStart(musicTrack));
  const source=ctx.createBufferSource(),gain=ctx.createGain(),offset=Math.max(0,Math.min(end-.07,positions.get(musicTrack)??0));
  source.buffer=buffer;source.loop=true;source.loopStart=start;source.loopEnd=end;
  source.connect(gain);gain.connect(musicBus);
  gain.gain.value=0;gain.gain.setTargetAtTime(desiredVolume(),at,.22);
  music={source,gain,track:musicTrack,start,end,offset,at};activeMusic.add(music);
  const voice=music;source.onended=()=>removeVoice(activeMusic,voice);
  source.start(at,offset);
}
function syncAmbience(){
  const bed=effectsEnabled&&effectVolume?ambienceBed:null;
  if(ambience?.bed===bed)return;
  const buffer=bed&&caches.get(ambienceFile(bed));
  if(bed&&!buffer){enqueue([ambienceFile(bed)]);return}
  holdAmbience(true);
  if(!bed)return;
  // A mono bed (the lighter offline encode) is heard as two copies half a loop apart, one in each ear.
  const lanes=buffer.numberOfChannels===1&&ctx.createStereoPanner?[[-.72,0],[.72,.5]]:[[0,0]],trim=lanes.length>1?.71:1;
  const at=ctx.currentTime,gain=ctx.createGain(),sources=[],nodes=[gain],length=buffer.duration||1;
  gain.gain.value=0;gain.gain.setTargetAtTime(ambienceVolume()*trim,at,.7);gain.connect(ambienceBus);
  const entry=((variation++*.381966)%1)*length;
  for(const [side,shift] of lanes){
    const source=ctx.createBufferSource();
    source.buffer=buffer;source.loop=true;
    let output=source;
    if(side){output=ctx.createStereoPanner();output.pan.value=side;source.connect(output);nodes.push(output)}
    output.connect(gain);nodes.push(source);sources.push(source);
    source.start(at,(entry+shift*length)%length);
  }
  ambience={bed,gain,sources,nodes,trim};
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
  syncMusic();syncAmbience();
  // Build at most one small sound each frame, normally while in the village.
  if(effectsEnabled&&effectVolume&&warmIndex<warmList.length)printStroke(warmList[warmIndex++]);
  const now=performance.now();
  for(const [key,effect] of delayedEffects){
    if(now>effect.until){delayedEffects.delete(key);continue}
    if(playClip(key,...effect.args,false))delayedEffects.delete(key);
  }
}

// Each line is a tiny score for a single mono buffer. Millisecond onset and
// length, start/end Hz, amplitude, optional attack in ms, optional band noise.
// The initial impulse and the resonance share one voice, even on a crowd hit.
// The low fundamentals have audible upper partials for small phone speakers.
const strokes={
  key:[[0,21,820,450,.62],[0,13,2100,1900,.45,.3,1]],
  // Start of the player's stroke. The recorded swish follows the moving air.
  sword:[[0,70,2850,600,.82,7,1],[1,95,1350,294,.29,6],[0,58,354,203,.24],[22,90,1930,1899,.065,3]],
  greatsword:[[0,79,261,76,.47],[0,115,1230,254,.79,6,1],[4,91,438,114,.28,7],[12,89,2136,617,.5,8,1]],
  bow:[[0,20,2660,1200,.84,.3,1],[0,72,925,361,.50],[2,98,449,390,.31],[8,84,799,783,.16],[12,126,3000,940,.55,12,1]],
  scales:[[0,44,1830,720,.62,.5,1],[0,80,402,755,.46],[7,139,733,760,.21,4],[23,91,1130,1150,.12,5],[8,80,2410,2900,.43,10,1]],
  wand:[[0,57,371,163,.43],[0,34,1570,390,.71,.8,1],[9,120,487,513,.27,5],[51,125,650,677,.17,5],[22,82,1050,730,.34,8,1]],
  // The five contacts are separate from release, so even a distant arrow
  // gives precise feedback when it lands. A miss has no impact sound.
  // A narrow bite, then a short scrape as the edge draws away.
  edge:[[0,9,3390,2340,.69,.2,1],[0,33,740,178,.76],[2,99,243,96,.55],[7,81,2550,380,.77,4,1],[4,112,1427,1393,.12]],
  staff:[[0,9,2650,753,.74,.2,1],[0,24,586,247,.56],[3,93,352,132,.65],[7,77,735,689,.17],[14,69,1159,391,.51,1,1]],
  ember:[[0,11,1530,660,.67,.3,1],[0,57,489,99,.69],[2,146,192,77,.55],[8,134,1687,186,.79,3,1],[31,97,440,211,.23]],
  crystal:[[0,9,3840,2340,.71,.2,1],[0,45,810,241,.65],[2,87,245,108,.47],[4,137,1740,1709,.20],[11,134,2339,2200,.12]],
  plate:[[0,8,3150,1140,.8,.2,1],[0,36,597,160,.49],[1,121,785,772,.32],[5,137,1762,1745,.19],[9,66,2770,908,.39,1,1]],
  cleave:[[0,24,1330,677,.82,.3,1],[0,47,417,111,.73],[2,138,149,63,.72],[17,119,270,144,.27],[5,78,1320,417,.66,2,1]],
  // The shaft contact plays first. The short air release or glassy
  // ricochet tail is reserved for a confirmed continuation of that shot.
  pass:[[0,32,450,137,.72],[1,45,1750,780,.56,.55,1],[12,77,3650,1040,.90,6,1],[23,54,1120,930,.21,2]],
  bank:[[0,21,2650,1240,.67,.28,1],[0,77,1324,1260,.46],[8,54,1910,1888,.35],[15,69,880,515,.45,1,1]],
  shaft:[[0,13,3600,1700,.86,.2,1],[0,28,1170,439,.75],[1,77,389,136,.55],[2,72,826,714,.18],[1,60,1100,500,.57,1,1]],
  spark:[[0,23,3400,1700,.81,.3,1],[0,39,851,180,.66],[3,99,185,91,.56],[7,101,1620,1490,.16],[18,116,899,970,.14]],
  spirit:[[0,34,720,147,.61],[1,114,238,118,.57],[1,25,2100,970,.75,.3,1],[12,98,662,586,.22],[19,79,886,931,.1]],
  hurt:[[0,39,408,94,.65],[0,34,1950,437,.72,.3,1],[4,157,175,60,.52],[24,74,450,148,.44,1,1]],
  // Rare accents have deliberately different silhouettes. A crit ascends,
  // a guard break shatters downward, a perfect dodge passes in two breaths.
  critical:[[0,17,3570,1890,.98,.3,1],[0,22,1220,308,.58],[0,147,1186,1175,.31],[14,171,1759,1763,.17],[31,135,2320,2340,.08]],
  weight:[[0,43,498,121,.65],[0,192,139,54,.72],[29,155,276,117,.43],[2,111,1040,134,.83,2,1]],
  shatter:[[0,47,803,270,.66],[0,132,233,80,.52],[0,65,2670,430,.96,1,1],[4,169,2070,1940,.24],[37,133,1675,1370,.15],[62,102,1120,1019,.19],[82,158,1581,635,.59,4,1]],
  // The blow that fells: a dry crack, then a drop the chest can feel.
  slay:[[0,12,4100,1500,.95,.2,1],[0,58,300,62,.92],[3,120,118,47,.7],[2,64,1500,240,.62,1,1],[46,96,820,240,.24,5,1]],
  defeat:[[0,96,287,104,.44,3],[0,148,1960,170,.86,5,1],[23,161,723,980,.14,7],[39,160,1175,1469,.086,5]],
  victory:[[0,129,284,64,.62],[0,320,138,58,.36],[1,239,1490,265,.9,5,1],[32,370,586,587,.2,14],[75,360,879,880,.15,15],[138,330,1173,1175,.1,14]],
  block:[[0,13,3920,1670,.7,.3,1],[0,35,820,263,.56],[2,73,420,381,.36],[1,115,1446,1411,.18]],
  parry:[[0,13,3960,1590,.99,.4,1],[0,54,995,191,.55],[2,124,270,133,.44],[1,252,889,880,.27],[6,212,2222,2216,.12],[14,283,1313,1320,.18],[14,97,1900,470,.55,6,1]],
  rush:[[0,70,218,83,.48],[0,77,1390,215,.92,5,1],[9,101,472,119,.23,12],[21,110,2320,400,.58,8,1]],
  evade:[[0,135,2640,430,.97,4,1],[2,77,837,302,.32,5],[43,169,455,850,.21,22],[66,149,326,1730,.95,19,1],[88,212,1008,1113,.12,13]],
  // Only the fourth release of the bell technique owns this bronze chime.
  bell:[[0,29,1250,770,.54,.5,1],[1,363,297,294,.33,3],[0,573,590,587,.48,2],[3,452,879,880,.2,4],[6,333,1191,1183,.10,3],[1,219,1542,1544,.14,2]],
  charge:[[0,36,660,470,.34],[0,102,1475,1880,.72,4,1],[2,142,438,440,.28,3],[17,149,875,885,.14,3]]
};
const contacts={sword:'edge',greatsword:'cleave',bow:'shaft',scales:'spark',wand:'spirit'};
// Use the contact captured by the simulation. An arrow, reflected bolt or
// delayed spell may arrive long after the hero began a different action.
const contactForms={slash:'edge',cleave:'cleave',pierce:'shaft',counter:'plate',fire:'ember',frost:'crystal',
  shock:'spark',light:'spark',spirit:'spirit',water:'spirit',familiar:'spirit'};
const printed=new Map(),warmList=Object.keys(strokes);
let warmIndex=0,variation=0;
function printStroke(key){
  if(printed.has(key))return printed.get(key);
  if(!ctx?.createBuffer||!Object.hasOwn(strokes,key))return;
  const layers=strokes[key],rate=24000,ms=rate/1000;
  const length=Math.max(...layers.map(([at,len])=>at+len))*ms;
  const buffer=ctx.createBuffer(1,length,rate);
  if(!buffer?.getChannelData)return;
  const data=buffer.getChannelData(0);
  let rng=13;
  for(const [at,duration,hz,target,level,rise=.48,air] of layers){
    // Frequency settles early. The remaining decay rings at a stable pitch.
    const n=duration*ms,start=at*ms,attack=rise*ms,bend=1-Math.exp(-6/n);
    let phase=0,f=hz,hi=0,lo=0;
    for(let i=1;i<n;i++){
      const k=1-i/n,env=Math.min(1,i/attack)*k*k*k;
      f+=(target-f)*bend;
      let v;
      if(air){
        rng=(Math.imul(1664525,rng)+1013904223)>>>0;
        // Sweep a soft band of noise, with no piercing white-noise tail.
        const c=Math.min(.96,f*7/rate);
        hi+=((rng/2147483648-1)-hi)*c;
        lo+=(hi-lo)*(c*.27);
        v=(hi-lo)*1.45;
      }else{
        phase+=f*(Math.PI*2/rate);
        v=Math.sin(phase);
      }
      data[start+i]+=level*v*env;
    }
  }
  let peak=.1;
  for(let i=0;i<length;i++)peak=Math.max(peak,Math.abs(data[i]));
  for(let i=0;i<length;i++)data[i]*=.93/peak;
  printed.set(key,buffer);
  return buffer;
}
function playStroke(key,volume,priority,pan=0,rate=1,delay=0){
  if(!effectsEnabled||!effectVolume||!running())return false;
  const buffer=printStroke(key);
  if(!buffer)return false;
  // Keep pitch variation out of the simulation's random stream.
  const wobble=((variation++*7)%13-6)*.004;
  return routeEffect(buffer,volume,{rate:rate*(1+wobble),pan,delay,priority,attack:.0002});
}

function playClip(cue,volume=.45,{rate=1,jitter=.035,delay=0,pan=0,priority=1,sampleLength}={},defer=true){
  if(!effectsEnabled||!running())return false;
  const names=clipNames(cue),ready=names.filter(name=>caches.has(name));
  if(ready.length<names.length)enqueue(names,true);
  if(!ready.length){
    if(defer&&priority>=3&&names.length)delayedEffects.set(cue,{until:performance.now()+335,args:[volume,{rate,jitter,delay,pan,priority,sampleLength}]});
    return false;
  }
  let index=Math.floor(Math.random()*ready.length);
  if(ready.length>1&&ready[index]===lastVariant.get(cue))index=(index+1)%ready.length;
  const key=ready[index],buffer=caches.get(key),speed=rate*(1+(Math.random()*2-1)*jitter);
  const lead=Math.min(clipLead[key]||0,(buffer.duration||0)*.5);
  volume*=clipLevel[key]||1;
  lastVariant.set(cue,key);
  return routeEffect(buffer,volume,{rate:speed,lead,delay,pan,priority,sampleLength});
}
// Both recorded and procedural effects obey the same cap and mute controls.
// Evict the least important voice first, then the oldest of equal priority.
function routeEffect(buffer,volume,{rate:speed,lead=0,delay=0,pan=0,priority,sampleLength,attack=.004}){
  if(activeEffects.size>=20){
    let weakest;
    for(const voice of activeEffects)if(voice.priority<priority&&(!weakest||voice.priority<weakest.priority))weakest=voice;
    if(!weakest)return false;
    stopVoice(activeEffects,weakest);
  }
  const source=ctx.createBufferSource(),gain=ctx.createGain(),start=ctx.currentTime+delay;
  const span=Math.min(buffer.duration-lead,sampleLength??Infinity),end=start+span/speed;
  source.buffer=buffer;source.playbackRate.setValueAtTime(speed,start);
  // Synthesized signals already include their sub-millisecond attack.
  gain.gain.setValueAtTime(0,start);gain.gain.linearRampToValueAtTime(volume,start+Math.min(attack,(end-start)*.25));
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
  if(!effectsEnabled||!effectVolume||!running()||throttle('press:'+id,.065))return false;
  // A short key tap acknowledges a press while recordings are still loading.
  return playStroke('key',.13,2,0,controlTone[id]*.78)||playClip('interact1',.14,{rate:controlTone[id],jitter:0,sampleLength:.045},false);
}
function vibrate(kind,strength){
  if(!vibrationEnabled||!foreground()||!hapticsSupported()||navigator.userActivation?.hasBeenActive===false)return;
  const now=performance.now();
  const pulse=kind==='press'?6:kind==='critical'?[15,15,10]:kind==='parry'?[9,13,15]:
    kind==='evade'?[5,21,7]:kind==='shatter'?[18,12,9,12,5]:kind==='impact'&&strength>.75?[21,23,14]:kind==='fall'?[14,19,10]:
    kind==='shock'?[13,13,9]:kind==='block'?[7,11,6]:['impact','dash','mount'].includes(kind)?Math.round(9+strength*16):null;
  const override=kind==='impact'&&strength>.78&&strength-lastVibrationStrength>.25||
    ['evade','parry','shatter'].includes(kind)&&lastVibrationKind!==kind;
  const afterPress=lastVibrationKind==='press'&&kind!=='press'||
    lastVibrationKind==='dash'&&(kind==='impact'||kind==='critical');
  if(!pulse||(!override&&!afterPress&&now-lastVibration<(kind==='press'?46:strength>.78?47:86)))return;
  try{if(navigator.vibrate(pulse)!==false){lastVibration=now;lastVibrationStrength=strength;lastVibrationKind=kind}}catch{}
}

// Enemies whose last breath is a voice: beasts roar, spirits whisper as they leave.
const beastRoles=new Set(['dragon','serpent']);
const spiritRoles=new Set(['wisp','shade','sin','abyss_lantern','fallen_angel']);
export function combatFeedback({kind,strength=.41,weight=strength,self=false,pan=0,weapon,attack,role,boss=false,
  critical=false,tick=false,hurt=false,bell=false,passIndex=0,hitKind,hitForm,passive=false,guarded=false,killed=false,chain=0}={}){
  const force=level(Math.max(strength,weight));
  const impact=kind==='impact',finisher=attack==='finisher';
  // Ground effects, weapon releases and body collisions have no hitKind.
  // They must not claim a weapon's pulse or mask the next player contact.
  const assist=passive||hitKind==='companion';
  const ground=impact&&!hurt&&!hitKind&&(self||role||weapon);
  const primary=impact&&!tick&&!assist&&!ground;
  const heavy=primary&&(force>.72||finisher||attack==='heavy');
  const accent=primary&&critical;
  if((!impact||primary)&&kind!=='arrowExit')vibrate(accent?'critical':kind,heavy?Math.max(.79,force):force);
  if(!effectsEnabled||!effectVolume||!running())return;
  const lane=impact?(tick?'tick':hurt?'hurt':assist?'assist':ground?'slam':'impact'):
    kind==='defeat'&&boss?'victory':self?'player:'+kind:kind;
  const repeat=throttle('combat:'+lane,tick?.14:assist?.11:impact?.046:kind==='arrowExit'?.052:kind==='defeat'?.112:.092);
  if(repeat&&!heavy&&!accent)return;
  const stereo=Number.isFinite(pan)?Math.max(-.78,Math.min(.78,pan)):0;
  // Never replay a missed combat sound after a download finishes. Caching
  // warms in the background while the synthesized leading edge plays now.
  const play=(key,volume,rate=1,priority=2,delay=0,sampleLength)=>
    playClip(key,volume,{rate,priority,delay,pan:stereo,sampleLength},false);
  const stamp=(id,volume,rate=1,priority=3,delay=0)=>playStroke(id,volume,priority,stereo,rate,delay);
  if(kind==='arrowExit'){
    const bank=attack==='bank';
    stamp(bank?'bank':'pass',.27+.12*force,1+.065*Math.min(3,passIndex),3,bank?.008:.026);
    return;
  }
  // Once the recorded layer is in memory the synthesized accent steps back and only sharpens the front.
  const blend=cue=>loaded(cue)?.55:1;
  const weaponRate={sword:1,greatsword:.82,bow:1.13,scales:.94,wand:1.18}[weapon]||1;
  const family=Object.hasOwn(contacts,weapon)?weapon:'sword';
  const magic=weapon==='wand'||weapon==='scales';
  if(impact){
    if(ground){
      stamp('rush',.16+.11*force,self?.94:.72,2);
      return;
    }
    const solid=role==='warden'||role==='balak'||role==='ten_kings';
    const spectral=spiritRoles.has(role);
    const material=boss?.88:solid?.91:spectral?1.10:1;
    const form=hitForm==='force'&&(weapon==='wand'||weapon==='bow')?'staff':contactForms[hitForm]||contacts[family];
    if(tick||assist){
      stamp(form,tick?.12:.21,material*(tick?1.16:1.04),tick?1:2);
      return;
    }
    if(!repeat&&hurt){
      stamp('hurt',(.53+force*.23)*blend('hurt'),material,6);
      play('hurt',.48+force*.15,.98,3,0,.4);
      play('thud',.30+force*.2,.84,3,.004);
    }else if(!repeat){
      // Contact is one immediate, dry attack and one short body layer.
      // Short tails leave the next hit audible on a fast or piercing shot.
      const sharp=form==='edge'||form==='shaft';
      const body=sharp?'hit':'thud';
      stamp(form,(.45+force*.19)*(loaded(body)?.83:1),material,5);
      if(!heavy){
        if(sharp)play(body,.14+force*.08,material*(form==='shaft'?1.16:1),3,0,form==='shaft'?.089:.125);
        else play(body,.23+force*.13,material*(form==='cleave'?.89:1.03),3,0,.18);
      }
      if(!throttle('combat:contact-tail',.13)){
        if((solid||guarded)&&form!=='plate')stamp('plate',.18+.07*force,material,3,.005);
        else if(spectral&&form!=='spirit')stamp('spirit',.13,1.35,2,.018);
        else if(boss&&!heavy)stamp('weight',.20,.98,2,.013);
      }
    }
    if(heavy&&!throttle('combat:heavy',.10)){
      stamp('weight',(.30+force*.16)*blend('heavy'),finisher?.88:.96,4,.004);
      play('heavy',.29+force*.18,finisher?.88:.97,4,.002,.26);
      if(!throttle('combat:duck',.22))duck(finisher?Math.max(.61,force):force*.76);
    }
    // Each foe in one unbroken chain falls a half-step higher than the last.
    if(killed&&primary&&!boss&&!throttle('combat:slay',.07))
      stamp('slay',.40+force*.16,(heavy?.84:1)*Math.pow(2,Math.min(10,Math.max(0,chain))/24),5,.003);
    if(accent&&!throttle('combat:critical',.135)){
      stamp('critical',.41,1,5,.006);
      play('clash',.13,1.34,3,.012,.35);
    }
  }else if(kind==='swing'||kind==='slash'){
    const cast=attack==='cast'||attack==='mounted'&&magic;
    if(self)stamp(family,(.26+force*.17)*(loaded('swing')?.7:1),finisher?.89:1);
    if(self&&bell)stamp('bell',.33,1,5,.009);
    if(self&&finisher){
      play('slash',.19+force*.11,weaponRate*.97,3,0,.195);
      play('swish',.22+force*.12,weaponRate*.9,3,.006);
      play('step-'+groundFor(musicScene,musicRegion),.2,weaponRate,2);
    }else{
      play(cast?'skill':weapon==='bow'?'bow-release':kind,cast?.16+force*.13:self?.22+force*.14:.29+force*.24,
        weaponRate,kind==='slash'?4:2,0,cast?.34:self?.20:.39);
      if(cast&&self)play('spell',.1+force*.08,weaponRate*1.06,2,.01,.9);
      if(kind==='slash'&&weapon==='greatsword')play('swish',.18,.84,2);
    }
  }else if(kind==='charge'){
    stamp('charge',.24+force*.12,force>.8?1.5:force>.5?1.25:1);
    play(force>.8?'chargeFull':'charge',.30+force*.19,1+(force%1)*.12,3,0,force>.8?.58:.32);
  }else if(kind==='dash'){
    if(self){stamp('rush',.43*blend('whoosh'));play('gear',.2,1.05,2,.01)}
    play('whoosh',self?.42:.28,self?1:.86,3);
    play('dash',self?.22:.18,self?1.16:.91,2,.01);
  }else if(kind==='evade'){
    stamp('evade',.58*blend('whoosh'),1,6);play('whoosh',.46,1.12,4);play('gear',.22,1.1,3,.02);play('dash',.2,1.30,3,.03);duck(.38);
  }else if(kind==='parry'){
    // Steel meets steel: a bright ring with the blade grinding off.
    stamp('parry',.63*blend('clash'),1,6);play('clash',.55,1.04,5);play('slash',.13,1.32,3,.037,.28);duck(.55);
  }else if(kind==='block'){
    stamp('block',(.21+force*.24)*blend('clash'),self?.90:1.13);
    play('clash',.26+force*.2,self?.9:1.12,4,0,.5);
    play('thud',.12+force*.1,.8,2,.004);
  }else if(kind==='defeat'){
    stamp(boss?'victory':'defeat',boss?.63:.26,1,boss?6:2,.026);
    if(boss){play('doom',.5,.92,6,.02);duck(.87)}
    else if(beastRoles.has(role))play('beast',.34,1.08,3,.03,1.6);
    else if(spiritRoles.has(role))play('whisper',.2,1.12,2,.02,1.5);
    else play('swish',.16,.72,2,.03);
  }else if(kind==='shatter'){
    stamp('shatter',.57,1,6);play('frost',.23,.93,3,.036,.33);play('clash',.2,.86,3,.01,.4);duck(.52);
  }else if(kind==='skill'){
    if(self)stamp(family,.37,attack==='utility'?1.18:.84,4);
    if(attack==='utility'){
      const accent={sword:['fire',1.25],greatsword:['block',.77],bow:['dash',1.14],scales:['vision',1.13],wand:['gift',1.34]}[weapon];
      play('skill',.31+force*.17,weaponRate,3);
      if(accent)play(accent[0],.33,accent[1],4,.018);
    }else{
      play(weapon==='bow'?'bow-release':'skill',.46+force*.21,weaponRate,4);
      if(weapon==='bow')play('skill',.25,1.16,3,.025);
      else if(magic)play('spell',.16+force*.1,weaponRate,3,.015,1);
    }
  }else if(kind==='warning'||kind==='windup'){
    const rate=attack==='rush'?.76:attack==='bolt'?1.19:attack==='summon'?.88:1;
    play(kind,force>.52?.42:.26,rate,force>.52?4:2);
    // A boss gathering a great blow is felt in the floor first.
    if(boss&&force>.52&&!throttle('combat:doom',2.4))play('doom',.26,1.08,3,.01,1.6);
  }else if(kind==='mount'){
    play('mount',.60,.98,4);play('gallop',.32,.95,3,.077);
    if(!throttle('combat:neigh',9))play('neigh',.26,1,3,.2);
    duck(.46);
  }else if(kind==='fall'){
    play('fall',.35+force*.20,1,3);play('thud',.2+force*.12,.7,2,.05);
  }else{
    play(kind,.35+force*.20,1,2);
  }
}
const foregroundCues={
  step:[['step',.27]],run:[['step',.36]],hoof:[['hoof',.31]],gallop:[['gallop',.34]],open:[['open',.45]],
  chest:[['unlock',.36],['open',.34,.94,.2]],
  coin:[['coin',.39]],pickup:[['pickup',.48]],gift:[['gift',.50]],event:[['event',.49]],travel:[['travel',.43]],
  interact:[['interact',.40]],horn:[['horn',.61]],shore:[['shore',.48]],vision:[['vision',.52]],
  scribe:[['scribe',.39],['page',.2,1,.08]],letter:[['letter',.43],['book',.28,1,.03]],
  buy:[['coin',.35,1.14],['pickup',.22,1.13,.045]],sell:[['coin',.41,.88]],
  campStart:[['fire',.25,.81]],campHit:[['pickup',.27,1.16],['fire',.18,1.04,.04]],campFinish:[['gift',.45,.94]],
  roomClear:[['fanfare',.3],['pickup',.2,.89,.05]],bossClear:[['victory',.56,1],['event',.24,1,.05]],
  rareEvent:[['event',.51,.94],['chime',.2,1,.06]],dropRare:[['pickup',.48,1.14]],dropEpic:[['gift',.46,1.10],['chime',.14,1.08,.04]],
  dropSet:[['event',.41,1.05],['chime',.18,1,.05]],dropLegend:[['event',.46,.87],['chime',.3,1,.04],['vision',.24,1.08,.095]],
  heartbeat:[['thud',.30,.6],['thud',.19,.56,.15]],barrel:[['break-wood',.46],['woodthud',.26,1.05]],vase:[['break-clay',.42]],
  noMana:[['block',.21,.73]],ultimateReady:[['powerup',.34],['chargeFull',.2,.87,.02]],
  fallen:[['loss',.5]],
  fall:[['fall',.52]],dash:[['dash',.47]],hit:[['hit',.47]],swing:[['swing',.40]]
};
const essential=new Set(['gift','event','horn','shore','vision','dropRare','dropEpic','dropSet','dropLegend','bossClear','buy','campHit','campFinish','rareEvent','ultimateReady','chest','fallen']);
// Walking and running pick the recording for the ground underfoot.
function footing(clip,run){
  if(clip!=='step')return [clip,1];
  const ground=groundFor(musicScene,musicRegion);
  return run&&ground==='stone'?['run-stone',1]:['step-'+ground,run?1.08:1];
}
export function sound(type){
  if(!effectsEnabled||!ctx||!foreground()||!Object.hasOwn(foregroundCues,type))return;
  const urgent=essential.has(type),run=type==='run';
  if(!running()){
    if(urgent)for(const [cue,volume,rate=1,delay=0] of foregroundCues[type]){
      delayedEffects.set(cue,{until:performance.now()+450,args:[volume,{rate,delay,priority:3}]});
      enqueue(clipNames(cue),true);
    }
    return;
  }
  const interval={step:.12,run:.10,interact:.095,coin:.08,hoof:.095,gallop:.095,noMana:.20}[type]??.07;
  if(throttle(type,interval))return;
  for(const [cue,volume,rate=1,delay=0] of foregroundCues[type]){
    const [clip,stride]=footing(cue,run);
    playClip(clip,volume,{rate:rate*stride,delay,priority:urgent?3:1});
  }
  if(type==='bossClear')duck(.75);
  if(type==='fallen')duck(.8);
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

// 새 노래: each song keeps its own small tune in one shared pentatonic scale,
// so verses that overlap still agree. A refrain is sung as a full chord.
const scale=[293.665,329.628,391.995,440,493.883,587.33,659.255,783.991,880,987.767];
const tunes={lance:[0,2,4,5],ring:[0,3,5,3],pillar:[0,0,3,5],blade:[4,2,4,6],star:[7,6,5,3],wave:[0,2,3,5],chain:[4,6,4,7],
  dove:[5,6,7,5],gale:[2,3,4,3],horn:[0,3,4,5],wing:[3,5,6,5],vine:[0,2,3,2]};
const voices={fire:['triangle',[1,.5]],frost:['sine',[1,.42,2.01,.20,3.01,.08]],storm:['square',[1,.16]],light:['sine',[1,.5,2,.18]],
  spirit:['sine',[1,.46,1.5,.14]],wind:['triangle',[1,.40,2,.10]]};
export function singNote({index=0,form='lance',hue='light',grand=false,stage=0,step=1}={}){
  if(!effectsEnabled||!running()||!effectBus||!ctx.createOscillator||throttle('song'+index,.07))return;
  const tune=tunes[form]||tunes.lance,at=tune[(step-1)%tune.length],[wave,parts]=voices[hue]||voices.light,t=ctx.currentTime;
  const line=grand?[at,at+2,Math.min(9,at+4),Math.min(9,at+5)]:stage>=1?[at,Math.min(9,at+2)]:[at];
  line.forEach((note,i)=>{
    const from=t+i*(grand?.055:.085),life=grand?1.15:.42+.08*stage;
    for(let k=0;k<parts.length;k+=2){
      const tone=ctx.createOscillator(),env=ctx.createGain(),level=.105*parts[k+1]*(grand?1.15:1)/(1+i*.35);
      tone.type=wave;tone.frequency.value=scale[note]*parts[k];
      env.gain.setValueAtTime(0,from);env.gain.linearRampToValueAtTime(level,from+.012);env.gain.exponentialRampToValueAtTime(.00005,from+life);
      tone.connect(env);env.connect(effectBus);tone.start(from);tone.stop(from+life+.02);
      tone.onended=()=>{tone.disconnect();env.disconnect()};
    }
  });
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
