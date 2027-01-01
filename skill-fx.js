import {spawn} from './particles.js';
import {packColor, hexColor} from './sprite-batch.js';
import {holdGhost} from './afterimage.js';
// Light for the reworked skills. Persistent skill objects arrive every frame
// from the fight (`f.kit`); one-shot bursts arrive as effects of type 'kit'.
const TAU = Math.PI*2;
const rand = (a, b) => a + Math.random()*(b-a);
const clamp = v => Math.max(0, Math.min(1, v || 0));
const ease = v => 1 - (1-v)*(1-v);
const memory = new WeakMap();
let budget = 1;

function lit(hex, k) {
  const c = hexColor(hex);
  return packColor(c[0]*k, c[1]*k, c[2]*k, 0);
}
function dark(hex, coverage) {
  const c = hexColor(hex), a = clamp(coverage);
  return packColor(c[0]*a, c[1]*a, c[2]*a, a);
}
// Five-step palettes: shadow, deep, body, bright, core.
const PAL = {
  gold:['#3a2a1c','#a0662a','#ffc566','#ffe6a8','#fffaf0'],
  white:['#2b3446','#6f8fb9','#cfe6ff','#eef7ff','#ffffff'],
  fire:['#3a1d24','#c2381e','#ff7a3c','#ffc36e','#fff1c9'],
  teal:['#183a3e','#2f8a89','#6fe3d6','#c7fff4','#f4fffb'],
  storm:['#25173f','#6a3fb8','#b48bff','#ead9ff','#ffffff'],
  violet:['#2c1d44','#6b45a8','#bc9cff','#efe2ff','#fff8ff'],
  spirit:['#163a2b','#2f9a66','#7df0b2','#d2ffe6','#f8fff7'],
  plague:['#1c2614','#4f7a26','#a7e85e','#e2ffb8','#fbfff0'],
  roar:['#3c1212','#b3261f','#ff5a3c','#ffb48a','#fff0e0'],
  lantern:['#3a2c14','#b0803a','#ffd98a','#fff0c4','#fffdf3'],
  frost:['#16304a','#3f86b5','#9fe6ff','#dcf7ff','#ffffff'],
  wind:['#173632','#4fa894','#bdf5e6','#ebfff8','#ffffff']
};
const named = {
  '#ff9154':PAL.fire,'#56c6ff':['#092345','#165b9e','#56c6ff','#9fe5ff','#f0fbff'],'#ceadff':PAL.storm,
  '#70efcc':PAL.wind,'#e7af7e':['#412318','#925734','#e7af7e','#ffd7b4','#fffaf4'],'#b4ee66':PAL.plague,
  '#ffe691':PAL.gold,'#a4edff':PAL.frost,'#f3abd7':['#4e1c46','#a74c87','#f3abd7','#ffddf4','#fff6ff'],
  '#ffdc8f':PAL.gold,'#fff3d2':PAL.white,'#ff9e60':PAL.fire,'#9ce8e5':PAL.teal,
  '#d9c2ff':PAL.storm,'#bc9cff':PAL.violet,'#a5f4c8':PAL.spirit,'#9fe07a':PAL.plague,'#ff6a4a':PAL.roar,
  '#ffe9a8':PAL.lantern,'#ffe08a':PAL.gold,'#9fe6ff':PAL.frost,'#bdf5e6':PAL.wind};
// Unknown tints fall into the nearest family so every color still glows richly.
function family(hex) {
  const [r, g, b] = hexColor(hex || '#ffdc8f');
  if (b > r + .08 && b >= g) return PAL.violet;
  if (r > .85 && g < .7) return PAL.fire;
  if (g > r + .05) return g > b + .1 ? PAL.spirit : PAL.teal;
  return r > .95 && g > .9 ? PAL.white : PAL.gold;
}
const palette = f => PAL[f.palette] || named[f.color] || family(f.color);

// Particle helpers ------------------------------------------------------------
function sparks(x, y, z, n, o) {
  n = Math.round(n*budget);
  for (let i = 0; i < n; i++) {
    const a = (o.angle ?? 0) + (Math.random()-.5)*(o.spread ?? TAU), speed = rand(...(o.speed || [3, 8]));
    const size = rand(...(o.size || [.06, .11]));
    spawn({x, y, z, vx:Math.sin(a)*speed, vy:rand(...(o.up || [.5, 3.5])), vz:Math.cos(a)*speed,
      life:rand(...(o.life || [.22, .46])), size, end:size*.4, sprite:o.sprite || 'streak', mode:o.mode || 's',
      stretch:o.stretch ?? .045, color:o.color, to:o.to, k:o.k ?? 1.2, gravity:o.gravity ?? -10, drag:o.drag ?? 2.2,
      floor:.14, fade:1.2, fadeIn:.02, spin:o.spin || 0});
  }
}
function motes(x, y, z, n, o) {
  n = Math.round(n*budget);
  for (let i = 0; i < n; i++) {
    const a = Math.random()*TAU, d = rand(...(o.radius || [0, .6])), size = rand(...(o.size || [.12, .24]));
    spawn({x:x+Math.sin(a)*d, y:y+rand(...(o.height || [0, .4])), z:z+Math.cos(a)*d,
      vx:Math.sin(a)*rand(...(o.out || [.2, 1])), vy:rand(...(o.rise || [.8, 2.2])), vz:Math.cos(a)*rand(...(o.out || [.2, 1])),
      life:rand(...(o.life || [.5, .9])), size, end:size*(o.shrink ?? .3), sprite:o.sprite || 'mote', color:o.color, to:o.to,
      k:o.k ?? 1, drag:o.drag ?? 1.4, gravity:o.gravity ?? .4, spin:o.spin ?? 0, swirl:o.swirl || null, pull:o.pull || null,
      fadeIn:.12, flicker:o.flicker ?? .2, mode:o.mode || 'b', rot:o.rot});
  }
}
function smoke(x, y, z, n, o) {
  n = Math.round(n*Math.max(.5, budget));
  for (let i = 0; i < n; i++) {
    const a = Math.random()*TAU, d = rand(...(o.radius || [0, .5])), size = rand(...(o.size || [.6, 1]));
    spawn({x:x+Math.sin(a)*d, y:y+rand(0, .3), z:z+Math.cos(a)*d, vx:Math.sin(a)*rand(...(o.out || [.3, 1.2])),
      vy:rand(...(o.rise || [.4, 1.4])), vz:Math.cos(a)*rand(...(o.out || [.3, 1.2])), life:rand(...(o.life || [.7, 1.1])),
      size, end:size*1.9, sprite:'smoke', color:o.color, cover:o.cover ?? .42, k:1, drag:1.8, gravity:.3,
      spin:rand(-.8, .8), fadeIn:.12, fade:1.1});
  }
}
function ringWave(x, z, from, to, color, life = .32, k = 1, sprite = 'shock', y = .16) {
  spawn({x, y, z, size:from, end:to, sprite, mode:'d', color, k:k*.72, life, fadeIn:.02, fade:1.4, rot:Math.random()*TAU});
}
function flare(x, y, z, size, pal, o = {}) {
  spawn({x, y, z, size, end:size*(o.end ?? .55), sprite:o.sprite || 'spark4', color:pal[4], to:pal[2], k:o.k ?? 1.2,
    life:o.life ?? .18, fadeIn:.01, fade:1.5, rot:o.rot ?? rand(-.25, .25), spin:o.spin ?? 0});
  spawn({x, y, z, size:size*1.4, end:size*1.8, sprite:'glow', color:pal[2], k:(o.k ?? 1.2)*.45, life:(o.life ?? .18)*1.3, fadeIn:.01, fade:1.4});
}
function pillarOfLight(x, z, height, width, pal, k = 1, life = .45) {
  spawn({x, y:0, z, size:width, end:width*.3, sprite:'ray', mode:'r', aspect:height/width, color:pal[4], to:pal[2], k:.9*k, life, fadeIn:.01, fade:1.3});
  spawn({x, y:0, z, size:width*2.2, end:width*.8, sprite:'ray', mode:'r', aspect:height/(width*2.2), color:pal[2], to:pal[1], k:.45*k, life:life*1.2, fadeIn:.01, fade:1.2});
}
function flames(x, z, n, r, o = {}) {
  n = Math.round(n*budget);
  for (let i = 0; i < n; i++) {
    const a = Math.random()*TAU, d = r*Math.sqrt(Math.random())*(o.spread ?? .7), size = rand(...(o.size || [.4, .7]));
    const billow = Math.random() < .55;
    spawn({x:x+Math.sin(a)*d, y:(o.y ?? .12)+rand(0, .2), z:z+Math.cos(a)*d, vx:Math.sin(a)*rand(0, .6), vy:rand(...(o.rise || [2.4, 4.6]))*(billow ? .8 : 1),
      vz:Math.cos(a)*rand(0, .6), life:rand(...(o.life || [.35, .62])), size:size*(billow ? 1.15 : .8), end:size*(billow ? 1.9 : .5),
      sprite:billow ? 'smoke' : 'flame', aspect:billow ? 1 : 1.3, rot:billow ? Math.random()*TAU : rand(-.2, .2), spin:billow ? rand(-1.5, 1.5) : 0,
      color:billow ? '#ffb24d' : '#ffd27a', to:'#d8300c', k:(o.k ?? .75)*(billow ? .85 : 1), gravity:1.6, drag:1.3, fadeIn:.12, fade:1.25, flicker:.2});
  }
}
function embers(x, y, z, n, o = {}) {
  sparks(x, y, z, n, {color:o.color || '#ffe3a0', to:o.to || '#ff5a1c', speed:o.speed || [.6, 2.6], up:o.up || [2.5, 6],
    life:o.life || [.5, 1], size:o.size || [.06, .1], gravity:-3.5, drag:1.2, stretch:.03, k:1.5});
}
// A discharge follows a single channel. Shape it from its endpoints so
// redrawing a frozen frame cannot reroll its path or consume combat RNG.
function jagged(ax, ay, az, bx, by, bz, jitter, segments = 7, seed = ax*3+az*7+bx*5+bz*11) {
  const pts = [[ax, ay, az]];
  for (let i = 1; i < segments; i++) {
    const u=i/segments, d=jitter*Math.sin(u*Math.PI);
    pts.push([ax+(bx-ax)*u+d*Math.sin(seed+i*2.31),
      ay+(by-ay)*u+d*.55*Math.cos(seed+i*4.86),
      az+(bz-az)*u+d*Math.sin(seed+i*3.57)]);
  }
  pts.push([bx, by, bz]);
  return pts;
}
const carry = (st, rate, dt) => { st.carry = (st.carry || 0) + rate*budget*dt; const n = Math.floor(st.carry); st.carry -= n; return n; };


// 속성 피격: what an engraved element looks like where it lands. A tool
// with two awakenings shows both, and the fusions that have a look of their
// own (steam, plasma, sun, blizzard, crystal, judgment) add it on top.
function lookLayer(el, x, y, z, a, big) {
  switch (el) {
    case 'fire':
      flames(x, z, 4*big, .45, {y:y*.45, rise:[2.6, 5.2], life:[.3, .55], size:[.45, .8]});
      embers(x, y, z, 14*big, {speed:[2, 6.5], up:[3, 7.5]});
      flare(x, y, z, 1.4*big, PAL.fire, {sprite:'spark6', life:.22, k:1.5, spin:2});
      ringWave(x, z, .3, 1.7*big, PAL.fire[2], .3, 1.3, 'ring', y*.45);
      spawn({x, y:.13, z, size:.9*big, end:1.3*big, sprite:'scorch', mode:'d', color:'#1c0c06', cover:.45, life:1.2, fadeIn:.02, fade:.8, rot:Math.random()*TAU});
      break;
    case 'frost':
      for (let i = 0; i < 11*big*budget; i++) {
        const d = a + rand(-1.6, 1.6), speed = rand(3, 8.5);
        spawn({x, y, z, vx:Math.sin(d)*speed, vy:rand(1.5, 5.5), vz:Math.cos(d)*speed, life:rand(.4, .7), size:rand(.14, .26), end:.05,
          sprite:'shard', color:'#ffffff', to:'#8fd8ff', k:1.5, gravity:-14, drag:1.3, floor:.14, spin:rand(-12, 12), fade:1});
      }
      motes(x, y*.7, z, 9*big, {color:'#f2fbff', to:'#8fd8ff', radius:[0, .6], rise:[.2, 1.1], size:[.12, .22], life:[.6, 1], sprite:'snow', spin:2});
      flare(x, y, z, 1.4*big, PAL.frost, {sprite:'spark8', life:.22, k:1.4});
      spawn({x, y:.14, z, size:1*big, end:1.5*big, sprite:'hex', mode:'d', color:'#9fe6ff', k:.8, life:.6, fadeIn:.02, fade:1.2, rot:Math.random()*TAU});
      break;
    case 'storm':
      for (let i = 0; i < 4*big; i++) {
        const d = Math.random()*TAU, len = rand(.6, 1.3);
        spawn({x:x+Math.sin(d)*len*.5, y:y+rand(-.3, .4), z:z+Math.cos(d)*len*.5, size:len, end:len*.5, sprite:'bolt', mode:'s', stretch:.12,
          vx:Math.sin(d)*5, vy:rand(-2, 3), vz:Math.cos(d)*5, color:'#ffffff', to:PAL.storm[2], k:1.9, life:.12, fadeIn:.01, fade:1.8, drag:8});
      }
      sparks(x, y, z, 16*big, {color:'#ffffff', to:PAL.storm[2], speed:[4, 12], up:[1, 4.5], size:[.08, .14], life:[.14, .3], gravity:-4});
      flare(x, y, z, 1.5*big, PAL.storm, {sprite:'spark8', life:.16, k:1.7, spin:5});
      ringWave(x, z, .3, 1.5*big, PAL.storm[2], .22, 1.4, 'ring', y*.45);
      break;
    case 'light':
      flare(x, y, z, 1.7*big, PAL.gold, {sprite:'sun', life:.26, k:1.4, spin:1.5});
      pillarOfLight(x, z, 2.6*big, .32*big, PAL.gold, 1.1, .28);
      motes(x, y*.6, z, 10*big, {color:'#fffaf0', to:PAL.gold[2], radius:[0, .5], rise:[1.2, 3], size:[.14, .24], life:[.45, .8], sprite:'cross', spin:3});
      ringWave(x, z, .3, 1.8*big, PAL.gold[3], .3, 1.2, 'halo', y*.45);
      break;
    case 'spirit':
      flare(x, y, z, 1.3*big, PAL.spirit, {sprite:'spark6', life:.2, k:1.3});
      motes(x, y*.7, z, 9*big, {color:PAL.spirit[4], to:PAL.spirit[2], radius:[.1, .5], rise:[1.4, 3], out:[.6, 1.6], size:[.2, .34], life:[.5, .85], sprite:'wisp',
        swirl:{x, z, w:5}});
      motes(x, y, z, 6*big, {color:PAL.spirit[3], to:PAL.spirit[1], radius:[0, .4], rise:[.8, 2], size:[.12, .22], life:[.4, .7], sprite:'petal', spin:4});
      ringWave(x, z, .3, 1.6*big, PAL.spirit[2], .3, 1.1, 'ring', y*.45);
      break;
    case 'wind':
      spawn({x, y, z, size:.6*big, end:2*big, sprite:'swirl', color:PAL.wind[4], to:PAL.wind[2], k:1, life:.32, fadeIn:.01, fade:1.4, spin:14});
      for (let i = 0; i < 12*big*budget; i++) {
        const d = i/12*TAU, speed = rand(4, 8);
        spawn({x, y:y+rand(-.3, .3), z, vx:Math.sin(d+1.2)*speed, vy:rand(-.3, 1), vz:Math.cos(d+1.2)*speed, life:rand(.2, .35), size:rand(.3, .5), end:.1,
          sprite:'streak', mode:'s', stretch:.06, color:'#ffffff', to:PAL.wind[2], k:1.2, drag:3, swirl:{x, z, w:-8}, fade:1.3});
      }
      motes(x, y, z, 6*big, {color:PAL.wind[3], to:PAL.wind[1], radius:[0, .5], rise:[.5, 2], out:[2, 4], size:[.14, .22], life:[.4, .7], sprite:'petal', spin:8});
      break;
  }
}
function steamCloud(x, y, z, big) {
  for (let i = 0; i < 7*big*Math.max(.6, budget); i++) {
    const d = Math.random()*TAU, out = rand(.8, 2.6);
    spawn({x:x+Math.sin(d)*.25, y:y*.6+rand(0, .4), z:z+Math.cos(d)*.25, vx:Math.sin(d)*out, vy:rand(1.2, 3), vz:Math.cos(d)*out,
      life:rand(.7, 1.15), size:rand(.5, .8)*big, end:rand(1.4, 2)*big, sprite:'smoke', color:'#c9d8dd', to:'#7f969e', k:.32, cover:.12,
      drag:2.2, gravity:.6, spin:rand(-1.2, 1.2), fadeIn:.04, fade:1.1});
  }
  ringWave(x, z, .4, 2.4*big, '#cfe3ea', .45, .7, 'shock', y*.4);
  flare(x, y, z, 1.3*big, PAL.white, {sprite:'spark8', life:.18, k:1});
}
// One-shot bursts: particles at birth ------------------------------------------
function begin(f) {
  const pal = palette(f), {x, z} = f, r = f.radius || 1;
  switch (f.kit) {
    case 'nova':
      flare(x, .8, z, r*.7, pal, {sprite:'spark8', life:.2});
      ringWave(x, z, r*.3, r*2.1, pal[2], .34, 1.1);
      ringWave(x, z, r*.2, r*1.4, pal[4], .22, .9, 'ring');
      sparks(x, .6, z, 8 + r*5, {color:pal[4], to:pal[2], speed:[2, 6+r*2], up:[1, 3.5], size:[.06, .1]});
      break;
    case 'flameRing':
      for (let i = 0; i < 16; i++) {
        const a = i*TAU/16, px = x+Math.sin(a)*r*.7, pz = z+Math.cos(a)*r*.7;
        flames(px, pz, 2, .3, {rise:[2, 4], life:[.3, .5]});
      }
      ringWave(x, z, .4, r*2.2, pal[2], .4, 1.1);
      flare(x, 1, z, 1.6, pal, {sprite:'spark8'});
      break;
    case 'parryFlash':
      flare(x, 1, z, 2.6, pal, {sprite:'spark8', life:.26, k:1.5, spin:3});
      spawn({x, y:1, z, size:1, end:r*2.4, sprite:'halo', color:pal[4], to:pal[2], k:1, life:.38, fadeIn:.01, fade:1.6});
      ringWave(x, z, .5, r*2.6, pal[3], .42, 1.3);
      ringWave(x, z, .3, r*1.8, '#ffffff', .25, 1, 'ring');
      sparks(x, 1, z, 26, {color:'#ffffff', to:pal[2], speed:[6, 13], up:[.5, 4], size:[.07, .12], life:[.2, .42]});
      break;
    case 'crack': {
      const a = f.angle || 0;
      spawn({x, y:.13, z, size:r*1.1, end:r*1.25, sprite:'scorch', mode:'d', color:'#120707', cover:.55, life:1.6, fadeIn:.03, fade:.8, rot:a, aspect:1.4});
      flames(x, z, f.lesser ? 2 : 4, r*.5, {rise:[2.5, 5], life:[.3, .5]});
      for (let i = 0; i < (f.lesser ? 3 : 6)*budget; i++) {
        const side = rand(-1, 1), speed = rand(1.5, 4.2);
        spawn({x:x+rand(-.4, .4), y:.2, z:z+rand(-.4, .4), vx:Math.cos(a)*side*speed, vy:rand(3.5, 7), vz:-Math.sin(a)*side*speed,
          life:rand(.45, .75), size:rand(.16, .3), end:.1, sprite:'debris', color:'#6a4238', cover:.95, gravity:-18, drag:.6, floor:.15, spin:rand(-9, 9), fade:.4});
      }
      break;
    }
    // A foe leaving the ground: a flat shock under its feet and streaks the
    // way it goes. Where it comes down, or meets a wall or a neighbour, the
    // floor answers with dust and chips.
    case 'launch': {
      const a = f.angle || 0, w = f.weight ?? .5;
      ringWave(x, z, .3, r*2.1, pal[3], .30, 1.2);
      ringWave(x, z, .2, r*1.3, '#ffffff', .2, .9, 'ring');
      flare(x, .8, z, r*1.1, pal, {sprite:'spark8', life:.16, k:1.2});
      sparks(x, .9, z, 10+12*w, {angle:a, spread:1.1, speed:[6*(.6+.5*w), 13*(.6+.5*w)], up:[1.5, 5], color:'#ffffff', to:pal[2], size:[.07, .12], life:[.18, .36]});
      break;
    }
    case 'thud': {
      const w = f.weight ?? .5;
      ringWave(x, z, .3, r*2, pal[3], .34, 1);
      for (let i = 0; i < (5+5*w)*Math.max(.6, budget); i++) {
        const d = Math.random()*TAU, out = rand(1, 3)*(.7+.6*w);
        spawn({x:x+Math.sin(d)*.2, y:rand(.1, .3), z:z+Math.cos(d)*.2, vx:Math.sin(d)*out, vy:rand(.6, 1.8), vz:Math.cos(d)*out,
          life:rand(.5, .85), size:rand(.4, .6)*r, end:rand(1, 1.5)*r, sprite:'smoke', color:'#d8c9a8', to:'#8f8672', k:.3, cover:.14,
          drag:2.4, gravity:.5, spin:rand(-1.2, 1.2), fadeIn:.04, fade:1.1});
      }
      for (let i = 0; i < (4+6*w)*budget; i++) {
        const d = Math.random()*TAU, out = rand(1.5, 4.5);
        spawn({x, y:.2, z, vx:Math.sin(d)*out, vy:rand(3, 6.5), vz:Math.cos(d)*out,
          life:rand(.4, .7), size:rand(.12, .24), end:.08, sprite:'debris', color:'#6a5a48', cover:.95, gravity:-18, drag:.6, floor:.15, spin:rand(-9, 9), fade:.4});
      }
      break;
    }
    // A full charge or a closing blow splits the floor ahead of the blade
    // and leaves embers hanging over the seams.
    case 'rupture': {
      const a = f.angle || 0, fx = Math.sin(a), fz = Math.cos(a);
      spawn({x:x+fx*r*.45, y:.13, z:z+fz*r*.45, size:r*1.2, end:r*1.4, sprite:'scorch', mode:'d', color:'#120707', cover:.5, life:1.5, fadeIn:.03, fade:.8, rot:a, aspect:1.5});
      ringWave(x, z, .4, r*1.7, pal[2], .32, 1);
      for (let i = 0; i < 9*budget; i++) {
        const side = rand(-1, 1), along = rand(.2, 1.1)*r, out = rand(1.2, 3.6), push = rand(.5, 2.5);
        spawn({x:x+fx*along+fz*side*.3, y:.2, z:z+fz*along-fx*side*.3, vx:fz*side*out+fx*push, vy:rand(3.5, 7.5), vz:-fx*side*out+fz*push,
          life:rand(.5, .85), size:rand(.16, .32), end:.1, sprite:'debris', color:'#6a4238', cover:.95, gravity:-18, drag:.6, floor:.15, spin:rand(-9, 9), fade:.4});
      }
      for (let i = 0; i < 3; i++) {
        const along = r*(.25+.4*i);
        embers(x+fx*along, .2, z+fz*along, 6*budget, {color:pal[4], to:pal[2], speed:[.3, 1.6], up:[1.6, 4.6], life:[.8, 1.6]});
      }
      break;
    }
    case 'slam': {
      const echo = f.echo;
      flare(x, .5, z, echo ? 1.2 : 2.2, pal, {sprite:'spark8', life:.2, k:1.3});
      ringWave(x, z, .6, r*2.3, pal[2], .42, 1.2);
      ringWave(x, z, .4, r*1.6, pal[4], .3, 1, 'ring');
      spawn({x, y:.13, z, size:r*1.4, end:r*1.6, sprite:'scorch', mode:'d', color:'#140a0a', cover:.55, life:1.8, fadeIn:.03, fade:.8, rot:Math.random()*TAU});
      if (!echo) for (let i = 0; i < 16*budget; i++) {
        const a = Math.random()*TAU, speed = rand(2.5, 6);
        spawn({x:x+Math.sin(a)*.4, y:.25, z:z+Math.cos(a)*.4, vx:Math.sin(a)*speed, vy:rand(4, 8.5), vz:Math.cos(a)*speed,
          life:rand(.5, .85), size:rand(.18, .34), end:.1, sprite:'debris', color:'#6d4a3e', cover:.95, gravity:-20, drag:.5, floor:.15, spin:rand(-10, 10), fade:.4});
      }
      smoke(x, .2, z, echo ? 3 : 7, {color:'#4a3632', radius:[0, r*.6], size:[.7, 1.2], out:[1, 3], rise:[.3, 1]});
      if (f.palette !== 'teal') embers(x, .3, z, echo ? 6 : 16, {speed:[1, 4], up:[3, 7]});
      break;
    }
    case 'roar':
      for (let i = 0; i < 3; i++) spawn({x, y:.2+i*.4, z, size:.8, end:r*2.2, sprite:'shock', mode:'d', color:pal[2], k:.9, life:.45+i*.12, fadeIn:.01, fade:1.5, rot:i});
      spawn({x, y:1.2, z, size:1.2, end:r*1.6, sprite:'ring', color:pal[3], k:.9, life:.4, fadeIn:.01, fade:1.6});
      sparks(x, 1.1, z, 22, {color:pal[4], to:pal[2], speed:[6, 12], up:[0, 2], size:[.07, .12], gravity:-2});
      smoke(x, .3, z, 6, {color:'#3c1414', radius:[0, .5], size:[.6, 1], out:[2, 4], rise:[.2, .6], cover:.3});
      break;
    case 'fan': {
      const a = f.angle || 0, spread = f.spread || 1;
      for (let i = 0; i < 14*budget; i++) {
        const off = a + rand(-spread*.5, spread*.5);
        spawn({x, y:.95, z, vx:Math.sin(off)*rand(9, 16), vy:rand(-.2, .6), vz:Math.cos(off)*rand(9, 16), life:rand(.12, .22),
          size:rand(.08, .13), end:.02, sprite:'streak', mode:'s', stretch:.05, color:pal[4], to:pal[2], k:1.3, drag:3});
      }
      flare(x+Math.sin(a)*.6, .95, z+Math.cos(a)*.6, 1.2, pal, {sprite:'spark6', life:.14});
      sparks(x, .4, z, 6, {sprite:'feather', mode:'b', color:'#ffffff', to:pal[2], angle:a+Math.PI, spread:1.2, speed:[1, 3], up:[1, 2.5], size:[.18, .28], gravity:-1.5, life:[.4, .7], spin:5});
      break;
    }
    case 'feathers':
      for (let i = 0; i < (f.soft ? 8 : 18)*budget; i++) {
        const a = Math.random()*TAU, speed = rand(1.5, f.soft ? 2.5 : 4.5);
        spawn({x, y:rand(.4, 1.2), z, vx:Math.sin(a)*speed, vy:rand(1, 3.5), vz:Math.cos(a)*speed, life:rand(.6, 1.1), size:rand(.22, .36), end:.1,
          sprite:'feather', color:'#ffffff', to:pal[2], k:1, gravity:-1.2, drag:1.6, spin:rand(-6, 6), fadeIn:.03, fade:1});
      }
      if (!f.soft) { ringWave(x, z, .4, r*2, pal[3], .35, 1); flare(x, .8, z, 1.4, pal, {sprite:'spark6'}); }
      break;
    case 'snap':
      flare(x, .4, z, 1.6, pal, {sprite:'spark8', life:.2});
      ringWave(x, z, r*2.2, .4, pal[3], .3, 1.2, 'ring');
      for (let i = 0; i < 8; i++) {
        const a = i*TAU/8;
        spawn({x:x+Math.sin(a)*r, y:.4, z:z+Math.cos(a)*r, vx:-Math.sin(a)*r*5, vy:1.5, vz:-Math.cos(a)*r*5, life:.2, size:.12, end:.04,
          sprite:'streak', mode:'s', stretch:.06, color:pal[4], to:pal[2], k:1.4, drag:4});
      }
      break;
    case 'thunder': {
      const small = f.small, heavy = f.heavy;
      const h = small ? 5 : 9;
      pillarOfLight(x, z, h, small ? .26 : .48, pal, heavy ? 1.2 : .9, small ? .11 : .16);
      flare(x, .6, z, small ? .84 : 1.47, pal, {sprite:'spark8', life:.12, k:1.1, spin:2});
      ringWave(x, z, .5, r*2.4, pal[2], .4, 1.3);
      ringWave(x, z, .3, r*1.4, '#ffffff', .25, 1, 'ring');
      spawn({x, y:.13, z, size:r*1.5, end:r*1.7, sprite:'scorch', mode:'d', color:'#120a1c', cover:.55, life:1.8, fadeIn:.02, fade:.8, rot:Math.random()*TAU});
      sparks(x, .5, z, small ? 10 : 28, {color:'#ffffff', to:pal[2], speed:[3, 10], up:[2, 7], size:[.06, .1], life:[.2, .5]});
      smoke(x, .3, z, small ? 2 : 6, {color:'#2a2140', radius:[0, r*.5], size:[.7, 1.2], out:[1, 2.5], rise:[.4, 1.2]});
      break;
    }
    case 'beam': {
      const tx = f.toX ?? x, tz = f.toZ ?? z, len = Math.hypot(tx-x, tz-z);
      if(f.arrowLine){
        // Fewer flecks. Every struck target owns its own exit plume.
        flare(x,.94,z,.81,pal,{sprite:'spark4',life:.14,k:.74});
        break;
      }
      for (let i = 0; i < Math.min(40, len*2.2)*budget; i++) {
        const u = Math.random(), px = x+(tx-x)*u, pz = z+(tz-z)*u, a = Math.random()*TAU;
        spawn({x:px, y:.95, z:pz, vx:Math.sin(a)*rand(.5, 2.5), vy:rand(-.5, 1.5), vz:Math.cos(a)*rand(.5, 2.5), life:rand(.25, .55),
          size:rand(.1, .22), end:.02, sprite:Math.random() < .5 ? 'spark4' : 'mote', color:pal[4], to:pal[2], k:1.3, drag:2, spin:rand(-5, 5)});
      }
      flare(x, .95, z, 1.18, pal, {sprite:'spark8', life:.14, k:1.1});
      flare(tx, .95, tz, .92, pal, {sprite:'spark6', life:.13});
      break;
    }
    case 'bolt': {
      const tx = f.toX ?? x, tz = f.toZ ?? z;
      // A chain's next source was its last target. Only flash the landing.
      flare(tx, .9, tz, 1.12, pal, {sprite:'spark8',life:.105});
      sparks(tx, .6, tz, 14, {color:'#ffffff', to:pal[2], speed:[3, 8], up:[1, 4]});
      break;
    }
    case 'frostWave':
      ringWave(x, z, .4, r*2.2, pal[2], .45, 1.1);
      ringWave(x, z, .3, r*1.6, pal[4], .3, .9, 'ring');
      spawn({x, y:.14, z, size:r*1.8, end:r*2.1, sprite:'hex', mode:'d', color:pal[3], k:.7, life:.7, fadeIn:.02, fade:1.2, rot:Math.random()*TAU});
      for (let i = 0; i < (8 + r*7)*budget; i++) {
        const a = Math.random()*TAU, speed = rand(1.5, 4 + r);
        spawn({x:x+Math.sin(a)*.3, y:rand(.2, .9), z:z+Math.cos(a)*.3, vx:Math.sin(a)*speed, vy:rand(.5, 2.5), vz:Math.cos(a)*speed,
          life:rand(.4, .75), size:rand(.14, .26), end:.05, sprite:Math.random() < .5 ? 'snow' : 'shard', color:'#ffffff', to:pal[2],
          k:1, gravity:-4, drag:2, spin:rand(-6, 6), fadeIn:.02});
      }
      break;
    case 'echo':
      ringWave(x, z, r*.3, r*2, pal[2], .4, 1.1, 'ring');
      ringWave(x, z, r*.2, r*1.4, pal[3], .3, .9, 'shock');
      flare(x, .9, z, Math.max(.8, r*.5), pal, {sprite:'spark6', life:.18});
      motes(x, .3, z, 6 + r*3, {color:pal[4], to:pal[2], radius:[0, r*.6], rise:[1, 2.6], size:[.12, .22], life:[.35, .6], sprite:'petal'});
      break;
    case 'meteor': break;
    // Hit bursts: every direct blow throws a burst shaped by what struck.
    case 'hitSlash': case 'hitForce': case 'hitPierce': case 'hitFire': case 'hitFrost': case 'hitShock': case 'hitSpirit': {
      // The silhouette, hit flash and weapon edge already share a contact
      // point. Reserve this layer for physical residue after that instant.
      if(budget<.12)break;
      const y=f.height??1,a=f.angle||0,heavy=!!f.heavy;
      const number=Math.round((heavy?11:6)*budget);
      const piercing=f.kit==='hitPierce',fire=f.kit==='hitFire';
      const dust=f.kit==='hitForce',leaves=f.kit==='hitSpirit',cold=f.kit==='hitFrost';
      const spray=leaves?'petal':cold?'shard':fire?'flame':dust?'debris':'streak';
      const rock=dust||cold,streak=spray==='streak';
      const speed=piercing?9:dust?3.4:leaves?2.6:5.2;
      for(let i=0;i<number;i++){
        const spread=piercing?.58:leaves?4.9:2.58;
        const dir=a+((i+.5)/number-.5)*spread;
        const v=speed*rand(.68,1.22),base=rock?.16:fire?.24:leaves?.19:.12;
        spawn({x,y:dust?.18:y,z,vx:Math.sin(dir)*v,vy:rand(.7,rock?4.6:3.1),vz:Math.cos(dir)*v,
          life:rand(.21,rock?.57:.40),size:base*rand(.62,1.22),end:.032,
          sprite:spray,mode:streak?'s':'b',stretch:.065,
          color:dust?'#b49475':pal[3],to:dust?'#57465b':pal[2],k:.94,
          cover:dust?.84:0,gravity:rock?-15:fire?.33:-5.2,drag:rock?.88:2.6,
          floor:.13,spin:streak||fire?0:rand(-7,7),fadeIn:.12,fade:.92});
      }
      if(heavy&&budget>.32)
        smoke(x,.18,z,2,{color:'#978477',size:[.37,.59],out:[1.3,2.1],rise:[.24,.55],cover:.21,life:[.26,.39]});
      break;
    }
    // 속성 피격: the engraved element (or two-element fusion) on the tool that struck.
    case 'hitLook': {
      // The underlying hit already carries the elemental palette. Limit
      // extra light on crowded volleys so the next attack stays legible.
      if(budget<.12)break;
      const scale=.46+.34*clamp(budget/.33);
      const y=f.height??1,a=f.angle??0,big=(f.heavy?1.16:1)*scale;
      const [e1, e2] = String(f.look || '').split('+');
      const key = f.look;
      if (key === 'fire+frost') { steamCloud(x, y, z, big); lookLayer('fire', x, y, z, a, big*.5); lookLayer('frost', x, y, z, a, big*.5); break; }
      if (!e2) { lookLayer(e1, x, y, z, a, big); break; }
      if (e1 === e2) {
        lookLayer(e1, x, y, z, a, big*1.45);
        ringWave(x, z, .5, 2.6*big, (PAL[e1] || PAL.gold)[3], .4, 1.3, 'shock', y*.4);
        break;
      }
      lookLayer(e1, x, y, z, a, big*.8);
      lookLayer(e2, x, y, z, a, big*.8);
      if (key === 'fire+storm') flare(x, y, z, 2*big, ['#3a1030','#c23a8a','#ff7ad0','#ffd0f0','#ffffff'], {sprite:'spark8', life:.2, k:1.6, spin:4});
      else if (key === 'fire+light') flare(x, y+.2, z, 2.4*big, PAL.fire, {sprite:'sun', life:.32, k:1.5, spin:1});
      else if (key === 'frost+wind') motes(x, y, z, 18*big, {color:'#ffffff', to:'#9fe6ff', radius:[.3, 1.1], rise:[.2, 1.4], size:[.12, .22], life:[.6, 1], sprite:'snow', swirl:{x, z, w:9}, spin:4});
      else if (key === 'frost+light') {
        const count=budget<.25?2:3;
        for(let i=0;i<count;i++){
          const d=i/count*TAU+Math.random()*.4;
          pillarOfLight(x+Math.sin(d)*.55,z+Math.cos(d)*.55,1.1*big,.18,PAL.frost,1,.27);
        }
      }
      else if (key === 'light+storm') {
        pillarOfLight(x,z,3.2*big,.33,PAL.gold,1.1,.26);
        flare(x,.4,z,1.5*big,PAL.storm,{sprite:'spark8',life:.18});
      }
      else if (key === 'frost+storm') flare(x, y, z, 1.8*big, PAL.frost, {sprite:'spark8', life:.18, k:1.7, spin:6});
      else ringWave(x, z, .4, 2.2*big, (PAL[e2] || PAL.gold)[3], .36, 1.2, 'shock', y*.4);
      break;
    }
    // 빙결: ice closes around a foe.
    case 'freeze':
      ringWave(x, z, .3, r*2.2, '#bfeaff', .4, 1.2, 'ring');
      spawn({x, y:.14, z, size:r*1.6, end:r*2, sprite:'hex', mode:'d', color:'#9fe6ff', k:.9, life:.8, fadeIn:.02, fade:1.2, rot:Math.random()*TAU});
      for (let i = 0; i < 12*budget; i++) {
        const d = i/12*TAU;
        spawn({x:x+Math.sin(d)*r*.9, y:.2, z:z+Math.cos(d)*r*.9, vx:-Math.sin(d)*2, vy:rand(2, 4), vz:-Math.cos(d)*2, life:.4, size:rand(.12, .2), end:.04,
          sprite:'spark4', color:'#ffffff', to:'#9fe6ff', k:1.4, drag:3, fade:1});
      }
      flare(x, 1, z, 1.6, PAL.frost, {sprite:'spark8', life:.2});
      break;
    // 파쇄: the ice bursts apart in glittering shards.
    case 'shatter': {
      const big = f.big ? 1.6 : 1;
      flare(x, 1, z, 2.4*big, PAL.frost, {sprite:'spark8', life:.26, k:1.7, spin:3});
      ringWave(x, z, .4, r*2.6*big, '#dff6ff', .42, 1.4, 'shock');
      ringWave(x, z, .3, r*1.8*big, '#9fe6ff', .32, 1.2, 'ring');
      for (let i = 0; i < 26*big*budget; i++) {
        const d = Math.random()*TAU, speed = rand(4, 11)*big;
        spawn({x:x+rand(-.2, .2), y:rand(.4, 1.5), z:z+rand(-.2, .2), vx:Math.sin(d)*speed, vy:rand(2, 7), vz:Math.cos(d)*speed,
          life:rand(.45, .8), size:rand(.14, .3), end:.05, sprite:Math.random() < .6 ? 'shard' : 'spark4', color:'#ffffff', to:'#8fd8ff',
          cover:.4, k:1.5, gravity:-16, drag:.9, floor:.14, spin:rand(-14, 14), fade:.7});
      }
      motes(x, .6, z, 12*big, {color:'#f2fbff', to:'#9fe6ff', radius:[0, .8], rise:[.4, 1.6], out:[1, 3], size:[.18, .32], life:[.6, 1], sprite:'mote'});
      break;
    }
    // Skill and charge mastery: every training rank adds a visible layer.
    // 1 a rune ring, 2 a rising spiral, 3 a turning sigil and halo,
    // 4 a crowned pillar of light with white feathers.
    case 'mastery': {
      const rank = f.rank || 1, k = .8 + rank*.15;
      ringWave(x, z, r*.25, r*(1.3 + rank*.25), pal[2], .32 + rank*.05, k, 'ring');
      motes(x, .2, z, 4 + rank*3, {color:pal[4], to:pal[2], radius:[r*.3, r*.9], rise:[1, 2 + rank*.6], size:[.1, .2], life:[.35, .7], sprite:'spark4'});
      if (rank >= 2) for (let i = 0; i < (8 + rank*3)*budget; i++) {
        const a = i/(8 + rank*3)*TAU, speed = rand(1.2, 2.4);
        spawn({x:x+Math.sin(a)*r*.6, y:.3, z:z+Math.cos(a)*r*.6, vx:Math.sin(a)*speed*.4, vy:rand(2.5, 4.5), vz:Math.cos(a)*speed*.4,
          life:rand(.4, .7), size:rand(.1, .18), end:.03, sprite:'spark4', color:pal[4], to:pal[2], k:1.3, drag:1.4,
          swirl:{x, z, w:i%2 ? 6 : -6}, spin:rand(-6, 6)});
      }
      if (rank >= 3) {
        spawn({x, y:.15, z, size:r*1.6, end:r*2.2, sprite:'hex', mode:'d', color:pal[3], k:.85, life:.6, fadeIn:.02, fade:1.2, rot:Math.random()*TAU, spin:2.5});
        spawn({x, y:1.1, z, size:r*.8, end:r*1.8, sprite:'halo', color:pal[4], to:pal[2], k:1, life:.42, fadeIn:.01, fade:1.5});
      }
      if (rank >= 4) {
        pillarOfLight(x, z, 7, .8, pal, 1.2, .5);
        flare(x, 1.2, z, 2.4, PAL.white, {sprite:'spark8', life:.24, k:1.5, spin:2});
        for (let i = 0; i < 10*budget; i++) {
          const a = Math.random()*TAU, speed = rand(2, 4);
          spawn({x, y:rand(.8, 1.6), z, vx:Math.sin(a)*speed, vy:rand(1.5, 3.5), vz:Math.cos(a)*speed, life:rand(.6, 1), size:rand(.2, .32), end:.1,
            sprite:'feather', color:'#ffffff', to:pal[2], k:1, gravity:-1.2, drag:1.6, spin:rand(-6, 6), fadeIn:.03, fade:1});
        }
      }
      break;
    }
    case 'fusion': {
      const other = named[f.second] || family(f.second);
      flare(x, 1, z, 1.6, pal, {sprite:'spark8', life:.22, k:1.4});
      flare(x, 1, z, 1.2, other, {sprite:'spark6', life:.26, k:1.2, rot:.4});
      ringWave(x, z, .4, r*2.4, pal[2], .45, 1.1, 'ring');
      ringWave(x, z, .3, r*2, other[2], .4, 1.1, 'shock');
      for (let i = 0; i < 20*budget; i++) {
        const a = i/20*TAU, use = i%2 ? other : pal, speed = rand(2.5, 4.5);
        spawn({x:x+Math.sin(a)*.4, y:rand(.6, 1.2), z:z+Math.cos(a)*.4, vx:Math.sin(a)*speed, vy:rand(.5, 2), vz:Math.cos(a)*speed,
          life:rand(.35, .6), size:rand(.12, .22), end:.03, sprite:'spark4', color:use[4], to:use[2], k:1.3, drag:2.2,
          swirl:{x, z, w:i%2 ? 7 : -7}, spin:rand(-6, 6)});
      }
      break;
    }
    case 'thrust': {
      const tx = f.toX ?? x, tz = f.toZ ?? z;
      for (let i = 0; i < 26*budget; i++) {
        const u = Math.random(), a = (f.angle || 0) + (Math.random() < .5 ? 1 : -1)*Math.PI/2;
        spawn({x:x+(tx-x)*u, y:rand(.6, 1.3), z:z+(tz-z)*u, vx:Math.sin(a)*rand(1, 4), vy:rand(0, 1.5), vz:Math.cos(a)*rand(1, 4),
          life:rand(.2, .4), size:rand(.07, .12), end:.02, sprite:'streak', mode:'s', stretch:.05, color:pal[4], to:pal[2], k:1.4, drag:3});
      }
      if (!f.echo) flare(tx, 1, tz, 1.5, pal, {sprite:'spark8'});
      break;
    }
  }
}

// Persistent skill objects: emit particles while alive -------------------------
function stepKit(f, dt, time) {
  const pal = palette(f), {x, z} = f, r = f.radius || 1;
  let st = memory.get(f);
  if (!st) { st = {age:0, born:time}; memory.set(f, st); if (f.type === 'kit') begin(f); else start(f, st, time); }
  st.age += dt;
  if (!(dt > 0)) return;
  switch (f.kit) {
    case 'meteor': {
      const p = clamp(f.progress), at = f.impactAt ?? .6;
      if (p < at) {
        const fall = p/at, height = 7*(1-fall), lead = 3*(1-fall);
        const mx = x - lead*.6, mz = z + lead*.2;
        for (let i = 0, n = carry(st, 70, dt); i < n; i++)
          spawn({x:mx+rand(-.2, .2), y:height+rand(-.2, .2), z:mz+rand(-.2, .2), vx:rand(-.5, .5), vy:rand(0, 1.5), vz:rand(-.5, .5),
            life:rand(.25, .45), size:rand(.3, .55)*(f.big ? 1.3 : .8), end:.1, sprite:Math.random() < .6 ? 'flame' : 'smoke',
            color:'#ffd27a', to:'#c8300c', k:.9, drag:1.5, fadeIn:.03});
      } else if (!st.hit) {
        st.hit = true;
        const s = f.big ? 1 : .6;
        flare(x, .6, z, 2.6*s, pal, {sprite:'spark8', life:.24, k:1.4});
        ringWave(x, z, .6, r*2.4, pal[2], .45, 1.3);
        spawn({x, y:.13, z, size:r*1.6, end:r*1.8, sprite:'scorch', mode:'d', color:'#140a0a', cover:.6, life:2, fadeIn:.02, fade:.8, rot:Math.random()*TAU});
        flames(x, z, 14*s, r*.6, {rise:[3, 7], life:[.4, .7]});
        embers(x, .4, z, 22*s, {speed:[2, 6], up:[3, 8]});
        smoke(x, .4, z, 6*s, {color:'#3a2420', radius:[0, r*.5], size:[.8, 1.3], out:[1, 3], rise:[.5, 1.5]});
        for (let i = 0; i < 12*s*budget; i++) {
          const a = Math.random()*TAU, speed = rand(2.5, 6.5);
          spawn({x, y:.3, z, vx:Math.sin(a)*speed, vy:rand(4, 9), vz:Math.cos(a)*speed, life:rand(.5, .85), size:rand(.18, .32), end:.08,
            sprite:'debris', color:'#6d4a3e', cover:.95, gravity:-20, drag:.5, floor:.15, spin:rand(-10, 10), fade:.4});
        }
      }
      break;
    }
    case 'frostAura':
      if (Math.random() < dt*30*budget) {
        const a = Math.random()*TAU;
        spawn({x:x+Math.sin(a)*r, y:rand(.1, .6), z:z+Math.cos(a)*r, vx:Math.cos(a)*2, vy:rand(.2, .8), vz:-Math.sin(a)*2, life:rand(.35, .6),
          size:rand(.12, .2), end:.04, sprite:'snow', color:'#ffffff', to:pal[2], k:1, drag:2, spin:rand(-5, 5)});
      }
      break;
    case 'brand':
      if (Math.random() < dt*6) motes(x, (f.height || 2.2) - .3, z, 1, {color:pal[3], to:pal[1], radius:[0, .2], rise:[.2, .6], size:[.1, .16], life:[.3, .5]});
      break;
    case 'orbit':
      for (let i = 0; i < f.count; i++) {
        if (Math.random() > dt*14*budget) continue;
        const a = f.spin + i*TAU/f.count, px = x+Math.sin(a)*r, pz = z+Math.cos(a)*r;
        spawn({x:px, y:rand(.8, 1.2), z:pz, vx:Math.cos(a)*-2, vy:rand(0, .6), vz:Math.sin(a)*2, life:rand(.2, .4), size:rand(.12, .2), end:.02,
          sprite:'spark4', color:pal[4], to:pal[2], k:1.2, drag:2, spin:rand(-6, 6)});
      }
      break;
    case 'decoy':
      if (Math.random() < dt*30*budget) {
        const a = Math.random()*TAU, d = rand(2.5, 4.2);
        spawn({x:x+Math.sin(a)*d, y:rand(.2, 1.4), z:z+Math.cos(a)*d, life:rand(.45, .7), size:rand(.12, .22), end:.03, sprite:'mote',
          color:pal[4], to:pal[2], k:1.1, pull:{x, y:1, z, strength:7}, drag:2.4, fadeIn:.1});
      }
      break;
    case 'cyclone':
      for (let i = 0, n = carry(st, 90, dt); i < n; i++) {
        const a = Math.random()*TAU, d = rand(r*.5, r);
        spawn({x:x+Math.sin(a)*d, y:rand(.15, 1.3), z:z+Math.cos(a)*d, vx:Math.cos(a)*6, vy:rand(.5, 2), vz:-Math.sin(a)*6, life:rand(.2, .4),
          size:rand(.2, .4), end:.05, sprite:Math.random() < .6 ? 'flame' : 'spark4', color:'#ffd27a', to:'#d8300c', k:.9, drag:1.5,
          swirl:{x, z, w:-9}, fadeIn:.04});
      }
      if (Math.random() < dt*10) embers(x, .5, z, 2, {speed:[2, 5], up:[2, 5]});
      break;
    case 'target':
      if (Math.random() < dt*18*budget) motes(x, .15, z, 1, {color:pal[3], to:pal[1], radius:[r*.9, r], rise:[.4, 1.2], size:[.14, .22], life:[.3, .5]});
      break;
    case 'pillar': {
      flames(x, z, carry(st, 40, dt)/Math.max(budget, .01), .7, {size:[.5, .9], rise:[4, 7.5], life:[.5, .85], spread:.6});
      if (Math.random() < dt*14) embers(x, 1.4, z, 2, {speed:[.5, 2], up:[3, 6]});
      if (Math.random() < dt*8) {
        const a = Math.random()*TAU;
        flames(x+Math.sin(a)*r*.95, z+Math.cos(a)*r*.95, 1, .2, {size:[.25, .4], rise:[1.2, 2.2], life:[.3, .45]});
      }
      if (Math.random() < dt*4) smoke(x, 3.2, z, 1, {color:'#2a1d1d', radius:[0, .4], size:[.8, 1.2], rise:[1, 2], cover:.3});
      break;
    }
    case 'stance':
      if (Math.random() < dt*26*budget) {
        const a = Math.random()*TAU;
        spawn({x:x+Math.sin(a)*1.25, y:.1, z:z+Math.cos(a)*1.25, vx:0, vy:rand(1.5, 3), vz:0, life:rand(.3, .5), size:rand(.1, .16), end:.03,
          sprite:'streak', mode:'s', stretch:.06, color:pal[4], to:pal[2], k:1.2});
      }
      break;
    case 'rage':
      if (Math.random() < dt*20*budget) {
        const a = Math.random()*TAU;
        spawn({x:x+Math.sin(a)*.45, y:rand(.2, 1.2), z:z+Math.cos(a)*.45, vx:0, vy:rand(1.5, 3), vz:0, life:rand(.3, .55), size:rand(.18, .3), end:.04,
          sprite:'flame', color:'#ffb48a', to:'#c2201a', k:.85, fadeIn:.05, aspect:1.3});
      }
      break;
    case 'draw':
      if (Math.random() < dt*40*budget) {
        const a = Math.random()*TAU, d = rand(.8, 1.6);
        spawn({x:x+Math.sin(a)*d, y:rand(.5, 1.5), z:z+Math.cos(a)*d, life:rand(.25, .4), size:rand(.1, .18), end:.02, sprite:'mote',
          color:pal[4], to:pal[2], k:1.3, pull:{x:x+Math.sin(f.angle||0)*.5, y:.95, z:z+Math.cos(f.angle||0)*.5, strength:14}, drag:3});
      }
      break;
    case 'zone':
      if (Math.random() < dt*10*budget) motes(x, .1, z, 1, {color:pal[3], to:pal[1], radius:[0, r], rise:[.2, .8], size:[.12, .2], life:[.4, .7]});
      break;
    case 'lane':
      if (Math.random() < dt*20*budget) {
        const u = Math.random();
        motes(x+(f.toX-x)*u, .2, z+(f.toZ-z)*u, 1, {color:pal[4], to:pal[2], radius:[0, .3], rise:[.3, 1], size:[.1, .18], life:[.3, .5]});
      }
      break;
    case 'trap':
      if (f.armed && Math.random() < dt*3) motes(x, .1, z, 1, {color:pal[4], to:pal[2], radius:[0, .5], rise:[.3, .8], size:[.08, .14], life:[.3, .5]});
      break;
    case 'orb':
      for (let i = 0, n = carry(st, 50, dt); i < n; i++) {
        const a = Math.random()*TAU;
        spawn({x:x+Math.sin(a)*.3, y:1+rand(-.3, .3), z:z+Math.cos(a)*.3, vx:Math.sin(a)*rand(1, 3), vy:rand(-.5, 1.5), vz:Math.cos(a)*rand(1, 3),
          life:rand(.12, .28), size:rand(.06, .1), end:.02, sprite:'streak', mode:'s', stretch:.05, color:'#ffffff', to:pal[2], k:1.4, drag:3});
      }
      if (Math.random() < dt*22) spawn({x, y:1, z, size:.7, end:.2, sprite:'mote', color:pal[3], to:pal[1], k:.6, life:.5, fadeIn:.02});
      break;
    case 'thunderMark':
      if (Math.random() < dt*20*budget) {
        const a = Math.random()*TAU;
        spawn({x:x+Math.sin(a)*r, y:.12, z:z+Math.cos(a)*r, vx:-Math.sin(a)*r*1.4, vy:.6, vz:-Math.cos(a)*r*1.4, life:.6, size:.14, end:.04, sprite:'spark4', color:pal[4], to:pal[2], k:1});
      }
      break;
    case 'plague':
      if (Math.random() < dt*16*budget) {
        const a = Math.random()*TAU, d = r*Math.sqrt(Math.random())*.9;
        spawn({x:x+Math.sin(a)*d, y:.15, z:z+Math.cos(a)*d, vx:0, vy:rand(.3, .9), vz:0, life:rand(.5, .9), size:rand(.18, .34), end:.42,
          sprite:'bubble', color:pal[3], to:pal[1], k:.8, fadeIn:.2});
      }
      if (Math.random() < dt*6) smoke(x, .2, z, 1, {color:'#1f2b14', radius:[0, r*.8], size:[.6, 1], rise:[.2, .5], cover:.35, out:[.1, .3]});
      break;
    case 'wisp':
      for (let i = 0, n = carry(st, f.big ? 50 : 34, dt); i < n; i++)
        spawn({x:x+rand(-.08, .08), y:(f.big ? 1 : .95)+rand(-.08, .08), z:z+rand(-.08, .08), vx:rand(-.3, .3), vy:rand(0, .6), vz:rand(-.3, .3),
          life:rand(.25, .45), size:rand(.16, .28)*(f.big ? 1.5 : 1), end:.03, sprite:Math.random() < .3 ? 'petal' : 'mote', color:pal[3], to:pal[1], k:1.15, drag:2, spin:rand(-4, 4)});
      break;
    case 'lantern':
      if (Math.random() < dt*12*budget) motes(x, 1.2, z, 1, {color:pal[4], to:pal[2], radius:[0, .4], rise:[.4, 1.1], size:[.1, .18], life:[.6, 1]});
      if (f.covered && Math.random() < dt*6) motes(x, .2, z, 1, {color:'#c8ffd9', to:'#4fbf7f', radius:[.5, r], rise:[.6, 1.4], size:[.12, .2], sprite:'cross'});
      break;
    case 'shield':
      if (Math.random() < dt*8) {
        const a = Math.random()*TAU, b = a + rand(.5, 1.3), h1 = rand(.3, 1.7), h2 = rand(.3, 1.7);
        st.arcs = st.arcs || [];
        st.arcs.push({pts:jagged(x+Math.sin(a)*r, h1, z+Math.cos(a)*r, x+Math.sin(b)*r, h2, z+Math.cos(b)*r, .18, 5), until:st.age+.09});
      }
      break;
    case 'trace':
      if (Math.random() < dt*20*budget) {
        const u = Math.random();
        motes(x+(f.toX-x)*u, .6, z+(f.toZ-z)*u, 1, {color:pal[4], to:pal[2], radius:[0, .2], rise:[.2, .7], size:[.1, .16], life:[.2, .35]});
      }
      break;
  }
}
function start(f, st, time) {
  if (f.kit === 'decoy' && f.ghost) holdGhost(f.ghost, time, '#e8f3ff', 1.55, .75);
  if (f.kit === 'mirror' && f.ghost) holdGhost(f.ghost, time, '#e8f3ff', f.ghostLife || .42, .8);
  if (f.kit === 'pillar') {
    pillarOfLight(f.x, f.z, 6, 1, PAL.fire, 1, .5);
    ringWave(f.x, f.z, .4, (f.radius||2)*2, PAL.fire[2], .45, 1.2);
  }
  if (f.kit === 'orb') flare(f.x, 1, f.z, 1.6, PAL.storm, {sprite:'spark8'});
  if (f.kit === 'trap') ringWave(f.x, f.z, .3, 1.4, PAL.teal[3], .3, .9, 'ring');
  if (f.kit === 'lantern') { pillarOfLight(f.x, f.z, 3.5, .5, PAL.lantern, .8, .4); ringWave(f.x, f.z, .4, 6, PAL.lantern[2], .5, .8, 'ring'); }
  if (f.kit === 'plague') { ringWave(f.x, f.z, .4, (f.radius||2)*2, PAL.plague[2], .5, .9); smoke(f.x, .2, f.z, 5, {color:'#24321a', radius:[0, f.radius*.6], size:[.7, 1.1], cover:.4}); }
  if (f.kit === 'shield') { spawn({x:f.x, y:1, z:f.z, size:.6, end:2.8, sprite:'halo', color:PAL.storm[4], to:PAL.storm[2], k:.9, life:.35, fadeIn:.01, fade:1.5}); }
  if (f.kit === 'mark') flare(f.x, 2, f.z, 1, PAL.gold, {sprite:'spark8'});
}

// Drawing ------------------------------------------------------------------
function drawOrbit(sb, f, t) {
  const pal = palette(f), {x, z} = f, r = f.radius, fade = clamp(Math.min(1, (f.progress||0)*30, (1-(f.progress||0))*12));
  sb.decal(x, .12, z, r*2.25, 'ring', lit(pal[2], .18*fade), t*.6);
  sb.decal(x, .11, z, r*2.6, 'glow', lit(pal[1], .16*fade));
  for (let i = 0; i < f.count; i++) {
    const a = f.spin + i*TAU/f.count, px = x+Math.sin(a)*r, pz = z+Math.cos(a)*r, y = 1 + .12*Math.sin(t*6+i);
    // Tangent: the blades cut along their path around the pilgrim.
    const tx = Math.cos(a), tz = -Math.sin(a);
    const pts = [], cols = [];
    for (let k = 0; k <= 6; k++) {
      const b = a + k*.1; pts.push([x+Math.sin(b)*r, y, z+Math.cos(b)*r]); cols.push(lit(pal[2], (1-k/6)*.32*fade));
    }
    sb.ribbon(pts, .22, cols, 'trail');
    // A spectral sword: long bright blade, short crossguard and a soft halo.
    const bx = -tx, bz = -tz, tip = [px+bx*.55, y-.1, pz+bz*.55];
    sb.axial(px, y, pz, bx, -.18, bz, .78, .26, 'ray', lit(pal[3], 1.25*fade), lit(pal[1], .3*fade));
    sb.axial(px, y, pz, bx, -.18, bz, .7, .09, 'ray', lit('#ffffff', 1.5*fade));
    sb.axial(px-bx*.45, y+.08, pz-bz*.45, Math.sin(a), 0, Math.cos(a), .2, .05, 'streak', lit(pal[4], 1.1*fade));
    sb.billboard(px, y, pz, 1.1, 'glow', lit(pal[2], .5*fade));
    sb.billboard(...tip, .32, 'spark4', lit(pal[4], 1*fade), t*3);
  }
}
// Banked cuts sit behind the shoulders. The hilts stay close to the body
// so the bright tips remain readable over ground telegraphs.
function drawEdgeStock(sb, f, t) {
  const {x,z,count,angle}=f;
  const strength=count===3?1.08+.14*Math.cos(t*7):.72;
  for(let i=0;i<count;i++){
    const a=angle+Math.PI+(i-(count-1)*.5)*.94;
    const dx=Math.sin(a),dz=Math.cos(a),px=x+dx*.87,pz=z+dz*.87;
    const y=1.43+.065*Math.sin(t*4+i);
    sb.axial(px,y,pz,dx,.96,dz,1.06,.34,'ray',lit('#ff7334',strength),lit('#f64b29',.22));
    sb.axial(px,y,pz,dx,.96,dz,.91,.085,'ray',lit('#fff6c3',strength*1.3));
    sb.axial(px-dx*.21,y-.2,pz-dz*.21,dz,0,-dx,.32,.07,'streak',lit('#ffdc8f',strength));
    sb.billboard(px,y,pz,.84,'glow',lit('#ff9e60',.38*strength));
    sb.billboard(px+dx*.28,y+.27,pz+dz*.28,.23,'spark4',lit('#fff7ce',strength),t*2+i);
  }
}
// 보호의 영: small winged lights circling the pilgrim; a spent one dims.
function drawWard(sb, f, t) {
  const pal = palette(f), {x, z} = f, r = f.radius;
  sb.decal(x, .11, z, r*2.2, 'ring', lit(pal[2], .10 + .04*f.count), t*.4);
  for (let i = 0; i < f.count; i++) {
    const a = f.spin + i*TAU/f.count, px = x+Math.sin(a)*r, pz = z+Math.cos(a)*r, y = 1.05 + .1*Math.sin(t*5+i*2);
    const k = f.dim?.[i] ? .35 : 1, tx = Math.cos(a), tz = -Math.sin(a);
    sb.billboard(px, y, pz, .9, 'glow', lit(pal[2], .55*k));
    sb.billboard(px, y, pz, .34, 'orb', lit('#ffffff', 1.3*k));
    for (const s of [-1, 1]) sb.axial(px, y+.05, pz, tz*s, .35, -tx*s, .34, .12, 'streak', lit(pal[4], .9*k));
    const trail = [], cols = [];
    for (let j = 0; j <= 5; j++) { const b = a - j*.12; trail.push([x+Math.sin(b)*r, y, z+Math.cos(b)*r]); cols.push(lit(pal[3], (1-j/5)*.3*k)); }
    sb.ribbon(trail, .14, cols, 'trail');
  }
}
function drawDecoy(sb, f, t) {
  const pal = palette(f), {x, z} = f, p = clamp(f.progress), fade = clamp(Math.min(p*10, (1-p)*8)), pulse = .8 + .2*Math.sin(t*14);
  sb.decal(x, .13, z, 2.4 + p*.6, 'seal', lit(pal[2], .75*fade), -t*2.2);
  sb.decal(x, .12, z, (f.radius||4)*2*(1-p*.4), 'ring', lit(pal[1], .32*fade), t);
  sb.axial(x, 1, z, 0, 1, 0, 1.05, .5, 'ray', lit(pal[3], .75*fade*pulse), lit(pal[1], .1*fade));
  sb.billboard(x, 1, z, 2.2, 'glow', lit(pal[2], .38*fade*pulse));
  // Rising warning glow tells when the image will burst.
  if (p > .6) sb.billboard(x, 1, z, 1 + (p-.6)*5, 'spark8', lit('#ffffff', (p-.6)*2*fade), t*4);
}
// The light double: a small seal under its feet and a soft column of light.
function drawMirror(sb, f, t) {
  if (f.ghost) return;
  const pal = palette(f), {x, z} = f, p = clamp(f.progress), fade = clamp(Math.min(p*12, (1-p)*8)), pulse = .82 + .18*Math.sin(t*9);
  sb.decal(x, .13, z, 1.7, 'seal', lit(pal[2], .7*fade), t*1.6);
  sb.axial(x, 1, z, 0, 1, 0, .8, .42, 'ray', lit(pal[3], .55*fade*pulse), lit(pal[1], .08*fade));
  sb.billboard(x, 1, z, 1.6, 'glow', lit(pal[2], .3*fade*pulse));
  if (p > .8) sb.billboard(x, 1, z, .8 + (p-.8)*5, 'spark8', lit('#ffffff', (p-.8)*3*fade), t*4);
}
function drawParry(sb, f, t) {
  const pal = palette(f), a = f.angle || 0, {x, z} = f;
  const fx = Math.sin(a), fz = Math.cos(a), cx = x+fx*.75, cz = z+fz*.75;
  const pulse = .85 + .15*Math.sin(t*20);
  sb.plane(cx, 1, cz, Math.cos(a)*.85, 0, -Math.sin(a)*.85, 0, .95, 0, 'wardBloom', lit(pal[3], 1.05*pulse));
  sb.plane(cx, 1, cz, Math.cos(a)*1.1, 0, -Math.sin(a)*1.1, 0, 1.2, 0, 'glow', lit(pal[2], .5*pulse));
  sb.billboard(cx, 1.05, cz, .7, 'spark8', lit('#ffffff', .8*pulse), t*2);
  sb.decal(x, .12, z, 2.4, 'ring', lit(pal[2], .4*pulse), t);
}
function drawCyclone(sb, f, t) {
  const pal = palette(f), {x, z} = f, r = f.radius, p = clamp(f.progress), fade = clamp(Math.min(p*12, (1-p)*10));
  sb.decal(x, .13, z, r*2.1, 'swirl', lit(pal[2], .9*fade), -t*12);
  sb.decal(x, .12, z, r*2.4, 'ring', lit(pal[3], .55*fade), t*3);
  for (let k = 0; k < 3; k++) {
    const pts = [], cols = [], base = -t*13 + k*TAU/3, y = .55 + k*.35;
    for (let i = 0; i <= 10; i++) {
      const b = base + i*.2, rr = r*(.75 + .1*k);
      pts.push([x+Math.sin(b)*rr, y, z+Math.cos(b)*rr]); cols.push(lit(pal[i > 6 ? 3 : 2], (i/10)*.9*fade));
    }
    sb.ribbon(pts, .5 - k*.08, cols, 'trail');
  }
}
function drawTarget(sb, f, t) {
  const pal = palette(f), {x, z} = f, r = f.radius;
  sb.decal(x, .13, z, r*2, 'seal', lit(pal[2], .55), t*.8);
  sb.decal(x, .14, z, r*1.1*(1 + .1*Math.sin(t*18)), 'ring', lit(pal[3], .7));
  sb.decal(x, .12, z, r*2.2, 'glow', lit(pal[1], .25));
}
function drawPillar(sb, f, t) {
  const pal = palette(f), {x, z} = f, r = f.radius, p = clamp(f.progress), fade = clamp(Math.min(p*20, (1-p)*14));
  const flick = .85 + .15*Math.sin(t*23) + .08*Math.sin(t*41);
  sb.decal(x, .13, z, r*2.1, 'glow', lit(pal[2], (f.covered ? .55 : .34)*fade));
  sb.decal(x, .135, z, r*1.7, 'seal', lit(pal[3], .32*fade), t*.4);
  sb.decal(x, .12, z, r*2.05, 'ring', lit(pal[3], .5*fade), -t*.8);
  sb.decal(x, .11, z, 2.2, 'scorch', dark('#140a0a', .5*fade));
  sb.axial(x, 2.2, z, 0, 1, 0, 2.3, .55, 'ray', lit(pal[3], 1.05*fade*flick), lit(pal[1], .25*fade));
  sb.axial(x, 2.2, z, 0, 1, 0, 2.3, 1.1, 'ray', lit(pal[2], .45*fade*flick), lit(pal[0], .1*fade));
  sb.billboard(x, .8, z, 2.6, 'glow', lit(pal[2], .5*fade*flick));
  for (let i = 0; i < 3; i++) {
    const a = t*2.2 + i*TAU/3, y = .5 + ((t*.9 + i/3)%1)*3.6;
    sb.billboard(x+Math.sin(a)*.55, y, z+Math.cos(a)*.55, .55, 'flame', lit(pal[3], .7*fade), 0, 1.3);
  }
}
function drawStance(sb, f, t) {
  const pal = palette(f), {x, z} = f, p = clamp(f.progress), fade = clamp(Math.min(p*14, (1-p)*14+.4));
  sb.decal(x, .13, z, 2.6, 'seal', lit(pal[2], .7*fade), t*.5);
  for (let i = 0; i < 6; i++) {
    const a = i*TAU/6 + t*.4, px = x+Math.sin(a)*1.05, pz = z+Math.cos(a)*1.05;
    sb.plane(px, .75, pz, Math.cos(a)*.32, 0, -Math.sin(a)*.32, 0, .5, 0, 'wardPlate', lit(pal[3], .7*fade));
  }
  sb.billboard(x, .9, z, 2, 'glow', lit(pal[1], .3*fade));
}
function drawRage(sb, f, t) {
  const pal = palette(f), {x, z} = f, p = clamp(f.progress), fade = clamp(Math.min(p*20, (1-p)*8));
  sb.decal(x, .12, z, 1.9, 'ring', lit(pal[2], .55*fade*(0.8 + .2*Math.sin(t*12))), t*2);
  sb.billboard(x, .9, z, 1.8, 'glow', lit(pal[2], .28*fade));
}
function drawDraw(sb, f, t) {
  const pal = palette(f), a = f.angle || 0, p = clamp(f.progress);
  const hx = f.x+Math.sin(a)*.55, hz = f.z+Math.cos(a)*.55;
  sb.billboard(hx, .95, hz, .4 + p*1.4, 'spark8', lit(pal[4], .6 + p*.8), t*3);
  sb.billboard(hx, .95, hz, 1 + p*2, 'glow', lit(pal[2], .3 + p*.5));
  sb.axial(f.x+Math.sin(a)*2.6, .95, f.z+Math.cos(a)*2.6, Math.sin(a), 0, Math.cos(a), 2.2, .05 + p*.06, 'ray', lit(pal[3], p*.6));
}
function drawLane(sb, f) {
  const pal = palette(f), fade = clamp(1-(f.progress||0));
  sb.ribbon([[f.x, .14, f.z], [f.toX, .14, f.toZ]], (f.radius||.7)*2, lit(pal[2], .55*fade), 'trail', 'flat');
}
function drawZone(sb, f, t) {
  const pal = palette(f), {x, z} = f, r = f.radius, p = clamp(f.progress), fade = clamp(Math.min(p*20, (1-p)*12));
  sb.decal(x, .13, z, r*2.1, 'glow', lit(pal[2], .45*fade));
  sb.decal(x, .135, z, r*1.8, 'rune', lit(pal[3], .3*fade), t*.3);
  sb.decal(x, .14, z, r*2.05, 'ring', lit(pal[3], .55*fade), -t*.7);
}
function drawTrap(sb, f, t) {
  const pal = palette(f), {x, z} = f, armed = f.armed, pulse = armed ? .75 + .25*Math.sin(t*6) : .4;
  sb.decal(x, .13, z, 1.6, 'rune', lit(pal[2], .8*pulse), t*.4);
  for (let i = 0; i < 6; i++) {
    const a = i*TAU/6;
    sb.decal(x+Math.sin(a)*.62, .14, z+Math.cos(a)*.62, .34, 'chev', lit(pal[3], .8*pulse), a + Math.PI);
  }
  sb.billboard(x, .3, z, .5, 'spark4', lit(pal[4], .7*pulse), t);
}
function drawPinions(sb, f, t) {
  const fade = f.fade ?? 1, pulse = .85+.15*Math.sin(t*10);
  const hue = f.count === 2 ? '#fff3d2' : '#8bffef';
  sb.decal(f.x, .13, f.z, 1.42, 'ring', lit(hue, .45*fade*pulse), t);
  for(let i=0;i<3;i++){
    const a=t*1.25+i*TAU/3;
    const x=f.x+Math.sin(a)*.63, z=f.z+Math.cos(a)*.63;
    sb.billboard(x,.38,z,.2,'ring',lit(hue,.6*fade));
    if(i>=f.count)continue;
    sb.billboard(x,.38,z,.55,'glow',lit(hue,.8*fade*pulse));
    sb.billboard(x,.38,z,.43,'feather',lit(hue,1.5*fade),a);
  }
}
function drawMark(sb, f, t) {
  const pal = palette(f), y = f.height || 2.4, pulse = .8 + .2*Math.sin(t*9);
  sb.billboard(f.x, y, f.z, .9*pulse, 'cross', lit(pal[3], 1.1), t*.8);
  sb.billboard(f.x, y, f.z, 1.3, 'ring', lit(pal[2], .7*pulse));
  sb.decal(f.x, .13, f.z, 1.6, 'ring', lit(pal[2], .45*pulse), -t);
}
function drawOrb(sb, f, reduced) {
  const pal = palette(f), {x, z} = f, p = clamp(f.progress), fade = clamp(Math.min(p*20, (1-p)*12));
  const t=reduced?0:p*3.5;
  const pulse = .92 + .08*Math.sin(t*11);
  sb.billboard(x, 1, z, 1.15*pulse, 'orb', lit(pal[3], 1.1*fade));
  sb.billboard(x, 1, z, 2.3, 'glow', lit(pal[2], .55*fade));
  sb.billboard(x, 1, z, .75, 'spark8', lit('#ffffff', 1.2*fade*pulse), t*5);
  sb.decal(x, .13, z, 1.6, 'glow', lit(pal[2], .45*fade));
  for (let i = 0; i < 3; i++) {
    const a = t*7 + i*TAU/3, b = a + 1.1;
    const pts = jagged(x+Math.sin(a)*.25, 1+Math.sin(t*9+i)*.2, z+Math.cos(a)*.25, x+Math.sin(b)*.75, 1+Math.cos(t*7+i)*.35, z+Math.cos(b)*.75, .12, 4, i*2.63);
    sb.ribbon(pts, .07, lit(pal[4], 1.2*fade), 'bolt');
  }
}
function drawThunderMark(sb, f, t) {
  const pal = palette(f), {x, z} = f, r = f.radius, p = clamp(f.progress);
  sb.decal(x, .13, z, r*2*(1.25 - .25*p), 'seal', lit(pal[2], .4 + .6*p), t*1.5);
  sb.decal(x, .14, z, r*2*p, 'glow', lit(pal[3], .35 + .4*p));
  sb.axial(x, 4.5, z, 0, 1, 0, 4.5, .08 + .25*p, 'ray', lit(pal[3], .15 + .4*p));
}
function drawPlague(sb, f, t) {
  const pal = palette(f), {x, z} = f, r = f.radius, p = clamp(f.progress), fade = clamp(Math.min(p*16, (1-p)*10));
  sb.decal(x, .12, z, r*2.1, 'liquid', dark('#1a2412', .62*fade), t*.15);
  sb.decal(x, .13, z, r*2, 'swirl', lit(pal[2], .4*fade), t*.7);
  sb.decal(x, .14, z, r*2.05, 'ring', lit(pal[3], .5*fade), -t*.5);
}
function drawWisp(sb, f, t) {
  const pal = palette(f), a = f.angle || 0, s = f.big ? 1.4 : 1, y = f.big ? 1 : .95;
  sb.billboard(f.x, y, f.z, .55*s, 'wisp', lit(pal[3], 1.2), a);
  sb.billboard(f.x, y, f.z, 1.1*s, 'glow', lit(pal[2], .5));
  sb.axial(f.x-Math.sin(a)*.4*s, y, f.z-Math.cos(a)*.4*s, Math.sin(a), 0, Math.cos(a), .45*s, .14*s, 'comet', lit(pal[3], .9), lit(pal[1], .05));
}
function drawLantern(sb, f, t) {
  const pal = palette(f), {x, z} = f, r = f.radius, p = clamp(f.progress), fade = clamp(Math.min(p*20, (1-p)*10));
  const flick = .85 + .15*Math.sin(t*17) + .06*Math.sin(t*29);
  sb.decal(x, .13, z, r*2, 'halo', lit(pal[2], (f.covered ? .45 : .28)*fade), t*.25);
  sb.decal(x, .14, z, r*2.05, 'ring', lit('#9cffb6', .38*fade), -t*.4);
  sb.axial(x, .65, z, 0, 1, 0, .65, .05, 'streak', lit(pal[1], .6*fade));
  sb.billboard(x, 1.4, z, .7*flick, 'orb', lit(pal[4], 1.1*fade));
  sb.billboard(x, 1.4, z, 2.4*flick, 'glow', lit(pal[2], .55*fade));
  sb.billboard(x, 1.4, z, .9, 'spark6', lit(pal[3], .7*fade), t);
}
function drawShield(sb, f, t, st) {
  const pal = palette(f), {x, z} = f, r = f.radius, worn = clamp(f.progress), pulse = .8 + .2*Math.sin(t*12);
  sb.billboard(x, 1, z, r*2.3, 'halo', lit(pal[2], (.55 - worn*.3)*pulse), t*.6);
  sb.billboard(x, 1, z, r*2.6, 'glow', lit(pal[1], .25));
  sb.decal(x, .13, z, r*2.2, 'hex', lit(pal[3], .45 - worn*.2), t*.3);
  for (const arc of st?.arcs || []) if (arc.until > st.age) sb.ribbon(arc.pts, .06, lit('#ffffff', 1.3), 'bolt');
  if (st?.arcs) st.arcs = st.arcs.filter(arc => arc.until > st.age);
}
function drawWound(sb, f, t) {
  const pal = palette(f), pulse = .7 + .3*Math.sin(t*25);
  sb.billboard(f.x, 1, f.z, 1.1, 'cross', lit(pal[3], 1.1*pulse), (f.angle||0) + Math.PI/4);
  sb.billboard(f.x, 1, f.z, 1.4, 'glow', lit(pal[2], .4*pulse));
}
function drawTrace(sb, f, t) {
  const pal = palette(f), pulse = .6 + .4*Math.sin(t*30);
  sb.ribbon([[f.x, .9, f.z], [f.toX, .9, f.toZ]], .16, lit(pal[3], .7*pulse), 'trail');
  sb.ribbon([[f.x, .13, f.toZ === undefined ? f.z : f.z], [f.toX, .13, f.toZ]], .5, lit(pal[2], .35*pulse), 'trail', 'flat');
}

function drawFrostAura(sb, f, t) {
  const pal = palette(f), p = clamp(f.progress), fade = clamp(Math.min(p*12, (1-p)*8));
  sb.decal(f.x, .13, f.z, (f.radius || 2)*2, 'hex', lit(pal[2], .45*fade), t*.8);
  sb.decal(f.x, .14, f.z, (f.radius || 2)*2.1, 'ring', lit(pal[3], .5*fade), -t*1.6);
}
function drawBrand(sb, f, t) {
  const pal = palette(f), y = f.height || 2.2, pulse = .75 + .25*Math.sin(t*8);
  sb.billboard(f.x, y, f.z, .7*pulse, 'rune', lit(pal[3], 1), t*1.2);
  sb.billboard(f.x, y, f.z, 1.1, 'glow', lit(pal[2], .45*pulse));
}

// One-shot drawing --------------------------------------------------------------
function drawBurst(sb, f, t) {
  const pal = palette(f), p = clamp(f.progress), {x, z} = f, r = f.radius || 1;
  switch (f.kit) {
    case 'trine': {
      // Open contours leave the boss and its wind-up visible through all three hits.
      const fade=clamp(Math.min(p*8,(1-p)*3)), radius=r*(.65+.35*ease(Math.min(1,p*3)));
      const points=f.colors.map((_,i)=>{
        const a=i*TAU/3+p*2.2;
        return [x+radius*Math.sin(a),.22,z+radius*Math.cos(a)];
      });
      points.forEach(([px,y,pz],i)=>{
        const tint=f.colors[i];
        sb.ribbon([points[i],points[(i+1)%3]],.14,lit(tint,.82*fade),'trail','flat');
        sb.decal(px,y,pz,1.15,'rune',lit(tint,.78*fade),-p*3);
        sb.billboard(px,.5,pz,.72,'spark6',lit(tint,.85*fade),p*5);
        sb.axial(px,1,pz,0,1,0,1.9,.16,'streak',lit(tint,.58*fade));
      });
      sb.decal(x,.16,z,radius*2.1,'ring',lit(f.colors[2],.56*fade),p);
      break;
    }
    case 'emberFall': {
      // The fire barrage lands at .28 of .4 seconds. From then on only
      // the footprint and the hit itself remain, even during hit stop.
      const v=clamp(1-p/.7), fade=clamp((1-p)*4);
      sb.decal(x,.14,z,r*2,'seal',lit(pal[2],.4*fade),p);
      if(v<=0)break;
      const mx=x-v*1.5,my=.45+6*v,mz=z+v;
      sb.billboard(mx,my,mz,1.05,'orb',lit(pal[2],.9));
      // Align the hot end of the comet with the falling orb.
      sb.axial(mx-.45,my+1.8,mz+.3,1.5,-6,-1,.3*Math.hypot(1.5,6,1),.41,'comet',lit(pal[3],.89),lit(pal[1],.1));
      break;
    }
    case 'ripple': {
      sb.decal(x,.165,z,r*2*ease(p),'ring',lit(pal[2],.68*(1-p)),p*2);
      break;
    }
    case 'thrust': {
      const tx = f.toX, tz = f.toZ, fade = (1-p)**1.4;
      sb.ribbon([[x, 1, z], [tx, 1, tz]], .9*(1-p*.5), [lit(pal[1], 0), lit(pal[3], 1.2*fade)], 'trail');
      sb.ribbon([[x, 1, z], [tx, 1, tz]], .2, [lit('#ffffff', .2*fade), lit('#ffffff', 1.4*fade)], 'trail');
      sb.ribbon([[x, .13, z], [tx, .13, tz]], 1.1, lit(pal[2], .4*fade), 'groundStroke', 'flat');
      break;
    }
    case 'beam': {
      const tx = f.toX, tz = f.toZ, fade = (1-p)**1.2, w = r*(1 - p*.6);
      if(f.arrowLine){
        // A thin core between two fading currents. The ground tint
        // preserves the width of the line without covering each subject.
        const len=Math.hypot(tx-x,tz-z)||1;
        const dx=(tx-x)/len,dz=(tz-z)/len;
        const point=(t,s)=>[x+(tx-x)*t+dz*s,.93,z+(tz-z)*t-dx*s];
        const line=[point(0,0),point(.18,0),point(.9,0),point(1,0)];
        sb.ribbon([[x,.12,z],[tx,.12,tz]],w*2,lit(pal[2],.20*fade),'trail','flat');
        sb.ribbon(line,[.02,.35,.19,.01],lit(pal[2],.59*fade),'trail');
        sb.ribbon(line,[.01,.088,.062,.004],lit(pal[4],1.15*fade),'groundStroke');
        for(const side of [-1,1]){
          const gap=side*(.066+.26*p);
          sb.ribbon([point(.03,0),point(.32,gap),point(.77,gap*.86),point(.97,0)],
            [.002,.038,.025,.002],lit(pal[3],.78*fade),'groundStroke');
        }
        sb.axial(tx,.93,tz,dx,0,dz,.36,.17*fade,'comet',lit(pal[4],fade));
        break;
      }
      // Keep the full sweep on the ground, and let the bright core
      // recede before the next crossing wind blade or sunbeam.
      const core=clamp(1-p/.35);
      sb.ribbon([[x, .95, z], [tx, .95, tz]], w*1.68, lit(pal[2], .58*fade*fade), 'trail');
      if(core>0)sb.ribbon([[x, .95, z], [tx, .95, tz]], Math.min(.24,w*.67), lit('#ffffff', 1.36*core), 'trail');
      sb.ribbon([[x, .13, z], [tx, .13, tz]], w*2.2, lit(pal[3], .45*fade), 'trail', 'flat');
      sb.axial(tx, .95, tz, tx-x, 0, tz-z, .9, .5*fade, 'comet', lit(pal[4], 1.3*fade));
      break;
    }
    case 'bolt': {
      const tx=f.toX,tz=f.toZ,fade=(1-p)**2,core=clamp(1-p/.30);
      if (!f.pts) f.pts = jagged(x, 1, z, tx, 1, tz, Math.min(.45,Math.hypot(tx-x,tz-z)*.15), 9);
      sb.ribbon(f.pts, .26*fade + .05, lit(pal[2], fade), 'bolt');
      if(core>0)sb.ribbon(f.pts, .095, lit('#ffffff', 1.4*core), 'bolt');
      break;
    }
    case 'thunder': {
      if (p > .55) break;
      const fade = 1 - p/.55, h = f.small ? 5 : 9;
      if (!f.pts) f.pts = jagged(x+.55*Math.sin(z*3), h, z+.55*Math.cos(x*4), x, .1, z, f.small ? .35 : .7, 10);
      const core=clamp(1-p/.25);
      sb.ribbon(f.pts, (f.small ? .28 : .52)*fade, lit(pal[2], 1.14*fade), 'bolt');
      if(core>0)sb.ribbon(f.pts, (f.small ? .1 : .19)*core, lit('#ffffff', 1.6*core), 'bolt');
      sb.decal(x, .16, z, r*1.76*fade, 'glow', lit(pal[3], .54*fade));
      break;
    }
    case 'meteor': {
      const at = f.impactAt ?? .6;
      if (p < at) {
        const fall = p/at, height = 7*(1-fall), lead = 3*(1-fall), s = f.big ? 1 : .65;
        const mx = x - lead*.6, mz = z + lead*.2;
        sb.decal(x, .13, z, r*2*(.6 + .4*fall), 'seal', lit(pal[2], .3 + .5*fall), t*2);
        sb.billboard(mx, height, mz, 1.2*s, 'orb', lit(pal[3], 1.3));
        sb.billboard(mx, height, mz, 2.4*s, 'glow', lit(pal[2], .7));
        sb.axial(mx + .6*1.5, height + 2.1, mz - .2*1.5, .6, 7, -.2, 1.8*s, .45*s, 'comet', lit(pal[3], .9), lit(pal[1], .05));
      } else {
        const q = (p - at)/(1 - at), fade = (1-q)**1.4;
        sb.decal(x, .14, z, r*2.2*ease(Math.min(1, q*2)), 'shock', lit(pal[3], .9*fade), q);
      }
      break;
    }
    case 'fusion': {
      const other = named[f.second] || family(f.second), fade = (1-p)**1.3, s = r*(1 + p*1.2);
      sb.decal(x, .14, z, s*2, 'seal', lit(pal[2], .8*fade), p*5);
      sb.decal(x, .15, z, s*1.6, 'rune', lit(other[2], .8*fade), -p*6);
      sb.billboard(x, 1, z, 1.6*fade + .4, 'glow', lit(pal[3], .7*fade));
      break;
    }
    case 'echo': {
      const fade = (1-p)**1.4;
      sb.decal(x, .14, z, r*2*ease(p), 'ring', lit(pal[3], .9*fade), p*2);
      break;
    }
    case 'frostWave': {
      const fade = (1-p)**1.3;
      sb.decal(x, .14, z, r*2*ease(Math.min(1, p*1.6)), 'shock', lit(pal[3], .8*fade), p);
      break;
    }
    case 'parryFlash': {
      const fade = (1-p)**1.5;
      sb.billboard(x, 1, z, 1.4 + p*2.6, 'wardBloom', lit(pal[4], 1.2*fade), p*2);
      break;
    }
    case 'roar': {
      const fade = (1-p)**1.3;
      sb.decal(x, .14, z, r*2*ease(p), 'shock', lit(pal[2], .9*fade), p*3);
      break;
    }
    case 'slam': {
      const fade = (1-p)**1.4;
      sb.decal(x, .14, z, r*2.2*ease(Math.min(1, p*2)), 'shock', lit(pal[3], .9*fade), p);
      break;
    }
    case 'rupture': {
      // Three seams race forward from the point of contact, then cool.
      const fade = (1-p)**1.3, a = f.angle || 0, run = ease(Math.min(1, p*6));
      f.seams ||= [-.46, 0, .46].map((turn, i) => {
        const b = a+turn, length = r*(i === 1 ? 1.55 : 1.05);
        return jagged(x, .15, z, x+Math.sin(b)*length, .15, z+Math.cos(b)*length, .2, 8);
      });
      for (const seam of f.seams) {
        const pts = seam.slice(0, Math.max(2, Math.ceil(run*seam.length)));
        sb.ribbon(pts, .30, lit(pal[2], .9*fade), 'trail', 'flat');
        sb.ribbon(pts, .10, lit(pal[4], 1.3*fade), 'trail', 'flat');
      }
      break;
    }
    case 'crack': {
      const fade = (1-p)**1.1, a = f.angle || 0, fx = Math.sin(a), fz = Math.cos(a), half = r*.75;
      if (!f.pts) f.pts = jagged(x-fx*half, .15, z-fz*half, x+fx*half, .15, z+fz*half, .16, 6);
      sb.ribbon(f.pts, .26, lit(pal[2], .9*fade), 'trail', 'flat');
      sb.ribbon(f.pts, .09, lit(pal[4], 1.2*fade), 'trail', 'flat');
      break;
    }
  }
}

export function stepSkillFx(f, dt, time, quality = 1) {
  budget = quality;
  stepKit(f, dt, time);
}
export function drawSkillFx(sb, f, t, reduced=false) {
  if (f.type === 'kit') { drawBurst(sb, f, t); return; }
  switch (f.kit) {
    case 'orbit': drawOrbit(sb, f, t); break;
    case 'edgeStock': drawEdgeStock(sb, f, t); break;
    case 'ward': drawWard(sb, f, t); break;
    case 'decoy': drawDecoy(sb, f, t); break;
    case 'mirror': drawMirror(sb, f, t); break;
    case 'parry': drawParry(sb, f, t); break;
    case 'cyclone': drawCyclone(sb, f, t); break;
    case 'target': drawTarget(sb, f, t); break;
    case 'pillar': drawPillar(sb, f, t); break;
    case 'stance': drawStance(sb, f, t); break;
    case 'rage': drawRage(sb, f, t); break;
    case 'draw': drawDraw(sb, f, t); break;
    case 'lane': drawLane(sb, f, t); break;
    case 'zone': drawZone(sb, f, t); break;
    case 'trap': drawTrap(sb, f, t); break;
    case 'mark': drawMark(sb, f, t); break;
    case 'pinions': drawPinions(sb, f, t); break;
    case 'orb': drawOrb(sb, f, reduced); break;
    case 'thunderMark': drawThunderMark(sb, f, t); break;
    case 'plague': drawPlague(sb, f, t); break;
    case 'wisp': drawWisp(sb, f, t); break;
    case 'lantern': drawLantern(sb, f, t); break;
    case 'shield': drawShield(sb, f, t, memory.get(f)); break;
    case 'wound': drawWound(sb, f, t); break;
    case 'trace': drawTrace(sb, f, t); break;
    case 'frostAura': drawFrostAura(sb, f, t); break;
    case 'brand': drawBrand(sb, f, t); break;
  }
}
// Dynamic light for the 3D pass: [height, radius scale, intensity].
const glow = {orbit:[1, 1.6, .5], pillar:[1.6, 2.2, .8], cyclone:[.8, 1.5, .6], orb:[1, 3.4, .75], lantern:[1.4, 2.2, .6],
  shield:[1, 2.4, .4], decoy:[1, 2.6, .5], mirror:[1, 1.6, .35], plague:[.4, 1.2, .35], wisp:[1, 2, .35], thunderMark:[.5, 1.2, .4],
  thunder:[2, 2.6, 1.1], fusion:[1, 2.2, .8], meteor:[1, 2.4, .9], echo:[.8, 1.6, .5], frostWave:[.6, 1.6, .5], frostAura:[.5, 1.2, .3], brand:[2.2, .6, .3], beam:[1, 2.4, .9], slam:[.6, 2, .8], nova:[.8, 2, .6], parryFlash:[1, 2.6, .9], roar:[1, 2, .6], bolt:[1, 2, .7]};
export function skillLight(f) {
  const spec = glow[f.kit];
  if (!spec) return null;
  const fade = f.type === 'kit' ? (1 - clamp(f.progress))**1.5 : 1;
  return {y:spec[0], radius:(f.radius || 1)*spec[1] + 1.2, intensity:spec[2]*fade};
}
