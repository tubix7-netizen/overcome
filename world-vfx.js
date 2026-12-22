import {spawn} from './particles.js';
import {packColor, hexColor} from './sprite-batch.js';
import {TAU, clamp} from './fx-shape.js';
import {ladderGlow,pillarGlow} from './ladder-world.js';
import {dangerGroundColor, drawDangerRim} from './ground-cues.js';
// Light for the world between fights: lamp flames, drifting dust, loot beams,
// door veils, trap warnings, elite auras and the glow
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
export const rarityLight = {rare:'#8fe6ff', epic:'#bc74ff', set:'#9df07d', legend:'#ff9e36', transcend:'#ff5d5d', origin:'#a6f6ff'};
const beamHeight = {rare:2.4, epic:3.6, set:4.4, legend:8, transcend:10, origin:12};
const grand = rar => rar === 'legend' || rar === 'transcend' || rar === 'origin';
const equipmentDrops=new Set(['gear','fieldGear','fieldSaddle']);
const dropQuality=drop=>drop.type==='fieldSaddle'?'legend':drop.rar||drop.gear?.rar||drop.item?.rar;
const dropLight=drop=>equipmentDrops.has(drop.type)?rarityLight[dropQuality(drop)]:null;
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
    if (chance(village ? 1.8 : 4.6)) {
      const a = Math.random()*TAU, d = rand(1.5, 8);
      spawn({x:hero.x + Math.sin(a)*d, y:rand(.3, 2.6), z:hero.z + Math.cos(a)*d, vx:rand(-.18, .18), vy:rand(.05, .3), vz:rand(-.18, .18),
        life:rand(2.8, 4.5), size:rand(.07, .14), end:.05, sprite:'mote', color:tint, k:world.wrath ? .7 : .5, fadeIn:.3, fade:1, flicker:.35});
    }
  }
  for(const mark of world.wrathMarks||[]){
    if(hero&&Math.hypot(mark.x-hero.x,mark.z-hero.z)>9||!chance(1.15))continue;
    const drift=rand(-.38,.38);
    spawn({x:mark.x+drift,y:.19,z:mark.z-drift*.64,vx:.28,vy:rand(.55,1.22),vz:-.14,
      life:rand(.85,1.46),size:rand(.11,.21),end:.052,sprite:'mote',color:'#f5a37d',to:'#8c5673',k:.57,drag:.7,fadeIn:.22});
  }
  for (const l of world.lights || []) {
    if (l.extinguished || (hero&&((l.x-hero.x)**2+(l.z-hero.z)**2)>484) || !chance(1.6)) continue;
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
    } else if (scene.locked && h.omen === 'fire_rain' && chance(5)) {
      spawn({x:h.x + rand(-.5, .5) + 1.2, y:3.4, z:h.z + rand(-.5, .5) - .5, vx:-2.4, vy:-7, vz:1, life:.5, size:.12, end:.08,
        sprite:'streak', mode:'s', stretch:.06, color:'#ffd690', to:'#ff5a20', k:1.2, floor:.15});
    } else if (scene.locked && h.omen === 'quake' && chance(2)) {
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
  if(!hero?.reducedMotion)for (const drop of scene.drops || []) {
    const color=dropLight(drop);
    if (color&&chance(grand(dropQuality(drop))?14:6))
      sparkle(drop.x + rand(-.35, .35), rand(.2, .9), drop.z + rand(-.35, .35), color, {rise:rand(.6, 1.6)});
  }
  for (const burst of scene.bursts || []) {
    if (seen.has(burst)) continue;
    seen.add(burst);
    if(burst.rar&&hero?.reducedMotion)continue;
    const event = burst.style === 'event', color = rarityLight[burst.rar]||(event ? '#8ff0c4' : '#ffd683');
    if(burst.rar){
      for(let i=0;i<8*budget;i++){
        const angle=i*Math.PI/4;
        spawn({x:burst.x,y:.55,z:burst.z,vx:Math.sin(angle)*3.2,vy:3.4,vz:Math.cos(angle)*3.2,
          drag:3,gravity:-4,life:.75,size:.14,end:.02,sprite:'streak',mode:'s',stretch:.09,color:'#fffce0',to:color,k:1.15});
      }
    }
    spawn({x:burst.x, y:.16, z:burst.z, size:.4, end:event ? 5 : 2.6, sprite:'shock', mode:'d', color:'#ffffff', to:color, k:.7, life:event ? .7 : .45, fadeIn:.02, fade:1.4});
    for (let i = 0; i < (event ? 26 : 14)*budget; i++) {
      const a = Math.random()*TAU, speed = rand(1, event ? 4.5 : 3);
      spawn({x:burst.x, y:.4, z:burst.z, vx:Math.sin(a)*speed, vy:rand(2, 5), vz:Math.cos(a)*speed, life:rand(.5, .9),
        size:rand(.16, .3), end:.04, sprite:'spark4', color:'#ffffff', to:color, k:.95, gravity:-6, drag:1.2, spin:rand(-4, 4), floor:.14});
    }
    if (event) spawn({x:burst.x, y:.05, z:burst.z, size:1.6, end:.6, sprite:'ray', mode:'r', aspect:4, color:'#e0fff0', to:color, k:.6, life:1, fadeIn:.1});
  }
  for (const a of scene.actors || []) {
    if (!a.title || !(a.hp > 0) || !chance(5)) continue;
    const ang = Math.random()*TAU, d = rand(.3, .8);
    spawn({x:a.x + Math.sin(ang)*d, y:rand(.2, .6), z:a.z + Math.cos(ang)*d, vx:0, vy:rand(.8, 1.6), vz:0, life:rand(.6, 1),
      size:rand(.19, .31), end:.08, sprite:'wisp', aspect:1.4, rot:0, color:'#e2c5ee', to:'#996fab', k:.46, drag:1, fadeIn:.2});
  }
}

// Lamp flames: a tall outer tongue, a hot core and a soft halo, all breathing.
function lamps(sb, world, t, inView) {
  const daylight=world.kind==='village';
  for(const c of world.candles||[]){
    if(inView&&!inView(c.x,c.z,.8,c.y))continue;
    const sway=Math.sin(t*6.1+c.x*9+c.z*5),s=c.size||1;
    sb.billboard(c.x,c.y+.10*s,c.z,.62*s,'glow',lit('#f6a054',.26+.05*sway));
    sb.billboard(c.x+.008*sway,c.y+.115*s,c.z,(.185+.016*sway)*s,'flame',lit('#ff9440',.80),.05*sway,1.65);
    sb.billboard(c.x,c.y+.09*s,c.z,.105*s,'flame',lit('#ffe3a4',.92),.03*sway,1.5);
  }
  const glow=daylight?.61:1, flame=daylight?.84:1;
  for (const l of world.torches?.length?[...(world.lights||[]),...world.torches]:world.lights || []) {
    if (l.extinguished || inView&&!inView(l.x,l.z,1.25,l.y??.95)) continue;
    const y=(l.y ?? .95) - .05;
    const flicker=.5+.32*Math.sin(t*7.2+l.x*2.1)+.18*Math.sin(t*17+l.z*3);
    const lean = .05*Math.sin(t*5.2 + l.z);
    if(l.brazier){
      sb.decal(l.x,.618,l.z,.59,'glow',lit('#eb6737',(.50+.15*flicker)*glow));
      for(let i=0;i<2;i++){
        const direction=l.x*.9+i*2.60;
        const wave=Math.sin(t*(6+i*3)+l.z+i*2);
        sb.billboard(l.x+.11*Math.sin(direction),.76+.045*wave,l.z+.11*Math.cos(direction),
          .24+.028*wave,'flame',lit('#f89a45',(.54+.13*wave)*flame),lean*(i?1:-1),1.36);
      }
    }
    sb.billboard(l.x,y+.22,l.z,1.53+.14*flicker,'glow',lit('#f6a054',(.24+.06*flicker)*glow));
    sb.billboard(l.x+lean,y+.235,l.z,.44+.054*flicker,'flame',lit('#ff843a',.76*flame),lean*.8,1.58+.13*flicker);
    sb.billboard(l.x+lean*.5,y+.166,l.z,.247,'flame',lit('#ffd589',.89*flame),lean*.5,1.43+.10*flicker);
    sb.billboard(l.x,y+.077,l.z,.204,'orb',lit('#fff0c0',(.50+.10*flicker)*glow));
  }
}
function doors(sb, world, t, locked, inView) {
  if (world.kind === 'village' && !world.canal) return;
  for (const d of world.doors || []) {
    if(world.kind==='village'&&!d.churchGate)continue;
    if(inView&&!inView(d.x,d.z,2.1,1))continue;
    const alongX = d.dx === 0, ax = alongX ? 1 : 0, az = alongX ? 0 : 1;
    const blocked = locked || d.sealed;
    const pulse = .5 + .5*Math.sin(t*(blocked ? 4.5 : 1.6) + d.x);
    const color = blocked ? '#ff4a48' : d.tint || '#ffd99a';
    sb.decal(d.x, .16, d.z, 2.6, 'glow', lit(color, blocked ? .20 : .19), 0, 1.3);
    if (blocked) {
      // The barrier spans the opening. Open gates only light the floor and jambs.
      sb.plane(d.x, 1.05, d.z, 0, 1.05, 0, ax*1.1, 0, az*1.1, 'ray', lit(color, .32 + .14*pulse));
      const c = Math.cos(t*.8), s = Math.sin(t*.8);
      sb.plane(d.x, 1.1, d.z, ax*.85*c, .85*s, az*.85*c, -ax*.85*s, .85*c, -az*.85*s, 'rune', lit('#ff5a50', .28 + .13*pulse));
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
export function drawHazardCues(sb, world, time, locked, inView, pass='all') {
  for (const h of world.hazards || []) {
    // Timed grates keep cycling after a fight. Omen hazards stop with the encounter.
    const phase = h.period ? hazardPhase(h, time) : 1;
    if (phase < .44 || (!h.period && !locked)) continue;
    if (inView&&!inView(h.x,h.z,h.r+.7,.38))continue;
    const warning = phase < .64;
    const strength = warning ? .42 + .52*clamp((phase - .44)/.20) : 1;
    const fire=h.type==='embers';
    if(pass!=='outline'&&!fire)sb.decal(h.x, .133, h.z, h.r*1.72, 'glow', lit(dangerGroundColor, .14*strength));
    if(pass!=='fill')drawDangerRim(sb, h.x, h.z, h.r, strength, .146, fire);
    if(pass!=='outline'&&warning)sb.billboard(h.x, .77, h.z, .43, 'warn', lit(dangerGroundColor, strength));
  }
}
// The item's silhouette, the crest on the front of its seal and the pair
// of lights framing it stay readable at a distance and with motion off.
const gearCrests={weapon:'cross',helm:'wardBloom',armor:'hex',belt:'plumb',boots:'eagleWing',shield:'wardPlate'};
function gearSeal(sb,drop,legend,color,t,pulse,age){
  const {x,z}=drop,[rx,,rz]=sb.right;
  const crest=gearCrests[drop.slot||drop.gear?.slot||drop.item?.slot];
  const accent=legend?'#ffe098':'#efd2ff',dist=legend?1.23:1;
  const swell=Math.sin(Math.PI*clamp((age-(legend?.7:.44))/.68));
  sb.decal(x,.17,z,legend?2.5:2.15,legend?'seal':'chargeGlyph',lit(color,.65+.32*swell),.525);
  if(crest){
    const px=x-rz*dist,pz=z+rx*dist,angle=Math.atan2(rz,-rx);
    sb.decal(px,.18,pz,.86,'dot',paint(legend?'#422323':'#30154c',.94),angle,1.17);
    sb.decal(px,.19,pz,.52,crest,lit(accent,1.3),angle,.72);
  }
  for(const side of [-1,1]){
    const dx=rx*side,dz=rz*side;
    const span=.63+.04*Math.sin(t*1.95)+.18*swell;
    const px=x+dx*span,pz=z+dz*span;
    const y=.94+.075*Math.sin(t*1.95)+.19*swell;
    if(legend){
      // Open a pair of gold wings as the falling star reaches the plinth.
      sb.plane(px,y,pz,dx*span,.29,dz*span,0,.64,0,'eagleWing',lit(color,.94*pulse+.4*swell));
      sb.billboard(px+dx*.39,y+.3,pz+dz*.39,.44,'spark8',lit(accent,.95*pulse),t*.6);
    }else{
      sb.billboard(px,y,pz,.46,'shard',lit('#b256ff',.88*pulse),-side*.31,1.28);
      sb.billboard(px,y+.04,pz,.34,'spark4',lit(accent,pulse),t*.42);
    }
    if(budget>.65)sb.axial(px,legend?2.05:1.18,pz,dx*.17,1,dz*.17,legend?1.9:1,.18,'ray',lit(color,.49*pulse));
  }
}
function drops(sb, list, t, inView, reduced) {
  if(reduced)t=0;
  for (const drop of list || []) {
    const color=dropLight(drop);
    if (color) {
      const rar=dropQuality(drop),h=beamHeight[rar];
      if(inView&&!inView(drop.x,drop.z,1.3+h*.5,h*.5))continue;
      sb.decal(drop.x, .15, drop.z, 2, 'glow', lit(color, .38), 0);
      // Rarity beams: taller and brighter for better finds, with a turning seal at the foot.
      const pulse = .85 + .15*Math.sin(t*2 + drop.x);
      const epic=rar==='epic',age=!reduced&&Number.isFinite(drop.arrivedAt)?t-drop.arrivedAt:99;
      sb.axial(drop.x, h*.5, drop.z, 0, 1, 0, h*.5, grand(rar) ? .75 : .55, 'ray', lit(color, .55*pulse));
      sb.axial(drop.x, h*.42, drop.z, 0, 1, 0, h*.42, .16, 'ray', lit('#ffffff', .45*pulse));
      sb.decal(drop.x, .16, drop.z, 1.35, 'halo', lit(color, .55), t*.9);
      if(epic||rar==='legend'&&drop.type!=='fieldSaddle'){
        gearSeal(sb,drop,!epic,color,t,pulse,age);
      }else if (grand(rar)) {
        sb.decal(drop.x, .17, drop.z, 2.2, 'seal', lit(color, .35), -t*.5);
        sb.decal(drop.x, .175, drop.z, 3.1, 'rune', lit('#ffe7a8', .28), t*.35);
        for (let i = 0; i < 6; i++) {
          const a = t*1.4 + i*Math.PI/3, r = 1.05 + .12*Math.sin(t*2 + i);
          sb.billboard(drop.x + Math.sin(a)*r, .6 + .5*Math.sin(t*1.7 + i*1.3), drop.z + Math.cos(a)*r, .34, 'spark8', lit('#fff3c4', .8*pulse), t + i);
        }
        for (let i = 0; i < 4; i++) {
          const a = t*.6 + i*Math.PI/2;
          sb.axial(drop.x + Math.sin(a)*.5, h*.3, drop.z + Math.cos(a)*.5, 0, 1, 0, h*.3, .22, 'ray', lit('#ffd27a', .3*pulse));
        }
      }
      if ((epic||grand(rar))&&age>=0&&age<1.6) {
        const impact=epic?.44:.7,accent=epic?'#dfb6ff':'#ffe7a8';
        if(age<impact){
          const y=.78+(1-age/impact)**2*(epic?5:9);
          sb.billboard(drop.x,y,drop.z,epic?.68:1.4,epic?'shard':'spark8',lit(accent,.95),epic?0:t*3);
          sb.axial(drop.x,y+1.2,drop.z,0,1,0,1.4,.3,'ray',lit(color,.85));
        }else{
          const k=clamp((age-impact)/.9);
          sb.decal(drop.x,.2,drop.z,1.5+k*(epic?2.5:5),epic?'chargeGlyph':'halo',lit(accent,.8*(1-k)),.525);
          sb.decal(drop.x,.19,drop.z,1+k*3.5,'glow',lit(accent,.6*(1-k)),0);
        }
      }
      if(drop.greater){
        const y=.84+h*.74+.13*Math.sin(t*3);
        sb.billboard(drop.x,y,drop.z,1,'spark8',lit('#ffd378',.78*pulse),t*.39);
        sb.decal(drop.x,.18,drop.z,1.79,'halo',lit('#ffdd94',.55),-t*.9);
      }
    }
  }
}
// A pilgrim wearing legendary pieces glows: a gold pool at the feet, motes
// rising around the body with the weapon itself lit from the animated model.
function legendAura(sb, a, t) {
  const pieces = Object.values(a.look || {}).filter(piece => grand(piece?.rar));
  if (!pieces.length) return;
  const n = pieces.length, pulse = .8 + .2*Math.sin(t*2.6);
  const color = pieces[0].accent || '#ffd27a';
  sb.decal(a.x, .15, a.z, 1.6 + .25*n, 'glow', lit('#ffcf6a', (.16 + .05*n)*pulse), 0);
  sb.decal(a.x, .155, a.z, 1.3 + .2*n, 'halo', lit(color, .22*pulse), t*.7);
  for (let i = 0; i < 2 + n*2; i++) {
    const k = (t*.45 + i*.37) % 1, ang = i*2.39 + t*.3;
    sb.billboard(a.x + Math.sin(ang)*.42, .2 + k*2.1, a.z + Math.cos(ang)*.42, .16*(1 - k*.6), 'spark8', lit('#fff0c0', .7*(1 - k)), t + i);
  }
}
function auras(sb, actors, t, inView) {
  for (const a of actors || []) {
    if (a.role === 'hero' && a.look && (!inView || inView(a.x, a.z, 2, 1))) legendAura(sb, a, a.reducedMotion?0:t);
    if (!(a.hp > 0) || a.ally || a.role === 'hero') continue;
    const r = (a.radius || .5)*(a.modelScale || 1);
    if(inView&&!inView(a.x,a.z,r*2.75+.5,.15))continue;
    if (a.title) {
      sb.decal(a.x, .155, a.z, r*4.2 + .8, 'rune', lit('#c58cff', .42), t*1.1);
      sb.decal(a.x, .15, a.z, r*5, 'glow', lit('#9b5cff', .2), 0);
    } else if (a.boss) {
      sb.decal(a.x, .15, a.z, r*5.5 + 1, 'glow', paint('#14060c', .35), 0);
      sb.decal(a.x, .155, a.z, r*4.5 + 1, 'halo', lit('#d5ad79', .16), -t*.4);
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
function marks(sb, list, t, inView) {
  for (const {x, z, color} of list || []) {
    if(inView&&!inView(x,z,1.2,2.32))continue;
    const y = 2.32 + .04*Math.sin(t*2);
    sb.billboard(x, y, z, 1.25, 'glow', lit(color, .4));
    sb.billboard(x, y, z, .95, 'spark4', lit(color, .35), t*.6);
  }
}

const liquidColors={
  water:['#326476','#a4d9dc'],wine:['#693247','#d7999f'],oil:['#825c38','#caae79'],frost:['#64889b','#c9e1e8']
};
function liquids(sb,world,fx,t,inView){
  for(const {x,z,w,d,water} of world.waterBasins||[]){
    if(inView&&!inView(x,z,Math.hypot(w,d)/2+.4,-.3))continue;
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
    if(inView&&!inView(x,z,radius*1.2,y))continue;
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
    if(inView&&!inView(x,z,size*.78,.08))continue;
    sb.decal(x,.082,z,size,'liquid',paint(body,f.type==='frost'?.78:.68),heading,size*.9);
    const phase=((t*.61+x*.36-z*.23)%1+1)%1;
    sb.decal(x+.09*size*Math.sin(phase*TAU),.086,z-.12*size,size*.74,'waterSheen',lit(shine,.105),heading,size*.42);
    if(f.type!=='frost'){
      const spread=radius*growth*(.63+1.23*phase);
      sb.decal(x,.089,z,spread,'waterRipple',lit(shine,.11*(1-phase)),heading,spread*.88);
    }
  }
}

// Twelve lights spiral into the pilgrim, open a pillar, then spread out as wings.
function altarRite(sb,hero,t){
  const age=t-hero.evolutionAt;
  if(!(age>=0&&age<3))return;
  const {x,z,reducedMotion:still}=hero;
  const tint={greatsword:'#ff8058',bow:'#b4eeff',scales:'#dcafff',wand:'#91ffbb'}[hero.weapon]||'#ffdc8f';
  const a=still?1.55:age,open=clamp((a-.82)/.7),gather=clamp(a/.92);
  const glow=clamp(age*4)*clamp((3-age)*1.35)*(still?.42:.71);
  const gleam=Math.exp(-((a-1.05)**2)*9)*glow;
  sb.decal(x,.13,z,2.1+gather*1.6,'seal',lit(tint,.72*glow),-a*.48);
  sb.decal(x,.14,z,3.9+open*2.3,'rune',lit('#ffd183',.54*glow),a*.43);
  sb.decal(x,.15,z,1.2+open*8,'halo',lit('#fff3cb',.81*gleam));
  sb.axial(x,3.4,z,0,1,0,3.4,1.3*gleam+.23,'ray',lit(tint,.53*gleam+.17*glow));
  sb.billboard(x,2.05+open*.22,z,1.2+gleam,'spark8',lit('#fff1ab',glow),a*.81);
  for(let i=0;i<12;i++){
    const angle=i*TAU/12+a*2.8,side=i%2===0?-1:1;
    const n=(1+Math.floor(i/2))/6,spread=1-(1-open)**3;
    const radius=(2.7-2.4*gather)*(1-spread);
    const px=x+Math.sin(angle)*radius+side*(.24+1.76*n)*spread;
    const pz=z+Math.cos(angle)*radius-.22*spread;
    const y=.24+gather*(1.2+.4*Math.sin(angle*2))+spread*(.82*n-.24);
    const color=i%3===0?'#ffeaad':tint;
    sb.billboard(px,y,pz,.27+gleam*.21,'spark8',lit(color,.95*glow),angle);
    sb.axial(px,y-.27,pz,side*.29,.94,0,.33+.43*open,.19,'ray',lit(color,glow*.72));
  }
}

export function drawWorldSprites(sb, world, t, scene = {}) {
  if (!world) return;
  if(world.kind==='village'&&scene.hero?.evolutionAt!=null)altarRite(sb,scene.hero,t);
  const inView=scene.inView;
  liquids(sb, world, scene.effects, t, inView);
  for(const {x,z,angle} of world.wrathMarks||[]){
    if(inView&&!inView(x,z,1.6,.09))continue;
    const phase=.5+.5*Math.sin(t*1.38+x*1.95+z*.37);
    sb.decal(x,.09,z,1.74,'scorch',paint('#150e24',.27+.14*phase),angle,2.9);
    sb.decal(x,.095,z,.78,'glow',lit('#8c4d70',.09+.13*phase),angle,2.09);
  }
  lamps(sb, world, t, inView);
  if(world.kind==='village')pillarGlow(sb,t,inView,lit,scene.hero?.reducedMotion);
  if(world.ladder)ladderGlow(sb,world.court,world.sky,t,scene.locked,inView,lit,scene.hero?.reducedMotion);
  doors(sb, world, t, scene.locked, inView);
  drops(sb, scene.drops, t, inView, scene.hero?.reducedMotion);
  auras(sb, scene.actors, t, inView);
  marks(sb, scene.marks, t, inView);
  const focus=scene.focus;
  if(!focus||!scene.drops?.includes(focus)||dropLight(focus))focusRing(sb,focus,scene.hero?.reducedMotion?0:t);
}
