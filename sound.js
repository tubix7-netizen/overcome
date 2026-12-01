// All musical material is synthesized locally. The animation loop drives the lookahead;
// when the game is backgrounded there is no independent timer to keep the score alive.
let ctx=null,master=null,enabled=true,scene='menu',nextBeat=0,beat=0;
let bowed=null,reed=null;
const live=new Set(),effectTime=new Map();
const validScenes=new Set(['menu','village','shrine','battle','boss','shore','vision','writing','letter','ending']);
const pace={village:.43,shrine:.52,battle:.27,boss:.22,shore:.74,vision:.55,writing:.48,letter:.47,ending:.58};
const midi=n=>440*Math.pow(2,(n-69)/12);
const hidden=()=>typeof document!=='undefined'&&document.hidden;
const active=()=>enabled&&ctx&&master&&ctx.state==='running'&&!hidden();

function finish(note){
  if(!live.delete(note))return;
  try{note.osc.onended=null;note.osc.disconnect();note.env.disconnect()}catch{}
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
  enabled=!!value;
  if(!enabled){silence();restart()}
  if(master&&ctx)try{master.gain.setTargetAtTime(enabled?.48:0,ctx.currentTime,.035)}catch{}
}
function wave(partials){
  if(!ctx?.createPeriodicWave)return null;
  const imag=new Float32Array(partials),real=new Float32Array(imag.length);
  return ctx.createPeriodicWave(real,imag);
}
export function unlockSound(){
  if(!enabled||hidden())return;
  try{
    if(!ctx||ctx.state==='closed'){
      // This function is invoked only from a user gesture.
      const A=globalThis.AudioContext||globalThis.webkitAudioContext||globalThis.window?.AudioContext||globalThis.window?.webkitAudioContext;
      if(!A)return;
      ctx=new A();master=ctx.createGain();master.gain.value=.48;master.connect(ctx.destination);
      bowed=wave([0,1,.34,.13,.12,.047,.06,.017,.012]);
      reed=wave([0,1,.24,.31,.08,.12,.048,.02]);
      restart();
    }
    if(ctx.state==='suspended'||ctx.state==='interrupted')ctx.resume()?.catch?.(()=>{});
  }catch{
    // An unavailable or denied output must not affect gestures or game progress.
    try{ctx?.close()?.catch?.(()=>{})}catch{}
    ctx=null;master=null;bowed=null;reed=null;silence();
  }
}
if(typeof document!=='undefined'){
  document.addEventListener('visibilitychange',()=>{
    silence();restart();
    if(!ctx)return;
    try{
      if(hidden())ctx.suspend()?.catch?.(()=>{});
      else if(enabled)ctx.resume()?.catch?.(()=>{});
    }catch{}
  });
}

function tone(hz,duration,level,shape='sine',to=hz,delay=0,attack=.025,lane='effect'){
  if(!active()||!(hz>0&&to>0&&duration>.004))return;
  // No more than 22 voices total. A busy battle cannot crowd footsteps/hit cues out.
  let effects=0;for(const n of live)if(n.lane==='effect')effects++;
  if(live.size>=22||(lane==='score'&&live.size-effects>=13)||(lane==='effect'&&effects>=12))return;
  let note;
  try{
    const t=ctx.currentTime+Math.max(0,delay),end=t+duration;
    const osc=ctx.createOscillator(),env=ctx.createGain();
    note={osc,env,lane};live.add(note);osc.onended=()=>finish(note);
    if(shape==='bowed'&&bowed)osc.setPeriodicWave(bowed);
    else if(shape==='reed'&&reed)osc.setPeriodicWave(reed);
    else osc.type=shape==='bowed'||shape==='reed'?'triangle':shape;
    osc.frequency.setValueAtTime(hz,t);
    if(to!==hz)osc.frequency.exponentialRampToValueAtTime(to,end);
    const a=Math.min(Math.max(.004,attack),duration*.42);
    env.gain.setValueAtTime(.0001,t);env.gain.exponentialRampToValueAtTime(Math.max(.0002,level),t+a);
    env.gain.exponentialRampToValueAtTime(Math.max(.00015,level*.62),t+Math.max(a+.001,duration*.6));
    env.gain.exponentialRampToValueAtTime(.0001,end);
    osc.connect(env);env.connect(master);osc.start(t);osc.stop(end+.025);
  }catch{if(note)finish(note)}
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
  if(k===0||k===6||k===8||(boss&&k===13)){
    tone(boss?92:104,.20,boss?.19:.13,'sine',38,delay,.009,'score');
    note(root-12,step*1.65,.075,'triangle',delay,.012);
  }
  const rhythm=boss?[0,2,3,6,8,10,12,14,15]:[0,3,6,8,11,14];
  const i=rhythm.indexOf(k);
  if(i!==-1){
    const motif=boss?[0,7,0,3,0,7,1,3,2]:[0,7,3,0,5,2];
    note(root+motif[i],step*(i%3===0?1.5:.93),boss?.10:.079,'bowed',delay,.018);
  }
  if(k===4||k===12)tone(k===4?343:386,.07,.037,'triangle',124,delay,.006,'score');
  if(k===0&&bar%2===0)chord(root+7,boss?[0,1,7]:[0,7],step*7.6,.037,delay);
  if(k===10&&bar%2===1)note(root+19,step*3.5,.060,'reed',delay,.080);
}
export function scoreScene(name){
  const next=validScenes.has(name)?name:'menu';
  if(next===scene)return;
  scene=next;silence(scene==='menu'?undefined:'score');restart();
}
export function audioStep(){
  if(!active()||scene==='menu')return;
  const now=ctx.currentTime;
  if(nextBeat<now-.14)nextBeat=now+.015;
  // Tiny lookahead handles variable frame rates without queueing a long score after a transition.
  for(let n=0;n<2&&nextBeat<=now+.115;n++){
    const delay=Math.max(0,nextBeat-now),bar=Math.floor(beat/16),k=beat%16;
    if(scene==='battle'||scene==='boss')combat(bar,k,delay);else calm(bar,k,delay);
    beat++;nextBeat+=pace[scene];
  }
}
export function sound(type){
  if(!active())return;
  const now=ctx.currentTime,previous=effectTime.get(type)??-99;
  if(now-previous<({hit:.054,step:.10,swing:.078,interact:.1}[type]??.035))return;
  effectTime.set(type,now);
  switch(type){
    case 'hit':tone(135,.13,.25,'triangle',44);tone(810,.07,.067,'sawtooth',185);break;
    case 'swing':tone(255,.10,.083,'triangle',77);break;
    case 'step':tone(71,.07,.055,'triangle',43);break;
    case 'dash':tone(159,.22,.13,'reed',404);break;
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
