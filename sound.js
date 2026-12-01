// The score and Foley are original and rendered locally with Web Audio.
let ctx=null, master=null, effectBus=null, musicBus=null;
let effectsEnabled=true, musicEnabled=true, vibrationEnabled=true;
let scene='menu', beat=0, nextBeat=0, lastVibration=-Infinity, lastVibrationStrength=0;
let bowed=null, wind=null;
let pageAway=false, observedState='', retryAt=0, resumePending=null;
let audioTime=-1, audioTickAt=0, pendingCue=null;
const live=new Set(), effectTime=new Map(), samples=new Map();
const musicGain=.82;
const midi=n=>440*Math.pow(2,(n-69)/12);
const hidden=()=>typeof document!=='undefined'&&document.hidden;
const foreground=()=>!pageAway&&!hidden();
const outputWanted=()=>effectsEnabled||musicEnabled;
const active=(lane='effect')=>ctx&&master&&ctx.state==='running'&&foreground()&&(lane==='score'?musicEnabled:effectsEnabled);
const scores={
  menu:{step:.39,chords:[[45,52,57,60],[41,48,53,57],[48,55,60,64],[43,50,55,62]], melody:[[69,67,64],[65,64,60],[67,64,62],[62,64,67]]},
  village:{step:.34,chords:[[48,55,60,64],[45,52,57,60],[41,48,53,57],[43,50,55,59]],melody:[[67,69,72],[69,67,64],[65,67,69],[62,65,67]]},
  shrine:{step:.43,chords:[[38,45,50,53],[46,53,58,62],[41,48,53,57],[43,50,55,58]],melody:[[62,65,69],[70,69,65],[65,67,72],[70,67,65]]},
  shore:{step:.47,chords:[[38,45,50,53],[38,45,50,57],[46,53,58,62],[48,55,60,64]],melody:[[62,65,69],[69,67,65],[65,62,58],[60,62,64]]},
  vision:{step:.42,chords:[[50,57,62,65],[46,53,58,62],[43,50,55,62],[48,55,60,64]],melody:[[69,74,77],[77,74,70],[71,67,62],[64,67,72]]},
  writing:{step:.43,chords:[[45,52,57,60],[48,55,60,64],[43,50,55,59],[45,52,57,62]],melody:[[60,64,67],[67,64,60],[62,65,67],[69,67,62]]},
  letter:{step:.40,chords:[[41,48,53,57],[48,55,60,64],[45,52,57,60],[43,50,55,59]],melody:[[65,69,72],[72,67,64],[64,67,69],[67,65,62]]},
  ending:{step:.41,chords:[[48,55,60,64],[43,50,55,59],[45,52,57,60],[41,48,53,57]],melody:[[67,72,76],[74,71,67],[69,72,76],[77,76,72]]},
  battle:{step:.238,chords:[[38,45,50,53],[46,53,58,62],[48,55,60,64],[43,50,55,58]],melody:[[62,65,69],[65,62,58],[60,64,67],[67,65,62]]},
  boss:{step:.205,chords:[[38,45,50,53],[37,44,49,52],[46,53,58,62],[45,52,57,61]],melody:[[62,65,69],[61,64,68],[70,65,62],[61,64,69]]}
};

function finish(voice){
  if(!live.delete(voice))return;
  voice.source.onended=null;
  for(const node of [voice.source,voice.env,voice.filter,voice.pan])try{node?.disconnect()}catch{}
}
function stop(voice){try{voice.source.stop()}catch{}finish(voice)}
function silence(lane){for(const voice of live)if(!lane||voice.lane===lane)stop(voice)}
function releaseScore(){
  const now=ctx?.currentTime||0;
  for(const voice of live){
    if(voice.lane!=='score')continue;
    const gain=voice.env.gain;
    if(voice.start>now||!gain.cancelAndHoldAtTime){stop(voice);continue}
    try{
      gain.cancelAndHoldAtTime(now);gain.setTargetAtTime(.00005,now,.08);
      voice.source.stop(now+.36);
    }catch{stop(voice)}
  }
}
function restart(){beat=0;nextBeat=ctx?ctx.currentTime+.038:0}
function refresh(bus,enabled,gain){
  if(bus&&ctx)try{
    bus.gain.cancelScheduledValues(ctx.currentTime);
    bus.gain.setTargetAtTime(enabled?gain:0,ctx.currentTime,.045);
  }catch{}
}
export function enableSound(value){
  effectsEnabled=!!value;
  if(!effectsEnabled){pendingCue=null;silence('effect')}
  refresh(effectBus,effectsEnabled,1);
}
export function enableMusic(value){
  const next=!!value;
  if(musicEnabled===next)return;
  musicEnabled=next;
  if(!musicEnabled)silence('score');
  refresh(musicBus,musicEnabled,musicGain);
  restart();
}
function discardContext(){
  const old=ctx;
  ctx=master=effectBus=musicBus=bowed=wind=null;
  observedState='';audioTime=-1;retryAt=0;resumePending=null;
  silence();samples.clear();effectTime.clear();
  try{old?.close()?.catch?.(()=>{})}catch{}
}
function makeContext(){
  const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;
  if(!Audio)return;
  discardContext();
  try{
    ctx=new Audio();
    master=ctx.createGain();master.gain.value=.76;
    effectBus=ctx.createGain();effectBus.gain.value=effectsEnabled?1:0;effectBus.connect(master);
    musicBus=ctx.createGain();musicBus.gain.value=musicEnabled?musicGain:0;musicBus.connect(master);
    const limiter=ctx.createDynamicsCompressor();
    limiter.threshold.value=-16;limiter.knee.value=12;limiter.ratio.value=4;limiter.attack.value=.004;limiter.release.value=.13;
    master.connect(limiter);limiter.connect(ctx.destination);
    if(ctx.createConvolver)try{
      const room=ctx.createConvolver(),returnGain=ctx.createGain();
      room.buffer=renderBuffer(.74,random=>t=>random()*Math.sin(Math.min(1,t*56)*Math.PI/2)*Math.exp(-t*9),ctx.sampleRate);
      returnGain.gain.value=.19;musicBus.connect(room);room.connect(returnGain);returnGain.connect(master);
    }catch{/* The dry mix can play without room reverberation. */}
    const imag=new Float32Array([0,1,.22,.15,.058,.026,.012]);
    bowed=ctx.createPeriodicWave(new Float32Array(imag.length),imag);
    wind=renderBuffer(1.6,random=>()=>random());
    ctx.addEventListener?.('statechange',contextChanged);
    contextChanged();
  }catch{discardContext()}
}
function contextChanged(event){
  if(!ctx||(event&&event.target!==ctx)||ctx.state===observedState)return;
  observedState=ctx.state;
  audioTime=-1;resumePending=null;
  if(observedState==='running'){
    restart();
    effectTime.clear();
    const cue=pendingCue;pendingCue=null;
    if(cue&&cue.expires>performance.now())sound(cue.type);
  }else{
    silence();
    retryAt=0;
  }
}
function requestResume(fromGesture=false){
  if(!ctx||!outputWanted()||!foreground()||!['suspended','interrupted'].includes(ctx.state))return;
  const now=performance.now();
  if(!fromGesture&&(now<retryAt||(resumePending&&now-resumePending.at<5000)))return;
  retryAt=now+950;
  // Some WebKit interruptions reject or leave an older resume request pending.
  // A fresh trusted gesture must have an opportunity to call resume again.
  const target=ctx;
  try{
    const attempt={at:now};
    const resumed=target.resume();
    if(resumed?.then){
      resumePending=attempt;
      const settled=()=>{
        if(resumePending===attempt)resumePending=null;
        if(ctx===target)contextChanged();
      };
      resumed.then(settled,settled);
    }
  }catch{}
}
export function unlockSound(){
  if(!outputWanted()||!foreground())return;
  const stalled=ctx?.state==='running'&&audioTime===ctx.currentTime&&performance.now()-audioTickAt>1600;
  if(!ctx||ctx.state==='closed'||stalled)makeContext();
  requestResume(true);
}
function losePage(){
  pendingCue=null;resumePending=null;audioTime=-1;
  silence();restart();
  // Browsers suspend background audio themselves. Avoid competing suspend/resume
  // calls when the user switches tabs or the OS interrupts playback.
}
function restorePage(){
  if(!foreground())return;
  audioTime=-1;retryAt=0;
  contextChanged();
  requestResume();
}
if(typeof document!=='undefined'){
  document.addEventListener('visibilitychange',()=>hidden()?losePage():restorePage());
  for(const name of ['pointerup','touchend','click','keydown'])
    document.addEventListener(name,event=>{if(event.isTrusted)unlockSound()},{capture:true,passive:true});
}
if(typeof window!=='undefined'){
  window.addEventListener('pagehide',()=>{pageAway=true;losePage()});
  window.addEventListener('pageshow',()=>{pageAway=false;restorePage()});
  window.addEventListener('focus',restorePage);
}

function admit(lane,priority){
  const budget=lane==='score'?17:19;
  let count=0,quietest;
  for(const voice of live)if(voice.lane===lane){
    count++;
    if(voice.priority<priority&&(!quietest||voice.priority<quietest.priority))quietest=voice;
  }
  if(count<budget)return true;
  if(!quietest)return false;
  stop(quietest);
  return true;
}
function play(build,duration,volume,{delay=0,attack=.008,release=duration*.45,lane='effect',priority=1,pan=0}={}){
  if(!active(lane)||!admit(lane,priority))return;
  let voice;
  try{
    const start=ctx.currentTime+Math.max(0,delay),end=start+duration;
    const {source,filter,offset=0}=build(start,end),env=ctx.createGain();
    voice={source,env,filter,lane,priority,start};live.add(voice);source.onended=()=>finish(voice);
    env.gain.setValueAtTime(.00005,start);
    env.gain.exponentialRampToValueAtTime(Math.max(.0001,volume),start+Math.min(attack,duration*.30));
    env.gain.setValueAtTime(Math.max(.0001,volume),end-Math.min(release,duration*.66));
    env.gain.exponentialRampToValueAtTime(.00005,end);
    if(filter){source.connect(filter);filter.connect(env)}else source.connect(env);
    if(pan&&ctx.createStereoPanner){
      voice.pan=ctx.createStereoPanner();voice.pan.pan.value=pan;env.connect(voice.pan);
    }
    (voice.pan||env).connect(lane==='score'?musicBus:effectBus);
    source.start(start,offset);source.stop(end+.013);
  }catch{if(voice)finish(voice)}
}
function tone(hz,duration,volume,shape,to=hz,options={}){
  play((start,end)=>{
    const source=ctx.createOscillator();
    if(shape==='bow')source.setPeriodicWave(bowed);
    else source.type=shape;
    source.frequency.setValueAtTime(hz,start);
    if(to!==hz)source.frequency.exponentialRampToValueAtTime(to,end);
    return {source};
  },duration,volume,options);
}
function texture(duration,volume,from,to,options={}){
  play((start,end)=>{
    const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter();source.buffer=wind;
    filter.type='bandpass';filter.Q.value=.65;
    filter.frequency.setValueAtTime(from,start);filter.frequency.exponentialRampToValueAtTime(to,end);
    return {source,filter,offset:Math.abs(Math.sin(start*37.85))*.32};
  },duration,volume,options);
}
function renderBuffer(seconds,build,rate=24000){
  const length=Math.ceil(seconds*rate),buffer=ctx.createBuffer(1,length,rate);
  const data=buffer.getChannelData(0);let seed=92348;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1};
  const render=build(random,rate);
  for(let i=0;i<length;i++)data[i]=render(i/rate);
  return buffer;
}
// Cached samples retain the natural variation and damping of struck materials.
function instrument(kind,pitch){
  const key=kind+':'+pitch;
  if(samples.has(key))return samples.get(key);
  const hz=midi(pitch),seconds={string:2.35,flute:2.9,bell:1.1,drum:.44,wood:.19}[kind];
  const buffer=renderBuffer(seconds,(random,rate)=>{
    if(kind==='string'){
      const line=new Float64Array(Math.max(3,Math.round(rate/hz-.45)));
      for(let i=0;i<line.length;i++)line[i]=(random()+Math.sin(i*6.283/line.length))*.42;
      let head=0,previous=0;
      return t=>{
        const value=line[head];
        line[head]=(.50*value+.50*previous)*.9981;
        previous=value;head=(head+1)%line.length;
        return (value*.76+Math.sin(t*6.283*hz)*Math.exp(-t*4.1)*.22)*Math.min(1,t*260);
      };
    }
    if(kind==='flute'){
      let breath=0;
      return t=>{
        breath=breath*.71+random()*.29;
        const p=t*hz*6.283+.22*Math.sin(t*30.5)*(1-Math.exp(-t*2.8));
        const swell=Math.min(1,t*6)*(1-.15*Math.cos(t*3.1));
        return (.76*Math.sin(p)+.14*Math.sin(2*p)+.07*Math.sin(3*p)+breath*.11)*swell;
      };
    }
    const modes=kind==='bell'?[[1,.45,5],[2.01,.27,9],[2.72,.20,15],[4.17,.10,24]]:
      kind==='drum'?[[1,.62,17],[1.44,.28,26],[2.17,.13,39]]:[[1,.36,42],[2.39,.25,62],[4.26,.16,93]];
    return t=>Math.min(1,t*600)*(modes.reduce((sum,[ratio,amp,decay])=>
      sum+Math.sin(6.283*hz*ratio*(t+(kind==='drum'?.0018*(1-Math.exp(-49*t)):0)))*amp*Math.exp(-t*decay),0)
      +random()*Math.exp(-t*(kind==='wood'?62:118))*(kind==='bell'?.075:.26));
  });
  if(samples.size>=90)samples.delete(samples.keys().next().value);
  samples.set(key,buffer);return buffer;
}
function playInstrument(kind,pitch,duration,volume,options={}){
  play(()=>{
    const source=ctx.createBufferSource();
    source.buffer=instrument(kind,pitch);
    return {source};
  },duration,volume,options);
}

function calm(score,k,bar,delay){
  const pitches=score.chords[bar%4],phrase=score.melody[bar%4],step=score.step;
  const scoreNote=(kind,p,d,v,extra={})=>playInstrument(kind,p,d,v,{delay,lane:'score',...extra});
  if(k===0){
    scoreNote('string',pitches[0],2,.102,{pan:-.13});
    tone(midi(pitches[1]-12),step*10,.042,'bow',midi(pitches[1]-12),{delay,attack:.40,release:.8,lane:'score'});
  }
  const arpeggio=[0,-1,1,-1,2,-1,1,-1,3,-1,2,-1];
  if(arpeggio[k]>0)scoreNote('string',pitches[arpeggio[k]],1.4,k===8?.110:.078,{pan:k%3===0?.22:-.19});
  const index=[3,7,10].indexOf(k);
  if(index!==-1&&!(scene==='shore'&&index===0))scoreNote('flute',phrase[index],step*(index===2?2.7:3.4),.093,{attack:.096,release:.24,pan:.12});
  if(k===6&&['village','writing','letter'].includes(scene))scoreNote('wood',54,.15,.065);
  if(k===9&&['vision','ending'].includes(scene))scoreNote('bell',pitches[2]+12,.94,.091,{pan:.27});
}
function battle(score,k,bar,delay){
  const boss=scene==='boss',pitches=score.chords[bar%4],phrase=score.melody[bar%4],step=score.step;
  const scoreNote=(kind,p,d,v,extra={})=>playInstrument(kind,p,d,v,{delay,lane:'score',...extra});
  if(k===0||k===6||(boss&&(k===3||k===10)))scoreNote('drum',k%6===0?36:41,.34,k%6===0?.24:.125);
  if(k===3||k===8||k===11){
    scoreNote('wood',k===8?53:57,.14,.095,{pan:k===8?.26:-.27});
    if(boss)texture(.13,.061,1810,750,{delay,lane:'score'});
  }
  if((boss?[0,1,3,5,6,8,10,11]:[0,2,3,6,8,9]).includes(k))
    scoreNote('string',pitches[(k===3||k===9)?1:0],.62,boss?.17:.132,{pan:-.14});
  if(k===0||k===6)tone(midi(pitches[k===0?2:1]),step*5,.056,'bow',midi(pitches[k===0?2:1]),{delay,attack:.13,lane:'score',pan:.19});
  const index=[1,5,9].indexOf(k);
  if(index!==-1)scoreNote(boss?'flute':'string',phrase[index],step*(index===2?2.2:3.2),boss?.103:.10,{pan:.23});
}
export function scoreScene(name){
  const next=Object.hasOwn(scores,name)?name:'menu';
  if(next===scene)return;
  scene=next;releaseScore();restart();
}
export function audioStep(){
  if(!ctx||!foreground()||!outputWanted())return;
  contextChanged();
  if(ctx.state!=='running'){requestResume();return}
  const now=ctx.currentTime;
  if(audioTime!==now){audioTime=now;audioTickAt=performance.now()}
  if(!musicEnabled)return;
  const score=scores[scene];
  if(nextBeat<now-.14)nextBeat=now+.015;
  for(let n=0;n<2&&nextBeat<=now+.20;n++){
    const delay=Math.max(0,nextBeat-now),bar=Math.floor(beat/12),k=beat%12;
    if(scene==='battle'||scene==='boss')battle(score,k,bar,delay);
    else calm(score,k,bar,delay);
    beat++;nextBeat+=score.step;
  }
}

export function hapticsSupported(){return typeof globalThis.navigator?.vibrate==='function'}
export function setHaptics(value){
  vibrationEnabled=!!value;
  if(!vibrationEnabled&&hapticsSupported())try{navigator.vibrate(0)}catch{}
}
export function tapPulse(){vibrate('press',.12)}
function vibrate(kind,strength){
  if(!vibrationEnabled||hidden()||!hapticsSupported()||navigator.userActivation?.hasBeenActive===false)return;
  const now=performance.now();
  const pulse=kind==='press'?6:kind==='impact'&&strength>.75?[21,23,14]:kind==='fall'?[14,19,10]:
    kind==='shock'?[13,13,9]:kind==='block'?[7,11,6]:kind==='impact'||kind==='dash'||kind==='mount'?Math.round(9+strength*16):null;
  const override=kind==='impact'&&strength>.78&&strength-lastVibrationStrength>.25;
  if(!pulse||(!override&&now-lastVibration<(strength>.78?47:86)))return;
  try{
    if(navigator.vibrate(pulse)!==false){lastVibration=now;lastVibrationStrength=strength}
  }catch{}
}
function momentaryDuck(strength){
  if(!musicEnabled||!ctx||!musicBus)return;
  const now=ctx.currentTime,gain=musicBus.gain;
  try{
    gain.cancelScheduledValues(now);
    gain.setTargetAtTime(musicGain-strength*.17,now,.014);
    gain.setTargetAtTime(musicGain,now+.07,.12);
  }catch{}
}
function throttle(type,min){
  if(ctx.currentTime-(effectTime.get(type)??-99)<min)return true;
  effectTime.set(type,ctx.currentTime);return false;
}
export function combatFeedback({kind,strength=.41,weight=strength}={}){
  if(hidden())return;
  const force=Math.max(0,Math.min(1,Math.max(strength,weight)));
  vibrate(kind,force);
  const minimum=kind==='impact'?.067:kind==='fire'?.17:kind==='warning'?.15:.078;
  if(!active()||throttle('combat:'+kind,minimum))return;
  const priority=force>.72?4:2;
  const struck=(instrument,p,d,v,delay=0)=>playInstrument(instrument,p,d,v,{delay,priority});
  const scrape=(d,v,from,to,delay=0,attack=.013)=>texture(d,v,from,to,{delay,attack,priority});
  switch(kind){
    case 'impact':
      struck('drum',force>.7?42:46,.23,.30+.23*force);
      scrape(.091,.15+force*.13,force>.70?3100:1800,440,.004,.004);
      struck('wood',63,.105,.09+force*.10,.008);
      if(force>.71){struck('bell',73,.26,.053,.022);momentaryDuck(force)}
      break;
    case 'swing':
      scrape(.18+force*.075,.27+force*.12,465+force*270,1350+force*680,0,.040);
      if(force>.62)scrape(.09,.13,3160,610,.088);
      break;
    case 'charge':
      struck('string',57+Math.round(force*12),.36,.30);
      struck('bell',64+Math.round(force*12),.53,.081,.055);
      break;
    case 'warning':
    case 'windup':
      scrape(.22,.091,440,1480,0,.032);
      struck('wood',51,.125,.16,.017);
      break;
    case 'dash':
      scrape(.20,.40,620,2640,0,.035);
      struck('drum',45,.19,.19);
      break;
    case 'skill':
      struck('drum',37,.30,.37);
      struck('bell',69,.62,.21,.018);
      struck('bell',76,.51,.12,.087);
      scrape(.29,.23,390,1830,.033,.065);
      break;
    case 'block':
      struck('bell',79,.36,.42);
      struck('wood',69,.11,.24,.012);
      scrape(.084,.24,4040,1370);
      break;
    case 'fire':
      scrape(.27,.38,470,1190,0,.035);
      struck('drum',42,.20,.21);
      break;
    case 'steam':
      scrape(.42,.26,2400,980,0,.035);
      break;
    case 'shock':
      scrape(.22,.38,4220,1050,0,.007);
      struck('wood',74,.13,.18);
      struck('bell',81,.30,.14,.053);
      break;
    case 'frost':
      scrape(.17,.20,5200,2760,0,.010);
      struck('bell',81,.53,.21,.018);
      struck('bell',88,.40,.12,.048);
      break;
    case 'fall':
      scrape(.35,.33,1350,330,0,.043);
      struck('drum',33,.38,.32,.085);
      break;
    case 'mount':
      struck('wood',54,.14,.26);
      scrape(.14,.18,620,2100,.042,.035);
      struck('drum',47,.19,.27,.102);
      break;
  }
}
export function sound(type){
  if(!active()){
    if(ctx&&foreground()&&effectsEnabled&&['interact','gift','event','pickup','travel'].includes(type))
      pendingCue={type,expires:performance.now()+280};
    return;
  }
  if(throttle(type,{hit:.07,step:.12,swing:.08,interact:.095,coin:.08,hoof:.095}[type]??.05))return;
  const hit=(instrument,p,d,v,delay=0,priority=1)=>playInstrument(instrument,p,d,v,{delay,priority});
  const flourish=(pitches,kind='bell',level=.20,spacing=.082)=>
    pitches.forEach((p,i)=>hit(kind,p,.7,level*(1-i*.075),i*spacing,3));
  switch(type){
    case 'hit':combatFeedback({kind:'impact',strength:.45});break;
    case 'swing':
    case 'dash':combatFeedback({kind:type,strength:.47});break;
    case 'step':
      hit('wood',47,.12,.16);
      texture(.075,.16,930,305);
      break;
    case 'hoof':
      hit('wood',42,.14,.24);hit('wood',46,.14,.18,.073);
      texture(.13,.12,710,312);
      break;
    case 'open':
      hit('drum',36,.32,.22);texture(.29,.27,472,1280,{attack:.055});
      hit('wood',52,.16,.19,.15);
      break;
    case 'coin':
      hit('bell',84,.32,.20,0,2);hit('bell',88,.28,.115,.032,2);
      break;
    case 'pickup':
      hit('wood',58,.12,.19);flourish([69,76,81],'bell',.29,.060);
      break;
    case 'gift':flourish([62,69,74,77]);break;
    case 'event':
      flourish([62,69,77],'bell',.32,.12);
      tone(midi(50),1.6,.14,'bow',midi(50),{delay:.05,attack:.19,priority:2});
      break;
    case 'travel':
      hit('flute',62,.75,.16);hit('flute',69,1.2,.17,.39);
      break;
    case 'interact':hit('wood',63,.115,.22);break;
    case 'horn':
      tone(midi(38),1.85,.19,'bow',midi(38),{attack:.18,priority:3});
      hit('flute',50,1.70,.31,.14,3);
      break;
    case 'shore':texture(.98,.27,780,251,{attack:.25});break;
    case 'vision':
      flourish([62,69,74],'bell',.19,.17);
      hit('flute',65,1.65,.17,.27);
      break;
    case 'scribe':
      texture(.16,.11,2480,880);texture(.14,.10,2270,760,{delay:.19});
      break;
    case 'letter':flourish([65,69,72],'string',.31,.13);break;
  }
}
