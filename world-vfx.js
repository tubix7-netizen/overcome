import {spawn} from './particles.js';
import {packColor, hexColor} from './sprite-batch.js';
import {TAU, clamp} from './fx-shape.js';
// Light for the world between fights: lamp flames, drifting dust, loot beams,
// coins and light shards, door veils, trap warnings, elite auras and the glow
// on whatever the pilgrim can interact with.
const rand = (a, b) => a + Math.random()*(b-a);
function lit(hex, k) {
  const c = hexColor(hex);
  return packColor(c[0]*k, c[1]*k, c[2]*k, 0);
}
function paint(hex, coverage) {
  const c = hexColor(hex), a = clamp(coverage);
  return packColor(c[0]*a, c[1]*a, c[2]*a, a);
}
const dust = {ephesus:'#ffd9a0', smyrna:'#e9c9ff', pergamum:'#ffc4a2', thyatira:'#ffb6d4', sardis:'#c4ddff',
  philadelphia:'#ccffd9', laodicea:'#b9fff0', inner:'#d4ccff', babylon:'#ffd27a', spirit:'#e2f2ff'};
export const rarityLight = {rare:'#8fe6ff', epic:'#d39cff', set:'#9df07d', legend:'#ffb54a'};
const beamHeight = {rare:2.4, epic:3.6, set:4.4, legend:6};
const equipmentDrops=new Set(['gear','fieldGear','fieldSaddle']);
const dropQuality=drop=>drop.type==='fieldSaddle'?'legend':drop.rar||drop.item?.rar;
const seen = new WeakSet();
const gatePaths = new WeakMap();
let last = null, budget = 1;

function sparkle(x, y, z, color, o = {}) {
  spawn({x, y, z, vx:rand(-.3, .3), vy:o.rise ?? rand(.4, 1.2), vz:rand(-.3, .3), life:o.life ?? rand(.6, 1.1),
    size:o.size ?? rand(.16, .28), end:.04, sprite:o.sprite || (Math.random() < .5 ? 'spark4' : 'mote'),
    color:'#ffffff', to:color, k:o.k ?? .9, drag:1.5, spin:rand(-3, 3), fadeIn:.2});
}
function hazardPhase(h, time) {
  return ((time + (h.offset || 0)) % h.period + h.period) % h.period / h.period;
}

export function stepWorldFx(world, time, scene = {}) {
  if (!world) return;
  budget = scene.quality ?? 1;
  if (last === null || time < last - 1e-6 || time - last > 2) last = time;
  const dt = Math.min(.1, Math.max(0, time - last)); last = time;
  if (!(dt > 0)) return;
  const chance = rate => Math.random() < rate*dt*budget;
  const hero = scene.hero;
  // Dust turning in the lamp light around the pilgrim.
  if (hero) {
    const village = world.kind === 'village', tint = world.wrath ? '#ff8a6a' : village ? '#fff0c8' : dust[world.church] || '#ffe2b0';
    if (chance(village ? 2.5 : 6)) {
      const a = Math.random()*TAU, d = rand(1.5, 8);
      spawn({x:hero.x + Math.sin(a)*d, y:rand(.3, 2.6), z:hero.z + Math.cos(a)*d, vx:rand(-.18, .18), vy:rand(.05, .3), vz:rand(-.18, .18),
        life:rand(2.8, 4.5), size:rand(.07, .14), end:.05, sprite:'mote', color:tint, k:world.wrath ? .7 : .5, fadeIn:.3, fade:1, flicker:.35});
    }
  }
  for (const l of world.lights || []) {
    if (l.extinguished || !chance(1.6)) continue;
    spawn({x:l.x + rand(-.08, .08), y:(l.y ?? .95) + .35, z:l.z + rand(-.08, .08), vx:rand(-.25, .25), vy:rand(.8, 1.6), vz:rand(-.25, .25),
      life:rand(.6, 1.1), size:rand(.05, .08), end:.02, sprite:'streak', mode:'s', stretch:.05, color:'#ffe2a0', to:'#ff6a2a',
      k:1.2, drag:1.2, gravity:-.2, flicker:.4});
  }
  for (const h of world.hazards || []) {
    if (h.period) {
      const phase = hazardPhase(h, time);
      if (phase < .64) continue;
      if (h.type === 'embers') {
        if (chance(26)) spawn({x:h.x + rand(-.55, .55), y:.15, z:h.z + rand(-.55, .55), vx:rand(-.2, .2), vy:rand(2, 3.6), vz:rand(-.2, .2),
          life:rand(.3, .5), size:rand(.35, .55), end:.7, sprite:Math.random() < .6 ? 'smoke' : 'flame', aspect:1.2, rot:rand(-.3, .3),
          color:'#ffb24d', to:'#d8300c', k:.65, drag:1.3, gravity:1.4, fadeIn:.12, fade:1.25});
      } else if (chance(10)) {
        sparkle(h.x + rand(-.45, .45), rand(.25, .55), h.z + rand(-.45, .45), '#ffe2c0', {sprite:'spark4', size:rand(.18, .3), life:.3, rise:.2, k:.8});
      }
    } else if (h.omen === 'fire_rain' && chance(5)) {
      spawn({x:h.x + rand(-.5, .5) + 1.2, y:3.4, z:h.z + rand(-.5, .5) - .5, vx:-2.4, vy:-7, vz:1, life:.5, size:.12, end:.08,
        sprite:'streak', mode:'s', stretch:.06, color:'#ffd690', to:'#ff5a20', k:1.2, floor:.15});
    } else if (h.omen === 'quake' && chance(2)) {
      spawn({x:h.x, y:.2, z:h.z, vx:rand(-.4, .4), vy:rand(.3, .8), vz:rand(-.4, .4), life:1, size:.6, end:1.2, sprite:'smoke',
        color:'#8a7c6c', cover:.3, drag:1.6, spin:rand(-1, 1), fadeIn:.1});
    }
  }
  if (world.kind !== 'village' && !scene.locked) for (const d of world.doors || []) {
    if (d.sealed || !chance(1.5)) continue;
    const alongX = d.dx === 0, s = rand(-1, 1);
    spawn({x:d.x + (alongX ? s : 0), y:rand(.2, .8), z:d.z + (alongX ? 0 : s), vx:0, vy:rand(.4, .9), vz:0, life:rand(1, 1.6),
      size:rand(.1, .18), end:.04, sprite:'mote', color:'#fff1c8', to:'#ffd27a', k:.8, drag:.8, fadeIn:.25, flicker:.3});
  }
  for (const drop of scene.drops || []) {
    const rar=dropQuality(drop);
    const color = equipmentDrops.has(drop.type) ? rarityLight[rar] || '#f3e6c2' : drop.type === 'promise' ? '#ffd88a' : '#fff0c8';
    if (chance(rar === 'legend' ? 14 : 6))
      sparkle(drop.x + rand(-.35, .35), rand(.2, .9), drop.z + rand(-.35, .35), color, {rise:rand(.6, 1.6)});
  }
  for (const shard of scene.shards || []) if (chance(4)) sparkle(shard.x, .35, shard.z, '#9fe9f0', {size:.14, life:.5});
  for (const coin of scene.coins || []) if (coin.age > coin.delay && chance(10)) {
    const t = Math.max(0, coin.age - coin.delay), y = .21 + .77*Math.sin(Math.PI*Math.min(1, t/.48));
    sparkle(coin.x, y, coin.z, '#ffd683', {size:.12, life:.35, rise:.1, sprite:'mote', k:1});
  }
  for (const burst of scene.bursts || []) {
    if (seen.has(burst)) continue;
    seen.add(burst);
    const event = burst.style === 'event', color = event ? '#8ff0c4' : '#ffd683';
    spawn({x:burst.x, y:.16, z:burst.z, size:.4, end:event ? 5 : 2.6, sprite:'shock', mode:'d', color:'#ffffff', to:color, k:.7, life:event ? .7 : .45, fadeIn:.02, fade:1.4});
    for (let i = 0; i < (event ? 26 : 14)*budget; i++) {
      const a = Math.random()*TAU, speed = rand(1, event ? 4.5 : 3);
      spawn({x:burst.x, y:.4, z:burst.z, vx:Math.sin(a)*speed, vy:rand(2, 5), vz:Math.cos(a)*speed, life:rand(.5, .9),
        size:rand(.16, .3), end:.04, sprite:'spark4', color:'#ffffff', to:color, k:.95, gravity:-6, drag:1.2, spin:rand(-4, 4), floor:.14});
    }
    if (event) spawn({x:burst.x, y:.05, z:burst.z, size:1.6, end:.6, sprite:'ray', mode:'r', aspect:4, color:'#e0fff0', to:color, k:.6, life:1, fadeIn:.1});
  }
  for (const a of scene.actors || []) {
    if (!a.title || !(a.hp > 0) || !chance(9)) continue;
    const ang = Math.random()*TAU, d = rand(.3, .8);
    spawn({x:a.x + Math.sin(ang)*d, y:rand(.2, .6), z:a.z + Math.cos(ang)*d, vx:0, vy:rand(.8, 1.6), vz:0, life:rand(.6, 1),
      size:rand(.25, .4), end:.1, sprite:'wisp', aspect:1.4, rot:0, color:'#f1d6ff', to:'#9b5cff', k:.7, drag:1, fadeIn:.2});
  }
}

// Lamp flames: a tall outer tongue, a hot core and a soft halo, all breathing.
function lamps(sb, world, t) {
  for (const l of world.lights || []) {
    if (l.extinguished) continue;
    const y = (l.y ?? .95) - .05, f = .5 + .5*Math.sin(t*9 + l.x*2.1) + .25*Math.sin(t*23 + l.z*3);
    const lean = .05*Math.sin(t*5.2 + l.z);
    sb.billboard(l.x, y + .25, l.z, 1.7 + .2*f, 'glow', lit('#ff9a4a', .32 + .08*f));
    sb.billboard(l.x + lean, y + .26, l.z, .5 + .06*f, 'flame', lit('#ff7a2a', .85), lean*.8, 1.55 + .15*f);
    sb.billboard(l.x + lean*.5, y + .2, l.z, .3, 'flame', lit('#ffd27a', 1), lean*.5, 1.4 + .1*f);
    sb.billboard(l.x, y + .1, l.z, .3, 'orb', lit('#fff0c0', .6 + .15*f));
  }
}
function doors(sb, world, t, locked) {
  if (world.kind === 'village') return;
  for (const d of world.doors || []) {
    const alongX = d.dx === 0, ax = alongX ? 1 : 0, az = alongX ? 0 : 1;
    const blocked = locked || d.sealed;
    const pulse = .5 + .5*Math.sin(t*(blocked ? 4.5 : 1.6) + d.x);
    const color = blocked ? '#ff4a48' : d.tint || '#ffd99a';
    sb.decal(d.x, .16, d.z, 2.6, 'glow', lit(color, blocked ? .28 : .19), 0, 1.3);
    if (blocked) {
      // The barrier spans the opening. Open gates only light the floor and jambs.
      sb.plane(d.x, 1.05, d.z, 0, 1.05, 0, ax*1.1, 0, az*1.1, 'ray', lit(color, .44 + .16*pulse));
      const c = Math.cos(t*.8), s = Math.sin(t*.8);
      sb.plane(d.x, 1.1, d.z, ax*.85*c, .85*s, az*.85*c, -ax*.85*s, .85*c, -az*.85*s, 'rune', lit('#ff5a50', .38 + .15*pulse));
    } else {
      for (const side of [-1, 1]) {
        const x = d.x + ax*.91*side, z = d.z + az*.91*side;
        sb.plane(x, .66, z, 0, .67, 0, ax*.12, 0, az*.12, 'ray', lit(color, .28 + .13*pulse));
      }
      const angle = Math.atan2(d.dx, d.dz);
      if (!gatePaths.has(d)) {
        gatePaths.set(d, [.56, 1.07].map(offset => [d.x-d.dx*offset, d.z-d.dz*offset])
          .filter(([x,z]) => world.canWalk(x,z,.30)));
      }
      for (const [x,z] of gatePaths.get(d)) sb.decal(x, .175, z, .69, 'chev', lit(color, .33 + .15*pulse), angle);
    }
  }
}
function hazards(sb, world, time, t) {
  for (const h of world.hazards || []) {
    if (!h.period) {
      if (h.omen === 'fire_rain') sb.decal(h.x, .15, h.z, 2.2, 'glow', lit('#ff7a3a', .22 + .08*Math.sin(t*6 + h.x)), 0);
      continue;
    }
    const phase = hazardPhase(h, time);
    if (phase < .44) continue;
    const warn = phase < .64, hot = h.type === 'embers';
    if (warn) {
      // The trap announces itself: a red square, a pulsing border and a raised sign.
      const k = clamp((phase - .44)/.2), beat = .6 + .4*Math.sin(t*26);
      for (const turn of [0, Math.PI/2]) {
        sb.decal(h.x, .13, h.z, 1.5, 'lane', packColor(.44*.3*k, .07*.3*k, .13*.3*k, .3*k), turn);
        sb.decal(h.x, .135, h.z, 1.5, 'lane', lit('#ff3b3b', (.25 + .25*k)*beat), turn);
      }
      sb.billboard(h.x, 1.25 + .06*Math.sin(t*8), h.z, .62, 'warn', lit('#ff6a3a', (.7 + .3*beat)*Math.min(1, k*3)));
      sb.billboard(h.x, 1.25, h.z, 1.2, 'glow', lit('#ff4a3a', .2*k));
    } else {
      const fade = 1 - clamp((phase - .64)/.36);
      sb.decal(h.x, .14, h.z, 2.2, 'glow', lit(hot ? '#ff7a2a' : '#ffd0a8', (hot ? .55 : .25)*(.4 + .6*fade)), 0);
    }
  }
}
function drops(sb, list, t) {
  for (const drop of list || []) {
    if (equipmentDrops.has(drop.type)) {
      const rar=dropQuality(drop),color=rarityLight[rar]||'#f3e6c2',h=beamHeight[rar]||0;
      sb.decal(drop.x, .15, drop.z, 2, 'glow', lit(color, h ? .38 : .18), 0);
      if (!h) continue;
      // Rarity beams: taller and brighter for better finds, with a turning seal at the foot.
      const pulse = .85 + .15*Math.sin(t*3 + drop.x);
      sb.axial(drop.x, h*.5, drop.z, 0, 1, 0, h*.5, rar === 'legend' ? .75 : .55, 'ray', lit(color, .55*pulse));
      sb.axial(drop.x, h*.42, drop.z, 0, 1, 0, h*.42, .16, 'ray', lit('#ffffff', .45*pulse));
      sb.decal(drop.x, .16, drop.z, 1.35, 'halo', lit(color, .55), t*.9);
      if (rar === 'legend') sb.decal(drop.x, .17, drop.z, 2.2, 'seal', lit(color, .35), -t*.5);
    } else if(drop.type==='fieldPotion') {
      const color=drop.potion==='ward'?'#87f3ea':'#f6a690';
      sb.decal(drop.x,.15,drop.z,.76,'halo',lit(color,.45),t*.53);
      sb.billboard(drop.x,.32,drop.z,.78,'glow',lit(color,.36));
    } else if (drop.type === 'promise') {
      sb.axial(drop.x, 2.2, drop.z, 0, 1, 0, 2.2, .75, 'ray', lit('#ffd88a', .42));
      sb.decal(drop.x, .32, drop.z, 1.4, 'halo', lit('#ffe0a0', .55), t*.7);
      sb.billboard(drop.x, 1.2 + .08*Math.sin(t*2), drop.z, .9, 'cross', lit('#fff2c8', .55), 0);
    } else {
      const y = .72 + Math.sin(t*2.3)*.095;
      sb.billboard(drop.x, y, drop.z, 1.3, 'glow', lit('#fff0c8', .35));
      sb.billboard(drop.x, y, drop.z, .9, 'spark4', lit('#ffffff', .55), t*.8);
      sb.decal(drop.x, .15, drop.z, 1.4, 'ring', lit('#ffe0a0', .4), 0);
      sb.axial(drop.x, 1.2, drop.z, 0, 1, 0, 1.2, .35, 'ray', lit('#fff0c8', .3));
    }
  }
}
function pickups(sb, coins, shards, t) {
  for (const coin of coins || []) {
    const tt = Math.max(0, coin.age - coin.delay), y = .21 + .77*Math.sin(Math.PI*Math.min(1, tt/.48));
    sb.billboard(coin.x, y, coin.z, .55, 'glow', lit('#ffc65a', .45));
    sb.billboard(coin.x, y + .02, coin.z, .45, 'spark4', lit('#fff2c0', .55 + .35*Math.sin(coin.age*20)), coin.age*3);
  }
  for (const shard of shards || []) {
    const y = .32 + .075*Math.sin(shard.age*5);
    sb.billboard(shard.x, y, shard.z, .9, 'glow', lit('#7bdde8', .45));
    sb.billboard(shard.x, y + .05, shard.z, .5, 'spark4', lit('#e6ffff', .55), shard.age*1.5);
  }
}
function auras(sb, actors, t) {
  for (const a of actors || []) {
    if (!(a.hp > 0) || a.ally || a.role === 'hero') continue;
    const r = (a.radius || .5)*(a.modelScale || 1);
    if (a.title) {
      sb.decal(a.x, .155, a.z, r*4.2 + .8, 'rune', lit('#c58cff', .42), t*1.1);
      sb.decal(a.x, .15, a.z, r*5, 'glow', lit('#9b5cff', .2), 0);
    } else if (a.boss) {
      sb.decal(a.x, .15, a.z, r*5.5 + 1, 'glow', paint('#14060c', .35), 0);
      sb.decal(a.x, .155, a.z, r*4.5 + 1, 'halo', lit('#ff7a5a', .16), -t*.4);
    }
  }
}
function focusRing(sb, focus, t) {
  if (!focus || !Number.isFinite(focus.x)) return;
  const pulse = .5 + .5*Math.sin(t*4);
  sb.decal(focus.x, .16, focus.z, 1.7 + .15*pulse, 'ring', lit('#ffe2a0', .5 + .3*pulse), 0);
  sb.decal(focus.x, .15, focus.z, 2.2, 'glow', lit('#ffd27a', .16), 0);
  sb.billboard(focus.x, 2.45 + .1*Math.sin(t*3), focus.z, .42, 'spark4', lit('#fff6dc', .8), t);
}
// Glow behind the reward sign that floats over each doorway.
function marks(sb, list, t) {
  for (const {x, z, color} of list || []) {
    const y = 2.32 + .04*Math.sin(t*2);
    sb.billboard(x, y, z, 1.25, 'glow', lit(color, .4));
    sb.billboard(x, y, z, .95, 'spark4', lit(color, .35), t*.6);
  }
}

const liquidColors={
  water:['#326476','#a4d9dc'],wine:['#693247','#d7999f'],oil:['#825c38','#caae79'],frost:['#64889b','#c9e1e8']
};
function liquids(sb,world,fx,t){
  for(const {x,z,w,d,water} of world.waterBasins||[]){
    for(let i=0;i<3;i++){
      const wave=(t*.42+i/3)%1;
      const u=x+Math.sin(i*1.77+t*.38)*w*.12,v=z+d*(.69*wave-.345);
      sb.decal(u,-.371,v,w*(.46+.24*wave),'waterSheen',lit(water.foam,.065*Math.sin(Math.PI*wave)),0,d*.115);
      if(water.warm&&i<2){
        sb.billboard(u,-.31+wave*.53,v,w*(.28+.24*wave),'smoke',paint(water.foam,.14*Math.sin(Math.PI*wave)),wave-.48,.59);
      }
    }
  }
  for(const {x,y,z,radius} of world.dyeVats||[]){
    const phase=((t*.45+x*.23+z*.19)%1+1)%1;
    const glow=world.wrath?'#ddb19a':'#d1a2c4';
    sb.decal(x,y,z,radius*(.77+.81*phase),'waterRipple',lit(glow,.12*(1-phase)),0);
    sb.decal(x+.10*radius*Math.sin(phase*TAU),y+.004,z-.16*radius,radius*1.14,'waterSheen',lit(glow,.085),0,radius*.37);
  }
  for(const f of fx||[]){
    if(!f.persistent||!['water','oil','frost'].includes(f.type))continue;
    const material=f.type==='water'?f.liquid||'water':f.type;
    const [body,shine]=liquidColors[material]||liquidColors.water;
    const age=clamp((f.surfaceAge??1)/.49),growth=.31+.69*(1-(1-age)**2);
    const {x,z,radius}=f,heading=(x*1.91+z*.89)%TAU,size=radius*2.13*growth;
    sb.decal(x,.082,z,size,'liquid',paint(body,f.type==='frost'?.78:.68),heading,size*.9);
    const phase=((t*.61+x*.36-z*.23)%1+1)%1;
    sb.decal(x+.09*size*Math.sin(phase*TAU),.086,z-.12*size,size*.74,'waterSheen',lit(shine,.105),heading,size*.42);
    if(f.type!=='frost'){
      const spread=radius*growth*(.63+1.23*phase);
      sb.decal(x,.089,z,spread,'waterRipple',lit(shine,.11*(1-phase)),heading,spread*.88);
    }
  }
}

export function drawWorldSprites(sb, world, t, time, scene = {}) {
  if (!world) return;
  liquids(sb, world, scene.effects, t);
  lamps(sb, world, t);
  doors(sb, world, t, scene.locked);
  hazards(sb, world, time, t);
  drops(sb, scene.drops, t);
  pickups(sb, scene.coins, scene.shards, t);
  auras(sb, scene.actors, t);
  marks(sb, scene.marks, t);
  focusRing(sb, scene.focus, t);
}
