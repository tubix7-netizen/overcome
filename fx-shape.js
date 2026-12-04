import {bladeFront} from './arts.js';
// Shared geometry and palettes for the opaque combat cues and the light layer.
export const TAU = Math.PI * 2;
export const GOLD = '#f4ca7e', CREAM = '#fff4da', CYAN = '#a9f1df', RED = '#ec917c';
export const clamp = v => Math.max(0, Math.min(1, v || 0));
export const sat = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
export const splitmix = n => { n = Math.sin(n*17.81+.67)*7153.179; return n-Math.floor(n); };

export function lightBladeSwing(f){
  return f.side==='hero'&&(f.weapon==='sword'||f.weapon==='greatsword')&&!f.skill&&!f.charge&&!f.dash;
}

export const palettes = {
  gold:['#362635','#8f4b36','#eea65c','#ffe1a5','#fff7df'],
  cyan:['#1b3247','#32677a','#63c5c9','#bce9e5','#effbf6'],
  red:['#4f233c','#91374a','#fc5b49','#ffc090','#fff0c2'],
  violet:['#34264b','#693c8f','#a67afa','#efd6ff','#fff1ff'],
  fire:['#3a1d24','#a33b2a','#ff7a3c','#ffc36e','#fff1c9']
};
export function colors(f) {
  const c = f.color?.slice(1) || '';
  if (f.side === 'enemy') return palettes.red;
  if (c.length === 6) {
    const r = parseInt(c.slice(0,2),16), g = parseInt(c.slice(2,4),16), b = parseInt(c.slice(4,6),16);
    if (b > g+15) return palettes.violet;
    if (b+g > r*2+22) return palettes.cyan;
    if (r > g+52) return palettes.red;
  }
  return palettes.gold;
}
// Fire-colored hero light reads as embers rather than as an enemy cue.
export function lightPalette(f) {
  if (f.side === 'enemy') return palettes.red;
  const pal = colors(f);
  return pal === palettes.red ? palettes.fire : pal;
}
export function point(x, y, z, r, a) { return [x+Math.sin(a)*r, y, z+Math.cos(a)*r]; }
export function strokeShape(f) {
  const p = clamp(f.progress), hero = f.side === 'hero', weight = clamp(f.weight ?? .54);
  const charge = sat(f.charge ?? 0, 0, 3), reach = sat(f.radius || .5, .5, 7);
  const sweep = f.sweep ?? ((hero ? 1.04 : 0) + (f.combo === 3 ? 2.82 : 2.51) + charge*.22 + (f.dash ? .44 : 0));
  const direction = f.direction === -1 || f.direction === undefined && f.combo === 2 ? -1 : 1;
  const head = bladeFront(p), tail = clamp((p-.32)*1.34);
  const mounted = f.mounted ? 1.04 : 0;
  const height = mounted + (f.combo === 3 || charge ? .54 : .74);
  return {p, hero, weight, charge, reach, sweep, direction, head, tail, height};
}
export function strikePhase(f, fallback) {
  const frame = clamp(f.progress);
  return sat(f.strikeAt == null ? fallback : f.strikeAt/(f.duration || 1), 0, .9) - frame;
}
