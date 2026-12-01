// All musical material is synthesized locally. The animation loop drives the lookahead;
// when the game is backgrounded there is no independent timer to keep the score alive.
let ctx=null,master=null,effectBus=null,musicBus=null,compressor=null;
let effectsEnabled=true,musicEnabled=true,vibrationEnabled=true,scene='menu',nextBeat=0,beat=0,lastVibration=-Infinity,lastVibrationStrength=0;
let bowed=null,reed=null,wind=null;
const live=new Set(),effectTime=new Map();
const validScenes=new Set(['menu','village','shrine','battle','boss','shore','vision','writing','letter','ending']);
const pace={village:.43,shrine:.52,battle:.235,boss:.193,shore:.74,vision:.55,writing:.48,letter:.47,ending:.58};
const midi=n=>440*Math.pow(2,(n-69)/12);
const hidden=()=>typeof document!=='undefined'&&document.hidden;
const active=(lane='effect')=>ctx&&master&&ctx.state==='running'&&!hidden()&&(lane==='score'?musicEnabled:effectsEnabled);

function finish(note){
  if(!live.delete(note))return;
  try{note.osc.onended=null;note.osc.disconnect();note.env.disconnect();note.filter?.disconnect()}catch{}
}
function silence(lane){
  for(const n of [...live]){
    if(lane&&n.lane!==lane)continue;
    try{n.osc.stop()}catch{}
    finish(n);
  }
}
function restart(){beat=0;nextBeat=ctx?ctx.currentTime+.055:0}
export function enableSound(value){
  effectsEnabled=!!value;
  if(!effectsEnabled)silence('effect');
  if(effectBus&&ctx)try{effectBus.gain.setTargetAtTime(effectsEnabled?1:0,ctx.currentTime,.035)}catch{}
}
export function enableMusic(value){
  const next=!!value;
  if(musicEnabled===next)return;
  musicEnabled=next;
  if(!musicEnabled)silence('score');
  if(musicBus&&ctx)try{musicBus.gain.setTargetAtTime(musicEnabled?.72:0,ctx.currentTime,.045)}catch{}
  restart();
}
function wave(partials){
  if(!ctx?.createPeriodicWave)return null;
  const imag=new Float32Array(partials),real=new Float32Array(imag.length);
  return ctx.createPeriodicWave(real,imag);
}
export function unlockSound(){
  if((!effectsEnabled&&!musicEnabled)||hidden())return;
  try{
    if(!ctx||ctx.state==='closed'){
      // This function is invoked only from a user gesture.
      const A=globalThis.AudioContext||globalThis.webkitAudioContext||globalThis.window?.AudioContext||globalThis.window?.webkitAudioContext;
      if(!A)return;
      ctx=new A();master=ctx.createGain();master.gain.value=.54;
      effectBus=ctx.createGain();effectBus.gain.value=effectsEnabled?1:0;effectBus.connect(master);
      musicBus=ctx.createGain();musicBus.gain.value=musicEnabled?.72:0;musicBus.connect(master);
      if(ctx.createDynamicsCompressor){
        compressor=ctx.createDynamicsCompressor();compressor.threshold.value=-11;compressor.knee.value=11;
        compressor.ratio.value=4;compressor.attack.value=.003;compressor.release.value=.145;
        master.connect(compressor);compressor.connect(ctx.destination);
      }else master.connect(ctx.destination);
      bowed=wave([0,1,.34,.13,.12,.047,.06,.017,.012]);
      reed=wave([0,1,.24,.31,.08,.12,.048,.02]);
      wind=buildNoise();
      restart();
    }
    if(ctx.state==='suspended'||ctx.state==='interrupted')ctx.resume()?.catch?.(()=>{});
  }catch{
    // An unavailable or denied output must not affect gestures or game progress.
    try{ctx?.close()?.catch?.(()=>{})}catch{}
    ctx=null;master=null;effectBus=null;musicBus=null;compressor=null;bowed=null;reed=null;wind=null;silence();
  }
}
if(typeof document!=='undefined'){
  document.addEventListener('visibilitychange',()=>{
    silence();restart();
    if(!ctx)return;
    try{
      if(hidden())ctx.suspend()?.catch?.(()=>{});
      else if(effectsEnabled||musicEnabled)ctx.resume()?.catch?.(()=>{});
    }catch{}
  });
}

function roomFor(lane,priority=0){
  // Reserve room for weapon impacts and never allow a busy frame to saturate the output.
  let count=0,evict=null;
  for(const voice of live)if(voice.lane===lane){
    count++;if(voice.priority<priority&&(!evict||evict.priority>voice.priority))evict=voice;
  }
  if(live.size<26&&count<(lane==='score'?12:14))return true;
  if(!evict)return false;
  try{evict.osc.stop()}catch{}
  finish(evict);return true;
}
function tone(hz,duration,level,shape='sine',to=hz,delay=0,attack=.025,lane='effect',priority=0){
  if(!active(lane)||!(hz>0&&to>0&&duration>.004)||!roomFor(lane,priority))return;
  let note;
  try{
    const t=ctx.currentTime+Math.max(0,delay),end=t+duration;
    const osc=ctx.createOscillator(),env=ctx.createGain();
    note={osc,env,lane,priority};live.add(note);osc.onended=()=>finish(note);
    if(shape==='bowed'&&bowed)osc.setPeriodicWave(bowed);
    else if(shape==='reed'&&reed)osc.setPeriodicWave(reed);
    else osc.type=shape==='bowed'||shape==='reed'?'triangle':shape;
    osc.frequency.setValueAtTime(hz,t);
    if(to!==hz)osc.frequency.exponentialRampToValueAtTime(to,end);
    const a=Math.min(Math.max(.004,attack),duration*.42);
    env.gain.setValueAtTime(.0001,t);env.gain.exponentialRampToValueAtTime(Math.max(.0002,level),t+a);
    env.gain.exponentialRampToValueAtTime(Math.max(.00015,level*.62),t+Math.max(a+.001,duration*.6));
    env.gain.exponentialRampToValueAtTime(.0001,end);
    osc.connect(env);env.connect(lane==='score'?musicBus:effectBus);osc.start(t);osc.stop(end+.025);
  }catch{if(note)finish(note)}
}
function buildNoise(){
  if(!ctx.createBuffer)return null;
  const samples=Math.max(1,Math.ceil(ctx.sampleRate*.82)),buffer=ctx.createBuffer(1,samples,ctx.sampleRate);
  const data=buffer.getChannelData(0);
  let seed=1831782;
  for(let i=0;i<data.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    data[i]=seed/2147483648-1;
  }
  return buffer;
}
function noise(duration,level,from,to,delay=0,attack=.008,lane='effect',priority=0){
  if(!wind||!ctx?.createBufferSource||!ctx?.createBiquadFilter||!active(lane)||!roomFor(lane,priority))return;
  let shot;
  try{
    const a=ctx.currentTime+delay,end=a+duration,osc=ctx.createBufferSource(),env=ctx.createGain(),filter=ctx.createBiquadFilter();
    osc.buffer=wind;filter.type='bandpass';filter.Q.value=1.1;
    filter.frequency.setValueAtTime(from,a);filter.frequency.exponentialRampToValueAtTime(to,end);
    env.gain.setValueAtTime(.0001,a);env.gain.exponentialRampToValueAtTime(level,a+Math.min(attack,duration*.33));
    env.gain.exponentialRampToValueAtTime(.0001,end);
    shot={osc,env,filter,lane,priority};live.add(shot);osc.onended=()=>finish(shot);
    osc.connect(filter);filter.connect(env);env.connect(lane==='score'?musicBus:effectBus);
    osc.start(a,Math.min(.17,Math.abs(Math.sin(a*37.85))*.18));
    osc.stop(end+.013);
  }catch{if(shot)finish(shot)}
}
function note(p,duration,vol,shape,delay,attack){tone(midi(p),duration,vol,shape,midi(p),delay,attack,'score')}
function chord(root,offsets,len,vol,delay){
  offsets.forEach((interval,i)=>note(root+interval,len-i*.056,vol*(1-i*.10),'bowed',delay+.033*i,.24));
}
function calm(bar,k,delay){
  // Four eight-beat phrases: opening fifth, lifted sixth, suspended reply, then a quiet cadence.
  const roots=scene==='village'?[50,46,53,48]:scene==='letter'?[53,48,50,46]:
    scene==='ending'?[50,55,58,53]:scene==='vision'?[50,53,55,48]:
    scene==='shore'?[38,38,41,36]:[50,48,46,45];
  const root=roots[bar%4], step=pace[scene],open=scene==='shore'||scene==='vision';
  if(k===0){
    chord(root-12,open?[0,7]:[0,7,12],step*(scene==='shore'?11.3:12.6),open?.039:.053,delay);
  }
  if(scene==='shore'){if(k===8&&bar%2===0)note(root+19,step*5,.029,'reed',delay,.60);return;}
  if(scene==='shrine'||scene==='writing'){
    if(k===3||k===10||k===14)note(root+[12,15,19][k===3?0:k===10?1:2],step*(k===14?1.4:2.8),.040,'sine',delay,.028);
    return;
  }
  const motif=[0,7,9,7,3,5,2,0],notes=[2,5,7,10,13];
  const i=notes.indexOf(k);
  if(i!==-1){
    const offset=motif[(i+bar*2)%motif.length];
    note(root+12+offset,step*(i===2?1.25:2.65),scene==='vision'?.041:.061,
      scene==='vision'?'sine':scene==='ending'?'reed':'bowed',delay,scene==='vision'?.12:.085);
    if(scene==='ending'&&(i===1||i===4))note(root+24+offset,step*2.4,.022,'sine',delay+.052,.04);
  }
}
function combat(bar,k,delay){
  const boss=scene==='boss',step=pace[scene],root=(boss?[38,36,34,37]:[43,41,38,41])[bar%4];
  if(k===0||k===3||k===6||k===8||(boss&&k===13)){
    const heavy=k===0||k===8;
    tone(heavy?121:98,.19,heavy?.25:.16,'sine',heavy?43:53,delay,.006,'score');
    note(root-12,step*1.45,.085,'triangle',delay+.016,.012);
    noise(.048,.063,heavy?595:965,288,delay,.006,'score');
  }
  const rhythm=boss?[0,2,3,6,8,10,12,14,15]:[0,3,6,8,11,14];
  const i=rhythm.indexOf(k);
  if(i!==-1){
    const motif=boss?[0,7,0,3,0,7,1,3,2]:[0,7,3,0,5,2];
    note(root+motif[i],step*(i%3===0?1.32:.79),boss?.13:.098,'bowed',delay,.012);
  }
  if(k===4||k===12){
    tone(k===4?343:386,.09,.053,'triangle',142,delay,.006,'score');
    noise(.101,.11,2940,871,delay,.006,'score');
  }else if(k%2===1)noise(.039,boss?.041:.031,6400,4100,delay,.005,'score');
  if(k===0&&bar%2===0)chord(root+7,boss?[0,1,7]:[0,7],step*7.6,.043,delay);
  if(k===10&&bar%2===1)note(root+19,step*3.5,.067,'reed',delay,.074);
}
export function scoreScene(name){
  const next=validScenes.has(name)?name:'menu';
  if(next===scene)return;
  scene=next;silence(scene==='menu'?undefined:'score');restart();
}
export function audioStep(){
  if(!active('score')||scene==='menu')return;
  const now=ctx.currentTime;
  if(nextBeat<now-.14)nextBeat=now+.015;
  // Tiny lookahead handles variable frame rates without queueing a long score after a transition.
  for(let n=0;n<2&&nextBeat<=now+.115;n++){
    const delay=Math.max(0,nextBeat-now),bar=Math.floor(beat/16),k=beat%16;
    if(scene==='battle'||scene==='boss')combat(bar,k,delay);else calm(bar,k,delay);
    beat++;nextBeat+=pace[scene];
  }
}
export function hapticsSupported(){return typeof globalThis.navigator?.vibrate==='function'}
export function setHaptics(value){
  vibrationEnabled=!!value;
  if(!vibrationEnabled&&hapticsSupported())try{navigator.vibrate(0)}catch{}
}
export function tapPulse(){vibrate('press',.12)}
function vibrate(kind,strength){
  if(!vibrationEnabled||hidden()||!hapticsSupported()||globalThis.navigator.userActivation?.hasBeenActive===false)return;
  const now=performance.now(),last=now-lastVibration;
  const pulse=kind==='press'?6:kind==='impact'&&strength>.75?[21,23,14]:kind==='fall'?[14,19,10]:
    kind==='shock'?[13,13,9]:kind==='block'?[7,11,6]:kind==='impact'||kind==='dash'?Math.round(9+strength*16):null;
  if(!pulse)return;
  const override=kind==='impact'&&strength>.78&&strength-lastVibrationStrength>.25;
  if(!override&&last<(strength>.78?47:86))return;
  try{
    if(navigator.vibrate(pulse)!==false){
      lastVibration=now;lastVibrationStrength=strength;
    }
  }catch{}
}
function momentaryDuck(strength){
  if(!musicEnabled||!ctx||!musicBus)return;
  const now=ctx.currentTime,gain=musicBus.gain;
  try{
    gain.cancelScheduledValues(now);
    gain.setTargetAtTime(.72-strength*.19,now,.014);
    gain.setTargetAtTime(.72,now+.095,.106);
  }catch{}
}
function throttle(type,minimum){
  const now=ctx?.currentTime||0,last=effectTime.get(type)??-99;
  if(now-last<minimum)return true;
  effectTime.set(type,now);return false;
}
export function combatFeedback({kind,strength=.41,weight=strength}={}){
  if(hidden())return;
  strength=Math.max(0,Math.min(1,strength));
  const hard=Math.max(strength,Math.min(1,weight)),priority=hard>.72?3:2;
  vibrate(kind,hard);
  if(!active()||throttle('combat:'+kind,kind==='impact'?.041:kind==='fire'?.128:.065))return;
  const hit=(f,d,v,shape,to=f,t=0)=>tone(f,d,v,shape,to,t,.005,'effect',priority);
  const texture=(d,v,from,to,at=0,attack=.008)=>noise(d,v,from,to,at,attack,'effect',priority);
  switch(kind){
    case 'impact':
      hit(115+hard*33,.17,.23+hard*.19,'sine',32+hard*6);
      texture(.107+hard*.054,.12+hard*.12,2680+hard*1500,488,.006);
      hit(617+hard*160,.069,.043+hard*.067,'triangle',163,.009);
      if(hard>.70){hit(241,.23,.16,'reed',86,.04);momentaryDuck(hard);}
      break;
    case 'swing':
      texture(.15+hard*.13,.11+hard*.095,960+hard*970,240,.006,.022);
      hit(222+strength*200,.12,.074,'triangle',98);
      if(hard>.65)hit(434,.17,.070,'reed',171,.057);
      break;
    case 'charge':
      hit(198+strength*212,.31,.075,'reed',307+strength*382);
      hit(275+strength*233,.24,.048,'sine',465+strength*198,.039);
      break;
    case 'windup':
      hit(244,.18,.064,'reed',121+strength*70);
      texture(.15,.045,810,414,0,.028);
      break;
    case 'dash':
      texture(.25,.15,381,2110,0,.039);
      hit(128,.23,.14,'triangle',522,.015);
      break;
    case 'skill':
      hit(161,.38,.15,'reed',630);
      hit(292,.36,.107,'sine',569,.051);
      texture(.28,.103,2310,476,.035);
      break;
    case 'block':
      texture(.085,.16,4271,1401);
      hit(664,.29,.09,'triangle',654);
      break;
    case 'fire':
      hit(139,.27,.087,'triangle',55);
      texture(.38,.18,669,1530,0,.029);
      break;
    case 'steam':
      texture(.41,.19,3021,1254,0,.029);
      hit(304,.32,.043,'sine',522);
      break;
    case 'shock':
      texture(.17,.162,4738,906,0);
      hit(184,.24,.16,'reed',628);
      hit(676,.135,.12,'triangle',305,.08);
      break;
    case 'frost':
      texture(.21,.105,6031,2219,0);
      hit(881,.22,.061,'sine',362);
      break;
    case 'fall':
      texture(.25,.121,911,329,0,.016);
      hit(108,.35,.18,'triangle',27);
      break;
  }
}
export function sound(type){
  if(!active())return;
  if(throttle(type,{hit:.054,step:.102,swing:.078,interact:.1}[type]??.035))return;
  switch(type){
    case 'hit':combatFeedback({kind:'impact',strength:.45});break;
    case 'swing':
    case 'dash':combatFeedback({kind:type,strength:.47});break;
    case 'step':tone(81,.069,.066,'triangle',43);noise(.052,.038,712,271);break;
    case 'open':tone(112,.19,.13,'triangle',68);tone(302,.29,.080,'sine',302,.08);break;
    case 'gift':[62,69,74,77].forEach((p,i)=>tone(midi(p),.53,.12,'sine',midi(p),i*.084,.016));break;
    case 'interact':tone(356,.08,.065,'triangle',330);tone(522,.14,.054,'sine',522,.049);break;
    case 'horn':tone(146.83,2.47,.20,'reed',149,0,.22);tone(219.99,2.32,.070,'bowed',220,.08,.31);break;
    case 'shore':tone(73.42,3.8,.092,'bowed',73.75,0,.65);tone(110,3.3,.052,'sine',110,.32,.47);break;
    case 'vision':[62,69,74].forEach((p,i)=>tone(midi(p),2.30,.070,'sine',midi(p),i*.22,.34));break;
    case 'scribe':tone(840,.10,.024,'triangle',340);tone(654,.10,.025,'triangle',260,.17);break;
    case 'letter':tone(midi(65),.53,.085,'bowed');tone(midi(69),.80,.068,'sine',midi(69),.23,.11);break;
  }
}
