'use strict';
(() => {
  const WP = G.World.prototype, PP = G.Player.prototype, TAU = Math.PI * 2;
  const SOUL = {
    red: { name: '붉은 혼', col: '#ff5a4a', c2: '#ffc0a8', word: '분노' },
    blue: { name: '푸른 혼', col: '#4aa8ff', c2: '#c8e6ff', word: '지혜' },
    green: { name: '초록 혼', col: '#4ae08a', c2: '#c8ffd8', word: '생명' },
    gold: { name: '금빛 혼', col: '#ffc83a', c2: '#fff0b8', word: '반석' },
    violet: { name: '보랏빛 혼', col: '#b46aff', c2: '#e8d0ff', word: '심판' },
  };
  const companions = G.companions = {
    spawn(W, kind, x, y, o = {}) {
      const P = W.player, C = G.CREATURES[kind]; if (!C) return null;
      const cr = new G.Creature(kind, x, y, P, o); if (W.snapIn) W.snapIn(cr, 20); W.allies.push(cr);
      G.fx.pillar(cr.x, cr.y, cr.col, 0.6, 50, 500); G.fx.ring(cr.x, cr.y, 8, 70, cr.col, 0.35, 5); for (let i = 0; i < 8; i++) G.fx.soul(cr.x + G.rand(-30, 30), cr.y + G.rand(-20, 20), cr.col);
      const book = G.save.meta.codex.summons || {};
      if (!book[kind]) G.save.codex('summons', kind);
      return cr;
    },
  };
  G.AFFIX_NAME = { red: '불타는', blue: '활을 든', green: '독 품은', gold: '단단한', violet: '번개 두른' };
  G.AFFIX_DESC = { red: '공격에 화상', blue: '멀리서 영혼 화살도 쏨', green: '공격에 독', gold: '더 오래 버팀 · 적을 느리게', violet: '공격이 번개로 튐' };

  // ═════ 소환수 정의
  // ai: melee(달려가 물기) · flyer(하늘에서 급강하) · tank(느리게 다가가 내려찍기) · swarm(작고 빠름) · orbit(주위를 돌며 쏨) · healer
  G.CREATURES = {
    lion: { name: '사자 같은 생물', desc: '빠르게 달려들어 물어뜯는 맹수 (계 4:7)', ai: 'melee', col: '#ff8a4a', dmg: 15, cd: 0.6, spd: 300, r: 18, life: 30, model: 'lion' },
    ox: { name: '송아지 같은 생물', desc: '돌진해 적을 기절시키는 황소 (계 4:7)', ai: 'tank', col: '#ffc83a', dmg: 13, cd: 1.1, spd: 210, r: 20, life: 36, model: 'ox' },
    eagle: { name: '나는 독수리 같은 생물', desc: '하늘에서 내리꽂는 독수리 (계 4:7)', ai: 'flyer', col: '#6ab8ff', dmg: 11, cd: 0.9, spd: 380, r: 14, life: 30, model: 'eagle' },
    knight: { name: '창백한 기사', desc: '큰 낫을 휘두르는 사망의 기사 (계 6:8)', ai: 'knight', col: '#c8a0ff', dmg: 22, cd: 1.0, spd: 240, r: 18, life: 32, model: 'knight' },
    serpents: { name: '땅의 독사들', desc: '작은 독사 셋이 독을 퍼뜨림 (계 6:8)', ai: 'swarm', col: '#4ae08a', dmg: 6, cd: 0.45, spd: 330, r: 10, life: 26, model: 'serpent', count: 3, poison: 1 },
    phoenix: { name: '불사조', desc: '내 주위를 돌며 불꽃을 쏘는 희귀한 새', ai: 'orbit', col: '#ff7a2a', dmg: 9, cd: 0.4, spd: 400, r: 14, life: 34, model: 'phoenix', burn: 1 },
    locusts: { name: '무저갱의 황충 떼', desc: '작은 황충 다섯이 적을 뒤덮음 (계 9:3)', ai: 'swarm', col: '#d8b84a', dmg: 5, cd: 0.32, spd: 380, r: 8, life: 24, model: 'locust', count: 5 },
    seraph: { name: '여섯 날개 스랍', desc: '빛줄기를 쏘는 희귀한 천사 (사 6:2)', ai: 'orbit', col: '#fff0a0', dmg: 14, cd: 0.8, spd: 300, r: 16, life: 34, model: 'seraph', beam: 1 },
    // 기술로 부르는 영
    firewisp: { name: '불도깨비', desc: '', ai: 'orbit', col: '#ff8a3a', dmg: 8, cd: 0.45, spd: 380, r: 10, life: 10, model: 'wisp', burn: 1 },
    stormwolf: { name: '폭풍 늑대', desc: '', ai: 'melee', col: '#8fc8ff', dmg: 14, cd: 0.55, spd: 360, r: 15, life: 10, model: 'wolf', chain: 1 },
    golem: { name: '돌 수호자', desc: '', ai: 'tank', col: '#d8b888', dmg: 18, cd: 1.2, spd: 170, r: 22, life: 12, model: 'golem', slowAura: 1 },
    healspirit: { name: '생수의 영', desc: '', ai: 'healer', col: '#5fc8ff', dmg: 6, cd: 0.6, spd: 300, r: 12, life: 10, model: 'wisp' },
    angel: { name: '천사', desc: '', ai: 'orbit', col: '#fff0a0', dmg: 12, cd: 0.7, spd: 320, r: 16, life: 10, model: 'seraph', beam: 1 },
    wisp: { name: '영', desc: '', ai: 'melee', col: '#8ff0c8', dmg: 8, cd: 0.55, spd: 300, r: 11, life: 8, model: 'wisp' },
  };

  G.Creature = class {
    constructor(kind, x, y, P, o = {}) {
      const C = G.CREATURES[kind];
      Object.assign(this, { kind, C, x, y, z: 0, P, r: C.r, face: 0, anim: G.rand(0, 6), cd: G.rand(0, 0.5), target: null, flash: 0, dead: false, temp: !!o.temp, affix: o.affix || null, power: o.power || 1, count: C.count || 0, vx: 0, vy: 0, atkT: 0, rage: 0 });
      this.life = this.maxLife = (o.life || C.life) * (this.affix === 'gold' ? 1.4 : 1);
      this.col = this.affix ? G.mix(C.col, SOUL[this.affix].col, 0.45) : C.col;
    }
    get alive() { return !this.dead; }
    pickTarget(W) {
      const P = this.P;
      if (this.target && this.target.alive && G.dist(this.target, P) < 700) return this.target;
      let best = null, bd = 1e9;
      for (const e of W.enemies) { if (!e.alive || e.dummy) continue; const d = G.dist(this, e) + G.dist(P, e) * 0.5; if (d < bd) { bd = d; best = e; } }
      return (this.target = best);
    }
    hit(W, e, dmg, o = {}) {
      const C = this.C, k = this.power * this.P.st.summonDmg * (this.rage > 0 ? 1.5 : 1) * (1 + 0.2 * W.tier);
      W.dealDamage(e, dmg * k, Object.assign({ kb: 90, proc: false, noDist: true, ang: G.ang(this, e), w: 'l', poison: (C.poison || this.affix === 'green' ? 1 : 0) + this.P.st.summonPoison }, o));
      if (!e.alive) return;
      if (C.burn || this.affix === 'red') e.burn = { t: 3, tick: 0.5, dps: 6 + W.tier * 2.5 };
      if (C.chain || this.affix === 'violet') { const n = W.enemies.find(q => q !== e && q.alive && G.dist(q, e) < 220); if (n) { W.bolts.push({ x1: e.x, y1: e.y - 10, x2: n.x, y2: n.y - 10, t: 0.18, col: '#d8b8ff' }); W.dealDamage(n, dmg * k * 0.5, { proc: false, noDist: true, kb: 20 }); } }
      if (this.affix === 'gold' || C.slowAura) e.slowT = Math.max(e.slowT, 1.2);
    }
    update(dt, W) {
      const P = this.P, C = this.C; this.life -= dt; this.anim += dt; this.cd -= dt; this.flash -= dt; this.atkT -= dt; if (this.rage > 0) this.rage -= dt;
      if (this.life <= 0) { this.dead = true; G.fx.spark(this.x, this.y, this.col, 12, 160, 0.5, 3, { z: 30 }); for (let i = 0; i < 4; i++) G.fx.soul(this.x, this.y, this.col); if (P.st.summonBurst) { W.circleHit(this.x, this.y, 95, 22 * P.st.summonBurst, { proc: false, kb: 150 }); G.fx.ring(this.x, this.y, 10, 95, this.col, 0.35, 6); } return; }
      const T = this.pickTarget(W), sp = C.spd * (this.rage > 0 ? 1.3 : 1);
      let tx, ty;
      const home = () => { const q = this.anim * 1.4 + (this.count ? this.anim * 0.3 + W.allies.indexOf(this) : 0); tx = P.x + Math.cos(q) * 70; ty = P.y + Math.sin(q) * 46; };
      if (C.ai === 'orbit' || C.ai === 'healer') {
        const q = this.anim * 2 + W.allies.indexOf(this) * 1.3; tx = P.x + Math.cos(q) * 85; ty = P.y + Math.sin(q) * 60; this.z = 40 + Math.sin(this.anim * 3) * 8;
        if (C.ai === 'healer') { if (this.cd <= 0) { this.cd = 1; P.heal(2 + W.tier * 0.5, true); G.fx.spark(P.x, P.y, '#9fe8ff', 4, 60, 0.6, 3, { z: 30, g: -80 }); for (const e of W.enemies) if (e.alive && G.dist(e, P) < 200) e.slowT = Math.max(e.slowT, 0.8); } }
        else if (T && G.dist(T, this) < 520 && this.cd <= 0) {
          this.cd = C.cd; this.face = G.ang(this, T);
          if (C.beam) { W.bolts.push({ x1: this.x, y1: this.y - this.z, x2: T.x, y2: T.y - 10, t: 0.18, col: '#fff6c2' }); this.hit(W, T, C.dmg); G.fx.spark(T.x, T.y, '#fff6c2', 5, 160, 0.4, 3, { z: 20 }); G.sfx('holy_s'); }
          else { W.shoot({ x: this.x, y: this.y, ang: this.face, spd: 600, dmg: 0, r: 9, kind: 'orb', color: this.col, homing: 5, life: 1, team: 'p', h: this.z, onHit: e => this.hit(W, e, C.dmg) }); G.sfx('orb_s'); }
        }
      } else if (T) {
        const d = G.dist(this, T), a = G.ang(this, T);
        if (C.ai === 'flyer') {
          this.z = this.atkT > 0 ? Math.max(4, this.z - dt * 500) : Math.min(70, this.z + dt * 200);
          if (d > 30) { tx = T.x - Math.cos(a) * (this.atkT > 0 ? 0 : 60); ty = T.y - Math.sin(a) * (this.atkT > 0 ? 0 : 60); } else { tx = this.x; ty = this.y; }
          if (this.cd <= 0 && d < 140) { this.cd = C.cd; this.atkT = 0.3; W.later(0.18, () => { if (T.alive && G.dist(this, T) < T.r + 60) { this.hit(W, T, C.dmg, { kb: 160 }); G.fx.streak(T.x, T.y, a, '#cfe8ff', 5, 380, { z: 20 }); G.sfx('peck'); } }); }
        } else {
          const reach = T.r + this.r + (C.ai === 'tank' ? 30 : C.ai === 'knight' ? 40 : 14);
          if (d > reach) { tx = T.x; ty = T.y; } else { tx = this.x; ty = this.y; this.face = a; }
          if (d <= reach + 6 && this.cd <= 0) {
            this.cd = C.cd; this.atkT = 0.25; this.face = a;
            if (C.ai === 'tank') { W.later(0.15, () => { for (const e of W.enemies) if (e.alive && G.dist(e, this) < 90 + e.r) { this.hit(W, e, C.dmg, { kb: 260 }); if (!e.isBoss) e.stun = Math.max(e.stun || 0, 0.6); } G.fx.ring(this.x, this.y, 10, 90, this.col, 0.3, 7); G.fx.dustRing(this.x, this.y, 50, 8); G.fx.shake(2); G.sfx('slam_s'); }); }
            else if (C.ai === 'knight') { W.later(0.12, () => { for (const e of W.enemies) if (e.alive && G.dist(e, this) < 100 + e.r && Math.abs(G.angDiff(this.face, G.ang(this, e))) < 1.3) this.hit(W, e, C.dmg, { kb: 220 }); G.fx.slash(this.x, this.y, this.face, 100, 2.6, '#d8b8ff', 0.2, 0.55, this, { heavy: true, kind: 'scythe' }); G.sfx('wand_h'); }); }
            else { this.hit(W, T, C.dmg); this.vx += Math.cos(a) * 200; this.vy += Math.sin(a) * 200; G.fx.spark(T.x, T.y, this.col, 4, 140, 0.35, 3, { z: 20 }); G.sfx('bite'); }
          }
          if (this.affix === 'blue' && this.cd > C.cd * 0.5 && G.chance(dt * 1.2)) W.shoot({ x: this.x, y: this.y, ang: a, spd: 560, dmg: 0, r: 8, kind: 'orb', color: '#7ac0ff', homing: 4, life: 0.9, team: 'p', onHit: e => this.hit(W, e, C.dmg * 0.5) });
        }
      } else home();
      if (tx === undefined) home();
      const a = Math.atan2(ty - this.y, tx - this.x), dd = Math.hypot(tx - this.x, ty - this.y);
      if (dd > 8) { const s = Math.min(sp, dd * 5); this.x += Math.cos(a) * s * dt; this.y += Math.sin(a) * s * dt; this.moving = true; if (!this.atkT || this.atkT <= 0) this.face = a; } else this.moving = false;
      this.x += this.vx * dt; this.y += this.vy * dt; this.vx *= Math.pow(0.01, dt); this.vy *= Math.pow(0.01, dt);
      if (C.ai !== 'flyer' && C.ai !== 'orbit' && C.ai !== 'healer') W.collide(this);
      if (G.chance(dt * 3)) G.fx.soul(this.x, this.y, this.col);
    }
  };
  // 예전 영 소환 → 새 소환수
  WP.summon = function (x, y, temp) { companions.spawn(this, 'wisp', x, y, { temp: true, life: temp ? 6 : 12 }); };

  // 방이 바뀌어도 소환수 · 축복 유지
  const oen = G.game.enter;
  G.game.enter = function (stage, idx, reward) {
    const W0 = this.world, keep = W0 && W0.allies ? W0.allies.filter(a => !a.dead && !a.temp && a.life > 1).map(a => ({ kind: a.kind, life: a.life, affix: a.affix, power: a.power, group: a.group })) : [];
    const r = oen.call(this, stage, idx, reward), W = this.world;
    if (W && W.type !== 'hub' && this.player.b.cls === 'pale') for (const k of keep) { const cr = new G.Creature(k.kind, W.player.x + G.rand(-60, 60), W.player.y + G.rand(-40, 40), W.player, k); cr.life = k.life; cr.group = k.group; W.allies.push(cr); }
    return r;
  };

  // ═════ 3D 소환수 모델
  if (!window.THREE || !G.M3) return;
  const T = THREE, M3 = G.M3, P3 = M3.P, GEO = M3.GEO;
  const lin = hex => new T.Color(hex).convertSRGBToLinear();
  const MOD = {
    lion(c) { const R = new M3.Rig(), b = R.joint(R.root, 0, 0, 0); const mane = G.shade(c, -0.25);
      R.mesh([P3(GEO.sph(12, 14, 10), c, [0, 20, 0], [0, 0, 0], [1.5, 0.85, 0.85]), P3(GEO.cyl(1.2, 0.6, 16, 6), c, [-20, 22, 0], [0, 0, 1.1]), P3(GEO.sph(3, 8, 6), mane, [-27, 28, 0])], b);
      const h = R.joint(b, 16, 26, 0); R.mesh([P3(GEO.sph(11, 14, 10), mane, [0, 0, 0], [0, 0, 0], [0.8, 1.05, 1.05]), P3(GEO.sph(7, 12, 10), c, [6, -1, 0]), P3(GEO.sph(3.2, 8, 6), G.shade(c, 0.25), [11, -3, 0]), P3(GEO.sph(1.2, 6, 4), '#3a1a10', [13.5, -2, 0])], h);
      R.glow(GEO.sph(1.2, 6, 4), '#fff4c8', h, [10, 1.5, -3]); R.glow(GEO.sph(1.2, 6, 4), '#fff4c8', h, [10, 1.5, 3]);
      const legs = []; for (const [x, s] of [[10, -1], [10, 1], [-10, -1], [-10, 1]]) { const j = R.joint(b, x, 18, s * 6); R.mesh([P3(GEO.cyl(3.4, 2.8, 17, 8), c, [0, -8, 0]), P3(GEO.sph(3.4, 8, 6), G.shade(c, 0.15), [1, -17, 0])], j); legs.push(j); }
      Object.assign(R, { b, h, legs, height: 40 }); return R; },
    ox(c) { const R = M3.beast({ c, a: G.shade(c, -0.3), hat: 'horns' }, 20); return R; },
    eagle(c) { const R = new M3.Rig(), b = R.joint(R.root, 0, 0, 0);
      R.mesh([P3(GEO.sph(8, 12, 10), c, [0, 0, 0], [0, 0, 0], [1.5, 0.9, 0.9]), P3(GEO.sph(5.5, 12, 10), '#f4f0e8', [10, 3, 0]), P3(GEO.cone(2.4, 6, 6), '#ffc83a', [16, 2, 0], [0, 0, -Math.PI / 2]), P3(GEO.cone(5, 10, 6), G.shade(c, -0.2), [-13, 0, 0], [0, 0, Math.PI / 2], [1, 1, 0.4])], b);
      R.glow(GEO.sph(1, 6, 4), '#ffe08a', b, [13, 5, -2.6]); R.glow(GEO.sph(1, 6, 4), '#ffe08a', b, [13, 5, 2.6]);
      const wings = [-1, 1].map(s => { const j = R.joint(b, 0, 2, s * 6); R.mesh([P3(GEO.box(14, 2, 26), c, [0, 0, s * 13], [0, 0, 0]), P3(GEO.box(10, 1.6, 12), G.shade(c, 0.25), [-4, 0, s * 28])], j); j.userData.s = s; return j; });
      Object.assign(R, { b, wings, height: 30, fly: true }); return R; },
    knight(c) { const R = M3.humanoid({ P: { skin: '#d8dcd0', hair: '#e8ece0', cloak: G.shade(c, -0.35), cloak2: G.shade(c, -0.6), trim: '#e8d8ff', tunic: G.shade(c, -0.2), tunic2: G.shade(c, -0.45), leather: '#3a3040', pants: '#4a4258', boots: '#2a2430', cloth: c, accent: c, eye: '#e8d0ff' }, head: 'hoodPale', body: 'robe', cape: true, weapon: 'greatsword', twoHand: true }); R.root.scale.setScalar(1.15); R.height *= 1.15; R.baseEm = 0.12; return R; },
    serpent(c) { const R = new M3.Rig(), b = R.joint(R.root, 0, 0, 0), segs = [];
      for (let i = 0; i < 5; i++) { const j = R.joint(b, -i * 6, 5, 0); R.mesh([P3(GEO.sph(4.6 - i * 0.6, 10, 8), i ? c : G.shade(c, 0.1), [0, 0, 0])], j, 0.4); segs.push(j); }
      R.glow(GEO.sph(0.9, 6, 4), '#fff0a0', segs[0], [3, 1.5, -2]); R.glow(GEO.sph(0.9, 6, 4), '#fff0a0', segs[0], [3, 1.5, 2]);
      Object.assign(R, { b, segs, height: 16 }); return R; },
    locust(c) { return M3.insect({ c, a: G.shade(c, -0.3) }, 8); },
    phoenix(c) { const R = MOD.eagle(c); R.baseEm = 0.35; return R; },
    seraph(c) { const R = M3.humanoid({ P: { skin: '#f4e8d8', hair: '#fff0c0', cloak: '#fff8e8', cloak2: '#e8d8b0', trim: '#ffd84a', tunic: '#fffaf0', tunic2: '#e8dcc0', leather: '#c8a060', pants: '#f0e8d8', boots: '#e8d8b8', cloth: '#fff8e8', accent: '#ffd84a', eye: '#fff4c0' }, head: 'hair', body: 'robe', wings: 'big', wingC: '#fff4d8', weapon: 'scepter', weaponAim: 'staff', glowC: '#fff6c2' }); R.root.scale.setScalar(0.9); R.height *= 0.9; R.baseEm = 0.25; return R; },
    wisp(c) { const R = new M3.Rig(), b = R.joint(R.root, 0, 0, 0); R.core = R.glow(GEO.sph(7, 14, 10), G.shade(c, 0.35), b, [0, 0, 0]); R.glow(GEO.sph(10, 14, 10), c, b, [0, 0, 0]).material.opacity = 0.35; Object.assign(R, { b, height: 20, fly: true }); return R; },
    wolf(c) { const R = MOD.lion(c); R.b.scale.set(1.1, 0.85, 0.85); R.baseEm = 0.15; return R; },
    golem(c) { const R = new M3.Rig(), b = R.joint(R.root, 0, 0, 0); R.mesh([P3(GEO.dod(15), c, [0, 26, 0], [0.3, 0.4, 0], [1, 1.1, 1]), P3(GEO.dod(8), G.shade(c, -0.15), [0, 46, 0]), P3(GEO.dod(7), G.shade(c, -0.1), [0, 30, -17]), P3(GEO.dod(7), G.shade(c, -0.1), [0, 30, 17]), P3(GEO.box(8, 14, 8), G.shade(c, -0.2), [0, 7, -7]), P3(GEO.box(8, 14, 8), G.shade(c, -0.2), [0, 7, 7])], b); R.glow(GEO.oct(2.4), '#ffe08a', b, [6, 47, 0]); Object.assign(R, { b, height: 56 }); return R; },
  };
  const animate = (R, cr, t) => {
    const mv = cr.moving ? 1 : 0, at = cr.atkT > 0 ? cr.atkT / 0.25 : 0;
    if (R.legs) R.legs.forEach((j, i) => j.rotation.z = Math.sin(t * 16 + (i % 2 ? Math.PI : 0) + (i > 1 ? 1.5 : 0)) * 0.7 * mv);
    if (R.h) R.h.rotation.z = -at * 0.6;
    if (R.b && !R.fly) { R.b.position.y = Math.abs(Math.sin(t * 16)) * 2.5 * mv; R.b.rotation.z = -at * 0.25; }
    if (R.wings) for (const j of R.wings) j.rotation.x = j.userData.s * Math.sin(t * (cr.atkT > 0 ? 30 : 14)) * 0.7;
    if (R.segs) R.segs.forEach((j, i) => { j.position.z = Math.sin(t * 12 - i * 0.9) * 3 * (0.4 + mv); });
    if (R.core) R.core.scale.setScalar(1 + Math.sin(t * 8) * 0.15);
    if (R.b && R.fly) R.b.rotation.z = -at * 0.6;
  };
  const orr = G.R3.render;
  G.R3.render = function (W) {
    const X = W.r3;
    if (X && !G.R3.lost) {
      const map = X.ally || (X.ally = new Map()), seen = new Set();
      for (const cr of W.allies) {
        if (!(cr instanceof G.Creature)) continue;
        let R = map.get(cr);
        if (!R) { const mk = MOD[cr.C.model] || MOD.wisp; R = mk(cr.col); if (cr.count && cr.kind !== 'locusts') { R.root.scale.multiplyScalar(0.8); } X.S.add(R.root); map.set(cr, R); R.root.rotation.y = -cr.face; R.sp0 = 0; }
        seen.add(cr);
        R.sp0 = Math.min(1, R.sp0 + 1 / 20); R.spawnK = G.outBack(R.sp0);
        R.root.position.set(cr.x, cr.z || 0, cr.y);
        const cur = R.root.rotation.y; R.root.rotation.y = cur + G.angDiff(cur, -cr.face) * 0.25;
        const fade = cr.life < 1.5 ? Math.max(0.15, cr.life / 1.5) : 1;
        if (R.update && !R.legs && !R.wings && !R.segs && !R.core && R.S) R.update({ t: cr.anim, move: cr.moving ? 0.9 : 0, atk: cr.atkT > 0, swing: cr.atkT > 0 ? 1.2 : 0, alpha: fade, flash: 0, tint: [cr.col, 0.18 + (cr.rage > 0 ? 0.2 : 0)] });
        else if (R.update && R.eyes) R.update({ t: cr.anim, move: cr.moving, state: cr.atkT > 0 ? 'dash' : 'move', alpha: fade, tint: [cr.col, 0.15] });
        else if (R.update && !R.b) R.update({ t: cr.anim, alpha: fade });
        else { animate(R, cr, cr.anim); R.look({ alpha: fade, tint: [cr.col, 0.2 + (cr.rage > 0 ? 0.2 : 0)] }); }
      }
      for (const [cr, R] of map) if (!seen.has(cr)) { X.S.remove(R.root); R.dispose(); map.delete(cr); }
    }
    return orr.call(this, W);
  };
  // 2D 영 그림은 3D 모델이 있으면 생략
  const ods = G.drawSpirit;
  G.drawSpirit = (ctx, s) => { if (s instanceof G.Creature || Object.getPrototypeOf(s) instanceof G.Creature) { if (G.R3.ok && !G.no3D) return; } return ods && ods(ctx, s); };
})();
