import {spawn, stepParticles, drawParticles, clearParticles} from './particles.js';
import {packColor, hexColor} from './sprite-batch.js';
import {TAU, clamp, sat, splitmix, palettes, lightPalette, point, strokeShape, strikePhase, lightBladeSwing, enemySlashPoint, shotHeight} from './fx-shape.js';
import {awakenedPalette,drawMantle,drawAwakenedEdge,drawAwakenedHead,drawCrescentTip,drawBlinkCut,drawStarPull} from './awakened-vfx.js';
import {emitUtility,drawUtility,drawUtilityCast,drawUtilityContact} from './utility-vfx.js';
import {playerGroundColor, dangerGroundColor, drawPlayerRim, drawDangerRim} from './ground-cues.js';
import {drawImpactLight,drawMonsterImpact,drawHeroImpact,contactRank,preferContact,impactPoint,impactTint} from './hit-vfx.js';
import {stepSkillFx,drawSkillFx} from './skill-fx.js';
// The light layer of combat: energy trails, magic circles, sparks, smoke and
// flashes. Fight effects are read, never written; per-effect memory lives here.
const rand = (a, b) => a + Math.random()*(b-a);
const pick = ([a, b]) => rand(a, b);
function lit(hex, k) {
  const c = hexColor(hex);
  return packColor(c[0]*k, c[1]*k, c[2]*k, 0);
}
// A faint dark wash under bright light keeps it legible on pale floors.
function shade(hex, coverage) {
  const c = hexColor(hex), a = Math.max(0, Math.min(1, coverage));
  return packColor(c[0]*a, c[1]*a, c[2]*a, a);
}
const FIRE = palettes.fire, GOLD = palettes.gold, CYAN = palettes.cyan, VIOLET = palettes.violet, RED = palettes.red;
// Traveling light and the dawn aureole share a pearl-blue palette.
const DAWN = ['#1d2b4a', '#3f6fb5', '#8ec5ff', '#d6ecff', '#ffffff'];
// Hostile power reads as crimson light over black smoke.
const DREAD = ['#14060c', '#5a1426', '#e0304a', '#ff8a6a', '#ffd9c4'];
const WAND = ['#173a32', '#357955', '#62d58f', '#b7f0b7', '#f6ffdf'];
const SPIRIT = ['#263539', '#618787', '#a5e2d6', '#e3fff2', '#fff7d6'];
const EDEN_FIRE = ['#472420', '#e53721', '#ff671c', '#ffad42', '#fff2be'];
const BELL = ['#172947','#397497','#72d9ed','#c6faff','#fffdf0'];
const EDEN_FROST = ['#234250', '#3f89a3', '#78d8ef', '#bef4ff', '#f2fdff'];
const edenPalette=f=>f.side==='hero'?(f.imbueElement==='fire'?EDEN_FIRE:f.imbueElement==='frost'?EDEN_FROST:null):null;
const weaponLight = {sword:GOLD, greatsword:FIRE, bow:CYAN, scales:VIOLET, wand:WAND};
const heldTier=charge=>charge>=1?3:charge>=.72/1.12?2:charge>=.32/1.12?1:0;
const chainDelay=link=>Math.min(.25,link*.042);
function groundTint(f, ambient) {
  if (f.side === 'enemy' || f.hostile) return dangerGroundColor;
  return f.side === 'hero' ? playerGroundColor : ambient;
}
const isFire = f => /^#ff9/i.test(f.color || '') || /^#ff[89a]/i.test(f.color || '') && f.side !== 'enemy';

const memory = new WeakMap();
const trails = new Map();
let resolvedShots=new WeakSet();
let bladePose = null, edenPose = null, currentCut = null;
const hero$ = {tier:0, stage:null, aegis:false, pose:0, anchor:{x:0, y:1, z:0, strength:16}};
let last = null, flash = [0, 0, 0, 0];
let budget = 1, impacts = 0, quiet = false;

export function screenFlash() { return flash; }
// A new room starts with no lingering sparks, trails or flash.
export function resetFx() {
  clearWake(); clearParticles(); trails.clear(); resolvedShots=new WeakSet(); bladePose=null; edenPose=null; currentCut=null; last = null; flash = [0, 0, 0, 0];
  hero$.tier = 0; hero$.stage = null; hero$.aegis = false; hero$.pose = 0;
}
function primaryBlade(f){
  return f.side==='hero'&&f.blade&&!f.skill&&(f.weapon==='sword'||f.weapon==='greatsword');
}

export function captureBladePose(g,hero,guardY,tipY,tipZ,tipX=0){
  const striking=hero.attackStage==='strike',imbue=hero.weapon==='sword'&&hero.utility?.kind==='sword'&&hero.utility.bladeReachScale;
  if(last===null||!(striking||imbue||hero.charge>.025))return;
  const guard=g.worldPoint(0,guardY,0),tip=g.worldPoint(tipX,tipY,tipZ);
  const axis=tip.map((v,i)=>v-guard[i]);
  const pose={guard,axis,length:Math.hypot(...axis),time:last};
  if(striking||hero.charge>.025)bladePose=pose;
  if(striking){
    // Sample once per simulation frame. Keep the blade history with its own
    // attack so a pause or the next combo strike never leaves a false trail.
    const st=currentCut&&memory.get(currentCut);
    if(st&&!quiet&&pose.length>.1){
      const poses=st.poses??=[];
      if(poses.at(-1)?.time!==last){
        poses.push(pose);
        while(poses.length>9||last-poses[0].time>.095)poses.shift();
      }
    }
  }
  if(imbue)edenPose=pose;
}
function flashScreen(hex, amount) {
  if(quiet)return;
  const c = hexColor(hex), a = Math.min(.32, amount);
  if (a < flash[3]) return;
  flash = [c[0], c[1], c[2], a];
}

// Common bursts ------------------------------------------------------------
function sparks(x, y, z, n, o) {
  n = Math.round(n*budget);
  for (let i = 0; i < n; i++) {
    const a = (o.angle ?? 0) + (Math.random()-.5)*(o.spread ?? TAU);
    const speed = pick(o.speed || [3, 8]), up = pick(o.up || [.5, 3.5]), size = pick(o.size || [.07, .12]);
    spawn({x, y, z, vx:Math.sin(a)*speed, vy:up, vz:Math.cos(a)*speed, life:pick(o.life || [.25, .5]),
      size, end:size*(o.shrink ?? .5), sprite:o.sprite || 'streak', mode:o.mode || 's', stretch:o.stretch ?? .045,
      color:o.color, to:o.to, k:o.k ?? 1.1, gravity:o.gravity ?? -11, drag:o.drag ?? 2.2, floor:o.floor ?? .14,
      fade:o.fade ?? 1.2, fadeIn:.02, flicker:o.flicker || 0, spin:o.spin || 0});
  }
}
function motes(x, y, z, n, o) {
  n = Math.round(n*budget);
  for (let i = 0; i < n; i++) {
    const a = Math.random()*TAU, d = pick(o.radius || [0, .6]), size = pick(o.size || [.12, .24]);
    spawn({x:x+Math.sin(a)*d, y:y+pick(o.height || [0, .4]), z:z+Math.cos(a)*d,
      vx:Math.sin(a)*pick(o.out || [.2, 1]), vy:pick(o.rise || [.8, 2.2]), vz:Math.cos(a)*pick(o.out || [.2, 1]),
      life:pick(o.life || [.5, .9]), size, end:size*(o.shrink ?? .3), sprite:o.sprite || 'mote', color:o.color, to:o.to,
      k:o.k ?? .95, drag:o.drag ?? 1.4, gravity:o.gravity ?? .4, spin:o.spin ?? 0, swirl:o.swirl || null,
      fadeIn:o.fadeIn ?? .15, flicker:o.flicker ?? .25});
  }
}
function smoke(x, y, z, n, o) {
  n = Math.round(n*Math.max(.5, budget));
  for (let i = 0; i < n; i++) {
    const a = Math.random()*TAU, d = pick(o.radius || [0, .5]), size = pick(o.size || [.6, 1]);
    spawn({x:x+Math.sin(a)*d, y:y+pick(o.height || [0, .3]), z:z+Math.cos(a)*d,
      vx:Math.sin(a)*pick(o.out || [.3, 1.2]), vy:pick(o.rise || [.4, 1.4]), vz:Math.cos(a)*pick(o.out || [.3, 1.2]),
      life:pick(o.life || [.7, 1.1]), size, end:size*(o.grow ?? 1.9), sprite:'smoke', color:o.color, to:o.to,
      cover:o.cover ?? .45, k:o.k ?? 1, drag:1.8, gravity:o.gravity ?? .3, spin:rand(-.8, .8), fadeIn:.12, fade:1.1});
  }
}
function ringWave(x, z, from, to, color, life = .32, k = 1, sprite = 'shock', y = .16) {
  spawn({x, y, z, size:from, end:to, sprite, mode:'d', color, k:k*.72, life, fadeIn:.02, fade:1.4, rot:Math.random()*TAU});
}
function pool(x, z, size, color, life, k = .8) {
  spawn({x, y:.15, z, size, end:size*1.1, sprite:'glow', mode:'d', color, k:k*.6, life, fadeIn:.04, fade:1.3, rot:0});
}
function flare(x, y, z, size, pal, o = {}) {
  spawn({x, y, z, size, end:size*(o.end ?? .55), sprite:o.sprite || 'spark4', color:pal[4], to:pal[2], k:o.k ?? 1.15,
    life:o.life ?? .17, fadeIn:.01, fade:1.5, rot:o.rot ?? rand(-.25, .25), spin:o.spin ?? 0});
  spawn({x, y, z, size:size*1.35, end:size*1.7, sprite:'glow', color:pal[2], k:(o.k ?? 1.15)*.42, life:(o.life ?? .17)*1.3, fadeIn:.01, fade:1.4});
}
function chargeImpact(f,tint){
  const charge=clamp(f.charge/3),wand=f.weapon==='wand';
  flare(f.x,.86,f.z,.8+.62*charge,tint,{sprite:wand?'wardBloom':'spark6',k:1.16,life:.14});
  sparks(f.x,.76,f.z,6+7*charge,{sprite:wand?'petal':'streak',mode:wand?'b':'s',color:tint[4],to:tint[2],
    speed:[2.2,5+1.6*charge],up:[1,3],life:[.17,.31],size:[.09,.17],k:1.06});
}
function flames(x, z, n, r, o = {}) {
  n = Math.round(n*budget);
  for (let i = 0; i < n; i++) {
    const a = Math.random()*TAU, d = r*Math.sqrt(Math.random())*(o.spread ?? .7), size = pick(o.size || [.4, .7]);
    // Billowing noisy puffs carry the body of the fire; a few tongues lick above them.
    const billow = Math.random() < .62;
    spawn({x:x+Math.sin(a)*d, y:(o.y ?? .12) + rand(0, .2), z:z+Math.cos(a)*d,
      vx:Math.sin(a)*pick(o.out || [0, .6]), vy:pick(o.rise || [2.4, 4.6])*(billow ? .8 : 1), vz:Math.cos(a)*pick(o.out || [0, .6]),
      life:pick(o.life || [.35, .62]), size:size*(billow ? 1.15 : .8), end:size*(billow ? (o.grow ?? 1.7)*1.1 : .5),
      sprite:billow ? 'smoke' : 'flame', aspect:billow ? 1 : 1.3, rot:billow ? Math.random()*TAU : rand(-.2, .2), spin:billow ? rand(-1.5, 1.5) : 0,
      color:o.color || (billow ? '#ffb24d' : '#ffd27a'), to:o.to || '#d8300c', k:(o.k ?? .72)*(billow ? .85 : 1), gravity:1.6, drag:1.3, fadeIn:.12, fade:1.25, flicker:.2});
  }
}
function embers(x, y, z, n, o = {}) {
  sparks(x, y, z, n, {color:o.color || '#ffe3a0', to:o.to || '#ff5a1c', speed:o.speed || [.6, 2.6], up:o.up || [2.5, 6],
    life:o.life || [.5, 1], size:o.size || [.06, .1], gravity:o.gravity ?? -3.5, drag:1.2, stretch:.03, flicker:.45, k:1.5});
}

// Effect lifecycle -----------------------------------------------------------
function begin(f) {
  const pal = lightPalette(f), x = f.x, z = f.z, r = f.radius || 1, enemy = f.side === 'enemy';
  const floor = groundTint(f,pal[2]);
  switch (f.type) {
    case 'utilityCast':
    case 'utilityBlock': emitUtility(f,budget); break;
    case 'wandPulse': {
      motes(x,.52,z,5,{sprite:'petal',color:WAND[4],to:WAND[2],radius:[.14,r*.52],rise:[.6,1.8],size:[.13,.25],life:[.17,.32],k:.91});
      break;
    }
    case 'chargeBurst': {
      if(!(f.strikeAt>0))chargeImpact(f,weaponLight[f.weapon]||pal);
      break;
    }
    case 'impact': {
      if(f.impactStyle||f.heroHit)break;
      // Area skills strike many foes at once; later hits in the same frame stay quieter.
      const crowd = 1/(1 + .6*impacts++);
      const w = clamp(f.weight ?? .34), crit = !!f.critical, y = f.wall ? .45 : .95;
      const s = (enemy ? .75 : 1)*(.65 + .6*w)*(crit ? 1.35 : 1)*(.55 + .45*crowd);
      flare(x, y, z, 1.05*s, crit ? GOLD : pal, {rot:rand(-.5, .5), spin:rand(-3, 3), k:1.1*crowd});
      if ((w > .6 || crit) && crowd > .5) spawn({x, y, z, size:1.5*s, end:2.4*s, sprite:'burst', color:pal[3], k:.6, life:.13, fadeIn:.01, rot:Math.random()*TAU});
      sparks(x, y, z, ((enemy ? 7 : 9) + 12*w + (crit ? 8 : 0))*(.4 + .6*crowd), {angle:f.angle || 0, spread:2.6, speed:[3.5, 9.5],
        up:[1, 4.5], color:pal[4], to:pal[2], size:[.06, .11], k:1.1});
      if (crit) {
        spawn({x, y:y+.05, z, size:2.2, end:1, sprite:'spark8', color:'#fff7df', to:'#ffc35a', k:1.15, life:.26, fadeIn:.01, spin:4});
        flashScreen('#ffd27a', .07);
      }
      if (f.wall) smoke(x, .25, z, 3, {color:'#7d7a78', cover:.3, size:[.4, .6], rise:[.3, .9]});
      break;
    }
    case 'burst': {
      if (f.hostile) {
        const P = f.color && /^#ff9/i.test(f.color) ? FIRE : DREAD;
        flare(x, .7, z, Math.min(2.4, r*.9), P, {sprite:'spark8', life:.22, k:.9});
        spawn({x, y:.135, z, size:r*1.9, end:r*2.1, sprite:'scorch', mode:'d', color:'#0d0508', cover:.6, life:1.4, fadeIn:.03, fade:.8, rot:Math.random()*TAU});
        smoke(x, .3, z, 6 + r*2, {color:'#1a0b12', cover:.55, radius:[0, r*.6], size:[.8, 1.3], rise:[.4, 1.4], out:[.6, 2]});
        for (let i = 0; i < 10*budget; i++) {
          const a = Math.random()*TAU, speed = rand(2, 5);
          spawn({x, y:.3, z, vx:Math.sin(a)*speed, vy:rand(3, 6), vz:Math.cos(a)*speed, life:rand(.5, .8), size:rand(.14, .26), end:.1,
            sprite:'debris', color:'#2a1418', cover:.95, gravity:-16, drag:.6, floor:.15, spin:rand(-9, 9), fade:.4});
        }
        sparks(x, .4, z, 14, {color:P[4], to:P[2], speed:[3, 8], up:[1.5, 5], size:[.07, .12]});
        break;
      }
      flare(x, .7, z, r*1.3, pal, {sprite:'spark8', life:.2});
      ringWave(x, z, r*.3, r*1.8, floor, .26, .63);
      sparks(x, .5, z, 12 + r*4, {color:pal[4], to:pal[2], speed:[4, 9], up:[1.5, 5]});
      if (pal === FIRE) {
        smoke(x, .4, z, 5, {color:'#3a2626', cover:.42, radius:[0, r*.5], size:[.7, 1.1]});
        embers(x, .4, z, 10);
      } else motes(x, .3, z, 10, {color:pal[3], radius:[0, r*.8], rise:[1.5, 3.2]});
      break;
    }
    case 'trail': {
      if (quiet||!Number.isFinite(f.toX)) break;
      const dx = f.toX - x, dz = f.toZ - z, d = Math.hypot(dx, dz) || 1, ux = dx/d, uz = dz/d;
      for (let i = 0; i < 3*budget; i++) {
        const side = rand(-.45, .45);
        spawn({x:f.toX - ux*rand(0, .5) + uz*side, y:rand(.35, 1.4), z:f.toZ - uz*rand(0, .5) - ux*side,
          vx:-ux*rand(4, 7), vy:0, vz:-uz*rand(4, 7), life:rand(.16, .26), size:rand(.07, .12), end:.03,
          sprite:'streak', mode:'s', stretch:.09, color:pal[4], to:pal[2], k:1, drag:5});
      }
      if (!enemy && f.radius > .3) smoke(f.toX, .18, f.toZ, 1, {color:'#a9b8bc', cover:.22, size:[.35, .55], rise:[.1, .4], out:[.1, .4]});
      break;
    }
    case 'slash': {
      if (enemy || primaryBlade(f) || edenPalette(f) || f.secret==='fourth-bell') break;
      const spin = (f.sweep || 0) >= 6;
      if (spin) {
        ringWave(x, z, .6, r*2.15, floor, .29, .76);
        spawn({x, y:.9, z, size:r*1.4, end:r*2.2, sprite:'burst', color:pal[3], k:.55, life:.18, fadeIn:.01});
        flashScreen(pal[3], .04);
      }
      break;
    }
    case 'radiance': {
      // A saint's halo opens over the pilgrim and a wheel of light blades turns outward.
      const P = DAWN, y = f.mounted ? 2.9 : 2.05;
      spawn({x, y, z, size:.7, end:1.9, sprite:'ring', aspect:.34, color:'#fff6d8', to:'#ffcf73', k:1.25, life:.7, fadeIn:.08, fade:1.1, rot:0});
      spawn({x, y, z, size:1.4, end:2.2, sprite:'glow', aspect:.4, color:'#fff2c8', k:.3, life:.55, fadeIn:.08, rot:0});
      spawn({x, y:1.1, z, size:2, end:1, sprite:'cross', color:P[4], to:P[2], k:.55, life:.26, fadeIn:.01, rot:0});
      spawn({x, y:.8, z, size:Math.min(6, r*1.4), end:Math.min(8, r*2), sprite:'sun', color:P[3], to:P[2], k:.24, life:.36, fadeIn:.02, spin:.8});
      spawn({x, y:.05, z, size:1.3, end:.5, sprite:'ray', mode:'r', aspect:4.6, color:P[4], to:P[2], k:.3, life:.45, fadeIn:.02, fade:1.4});
      for (let i = 0; i < 16*budget; i++) {
        // Sunburst lances race out to the edge of the strike and stop there.
        const a = i/16*TAU + rand(-.08, .08), speed = r*rand(5.2, 6.2);
        spawn({x:x+Math.sin(a)*.8, y:rand(.45, .9), z:z+Math.cos(a)*.8, vx:Math.sin(a)*speed, vy:0, vz:Math.cos(a)*speed,
          life:rand(.26, .34), size:rand(.16, .24), end:.04, sprite:'streak', mode:'s', stretch:.07, color:P[4], to:P[2], k:1.1, drag:6.5});
      }
      motes(x, .3, z, 14, {sprite:'spark4', color:P[4], to:P[2], radius:[.5, r*.8], rise:[1.5, 3.5], size:[.2, .34], life:[.5, .8], spin:4, k:.9});
      flashScreen(P[3], .05);
      break;
    }
    case 'bladeWind': {
      const a = f.angle || 0, fx = Math.sin(a), fz = Math.cos(a);
      const cut=edenPalette(f)||pal;
      for (let i = 0; i < 12*budget; i++) {
        const side = rand(-1, 1), speed = rand(5, 10);
        spawn({x:x+fz*side*.8, y:rand(.62, 1.38), z:z-fx*side*.8, vx:fx*speed+fz*side*3, vy:rand(-.2, .4), vz:fz*speed-fx*side*3,
          life:rand(.14, .26), size:rand(.08, .13), end:.03, sprite:'streak', mode:'s', stretch:.068, color:cut[cut===EDEN_FIRE?3:4], to:cut[2], k:1.03, drag:4});
      }
      flare(x+fx*.8,1.06,z+fz*.8,1.49,cut,{sprite:'flare',rot:-a*.2,k:cut===EDEN_FIRE?.92:1.14});
      break;
    }
    case 'summonSeal': {
      const life = (f.duration || .5)*1.25;
      if(f.art==='wand'){
        motes(x,.26,z,10,{sprite:'feather',color:SPIRIT[4],to:SPIRIT[2],radius:[r*.24,r*.52],rise:[1.1,2.5],
          life:[.47,.72],size:[.16,.31],out:[.35,.83],spin:2.1,k:.93});
        break;
      }
      const conjuring=f.side==='hero'&&pal===CYAN,tint=conjuring?WAND:pal;
      spawn({x,y:.1,z,size:Math.min(1.5,r*.65),end:r*.32,sprite:'ray',mode:'r',aspect:4.6,color:tint[3],to:tint[2],k:.85,life,fadeIn:.11,fade:1.6});
      motes(x, .2, z, 12, {color:tint[4], to:tint[2], radius:[r*.3, r*.9], rise:[1.5, 3.5], life:[.44, .75],
        swirl:{x, z, w:2.4}, size:[.14, .26]});
      if (conjuring) {
        for (let i = 0; i < 6*budget; i++) {
          const a = Math.random()*TAU, d = rand(.3, r*.8);
          spawn({x:x+Math.sin(a)*d, y:rand(.3, 1), z:z+Math.cos(a)*d, vx:Math.sin(a)*rand(.2, .8), vy:rand(1.2, 2.4), vz:Math.cos(a)*rand(.2, .8),
            life:rand(.55, .85), size:rand(.29, .52), end:.11, sprite:'petal', color:tint[4], to:tint[2], k:1.22, drag:1.5, gravity:-.5, spin:rand(-2.5, 2.5), fadeIn:.10});
        }
      } else {
        sparks(x, .4, z, 10, {sprite:'spark4', mode:'b', color:pal[4], to:pal[2], speed:[.5, 2], up:[1.5, 3], gravity:-1, life:[.5, .8], size:[.25, .4], spin:3});
      }
      break;
    }
    case 'frost': {
      if (f.persistent) break;
      if(f.trail!=='frostDash')ringWave(x,z,.4,r*2.3,groundTint(f,CYAN[3]),.36,1.1);
      flare(x, .7, z, 1.3, CYAN, {sprite:'spark8'});
      for (let i = 0; i < 10*budget; i++) {
        const a = Math.random()*TAU, speed = rand(1, 3.5);
        spawn({x, y:rand(.3, .9), z, vx:Math.sin(a)*speed, vy:rand(.6, 2.2), vz:Math.cos(a)*speed, life:rand(.6, 1), size:rand(.26, .44), end:.12,
          sprite:'snow', color:'#f3fdff', to:'#9fe6ff', k:1.15, drag:2.2, gravity:-.8, spin:rand(-2, 2), fadeIn:.05});
      }
      smoke(x, .2, z, 5, {color:'#d8f4ff', cover:.3, radius:[0, r*.6], size:[r*.45, r*.7], rise:[.2, .7], out:[.6, 1.6]});
      sparks(x, .5, z, 10, {color:'#f3fdff', to:'#7fd8f0', speed:[2, 6], up:[1, 3.5], sprite:'shard', stretch:.02, size:[.12, .2]});
      break;
    }
    case 'shock': {
      const chain = Number.isInteger(f.link), tx = Number.isFinite(f.toX) ? f.toX : x, tz = Number.isFinite(f.toZ) ? f.toZ : z;
      if(f.trail==='rift'){
        sparks(tx,.37,tz,6,{color:'#e3d1ff',to:VIOLET[2],speed:[1,4],up:[.8,2.6],life:[.16,.30],size:[.045,.09],k:.88});
        break;
      }
      if(chain)break;
      flare(x, .95, z, 1, VIOLET, {spin:rand(-5, 5), k:.6});
      sparks(x, .9, z, 6, {color:'#ffffff', to:VIOLET[2], speed:[3, 8], up:[1, 4], size:[.06, .1]});
      break;
    }
    case 'steam':
      smoke(x, .3, z, 8, {color:'#eef6f4', cover:.38, radius:[0, r*.6], size:[r*.5, r*.8], rise:[.8, 1.8], life:[.9, 1.4]});
      break;
    case 'fire':
      if (f.persistent) break;
      flames(x, z, 14, r, {rise:[2.5, 5]});
      embers(x, .3, z, 10);
      pool(x, z, r*1.8, FIRE[2], .36, .54);
      break;
    case 'water':
      if (f.persistent) break;
      sparks(x, .12, z, 7, {sprite:'drop', color:'#c6eaed', to:'#7ab6c2',speed:[.85,2.45],up:[.56,1.36],
        gravity:-8, floor:.078, life:[.20,.38], size:[.045,.086], stretch:.008, k:.58});
      ringWave(x, z, .28, r*1.76, groundTint(f,'#a2d2d7'), .48, .38, 'waterRipple', .091);
      break;
    case 'block':
      spawn({x, y:.95, z, size:1.4, end:1.9, sprite:'hex', color:CYAN[4], to:CYAN[2], k:1.3, life:.22, fadeIn:.01, rot:f.angle || 0});
      flare(x, .95, z, 1.1, CYAN);
      sparks(x, .95, z, 10, {color:CYAN[4], to:CYAN[2], angle:f.angle || 0, spread:2, speed:[3, 7], size:[.06, .1]});
      break;
    case 'arrival': {
      const boss = r > 1.5;
      smoke(x, .1, z, boss ? 10 : 6, {color:'#251b33', cover:.55, radius:[0, r*.5], size:[.6, 1], rise:[.6, 1.6]});
      motes(x, .2, z, boss ? 16 : 9, {color:'#d6c2ff', to:'#8a5ee0', radius:[0, r*.7], rise:[1.4, 3]});
      ringWave(x, z, .3, r*2, '#a982ff', .4, .5, 'ring');
      if (boss) spawn({x, y:.1, z, size:1.2, end:.6, sprite:'ray', mode:'r', aspect:5, color:'#c7a8ff', k:.9, life:.5, fadeIn:.2});
      break;
    }
    case 'vanish': {
      const boss = r > 1.4, glow = boss ? GOLD : VIOLET;
      smoke(x, .3, z, boss ? 10 : 5, {color:'#2a2136', cover:.5, radius:[0, .4], size:[.5, .8], rise:[.8, 1.8]});
      motes(x, .4, z, boss ? 24 : 10, {color:'#fff6e0', to:glow[2], radius:[0, .5], rise:[1.6, 3.6], life:[.7, 1.2]});
      flare(x, .9, z, boss ? 2.6 : 1.2, glow, {sprite:'cross', life:boss ? .5 : .3, end:1.1, rot:0});
      if (boss) {
        spawn({x, y:1, z, size:5, end:8, sprite:'sun', color:'#fff3d0', to:'#ffb84a', k:1.4, life:.7, fadeIn:.05, spin:.4});
        spawn({x, y:.1, z, size:1.8, end:1, sprite:'ray', mode:'r', aspect:5, color:'#fff0c4', k:1.1, life:.9, fadeIn:.1});
        flashScreen('#fff0c4', .22);
      }
      break;
    }
    case 'hooves':
      smoke(x, .14, z, 2, {color:f.color || '#caa28a', cover:.28, size:[.3, .5], rise:[.1, .5], out:[.2, .8], life:[.4, .6]});
      break;
  }
}

function frame(f, st, dt) {
  const pal = lightPalette(f), x = f.x, z = f.z, r = f.radius || 1, p = clamp(f.progress);
  const floor = groundTint(f,pal[2]);
  st.age += dt;
  switch (f.type) {
    case 'shock': {
      if(f.trail==='rift'||!Number.isInteger(f.link)||st.hit||p<chainDelay(f.link)+.113)break;
      st.hit=true;
      const tx=f.toX??x,tz=f.toZ??z;
      sparks(tx,1.04,tz,5,{sprite:'streak',color:'#f4ddff',to:VIOLET[2],speed:[2,4.8],up:[1,3.3],size:[.06,.10],life:[.11,.24]});
      break;
    }
    case 'chargeBurst': {
      if(f.strikeAt>0&&!st.hit&&strikePhase(f,0)<=0){
        st.hit=true;chargeImpact(f,weaponLight[f.weapon]||pal);
      }
      break;
    }
    case 'slash': {
      if (quiet || primaryBlade(f) || f.secret==='fourth-bell') break;
      const q = strokeShape(f);
      if (q.head <= q.tail || q.p > .78) break;
      const spin = (f.sweep || 0) >= 6, at = slashPoint(f, q, q.head, q.reach);
      const light=lightBladeSwing(f);
      const rate = (light?22:q.hero?(spin?150:55*(1+q.charge*.6)):32)*budget;
      const n = Math.floor(st.carry = (st.carry || 0) + rate*dt); st.carry -= n;
      const origin = (f.angle || 0) - q.direction*q.sweep*.5, heading = origin + q.direction*q.sweep*q.head + q.direction*Math.PI/2;
      for (let i = 0; i < n; i++) {
        const out = rand(.3, 1), speed = rand(3, spin ? 10 : 7);
        const a = heading + (Math.random()-.5)*.9;
        spawn({x:at[0], y:at[1], z:at[2], vx:Math.sin(a)*speed + Math.sin(heading - q.direction*Math.PI/2)*out*2,
          vy:rand(.5, 3), vz:Math.cos(a)*speed + Math.cos(heading - q.direction*Math.PI/2)*out*2,
          life:rand(.18, .38), size:rand(.06, .11), end:.02, sprite:'streak', mode:'s', stretch:.04,
          color:pal[4], to:pal[2], k:1.4, gravity:-9, drag:2.6, floor:.14});
        if (q.hero && !light && Math.random() < .35) spawn({x:at[0], y:at[1], z:at[2], vx:rand(-.5, .5), vy:rand(.2, 1), vz:rand(-.5, .5),
          life:rand(.25, .45), size:rand(.18, .3), end:.05, sprite:'spark4', color:pal[4], to:pal[3], k:1.2, spin:rand(-4, 4), drag:2});
      }
      break;
    }
    case 'starfall': {
      const remaining = strikePhase(f, .73);
      if (remaining > 0) {
        const y = .24 + 4.65*clamp(remaining/.72)**1.04;
        const n = Math.floor(st.carry = (st.carry || 0) + 45*budget*dt); st.carry -= n;
        for (let i = 0; i < n; i++) spawn({x:x+rand(-.4, .4), y:y+rand(0, .8), z:z+rand(-.4, .4), vx:rand(-1, 1), vy:rand(.5, 2), vz:rand(-1, 1),
          life:rand(.3, .55), size:rand(.16, .3), end:.04, sprite:Math.random() < .5 ? 'spark4' : 'mote', color:pal[4], to:pal[2], k:.8, drag:2, spin:rand(-4, 4)});
      } else if (!st.hit) {
        st.hit = true;
        const big = Math.min(1.6, .55 + r*.32);
        spawn({x, y:.8, z, size:Math.min(5, r*1.9), end:Math.min(7, r*2.8), sprite:'sun', color:pal[3], to:pal[2], k:.45, life:.42, fadeIn:.01, spin:.6});
        flare(x, .9, z, Math.min(2.2, r*.6), pal, {sprite:'spark8', life:.3, spin:2, k:.6});
        ringWave(x, z, .5, r*2.16, floor, .30, .78);
        spawn({x, y:.05, z, size:Math.min(1.7, r*.5), end:.5, sprite:'ray', mode:'r', aspect:4.8, color:pal[4], to:pal[2], k:.7, life:.5, fadeIn:.01, fade:1.4});
        for (let i = 0; i < 18*big*budget; i++) {
          // Star sparkles leap from the rim of the blast, not from one hot point.
          const a = Math.random()*TAU, d = r*rand(.25, .8), speed = rand(1, 3.5);
          spawn({x:x+Math.sin(a)*d, y:rand(.3, .9), z:z+Math.cos(a)*d, vx:Math.sin(a)*speed, vy:rand(3, 6.5), vz:Math.cos(a)*speed,
            life:rand(.55, .9), size:rand(.22, .38), end:.05, sprite:'spark4', color:pal[4], to:pal[2], k:.75, gravity:-8, drag:1.2, spin:rand(-5, 5), fadeIn:.05, floor:.14});
        }
        sparks(x, .4, z, 12*big, {color:'#ffffff', to:pal[2], speed:[5, 11], up:[1, 4], size:[.06, .1], k:.9});
        smoke(x, .2, z, 5, {color:pal[0], cover:.35, radius:[r*.2, r*.7], size:[.7, 1.1], out:[1, 2.5], rise:[.2, .8]});
        flashScreen(pal[3], .05 + .04*big);
      }
      break;
    }
    case 'eruption': case 'judgment': {
      if (f.fissure) { fissureFrame(f, st, dt); break; }
      const remaining = strikePhase(f, .02);
      if (remaining > 0) break;
      const phase = clamp(-remaining/Math.max(.05, 1-p-remaining));
      if (!st.hit) {
        st.hit = true;
        flare(x, .8, z, Math.min(2.2, r*.6), FIRE, {sprite:'spark8', life:.22, k:.8});
        spawn({x, y:.135, z, size:r*1.9, end:r*2.1, sprite:'scorch', mode:'d', color:'#140a0a', cover:.55, life:1.6, fadeIn:.05, fade:.8, rot:Math.random()*TAU});
        embers(x, .3, z, 14 + r*4, {speed:[1, 4], up:[3, 7]});
        smoke(x, 1.6, z, 3 + r, {color:'#2d1f1f', cover:.38, radius:[0, r*.4], size:[.8, 1.2], rise:[1, 2]});
        flashScreen('#ffb46b', .04 + .02*r);
      }
      if (phase < .85) {
        const rate = Math.min(140, 50 + r*30)*budget*(1 - phase*.7);
        const n = Math.floor(st.carry = (st.carry || 0) + rate*dt); st.carry -= n;
        flames(x, z, n/Math.max(budget, .01), r, {size:[.38*Math.sqrt(r), .7*Math.sqrt(r)], rise:[3, 6.2]});
        if (Math.random() < dt*26) embers(x, .4, z, 1, {speed:[.5, 2], up:[3, 7]});
        if (Math.random() < dt*6) smoke(x, 2.2, z, 1, {color:'#2a1d1d', cover:.3, radius:[0, r*.4], size:[.7, 1], rise:[1, 2]});
      }
      break;
    }
    case 'arrowfall': {
      const count = f.evolved ? 7 : 5;
      st.prev ||= [];
      for (let j = 0; j < count; j++) {
        const t = (p*(f.duration || .72)/.24 + .25 + j*.025) % 1;
        const prev = st.prev[j];
        if (prev !== undefined && t < prev - .3) {
          const a = j*2.40, d = r*Math.sqrt((j+.5)/count), [tx, , tz] = point(x, 0, z, d, a);
          flare(tx, .5, tz, .8, pal, {life:.14, k:.7});
          sparks(tx, .3, tz, 6, {color:pal[4], to:pal[2], speed:[1.5, 4], up:[2, 4.5], size:[.06, .09]});
        }
        st.prev[j] = t;
      }
      break;
    }
    case 'aegis': break;
  }
}

function fissureFrame(f, st, dt) {
  const remaining = strikePhase(f, .25);
  if (remaining > 0) return;
  const lift = Math.sin(Math.PI*clamp(-remaining/(1-f.strikeAt/f.duration)));
  const a = f.angle || 0, fx = Math.sin(a), fz = Math.cos(a);
  if (!st.hit) {
    st.hit = true;
    const x = f.x, z = f.z;
    flare(x, .35, z, 1.45, FIRE, {sprite:'spark8',life:.12,k:.92});
    spawn({x, y:.135, z, size:2.4, end:2.6, sprite:'scorch', mode:'d', color:'#140a0a', cover:.6, life:1.8, fadeIn:.04, fade:.8, rot:a, aspect:1.3});
    for (let i = 0; i < 7*budget; i++) {
      const side = rand(-1, 1), speed = rand(1.5, 4);
      const along=rand(-.68,.68);
      spawn({x:x+fz*side*.31+fx*along, y:.21, z:z-fx*side*.31+fz*along,
        vx:fz*side*speed+rand(-1, 1), vy:rand(3.1, 6.1), vz:-fx*side*speed+rand(-1, 1),
        life:rand(.42, .70), size:rand(.18, .34), end:.10, sprite:'debris', color:'#7c5149', cover:.95, gravity:-18, drag:.6, floor:.15, spin:rand(-9, 9), fade:.4});
    }
    embers(x, .3, z, 20, {speed:[1, 3.5], up:[4, 8.5], gravity:-7});
    smoke(x, .2, z, 4, {color:'#5c4646', cover:.4, size:[.6, 1], out:[.8, 2], rise:[.4, 1.2]});
    flashScreen('#ffa25a', .05);
  }
  if (lift > .15) {
    const n = Math.floor(st.carry = (st.carry || 0) + 30*budget*dt); st.carry -= n;
    for (let i = 0; i < n; i++) {
      const u = rand(-1, 1)*1.1;
      embers(f.x + fx*u, .3, f.z + fz*u, 1, {speed:[.2, 1.2], up:[2, 5]});
    }
  }
}

function persistent(f, dt) {
  if (!(dt > 0)) return;
  const r = f.radius || 1;
  if (f.type === 'fire') {
    if (Math.random() < dt*(8 + r*6)*budget) flames(f.x, f.z, 1, r, {size:[.35, .6], rise:[1.6, 3], life:[.3, .5], spread:.85});
    if (Math.random() < dt*5) embers(f.x, .3, f.z, 1, {speed:[.2, 1], up:[2, 4]});
  } else if (f.type === 'frost' && Math.random() < dt*3) {
    motes(f.x, .2, f.z, 1, {color:'#e8fbff', radius:[0, r], rise:[.2, .6], sprite:'snow', size:[.18, .28], spin:1});
  } else if (f.type === 'shock' && Math.random() < dt*10) {
    const a = Math.random()*TAU, d = Math.random()*r;
    flare(f.x+Math.sin(a)*d, .3, f.z+Math.cos(a)*d, .6, VIOLET, {life:.08});
  }
}

// Projectiles -------------------------------------------------------------------
const shotPalette=f=>(f.type==='crescent'&&edenPalette(f))||awakenedPalette(f)||(f.art==='sword'?DAWN:
  f.side==='hero'&&!f.art&&f.type==='bolt'&&weaponLight[f.weapon]||lightPalette(f));
function trackShot(f, time, dt, reducedMotion) {
  let tr = trails.get(f.id);
  const y = shotHeight(f);
  if (!tr) {
    tr = {id:f.id, pts:[], start:[f.x, f.z]};
    trails.set(f.id, tr);
    const pal = shotPalette(f);
    if (!reducedMotion&&f.side !== 'enemy') spawn({x:f.x, y, z:f.z, size:f.type === 'crescent' ? 1.8 : .9, end:.4, sprite:'glow', color:pal[3], k:1.2, life:.12, fadeIn:.01});
  }
  Object.assign(tr, {x:f.x, y, z:f.z, type:f.type, color:f.color, side:f.side, radius:f.radius || .25,
    angle:f.angle || 0, evolved:f.evolved, water:f.water, needle:f.needle, fragment:f.fragment,
    weapon:f.weapon,charge:f.charge,art:f.art,imbueElement:f.imbueElement,reducedMotion,seen:time,
    awakened:f.awakened,riding:f.riding,lifeBlade:f.lifeBlade,returning:f.returning,
    bowFlight:f.bowFlight,hostVolley:f.hostVolley,wingBolt:f.wingBolt});
  const end = tr.pts[tr.pts.length-1];
  if (!end || Math.hypot(f.x-end[0], f.z-end[2]) > .1) { tr.pts.push([f.x, y, f.z, time]); if (tr.pts.length > 26) tr.pts.shift(); }
  if (!(dt > 0)||reducedMotion) return;
  const pal = shotPalette(tr), a = tr.angle, sx = Math.cos(a), sz = -Math.sin(a);
  if (f.side === 'enemy') {
    if (Math.random() < dt*12) motes(f.x, y-.1, f.z, 1, {color:RED[3], to:RED[2], radius:[0, .15], rise:[.1, .5], life:[.25, .4], size:[.12, .2]});
    return;
  }
  if (f.type === 'crescent') {
    const infused=Boolean(edenPalette(tr)),flaming=pal===EDEN_FIRE;
    const span = 2.1*tr.radius, rate = (26 + 40*tr.radius)*budget*(infused?(reducedMotion?.30:.74):1);
    const n = Math.floor(tr.carry = (tr.carry || 0) + rate*dt); tr.carry -= n;
    for (let i = 0; i < n; i++) {
      const u = rand(-1, 1), back = infused?(.28+.36*u*u):(1-u*u)*.25 - .55*u*u;
      spawn({x:f.x + sx*u*span - Math.sin(a)*back*tr.radius, y:y+rand(-.1, .15), z:f.z + sz*u*span - Math.cos(a)*back*tr.radius,
        vx:-Math.sin(a)*rand(.5, 2), vy:rand(infused?.10:-.2, infused?1.28:.8), vz:-Math.cos(a)*rand(.5, 2),
        life:infused?rand(.13,.26):rand(.25,.5),size:rand(.16,.32),end:.03,
        sprite:Math.random()<.55?(infused?(flaming?'flame':'shard'):'spark4'):'mote',
        color:pal[flaming?3:4],to:pal[flaming?1:2],k:infused?1.04:1.3,drag:2.5,spin:flaming?0:rand(-5,5)});
    }
  } else {
    const rate = (tr.art==='bow'?17:f.type==='arrow'?26:34)*budget;
    const n = Math.floor(tr.carry = (tr.carry || 0) + rate*dt); tr.carry -= n;
    for (let i = 0; i < n; i++) spawn({x:f.x+rand(-.08, .08), y:y+rand(-.08, .08), z:f.z+rand(-.08, .08), vx:rand(-.4, .4), vy:rand(-.1, .6), vz:rand(-.4, .4),
      life:rand(.2, .4), size:rand(.1, .2), end:.02, sprite:tr.art==='bow'?'drop':f.water?'dot':'mote',
      color:f.water?'#e6fbff':pal[4], to:pal[2], k:1.1, drag:2, gravity:f.water?-4:0});
    if (isFire(f) && Math.random() < dt*20) embers(f.x, y, f.z, 1, {speed:[.2, 1], up:[.5, 2]});
  }
}
// The final simulation tick can both launch and remove a projectile. Record
// the collision before sampling surviving shots, or a bounce takes a shortcut
// through the body and a stopped bolt explodes at its previous frame instead.
function sampleContact(f,time){
  if(resolvedShots.has(f)||!Number.isFinite(f.shotX)||!Number.isFinite(f.shotZ))return;
  resolvedShots.add(f);
  const at=Math.min(time,f.contactAt??time);
  const stop=f.shotEnd===true,bank=f.arrowMode==='bank';
  const x=stop&&!bank?(f.edgeX??f.shotX):f.shotX;
  const z=stop&&!bank?(f.edgeZ??f.shotZ):f.shotZ;
  const y=(stop&&!bank?f.height:f.shotY)??f.shotY??.96;
  let tr=trails.get(f.shotId);
  if(!tr){
    if(!Number.isFinite(f.shotFromX)||!Number.isFinite(f.shotFromZ))return;
    const dx=f.shotFromX-x,dz=f.shotFromZ-z,dist=Math.hypot(dx,dz);
    const speed=f.shotSpeed||22,k=Math.min(1,speed*.10/(dist||1));
    const start=[x+dx*k,z+dz*k];
    tr={id:f.shotId,start,pts:[],type:f.shotType||'arrow',color:f.shotColor||f.color,
      side:'hero',weapon:f.weapon,radius:.25,angle:f.angle||0,reducedMotion:quiet};
    if(dist>.025)tr.pts.push([start[0],y+((f.shotFromY??y)-y)*k,start[1],at-dist*k/speed]);
    trails.set(f.shotId,tr);
  }
  const prev=tr.pts.at(-1);
  if(!prev||Math.hypot(x-prev[0],y-prev[1],z-prev[2])>.001)tr.pts.push([x,y,z,at]);
  if(tr.pts.length>26)tr.pts.shift();
  Object.assign(tr,{x,y,z,seen:at});
  // The weapon's contact owns this burst. Never play the generic range-end
  // explosion on top of it, even in the first simulation frame at t=0.
  if(stop){tr.gone=at;tr.landed=true}
}

function finishShot(tr) {
  if(tr.reducedMotion||quiet)return;
  const pal = shotPalette(tr);
  if (tr.side === 'enemy') { flare(tr.x, tr.y, tr.z, .7, RED, {life:.12}); return; }
  if (tr.type === 'crescent') {
    if(edenPalette(tr)){
      flare(tr.x,tr.y,tr.z,.85+tr.radius*.91,pal,{sprite:'spark6',life:.14,k:.81});
      if(!tr.reducedMotion)sparks(tr.x,tr.y,tr.z,6,{sprite:pal===EDEN_FIRE?'mote':'shard',mode:'b',
        angle:tr.angle+Math.PI,spread:1.28,color:pal[3],to:pal[1],speed:[.7,2.4],up:[.23,1.65],
        gravity:-3,life:[.12,.27],size:[.10,.23],k:.91});
      return;
    }
    flare(tr.x, tr.y, tr.z, 1.2 + tr.radius*1.6, pal, {sprite:'spark8', life:.22});
    sparks(tr.x, tr.y, tr.z, 8 + tr.radius*10, {sprite:'spark4', mode:'b', color:pal[4], to:pal[2], speed:[1, 4], up:[0, 2.5], gravity:-3, life:[.3, .55], size:[.18, .32], spin:5});
  } else if(tr.art==='bow'||tr.type==='arrow'){
    sparks(tr.x,tr.y,tr.z,2,{sprite:'drop',mode:'b',color:pal[4],to:pal[2],speed:[.8,2.8],
      up:[1.1,2.4],size:[.09,.16],life:[.14,.28],k:.85});
  } else {
    flare(tr.x, tr.y, tr.z, .8 + tr.radius, pal, {life:.13});
    sparks(tr.x, tr.y, tr.z, 5, {color:pal[4], to:pal[2], speed:[1.5, 4], up:[.5, 2.5], size:[.05, .08]});
  }
}

// A dash is sampled after collision/slide resolution. Keep the most recent
// short section of the actual path. A rebound or a room change cannot draw
// a straight streak through a wall. No history in reduced motion.
const wake={hero:null,prior:null,path:[]};
function clearWake(){
  wake.hero=null;wake.prior=null;wake.path.length=0;
}
function traceWake(hero,time){
  if(!hero||quiet||!(hero.hp>0)||!Number.isFinite(hero.x+hero.z)){clearWake();return}
  if(wake.hero!==hero){clearWake();wake.hero=hero}
  const path=wake.path,p=wake.prior,active=hero.dash>0;
  if(p?.t===time)return;
  if(!p){wake.prior={x:hero.x,z:hero.z,t:time,active};return}
  const dx=hero.x-p.x,dz=hero.z-p.z,d=Math.hypot(dx,dz),dt=time-p.t;
  if(d>.35+dt*28||dt>.11||dt<0)path.length=0;
  else if((active||p.active)&&d>.012){
    const dxn=dx/d,dzn=dz/d,end=path.at(-1);
    if(!p.active||end&&end.dx*dxn+end.dz*dzn<-.24)path.length=0;
    if(!path.length)path.push({x:p.x,z:p.z,t:p.t,dx:dxn,dz:dzn,d:0});
    const tail=path.at(-1);
    if(tail.t===p.t){tail.dx=(tail.dx+dxn)/2;tail.dz=(tail.dz+dzn)/2}
    path.push({x:hero.x,z:hero.z,t:time,dx:dxn,dz:dzn,d:tail.d+d});
  }
  while(path.length>26||path.length&&time-path[0].t>.238)path.shift();
  p.t=time;p.active=active;p.x=hero.x;p.z=hero.z;
}

function drawWake(sb,hero){
  const path=wake.path;
  if(hero.reducedMotion||hero!==wake.hero||path.length<2)return;
  const start=path[0],end=path.at(-1),length=end.d-start.d;
  if(length<.12)return;
  const weapon=hero.mounted?null:hero.weapon,pal=hero.mounted?GOLD:heldPalette(hero);
  const full=budget>=.75,foot=hero.mounted?.62:.16;
  const span=hero.mounted?.72:.45;
  const accent=weapon==='bow'?'feather':weapon==='wand'?'petal':weapon==='scales'?'plumb':'shard';
  const fade=clamp(1-(last-end.t)/.175)*clamp(length/.89);
  if(fade<.025)return;
  const rows=[],stride=Math.max(1,Math.ceil((path.length-1)/(full?13:7)));
  for(let i=0;i<path.length-1;i+=stride)rows.push(path[i]);
  rows.push(end);
  for(const side of [-1,1]){
    const edge=[],inner=[],glint=[],soft=[];
    for(const p of rows){
      // Shape the existing two strips by distance along the resolved path.
      // Low detail uses the same silhouettes with fewer samples.
      const u=(p.d-start.d)/length,arc=Math.sin(u*Math.PI);
      let opening,height,width;
      switch(weapon){
        case 'sword': // crossing cuts
          opening=side*(.63-.94*u);height=.43+.30*u+arc*(.24+.15*side);width=arc*(.14+.16*u);break;
        case 'greatsword': // a broad, low wedge
          opening=side*(.72-.42*u+.12*arc);height=.48+.13*u+.14*arc;width=arc*(.33+.12*u);break;
        case 'bow': // swept flight feathers
          opening=side*(.55-.33*u+.31*arc);height=1.13-.44*u+.21*arc;width=arc*(.33-.14*u);break;
        case 'scales': // counterbalanced pans
          opening=side*(.48-.18*u);height=.78+side*.24*Math.sin(TAU*u);width=.22*arc;break;
        case 'wand': // petals rising around each other
          opening=side*.39*Math.cos(Math.PI*u);height=.67+.19*u+side*.30*arc;width=.18*arc;break;
        default:
          opening=span*side*(1.18-.71*u+.27*arc);height=foot+.29+.27*u+arc*(side>0?.23:.31);width=arc*(.24+u*.16);
      }
      edge.push([p.x+p.dz*opening,height,p.z-p.dx*opening]);
      inner.push([p.x+p.dz*(opening-side*width*.66),height-width,p.z-p.dx*(opening-side*width*.66)]);
      const light=fade*(.08+.92*u)*clamp((.238-last+p.t)*7);
      glint.push(lit(pal[3],light*.83));soft.push(lit(pal[2],light*.21));
    }
    sb.band(edge,inner,glint,'slash',soft);
    if(full&&rows.length>2){
      sb.ribbon(edge,hero.mounted?.071:.054,glint,'trail');
      const i=Math.floor(rows.length*.36);
      const p=rows[i];
      sb.billboard(...edge[i],.21,accent,
        lit(pal[3],fade*.77),Math.atan2(p.dx,p.dz)+side*.48,1.28);
    }
  }
  // A low, soft reflection leaves the threatened floor markings visible.
  sb.ribbon(rows.map(p=>[p.x,.14,p.z]),rows.map(p=>.08+.74*(p.d-start.d)/length),
    rows.map(p=>lit(pal[2],.19*fade*(p.d-start.d)/length)),'trail','flat');
}

// The clash stays at the avoided blow. These small mint feathers follow
// the escaping hero below the damage labels, even after leaving the rush.
function drawEvade(sb,hero,progress){
  const p=clamp(progress);
  if(p>=1||sb.limit-sb.n<2)return;
  const detail=!hero.reducedMotion&&budget>=.75&&sb.limit-sb.n>=6;
  const open=hero.reducedMotion?1:1-(1-clamp(p*2.65))**3;
  const fade=clamp((1-p)*2.4),mint=lit('#70ffe2',fade),tip=lit('#dbfff4',fade*.83);
  const span=(hero.mounted?.68:.46)+open*.24,y=(hero.mounted?1.25:.74)+open*.30;
  const right=sb.right;
  for(const side of [-1,1]){
    const x=hero.x+side*right[0]*span,z=hero.z+side*right[2]*span;
    sb.billboard(x,y,z,.37,'feather',mint,-.35-side*(.44+.31*open),1.43);
    if(detail){
      sb.billboard(x,y-.19,z,.26,'feather',mint,-.35-side*1.22,1.36);
      sb.billboard(x+side*right[0]*.18,y+.19,z+side*right[2]*.18,.26,'spark4',tip);
    }
  }
}

function heldPalette(hero){
  if(hero.weapon==='sword'&&hero.secret==='fourth-bell'&&!hero.mounted)return BELL;
  return weaponLight[hero.weapon]||GOLD;
}

function heroFx(hero, time, dt) {
  const pal = heldPalette(hero);
  const anchor = hero$.anchor;
  anchor.x = hero.x; anchor.z = hero.z; anchor.y = hero.mounted ? 1.7 : 1.0;
  const c = clamp(hero.charge);
  if (c > .04 && dt > 0 && !quiet) {
    const n = Math.floor(hero$.carry = (hero$.carry || 0) + (18 + 55*c)*budget*dt); hero$.carry -= n;
    for (let i = 0; i < n; i++) {
      const a = Math.random()*TAU, d = rand(1.3, 2.3);
      spawn({x:hero.x+Math.sin(a)*d, y:rand(.2, 1.9), z:hero.z+Math.cos(a)*d, vx:Math.cos(a)*1.5, vy:0, vz:-Math.sin(a)*1.5,
        life:rand(.35, .5), size:rand(.12, .22), end:.05, sprite:'mote', color:pal[4], to:pal[2], k:1.3, pull:anchor, drag:3.5, fadeIn:.3});
    }
  }
  const tier=heldTier(c);
  if (c < .04) hero$.tier = 0;
  else if (!quiet && tier > hero$.tier) {
    hero$.tier = tier;
    flare(hero.x, anchor.y, hero.z, .68 + tier*.31, pal, {sprite:tier === 3 ? 'spark8' : 'spark4', life:.22});
    motes(hero.x, .3, hero.z, 3 + tier*2, {color:pal[4], to:pal[2], radius:[.3, .9], rise:[2, 4]});
    ringWave(hero.x, hero.z, .6, 2.2 + tier*.45, pal[4], .30, 1.1 + tier*.2, 'ring', .2);
  }
  if (!quiet&&(hero.weapon==='sword'||hero.weapon==='greatsword')&&hero.attackStage==='strike'&&hero$.stage!=='strike'&&hero.strikeCharge>=2&&!hero.skillPose) {
    const a = hero.angle || 0, fx = Math.sin(a), fz = Math.cos(a), big = hero.strikeCharge === 3;
    sparks(hero.x+fx*.9, 1, hero.z+fz*.9, big ? 14 : 9, {angle:a,spread:1.3,color:pal[4],to:pal[2],speed:[6,13],up:[.5,3],size:[.07,.12]});
    flare(hero.x+fx*1.2,1.05,hero.z+fz*1.2,big?1.8:1.3,pal,{sprite:'flare',rot:0,k:.9});
  }
  hero$.stage = hero.attackStage;
  if (!quiet && hero.skillPose === 1 && hero.skillPose !== hero$.pose && hero.attackStage === 'gather') {
    motes(hero.x, .2, hero.z, 5, {color:pal[4], to:pal[2], radius:[.4, 1.1], rise:[2, 4], life:[.4, .7]});
  }
  hero$.pose = hero.attackStage === 'gather' || hero.attackStage === 'strike' ? hero.skillPose : 0;
  const aegis = hero.aegisUntil > time;
  if (aegis && !hero$.aegis && hero.utility?.kind!=='greatsword') {
    if (hero.weapon === 'greatsword') {
      ringWave(hero.x, hero.z, .3, 3.1, FIRE[2], .42, .74);
      motes(hero.x, .25, hero.z, 15, {color:FIRE[4], to:FIRE[2], radius:[.8, 1.25], rise:[1.6, 3.1], life:[.42, .68]});
    } else {
      ringWave(hero.x, hero.z, .4, 3, GOLD[3], .32, 1);
      sparks(hero.x, 1, hero.z, 10, {sprite:'spark4', mode:'b', color:GOLD[4], to:GOLD[2], speed:[1, 3], up:[1, 2.5], gravity:-2, size:[.2, .32], spin:4});
    }
  }
  hero$.aegis = aegis;
  if (aegis && dt > 0 && Math.random() < dt*18*budget) {
    const a = Math.random()*TAU;
    spawn({x:hero.x+Math.sin(a)*1.25, y:rand(.3, 1.9), z:hero.z+Math.cos(a)*1.25, vy:rand(.2, .7), life:rand(.4, .7), size:rand(.14, .24), end:.04,
      sprite:Math.random() < .4 ? 'spark4' : 'mote', color:GOLD[4], to:hero.weapon === 'greatsword' ? FIRE[2] : GOLD[2], k:1.2,
      swirl:{x:hero.x, z:hero.z, w:2.6}, spin:3});
  }
}

// Foes gather crimson light into the blow they are winding up, hounds trail
// smoke, wisps glimmer and leaders shed a slow dark mist.
const foeAnchors = new WeakMap();
function foeFx(a, dt) {
  const size = (a.modelScale || 1)*(a.boss ? 1.5 : 1), y = (a.role === 'wisp' ? .55 : 1.05)*size;
  const wind = clamp(a.windup);
  if (wind > .02) {
    let anchor = foeAnchors.get(a);
    if (!anchor) { anchor = {strength:14}; foeAnchors.set(a, anchor); }
    anchor.x = a.x; anchor.z = a.z; anchor.y = y;
    if (Math.random() < dt*(10 + 30*wind)*budget) {
      const ang = Math.random()*TAU, d = rand(1, 1.8)*size;
      spawn({x:a.x + Math.sin(ang)*d, y:y + rand(-.5, .8), z:a.z + Math.cos(ang)*d, vx:Math.cos(ang)*1.2, vz:-Math.sin(ang)*1.2,
        life:rand(.3, .45), size:rand(.1, .17), end:.04, sprite:'mote', color:DREAD[3], to:DREAD[2], k:.8, pull:anchor, drag:3.5, fadeIn:.3});
    }
  }
  if (a.role === 'shade' && a.move > .3 && Math.random() < dt*9*budget)
    smoke(a.x, .25, a.z, 1, {color:'#170d1e', cover:.45, radius:[0, .25], size:[.35, .55], rise:[.1, .5], out:[.1, .4], life:[.5, .8]});
  else if (a.role === 'wisp' && Math.random() < dt*10*budget)
    motes(a.x, .5, a.z, 1, {color:'#d8e6ff', to:'#7b8bd8', radius:[0, .2], rise:[.2, .8], size:[.1, .18], life:[.4, .7]});
  if (a.boss && Math.random() < dt*7*budget)
    smoke(a.x, .3, a.z, 1, {color:'#14070e', cover:.4, radius:[.3, 1*size], size:[.5, .9], rise:[.6, 1.4], out:[.1, .5], life:[.8, 1.2]});
}
// A cast has one short, readable silhouette above the floor. The shoulders
// open during the real windup, the central stroke lands at contact and the
// outline dissolves with recovery. No timers survive a cancel or room change.
function drawCalling(sb,hero){
  const slot=hero.skillPose,stage=hero.attackStage,pal=weaponLight[hero.weapon];
  if(!slot||!stage||!pal)return;
  const guard=slot===2,phase=clamp(hero.attackPhase),wind=stage==='gather',release=stage==='strike';
  const reduced=hero.reducedMotion,detail=!reduced&&budget>=.75;
  const open=wind?1-(1-phase)**2:1;
  const recoil=reduced?0:wind?0:release?.62*phase:.62+.38*phase;
  const k=(wind?.80*open:release?.80+.16*Math.sin(Math.PI*phase):.80*(1-phase)**1.6)*(reduced?.68:1);
  if(k<.025)return;
  const a=(hero.angle||0)+(hero.poseTurn||0),scale=hero.modelScale||1;
  const travel=guard?.12:.18+recoil*.63;
  const x=hero.x+Math.sin(a)*travel,z=hero.z+Math.cos(a)*travel;
  const y=(hero.y||0)+(hero.mounted?2.04:1.11)*scale;
  const size=(.86+.14*scale)*(reduced?1:.63+.37*open+.19*recoil);
  const R=sb.right,U=sb.up,F=sb.forward;
  // Keep the form readable from either diagonal. The open centre leaves the
  // character visible even when facing directly into the camera.
  const at=(w,h,depth=.14)=>[
    x+size*(R[0]*w+U[0]*h+F[0]*depth),
    y+size*(R[1]*w+U[1]*h+F[1]*depth),
    z+size*(R[2]*w+U[2]*h+F[2]*depth)
  ];
  const rim=lit(pal[2],1.04*k),hot=lit(pal[4],k),tip=lit(guard?'#f9e0a3':pal[3],k*.8);
  const ink=shade(pal[0],.74*k);
  const line=(path,width=.1)=>{
    const pts=path.map(p=>at(...p));
    if(detail)sb.ribbon(pts,width*1.10,ink,'groundStroke');
    sb.ribbon(pts,width,[rim,...Array(path.length-2).fill(hot),tip],'trail');
  };
  for(const s of [-1,1]){
    const width=.63+(guard?-.10:.28)*recoil;
    switch(hero.weapon){
      case 'sword': {
        // Two upright quillons fold into a guard or cleave outwards.
        const reach=width+.13,tilt=s*(guard?.28:.09+.64*recoil);
        const h=guard?-.26+recoil*.24:.18-.43*recoil;
        line([[s*reach-.22*tilt,h-.26],[s*reach,h],[s*reach+tilt,h+1.02]],.13);
        sb.billboard(...at(s*reach+tilt*.48,h+.49),.42,'shard',rim,-Math.atan(tilt),2.63);
        line([[s*reach-.21,h+.08*tilt],[s*reach+.21,h-.08*tilt]],.108);
        sb.billboard(...at(s*reach,h),.31,'spark4',hot,tilt);
        if(detail)sb.billboard(...at(s*(reach+.16)+tilt*.65,h+.58),.30,'shard',rim,-tilt,1.46);
        break;
      }
      case 'greatsword': {
        // Solid kiln plates split at the glowing seam and descend in order.
        for(let i=0;i<(detail?3:2);i++){
          const u=i*.265,h=.35-u+(guard?.22*recoil:-.56*clamp(recoil*1.6-u));
          const center=at(s*(width+u),h);
          const rot=-s*(.07+u*.85);
          sb.billboard(...center,.78-u*.48,'shard',ink,rot,1.52);
          sb.billboard(...center,.57-u*.48,'shard',i?rim:tip,rot,1.67);
        }
        line([[s*(width-.18),.32],[s*(width-.13),-.20],[s*(width+.27),-.49]],.113);
        break;
      }
      case 'bow': {
        const sweep=guard?-.29+.22*recoil:.10+.35*recoil;
        const center=.83+.30*recoil;
        const pos=at(s*center,.27+sweep*.4,-.07);
        const span=.91*size,rise=size*sweep;
        // The origin utility already opens two wide wings on release.
        // Fold this smaller pair away as that effect takes over.
        const fold=guard&&hero.utility?.kind==='bow'?1-clamp(recoil*2.2):1;
        if(fold>0)sb.plane(...pos,
          s*R[0]*span+U[0]*rise,s*R[1]*span+U[1]*rise,s*R[2]*span+U[2]*rise,
          U[0]*size,U[1]*size,U[2]*size,'eagleWing',lit(pal[2],k*fold));
        line([[s*(center-.57),.14],[s*(center-.29),.39],[s*center,.49+sweep*.44],
          [s*(center+.29),.48+sweep*.84],[s*(center+.66),.42+sweep*1.27]],.085);
        if(detail)for(let j=0;j<3;j++)
          sb.billboard(...at(s*(center-.13+j*.24),.20+j*.12+sweep*.55),.20,'shard',tip,-s*(.27+j*.13),1.68);
        break;
      }
      case 'scales': {
        // Uneven pans settle level at judgment, then the chains rebound.
        const tilt=reduced?0:(wind?.38*(1-open):-.12*Math.sin(recoil*Math.PI));
        const h=.46+s*tilt,w=width+.20;
        line([[0,.44,-.42],[s*w,h]],.117);
        line([[s*w-.24,h-.60],[s*w,h],[s*w+.24,h-.60]],.061);
        line([[s*w-.29,h-.59],[s*w,h-.74],[s*w+.29,h-.59]],.106);
        sb.billboard(...at(s*w,h-.46),.48,'plumb',guard?rim:hot);
        if(detail)sb.billboard(...at(s*w,h),.27,'spark4',tip);
        break;
      }
      case 'wand': {
        // Two olive branches grow from the same point. Buds open last.
        const w=width+.16;
        line([[s*.21,-.42],[s*w,-.22],[s*(w+.13),.21],[s*w,.70]],.10);
        const count=detail?5:3;
        for(let i=0;i<count;i++){
          const u=i/(count-1),out=i%2?1:-1;
          const rise=-.20+u*.71,spread=w+.13*Math.sin(u*Math.PI)+out*.124;
          sb.billboard(...at(s*spread,rise),.31*clamp(open*2-u),'petal',out===1?tip:rim,-s*out*.85,1.21);
        }
        sb.billboard(...at(s*w,.71),.61,'wardBloom',guard?hot:tip,guard?.6:0);
        if(detail)sb.billboard(...at(s*w,.71),.75,'glow',lit(pal[2],.37*k));
        break;
      }
    }
  }
}

// Read the committed attack, even if a second boss beat has already begun.
// No extra circles on the floor. The persistent lane and range markers
// still come exclusively from the simulation's actual collision shapes.
function drawFoeBlow(sb,a,reduced,detail){
  const boss=!!a.boss,age=clamp(1-(a.swingTime||0)/.26);
  const dash=a.rushTime>0,wind=clamp(a.windup);
  const release=dash||age<.79;
  if(!release&&wind<.48)return;
  const attack=release?a.releasedBeat??a.pattern:a.cast?.beat?.kind??a.pattern;
  if(!attack||attack==='refuge'||attack==='summon'||attack==='guard'||attack==='ripple')return;
  const body=a.profile?.visual||a.role;
  const low=body==='shade'||body==='wisp';
  const scale=(a.modelScale||1)*(boss?1.25:1);
  const yaw=attack==='turningBlade'?a.angle||0:(release?a.releasedAim:null)??a.aim??a.angle??0;
  const X=Math.sin(yaw),Z=Math.cos(yaw);
  const at=(side,h,d)=>[a.x+(side*Z+X*d)*scale,(a.y||0)+h*scale,a.z+(d*Z-side*X)*scale];
  const arc=attack==='swing'||attack==='turningBlade';
  const k=dash?.83:release?(1-age/.79)**1.7:clamp((wind-.48)/.52)**1.45;
  const core=lit('#ffdfae',k),rim=lit('#ff654c',.92*k),thin=lit('#c92440',.42*k);
  const h=low?.56:1.12;
  const side=((release?a.releasedCombo:null)??a.combo)===2?-1:1;
  const anchor=at(arc?side*(release?.47:-.53):0,h+(arc&&!release?.32:0),arc?.35:.66);
  if(reduced||!detail){
    sb.billboard(...anchor,.58*scale,'spark4',rim);
    return;
  }
  if(dash){
    for(const s of [-1,1]){
      const pts=[at(s*.68,h*.45,-1.43),at(s*.56,h*.76,-.35),at(s*.32,h*.72,.45)];
      sb.ribbon(pts,[.018,.13,.047],[thin,rim,core],'trail');
    }
  }else if(arc){
    // Travel through centre at the contact beat. The weapon's outer
    // contour is drawn by slashBand, this short stroke stays near the hand.
    const press=release?1:clamp(1-(a.windLeft??(1-wind)) / (boss?.17:.12));
    const head=release?.5+.50*(1-(1-clamp(age*.26/.084))**2):.50*press;
    const start=Math.max(0,head-.31);
    const path=[];
    for(let i=0;i<=4;i++){
      const theta=(start+(head-start)*i*.25-.5)*2.21;
      path.push(at(side*Math.sin(theta)*.88,h-.25*theta,.86*Math.cos(theta)));
    }
    sb.ribbon(path,[.012,.052,.11,.13,.045],[thin,rim,rim,core,core],'trail');
    sb.billboard(...path[4],.46*scale,'spark4',core);
  }else if(attack==='rain'||attack==='shatter'||attack==='circle'){
    const size=(release?.86+.69*age:.44+.37*wind)*scale;
    sb.billboard(...at(0,h+.53,.08),size,'hex',rim);
    sb.billboard(...at(0,h+.53,.08),size*.82,'spark6',core);
  }else{
    // Aim glints collect behind the muzzle and follow the actual bolt.
    const u=release?clamp(age*2.4):0;
    const mid=at(0,h,.57+u*.61);
    sb.axial(...mid,X,0,Z,(.26+u*.33)*scale,.12*scale,'lens',core,rim);
    sb.billboard(...mid,.58*scale,'spark4',rim);
  }
}

function drawFoes(sb, actors, t, inView, reduced) {
  let detailed=budget>=.75?6:2;
  for (const a of actors || []) {
    if (a.ally || a.role === 'hero' || !(a.hp > 0)) continue;
    const size = (a.modelScale || 1)*(a.boss ? 1.5 : 1), wind = clamp(a.windup);
    if(inView&&!inView(a.x,a.z,Math.max(1.1,size*1.6),size))continue;
    if (a.role === 'wisp') sb.billboard(a.x, .5, a.z, 1.1, 'glow', lit('#8f9fe8', reduced?.3:.3 + .1*Math.sin(t*6 + (a.id || 0))));
    if(wind>.48||a.rushTime>0||a.swingTime>0)
      drawFoeBlow(sb,a,reduced,a.boss||detailed-- > 0);
    if (wind <= .02) continue;
    const y = (a.role === 'wisp' ? .55 : 1.05)*size, beat = reduced?.8:.79+.16*Math.sin(t*13);
    sb.billboard(a.x, y, a.z, (.6 + .9*wind)*size, 'glow', lit('#c8243a', (.1 + .3*wind)*beat));
    // The last instant before the strike flashes like a drawn blade.
    if (!reduced&&wind > .82) sb.billboard(a.x, y + .25*size, a.z, (1 + .7*(wind - .82)/.18)*size, 'spark4', lit(DREAD[3], .6*(wind - .82)/.18), t*2);
  }
}
export function stepFx(fx, time, hero, actors = [], quality = 1) {
  if(!quiet&&hero?.reducedMotion){clearParticles();trails.clear()}
  quiet=!!hero?.reducedMotion;
  budget = quality; impacts = 0; currentCut=null;
  if(quiet)flash[3]=0;
  let bursts=0;
  if (last === null || time < last - 1e-6 || time - last > 2) {
    clearWake(); clearParticles(); trails.clear(); resolvedShots=new WeakSet(); bladePose=null; edenPose=null; last = time;
    hero$.tier = 0; hero$.stage = null; hero$.aegis = false; hero$.pose = 0;
  }
  const dt = Math.min(.1, Math.max(0, time - last)); last = time;
  const live = new Set(),events=Array.isArray(fx)?fx:[];
  for(const f of events){
    if(f.type==='impact'&&f.shotId!=null&&f.side==='hero')sampleContact(f,time);
  }
  for (const f of events) {
    if (!Number.isFinite(f.x) || !Number.isFinite(f.z) || f.interruptible) continue;
    if (f.kit) {
      // The contact itself is drawn by hit-vfx. Keep the extra particles light
      // where many hits and awakenings overlap, especially on the three echoes.
      const hit=typeof f.kit==='string'&&f.kit.startsWith('hit');
      if(hit&&quiet)continue;
      const scale=hit?(bursts++<3?(f.kit==='hitPierce'?.14:f.kit==='hitLook'?.33:.39):.10):f.secret==='fourth-bell'?.24:1;
      stepSkillFx(f,dt,time,budget*scale*(quiet?.32:1));
      continue;
    }
    if (f.shot) { live.add(f.id); trackShot(f, time, dt, hero?.reducedMotion); continue; }
    if (f.persistent) { persistent(f, dt); continue; }
    if(f.type==='slash'&&primaryBlade(f))currentCut=f;
    let st = memory.get(f);
    if (!st) { st = {age:0}; memory.set(f, st); begin(f); }
    if (dt > 0) frame(f, st, dt);
  }
  for (const [id, tr] of trails) {
    if (live.has(id)) continue;
    if (tr.gone==null) { tr.gone = time; finishShot(tr); }
    if (time - tr.gone > .22) trails.delete(id);
  }
  traceWake(hero,time);
  if (hero) heroFx(hero, time, dt);
  if (dt > 0) for (const a of actors) {
    if (!(a.hp > 0) || a === hero) continue;
    if (a.ally) {
      if (Math.random() < dt*12*budget) motes(a.x, .7, a.z, 1, {color:CYAN[4], to:CYAN[2], radius:[0, .3], rise:[.4, 1.2], size:[.12, .2], life:[.4, .7]});
      continue;
    }
    if(!quiet)foeFx(a, dt);
  }
  flash[3] *= Math.exp(-dt*9);
  stepParticles(dt);
}

// Drawing ---------------------------------------------------------------------
function slashPoint(f, q, u, radius, dy = 0) {
  const origin = (f.angle || 0) - q.direction*q.sweep*.5;
  if(!q.hero)return enemySlashPoint(f,q,u,radius,dy);
  const spin = (f.sweep || 0) >= 6;
  const strong = q.hero && (f.skill || q.charge || f.dash);
  const rise = spin ? .62 + .32*Math.sin(u*Math.PI*2 + .6) + .1*u :
    q.height + .76*u + (strong ? 1.26 : .16)*Math.sin(u*Math.PI) + (f.combo === 3 ? .92*u*u : 0);
  const scale = q.hero ? (f.modelScale || 1) : 1;
  return point(f.x, (rise + dy)*scale + (spin && f.mounted ? .9 : 0), f.z, radius, origin + q.direction*q.sweep*u);
}
function bladeReleaseGlint(sb,q,pal){
  if(bladePose?.time!==last||q.p>=.16)return;
  const {guard,axis,length}=bladePose,force=q.charge/3,streak=1-q.p/.16;
  sb.axial(guard[0]+axis[0]*.5,guard[1]+axis[1]*.5+.015,guard[2]+axis[2]*.5,
    axis[0],axis[1],axis[2],length*.52,.042+.02*force,'trail',
    lit(pal[4],streak*(.42+.15*force)),lit(pal[3],streak*.20));
}

function edenCut(sb,f,q,reducedMotion){
  const frost=f.imbueElement==='frost',finisher=f.imbueFinale===true;
  const pal=frost?EDEN_FROST:EDEN_FIRE,head=f.contactInstant?1:q.head;
  const fade=(1-clamp((q.p-(finisher?.34:.25))/(finisher?.45:.37)))**1.48;
  if(fade<.016||!(f.radius>0)||!(q.sweep>0))return;
  const angle=u=>(f.angle||0)+q.direction*q.sweep*(u-.5);
  const height=u=>(f.finisher?2.15-1.61*u**1.06:.80+.24*Math.sin(u*Math.PI)+.13*u)*(f.modelScale||1);
  const innerSpan=Math.min(f.radius*.26,finisher?1.08:.63);
  const steps=Math.max(5,Math.ceil(q.sweep*head/(budget<.75?.255:.19)));
  const edge=[],inner=[],edgeColors=[],innerColors=[];
  for(let i=0;i<=steps;i++){
    const u=i/steps,path=u*head,a=angle(path),y=height(path);
    const taper=Math.sin(u*Math.PI)**.59;
    edge.push(point(f.x,y,f.z,f.radius,a));
    inner.push(point(f.x,y-.21*taper,f.z,f.radius-innerSpan*(.09+.91*taper),a));
    const bright=fade*(finisher?1.05:.86)*(.38+.62*taper);
    edgeColors.push(lit(pal[3],bright));
    innerColors.push(lit(pal[2],bright*(frost?.62:.94)));
  }
  sb.band(edge,inner,edgeColors,'slash',innerColors);

  // The latest part of the cut carries an upright wake inside the contact edge.
  const wakeEnd=head*.975,wakeStart=Math.max(0,wakeEnd-(finisher?.51:.49));
  const wakeSteps=Math.max(6,Math.ceil(q.sweep*(wakeEnd-wakeStart)/.16));
  const energy=fade*(1-.52*clamp((q.p-.33)/.29))*(reducedMotion?.71:1);
  const base=[],rise=[],basePaint=[],topPaint=[];
  const waveHeight=(frost?(finisher?.63:.38):(finisher?1.38:.83))*(reducedMotion?.65:1);
  for(let i=0;i<=wakeSteps;i++){
    const u=i/wakeSteps,path=wakeStart+(wakeEnd-wakeStart)*u;
    const a=angle(path),y=height(path),envelope=Math.sin(Math.PI*u)**.74;
    const ridge=frost?1-Math.abs(2*((u*(finisher?5:3))%1)-1)
      :(.5+.5*Math.cos(u*(finisher?22:14)))**1.65;
    const heel=f.radius-innerSpan*(.40+.14*(1-envelope));
    const lean=(wakeEnd-wakeStart)*.094*envelope;
    base.push(point(f.x,y-.14,f.z,heel,a));
    rise.push(point(f.x,y+waveHeight*envelope*(.14+.86*ridge),f.z,heel-innerSpan*.24,angle(path-lean)));
    basePaint.push(shade(pal[2],energy*envelope*(frost?.28:.62)));
    topPaint.push(lit(pal[frost?3:1],energy*envelope*(.19+.82*ridge)));
  }
  sb.band(base,rise,basePaint,'zone',topPaint);

  if(!reducedMotion&&energy>.25){
    const count=finisher?(budget<.75?3:4):2;
    for(let i=1;i<=count;i++){
      const at=Math.round(wakeSteps*i/(count+1));
      const path=wakeStart+(wakeEnd-wakeStart)*at/wakeSteps,a=angle(path);
      const [x,y,z]=base[at],dx=Math.cos(a)*q.direction,dz=-Math.sin(a)*q.direction;
      const edgeGap=Math.min(path,head-path)*q.sweep;
      const halfW=Math.min((frost?.29:.64)*(finisher?1:.75),innerSpan*.62,f.radius*edgeGap*.37);
      const halfH=waveHeight*(.48+.18*(i%2)),lean=halfW*(frost?.50:.88);
      sb.plane(x,y+halfH*.79,z,dx*halfW,0,dz*halfW,-dx*lean,halfH,-dz*lean,
        frost?'shard':'flame',lit(pal[frost?3:2],energy*(frost?.82:1.02)));
    }
  }
  bladeReleaseGlint(sb,q,pal);
}

// A narrow reflection connects the physical blade to its cutting edge at
// contact. Keep it on this swing for a beat, even during a hit stop.
function bladeReflection(sb,f){
  if(f.sweepId==null||f.sweepId!==currentCut?.sweepId||!Number.isFinite(f.edgeAngle))return;
  const pose=memory.get(currentCut)?.poses?.at(-1);
  if(!pose||pose.time!==last)return;
  const {guard,axis,length}=pose;
  const fade=1-clamp(f.progress*(f.duration||.32)/.055);
  if(!fade)return;
  const {x,y,z}=impactPoint(f),point=[x,y,z];
  const t=clamp(axis.reduce((n,v,i)=>n+v*(point[i]-guard[i]),0)/(length*length));
  const base=guard.map((v,i)=>v+t*axis[i]);
  const gap=Math.hypot(x-base[0],y-base[1],z-base[2]);
  // Ignore an already touching blade or a pose from a different direction.
  if(gap<.12||gap>(f.weapon==='greatsword'?1.56:1.22))return;
  const mid=base.map((v,i)=>v*.34+point[i]*.66),color=impactTint(f);
  sb.ribbon([base,mid,point],[.018,.14*fade,.047],
    [lit(color,.47*fade),lit(color,1.23*fade),lit('#fffde5',1.81*fade)],'trail');
}

// A short translucent strip follows the actual 3D edge. Equal-time tip
// samples interpolate around the moving guard, so a low frame rate cannot
// make the raised blade cut a straight chord through the hero's body.
function bladeTrace(sb,f,pal){
  const poses=memory.get(f)?.poses;
  if(quiet||!poses||poses.length<2)return;
  const end=poses.at(-1),life=f.weapon==='greatsword'?.090:.072;
  if(last-end.time>=life)return;
  const tip=[],heel=[],outer=[],inner=[];
  const sample=(a,b,u)=>{
    const energy=clamp(1-(last-a.time-(b.time-a.time)*u)/life);
    const l=a.length+(b.length-a.length)*u;
    const axis=a.axis.map((v,j)=>v+(b.axis[j]-v)*u);
    const k=l/Math.max(.15,Math.hypot(...axis));
    const width=(f.finisher?.52:.36)*energy**.65;
    const edge=a.guard.map((v,j)=>v+(b.guard[j]-v)*u+axis[j]*k);
    tip.push(edge);
    heel.push(edge.map((v,j)=>v-axis[j]*k*width));
    outer.push(lit(pal[4],energy*.90));
    inner.push(lit(pal[2],energy*.16));
  };
  for(let i=1;i<poses.length;i++){
    const a=poses[i-1],b=poses[i];
    if(last-b.time>life)continue;
    if(!tip.length)sample(a,b,0);
    const steps=budget<.75?1:Math.min(4,Math.ceil((b.time-a.time)*90));
    for(let j=1;j<=steps;j++)sample(a,b,j/steps);
  }
  sb.band(tip,heel,outer,'slash',inner);
  if(end.time===last){
    sb.billboard(...tip.at(-1),f.finisher?.42:.24,'spark4',lit(pal[4],.92),f.angle);
  }
}

// The secret's two cold cuts tilt in opposite directions. The final, gold
// stroke levels out and leaves a bell above the target as the sound dies.
function bellSweep(sb,f,reduced){
  const p=clamp(f.progress),final=lightPalette(f)===GOLD;
  const pal=final?GOLD:BELL,dir=f.direction||1;
  const fade=(1-p)**1.45,reach=f.radius,theta=f.angle||0;
  const front=reduced?1:.24+.76*(1-(1-clamp(p*1.95))**2);
  const tail=Math.max(0,front-(final?.97:.71))+.19*p;
  const spiral=[],inner=[],hot=[],soft=[];
  const n=reduced||budget<.75?15:24;
  for(let i=0;i<=n;i++){
    const t=i/n,u=tail+(front-tail)*t;
    const a=theta+dir*(u-.5)*TAU;
    const h=final?.64+.16*Math.sin(a*2):1+dir*.59*Math.sin(a-theta+.55);
    const swell=Math.sin(Math.PI*t)**.65;
    const width=(final?.57:.39)*swell*(1-.46*p);
    const r=reach*(.94+.06*u);
    spiral.push(point(f.x,h,f.z,r,a));
    inner.push(point(f.x,h-width*.5,f.z,r-width,a));
    hot.push(lit(final?'#ffb449':pal[3],fade*(.5+.87*swell)));
    soft.push(lit(pal[2],fade*.6*swell));
  }
  if(!reduced&&fade>.08){
    if(final||budget>=.75)sb.ribbon(spiral,final?.16:.117,shade(pal[0],.87*fade),'groundStroke');
    sb.ribbon(spiral,final?.091:.072,hot,'groundStroke');
  }
  sb.band(spiral,inner,hot,'slash',soft);
  if(!reduced)sb.billboard(...spiral[n],.39,'spark4',lit(pal[4],fade*1.15),theta);
  if(!final)return;
  sb.decal(f.x,.185,f.z,reach*(reduced?1.96:1.1+.94*(1-(1-p)**3)),'halo',lit(pal[3],fade*.92));
  const R=sb.right,U=sb.up;
  // Leave the central lane free for the lightning awakening and damage text.
  const y=1.76+(reduced?0:p*.24),light=lit('#ffd77c',(1-p*p)*1.34);
  // Swing once around the crown and let the clapper lag behind. The pivot
  // sits to one side of the strike so the silhouette clears the hit readout.
  const swing=reduced?0:.49*Math.sin(p*TAU*1.25)*(1-p)**1.25;
  const c=Math.cos(swing),s=Math.sin(swing);
  const pos=(x,h)=>{
    const dx=1.36+x*c-(h-.4)*s,dy=.4+x*s+(h-.4)*c;
    return [f.x+dx*R[0]+dy*U[0],y+dx*R[1]+dy*U[1],f.z+dx*R[2]+dy*U[2]];
  };
  const bell=[[-.42,-.24],[-.30,-.06],[-.26,.20],[-.17,.34],[0,.4],
    [.17,.34],[.26,.20],[.30,-.06],[.42,-.24],[0,-.28],[-.42,-.24]].map(([x,h])=>pos(x,h));
  sb.billboard(...pos(0,.04),1.6,'glow',shade(pal[0],.74*(1-p*p)));
  sb.ribbon(bell,.19,shade('#362035',.92*(1-p*p)),'groundStroke');
  sb.ribbon(bell,.086,light,'groundStroke');
  sb.billboard(...pos(-swing*.31,-.37),.29,'orb',light);
  sb.billboard(...pos(0,.47),.21,'ring',light);
  if(!reduced&&p<.76)for(const side of [-1,1]){
    const ring=.43+.58*(1-(1-p)**3);
    sb.ribbon([pos(side*ring,.23),pos(side*(ring+.08),.04),pos(side*ring,-.17)],
      [.017,.125,.017],lit(pal[3],1.32*(1-p/.76)),'groundStroke');
  }
}

function swordRibbon(sb,f,pal,reducedMotion){
  if(!reducedMotion)bladeTrace(sb,f,edenPalette(f)||pal);
  const q=strokeShape(f),force=q.charge/3;
  if(f.imbueElement==='fire'||f.imbueElement==='frost')return edenCut(sb,f,q,reducedMotion);
  const finisher=f.finisher===true;
  const edge=pal[finisher||force>.3?4:3];
  const head=f.contactInstant?1:q.head;
  const fade=(1-clamp((q.p-.36)/(finisher?.49:.61)))**(force>.3?1.26:1.36);
  if(fade<.016||!(f.radius>0)||!(q.sweep>0))return;
  const heavy=f.weapon==='greatsword';
  const layered=(q.charge>=2||q.sweep>=5.75)&&!reducedMotion;
  const tail=clamp((q.p-.20)*1.22)*head;
  const steps=Math.max(5,Math.ceil(q.sweep*(head-tail)/(budget<.75?.245:.174)));
  const heading=f.angle||0,entry=heading-q.direction*q.sweep*.5;
  const modelScale=f.modelScale||1;
  const h=(f.mounted?1.91:.81)*modelScale;
  const width=(heavy?.81:.59)+force*.52+(f.dash?.14:0)+(finisher?.22:0);
  const rim=[],cuts=[],vein=[],detail=budget>=.75&&!reducedMotion;
  const outer=[],inner=[],hot=[],body=[],hem=[],pleat=[],gloss=[];
  for(let i=0;i<=steps;i++){
    const u=i/steps,path=tail+(head-tail)*u,a=entry+q.direction*q.sweep*path;
    // The outer line shares the exact contact radius and swept angle. All
    // lift and billow is vertical or inward, even for a complete turn.
    const taper=Math.sin(Math.PI*u)**.56*(.56+.60*u);
    const twist=reducedMotion?0:Math.sin(a*2-q.p*9)*force;
    const w=Math.min(f.radius*.33,width*(.015+.985*taper)*(.92+.10*twist)*(1-.50*tail));
    // The third cut falls from over the shoulder through the same contact arc.
    // Distance along the full arc keeps the top anchored as the cut travels.
    const rise=finisher
      ?(2.23-1.68*path**1.06)*modelScale
      :h+.24*taper+.09*Math.sin(a-heading)+.19*twist*taper;
    const slope=.047+(finisher?.25:layered?.21+.11*twist:.062)*taper;
    outer.push(point(f.x,rise,f.z,f.radius,a));
    inner.push(point(f.x,rise-slope,f.z,f.radius-w,a));
    if(detail){
      // The return edge sweeps upward. Set the inner bevel back from the
      // true contact curve so the whole blade reads at a grazing angle.
      const notch=heavy?.09*(1+Math.sin(path*37)):.045;
      const drift=(heavy?.12:.19)*q.direction*Math.sin(Math.PI*u);
      rim.push(point(f.x,rise-slope*.18+drift,f.z,f.radius-w*(.59+notch),a));
      cuts.push(point(f.x,rise-slope*.74+drift*.51,f.z,f.radius-w*(.97+notch),a));
      vein.push(lit(pal[heavy?2:3],fade*taper*(.29+.26*u)));
    }
    const strike=finisher?.12+.20*taper*clamp((path-.36)/.32)*(1-clamp((q.p-.33)/.30)):0;
    const brightness=fade*(1.18+.13*force+.08*Number(heavy)+strike)*(.23+.77*taper)*(.60+.55*u);
    hot.push(lit(edge,brightness));
    body.push(lit(pal[2],brightness*(layered?.76:.84)));
    if(layered&&detail){
      // A single raised fold turns through the inside of the same crescent.
      const fold=.49+.13*twist;
      hem.push(point(f.x,rise-slope*.42+.10*taper,f.z,f.radius-w*fold,a));
      pleat.push(point(f.x,rise-slope*.80,f.z,f.radius-w*(fold+.27),a));
      gloss.push(lit(pal[2],fade*taper*(.27+.08*twist)));
    }
  }
  // A dark underside keeps even a full, fast turn readable against pale
  // floors. On the mobile path replace the second fold with this inlay.
  if(budget>=.75||layered)sb.band(outer,inner,shade(pal[0],.65*fade),'groundStroke');
  if(detail){
    sb.band(rim,cuts,vein,'slash');
    sb.ribbon(outer,(heavy?.078:.054)+force*.035,hot,'trail');
    const splinters=heavy||finisher?5:2;
    for(let i=0;i<splinters;i++){
      const u=(i+.72)/splinters,index=Math.round(steps*u);
      const a=entry+q.direction*q.sweep*(tail+(head-tail)*u);
      const light=clamp((.68-q.p)*2.7)*(.69+.15*(i%3));
      if(light>.03)sb.billboard(...cuts[index],heavy?.24:.18,heavy?'shard':'spark4',lit(pal[3],light),a,1.24);
    }
  }
  if(!detail&&!reducedMotion)sb.ribbon(outer,heavy?.075:.054,hot,'trail');
  sb.band(outer,inner,hot,'slash',body);
  if(f.awakened||f.mounted)drawAwakenedEdge(sb,f,outer,inner,fade,detail);
  if(!reducedMotion&&q.p<.46){
    const a=entry+q.direction*q.sweep*head;
    sb.billboard(...outer[steps],heavy?1.70:1.40,'glow',lit(pal[2],.92*fade));
    sb.axial(...outer[steps],Math.cos(a)*q.direction,finisher?-.26:.08,-Math.sin(a)*q.direction,
      .43+force*.44,.074+.028*force,'streak',lit(pal[4],clamp((.46-q.p)*8)),lit(pal[2],.15));
  }
  if(layered&&detail)sb.band(hem,pleat,gloss,'trail');
  if(layered&&fade>.12){
    if(pal===BELL)sb.ribbon(outer,.092,lit('#3dbded',fade*1.22),'groundStroke');
    // The strongest strokes leave two short, tapered glints. Their tips
    // follow the same radius as the blade, without promising more reach.
    for(const u of [.44,.86]){
      const i=Math.round(u*steps);
      const a=inner[i-2],b=outer[i];
      const facet=outer[i-1].map((v,j)=>v*.68+inner[i-1][j]*.32);
      sb.ribbon([a,facet,b],[.015,.154,.024],[lit(pal[2],.22*fade),lit(pal[4],1.19*fade),lit(pal[3],fade)],'groundStroke');
      sb.billboard(...b,heavy?.54:.48,heavy?'shard':'spark4',lit(pal[4],fade*1.28),heading+q.sweep*u);
    }
  }
  bladeReleaseGlint(sb,q,pal);
}
function slashBand(sb, f) {
  const q = strokeShape(f), pal = lightPalette(f);
  if (q.head <= q.tail) return;
  const spin = (f.sweep || 0) >= 6, enemy = !q.hero;
  const strong=Boolean(f.skill||q.charge||f.dash),light=lightBladeSwing(f);
  const tail=f.contactInstant?q.tail:spin?Math.max(q.tail,q.head-.55):light?Math.max(q.tail,q.head-.43):q.tail;
  const section=q.head-tail;
  if (section <= .002) return;
  const steps = light ? 14 : spin ? 30 : 20;
  const fade = Math.pow(1 - q.p, light ? 1.35 : enemy ? 1 : .7)*(enemy ? .8 : 1);
  const power = (light ? .56 : spin ? .95 : .8) + q.charge*.12 + (f.dash ? .15 : 0);
  const reach = q.reach*(f.blade||enemy ? 1 : 1.02);
  const wide = Math.min(reach*.45, (.4 + q.weight*.55 + q.charge*.2)*(light ? .62 : spin ? 1.25 : 1));
  const outer = [], inner = [], edge = [], edgeIn = [], glow = [], hot = [], dim = [];
  for (let i = 0; i <= steps; i++) {
    const u = tail + section*i/steps, s = i/steps;
    const swell = Math.pow(Math.sin(Math.min(1, s*1.08)*Math.PI*.5 + .02), .7);
    const w = wide*(.35 + .65*swell);
    outer.push(slashPoint(f, q, u, reach + .06));
    inner.push(slashPoint(f, q, u, Math.max(.15, reach - w), -.08*w));
    edge.push(slashPoint(f, q, u, reach + .1, .02));
    edgeIn.push(slashPoint(f, q, u, reach - (light?.10:.16) - (light?.065:.1)*swell, 0));
    // Instant sweeps damage their entire sector in one tick. The base
    // illumination must also span that sector on the first visible frame.
    const env = (f.contactInstant?.62+.38*s:Math.pow(s,1.5))*fade;
    glow.push(lit(pal[2], .85*power*env));
    dim.push(shade(enemy ? '#1a050b' : pal[0], (enemy ? .45 : .2)*env));
    hot.push(lit(pal[4], 1.05*power*(f.contactInstant?env:Math.pow(s,2.2)*fade)));
  }
  sb.band(outer, inner, dim, 'slash');
  sb.band(outer, inner, glow, 'slash');
  sb.band(edge, edgeIn, hot, 'trail');
  if(!enemy&&(f.awakened||f.mounted)&&(f.weapon==='wand'||f.weapon==='greatsword'||f.weapon==='sword'))
    drawAwakenedEdge(sb,f,outer,inner,fade,budget>=.75&&!quiet);
  if (strong && !enemy && !quiet && budget>=.75) {
    const filament = [], filamentIn = [], shine = [];
    for(let i=0;i<=steps;i++){
      const v=i/steps,u=tail+section*v,flow=Math.sin(v*Math.PI)*fade;
      const radius=reach-wide*(.24+.13*Math.sin(10*u+q.p*4));
      filament.push(slashPoint(f,q,u,radius,.03));
      filamentIn.push(slashPoint(f,q,u,radius-.075,-.025));
      shine.push(lit(pal[4],.87*flow*power));
    }
    sb.band(filament,filamentIn,shine,'trail');
    for(let i=0;i<6;i++){
      const lag=(i+1)/7,u=tail+section*lag,fall=q.p*(.053+i*.024);
      const at=slashPoint(f,q,u,reach-fall,-fall*.47);
      sb.billboard(...at,.093+power*.058,'spark4',lit(pal[4],fade*lag),u*3);
    }
  }
  if (spin&&!enemy&&!quiet) {
    // A faint outer wake and a floor arc complete the turn.
    const wake = [], wakeIn = [], cols = [];
    for (let i = 0; i <= 24; i++) {
      const u = tail + section*i/24 - .12, s = i/24;
      wake.push(slashPoint(f, q, u, reach*1.12 + .2, .25));
      wakeIn.push(slashPoint(f, q, u, reach*.9, .2));
      cols.push(lit(pal[3], .55*Math.pow(s, 1.2)*fade));
    }
    sb.band(wake, wakeIn, cols, 'trail');
  }
}
function lightning(sb, f) {
  const p = clamp(f.progress), chain = Number.isInteger(f.link);
  const tx = Number.isFinite(f.toX) ? f.toX : f.x, tz = Number.isFinite(f.toZ) ? f.toZ : f.z;
  const len = Math.hypot(tx-f.x, tz-f.z), arms = len > .16 ? 1 : 5, r = sat(f.radius || 1, .2, 5);
  const start=chain?chainDelay(f.link):0;
  if(p<start)return;
  const reveal = chain ? clamp((p-start)*8) : 1;
  const slot=quiet?0:Math.floor(p*(f.duration||.3)*12);
  const fade = (1-clamp((p-start)/(1-start)))**1.37;
  for (let arm = 0; arm < arms; arm++) {
    const seedBase = slot*13.1 + (chain ? f.link*7.7 : 0) + arm*3.3 + f.x*5.1;
    const a = TAU*arm/arms + .4*Math.sin(seedBase);
    const ex = len > .16 ? tx : f.x + Math.sin(a)*r, ez = len > .16 ? tz : f.z + Math.cos(a)*r;
    const dir = Math.atan2(ex-f.x, ez-f.z), px = Math.cos(dir), pz = -Math.sin(dir);
    const pts = [];
    const segments = budget<.75?7:10;
    for (let i = 0; i <= segments; i++) {
      const k = Math.min(i/segments, reveal), wave = Math.sin(Math.PI*k);
      const j = (Math.sin(seedBase + i*12.9898)*43758.5453 % 1);
      const jig = (j - Math.floor(j) - .5)*wave*((chain?.38:.55) + r*.1);
      pts.push([f.x + (ex-f.x)*k + px*jig, .98 + wave*(chain?.57:.35) + jig*.3, f.z + (ez-f.z)*k + pz*jig]);
      if (k >= reveal) break;
    }
    if (pts.length < 2) continue;
    sb.ribbon(pts, chain?.53:.49, lit(VIOLET[2], 1.36*fade), 'bolt');
    sb.ribbon(pts, chain?.16:.18, lit(VIOLET[4], 1.61*fade), 'bolt');
    if(chain&&arms===1){
      const links=Math.min(budget<.75?3:5,Math.max(1,Math.floor(len/.72)));
      for(let i=0;i<links;i++){
        const u=(i+.58)/(links+.16);
        if(reveal<u)break;
        const x=f.x+(tx-f.x)*u,z=f.z+(tz-f.z)*u,y=.98+.57*Math.sin(Math.PI*u);
        sb.billboard(x,y,z,.46+(i%2)*.055,'hex',lit(i%2?VIOLET[3]:VIOLET[4],.92*fade),
          i%2?dir-.48:dir+.48,i%2?.47:.71);
      }
    }
    if (pts.length > 4 && arms === 1) {
      const from = pts[3], side = (Math.sin(seedBase*1.7) > 0 ? 1 : -1);
      const branch = [from, [from[0]+px*side*.6 + (ex-f.x)*.08, from[1]-.25, from[2]+pz*side*.6 + (ez-f.z)*.08],
        [from[0]+px*side*1.0 + (ex-f.x)*.14, from[1]-.45, from[2]+pz*side*1.0 + (ez-f.z)*.14]];
      sb.ribbon(branch, .29, lit(VIOLET[3], .97*fade), 'bolt');
      if(chain&&reveal>=1){
        sb.billboard(tx,.96,tz,1.06,'spark6',lit(VIOLET[4],.96*fade),slot*.24);
        sb.billboard(tx,.92,tz,1.7,'glow',lit(VIOLET[2],.42*fade));
      }
    }
  }
}
function dashLightning(sb,f){
  const {x,z,toX,toZ}=f,dx=toX-x,dz=toZ-z,length=Math.hypot(dx,dz);
  if(!(length>.001))return;
  const fade=(1-clamp(f.progress))**1.38,points=[],tints=[];
  const sways=length*.062,px=dz/length,pz=-dx/length;
  for(let i=0;i<=7;i++){
    const u=i/7,edge=Math.sin(Math.PI*u),step=(splitmix(x*5+z+i)-.5)*sways*edge;
    points.push([x+dx*u+px*step,.25+.43*edge,z+dz*u+pz*step]);
    tints.push(lit('#dac6ff',(.36+.57*edge)*fade));
  }
  sb.ribbon(points,.11+.16*fade,tints,'bolt');
}
function crescentHead(sb, tr, x, z, k, scale) {
  const infused=edenPalette(tr),art=tr.art==='sword'||infused,pal=shotPalette(tr),a=tr.angle,r=tr.radius*scale;
  const fx = Math.sin(a), fz = Math.cos(a), sx = Math.cos(a), sz = -Math.sin(a);
  if(art){
    // Lean the blade of light into its flight so the convex edge reads as the
    // heading from the high camera: standing it upright made a slash thrown
    // toward the viewer bulge up the screen, against its travel.
    const span=r*2.34, rise=r*.40, slope=r*1.16;
    sb.plane(x,1.02,z,sx*span,0,sz*span,fx*slope,rise,fz*slope,'crescent',shade(pal[0],.34*k));
    sb.plane(x,1.045,z,sx*span,0,sz*span,fx*slope,rise,fz*slope,'crescent',lit(pal[2],1.14*k));
    sb.plane(x+fx*.09,1.04,z+fz*.09,sx*span*.89,0,sz*span*.89,
      fx*slope,rise*.91,fz*slope,'crescent',lit(pal[infused===EDEN_FIRE?3:4],(infused?.86:1.2)*k));
    if(k===1&&!infused)for(const side of [-1,1]){
      const dx=sx*span*.68*side,dz=sz*span*.68*side;
      sb.axial(x+dx-fx*.43,1.20,z+dz-fz*.43,fx,.1,fz,span*.68,.12,'streak',lit(DAWN[3],.94));
    }
    return;
  }
  const hw = 2.25*r, hd = 1.25*r, tilt = .5;
  const ux = sx*hw, uz = sz*hw, vx = fx*hd*Math.cos(tilt), vy = hd*Math.sin(tilt), vz = fz*hd*Math.cos(tilt);
  sb.plane(x, 1.07, z, ux*1.1, 0, uz*1.1, vx*1.1, vy*1.1, vz*1.1, 'crescent', shade(pal[0], .22*k));
  const full=tr.side==='hero'&&tr.radius>=.68;
  sb.plane(x,1.08,z,ux*1.20,0,uz*1.20,vx*1.22,vy*1.22,vz*1.22,'crescent',lit(pal[2],(full?.83:.55)*k));
  sb.plane(x,1.08,z,ux,0,uz,vx,vy,vz,'crescent',lit(pal[3],(full?1.25:.75)*k));
  sb.plane(x+fx*.05*r,1.1,z+fz*.05*r,ux*.86,0,uz*.86,vx*.80,vy*.80,vz*.80,'crescent',lit(pal[4],(full?.74:.45)*k));
  if(full&&k===1)sb.axial(x,1.14,z,fx,0,fz,1.33*r,.27*r,'streak',lit(pal[4],.92));
}
function edenShotWake(sb,tr,pal,travelled){
  if(tr.reducedMotion||travelled<.48)return;
  const fire=pal===EDEN_FIRE,a=tr.angle,r=Math.min(tr.radius,.88);
  const fx=Math.sin(a),fz=Math.cos(a),sx=Math.cos(a),sz=-Math.sin(a);
  for(const side of [-1,1]){
    const flank=r*(side>0?.94:.57)*side,back=Math.min(travelled*.41,.24+r*.22);
    const halfHeight=.19+r*(fire?.66:.38),halfWidth=.12+r*(fire?.41:.25),lean=back*.81;
    sb.plane(tr.x+sx*flank-fx*back,tr.y+halfHeight*.66,tr.z+sz*flank-fz*back,
      sx*halfWidth,0,sz*halfWidth,-fx*lean,halfHeight,-fz*lean,
      fire?'flame':'shard',lit(pal[fire?2:3],fire?1.08:.88));
  }
}
function visibleShot(tr,time,window,inView){
  const padding=tr.type==='crescent'?2.4+5.5*tr.radius:1.7;
  if(inView(tr.x,tr.z,padding,tr.y))return true;
  let tail=0;
  for(const point of tr.pts){
    if(time-point[3]>window)continue;
    tail=Math.max(tail,(point[0]-tr.x)**2+(point[1]-tr.y)**2+(point[2]-tr.z)**2);
  }
  return tail>0&&inView(tr.x,tr.z,padding+Math.sqrt(tail),tr.y);
}
// A pair of hairline streamers follows the recorded shot positions. Keep
// the short fins of a bow shot, the balance of a spell and the vine of a
// wand distinct even when all three adopt the same elemental palette.
function drawFlight(sb,tr,pts,pal){
  const n=pts.length;
  if(n<2)return;
  const bow=tr.type==='arrow',wand=tr.weapon==='wand',mage=tr.weapon==='scales';
  if(!bow&&!wand&&!mage)return;
  const dx=Math.sin(tr.angle),dz=Math.cos(tr.angle);
  const length=Math.hypot(pts[0][0]-tr.x,pts[0][2]-tr.z);
  const power=clamp(length/.93)*(.66+.34*clamp(tr.charge/3));
  if(power<.16)return;
  const stride=Math.max(1,Math.ceil((n-1)/6)),sample=[];
  for(let i=0;i<n-1;i+=stride)sample.push(pts[i]);
  sample.push(pts[n-1]);
  const phase=Math.hypot(tr.x-tr.start[0],tr.z-tr.start[1])*1.33;
  for(const sign of [-1,1]){
    const edge=[],colors=[],widths=[];
    for(const p of sample){
      const f=clamp(Math.hypot(p[0]-tr.x,p[2]-tr.z)/length);
      const bulge=Math.sin(f*Math.PI),twist=phase-5*f;
      const bend=bow?.51*f**.78:mage?.31*Math.sin(twist):.37*Math.sin(3.2*f);
      const flank=bend*power*sign,lift=mage?.31*Math.cos(twist)*power*sign:wand?(.13+.12*sign)*bulge:.11*bulge;
      edge.push([p[0]+dz*flank,p[1]+lift,p[2]-dx*flank]);
      colors.push(lit(pal[sign===1?2:3],power*(.38*bulge+.63*(1-f))));
      widths.push(power*(.025+.076*bulge));
    }
    sb.ribbon(edge,widths,colors,'trail');
    if(!bow)sb.billboard(...edge[Math.floor(edge.length*.5)],power*.20,wand?'petal':'shard',
      lit(pal[3],.85*power),tr.angle+sign*(mage?phase:1.13),1.25);
  }
}

function drawShots(sb, time, inView) {
  let detailed=budget>=.75?5:1;
  for (const tr of trails.values()) {
    // When a volley lands at point blank, end each trail at the actual
    // puncture and let the tiny embedded fletching take over.
    const gone = tr.gone!=null ? clamp(1 - (time - tr.gone)/(tr.landed?.094:.22)) : 1;
    if (gone <= 0) continue;
    const chargedBolt=tr.type==='bolt'&&tr.charge>0&&(tr.weapon==='wand'||tr.weapon==='scales');
    const artArrow=tr.type==='arrow'&&tr.art==='bow';
    const chargedArrow=tr.type==='arrow'&&!artArrow&&tr.charge>=2;
    const brightArrow=tr.type==='arrow'&&(tr.water||tr.evolved||chargedArrow);
    const enemy=tr.side==='enemy';
    const special=!enemy&&!tr.fragment&&((tr.type==='arrow'&&!tr.water&&tr.weapon==='bow')||
      (tr.type==='bolt'&&(tr.weapon==='scales'||tr.weapon==='wand')))&&awakenedPalette(tr);
    const pal=special||(chargedBolt?weaponLight[tr.weapon]:shotPalette(tr));
    const window = tr.type === 'crescent' ? .2 : enemy ? .12 : tr.reducedMotion?.08:chargedBolt||brightArrow?.18:.135;
    if(inView&&!visibleShot(tr,time,window,inView))continue;
    const pts = [], cols = [], widths = [];
    const width=tr.type==='crescent'?1.1*tr.radius*2.2:enemy?.32:tr.type==='arrow'?(artArrow?.37:brightArrow?.56:.34):.5+tr.radius*.6;
    for (const q of tr.pts) {
      const age = time - q[3];
      if (age > window) continue;
      const s = 1 - age/window;
      const pinch=tr.landed?1-.68*s*s:1;
      pts.push(q);cols.push(lit(enemy?RED[2]:pal[2],(enemy?.7:1.1)*s*s*gone*pinch));
      widths.push(width*(enemy?.35+.65*s:.04+.96*s**.73)*pinch);
    }
    const end=pts.at(-1);
    if(tr.gone==null&&(!end||tr.x!==end[0]||tr.y!==end[1]||tr.z!==end[2])){
      pts.push([tr.x,tr.y,tr.z]);cols.push(lit(enemy?RED[3]:pal[3],enemy?.8:1.2));widths.push(width);
    }
    if (pts.length > 1 && tr.type !== 'crescent') sb.ribbon(pts, widths, cols, 'trail');
    if (tr.gone!=null) continue;
    const detail=!tr.reducedMotion&&detailed>0;
    if(!enemy&&detail&&tr.type!=='crescent'&&!tr.fragment&&!(special&&(tr.wingBolt||tr.hostVolley))){
      detailed--;drawFlight(sb,tr,pts,pal);
    }
    if (tr.type === 'crescent') {
      // Afterimages trail the blade of light along its straight flight.
      const travelled = Math.hypot(tr.x - tr.start[0], tr.z - tr.start[1]), step = .42 + .5*tr.radius;
      const infused=edenPalette(tr);
      const echoes=tr.reducedMotion?0:infused||budget<.75?1:tr.art==='sword'?2:3;
      for (let k = echoes; k >= 1; k--) {
        if (travelled < k*step) continue;
        crescentHead(sb, tr, tr.x - Math.sin(tr.angle)*k*step, tr.z - Math.cos(tr.angle)*k*step, .42*Math.pow(.62, k-1), 1 - .06*k);
      }
      crescentHead(sb, tr, tr.x, tr.z, 1, 1);
      if(!infused)drawCrescentTip(sb,tr,detail);
      if(infused)edenShotWake(sb,tr,infused,travelled);
      sb.billboard(tr.x, 1.1, tr.z, 2.6*tr.radius + .6, 'glow', lit(pal[2], .32));
    } else if (enemy) {
      sb.billboard(tr.x, tr.y, tr.z, 1.05, 'glow', lit(DREAD[2], .8));
      sb.billboard(tr.x, tr.y, tr.z, .9, 'spark6', lit(DREAD[3], .9), time*9 + tr.id);
      sb.billboard(tr.x, tr.y, tr.z, .42, 'orb', lit(DREAD[4], 1));
    } else if (special) {
      drawAwakenedHead(sb,tr,pal,detail);
    } else if (tr.type === 'arrow') {
      const fx = Math.sin(tr.angle), fz = Math.cos(tr.angle);
      if(artArrow){
        sb.axial(tr.x-fx*.34,tr.y,tr.z-fz*.34,fx,.04,fz,.82,.29,'waterSheen',lit(pal[3],1.24));
        sb.billboard(tr.x+fx*.16,tr.y+.10,tr.z+fz*.16,.40,'drop',lit(pal[4],1.38),tr.angle+1.17,1.17);
      }else{
        sb.axial(tr.x-fx*.34,tr.y,tr.z-fz*.34,fx,0,fz,chargedArrow?1.59:brightArrow?1.03:.75,brightArrow?.25:.16,'streak',lit(pal[3],1.35));
        if(brightArrow)sb.axial(tr.x+fx*.04,tr.y+.035,tr.z+fz*.04,fx,0,fz,chargedArrow?1.04:.62,.105,'lens',lit(pal[4],1.18));
        sb.billboard(tr.x+fx*tr.radius,tr.y,tr.z+fz*tr.radius,brightArrow?.82:.69,'glow',lit(pal[2],.71));
      }
    } else if(chargedBolt) {
      const power=clamp(tr.charge/3),dx=Math.sin(tr.angle),dz=Math.cos(tr.angle);
      const wand=tr.weapon==='wand';
      sb.axial(tr.x-dx*.38,tr.y,tr.z-dz*.38,dx,0,dz,.63+power*.57,.16+power*.11,wand?'comet':'streak',lit(pal[3],1.21));
      sb.billboard(tr.x,tr.y,tr.z,.55+power*.42,wand?'orb':'plumb',lit(pal[4],1.26),0,1.14);
      sb.billboard(tr.x,tr.y,tr.z,.94+power*.34,'glow',lit(pal[2],.49));
    } else {
      const R = Math.max(.12, Math.min(.3, tr.radius*.8));
      sb.billboard(tr.x, tr.y, tr.z, R*5.5, 'glow', lit(pal[2], .85));
      const mage=tr.weapon==='scales',wand=tr.weapon==='wand';
      sb.billboard(tr.x,tr.y,tr.z,R*3.2,mage?'plumb':'orb',lit(pal[3],1.25));
      sb.billboard(tr.x,tr.y,tr.z,R*4.6,wand?'wardBloom':'spark4',lit(pal[4],.8),tr.reducedMotion?0:time*5+tr.id);
    }
  }
}

function drawWandPulse(sb,f,progress,charge){
  const {x,z,radius:r=1,angle=0}=f;
  const fade=(1-progress)**1.32,reach=r*(.21+.54*progress),y=.53+.20*progress;
  const count=charge>=.66?5:3;
  sb.billboard(x,y+.17,z,(.96+charge*.61)*(1+.21*progress),'wardBloom',lit(WAND[4],1.10*fade),angle*.13+progress*.48);
  sb.billboard(x,y+.17,z,1.48+.56*charge,'glow',lit(WAND[2],.56*fade));
  for(let i=0;i<count;i++){
    const a=angle+i*TAU/count,fx=Math.sin(a),fz=Math.cos(a);
    const step=reach*(.75+(i%2)*.18);
    sb.axial(x+fx*step,y+.14*(i%2),z+fz*step,fx,.24,fz,r*(.26+.11*charge),.14+charge*.12,
      'streak',lit(WAND[3],fade*(.73+charge*.44)));
  }
}

function drawSpiritCall(sb,f,p){
  const {x,z,radius:r=1,spiritCount:count=2,angle=0}=f;
  const open=1-(1-clamp(p*2.6))**2.3,fade=clamp(p*9)*(1-p)**.90;
  const right=sb.right,up=sb.up;
  for(let i=0;i<count;i++){
    const a=angle+TAU*(i+.24)/count;
    const [px,y,pz]=point(x,.44+open*(1.11+.18*(i%2)),z,r*(count===1?.12:.22+.24*open),a);
    const spread=.16+.39*open,light=lit(SPIRIT[3],1.04*fade);
    sb.axial(px,y-.28,pz,0,1,0,.47+.38*open,.22,'ray',lit(SPIRIT[2],.91*fade));
    for(const side of [-1,1]){
      const w=side*spread,ux=.47*side,vy=.34;
      sb.plane(px+right[0]*w,y+.08,pz+right[2]*w,right[0]*ux,0,right[2]*ux,
        up[0]*vy,up[1]*vy,up[2]*vy,'eagleWing',light);
    }
    sb.billboard(px,y,pz,.40+.15*open,'wisp',lit(SPIRIT[4],1.33*fade),0,1.42);
    sb.billboard(px,y+.08,pz,1.07,'glow',lit(SPIRIT[2],.33*fade));
  }
}

function drawSpiritMark(sb,f,t,p){
  const fade=clamp(p*20)*clamp((1-p)*10),y=f.height+.035*Math.sin(t*4);
  const [rx,,rz]=sb.right;
  if(f.variant==='echo-thread'){
    sb.axial(f.x,y,f.z,rx,0,rz,.23,.060,'streak',lit('#8ddff0',.76*fade));
    for(const side of [-1,1])sb.billboard(f.x+rx*.21*side,y,f.z+rz*.21*side,
      .19,'shard',lit('#cbf5ff',.84*fade),side*.58);
    return;
  }
  if(f.variant==='echo-answer'){
    const answering=f.remaining===1,remaining=clamp(f.replyRatio??1);
    sb.billboard(f.x,y,f.z,answering?.36:.27,answering?'chev':'wisp',lit('#eaf9a9',(answering?.76+.30*remaining:.70)*fade));
    if(answering)sb.billboard(f.x,y+.19,f.z,.065+.060*remaining,'spark4',lit('#fff4b5',(.58+.24*remaining)*fade));
    return;
  }
  sb.billboard(f.x,y,f.z,.46,'wisp',lit(WAND[4],1.03*fade),0,1.04);
  for(let i=0;i<f.remaining;i++){
    const offset=(i-(f.remaining-1)*.5)*.23;
    sb.billboard(f.x+rx*offset,y-.23,f.z+rz*offset,.115,'spark4',lit(WAND[3],.88*fade));
  }
}

function drawEchoGather(sb,f,progress){
  const {x,z,radius:r=1,angle=0}=f;
  const glow=clamp(progress*5)*(.48+progress*.52);
  const reach=r*(.49-.32*progress),y=.70+.18*progress;
  sb.billboard(x,y,z,.38+.43*progress,'wardBloom',lit(SPIRIT[4],glow),angle);
  for(let i=0;i<3;i++){
    const a=angle+i*TAU/3,dx=Math.sin(a),dz=Math.cos(a);
    sb.axial(x+dx*reach,y,z+dz*reach,-dx,.16,-dz,r*(.22+.10*progress),.13,
      'streak',lit(SPIRIT[3],glow*.78));
  }
}

function drawEchoRelay(sb,f,p){
  const head=clamp(p*2.35),tail=Math.max(0,head-.38);
  if(head-tail<.01)return;
  const at=u=>[f.x+(f.toX-f.x)*u,.73+.50*Math.sin(u*Math.PI),f.z+(f.toZ-f.z)*u];
  sb.ribbon([at(tail),at((head+tail)*.5),at(head)],[.045,.12,.15],lit(WAND[3],.90*(1-p)**1.2),'trail');
}

function drawOne(sb, f, t, reducedMotion) {
  const pal = lightPalette(f), x = f.x, z = f.z, r = f.radius || 1, p = clamp(f.progress);
  const floor = groundTint(f,pal[2]);
  switch (f.type) {
    case 'blinkCut':drawBlinkCut(sb,f,budget,reducedMotion);break;
    case 'utilityCast':
    case 'utilityBlock': drawUtilityCast(sb,f); break;
    case 'utilityContact': drawUtilityContact(sb,f); break;
    case 'wandPulse': drawWandPulse(sb,f,p,(f.charge||0)*.24); break;
    case 'spiritEchoMark': drawSpiritMark(sb,f,t,p); break;
    case 'trail': if(f.variant==='echo-relay'&&f.technique==='echo-seal')drawEchoRelay(sb,f,p); break;
    case 'chargeBurst': {
      const remaining=strikePhase(f,0);
      if(remaining>0)break;
      const chargeAge=clamp(-remaining/(1-(f.strikeAt??0)/(f.duration||1)));
      const tint=weaponLight[f.weapon]||pal,strength=clamp(f.charge/3),fade=(1-chargeAge)**1.5;
      if(f.weapon==='wand')drawWandPulse(sb,f,chargeAge,strength);
      else{
        sb.billboard(x,.89,z,(1.08+.54*strength)*(1+.31*chargeAge),'spark6',lit(tint[4],1.31*fade));
        sb.billboard(x,.89,z,1.48+.55*strength,'glow',lit(tint[2],.48*fade));
      }
      break;
    }
    case 'slash':
      if(f.secret==='fourth-bell')bellSweep(sb,f,reducedMotion);
      else if(primaryBlade(f)||f.weapon==='sword'&&edenPalette(f)){
        const bladePal=f.combo===4&&f.weapon==='sword'&&f.charge===3?BELL:f.weapon==='greatsword'&&pal===GOLD?FIRE:pal;
        swordRibbon(sb,f,bladePal===BELL?BELL:awakenedPalette(f)||bladePal,reducedMotion);
      }
      else slashBand(sb, f);
      break;
    case 'shock': if(f.trail==='rift')dashLightning(sb,f);else lightning(sb,f);break;
    case 'starfall': {
      const remaining = strikePhase(f, .73), after = Math.max(0, -remaining);
      if(f.technique==='night-star')drawStarPull(sb,f,remaining,budget,reducedMotion);
      const open = clamp(p*4), close = clamp(1 - after*3.2);
      const k = open*close;
      if (k > .01) sb.decal(x, .165, z, r*2.35, 'seal', lit(floor, .49*k), t*.7);
      if (remaining > 0) {
        const y = .24 + 4.65*clamp(remaining/.72)**1.04, size = .7 + Math.min(1.2, r*.3);
        sb.axial(x, y + 2.2*size*.9, z, 0, -1, 0, 2.2*size, size*.5, 'comet', lit(pal[3], .6));
        sb.billboard(x, y, z, size*2.6, 'glow', lit(pal[2], .4));
        sb.billboard(x, y, z, size*2, 'spark8', lit(pal[4], .62), t*3);
        sb.billboard(x, y, z, size*1.1, 'orb', lit(pal[4], .9));
      }
      break;
    }
    case 'eruption': case 'judgment': {
      const enemy=f.side==='enemy'||f.hostile;
      const drawRim=enemy?drawDangerRim:drawPlayerRim;
      const strength=enemy?.85:.64;
      if(f.technique==='forked-verdict'){
        const contact=(f.strikeAt??0)/(f.duration||1);
        if(p<contact){
          const gather=clamp(p*6);
          sb.billboard(x,.37,z,.64,'plumb',lit(VIOLET[3],gather*.96));
        }else{
          const age=clamp((p-contact)/(1-contact)),fade=(1-age)**1.5,height=2.75+age*.76;
          sb.axial(x,height*.5,z,0,1,0,height*.52,.30,'bolt',lit(VIOLET[4],1.29*fade));
          sb.billboard(x,.48,z,.73+age*.43,'spark6',lit(VIOLET[3],1.13*fade));
        }
        break;
      }
      if (f.fissure) {
        const remaining = strikePhase(f, .25), hit = clamp(-remaining/(1 - f.strikeAt/f.duration)), lift = Math.sin(Math.PI*hit);
        const a = f.angle || 0, fx = Math.sin(a), fz = Math.cos(a), sx = Math.cos(a), sz = -Math.sin(a);
        if(enemy)drawRim(sb,x,z,r,strength*(1-hit));
        const span=Math.min(1.34,r*.75);
        const pts=[];
        for(let i=0;i<=7;i++){
          const u=i/7,along=(2*u-1)*span;
          const seam=(splitmix(x*11+z*7+i*2.3)-.5)*.64*Math.sin(Math.PI*u);
          pts.push([x+fx*along+sx*seam,.16,z+fz*along+sz*seam]);
        }
        if (remaining > 0) {
          if(!enemy)sb.ribbon(pts,.085,lit(FIRE[2],.55*clamp(1-remaining*2)),'bolt','flat');
          break;
        }
        const heat=(1-hit)**.80;
        sb.ribbon(pts,.46+.31*lift,shade('#24151b',.66*heat),'groundStroke','flat');
        sb.ribbon(pts,.34+.22*lift,lit(FIRE[2],1.36*heat),'bolt','flat');
        sb.ribbon(pts,.075+.074*lift,lit(FIRE[4],1.51*heat),'bolt','flat');
        for(let i=0;i<2;i++){
          const side=i===0?-1:1,from=pts[i===0?2:5],length=r*(.31+.08*i);
          const tip=[from[0]+fx*length*.63+sx*side*length,.16,from[2]+fz*length*.63+sz*side*length];
          const bend=[(from[0]+tip[0])*.5-fx*side*.13,.16,(from[2]+tip[2])*.5-fz*side*.13];
          sb.ribbon([from,bend,tip],[.15,.09,.045],lit(FIRE[3],1.11*heat),'bolt','flat');
        }
        if(heat>.03)for(let i=-1;i<=1;i++){
          const flame=(1-Math.exp(-hit*17))*(1-hit)**.97*(i===0?1.45:1.06);
          if(flame<=.03)continue;
          const along=i*span*.60;
          sb.billboard(x+fx*along,.18+flame*.78,z+fz*along,.79+.19*flame,'flame',lit(FIRE[3],1.04*heat),i*.11,1.48*flame);
        }
        break;
      }
      const remaining = strikePhase(f, .02);
      if (remaining > 0) { drawRim(sb,x,z,r,strength); break; }
      const phase = clamp(-remaining/Math.max(.05, 1 - p - remaining));
      const lift = Math.sin(Math.PI*Math.min(1, phase*1.1))**.63;
      if(enemy)drawRim(sb,x,z,r,strength*(1-phase));
      const h = (3.2 + Math.min(2.2, r*.8))*lift;
      if (h > .1) sb.axial(x, h*.5, z, 0, 1, 0, h*.5, Math.min(1.8, r*.6), 'ray', lit(FIRE[2], .32*(1 - phase*.6)));
      break;
    }
    case 'arrowfall': {
      const count = f.evolved ? 7 : 5, k = clamp(p*6)*clamp((1 - p)*4);
      sb.decal(x, .165, z, r*2.3, 'halo', lit(floor, .50*k), t*.8);
      for (let j = 0; j < count; j++) {
        const tt = (p*(f.duration || .72)/.24 + .25 + j*.025) % 1, a = j*2.40, d = r*Math.sqrt((j + .5)/count);
        const [tx, , tz] = point(x, 0, z, d, a), y = .14 + 5.1*(1 - tt);
        const dir = [-.29, -1, -.12], l = Math.hypot(...dir);
        sb.axial(tx + y*.29 + .29*1.2, y + 1.2, tz + y*.12 + .12*1.2, dir[0]/l, dir[1]/l, dir[2]/l, 1.35, .2, 'streak', lit(pal[3], .85));
        sb.billboard(tx + y*.29, y, tz + y*.12, .7, 'glow', lit(pal[2], .45));
      }
      break;
    }
    case 'summonSeal': {
      if (f.interruptible) break;
      if(f.echo){
        const contact=(f.strikeAt??0)/(f.duration||1);
        const nova=f.variant==='echo-nova';
        if(p>=contact)drawWandPulse(sb,f,clamp((p-contact)/(1-contact)),nova?.82:.56);
        else if(nova)drawEchoGather(sb,f,p/contact);
        break;
      }
      if(f.art==='wand'){drawSpiritCall(sb,f,p);break;}
      const k = clamp(p*6)*clamp((1 - p)*2.5);
      if(f.side==='hero'&&pal===CYAN){
        const open=1-(1-clamp(p*3.5))**3,spread=r*(.29+.39*open);
        for(let i=0;i<3;i++){
          const a=(f.angle||0)+i*TAU/3+p*.66;
          const [px,py,pz]=point(x,.47+open*(.35+(i%2)*.22),z,spread,a);
          sb.axial(px,py,pz,0,1,0,.26+.52*open,.20,'ray',lit(WAND[2],.91*k));
          sb.billboard(px,py+.37,pz,.64+.34*open,'wardBloom',lit(WAND[4],.95*k),a);
        }
        sb.decal(x,.165,z,r*1.5,'glow',lit(WAND[2],.36*k));
      }else sb.decal(x,.165,z,r*2.1,'seal',lit(f.side==='hero'?pal[2]:floor,.43*k),t*.9);
      break;
    }
    case 'radiance': {
      // Eight blades of light lengthen and wheel once around the pilgrim.
      const P = DAWN, grow = 1 - Math.pow(1 - clamp(p*2.2), 3), fade = Math.pow(1 - p, 1.3);
      const turn = (f.angle || 0) + TAU*.85*(1 - Math.pow(1 - p, 2)), inner = .75, len = .4 + (r - inner - .4)*grow;
      for (let k = 0; k < 8; k++) {
        const a = turn + k*TAU/8, dx = Math.sin(a), dz = Math.cos(a), px = Math.cos(a), pz = -Math.sin(a);
        const cx = x + dx*(inner + len*.5), cz = z + dz*(inner + len*.5), y = .5 + .12*Math.sin(k*1.7);
        sb.plane(cx, y, cz, dx*len*.5, 0, dz*len*.5, px*.46, .12, pz*.46, 'lens', lit(P[2], .7*fade));
        sb.plane(cx, y + .01, cz, dx*len*.47, 0, dz*len*.47, px*.16, .04, pz*.16, 'lens', lit(P[4], .9*fade));
      }
      break;
    }
    case 'frost': if(!f.persistent&&f.trail!=='frostDash')sb.decal(x,.15,z,r*2.4,'glow',lit(groundTint(f,CYAN[2]),.3*(1-p)),0);break;
    case 'sanctuary': sb.decal(x, .16, z, r*2/.82, 'ring', lit('#ffd890', .5), 0); break;
    case 'bladeWind': {
      const a = f.angle || 0;
      const cut=edenPalette(f),steps=cut&&reducedMotion?6:10;
      for (const side of [-1, 1]) {
        const pts = [];
        for (let i = 0; i <= steps; i++) {
          const u = i/steps, bend = Math.sin(Math.PI*u);
          const lx = side*(.26 + 1.12*u + .48*p), ly = .64 + .38*bend + (f.mounted ? 1.2 : .34) - .34, lz = .64 - 1.8*u - .74*p;
          pts.push([x + Math.cos(a)*lx + Math.sin(a)*lz, ly, z - Math.sin(a)*lx + Math.cos(a)*lz]);
        }
        sb.ribbon(pts, .3*(1 - p), lit(cut?.[2]||'#e6f4ef', .9*(1 - p)), 'trail');
      }
      break;
    }
  }
}

// The same three notches fill in the held glyph and fold into the release.
// Both a tapped and a held fourth bell get the four-point crest.
function drawWindup(sb,hero,charge){
  const bow=hero.weapon==='bow',wand=hero.weapon==='wand',mage=hero.weapon==='scales';
  const bell=!hero.skillPose&&hero.weapon==='sword'&&!hero.mounted&&
    (hero.combo===4&&hero.strikeCharge===3||hero.secret==='fourth-bell'&&charge>.025);
  const gather=hero.attackStage==='gather'&&!hero.skillPose;
  const release=hero.attackStage==='strike'&&!hero.skillPose;
  const held=charge>.025;
  if(!(held||gather||release))return;
  const phase=clamp(hero.attackPhase),level=clamp(hero.strikeCharge/3);
  const power=held?charge:level,pal=bell?BELL:weaponLight[hero.weapon]||GOLD;
  const a=hero.angle||0,X=Math.sin(a),Z=Math.cos(a),y=(hero.mounted?1.95:1.04)*(hero.modelScale||1);
  const at=(side,forward,h)=>[hero.x+X*forward+Z*side,y+h,hero.z+Z*forward-X*side];
  if(held||gather&&(power||bell)){
    // A compact convergence around the hands, independent of floor warnings.
    const fill=held?power:phase,spread=hero.reducedMotion?.62:.85-.50*fill;
    const n=bell?4:3,emphasis=.28+.55*power;
    for(let i=0;i<n;i++){
      const b=i*TAU/n+(bell?Math.PI*.25:0);
      const side=Math.cos(b),rise=Math.sin(b);
      const litMark=bell||i<heldTier(power);
      const col=litMark?pal[4]:pal[2];
      sb.axial(...at(side*spread,.66,rise*spread),side*Z,rise,-side*X,
        litMark?.19:.11,.057,'streak',lit(col,emphasis),lit(pal[2],.12));
    }
    sb.billboard(...at(0,.68,.02),.40+.33*fill,'glow',lit(pal[3],emphasis*.67));
  }
  if(!(bow||mage||wand))return;
  if(bow&&(gather||held)){
    const pull=held?1:phase;
    const glow=lit(pal[3],.38+.44*pull);
    sb.ribbon([at(-.38,.74,.34),at(0,.63-.53*pull,0),at(.38,.74,-.34)],
      [.017,.065,.017],glow,'trail');
  }
  if(!release)return;
  const kick=hero.reducedMotion?0:1-(1-phase)**3;
  const energy=(1-phase)**1.35*(.65+.46*power);
  const center=at(0,.74+kick*.54,0);
  sb.billboard(...center,.46+power*.44,bow?'spark4':mage?'plumb':'wardBloom',lit(pal[4],energy));
  if(hero.reducedMotion)return;
  if(bow){
    sb.axial(...center,X,0,Z,.56+.36*power,.069,'streak',lit(pal[4],energy),lit(pal[3],energy*.35));
  }else{
    for(const side of [-1,1]){
      const wing=side*(.12+kick*.48);
      const arc=[at(wing,.41,.16),at(wing*1.42,.74,.23+power*.19),center];
      sb.ribbon(arc,[.03,.16,.02],lit(pal[2],energy*.8),'trail');
    }
  }
}

// Three arcs coil into orbit, one per charge tier. Leave the ground
// and the middle of the silhouette open so a wind-up stays readable.
function drawChargeArcs(sb,hero,t,charge,tier,pal){
  if(!tier||hero.reducedMotion||sb.limit-sb.n<90)return;
  const count=budget<.75?3:6;
  const height=hero.mounted?1.68:.8;
  const glow=lit(pal[3],.46+.34*charge),tip=lit(pal[4],.84);
  for(let i=0;i<tier;i++){
    const points=[],widths=[];
    const start=t*4.6+i*TAU/3;
    for(let j=0;j<=count;j++){
      const f=j/count,a=start+(f-1)*1.55;
      const r=1.01+.26*(1-f)-.15*charge;
      points.push([hero.x+Math.sin(a)*r,height+.36*Math.sin(a*2)+.24*(f-.5),hero.z+Math.cos(a)*r]);
      widths.push(.008+.078*f*f);
    }
    sb.ribbon(points,widths,glow,'trail');
    sb.billboard(...points[count],tier===3?.26:.18,'spark4',tip,start);
  }
}

// Draw the light along the live steel, including the tip of a long or
// transformed weapon. Never reuse a pose from a previous simulation frame.
function heldSteel(sb,hero,tier,charge,t,pal){
  if(!bladePose||bladePose.time!==last||bladePose.length<.1||hero.mounted)return;
  const {guard,axis,length}=bladePose;
  const heavy=hero.weapon==='greatsword',bell=pal===BELL;
  const crest=hero.reducedMotion?1:.84+.16*Math.cos(t*5.2);
  const strength=(.42+.65*charge)*crest;
  const spot=u=>[guard[0]+u*axis[0],guard[1]+u*axis[1],guard[2]+u*axis[2]];
  const end=spot(.16+.84*charge);
  sb.axial(...spot(.08+.42*charge),...axis,length*(.08+.42*charge),heavy?.23:.145,
    'trail',lit(pal[3],strength),lit(pal[2],.19));
  sb.billboard(...end,.28+.48*charge,'spark4',lit(pal[4],strength*1.4),.36);
  if(hero.reducedMotion||tier<2)return;
  sb.billboard(...end,.82+.72*charge,'glow',lit(pal[2],strength*.54));
  if(tier<3)return;
  sb.billboard(...end,heavy?2.02:1.72,'lens',lit(bell?GOLD[3]:pal[3],strength),0,.16);
  if(budget<.75&&!bell)return;
  // Four small pendants close around the tip of the fourth bell. Ordinary
  // blades instead send an annealing line from the guard to the very end.
  if(bell){
    const a=.4*Math.sin(t*2.6),gap=.51+.06*crest;
    for(let i=0;i<4;i++){
      const phase=i*TAU/4+a,rx=Math.sin(phase)*gap,ry=Math.cos(phase)*gap;
      const p=end.map((v,j)=>v+rx*sb.right[j]+ry*sb.up[j]);
      sb.billboard(...p,.27,'shard',lit(GOLD[3],1.44),-phase,1.58);
    }
  }else{
    for(let i=0;i<3;i++){
      const u=(t*(heavy?1.28:1.74)+i/3)%1;
      const p=spot(.16+.84*u);
      sb.billboard(...p,heavy?.32:.23,heavy?'flame':'spark4',lit(pal[3],Math.sin(Math.PI*u)*1.14),.25);
    }
  }
}

// The last two tiers resolve into a weapon-specific shape in front of the
// hands. Keep it off the ground so telegraphs remain visible under the feet.
function drawHeldFocus(sb,hero,tier,charge,t,pal){
  if(hero.weapon==='sword'||hero.weapon==='greatsword')return heldSteel(sb,hero,tier,charge,t,pal);
  if(tier<2||hero.reducedMotion)return;
  const a=hero.angle||0,dx=Math.sin(a),dz=Math.cos(a);
  const y=hero.mounted?1.95:1.12;
  const at=(side,h,d)=>[hero.x+dx*d+dz*side,y+h,hero.z+dz*d-dx*side];
  const hot=lit(pal[4],charge*1.2),rim=lit(pal[2],charge*.88);
  const bloom=tier===3;
  if(hero.weapon==='bow'){
    const nock=at(0,0,.19),tip=at(0,.04,1.32+.64*charge);
    sb.ribbon([nock,tip],.13,[rim,hot],'trail');
    for(const side of [-1,1]){
      const edge=at(.43*side,.09,1+.29*charge);
      sb.ribbon([at(.69*side,.04,.39),edge,tip],[.02,.16,.042],[rim,hot,rim],'trail');
      if(bloom)sb.billboard(...edge,.41,'feather',hot,.70*side,1.36);
    }
  }else if(hero.weapon==='scales'){
    const top=at(0,1.03,.92),weight=at(0,.45+.08*Math.sin(t*4),.92);
    sb.ribbon([top,weight],.061,hot,'trail');
    sb.billboard(...weight,bloom?.84:.62,'plumb',hot);
    if(bloom)for(const side of [-1,1]){
      const pan=at(.67*side,.62,.92);
      sb.ribbon([top,pan],[.11,.047],[hot,rim],'trail');
      sb.billboard(...pan,.39,'ring',rim,0,.53);
    }
  }else if(hero.weapon==='wand'){
    const n=bloom?5:3;
    for(let i=0;i<n;i++){
      const phase=TAU*i/n+t*1.87;
      sb.billboard(...at(.54*Math.cos(phase),.53+.54*Math.sin(phase),.97),.29,'petal',i%2?rim:hot,phase-1.57,1.49);
    }
    if(bloom)sb.billboard(...at(0,.53,.97),.94,'wardBloom',rim,-t*.57);
  }
}

function drawChargeGlyph(sb,hero,charge,t){
  const tier=heldTier(charge),palette=heldPalette(hero);
  if(sb.limit-sb.n>=65)drawHeldFocus(sb,hero,tier,charge,t,palette);
  drawChargeArcs(sb,hero,t,charge,tier,palette);
  const {x,z}=hero,size=hero.mounted?2.78:2.40;
  const [dx,,dz]=sb.forward,angle=Math.atan2(dx,dz);
  const strength=.48+.16*tier+.08*charge;
  sb.decal(x,.186,z,size,'chargeGlyph',lit(palette[3],strength),angle);
  const [px,,pz]=point(x,.19,z,size*.40,angle),sideX=Math.cos(angle),sideZ=-Math.sin(angle);
  for(let i=0;i<tier;i++){
    const side=(i-(tier-1)*.5)*.27;
    sb.decal(px+sideX*side,.19,pz+sideZ*side,.27,'dot',lit(palette[4],.92));
  }
}

function drawHeldEden(sb,hero,t){
  const art=hero.utility;
  if(edenPose?.time!==last||!(art?.bladeReachScale&&art.until>last))return;
  const {guard,axis,length}=edenPose,pal=art.frost?EDEN_FROST:EDEN_FIRE;
  const wave=hero.reducedMotion?0:t;
  const at=(u,dy=0)=>[guard[0]+axis[0]*u,guard[1]+axis[1]*u+dy,guard[2]+axis[2]*u];
  sb.axial(...at(.52),...axis,length*.46,.066,'trail',lit(pal[4],.66),lit(pal[2],.22));
  sb.axial(...at(.60),...axis,length*.39,.16,'trail',lit(pal[2],.32),lit(pal[1],.08));
  for(let i=0;i<2;i++){
    const age=(wave*(art.frost?.86:1.48)+i*.47)%1;
    const p=at(.35+.61*age,.06+.24*age);
    const strength=.56*Math.sin(age*Math.PI)**.65;
    sb.billboard(...p,.17+.08*age,art.frost?'shard':'mote',lit(pal[3],strength),art.frost?.23+i*.69:0);
  }
}

function drawLamp(sb,hero,t,{color,count,ready}){
  const h=hero.mounted?.91:.67;
  const k=hero.reducedMotion?.64:ready?1:.74;
  // Keep the lights on the near edge of the existing ring, clear of
  // the weapon and independent of the direction the body is facing.
  const front=Math.atan2(sb.forward[0],sb.forward[2]);
  for(let i=0;i<count;i++){
    const a=front+.57*(i-(count-1)*.5);
    const x=hero.x+h*Math.sin(a),z=hero.z+h*Math.cos(a);
    const y=.24+(hero.reducedMotion?0:.032*Math.sin(t*3+i));
    sb.billboard(x,y,z,ready?.76:.49,'glow',lit(color,k));
    sb.billboard(x,y,z,ready?.30:.23,'spark4',lit(color,k*1.72),0,1.46);
  }
}
function drawHero(sb, hero, t, actors, lamp) {
  const c = clamp(hero.charge);
  const growth = clamp(((hero.skillTier || 1) - 1)/2);
  if (hero.hp > 0 && (growth || hero.evolved)) {
    const light = (hero.evolved ? .12 : .045) + .15*growth;
    sb.decal(hero.x, .149, hero.z, 1.46 + .48*growth, 'glow', lit('#fff0bc', light), 0);
    if (hero.evolved || growth === 1) {
      const height = hero.mounted ? 1.54 : .91;
      sb.billboard(hero.x, height, hero.z, 1.18, 'glow', lit('#ffe0a1', light*.30));
    }
  }
  // A steady pale ring keeps the pilgrim easy to find under crossing red warnings.
  if(hero.hp>0&&actors?.some(a=>a!==hero&&!a.ally&&!a.peaceful&&a.hp>0))
    sb.decal(hero.x,.192,hero.z,hero.mounted?1.9:1.45,'halo',lit('#e9f6ff',.34),0);
  if(hero.hp>0){
    if(lamp)drawLamp(sb,hero,t,lamp);
    drawMantle(sb,hero,t,budget);
    drawWake(sb,hero);
    drawCalling(sb,hero);
    if(c>.025)drawChargeGlyph(sb,hero,c,t);
    drawWindup(sb,hero,c);
  }
  if(c>=1&&hero.hp>0)sb.billboard(hero.x,hero.mounted?1.8:1.15,hero.z,.86,'spark4',lit(heldPalette(hero)[4],.62),0);
  if (hero.aegisUntil > last && hero.utility?.kind!=='greatsword') {
    const fire = hero.weapon === 'greatsword';
    sb.decal(hero.x, .165, hero.z, 2.6, 'rune', lit(fire ? FIRE[2] : GOLD[2], .38), -t*1.6);
  }
  drawUtility(sb,hero,actors,t,last);
  if(hero.hp>0)drawHeldEden(sb,hero,t);
  if (hero.potionWardUntil > last) sb.decal(hero.x, .179, hero.z, 1.92, 'halo', lit('#a7c2ff', .46), -t*1.1);
}

// In the game this batch runs after bloom and before danger outlines and
// damage numerals. A standalone preview can still render both in one call.
export function drawContacts(sb,events,hero,inView){
  const reduced=!!hero?.reducedMotion;
  let contacts,hurt,guard;
  for(const f of events||[]){
    if((f.type!=='impact'&&f.type!=='heroDefense')||!Number.isFinite(f.x)||!Number.isFinite(f.z))continue;
    const owner=f.impactOwner||f;
    if(inView&&!inView(owner.x,owner.z,1.85,f.height))continue;
    if(f.type==='heroDefense'){
      if(f.progress<.94&&guard?.defense!=='parry')guard=f;
      continue;
    }
    if(f.heroHit){hurt=f;continue}
    if(!f.impactStyle||f.progress>=.79)continue;
    contacts??=new Map();
    const key=f.targetId??f,prior=contacts.get(key);
    if(preferContact(f,prior))contacts.set(key,f);
  }
  if(contacts){
    const ordered=[...contacts.values()].sort((a,b)=>contactRank(a)-contactRank(b));
    const limit=budget>=.75?4:2;
    for(let i=0;i<ordered.length;i++){
      const f=ordered[i],rank=ordered.length-1-i;
      const detail=(!f.tick||f.strikeLead)&&!f.periodicHit&&(f.targetBoss||rank<limit);
      if(rank<20||f.targetBoss||f.critical||f.impactStyle==='counter')
        drawMonsterImpact(sb,f,detail,detail?1:.78,reduced);
    }
  }
  const reaction=hurt?.progress<.94?hurt:guard;
  if(reaction)drawHeroImpact(sb,reaction,reduced,budget>=.75);
}

// Throw material out of the footprint with the blow. Draw in the depth-tested
// world pass so the legs occlude dust and floor chips, never the other way round.
function kickUp(sb,f){
  const t=clamp((f.progress-.045)/.94);
  if(t<=0||t>=1)return;
  const a=f.angle||0,s=Math.sin(a),c=Math.cos(a);
  const seed=f.impactSeed??.5,blast=f.impactForm==='fire'||f.impactVariant==='earth';
  const weight=(blast?1.07:f.heavyHit?1.25:.91)*(f.targetBoss?1.23:1);
  const fly=1-(1-t)**2,fade=clamp((1-t)*2.8);
  const gap=.35+.86*fly;
  const startX=f.x+s*.16,startZ=f.z+c*.16;
  const stain=shade('#180f23',.82*fade);
  sb.decal(startX,.133,startZ,weight*(.45+.97*fly),'scorch',stain,a,weight*(1+fly));
  for(const sign of [-1,1]){
    const side=sign*(.14+.43*fly);
    const x=startX+(s*gap+c*side)*weight,z=startZ+(c*gap-s*side)*weight;
    const tint=blast?'#cb834c':'#ba9a77';
    sb.billboard(x,.14+.18*t,z,(.47+.82*fly)*weight,'smoke',shade(tint,.55*fade),a+sign*fly,.51);
    const edge=[startX+s*.14,.15,startZ+c*.14];
    const mid=[startX+s*.57+c*side*.8,.15,startZ+c*.57-s*side*.8];
    const end=[x+s*.23,.15,z+c*.23];
    sb.ribbon([edge,mid,end],[.04,.14*weight,.006],stain,'groundStroke','flat');
    if(t<.55)sb.ribbon([edge,mid,end],[.01,.046,.003],lit(blast?'#ff9a38':'#ffd49a',1-t/.55),'groundStroke','flat');
  }
  for(let i=0;i<5;i++){
    const dir=a+(i-2)*.69+.38*Math.sin(seed*6+i*7);
    const u=clamp(t/(.57+.075*i));
    const range=weight*(.23+(.84+.42*Math.cos(i*13+seed*10))*fly+.26*u);
    const x=f.x+Math.sin(dir)*range,z=f.z+Math.cos(dir)*range;
    const y=.155+weight*(1.86+.82*Math.sin(seed*7+i))*u*(1-u);
    const d=(.21+.068*Math.sin(i*4+seed))*weight*(1-.29*u);
    const spin=dir+u*(3.2+i*.53);
    sb.decal(x,.136,z,d*1.55,'dot',shade('#120f1b',fade*.88),dir,d*.81);
    sb.billboard(x,y,z,d,'debris',shade('#301f2a',fade),spin,1.44);
    sb.billboard(x,y+d*.19,z,d*.78,'debris',shade(blast?'#ff9b42':'#e0bd8c',.94*fade),spin,1.28);
  }
}

export function drawFxSprites(sb, fx, t = 0, hero, actors, inView, deferContacts=false, lamp=null) {
  const reduced=!!hero?.reducedMotion;
  drawFoes(sb, actors, t, inView,reduced);
  const events=Array.isArray(fx)?fx:[];
  if(!reduced){
    // Duplicate multi-target packets share one reflection per body.
    // Never trigger a new flash from status damage or enemy attacks.
    let contacts;
    for(const f of events){
      if(f.type!=='impact'||!f.impactStyle||!(f.progress<.78)||f.heroHit||f.allyHit||
        f.side==='enemy'||f.hostile||(f.tick&&!f.strikeLead)||f.periodicHit||f.wall||!Number.isFinite(f.x)||!Number.isFinite(f.z))continue;
      const owner=f.impactOwner||f;
      if(inView&&!inView(owner.x,owner.z,1.85,f.height))continue;
      const style=f.impactForm||f.impactStyle;
      if(f.progress>=.66&&style!=='slash'&&style!=='cleave'&&style!=='counter')continue;
      contacts??=new Map();
      const key=f.targetId??owner,previous=contacts.get(key);
      if(preferContact(f,previous))contacts.set(key,f);
    }
    if(contacts){
      const ranked=[...contacts.values()].sort((a,b)=>contactRank(b)-contactRank(a));
      const rich=budget>=.75,nearby=[];
      for(let i=0;i<Math.min(ranked.length,rich?6:3);i++){
        if(i<(rich?2:1))bladeReflection(sb,ranked[i]);
        drawImpactLight(sb,ranked[i],i<(rich?4:2)||ranked[i].targetBoss,nearby);
      }
    }
  }
  // Only the latest two heavy contacts disturb the ground, regardless
  // of pack size. Leave danger outlines and the health bars unobscured.
  if(!reduced&&budget>=.75){
    let left=2;
    for(let i=events.length-1;i>=0&&left>0;i--){
      const f=events[i];
      if(f.type!=='impact'||f.side!=='hero'||f.targetId==null||f.periodicHit||f.tick||
        !f.duration||f.progress<=.045||f.progress>=.985||f.allyHit||f.impactBaseY>.3)continue;
      if(!(f.heavyHit||f.impactForm==='cleave'||f.impactVariant==='earth'||f.impactForm==='fire'))continue;
      if(inView&&!inView(f.x,f.z,2.6,1))continue;
      kickUp(sb,f);left--;
    }
  }
  for (const f of events) {
    if (f.shot || !Number.isFinite(f.x) || !Number.isFinite(f.z)) continue;
    if(f.type==='text'&&f.text==='완벽 회피'){
      if(hero?.hp>0&&(!inView||inView(hero.x,hero.z,1.2,1)))drawEvade(sb,hero,f.progress);
      continue;
    }
    if (f.kit) {
      if(f.secret==='fourth-bell'&&f.kit==='thrust')continue;
      drawSkillFx(sb, f, t, reduced);
      continue;
    }
    if(f.type==='impact'&&(f.heroHit||f.impactStyle))continue;
    drawOne(sb, f, t, hero?.reducedMotion);
  }
  if (last !== null) drawShots(sb, last, inView);
  if (hero) drawHero(sb, hero, t, actors, lamp);
  drawParticles(sb,inView);
  if(!deferContacts)drawContacts(sb,events,hero,inView);
}
