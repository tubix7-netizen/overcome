import {dangerGroundColor,drawDangerRim,drawPlayerRim,drawCinderTrail} from './ground-cues.js';
import {packColor, hexColor} from './sprite-batch.js';
import {TAU, clamp, point} from './fx-shape.js';
// Use the red boundary for the hit area and directional or timing marks
// inside it. Decoration stays clear of the boundary and its gaps.
const HOT = dangerGroundColor, CORE = '#ed3448', INK = '#1d0308', WHITE = '#ffd9c4';
const SEAL = ['#47cdb3', '#9effe6', '#effffb'];
const BREAKABLE_SEAL = ['#b687ff', '#e7aaff', '#fff0ff'];
const Y = .2;
function lit(hex, k) {
  const c = hexColor(hex);
  return packColor(c[0]*k, c[1]*k, c[2]*k, 0);
}
function paint(hex, coverage) {
  const c = hexColor(hex), a = clamp(coverage);
  return packColor(c[0]*a, c[1]*a, c[2]*a, a);
}
function arcPoints(x, z, r, from, to, steps, y = Y) {
  const out = [];
  for (let i = 0; i <= steps; i++) out.push(point(x, y, z, Math.max(0, r), from + (to - from)*i/steps));
  return out;
}
// A filled annular sector; the outer edge maps to texture top.
function sector(sb, x, z, outer, inner, from, to, color, sprite, steps, y = Y) {
  if (outer <= inner + .001) return;
  sb.band(arcPoints(x, z, outer, from, to, steps, y), arcPoints(x, z, inner, from, to, steps, y), color, sprite);
}
function rim(sb, x, z, r, from, to, steps, k, color = HOT) {
  sector(sb, x, z, r + .12, r - .12, from, to, paint(INK, k*.68), 'groundStroke', steps);
  sector(sb, x, z, r + .065, r - .065, from, to, paint(color, k), 'groundStroke', steps, Y + .006);
}
function edgeLine(sb, ax, az, bx, bz, k, color = HOT) {
  sb.ribbon([[ax, Y - .004, az], [bx, Y - .004, bz]], .26, paint(INK, k*.68), 'groundStroke', 'flat');
  sb.ribbon([[ax, Y + .006, az], [bx, Y + .006, bz]], .13, paint(color, k), 'groundStroke', 'flat');
}
const imminent=f=>f.moving||f.progress>=.75||Number.isFinite(f.warningRemaining)&&f.warningRemaining<=.24;
const focusCount=2,quietOpacity=.68;
const urgency=p=>.43+.57*clamp((p-.32)/.68);

function zone(sb, f, t, pass, opacity=1) {
  const {x, z} = f, r = Math.max(.2, f.radius || 1), p = clamp(f.progress), beat = urgency(p);
  const inner = Math.max(0, Math.min(r, f.innerRadius || 0));
  const half = Math.min(Math.PI, f.halfAngle ?? Math.PI), a = f.angle || 0, full = half >= Math.PI - 1e-3;
  const from = full ? 0 : a - half, to = full ? TAU : a + half;
  const steps = Math.max(8, Math.ceil(32*half/Math.PI));
  const appear = clamp(p*7)*opacity;
  if(!appear)return;
  if(pass!=='outline')sector(sb,x,z,r,inner,from,to,paint(CORE,(f.moving?.44:.08+.16*p)*appear),'zone',steps);
  if(pass!=='fill'){
    const strength=imminent(f)?Math.max(.90,beat):beat*appear;
    if(full){
      drawDangerRim(sb,x,z,r,strength,Y+.008);
      if(inner)drawDangerRim(sb,x,z,inner,strength,Y+.008);
    }else{
      rim(sb,x,z,r,from,to,steps,strength);
      if(inner)rim(sb,x,z,inner,from,to,steps,strength);
      for(const edge of [from,to]){
        const [ex,,ez]=point(x,Y,z,r,edge),[ix,,iz]=point(x,Y,z,inner,edge);
        edgeLine(sb,ix,iz,ex,ez,strength);
      }
    }
  }
  if(pass==='outline')return;
  if(f.turnArc){
    const tip=f.moving?a:a+f.turnArc*(p-.5);
    const [ix,,iz]=point(x,Y, z,inner,tip),[ox,,oz]=point(x,Y,z,r,tip);
    edgeLine(sb,ix,iz,ox,oz,.9*appear,WHITE);
    const [mx,,mz]=point(x,Y,z,(r+inner)/2,tip);
    sb.decal(mx,Y+.014,mz,.65,'chev',lit(WHITE,.95*appear),tip+Math.sign(f.turnArc)*Math.PI/2);
  }else if(f.rippleDirection){
    const next=inner+(r-inner)*(f.rippleDirection===1?p:1-p);
    sector(sb,x,z,next+.05,next-.05,0,TAU,lit(WHITE,.76*appear),'trail',steps,Y+.008);
  }
  if (!full) {
    // A leading chevron shows the direction without a second sweep outline.
    if (!f.turnArc) {
      const u = (t*1.4) % 1, d = inner + (r-inner)*(.18 + .7*u), fade = Math.sin(Math.PI*u);
      const [cx, , cz] = point(x, Y + .01, z, d, a);
      sb.decal(cx, Y + .01, cz, Math.min(1.1, .35 + r*.22), 'chev', lit(WHITE, .7*fade*appear), a);
    }
  } else if(!f.moving && !f.rippleDirection){
    // Fixed studs fill one by one like a fuse. Keep them inside the danger area.
    const n = Math.max(5, Math.min(12, Math.round(r*3)));
    const ring = r - Math.min(r*.1, (r-inner)*.4);
    for (let k = 0; k < n; k++) {
      const a = -Math.PI/2 + k*TAU/n, passed = k < p*n;
      const [sx, , sz] = point(x, Y + .01, z, ring, a);
      sb.decal(sx, Y + .01, sz, Math.min(.24, r*.31), 'dot', lit(passed ? WHITE : HOT, (passed ? .68 : .3)*appear), a);
    }
  }
}

function lane(sb, f, t, pass, opacity=1) {
  const {x, z} = f, a = f.angle || 0, len = Math.max(.1, f.range || 1), w = Math.max(.1, f.radius || .4);
  const p = clamp(f.progress), beat = urgency(p), appear = clamp(p*7)*opacity;
  if(!appear)return;
  const dx = Math.sin(a), dz = Math.cos(a), sx = Math.cos(a), sz = -Math.sin(a);
  const along = (d, side = 0, y = Y) => [x + dx*d + sx*side, y, z + dz*d + sz*side];
  if(pass!=='outline')sb.ribbon([along(0),along(len)],w*2,paint(CORE,(.08+.15*p)*appear),'lane','flat');
  if(pass!=='fill'){
    const strength=imminent(f)?Math.max(.90,beat):beat*appear;
    for(const side of [-1,1]){
      const [ax,,az]=along(0,side*w),[bx,,bz]=along(len,side*w);
      edgeLine(sb,ax,az,bx,bz,strength);
    }
    const [ex,,ez]=along(len,-w),[fx,,fz]=along(len,w);
    edgeLine(sb,ex,ez,fx,fz,strength);
  }
  if(pass==='outline')return;
  // The crossbar and arrows show direction and timing.
  const front = len*Math.pow(p, .85);
  if (p > .12 && front < len - .015) {
    sb.ribbon([along(front, -w, Y+.008), along(front, w, Y+.008)], .11, lit(WHITE, .62*appear*beat), 'trail', 'flat');
  }
  const size = Math.min(1.1, w*1.5), spacing = Math.max(1.2, size*1.6, len/5), shift = (t*3.2) % spacing;
  for (let d = shift; d < len - size*.3; d += spacing) {
    const fade = Math.min(1, d/.6, (len - d)/.6);
    const [cx, , cz] = along(d, 0, Y + .01);
    sb.decal(cx, Y + .01, cz, size, 'chev', lit(WHITE, .65*fade*appear*beat), a);
  }
}

function releasedBeam(sb, f, pass) {
  const p=clamp(f.progress),strength=Math.pow(1-p,1.7),y=Y+.025;
  const line=[[f.x,y,f.z],[f.toX,y,f.toZ]];
  if(pass!=='outline'){
    sb.ribbon(line,f.radius*2,paint(CORE,.54*strength),'lane','flat');
    sb.ribbon(line,.11+f.radius*.36,lit(WHITE,1.75*strength),'trail','flat');
  }
  if(pass==='fill')return;
  for(const side of [-1,1]){
    const dx=Math.cos(f.angle)*f.radius*side,dz=-Math.sin(f.angle)*f.radius*side;
    edgeLine(sb,f.x+dx,f.z+dz,f.toX+dx,f.toZ+dz,strength*.75,CORE);
  }
}

// The teal seal responds to movement. Violet marks the attackable anchors.
function seal(sb, f, t) {
  const {x, z} = f, r = Math.max(.3, f.radius || 1), p = clamp(f.progress), appear = clamp(p*6);
  const palette=f.anchor?BREAKABLE_SEAL:SEAL;
  sb.decal(x, Y, z, r*1.18, 'rune', lit(palette[0], .44*appear), t*.6);
  rim(sb, x, z, r, 0, TAU, 24, .85*appear, palette[1]);
  for(let i=0;i<4;i++){
    const angle=i*TAU/4;
    const notch=point(x,Y+.015,z,r*.88,angle);
    const filled=p>=i/4;
    sb.decal(notch[0],notch[1],notch[2],r*.32,'chev',
      lit(filled?palette[2]:palette[0],appear*(filled?.86:.30)),angle+Math.PI);
  }
}

// Buffs, seals and other non-damaging rings keep their own colors.
function ring(sb, f) {
  const {x, z} = f, r = Math.max(.15, f.radius || .5), p = clamp(f.progress), color = f.color || '#ffd890';
  sb.decal(x, .16, z, r*2/.82, 'ring', lit(color, .42*(1-p)));
}

function visible(f,inView){
  if(!inView)return true;
  let {x,z}=f,radius=(f.radius||1)+.45;
  if(f.type==='dangerLane'){
    const half=(f.range||1)/2;
    x+=Math.sin(f.angle||0)*half;z+=Math.cos(f.angle||0)*half;radius+=half;
  }else if(f.type==='beam'){
    const dx=f.toX-x,dz=f.toZ-z;
    x+=dx/2;z+=dz/2;radius+=Math.hypot(dx,dz)/2;
  }
  return inView(x,z,radius,Y);
}

function focusedAttacks(threats){
  const times=new Map();
  for(const f of threats){
    if((f.type!=='dangerZone'&&f.type!=='dangerLane')||imminent(f))continue;
    const group=f.warningGroup??f;
    const wait=Number.isFinite(f.warningRemaining)?f.warningRemaining:1-clamp(f.progress||0);
    times.set(group,Math.min(times.get(group)??Infinity,wait));
  }
  return new Set([...times].sort((a,b)=>a[1]-b[1]).slice(0,focusCount).map(([group])=>group));
}

function drawThreat(sb,f,t,pass,focused){
  const opacity=imminent(f)||focused.has(f.warningGroup??f)?1:quietOpacity;
  if(f.type==='dangerZone')zone(sb,f,t,pass,opacity);
  else if(f.type==='dangerLane')lane(sb,f,t,pass,opacity);
  else if(f.type==='beam')releasedBeam(sb,f,pass);
  else if(pass!=='fill'){
    const radius=f.type==='bossRing'?f.innerRadius+(f.radius-f.innerRadius)*clamp(f.progress*1.4):f.radius;
    drawDangerRim(sb,f.x,f.z,radius,1,undefined,f.type==='fire');
  }
}

export function drawHostileOutlines(sb,layer){
  if(!layer)return;
  for(const f of layer.threats)if(!imminent(f))drawThreat(sb,f,0,'outline',layer.focused);
  for(const f of layer.threats)if(imminent(f))drawThreat(sb,f,0,'outline',layer.focused);
}

export function drawTelegraphs(sb, fx, t, inView, deferOutlines=false) {
  if (!Array.isArray(fx)) return;
  // Paint enemy boundaries last. Their gaps leave the friendly stroke visible
  // even when two areas have exactly the same centre and radius.
  const threats=[],cinder=[];
  const boundaries=new Set();
  for (const f of fx) {
    const ringEffect=f.type==='ring'||(f.type==='fire'&&f.persistent);
    const strike=f.type==='dangerZone'||f.type==='dangerLane'||f.type==='beam'||f.type==='bossRing';
    if(!f.interruptible&&!ringEffect&&!strike)continue;
    if (!Number.isFinite(f.x) || !Number.isFinite(f.z) || !visible(f,inView)) continue;
    if (f.interruptible) seal(sb, f, t);
    else if (ringEffect) {
      if(f.side==='hero'||f.side==='enemy'){
        // Equal persistent contours in one faction paint the same stroke.
        // Preserve separately timed attacks and every distinct radius.
        const key=`${f.side}:${f.type}:${f.x}:${f.z}:${f.radius}`;
        if(boundaries.has(key))continue;
        boundaries.add(key);
      }
      if(f.side==='enemy') threats.push(f);
      else if(f.type==='fire'&&f.side==='hero'&&f.trail==='cinder')cinder.push(f);
      else if(f.side==='hero') drawPlayerRim(sb,f.x,f.z,f.radius,f.type==='fire'?1:.68,undefined,f.type==='fire');
      else ring(sb,f);
    } else threats.push(f);
  }
  drawCinderTrail(sb,cinder);
  // One attack can own several simultaneous lanes. Keep their boundaries and
  // direction cues equally readable, even when they compete with a faster cast.
  const focused=focusedAttacks(threats),pass=deferOutlines?'fill':'all';
  for(const f of threats)drawThreat(sb,f,t,pass,focused);
  if(deferOutlines&&threats.length)return {threats,focused};
}
