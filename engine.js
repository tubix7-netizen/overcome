import { affinities, classes, hasEarnedArmor, resonance } from './content.js';

const W = 1000, H = 570;
const TAU = Math.PI * 2;
const clamp = (value, lo, hi) => Math.min(hi, Math.max(lo, value));
const distance = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * 1.22);
const angleTo = (a, b) => Math.atan2((b.y - a.y) * 1.22, b.x - a.x);
const moveBy = (point, angle, amount) => ({x:point.x + Math.cos(angle) * amount, y:point.y + Math.sin(angle) * amount / 1.22});
const between = (a, b, f) => ({x:a.x + (b.x - a.x) * f, y:a.y + (b.y - a.y) * f});
const pos = (x, y) => ({x,y});
const colors = {crimson:'#ef7d81', purple:'#be8edb', gold:'#e3bc72', teal:'#69d9bd'};

export const layouts = [
  {name:'부서진 문에서 중정으로',
    floor:[[212,496],[173,416],[229,352],[329,352],[369,292],[433,268],[487,218],[795,218],[871,294],[855,407],[768,454],[563,448],[516,413],[412,413],[380,496]],
    walls:[[476,348,82,28,39],[659,317,44,44,77],[785,388,40,38,58]], traps:[],
    start:[312,462], exits:[[601,267],[763,264]],
    waypoints:[[300,395],[379,372],[420,350],[454,386],[535,379],[550,315],[622,267]]},
  {name:'ㄱ자 회랑', walls:[[398,253,38,110,43],[484,300,132,28,40],[747,428,32,37,64]], traps:[[585,368]]},
  {name:'갈라진 중정', walls:[[503,267,34,105,54],[503,471,34,85,48],[299,351,38,44,72],[734,370,34,44,67]], traps:[[500,349]]},
  {name:'엇갈린 통로', walls:[[357,267,37,129,47],[625,420,40,126,44],[777,258,44,37,65]], traps:[[470,271],[544,448]]},
  {name:'봉인된 제단', walls:[[339,350,48,37,53],[669,350,48,37,65],[490,278,66,33,45],[505,441,81,30,42]], traps:[[504,355]]},
  {name:'무너진 수로', walls:[[323,386,161,24,32],[618,281,171,27,39],[648,430,124,24,33]], traps:[[424,298],[574,370]]}
];

function image(source) {
  const sprite = new Image();
  sprite.src = source;
  return sprite;
}

export function makeEngine(canvas, callbacks) {
  const ctx = canvas.getContext('2d');
  const sheets = [image('assets/characters-cartoon.png'), image('assets/bosses.png'), image('assets/poses-cartoon.png'), image('assets/starter-pilgrim-chibi.png'), image('assets/armored-pilgrim-chibi.png')];
  const ruinSheet=image('assets/ruins.png');
  const ruins=[[26,11,424,551],[507,163,733,303],[94,588,421,653],[720,574,435,658]];
  const sprites = [
    [0,0,.008,.024,.274,.952], [0,0,.308,.025,.306,.954], [0,0,.651,.029,.333,.946],
    [1,0,0,0,.293,1], [1,0,.297,0,.379,1], [1,0,.699,0,.301,1],
    [2,0,0,0,.5,.5], [2,0,.5,0,.5,.5], [2,0,0,.5,.5,.5], [2,0,.5,.5,.5,.5],
    [3,0,0,0,1/3,.5], [3,0,1/3,0,1/3,.5], [3,0,2/3,0,1/3,.5],
    [3,0,0,.5,1/3,.5], [3,0,.328,.5,.38,.5],
    [4,0,0,0,1/3,.5], [4,0,1/3,0,1/3,.5], [4,0,2/3,0,1/3,.5],
    [4,0,0,.5,1/3,.5], [4,0,.328,.5,.38,.5]
  ];
  const keys = new Set();
  const pointer = {x:.63,y:.56};
  const scenery=new Map();
  let scene;
  const camera={x:W/2,y:H/2,zoom:1};
  let viewportWidth=W,viewportHeight=H;
  const targetPost={x:588,y:396};
  let postHit=0;
  const touch = {x:0,y:0};
  const motes = Array.from({length:76}, (_, i) => ({
    x:(Math.sin(i * 71.7) * 40000 % 1 + 1) % 1 * W,
    y:(Math.cos(i * 11.4) * 40000 % 1 + 1) % 1 * H,
    r:.7 + (i % 7) / 6, f:i % 3
  }));
  const previewMonsters = [
    {x:374,y:326,kind:'guard',hp:45,max:50,seed:1},
    {x:614,y:307,kind:'guard',hp:36,max:50,seed:2},
    {x:692,y:416,kind:'caster',hp:49,max:50,seed:3}
  ];
  const previewHero = {x:490,y:391,facing:1,hit:0,dx:0,dy:0};
  let dpr=1, last=0, age=0, gamepadButtons=[];
  let state='demo', paused=false, run, hero, config, obstacles=[], traps=[], wave=0;
  let foes=[], effects=[], shots=[], exits=[], closestExit=null, time=0, shake=0, flash=0, waveDelay=0, attackAt=null, attackSource=null;
  let chargeFired=false, queuedAttack=false, hitStop=0, dashHits=new Set(), sound=true, aim=true, reduced=false, audio;
  let dashAt=-20, dashFor=0, dashAngle=0, invincible=0, attackCooldown=0, combo=0, comboAt=-20, summonAt=0, hudAt=0;
  let lastImpactAt=-Infinity;

  function resize() {
    const width=canvas.clientWidth, height=canvas.clientHeight;
    if(!width||!height)return;
    dpr=Math.min(window.devicePixelRatio || 1,2);
    viewportWidth=width;viewportHeight=height;
    canvas.width=Math.round(width*dpr);
    canvas.height=Math.round(height*dpr);
  }
  new ResizeObserver(resize).observe(canvas);
  resize();

  function setScene(name) {
    if(!scenery.has(name))scenery.set(name,image('assets/'+name+'.jpg'));
    scene=scenery.get(name);
  }
  function cameraScale() {
    return Math.max(viewportWidth/W,viewportHeight/H)*camera.zoom;
  }
  function updateCamera(dt, snap=false) {
    const focus=hero && state!=='demo';
    const baseScale=Math.max(viewportWidth/W,viewportHeight/H);
    const desiredZoom=focus&&!reduced?Math.min(1.32,Math.max(1,viewportHeight/baseScale/360)):1;
    const ease=snap?1:1-Math.exp(-dt*10);
    camera.zoom+=(desiredZoom-camera.zoom)*ease;
    const scale=cameraScale();
    const halfWidth=viewportWidth/(2*scale), halfHeight=viewportHeight/(2*scale);
    const lead=focus&&!reduced?1:0;
    const x=focus?hero.x+hero.dx*58*lead:W/2;
    const y=focus?hero.y+hero.dy*42*lead-36:H/2;
    const targetX=clamp(x,halfWidth,W-halfWidth), targetY=clamp(y,halfHeight,H-halfHeight);
    camera.x=clamp(camera.x+(targetX-camera.x)*ease,halfWidth,W-halfWidth);
    camera.y=clamp(camera.y+(targetY-camera.y)*ease,halfHeight,H-halfHeight);
  }
  function screenPoint() {
    const scale=cameraScale();
    return pos(camera.x+(pointer.x-.5)*viewportWidth/scale,camera.y+(pointer.y-.5)*viewportHeight/scale);
  }

  function spawnHero(point) {
    return {...point,facing:1,heading:0,hit:0,dx:0,dy:0};
  }
  function start(room, currentRun) {
    run=currentRun; config=room; wave=0; time=0; hudAt=0;
    const layout=layouts[room.layout];
    obstacles=room.waves.length ? layout.walls.map(([x,y,w,h,z], i) => ({x,y,w,h,z,seed:i+room.layout})) : [];
    traps=room.waves.length ? layout.traps.map(([x,y]) => ({x,y})) : [];
    const spawn=layout.start?pos(...layout.start):[pos(500,465),pos(430,470),pos(578,474),pos(460,489)].find(p=>!blocked(p,18));
    hero=spawnHero(spawn);
    foes=[]; effects=[]; shots=[]; shake=0; flash=0; waveDelay=0; lastImpactAt=-Infinity;
    dashAt=-20; dashFor=0; invincible=.5; attackCooldown=0; combo=0; comboAt=-20; summonAt=1; hitStop=0; queuedAttack=false; dashHits.clear();
    state=room.waves.length ? 'fight' : 'empty';
    paused=false; releaseControls();
    updateCamera(0,true);
    if (state==='fight') spawnWave();
    updateHUD();
  }
  function explore(room,currentRun,choices) {
    const keepPosition=(state==='won'||state==='explore')&&run===currentRun&&config.layout===room.layout;
    if(!keepPosition)start({...room,waves:[]},currentRun);
    const layout=layouts[room.layout];
    obstacles=layout.walls.map(([x,y,w,h,z],i)=>({x,y,w,h,z,seed:i+room.layout}));
    if(!keepPosition&&!layout.start){
      const spawn=[pos(500,482),pos(432,478),pos(566,477)].find(point=>!blocked(point,16));
      hero=spawnHero(spawn);
    }
    const gates=layout.exits?.map(([x,y])=>[pos(x,y)])??
      [[pos(237,263),pos(283,248),pos(239,340)], [pos(750,258),pos(683,250),pos(771,330)]];
    if(choices.length===1&&!layout.exits)gates[0].unshift(pos(500,242),pos(538,240));
    exits=choices.map((choice,i)=>({...choice,...gates[i].find(point=>!blocked(point,22))}));
    closestExit=null;
    foes=[]; shots=[]; traps=[];
    state='explore'; paused=false;
    if(!keepPosition)updateCamera(0,true);
  }
  function prepare(currentRun,gate) {
    start({layout:1,waves:[],difficulty:0},currentRun);
    obstacles=[{x:362,y:316,w:40,h:43,z:64,seed:1},{x:731,y:406,w:42,h:39,z:53,seed:2}];
    hero=spawnHero(pos(478,445));
    exits=[{...gate,x:690,y:296}];
    closestExit=null;
    postHit=0;
    state='prep';
    updateCamera(0,true);
  }
  function demo() {
    state='demo'; paused=false; releaseControls();updateCamera(0,true);
  }
  function releaseControls() {
    keys.clear(); touch.x=0; touch.y=0; attackAt=null; attackSource=null; queuedAttack=false;
  }
  function setPause(value) {
    paused=value;
    if (value) releaseControls();
  }
  function setSettings(settings) {
    sound=settings.sound;
    aim=settings.aim;
    reduced=settings.reduced;
  }
  function isFighting() { return state==='fight' && !paused; }
  function canAttack() {return !paused&&(state==='fight'||state==='prep');}
  function attackPress(source) {
    if(!canAttack()||attackAt!==null)return;
    attackAt=time;attackSource=source;chargeFired=false;
    performAttack(false,source);
  }
  function attackRelease(source) {
    if(attackSource!==source)return;
    attackAt=null;attackSource=null;
  }
  function dash() {
    if (!canAttack() || time < dashAt + dashCooldown()) return;
    const vector = motion();
    dashAngle = vector.x || vector.y ? Math.atan2(vector.y,vector.x) : hero.heading;
    hero.heading=dashAngle;
    hero.facing=Math.cos(dashAngle)>=0?1:-1;
    dashFor=.15; dashAt=time; dashHits.clear(); invincible=owns('veil')?.40:.22;
    burst(hero.x,hero.y,colors.teal,12,120);
    playTone(150,.17,'triangle',.047);
  }
  function dashCooldown() {
    return .76 * (owns('renewal')?.70:1) * (owns('wing')?.84:1) * (resonance(run,'dash')>=2?.80:1);
  }
  function unlockAudio() {
    if (!sound) return;
    const Context=window.AudioContext || window.webkitAudioContext;
    if (!Context) return;
    audio ??= new Context();
    if (audio.state==='suspended') audio.resume().catch(()=>{});
  }
  function cue(shot) {
    const root=[110,146.83,130.81,164.81][shot];
    playTone(root,1.6,'sine',.09);
    playTone(root*1.5,1.15,'triangle',.04);
  }
  function playTone(hz,len,type='sine',volume=.06) {
    if (!sound || audio?.state!=='running') return;
    const tone=audio.createOscillator(), gain=audio.createGain();
    const t=audio.currentTime;
    tone.type=type; tone.frequency.setValueAtTime(hz,t); tone.frequency.exponentialRampToValueAtTime(hz*.57,t+len);
    gain.gain.setValueAtTime(volume,t); gain.gain.exponentialRampToValueAtTime(.001,t+len);
    tone.connect(gain).connect(audio.destination); tone.start(t); tone.stop(t+len);
  }
  function owns(id) { return run.relics.includes(id); }
  function chargeTime() { return owns('oil') ? .38 : .54; }
  function hasResonance(type, level) { return resonance(run,type)>=level; }
  const currentClass = () => classes[run.job];
  const nearest = (a, list=foes) => list.reduce((best, f)=> !best || distance(a,f)<distance(a,best) ? f : best, null);
  const classFor = () => currentClass().evolution && owns(currentClass().evolution);
  const difficulty = () => config.difficulty;

  function spawnWave() {
    const members=config.waves[wave];
    if (!members) return;
    foes=members.map((data,i)=>{
      const starting=[
        [614,287],[337,336],[729,405],[230,413],[808,250],[458,236],
        [254,270],[687,230],[779,360],[363,447]
      ][i % 10];
      let point=pos(...(data.spawn??starting));
      if (blocked(point,18) || (!data.spawn&&distance(hero,point)<118)) {
        point=nearest(point,[[260,253],[415,236],[590,247],[751,260],[806,322],[239,344],[701,415],[289,449],[762,464],[227,402]].map(([x,y])=>pos(x,y)).filter(p=>!blocked(p,24)&&distance(p,hero)>145)) ?? pos(750,355);
      }
      const health=data.hp*(1+difficulty()*.25);
      return {...point,...data, hp:health,max:health,seed:i,attack:.55+i*.24,wind:0,hit:0,
        face:point.x>hero.x?-1:1,hurt:0,action:'idle',variety:i%3};
    });
    if (config.waves.length>1 && (!config.opening||wave>0)) callbacks.notice(config.transform && wave>0 ? '새로운 형상 · '+members[0].name : `공세 ${wave+1} / ${config.waves.length}`);
  }
  function insideFloor(x,y,vertices) {
    let inside=false;
    for(let i=0,j=vertices.length-1;i<vertices.length;j=i++){
      const [a,b]=vertices[i], [c,d]=vertices[j];
      if((b>y)!==(d>y) && x<(c-a)*(y-b)/(d-b)+a)inside=!inside;
    }
    return inside;
  }
  function blocked(p, margin=12) {
    const floor=layouts[config.layout].floor;
    if(floor && ![[margin,0],[-margin,0],[0,margin*.65],[0,-margin*.65]].every(([x,y])=>insideFloor(p.x+x,p.y+y,floor)))return true;
    const edge=80 + Math.max(0, 320-p.y)*.58 + Math.max(0,p.y-433)*.57;
    if (p.x<edge+margin || p.x>W-edge-margin || p.y<218+margin*.5 || p.y>500-margin*.5) return true;
    return obstacles.some(b=>Math.abs(p.x-b.x)<b.w/2+margin && Math.abs(p.y-b.y)<b.h/2+margin*.6);
  }
  function relocate(entity, dx, dy, margin=12) {
    let moved=false;
    if (dx && !blocked(pos(entity.x+dx,entity.y),margin)) {entity.x+=dx;moved=true;}
    if (dy && !blocked(pos(entity.x,entity.y+dy),margin)) {entity.y+=dy;moved=true;}
    return moved;
  }
  function clearLine(a,b,margin=8) {
    const count=Math.ceil(distance(a,b)/15);
    for(let i=1;i<count;i++) if(blocked(between(a,b,i/count),margin)) return false;
    return true;
  }
  function motion() {
    const x=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0)+touch.x;
    const y=(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-(keys.has('KeyW')||keys.has('ArrowUp')?1:0)+touch.y;
    const pad=navigator.getGamepads?.()[0] || Array.from(navigator.getGamepads?.() ?? []).find(Boolean);
    const ax=pad?.axes[0] ?? 0, ay=pad?.axes[1] ?? 0;
    const dx=x+(Math.abs(ax)>.19?ax:0), dy=y+(Math.abs(ay)>.19?ay:0);
    const norm=Math.max(1,Math.hypot(dx,dy));
    return {x:dx/norm,y:dy/norm};
  }
  function readPad() {
    const pad=Array.from(navigator.getGamepads?.() ?? []).find(Boolean);
    if(!pad) {
      if(gamepadButtons[7]) attackRelease('pad',true);
      gamepadButtons=[];
      return;
    }
    const buttons=pad.buttons.map(b=>b.pressed);
    if(buttons[7]&&!gamepadButtons[7]) {unlockAudio();attackPress('pad');}
    if(!buttons[7]&&gamepadButtons[7]) attackRelease('pad');
    if(buttons[0]&&!gamepadButtons[0]) {unlockAudio();dash();}
    if(buttons[11]&&!gamepadButtons[11]) callbacks.aim();
    if(buttons[9]&&!gamepadButtons[9] && state!=='demo') callbacks.pause();
    gamepadButtons=buttons;
  }
  function exploreStep(dt) {
    time+=dt;
    const m=motion();
    hero.dx=m.x;hero.dy=m.y;
    faceMovement(m);
    relocate(hero,m.x*284*dt,m.y*228*dt);
    updateExit();
  }
  function faceMovement(vector) {
    if(Math.abs(vector.x)>.08)hero.facing=vector.x>0?1:-1;
    if(Math.hypot(vector.x,vector.y)>.12)hero.heading=Math.atan2(vector.y,vector.x);
  }
  function updateExit() {
    const next=exits.find(point=>distance(hero,point)<68 && clearLine(hero,point,5));
    if((next?.id??null)!==closestExit){
      closestExit=next?.id??null;
      callbacks.approach?.(next);
    }
  }
  function step(dt) {
    if(state==='explore'&&!paused){exploreStep(dt);return;}
    if(!canAttack()) return;
    time+=dt; invincible-=dt; attackCooldown-=dt; hero.hit=Math.max(0,hero.hit-dt);
    postHit=Math.max(0,postHit-dt);
    shake=Math.max(0,shake-dt*42); flash=Math.max(0,flash-dt*4);
    const m=motion();
    hero.dx=m.x; hero.dy=m.y;
    if(dashFor<=0)faceMovement(m);
    if (dashFor>0) {
      dashFor-=dt;
      const speed=owns('horizon')?1.2:1;
      relocate(hero,Math.cos(dashAngle)*890*dt*speed,Math.sin(dashAngle)*720*dt*speed);
      if (!reduced&&Math.random()<.7) effects.push({kind:'echo',x:hero.x,y:hero.y,facing:hero.facing,life:.18,max:.18,color:colors.teal});
      if(state==='fight' && (owns('thorns') || hasResonance('dash',3))){
        for (const f of foes.filter(f=>distance(hero,f)<53 && !dashHits.has(f) && clearLine(hero,f))) {
          dashHits.add(f);strike(f,Math.round(currentClass().damage*damageBoost()*(hasResonance('dash',3)?.84:.42)),hero);
        }
        finishWave();
        if(!isFighting())return;
      }
    } else {
      const speed=284*(owns('wing')?1.13:1);
      relocate(hero,m.x*speed*dt,m.y*speed*.79*dt);
    }
    if(queuedAttack && attackCooldown<=0){
      const source=queuedAttack;
      queuedAttack=false;performAttack(false,source);
      if(!canAttack())return;
    }
    if (attackAt!==null && !chargeFired && time-attackAt >= chargeTime() && attackCooldown<=0) {
      chargeFired=true; performAttack(true,attackSource);
      if(!canAttack())return;
    }
    if(state==='prep'){
      updateExit();
      if(time>=hudAt){hudAt=time+.12;updateHUD();}
      return;
    }
    if (run.job==='summoner' && time>=summonAt) {
      summonAt=time+1.18;
      for(let i=0; i<(classFor()?2:1); i++) {
        const origin=moveBy(hero,time*2.7+i*Math.PI,35);
        const enemy=nearest(origin,foes.filter(f=>distance(origin,f)<240 && clearLine(origin,f)));
        if (enemy) {
          strike(enemy,Math.round(currentClass().damage*.47*damageBoost()),origin);
          effects.push({kind:'beam',from:origin,to:enemy,life:.25,max:.25,color:currentClass().color});
        }
      }
    }
    foes.slice().forEach(foe=>enemyStep(foe,dt));
    if (!isFighting()) return;
    updateShots(dt);
    if (!isFighting()) return;
    for(const trap of traps) {
      const phase=(time+trap.x*.012)%5;
      if(phase>3.7 && phase<4.3 && distance(hero,trap)<43) damagePlayer(9,trap);
    }
    if (!isFighting()) return;
    if (foes.length===0 && waveDelay>0 && time>waveDelay) {
      waveDelay=0; wave++; spawnWave();
    }
    if(time>=hudAt) {hudAt=time+.12;updateHUD();}
  }
  function route(foe, dest) {
    if (clearLine(foe,dest,12)) return dest;
    const waypoints=obstacles.flatMap(w=>[-1,1].flatMap(x=>[-1,1].map(y=>pos(w.x+x*(w.w/2+26),w.y+y*(w.h/2+20)))));
    for(const point of layouts[config.layout].waypoints??[])waypoints.push(pos(...point));
    const candidates=waypoints.filter(p=>!blocked(p,16)&&distance(foe,p)>10&&clearLine(foe,p,12));
    let best, score=Infinity;
    for(const p of candidates) {
      const cost=distance(foe,p)*.72+distance(p,dest)+(clearLine(p,dest,12)?0:42);
      if(cost<score){score=cost;best=p;}
    }
    return best ?? dest;
  }
  function enemyStep(foe,dt) {
    if (foe.hp<=0 || !isFighting()) return;
    if(foe.burn?.at<=time){
      strike(foe,foe.burn.damage,hero,0);
      burst(foe.x,foe.y-20,'#fd9a66',7,92);
      foe.burn=null;
      finishWave();
      if(!isFighting()||foe.hp<=0)return;
    }
    if(foe.recoil){
      const speed=foe.recoil;
      relocate(foe,Math.cos(speed.angle)*speed.force*dt,Math.sin(speed.angle)*speed.force*dt/1.22,14);
      speed.force*=Math.exp(-dt*16);
      if(speed.force<18)foe.recoil=null;
    }
    const gap=distance(hero,foe);
    foe.hit=Math.max(0,foe.hit-dt*3); foe.hurt=Math.max(0,foe.hurt-dt);
    const isCaster=foe.kind==='caster' || foe.kind==='dragon' || foe.kind==='serpent' || foe.pattern==='ring';
    const enraged=foe.boss && foe.hp<foe.max*.5;
    if(enraged && !foe.enraged) {foe.enraged=true;burst(foe.x,foe.y-12,colors.crimson,33,180);callbacks.notice(foe.name+' · 분노');}
    const cadence = (enraged ? .67 : 1) * (1-difficulty()*.08);
    foe.attack-=dt;
    if (foe.wind>0) {
      foe.wind-=dt;
      if(foe.wind<=0){
        enemyAttack(foe);
        foe.attack=(foe.boss?1.25:1.45)*cadence;
      }
      return;
    }
    foe.face=hero.x>=foe.x?1:-1;
    if(foe.hurt>0) return;
    const reach=isCaster?(foe.boss?360:265):(foe.boss?98:69);
    if(foe.attack<=0 && gap<reach && clearLine(foe,hero,8)){
      foe.wind=(foe.boss?.62:.53)*cadence;foe.maxWind=foe.wind;foe.target=pos(hero.x,hero.y);foe.direction=angleTo(foe,hero);
      return;
    }
    const delta=foe.speed*(enraged?1.2:1)*(1+difficulty()*.10)*dt;
    if(gap>reach*.72 || !clearLine(foe,hero,8)) {
      const target=route(foe,hero);
      const a=angleTo(foe,target);
      const crowd=foes.some(other=>other!==foe && other.hp>0 && distance(foe,other)<36 && distance(moveBy(foe,a,10),other)<distance(foe,other));
      const dir=a+(crowd?(foe.seed%2?-1:1)*.69:0);
      if (!relocate(foe,Math.cos(dir)*delta,Math.sin(dir)*delta*.82,14)) {
        relocate(foe,Math.cos(a+1.12)*delta,Math.sin(a+1.12)*delta*.82,14);
      }
    }
  }
  function addShot(from,dir,{friendly=false,color=colors.purple,damage=8,pierce=false,range=405,speed=380,area=0,charged=false,peak=false}={}) {
    shots.push({x:from.x,y:from.y,dir,friendly,color,damage,pierce,range,speed,area,charged,peak,healed:false,hit:new Set()});
  }
  function enemyAttack(foe) {
    const force=foe.damage*(1+difficulty()*.27)*(foe.enraged?1.12:1);
    const dir=foe.direction;
    const type=foe.kind;
    const ranged=type==='caster' || type==='dragon' || type==='serpent' || foe.pattern==='ring';
    if (ranged) {
      const angles=foe.pattern==='ring'||type==='dragon' ? Array.from({length:foe.enraged?11:8},(_,i)=>dir+TAU*i/(foe.enraged?11:8))
        : (foe.boss?[-.27,0,.27]:[0]).map(a=>a+dir);
      for(const a of angles) addShot(foe,a,{damage:force,speed:foe.enraged?415:310,color:type==='dragon'?colors.crimson:colors.purple,range:590});
      effects.push({kind:'ring',...pos(foe.x,foe.y),radius:57,life:.32,max:.32,color:colors.purple});
      if(type==='dragon' || type==='serpent') {
        const target=foe.target;
        effects.push({kind:'ring',...target,radius:68,life:.39,max:.39,color:colors.crimson});
        if(distance(hero,target)<68) damagePlayer(force,target);
      }
    } else {
      const radius=foe.boss?101:75;
      const origin=pos(foe.x,foe.y);
      if(foe.boss && foe.pattern==='lunge') {
        for(let i=0;i<6;i++) relocate(foe,Math.cos(dir)*12,Math.sin(dir)*9,15);
      }
      effects.push({kind:'swipe',x:foe.x,y:foe.y-14,angle:dir,radius,color:'#f39574',life:.22,max:.22});
      if((distance(hero,foe)<radius || (foe.boss && distance(hero,origin)<radius)) && clearLine(foe,hero)) damagePlayer(force,foe);
    }
    playTone(ranged?245:101,.14,'triangle',.036);
  }
  function damageBoost() {
    return (1 + run.forge * .13 + (owns('bronze')?.12:0) + (owns('stone')?.08:0) + (owns('rod')?.10:0)
      +(owns('throne')?.15:0)+(owns('vigilant')&&run.hp<run.maxHp*.5?.20:0)) * (1+Math.min(run.level-1,20)*.021);
  }
  function performAttack(charged,source) {
    if(!canAttack())return;
    if(attackCooldown>0){
      if(!charged && attackCooldown<.19)queuedAttack=source;
      return;
    }
    const character=currentClass();
    if (!charged) combo=time-comboAt<.78 ? combo%3+1 : 1;
    else combo=0;
    comboAt=time;
    const peak=combo===3;
    const range=character.range*W*(charged?1.23:peak?1.14:1);
    const damage=Math.round(character.damage*damageBoost()*(charged?2.18+(owns('morning')?.25:0)+(owns('warmth')?.18:0)+(hasResonance('charge',2)?.14:0):peak?1.32+(owns('ember')?.35:0):1));
    const target=aim ? nearest(hero,foes.filter(f=>distance(hero,f)<range+112&&clearLine(hero,f))) : null;
    const aimPoint=target??(state==='prep'&&aim&&distance(hero,targetPost)<range?targetPost:null);
    const dir=aimPoint?angleTo(hero,aimPoint):source==='mouse'?angleTo(hero,screenPoint()):hero.heading;
    hero.facing=Math.cos(dir)>=0?1:-1;
    attackCooldown=character.cooldown*(charged?1.27:hasResonance('combo',2)?.85:1);
    hero.hit=charged?.29:peak?.23:.19;
    hero.swing=hero.hit;hero.swingDir=dir;
    const color=character.color;
    if(state==='prep'){
      const difference=angleTo(hero,targetPost)-dir;
      const facingPost=Math.cos(difference)>.4 || distance(hero,targetPost)<55;
      if(facingPost&&distance(hero,targetPost)<range&&clearLine(hero,targetPost)){
        postHit=.22;
        burst(targetPost.x,targetPost.y-36,colors.gold,charged?23:12,155);
        combatImpact(charged||peak);
      }
    }
    if(run.job==='ranger'||run.job==='mage'){
      const ranger=run.job==='ranger';
      const fans=ranger&&peak ? [-.13,0,.13] : [0];
      for(const offset of fans) addShot(moveBy(hero,dir,17),dir+offset,{friendly:true,color,damage:Math.round(damage*(fans.length>1?.67:1)),speed:ranger?900:580,
        pierce:ranger&&(charged||classFor()),range,charged,peak,area:ranger?0:(charged?classFor()?115:78:peak?58:36)});
      effects.push({kind:'ring',x:hero.x,y:hero.y,radius:ranger?36:53,life:.23,max:.23,color});
    } else {
      const cone=charged||peak ? 1.46 : 1.12;
      const hitters=foes.filter(f=>distance(hero,f)<range && clearLine(hero,f) &&
        (distance(hero,f)<55 || Math.abs(Math.atan2(Math.sin(angleTo(hero,f)-dir),Math.cos(angleTo(hero,f)-dir)))<cone));
      for (const f of hitters) {
        strike(f,damage,hero,charged?(run.job==='warrior'?48:34):peak?24:13);
        applyAttackRelic(f,damage,charged,peak);
      }
      if (run.job==='warrior' && charged && classFor()) addShot(hero,dir,{friendly:true,color,damage:Math.round(damage*.65),speed:580,pierce:true,range:290});
      effects.push({kind:'swipe',x:hero.x,y:hero.y-17,angle:dir,radius:charged?149:peak?124:102,color,life:charged?.39:.27,max:charged?.39:.27});
      if (hitters.length && charged && owns('prayer')) heal(3);
    }
    if(peak && (owns('echo') || hasResonance('combo',3))) {
      addShot(moveBy(hero,dir,18),dir,{friendly:true,color:affinities.combo.color,damage:Math.round(damage*(hasResonance('combo',3)?.60:.36)),speed:525,pierce:true,range:range*1.24});
    }
    if(charged && (owns('ash') || hasResonance('charge',3))) {
      const radius=Math.min(range*.8,hasResonance('charge',3)?185:146);
      for(const f of foes.filter(f=>distance(f,hero)<radius && clearLine(hero,f))) strike(f,Math.round(damage*(hasResonance('charge',3)?.53:.36)),hero);
      effects.push({kind:'ring',x:hero.x,y:hero.y,radius,life:.45,max:.45,color:hasResonance('charge',3)?affinities.charge.color:colors.gold});
    }
    burst(hero.x,hero.y-17,color,charged?20:8,charged?190:120);
    playTone(charged?290:365+combo*45,charged?.24:.097,'triangle',.082);
    if(charged) shake=Math.max(shake,4);
    finishWave();
  }
  function applyAttackRelic(foe, damage, charged, peak) {
    if(foe.hp<=0)return;
    if(charged && owns('shard'))foe.mark=time+2;
    if(peak && owns('flint'))foe.burn={at:time+.27,damage:Math.max(1,Math.round(damage*.24))};
  }
  function combatImpact(heavy) {
    if(!reduced){
      hitStop=Math.max(hitStop,heavy?.069:.034);
      shake=Math.max(shake,heavy?6:3);
    }
    if(time-lastImpactAt>.045){
      lastImpactAt=time;
      playTone(heavy?77:112,heavy?.17:.12,'triangle',heavy?.14:.088);
    }
  }
  function strike(foe,amount,origin,knock=5) {
    if(foe.hp<=0 || state!=='fight') return;
    if(foe.mark>=time){amount=Math.round(amount*1.2);foe.mark=0;}
    foe.hp-=amount;foe.hit=1;
    const impact=knock>=24||foe.hp<=0;
    foe.hurt=impact&&!foe.boss?.16:.09;
    if(knock>0)foe.recoil={angle:angleTo(origin,foe),force:knock*17*(foe.boss?.28:1)};
    if(impact&&!foe.boss&&foe.wind>0){
      foe.wind=0;
      foe.attack=Math.max(foe.attack,.34);
    }
    burst(foe.x,foe.y-30,foe.boss?'#f6b278':'#f9d286',impact?18:10,impact?205:144);
    if(impact) effects.push({kind:'ring',x:foe.x,y:foe.y,radius:38,life:.24,max:.24,color:'#ffd896'});
    combatImpact(impact);
    effects.push({kind:'text',x:foe.x,y:foe.y-55,text:Math.round(amount),life:.68,max:.68,color:'#ffe5ab'});
    if(foe.hp<=0) {
      burst(foe.x,foe.y-29,foe.kind==='caster'?colors.purple:colors.gold,24,139);
      run.coins+=(foe.boss?8:4)*(owns('token')?2:1);
      run.kills++;
      if(owns('manna')) heal(2);
    }
  }
  function finishWave() {
    if(state!=='fight' || waveDelay>0) return;
    foes=foes.filter(foe=>foe.hp>0);
    if(foes.length) return;
    shots=[];
    if(wave+1<config.waves.length){waveDelay=time+(config.opening?.66:.9);return;}
    state='won'; releaseControls();
    if(owns('manna')) heal(5);
    playTone(540,.38,'sine',.10);
    updateHUD();
    callbacks.won();
  }
  function heal(amount) {run.hp=Math.min(run.maxHp,run.hp+Math.round(amount*(owns('linen')?1.10:1)));}
  function damagePlayer(amount,source) {
    if(invincible>0 || state!=='fight') return;
    const guarded=hasResonance('guard',2) ? hasResonance('guard',3)&&run.hp<run.maxHp*.5?.80:.90 : 1;
    const shield=guarded*(owns('robe')?.80:1)*(owns('seal')?.88:1)*(owns('veil')?.87:1)*(owns('linen')?.91:1)*(1-Math.min(run.armor,5)*.066);
    const damage=Math.max(1,Math.round(amount*shield));
    run.hp=Math.max(0,run.hp-damage); invincible=.63; flash=.49; shake=8;
    const dir=angleTo(source,hero);
    relocate(hero,Math.cos(dir)*15,Math.sin(dir)*13);
    burst(hero.x,hero.y-25,colors.crimson,15,160);
    effects.push({kind:'text',x:hero.x,y:hero.y-66,text:'−'+damage,life:.63,max:.63,color:'#fba897'});
    playTone(83,.23,'sawtooth',.039);
    if(run.hp>0)return;
    if(owns('crown')&&!run.revived){run.revived=true;heal(Math.round(run.maxHp*.38));invincible=2;callbacks.notice('생명의 면류관');return;}
    state='lost';releaseControls();updateHUD();callbacks.lost();
  }
  function updateShots(dt) {
    for(const shot of shots.slice()){
      const movement=shot.speed*dt;
      const next=moveBy(shot,shot.dir,movement);
      shot.range-=movement;shot.x=next.x;shot.y=next.y;
      const collision=blocked(shot,2);
      if(!shot.friendly) {
        if(distance(shot,hero)<23){damagePlayer(shot.damage,shot);shot.range=-1;}
        if(collision) shot.range=-1;
        continue;
      }
      const hit=foes.filter(f=>f.hp>0&&!shot.hit.has(f)&&distance(shot,f)<(f.boss?38:28)).sort((a,b)=>distance(shot,a)-distance(shot,b))[0];
      if(shot.area && (hit || collision || shot.range<=0)){
        const victims=foes.filter(f=>f.hp>0&&distance(shot,f)<shot.area&&clearLine(shot,f,3));
        for(const f of victims){strike(f,shot.damage,shot);applyAttackRelic(f,shot.damage,shot.charged,shot.peak);}
        if(victims.length&&shot.charged&&owns('prayer'))heal(3);
        effects.push({kind:'ring',x:shot.x,y:shot.y,radius:shot.area,life:.33,max:.33,color:shot.color});
        burst(shot.x,shot.y-11,shot.color,16,118);
        shot.range=-1;
      } else if(hit) {
        strike(hit,shot.damage,shot);shot.hit.add(hit);applyAttackRelic(hit,shot.damage,shot.charged,shot.peak);
        if(shot.charged&&!shot.healed&&owns('prayer')){heal(3);shot.healed=true;}
        if(!shot.pierce) shot.range=-1;
      } else if(collision) shot.range=-1;
    }
    shots=shots.filter(shot=>shot.range>0);
    finishWave();
  }
  function updateHUD() {
    if(!run)return;
    const bosses=foes.filter(f=>f.boss&&f.hp>0);
    callbacks.hud({enemies:foes.length,bosses,dash:clamp((time-dashAt)/dashCooldown(),0,1),charge:attackAt===null?0:clamp((time-attackAt)/chargeTime(),0,1)});
  }
  function burst(x,y,color,count,speed) {
    for(let i=0;i<count;i++){
      const a=Math.random()*TAU, v=speed*(.18+Math.random()*.84), life=.22+Math.random()*.47;
      effects.push({kind:'spark',x,y,color,vx:Math.cos(a)*v,vy:Math.sin(a)*v*.6-25,life,max:life,r:1+Math.random()*2.5});
    }
  }
  function updateEffects(dt) {
    for(const fx of effects){
      fx.life-=dt;
      if(fx.kind==='spark'){fx.x+=fx.vx*dt;fx.y+=fx.vy*dt;fx.vy+=93*dt;}
      if(fx.kind==='text')fx.y-=39*dt;
    }
    effects=effects.filter(fx=>fx.life>0);
  }
  function ellipse(x,y,rx,ry,color) {
    ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,TAU);ctx.fillStyle=color;ctx.fill();
  }
  function ring(x,y,rx,ry,color,width=1.5) {
    ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,TAU);ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
  }
  function poly(points,fill,stroke) {
    const path=new Path2D();
    points.forEach(([x,y],i)=>i?path.lineTo(x,y):path.moveTo(x,y));path.closePath();
    if(fill){ctx.fillStyle=fill;ctx.fill(path);}
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke(path);}
  }
  function paintWall(w) {
    const {x,y,z,seed}=w;
    const a=w.w/2+3,b=w.h*.31+4;
    const depth=z*.74;
    ellipse(x+8,y+5,a+8,b+8,'#101a1a70');
    if(ruinSheet.complete&&ruinSheet.naturalWidth){
      const horizontal=w.w>w.h*1.4, vertical=w.h>w.w*1.5;
      const type=horizontal?1:vertical?2:seed%2?0:3;
      const [sx,sy,sw,sh]=ruins[type];
      const width=w.w+(vertical?38:horizontal?16:21),height=z*(horizontal?.64:.89)+w.h*(vertical?.56:.25);
      const scale=ruinSheet.naturalWidth/1263;
      ctx.drawImage(ruinSheet,sx*scale,sy*scale,sw*scale,sh*scale,x-width/2,y-height+b,width,height);
      return;
    }
    const tint=['#64736a','#665f63','#646b63','#667169'][seed%4];
    const baseTop=[[x-a,y-depth],[x-a*.28,y-b-depth],[x+a,y-b*.25-depth],[x+a*.29,y+b-depth]];
    const left=[baseTop[0],baseTop[3],[x+a*.29,y+b],[x-a,y]];
    const right=[baseTop[3],baseTop[2],[x+a,y-b*.25],[x+a*.29,y+b]];
    poly(left,'#394642','#192323');poly(right,'#2a3834','#182624');poly(baseTop,tint,'#92a397');
    const width=Math.max(1,Math.round(w.w/29));
    for(let i=1;i<width;i++){
      const f=i/width;
      ctx.strokeStyle='#26312f';ctx.lineWidth=1.4;ctx.beginPath();
      const top=between(pos(...baseTop[0]),pos(...baseTop[3]),f), edge=between(pos(...baseTop[1]),pos(...baseTop[2]),f);
      ctx.moveTo(top.x,top.y+depth*(i%2));ctx.lineTo(top.x,top.y+depth*((i%2)+1)/2);
      ctx.moveTo(top.x,top.y);ctx.lineTo(edge.x,edge.y);ctx.stroke();
    }
    for(let row=1; row<=Math.floor(depth/13);row++){
      const h=row*13;
      ctx.strokeStyle='#1a2927';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x-a,y-depth+h);ctx.lineTo(x+a*.29,y+b-depth+h);ctx.lineTo(x+a,y-b*.25-depth+h);ctx.stroke();
      ctx.strokeStyle='#75807955';ctx.beginPath();ctx.moveTo(x-a+1,y-depth+h+1.7);ctx.lineTo(x+a*.29,y+b-depth+h+1.7);ctx.stroke();
    }
    for(let i=0;i<7;i++){
      const xn=x+(Math.sin((seed+1)*(i+1)*43.3))*(a*.82);
      const yn=y+Math.cos(i*42)*b*.5;
      poly([[xn-5,yn],[xn-2,yn-5],[xn+4,yn-4],[xn+10,yn+4],[xn,yn+6]],i%2?'#667a46':'#465738');
    }
    if(w.z>55){
      const fx=x+a*.08, fy=y-depth+2;
      ellipse(fx,fy-6,11,9,'#e0ad5d19');
      ctx.strokeStyle='#c8b384';ctx.beginPath();ctx.moveTo(fx,fy);ctx.lineTo(fx,fy-10);ctx.stroke();
      ellipse(fx,fy-11+Math.sin(age*7+seed),2.3,4.5,'#fce19c');
    }
  }
  function paintTrap(trap) {
    const phase=(time+trap.x*.012)%5;
    const warn=phase>2.75 && phase<4.3;
    ring(trap.x,trap.y,29,17,warn?'#e8b675aa':'#72948669',1.6);
    ring(trap.x,trap.y,21,12,warn?'#ffb166b3':'#405951a4');
    poly([[trap.x-12,trap.y],[trap.x,trap.y-8],[trap.x+12,trap.y],[trap.x,trap.y+8]],warn?'#b7713d93':'#203b35bc');
    if(phase>3.7&&phase<4.3){
      for(let i=-2;i<=2;i++) poly([[trap.x+i*9-4,trap.y+3],[trap.x+i*9,trap.y-12-Math.abs(i)*3],[trap.x+i*9+4,trap.y+3]],'#dcc591','#9d623e');
    }
  }
  function renderSprite(index,x,y,height,flip=1,alpha=1,hit=0,tilt=0) {
    const [sheetIndex,,nx,ny,nw,nh]=sprites[index];
    const sheet=sheets[sheetIndex];
    ctx.save();
    ctx.globalAlpha=alpha;ctx.translate(x,y);ctx.scale(flip,1);ctx.rotate(tilt);
    ctx.filter=hit>0?`brightness(${1+hit*.65}) saturate(${.91+hit*.38})`:'brightness(1.06) saturate(1.11) contrast(.96)';
    if (sheet.complete && sheet.naturalWidth) {
      const sx=nx*sheet.naturalWidth, sy=ny*sheet.naturalHeight;
      const sw=nw*sheet.naturalWidth, sh=nh*sheet.naturalHeight, width=height*sw/sh;
      const shift=index===6?.045:index===8?-.025:index===9?-.028:0;
      ctx.drawImage(sheet,sx,sy,sw,sh,width*(-.5-shift),-height+(index>5?3:0),width,height);
    } else {
      poly([[-height*.18,0],[-height*.16,-height*.61],[0,-height*.94],[height*.16,-height*.61],[height*.18,0]],index===0?'#98b4a1':'#874354','#2e3b31');
    }
    ctx.restore();
  }
  function pilgrimSprite(index) {
    const armored=hasEarnedArmor(run);
    const atlas=sheets[armored?4:3];
    if(!atlas.naturalWidth)return index;
    const offset=armored?15:10;
    return offset+(index===0?0:index-5);
  }
  function actor(entity,isHero=false,preview=false) {
    const {x,y}=entity;
    const boss=entity.boss;
    const creature=entity.kind==='dragon'||entity.kind==='serpent';
    const activeMotion=isHero&&!preview&&(Math.abs(entity.dx)+Math.abs(entity.dy)>.1 || dashFor>0);
    const bob=reduced?0:Math.sin(age*(activeMotion?19:4)+(entity.seed??0)*1.7)*(activeMotion?2.5:1.6);
    const height=isHero?79:creature?145:boss?113:entity.kind==='caster'?75:79;
    const w=creature?58:boss?29:22;
    ellipse(x+2,y+1,w+3,w*.37,'#050808aa');
    ellipse(x+6,y+3,w+7,w*.27,'#110e1195');
    if(isHero){
      const color=preview?'#ecc87c':currentClass().color;
      ring(x,y+1,24,11,color+'97',1.5);ring(x,y+1,18,8,'#fff3a948',1);
      if(!preview && (attackAt!==null||classFor())){
        const percent=attackAt!==null?clamp((time-attackAt)/chargeTime(),0,1):.15;
        ring(x,y-1,30+7*percent,13+3*percent,color+'ad',1+2.2*percent);
      }
      if(!preview&&run.job==='summoner'){
        for(let i=0;i<(classFor()?2:1);i++){
          const spirit=moveBy(entity,age*2.7+i*Math.PI,37);
          ellipse(spirit.x,spirit.y-39,11,12,'#88ffb746');ellipse(spirit.x,spirit.y-39,5,7,'#c0ffce');
        }
      }
    }else{
      const color=entity.kind==='caster' ? '#c98ddd' : entity.enraged ? '#ff645f' : '#cf6d65';
      ring(x,y+1,w-3,w*.35,color+'a8',1.5);
      if(entity.enraged)ring(x,y+1,w+4,w*.47,'#ff83597e',2.6);
      if(entity.wind>0) {
        const ratio=1-entity.wind/entity.maxWind;
        const target=entity.kind==='caster'||creature||entity.pattern==='ring'?entity.target:entity;
        ellipse(target.x,target.y,67,29,'#aa332736');
        ring(target.x,target.y,49+ratio*24,22+ratio*11,'#ee8773bc',2);
      }
    }
    let sprite=isHero?0:entity.kind==='dragon'?4:entity.kind==='serpent'?5:boss?3:entity.kind==='caster'?2:1;
    if(isHero && sheets[2].complete && sheets[2].naturalWidth) {
      if(preview){
        if((age*.88)%1<.50) sprite=9;
      }else if(entity.hit>0) sprite=9;
      else if(attackAt!==null && !chargeFired) sprite=8;
      else if(activeMotion) sprite=6+Math.floor(time*12)%2;
    }
    if(!isHero && entity.name==='옛 사람')sprite=0;
    const facing=(isHero||sprite===3 ? entity.facing??entity.face??1 : -(entity.face??-1));
    const alpha=isHero&&!preview&&invincible>0&&flash>0&&!reduced ? .68+Math.abs(Math.sin(age*31))*.32 : 1;
        const lunge=isHero&&entity.hit>0?moveBy(entity,entity.swingDir||0,Math.sin(entity.hit/(entity.swing||1)*Math.PI)*16):entity;
    renderSprite(isHero?pilgrimSprite(sprite):sprite,lunge.x,lunge.y-1+bob,sprite===9?height*.88:sprite>5?height*1.02:height,facing,alpha,isHero?Math.min(.27,entity.hit*1.1):entity.hit??0,isHero?entity.dx*.045:0);
    if(isHero&&!preview&&run.job!=='pilgrim'){
      const c=currentClass();
      const fx=lunge.x+facing*(18+(entity.hit>0?14:0)),fy=lunge.y-36;
      ring(fx,fy,7,4,c.color+'aa',1.8);
      if(classFor())ellipse(fx,fy,3,3,c.color);
    }
    if (!isHero){
      const width=boss?49:37, top=y-height+1+bob;
      ctx.fillStyle='#25181cdd';ctx.fillRect(x-width/2-1,top-2,width+2,6);
      ctx.fillStyle=entity.kind==='caster'?'#c68bd5':'#dc7772';ctx.fillRect(x-width/2,top,width*clamp(entity.hp/entity.max,0,1),2);
      if(boss){ctx.fillStyle='#efe0be';ctx.font='600 11px system-ui';ctx.textAlign='center';ctx.fillText(entity.name,x,top-7);}
    }
  }
  function swipe(fx) {
    const phase=1-fx.life/fx.max;
    ctx.save();ctx.translate(fx.x,fx.y);ctx.scale(1,.61);ctx.rotate(fx.angle);
    ctx.globalAlpha=Math.max(0,(1-phase)*1.35);
    const radius=fx.radius*(.64+phase*.39);
    const start=-1.0+phase*.43, end=.54+phase*.52;
    const grd=ctx.createRadialGradient(0,0,radius*.57,0,0,radius);
    grd.addColorStop(0,fx.color+'05');grd.addColorStop(.75,fx.color+'7d');grd.addColorStop(.96,fx.color+'ee');grd.addColorStop(1,'#fff7cce8');
    ctx.beginPath();ctx.arc(0,0,radius,start,end);ctx.quadraticCurveTo(Math.cos(end)*radius*.81,Math.sin(end)*radius*.75,0,0);
    ctx.quadraticCurveTo(Math.cos(start)*radius*.37,Math.sin(start)*radius*.57,Math.cos(start)*radius,Math.sin(start)*radius);ctx.fillStyle=grd;ctx.fill();
    ctx.strokeStyle='#fffab4';ctx.lineWidth=2.8;ctx.shadowColor=fx.color;ctx.shadowBlur=13;ctx.beginPath();ctx.arc(0,0,radius,start+.10,end-.09);ctx.stroke();
    ctx.strokeStyle=fx.color+'c4';ctx.lineWidth=1;ctx.beginPath();ctx.arc(0,0,radius+8,start+.13,end+.12);ctx.stroke();
    ctx.restore();
  }
  function paintEffects() {
    for(const shot of shots){
      const y=shot.y-25;
      const tail=moveBy(shot,shot.dir,-18);
      ctx.lineWidth=shot.friendly?3:4;ctx.strokeStyle=shot.color+'bc';ctx.beginPath();ctx.moveTo(tail.x,tail.y-25);ctx.lineTo(shot.x,y);ctx.stroke();
      ellipse(shot.x,y,7,5,shot.color+'59');ellipse(shot.x,y,4,3,shot.color);
    }
    for(const fx of effects){
      const p=fx.life/fx.max;
      ctx.save();ctx.globalAlpha=Math.min(1,p*1.8);
      if(fx.kind==='spark'){
        ctx.shadowColor=fx.color;ctx.shadowBlur=reduced?0:9;ellipse(fx.x,fx.y,fx.r,fx.r*.7,fx.color);
      }else if(fx.kind==='swipe'){swipe(fx);}
      else if(fx.kind==='echo'){
        renderSprite(pilgrimSprite(sheets[2].complete&&sheets[2].naturalWidth?6:0),fx.x,fx.y,79,fx.facing,p*.24,0);
        ring(fx.x,fx.y,19,8,fx.color,1);
      }
      else if(fx.kind==='ring'){
        ring(fx.x,fx.y,fx.radius*(.47+(1-p)*.72),fx.radius*(.28+(1-p)*.27),fx.color,2+p*3);
      }else if(fx.kind==='beam'){
        ctx.strokeStyle=fx.color;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(fx.from.x,fx.from.y-36);ctx.lineTo(fx.to.x,fx.to.y-38);ctx.stroke();
      }else{
        ctx.textAlign='center';ctx.font='bold 19px Georgia';ctx.lineWidth=3;ctx.strokeStyle='#281f18';ctx.strokeText(fx.text,fx.x,fx.y);ctx.fillStyle=fx.color;ctx.fillText(fx.text,fx.x,fx.y);
      }
      ctx.restore();
    }
  }
  function atmosphere() {
    for(const m of motes){
      const x=(m.x+age*(m.f+3))%W,y=(m.y-age*(m.f+1)*2+H*9)%H;
      const alpha=(Math.sin(age*.75+m.x)*.5+.5)*.63;
      if(alpha<.17)continue;
      const color=m.f===1?'#d0ebac':'#ffd184';
      ctx.globalAlpha=alpha;
      if(m.r>1.45 && !reduced){ctx.shadowBlur=8;ctx.shadowColor=color;}
      ellipse(x,y,m.r,m.r*.8,color);
      ctx.shadowBlur=0;
    }
    ctx.globalAlpha=1;
  }
  function demoFrame() {
    paintWall({x:304,y:320,w:37,h:39,z:59,seed:4});
    for (const foe of [...previewMonsters.slice(0,2),previewHero,previewMonsters[2]]) actor(foe,foe===previewHero,true);
    paintWall({x:752,y:398,w:91,h:29,z:39,seed:2});
    const phase=reduced?.25:(age*.88)%1;
    if(phase<.83){
      swipe({x:514,y:360,angle:.00,radius:141,color:'#ffdb86',life:1-phase*.88,max:1});
      const amount=reduced?15:29;
      for(let i=0;i<amount;i++){
        const seed=i*64.125;
        const spread=Math.sin(seed)*.83;
        const x=527+Math.cos(spread)*((i%7)*15+phase*71),y=357+Math.sin(seed*1.21)*((i%8)*5+phase*28);
        ctx.globalAlpha=(.73-phase*.76)*(.35+(i%7)/11);
        ctx.shadowColor='#fac762';ctx.shadowBlur=9;
        ellipse(x,y,(i%3)*.74+.9,1+(i%2),'#ffd47f');
      }
      ctx.shadowBlur=0;ctx.globalAlpha=1;
    }
  }
  function draw() {
    const scale=cameraScale();
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,viewportWidth,viewportHeight);
    ctx.save();
    ctx.translate(viewportWidth*.5,viewportHeight*.5);
    ctx.scale(scale,scale);
    ctx.translate(-camera.x,-camera.y);
    if(!reduced&&shake>0)ctx.translate(Math.sin(age*140)*shake,Math.cos(age*103)*shake*.6);
    if(scene?.complete&&scene.naturalWidth){
      const sourceHeight=Math.min(scene.naturalHeight,scene.naturalWidth*H/W);
      const sourceWidth=sourceHeight*W/H;
      ctx.drawImage(scene,(scene.naturalWidth-sourceWidth)/2,(scene.naturalHeight-sourceHeight)*.52,sourceWidth,sourceHeight,0,0,W,H);
      ctx.fillStyle='#09120c12';ctx.fillRect(0,0,W,H);
    }
    if(state==='demo')demoFrame();
    else if(hero){
      const floor=layouts[config.layout].floor;
      if(floor)paintFloorEdge(floor);
      for(const trap of traps)paintTrap(trap);
      if(state==='explore'||state==='prep')for(const exit of exits){
        const active=exit.id===closestExit;
        ellipse(exit.x,exit.y,37,17,active?'#d3ae6e4b':'#121c1b8f');
        ring(exit.x,exit.y,37,17,active?'#ffdb8d':'#9ac2ad',active?2.6:1.5);
        const h=35+(reduced?0:Math.sin(age*4+exit.x)*4);
        poly([[exit.x-7,exit.y-h],[exit.x,exit.y-h-9],[exit.x+7,exit.y-h],[exit.x,exit.y-h+9]],'#eac486','#fff0b9');
        ctx.textAlign='center';ctx.font='700 13px system-ui';ctx.strokeStyle='#0a1614';ctx.lineWidth=5;
        ctx.strokeText(exit.name,exit.x,exit.y-54);ctx.fillStyle='#ece3c7';ctx.fillText(exit.name,exit.x,exit.y-54);
      }
      const props=obstacles.map(w=>({y:w.y+10,kind:'wall',w}));
      if(state==='prep')props.push({...targetPost,kind:'target'});
      const layers=[...props,...foes,hero].sort((a,b)=>a.y-b.y);
      for(const layer of layers) {
        if(layer.kind==='wall')paintWall(layer.w);
        else if(layer.kind==='target')paintPracticePost();
        else actor(layer,layer===hero);
      }
      paintEffects();
    }
    atmosphere();
    ctx.restore();
    if(flash>0&&!reduced){ctx.fillStyle=`rgba(147,39,46,${flash*.31})`;ctx.fillRect(0,0,viewportWidth,viewportHeight);}
  }
  function paintFloorEdge(floor) {
    const path=new Path2D();
    floor.forEach(([x,y],i)=>i?path.lineTo(x,y):path.moveTo(x,y));
    path.closePath();
    const shadows=new Path2D(path);
    shadows.rect(0,0,W,H);
    ctx.fillStyle='#09252197';ctx.fill(shadows,'evenodd');
    ctx.lineWidth=6;ctx.strokeStyle='#131e19d9';ctx.stroke(path);
    ctx.lineWidth=1.6;ctx.strokeStyle='#a6b39570';ctx.stroke(path);
  }
  function paintPracticePost() {
    const {x,y}=targetPost;
    ctx.textAlign='center';ctx.font='700 13px system-ui';
    ctx.lineWidth=4;ctx.strokeStyle='#0a1614';ctx.strokeText('연습 표적',x,y-73);
    ctx.fillStyle='#f5e8c9';ctx.fillText('연습 표적',x,y-73);
    ellipse(x,y,24,10,'#10120d99');
    ctx.save();ctx.translate(x,y);
    ctx.rotate(postHit ? Math.sin(postHit*40)*.14 : 0);
    ctx.fillStyle='#9d7750';ctx.fillRect(-5,-49,10,49);
    ctx.fillStyle='#583c27';ctx.fillRect(1,-48,4,47);
    ring(0,-43,15,16,'#272719',4);
    ellipse(0,-43,14,15,postHit?'#fff1bb':'#c99d60');
    ring(0,-43,8,8,'#614b33',2);
    ctx.restore();
  }
  function frame(now) {
    const dt=Math.min(.036,(now-last)/1000||0);
    last=now;age+=dt;
    readPad();
    if(hitStop>0&&!paused)hitStop-=dt;
    else step(dt);
    if(!paused){updateEffects(dt);updateCamera(dt);}
    draw();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return {start,explore,prepare,demo,setScene,setPause,setSettings,unlockAudio,cue,attackPress,attackRelease,dash,isFighting,canAttack,releaseControls,keys,touch,pointer};
}
