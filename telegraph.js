import {dangerGroundColor,drawDangerRim,drawPlayerRim} from './ground-cues.js';
import {packColor, hexColor} from './sprite-batch.js';
import {TAU, clamp, point} from './fx-shape.js';
// Enemy telegraphs drawn as light on the floor. Each warning keeps a crisp rim
// at the exact hit boundary, a painted red floor, a front that fills toward
// the rim as the strike approaches, and chevrons that show its direction.
const HOT = dangerGroundColor, CORE = '#ed3448', PAINT = '#701221', INK = '#1d0308', WHITE = '#ffd9c4';
const SEAL = ['#123c3a', '#2f8e83', '#47cdb3', '#9effe6', '#effffb'];
const BREAKABLE_SEAL = ['#3b1953', '#7547a7', '#b687ff', '#e7aaff', '#fff0ff'];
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
  sector(sb, x, z, r + .16, r + .02, from, to, paint(INK, .42), 'trail', steps, Y - .004);
  sector(sb, x, z, r + .06, r - .07, from, to, lit(color, k), 'trail', steps, Y + .006);
}
function edgeLine(sb, ax, az, bx, bz, k, color = HOT) {
  const pts = [[ax, Y + .006, az], [(ax + bx)/2, Y + .006, (az + bz)/2], [bx, Y + .006, bz]];
  sb.ribbon(pts.map(p => [p[0], Y - .004, p[2]]), .3, paint(INK, .42), 'trail', 'flat');
  sb.ribbon(pts, .13, lit(color, k), 'trail', 'flat');
}
// Brighten continuously in the last quarter so the danger line stays legible.
function urgency(p) {
  return 1 + .55*clamp((p - .72)/.28);
}

function zone(sb, f, t) {
  const {x, z} = f, r = Math.max(.2, f.radius || 1), p = clamp(f.progress), beat = urgency(p);
  const inner = Math.max(0, Math.min(r, f.innerRadius || 0));
  const half = Math.min(Math.PI, f.halfAngle ?? Math.PI), a = f.angle || 0, full = half >= Math.PI - 1e-3;
  const from = full ? 0 : a - half, to = full ? TAU : a + half;
  const steps = Math.max(10, Math.ceil(40*half/Math.PI));
  const appear = clamp(p*7);
  sector(sb, x, z, r, inner, from, to, paint(PAINT, .34*appear), 'zone', steps);
  sector(sb, x, z, r, inner, from, to, lit(CORE, (.16 + .12*p)*appear), 'zone', steps);
  // The filling front reaches the rim exactly when the blow lands.
  const front = inner+(r-inner)*Math.pow(p, .85);
  sector(sb, x, z, front, Math.max(inner, front - (r-inner)*.38), from, to, lit(HOT, .55*appear), 'slash', steps, Y + .003);
  if (full) {
    drawDangerRim(sb,x,z,r,beat*appear,Y+.008);
    if (inner) drawDangerRim(sb,x,z,inner,beat*appear,Y+.008);
  } else {
    rim(sb,x,z,r,from,to,steps,.85*beat*appear);
    if (inner) rim(sb,x,z,inner,from,to,steps,.79*beat*appear);
  }
  if(f.moving){
    sector(sb,x,z,r,inner,from,to,lit(WHITE,.58),'slash',steps,Y+.008);
  }else if(f.turnArc){
    const tip=a+f.turnArc*(p-.5);
    const [ix,,iz]=point(x,Y, z,inner,tip),[ox,,oz]=point(x,Y,z,r,tip);
    edgeLine(sb,ix,iz,ox,oz,.9*appear,WHITE);
    const [mx,,mz]=point(x,Y,z,(r+inner)/2,tip);
    sb.decal(mx,Y+.014,mz,.65,'chev',lit(WHITE,.95*appear),tip+Math.sign(f.turnArc)*Math.PI/2);
  }else if(f.rippleDirection){
    const next=inner+(r-inner)*(f.rippleDirection===1?p:1-p);
    sector(sb,x,z,next+.05,next-.05,0,TAU,lit(WHITE,.76*appear),'trail',steps,Y+.008);
  }
  if (!full) {
    for (const edge of [from, to]) {
      const [ex, , ez] = point(x, Y, z, r, edge);
      const [ix, , iz] = point(x, Y, z, inner, edge);
      edgeLine(sb, ix, iz, ex, ez, .8*beat*appear);
    }
    // Chevrons run out along the swing.
    for (let k = 0; !f.turnArc && k < 3; k++) {
      const u = (t*1.4 + k/3) % 1, d = inner + (r-inner)*(.18 + .7*u), fade = Math.sin(Math.PI*u);
      const [cx, , cz] = point(x, Y + .01, z, d, a);
      sb.decal(cx, Y + .01, cz, Math.min(1.1, .35 + r*.22), 'chev', lit(WHITE, .7*fade*appear), a);
    }
  } else {
    // Fixed studs fill one by one like a fuse. Keep them inside the danger area.
    const n = Math.max(8, Math.min(22, Math.round(r*5)));
    const ring = r - Math.min(r*.1, (r-inner)*.4);
    for (let k = 0; k < n; k++) {
      const a = -Math.PI/2 + k*TAU/n, passed = k < p*n;
      const [sx, , sz] = point(x, Y + .01, z, ring, a);
      sb.decal(sx, Y + .01, sz, Math.min(.24, r*.31), 'dot', lit(passed ? WHITE : HOT, (passed ? .68 : .3)*appear), a);
    }
    if (!inner && r > 2.2) sb.decal(x, Y + .005, z, r*1.9, 'rune', lit(CORE, .28*appear), -t*.5);
  }
  if (p > .9 && !inner) sb.decal(x, Y + .012, z, r*2.1, 'glow', lit(HOT, 1.4*(p - .9)/.1), 0);
}

function lane(sb, f, t) {
  const {x, z} = f, a = f.angle || 0, len = Math.max(.1, f.range || 1), w = Math.max(.1, f.radius || .4);
  const p = clamp(f.progress), beat = urgency(p), appear = clamp(p*7);
  const dx = Math.sin(a), dz = Math.cos(a), sx = Math.cos(a), sz = -Math.sin(a);
  const along = (d, side = 0, y = Y) => [x + dx*d + sx*side, y, z + dz*d + sz*side];
  const line = (from, to, side = 0, y = Y) => {
    const pts = [], n = Math.max(2, Math.min(24, Math.ceil((to - from)/1.2)));
    for (let i = 0; i <= n; i++) pts.push(along(from + (to - from)*i/n, side, y));
    return pts;
  };
  sb.ribbon(line(0, len), w*2, paint(PAINT, .34*appear), 'lane', 'flat');
  sb.ribbon(line(0, len, 0, Y + .002), w*2, lit(CORE, (.17 + .12*p)*appear), 'lane', 'flat');
  // The charge fills the lane from its origin; its leading edge is hottest.
  const front = len*Math.pow(p, .85), fill = line(0, Math.max(.05, front), 0, Y + .004);
  sb.ribbon(fill, w*1.9, fill.map((_, i) => lit(HOT, .42*appear*Math.pow(i/(fill.length - 1), 2.2))), 'lane', 'flat');
  for (const side of [-1, 1]) {
    const [ax, , az] = along(0, side*w), [bx, , bz] = along(len, side*w);
    edgeLine(sb, ax, az, bx, bz, .85*beat*appear);
  }
  const [ex, , ez] = along(len, -w), [fx, , fz] = along(len, w);
  edgeLine(sb, ex, ez, fx, fz, .85*beat*appear);
  if (p > .12 && front < len - .015) {
    sb.ribbon([along(front, -w, Y+.008), along(front, w, Y+.008)], .11, lit(WHITE, .62*appear), 'trail', 'flat');
  }
  const size = Math.min(1.1, w*1.5), spacing = Math.max(.8, size*1.3, len/16), shift = (t*3.2) % spacing;
  for (let d = shift; d < len - size*.3; d += spacing) {
    const fade = Math.min(1, d/.6, (len - d)/.6);
    const [cx, , cz] = along(d, 0, Y + .01);
    sb.decal(cx, Y + .01, cz, size, 'chev', lit(WHITE, .65*fade*appear), a);
  }
}

function releasedBeam(sb, f) {
  const p=clamp(f.progress),strength=Math.pow(1-p,1.7),y=Y+.025;
  const line=[[f.x,y,f.z],[(f.x+f.toX)/2,y,(f.z+f.toZ)/2],[f.toX,y,f.toZ]];
  sb.ribbon(line,f.radius*2,paint(PAINT,.56*strength),'lane','flat');
  sb.ribbon(line,f.radius*1.65,lit(HOT,1.4*strength),'lane','flat');
  sb.ribbon(line,.11+f.radius*.36,lit(WHITE,1.75*strength),'trail','flat');
  for(const side of [-1,1]){
    const dx=Math.cos(f.angle)*f.radius*side,dz=-Math.sin(f.angle)*f.radius*side;
    edgeLine(sb,f.x+dx,f.z+dz,f.toX+dx,f.toZ+dz,strength*.75,CORE);
  }
}

// The teal seal responds to movement. Violet marks the attackable anchors.
function seal(sb, f, t) {
  const {x, z} = f, r = Math.max(.3, f.radius || 1), p = clamp(f.progress), appear = clamp(p*6);
  const palette=f.anchor?BREAKABLE_SEAL:SEAL;
  sb.decal(x, Y - .002, z, r*2.15, 'glow', paint(palette[0], .3*appear), 0);
  sb.decal(x, Y, z, r*2.05, 'seal', lit(palette[2], .75*appear), t*.6);
  sb.decal(x, Y + .004, z, r*1.2, 'halo', lit(palette[3], .4*appear), -t*.9);
  rim(sb, x, z, r, 0, TAU, 40, .85*appear, palette[3]);
  const inside=r*.66;
  sector(sb,x,z,inside+.024,inside-.024,0,TAU,lit(palette[2],.45*appear),'trail',32,Y+.007);
  for(let i=0;i<4;i++){
    const angle=i*TAU/4;
    const notch=point(x,Y+.015,z,r*.88,angle);
    const filled=p>=i/4;
    sb.decal(notch[0],notch[1],notch[2],r*.32,'chev',
      lit(filled?palette[4]:palette[2],appear*(filled?.86:.34)),angle+Math.PI);
  }
  const start = -Math.PI/2;
  sector(sb, x, z, r - .1, r - .32, start, start + TAU*p, lit(palette[4], .8*appear), 'trail', Math.max(2, Math.ceil(40*p)), Y + .008);
}

// Buffs, seals and other non-damaging rings keep their own colors.
function ring(sb, f) {
  const {x, z} = f, r = Math.max(.15, f.radius || .5), p = clamp(f.progress), color = f.color || '#ffd890';
  sector(sb, x, z, r + .13, r + .02, 0, TAU, paint(INK, .3), 'trail', 28, .155);
  sector(sb, x, z, r + .05, r - .06, 0, TAU, lit(color, .75), 'trail', 28, .16);
  const start = -Math.PI/2;
  if (p > .01) sector(sb, x, z, r - .05, r - .24, start, start + TAU*p, lit(color, .55 + .4*p), 'slash', Math.max(2, Math.ceil(28*p)), .165);
  sb.decal(x, .15, z, r*2.2, 'glow', lit(color, .12 + .12*p), 0);
}

export function drawTelegraphs(sb, fx, t) {
  if (!Array.isArray(fx)) return;
  // Paint enemy boundaries last. Their gaps leave the friendly stroke visible
  // even when two areas have exactly the same centre and radius.
  const threats=[];
  for (const f of fx) {
    if (!Number.isFinite(f.x) || !Number.isFinite(f.z)) continue;
    if (f.interruptible) seal(sb, f, t);
    else if (f.type==='ring'||(f.type==='fire'&&f.persistent)) {
      if(f.side==='enemy') threats.push(f);
      else if(f.side==='hero') drawPlayerRim(sb,f.x,f.z,f.radius,1,undefined,f.type==='fire');
      else ring(sb,f);
    } else if(f.type==='dangerZone'||f.type==='dangerLane'||f.type==='beam'||f.type==='bossRing') threats.push(f);
  }
  for(const f of threats){
    if(f.type==='dangerZone')zone(sb,f,t);
    else if(f.type==='dangerLane')lane(sb,f,t);
    else if(f.type==='beam')releasedBeam(sb,f);
    else if(f.type==='bossRing'){
      const radius=f.innerRadius+(f.radius-f.innerRadius)*clamp(f.progress*1.4);
      drawDangerRim(sb,f.x,f.z,radius);
    }else drawDangerRim(sb,f.x,f.z,f.radius,1,undefined,f.type==='fire');
  }
}
