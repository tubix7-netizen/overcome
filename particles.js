import {packColor, hexColor} from './sprite-batch.js';
// Short-lived light and smoke. Particles live in combat time, so hit-stop
// freezes them with the fighters, and each one is drawn as a single quad.
const LIMIT = 1300;
const pool = [];
let cursor = 0;
const rgb = c => Array.isArray(c) ? c : hexColor(c);

// Options: x y z vx vy vz life size end sprite color to k cover drag gravity
// rot spin mode('b'|'s'|'d'|'r') stretch fadeIn fade aspect floor pull swirl flicker
export function spawn(o) {
  const from = rgb(o.color || '#ffffff'), to = o.to ? rgb(o.to) : from;
  const p = {
    x:o.x, y:o.y ?? .9, z:o.z, vx:o.vx || 0, vy:o.vy || 0, vz:o.vz || 0,
    age:0, life:Math.max(.02, o.life ?? .5), size:o.size ?? .3, end:o.end ?? o.size ?? .3,
    sprite:o.sprite || 'glow', r0:from[0], g0:from[1], b0:from[2], r1:to[0], g1:to[1], b1:to[2],
    k:o.k ?? 1, cover:o.cover || 0, drag:o.drag || 0, gravity:o.gravity || 0,
    rot:o.rot ?? Math.random()*6.283, spin:o.spin || 0, mode:o.mode || 'b', stretch:o.stretch ?? .04,
    fadeIn:o.fadeIn ?? .08, fade:o.fade ?? 1, aspect:o.aspect || 1, floor:o.floor,
    pull:o.pull || null, swirl:o.swirl || null, flicker:o.flicker || 0, seed:Math.random()*100
  };
  if (pool.length < LIMIT) pool.push(p);
  else { pool[cursor] = p; cursor = (cursor + 1) % LIMIT; }
  return p;
}
export function clearParticles() { pool.length = 0; cursor = 0; }

export function stepParticles(dt) {
  if (!(dt > 0)) return;
  for (let i = pool.length - 1; i >= 0; i--) {
    const p = pool[i];
    p.age += dt;
    if (p.age >= p.life) { pool[i] = pool[pool.length-1]; pool.pop(); continue; }
    if (p.pull) {
      // Steer toward a moving anchor, as gathered light does during a charge.
      const t = p.pull, dx = t.x - p.x, dy = (t.y ?? p.y) - p.y, dz = t.z - p.z;
      const s = (t.strength || 8)*dt;
      p.vx += dx*s; p.vy += dy*s; p.vz += dz*s;
    }
    if (p.swirl) {
      const s = p.swirl, dx = p.x - s.x, dz = p.z - s.z, a = s.w*dt;
      const c = Math.cos(a), n = Math.sin(a);
      p.x = s.x + dx*c + dz*n; p.z = s.z - dx*n + dz*c;
    }
    if (p.drag) { const k = Math.exp(-p.drag*dt); p.vx *= k; p.vy *= k; p.vz *= k; }
    p.vy += p.gravity*dt;
    p.x += p.vx*dt; p.y += p.vy*dt; p.z += p.vz*dt;
    if (p.floor !== undefined && p.y < p.floor) { p.y = p.floor; p.vy *= -.32; p.vx *= .62; p.vz *= .62; }
    p.rot += p.spin*dt;
  }
}

export function drawParticles(sb,inView) {
  for (const p of pool) {
    const f = p.age/p.life;
    const env = Math.min(1, f/Math.max(.001, p.fadeIn)) * Math.pow(1-f, p.fade) *
      (p.flicker ? 1 - p.flicker*(.5 + .5*Math.sin(p.seed + p.age*38)) : 1);
    if (env <= .003) continue;
    const ease = 1-(1-f)*(1-f), size = p.size + (p.end-p.size)*ease;
    const speed=p.mode==='s'?Math.hypot(p.vx,p.vy,p.vz):0;
    if(inView){
      const bound=p.mode==='s'?Math.max(size*.8,speed*p.stretch)+size*.5
        :size*(p.mode==='r'?p.aspect+.5:(1+p.aspect)*.5);
      if(!inView(p.x,p.z,bound+.12,p.y))continue;
    }
    const r = p.r0 + (p.r1-p.r0)*f, g = p.g0 + (p.g1-p.g0)*f, b = p.b0 + (p.b1-p.b0)*f;
    let color;
    if (p.cover > 0) {
      const c = p.cover*env, k = p.k;
      color = packColor(r*c*k, g*c*k, b*c*k, c);
    } else {
      const k = p.k*env;
      color = packColor(r*k, g*k, b*k, 0);
    }
    if (p.mode === 's') {
      if (speed < .05) { sb.billboard(p.x, p.y, p.z, size, 'mote', color); continue; }
      const len = Math.max(size*.8, speed*p.stretch), dx = p.vx/speed, dy = p.vy/speed, dz = p.vz/speed;
      sb.axial(p.x - dx*len*.5, p.y - dy*len*.5, p.z - dz*len*.5, dx, dy, dz, len*.5, size*.5, p.sprite, color);
    } else if (p.mode === 'd') {
      sb.decal(p.x, p.y, p.z, size, p.sprite, color, p.rot, size*p.aspect);
    } else if (p.mode === 'r') {
      const h = size*p.aspect;
      sb.axial(p.x, p.y + h*.5, p.z, 0, 1, 0, h*.5, size*.5, p.sprite, color);
    } else {
      sb.billboard(p.x, p.y, p.z, size, p.sprite, color, p.rot, p.aspect);
    }
  }
}
