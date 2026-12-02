import {SPRITES} from './vfx-atlas.js';
// Textured quads for light, sparks, smoke and trails. Colors are packed bytes:
// RGB is premultiplied intensity (0..2, stored halved) and A is coverage.
// Coverage 0 adds light; coverage above 0 blends like paint.
const FLOATS = 6;
const byte = v => v <= 0 ? 0 : v >= 2 ? 255 : (v*127.5 + .5) | 0;
export function packColor(r, g, b, coverage = 0) {
  const a = coverage <= 0 ? 0 : coverage >= 1 ? 255 : (coverage*255 + .5) | 0;
  return ((a << 24) | (byte(b) << 16) | (byte(g) << 8) | byte(r)) >>> 0;
}
const hexCache = new Map();
export function hexColor(hex) {
  let c = hexCache.get(hex);
  if (!c) {
    let s = String(hex || '#ffffff').replace('#', '');
    if (s.length === 3) s = s.split('').map(v => v + v).join('');
    const n = parseInt(s, 16);
    c = [(n >> 16 & 255)/255, (n >> 8 & 255)/255, (n & 255)/255];
    hexCache.set(hex, c);
  }
  return c;
}

export class SpriteBatch {
  constructor(limit = 7000) {
    this.limit = limit;
    this.data = new Float32Array(limit*4*FLOATS);
    this.words = new Uint32Array(this.data.buffer);
    this.n = 0;
    this.right = [1,0,0]; this.up = [0,1,0]; this.forward = [0,0,1];
  }
  reset() { this.n = 0; }
  setCamera(right, up, forward) { this.right = right; this.up = up; this.forward = forward; }
  vertex(k, x, y, z, u, v, c) {
    const d = this.data;
    d[k] = x; d[k+1] = y; d[k+2] = z; d[k+3] = u; d[k+4] = v; this.words[k+5] = c;
  }
  // Corners in texture order: top-left, top-right, bottom-right, bottom-left.
  quad(ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, rect, ca, cb = ca, cc = cb, cd = ca, u0 = 0, u1 = 1) {
    if (this.n >= this.limit) return;
    const k = this.n*4*FLOATS, ul = rect[0] + (rect[2]-rect[0])*u0, ur = rect[0] + (rect[2]-rect[0])*u1;
    this.vertex(k, ax, ay, az, ul, rect[1], ca);
    this.vertex(k+6, bx, by, bz, ur, rect[1], cb);
    this.vertex(k+12, cx, cy, cz, ur, rect[3], cc);
    this.vertex(k+18, dx, dy, dz, ul, rect[3], cd);
    this.n++;
  }
  // Screen-facing sprite; `aspect` stretches it vertically on screen.
  billboard(x, y, z, size, name, color, rot = 0, aspect = 1) {
    const rect = SPRITES[name]; if (!rect || !(size > 0)) return;
    const R = this.right, U = this.up, c = Math.cos(rot), s = Math.sin(rot);
    const hw = size*.5, hh = hw*aspect;
    const rx = (R[0]*c + U[0]*s)*hw, ry = (R[1]*c + U[1]*s)*hw, rz = (R[2]*c + U[2]*s)*hw;
    const ux = (U[0]*c - R[0]*s)*hh, uy = (U[1]*c - R[1]*s)*hh, uz = (U[2]*c - R[2]*s)*hh;
    this.quad(x-rx+ux, y-ry+uy, z-rz+uz, x+rx+ux, y+ry+uy, z+rz+uz,
      x+rx-ux, y+ry-uy, z+rz-uz, x-rx-ux, y-ry-uy, z-rz-uz, rect, color);
  }
  // A sprite stretched along a world direction and turned to face the camera.
  // Texture x runs from the tail (-dir) to the head (+dir).
  axial(x, y, z, dx, dy, dz, halfLength, halfWidth, name, color, tail = color) {
    const rect = SPRITES[name]; if (!rect) return;
    const l = Math.hypot(dx, dy, dz); if (l < 1e-6) return;
    dx /= l; dy /= l; dz /= l;
    const F = this.forward;
    let sx = dy*F[2]-dz*F[1], sy = dz*F[0]-dx*F[2], sz = dx*F[1]-dy*F[0];
    const sl = Math.hypot(sx, sy, sz);
    if (sl < 1e-4) { sx = this.right[0]; sy = this.right[1]; sz = this.right[2]; }
    else { sx /= sl; sy /= sl; sz /= sl; }
    sx *= halfWidth; sy *= halfWidth; sz *= halfWidth;
    const hx = dx*halfLength, hy = dy*halfLength, hz = dz*halfLength;
    this.quad(x-hx+sx, y-hy+sy, z-hz+sz, x+hx+sx, y+hy+sy, z+hz+sz,
      x+hx-sx, y+hy-sy, z+hz-sz, x-hx-sx, y-hy-sy, z-hz-sz, rect, tail, color, color, tail);
  }
  // Flat on the floor; texture up points along `angle` (0 = +Z).
  decal(x, y, z, size, name, color, angle = 0, depth = size) {
    const rect = SPRITES[name]; if (!rect || !(size > 0)) return;
    const fx = Math.sin(angle)*depth*.5, fz = Math.cos(angle)*depth*.5;
    const sx = Math.cos(angle)*size*.5, sz = -Math.sin(angle)*size*.5;
    this.quad(x-sx+fx, y, z-sz+fz, x+sx+fx, y, z+sz+fz, x+sx-fx, y, z+sz-fz, x-sx-fx, y, z-sz-fz, rect, color);
  }
  // Arbitrary plane: `u` is half the texture width, `v` half its height (toward texture up).
  plane(x, y, z, ux, uy, uz, vx, vy, vz, name, color) {
    const rect = SPRITES[name]; if (!rect) return;
    this.quad(x-ux+vx, y-uy+vy, z-uz+vz, x+ux+vx, y+uy+vy, z+uz+vz,
      x+ux-vx, y+uy-vy, z+uz-vz, x-ux-vx, y-uy-vy, z-uz-vz, rect, color);
  }
  // A strip between two edges. `outer[i]` maps to texture top, `inner[i]` to bottom.
  band(outer, inner, colors, name, innerColors = colors) {
    const rect = SPRITES[name]; if (!rect) return;
    const n = Math.min(outer.length, inner.length);
    for (let i = 0; i + 1 < n; i++) {
      const a = outer[i], b = outer[i+1], c = inner[i+1], d = inner[i];
      const ca = Array.isArray(colors) ? colors[i] : colors, cb = Array.isArray(colors) ? colors[i+1] : colors;
      const ic = Array.isArray(innerColors) ? innerColors[i+1] : innerColors, id = Array.isArray(innerColors) ? innerColors[i] : innerColors;
      this.quad(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], d[0], d[1], d[2], rect, ca, cb, ic, id, i/(n-1), (i+1)/(n-1));
    }
  }
  // A strip along a center line. Mode 'face' turns toward the camera, 'flat' lies level.
  ribbon(points, widths, colors, name, mode = 'face') {
    const n = points.length; if (n < 2) return;
    const F = this.forward, outer = [], inner = [];
    for (let i = 0; i < n; i++) {
      const p = points[Math.max(0, i-1)], q = points[Math.min(n-1, i+1)];
      let tx = q[0]-p[0], ty = q[1]-p[1], tz = q[2]-p[2];
      let sx, sy, sz;
      if (mode === 'flat') { sx = tz; sy = 0; sz = -tx; }
      else { sx = ty*F[2]-tz*F[1]; sy = tz*F[0]-tx*F[2]; sz = tx*F[1]-ty*F[0]; }
      const l = Math.hypot(sx, sy, sz) || 1, w = (Array.isArray(widths) ? widths[i] : widths)*.5/l;
      const c = points[i];
      outer.push([c[0]+sx*w, c[1]+sy*w, c[2]+sz*w]);
      inner.push([c[0]-sx*w, c[1]-sy*w, c[2]-sz*w]);
    }
    this.band(outer, inner, colors, name);
  }
}
