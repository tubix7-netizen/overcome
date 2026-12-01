'use strict';
// ───────── 플레이어 ─────────
G.baseStats = () => ({
  maxHp: 100, atk: 1, atkSpd: 1, moveSpd: 250, crit: 0.05, critDmg: 1.5, dashCd: 0.75, dashDist: 210, skillCd: 1, skillDmg: 1,
  dmgTaken: 1, lifesteal: 0, goldMul: 1, roomHeal: 0, roomHealPct: 0, roomShield: 0, burn: 0, chain: 0, dashDmg: 0, thorns: 0,
  trumpet: 0, orbit: 0, revive: 0, maxPotions: 3, shopDiscount: 0, iframe: 0.6, healMul: 1, meleeRange: 1, spinMul: 1,
  swordWave: 0, pierce: 0, multishot: 0, fanCount: 7, conquer: 0, explodeShot: 0, aftershock: 0, rage: 0, killHeal: 0,
  splitShot: 0, zoneMul: 1, zoneDur: 3, reflect: 0, maxSummons: 3, summonDmg: 1, summonPoison: 0, killSummon: 0, summonBurst: 0,
  faithShield: 0, noKnock: 0, fullArmor: 0, setN: 0, dashCharges: 1, seraph: 0, chainBurn: 0, chainMul: 1, trumpetFast: 0, thornCrit: 0,
});

G.Player = class {
  constructor(build) {
    this.b = build; this.x = 800; this.y = 800; this.z = 0; this.r = 16; this.vx = 0; this.vy = 0;
    this.aim = -Math.PI / 2; this.anim = 0; this.moveK = 0; this.atkCd = 0; this.combo = 0; this.comboT = 0;
    this.skillCd = 0; this.dashCd = 0; this.dashT = 0; this.dashDir = 0; this.inv = 0; this.flash = 0;
    this.swing = 0; this.swingT = 0; this.swingDur = 0.15; this.swingFrom = 0; this.swingTo = 0; this.spinT = 0;
    this.shield = 0; this.faithT = 0; this.trumpetT = 7; this.orbitA = 0; this.conq = []; this.lock = null;
    this.leap = null; this.dashHit = new Set(); this.trail = []; this.slowT = 0; this.dead = false;
    this.atkHold = 0; this.atkAge = 9; this.squash = 0; this.hurtT = 0; this.autoT = null; this.trailT = 0;
    this.recalc();
  }
  get hp() { return this.b.hp; } set hp(v) { this.b.hp = v; }
  recalc() {
    const b = this.b, s = G.baseStats();
    G.CLASSES[b.cls].apply(s);
    const up = b.up || {};
    s.maxHp += (b.level - 1) * 3 + 10 * (up.hp || 0); s.atk *= (1 + (b.level - 1) * 0.01) * (1 + 0.05 * (up.atk || 0));
    s.dashCharges += up.dash || 0; s.revive += up.hope || 0;
    for (const [id, n] of Object.entries(b.cards)) { const c = G.CARD[id]; if (c && n > 0) c.mod(s, n); }
    for (const id of b.promises) if (G.PROMISES[id]) G.PROMISES[id].mod(s);
    G.applyEquip(s, b);
    s.maxHp = Math.round(s.maxHp); s.crit = Math.min(0.85, s.crit); s.shopDiscount = Math.min(0.6, s.shopDiscount);
    this.st = s;
    if (this.dashStock === undefined || this.dashStock > s.dashCharges) this.dashStock = s.dashCharges;
    if (b.hp > s.maxHp) b.hp = s.maxHp;
    b.potions = Math.min(b.potions, s.maxPotions);
  }
  conqMul() { const now = this.anim; this.conq = this.conq.filter(t => t > now); return 1 + 0.04 * Math.min(15 * this.st.conquer, this.conq.length); }

  // 조준: 락온(Tab/LB) > 패드 오른쪽 스틱(+보조 조준) > 마우스
  updateAim(W, c) {
    if (this.lock && (this.lock.dead || !W.enemies.includes(this.lock))) this.lock = W.pickTarget(this, null);
    if (c.lock) {
      if (this.lock) { this.lock = null; G.sfx('ui'); }
      else { this.lock = W.pickTarget(this, null); if (this.lock) G.sfx('lock'); else G.fx.text(this.x, this.y - 70, '대상 없음', '#ddd', 16); }
    }
    if (c.cycle && this.lock) { this.lock = W.pickTarget(this, this.lock); G.sfx('lock'); }
    if (this.lock) { this.aim = Math.atan2(this.lock.y - this.y, this.lock.x - this.x); return; }
    if (G.input.usingTouch) { // 모바일: 자동 조준 (가까운 적에 붙는 끈끈한 조준)
      const mv = Math.hypot(c.move.x, c.move.y) > 0.2 ? Math.atan2(c.move.y, c.move.x) : null;
      if (c.aimVec && c.aimVec.m > 0.25) { this.aim = Math.atan2(c.aimVec.y, c.aimVec.x); return; }
      const T = this.autoTarget(W, mv);
      if (T && (c.attack || c.skill || this.atkHold > 0 || this.swingT > 0 || mv === null)) { this.aim = this.turnTo(G.ang(this, T), c.attack ? 1 : 0.35); return; }
      if (mv !== null) this.aim = this.turnTo(mv, 0.35);
      return;
    }
    if (G.input.stickAim()) {
      const rs = c.rstick; let a = null;
      if (rs.m > 0.3) a = Math.atan2(rs.y, rs.x);
      else if (c.attack || c.skill) { const t = this.autoTarget(W, null); if (t) { this.aim = G.ang(this, t); return; } }
      if (a === null && Math.hypot(c.move.x, c.move.y) > 0.2) a = Math.atan2(c.move.y, c.move.x);
      if (a !== null) { const t = G.settings.assist ? W.assistTarget(this, a, 0.5, 520) : null; this.aim = t ? G.ang(this, t) : a; }
    } else {
      const mw = W.mouseWorld(); this.aim = Math.atan2(mw.y - this.y, mw.x - this.x);
    }
  }
  turnTo(a, k) { return k >= 1 ? a : this.aim + G.angDiff(this.aim, a) * k; }
  // 자동 조준 대상: 현재 대상 유지(끈끈함) + 이동 방향 앞쪽 가중
  autoTarget(W, mvA) {
    const cur = this.autoT, R = 620;
    let best = null, bs = 1e9;
    for (const e of W.enemies) {
      if (!e.alive) continue; const d = G.dist(this, e); if (d > R) continue;
      let sc = d; if (mvA !== null && mvA !== undefined) sc += Math.abs(G.angDiff(mvA, G.ang(this, e))) * 60;
      if (e === cur) sc *= 0.6; if (e.isBoss) sc *= 0.85;
      if (sc < bs) { bs = sc; best = e; }
    }
    this.autoT = best; return best;
  }
  // 특수기 목표 지점 (락온 대상 / 마우스 위치 / 조준 방향)
  targetPoint(W, maxD) {
    let tx, ty;
    if (this.lock) { tx = this.lock.x; ty = this.lock.y; }
    else if (G.input.usingTouch && !this.aimVecUsed && this.autoT && this.autoT.alive) { tx = this.autoT.x; ty = this.autoT.y; }
    else if (!G.input.stickAim() && !G.input.usingTouch) { const mw = W.mouseWorld(); tx = mw.x; ty = mw.y; }
    else { tx = this.x + Math.cos(this.aim) * maxD * 0.8; ty = this.y + Math.sin(this.aim) * maxD * 0.8; }
    const d = Math.hypot(tx - this.x, ty - this.y);
    if (d > maxD) { tx = this.x + (tx - this.x) / d * maxD; ty = this.y + (ty - this.y) / d * maxD; }
    return { x: G.clamp(tx, 40, W.w - 40), y: G.clamp(ty, 40, W.h - 40) };
  }

  update(dt, W, c) {
    const s = this.st; this.anim += dt;
    for (const k of ['atkCd', 'skillCd', 'dashCd', 'inv', 'flash', 'comboT', 'swingT', 'spinT', 'faithT', 'slowT', 'atkHold', 'hurtT']) this[k] -= dt;
    this.atkAge += dt; this.squash *= Math.pow(0.0005, dt);
    if (this.comboT <= 0) this.combo = 0;
    if (this.dashStock < s.dashCharges && this.dashCd <= 0) { this.dashStock++; if (this.dashStock < s.dashCharges) this.dashCd = s.dashCd; }
    this.swing = this.swingT > 0 ? G.lerp(this.swingFrom, this.swingTo, G.outCubic(1 - this.swingT / this.swingDur)) : this.atkHold > 0 && (this.b.cls === 'base' || this.b.cls === 'red') ? this.swingTo : 0;
    this.aimVecUsed = !!(c.aimVec && c.aimVec.m > 0.3);
    this.updateAim(W, c);
    if (this.leap) return this.updateLeap(dt, W);
    if (this.dashT > 0) {
      this.dashT -= dt;
      const sp = s.dashDist / 0.17;
      this.x += Math.cos(this.dashDir) * sp * dt; this.y += Math.sin(this.dashDir) * sp * dt; W.collide(this);
      this.trailT -= dt; if (this.trailT <= 0) { this.trailT = 0.025; this.trail.push({ x: this.x, y: this.y, a: 0.6 }); }
      if (s.dashDmg) for (const e of W.enemies) if (e.alive && !this.dashHit.has(e) && G.dist(e, this) < e.r + 30) { this.dashHit.add(e); W.dealDamage(e, 14 * s.dashDmg * (s.seraph ? 2 : 1), { ang: this.dashDir, kb: 200 }); }
      if (Math.random() < 0.5) G.fx.dust(this.x, this.y, 1);
    } else {
      const sp = s.moveSpd * (this.slowT > 0 ? 0.55 : 1);
      this.vx = G.lerp(this.vx, c.move.x * sp, Math.min(1, dt * 14));
      this.vy = G.lerp(this.vy, c.move.y * sp, Math.min(1, dt * 14));
      this.x += this.vx * dt; this.y += this.vy * dt; W.collide(this);
      this.moveK = Math.min(1, Math.hypot(this.vx, this.vy) / 140);
      if (this.moveK > 0.5 && Math.random() < dt * 6) G.fx.dust(this.x, this.y, 1, 'rgba(200,190,170,0.35)');
      if (c.dash && this.dashStock > 0) {
        this.dashDir = Math.hypot(c.move.x, c.move.y) > 0.2 ? Math.atan2(c.move.y, c.move.x) : this.aim;
        this.squash = -0.15; this.trailT = 0;
        if (this.dashStock === s.dashCharges || this.dashCd <= 0) this.dashCd = s.dashCd;
        this.dashStock--; this.dashT = 0.17; this.inv = Math.max(this.inv, s.seraph ? 0.6 : 0.22); this.dashHit.clear();
        G.sfx('dash'); G.fx.dust(this.x, this.y, 6); G.fx.streak(this.x, this.y, this.dashDir + Math.PI, '#e6f2ff', 7, 320, { z: 26, spread: 0.35 });
      }
      if (c.attack && this.atkCd <= 0) this.attack(W);
      if (c.skill && this.skillCd <= 0) this.skill(W);
      if (c.potion) this.drinkPotion();
    }
    for (const t of this.trail) t.a -= dt * 2.5;
    this.trail = this.trail.filter(t => t.a > 0);
    this.passives(dt, W);
  }

  swingAnim(from, to, dur) { this.swingFrom = from; this.swingTo = to; this.swingDur = dur; this.swingT = dur; }
  lunge(a, d) { this.vx += Math.cos(a) * d * 4; this.vy += Math.sin(a) * d * 4; }
  shotFrom(a, dist = 22) { return { x: this.x + Math.cos(a) * dist, y: this.y + Math.sin(a) * dist * 0.7 }; }

  attack(W) {
    const s = this.st, a = this.aim, id = this.b.cls, spd = s.atkSpd;
    if (id === 'base' || id === 'red') {
      const red = id === 'red';
      this.combo = (this.combo % 3) + 1; this.comboT = (red ? 0.9 : 0.55) / spd + 0.3;
      const fin = this.combo === 3;
      const range = (red ? (fin ? 150 : 130) : (fin ? 108 : 92)) * s.meleeRange, arc = red ? (fin ? 3.3 : 2.5) : (fin ? 2.5 : 1.9);
      const dmg = red ? (fin ? 44 : 27) : (fin ? 20 : 12);
      W.melee(this, a, range, arc, dmg, { kb: red ? (fin ? 380 : 220) : (fin ? 260 : 130), hitstop: red ? (fin ? 0.085 : 0.06) : (fin ? 0.06 : 0.04) });
      const dir = this.combo === 2 ? 1 : -1;
      G.fx.slash(this.x, this.y, a, range * 0.92, arc, red ? '#ff7a5a' : (fin ? '#7ab8ff' : '#cfe2ff'), red ? 0.22 : 0.16, red ? 0.55 : 0.42, this, { dir: -dir, heavy: fin || red });
      this.swingAnim(dir * -1.7, dir * 1.5, red ? 0.16 : 0.12); this.atkHold = red ? 0.22 : 0.14; this.atkAge = 0;
      const tgt = this.autoT && this.autoT.alive ? this.autoT : null, td = tgt ? G.dist(this, tgt) : 999;
      this.lunge(a, (fin ? 85 : 50) + (td > range * 0.7 && td < range * 1.8 ? 40 : 0));
      if (fin && s.swordWave) for (let i = 0; i < s.swordWave; i++) {
        const p = this.shotFrom(a);
        W.shoot({ ...p, ang: a + (i - (s.swordWave - 1) / 2) * 0.25, spd: 720, dmg: red ? 30 : 15, r: red ? 34 : 22, kind: 'wave', pierce: 99, life: 0.6, team: 'p', color: red ? 'rgba(255,150,120,0.85)' : null });
      }
      if (fin) { const ex = this.x + Math.cos(a) * range * 0.7, ey = this.y + Math.sin(a) * range * 0.7; G.fx.streak(ex, ey, a, red ? '#ffb4a2' : '#bfe0ff', 8, 520, { z: 24, spread: 0.9 }); G.fx.muzzle(ex, ey, 24, red ? '#ff7a5a' : '#7ab8ff', 1.6); }
      if (fin && red) { G.fx.shake(6); G.fx.ring(this.x + Math.cos(a) * 60, this.y + Math.sin(a) * 60, 20, 120, '#ffb4a2', 0.35); W.decal('crack', this.x + Math.cos(a) * 70, this.y + Math.sin(a) * 70, { r: 46 }); G.fx.dustRing(this.x + Math.cos(a) * 70, this.y + Math.sin(a) * 70, 30, 8); G.fx.debris(this.x + Math.cos(a) * 70, this.y + Math.sin(a) * 70, '#7a6a5a', 5); }
      this.atkCd = (red ? (fin ? 0.78 : 0.5) : (fin ? 0.4 : 0.25)) / spd;
      if (red) this.slowT = 0.25;
      G.sfx(red ? 'heavy' : 'slash');
    } else if (id === 'white') {
      const n = 1 + s.multishot;
      for (let i = 0; i < n; i++) { const p = this.shotFrom(a); W.shoot({ ...p, ang: a + (i - (n - 1) / 2) * 0.11, spd: 980, dmg: 11, r: 8, kind: 'arrow', pierce: s.pierce, life: 0.7, team: 'p', explode: s.explodeShot ? 55 * s.explodeShot : 0 }); }
      this.atkCd = 0.3 / spd; this.swingAnim(0.01, 0.01, 0.12); this.atkHold = 0.45; this.atkAge = 0; G.sfx('shoot');
      G.fx.streak(this.x + Math.cos(a) * 26, this.y + Math.sin(a) * 26, a, '#fff1c8', 3, 260, { z: 34, spread: 0.3 });
    } else if (id === 'black') {
      const p = this.shotFrom(a, 30);
      W.shoot({ ...p, ang: a, spd: 560, dmg: 15, r: 10, kind: 'orb', color: '#b18cff', homing: 3.5, life: 1.15, team: 'p', explode: 44, split: s.splitShot });
      this.atkCd = 0.42 / spd; this.swingAnim(0.6, 0, 0.2); this.atkHold = 0.5; this.atkAge = 0; G.sfx('magic');
    } else if (id === 'pale') {
      const p = this.shotFrom(a, 30);
      W.shoot({ ...p, ang: a, spd: 780, dmg: 8, r: 7, kind: 'orb', color: s.lifebook ? '#ffe9a8' : '#6ee7b7', life: 0.7, team: 'p', pierce: s.lifebook ? 1 : 0 });
      for (let i = 1; i <= (s.wandSplit || 0); i++) { const q = this.shotFrom(a, 30), sg = i % 2 ? 1 : -1; W.shoot({ ...q, ang: a + sg * 0.2 * Math.ceil(i / 2), spd: 720, dmg: 6, r: 6, kind: 'orb', color: '#ffe9a8', life: 0.6, team: 'p', homing: 2 }); }
      this.atkCd = 0.3 / spd; this.atkHold = 0.45; this.atkAge = 0; G.sfx('shoot');
    }
  }

  skill(W) {
    const s = this.st, a = this.aim, id = this.b.cls, sd = s.skillDmg;
    if (id === 'base') {
      const R = 135 * s.spinMul;
      W.circleHit(this.x, this.y, R, 30 * sd, { kb: 300, hitstop: 0.05 });
      G.fx.slash(this.x, this.y, a, R, G.TAU, '#8cc8ff', 0.3, 0.4, this, { heavy: true });
      G.fx.ring(this.x, this.y, 20, R, '#bfe0ff', 0.35, 8); G.fx.shake(6); G.fx.punch(0.04);
      this.spinT = 0.3; this.skillCd = 5 * s.skillCd; G.sfx('heavy');
      W.later(0.08, () => G.fx.slash(this.x, this.y, a + Math.PI, R * 0.85, G.TAU, '#cfe6ff', 0.26, 0.3, this, { dir: -1 }));
      G.fx.dustRing(this.x, this.y, R * 0.6, 16); for (let i = 0; i < 10; i++) { const q = i / 10 * G.TAU; G.fx.streak(this.x + Math.cos(q) * R * 0.6, this.y + Math.sin(q) * R * 0.6, q + Math.PI / 2, '#dff0ff', 1, 420, { z: 24, spread: 0.1 }); }
    } else if (id === 'white') {
      const n = s.fanCount, spread = 1.25;
      for (let i = 0; i < n; i++) { const p = this.shotFrom(a); W.shoot({ ...p, ang: a + (i - (n - 1) / 2) * (spread / Math.max(1, n - 1)), spd: 1050, dmg: 16 * sd, r: 9, kind: 'arrow', color: '#fff1a8', pierce: 1 + s.pierce, life: 0.65, team: 'p', explode: s.explodeShot ? 55 : 0 }); }
      this.vx -= Math.cos(a) * 520; this.vy -= Math.sin(a) * 520;
      G.fx.ring(this.x, this.y, 10, 70, '#fff1a8', 0.3); this.skillCd = 4.5 * s.skillCd; G.sfx('shoot');
      G.fx.burstRays(this.x, this.y, 30, '#ffe08a', 12, 150, 0.4); G.fx.iconPop(this.x, this.y, 96, 'crown', 34, 0.7); G.fx.dustRing(this.x, this.y, 20, 10); G.fx.muzzle(this.x + Math.cos(a) * 30, this.y + Math.sin(a) * 30, 24, '#ffe08a', 2.2);
    } else if (id === 'red') {
      const t = this.targetPoint(W, 300);
      this.leap = { sx: this.x, sy: this.y, tx: t.x, ty: t.y, t: 0, dur: 0.42 };
      G.fx.dustRing(this.x, this.y, 24, 10); W.telegraph({ shape: 'circle', x: t.x, y: t.y, r: 150 * s.meleeRange, dur: 0.42, color: 'rgba(255,140,90,', friendly: true });
      this.inv = Math.max(this.inv, 0.5); this.skillCd = 6 * s.skillCd; G.sfx('dash');
    } else if (id === 'black') {
      const t = this.targetPoint(W, 380), R = 130 * s.zoneMul;
      W.zones.push({ x: t.x, y: t.y, r: R, t: 0, dur: s.zoneDur, tick: 0, every: 0.3, dmg: 9 * sd, slow: true, kind: 'scale', color: '#b18cff' });
      G.fx.pillar(t.x, t.y, '#c8a8ff', 0.7, 70, 640); G.fx.burstRays(t.x, t.y, 10, '#c8a8ff', 12, R * 1.2, 0.5); W.decal('rune', t.x, t.y, { r: R * 0.9, col: '#b18cff' }); G.fx.punch(0.03);
      G.fx.ring(t.x, t.y, 10, R, '#b18cff', 0.5, 8); this.skillCd = 7 * s.skillCd; G.sfx('magic');
    } else if (id === 'pale') {
      for (let i = 0; i < 2; i++) W.summon(this.x + G.rand(-40, 40), this.y + G.rand(-30, 30), false);
      G.fx.pillar(this.x, this.y, '#6ee7b7', 0.6, 60, 420); W.decal('rune', this.x, this.y, { r: 60, col: '#6ee7b7' }); for (let i = 0; i < 12; i++) G.fx.soul(this.x + G.rand(-50, 50), this.y + G.rand(-30, 30), '#8ff0c8');
      G.fx.ring(this.x, this.y, 10, 90, '#6ee7b7', 0.4, 6); this.skillCd = 6 * s.skillCd; G.sfx('summon');
    }
  }

  updateLeap(dt, W) {
    const L = this.leap, s = this.st; L.t += dt;
    const k = Math.min(1, L.t / L.dur);
    this.x = G.lerp(L.sx, L.tx, k); this.y = G.lerp(L.sy, L.ty, k); this.z = Math.sin(k * Math.PI) * 110;
    this.swing = -2 + k * 3.5;
    if (k >= 1) {
      this.leap = null; this.z = 0; W.collide(this);
      const R = 150 * s.meleeRange;
      W.circleHit(this.x, this.y, R, 52 * s.skillDmg, { kb: 380, hitstop: 0.08 });
      G.fx.shake(13); G.fx.punch(0.07); G.fx.ring(this.x, this.y, 20, R, '#ff9f7a', 0.4, 10); G.fx.dust(this.x, this.y, 16); G.fx.spark(this.x, this.y, '#ffb4a2', 18, 380); G.fx.debris(this.x, this.y, '#7a6a5a', 12); this.squash = 0.25;
      W.decal('crack', this.x, this.y, { r: R * 0.85 }); W.decal('scorch', this.x, this.y, { r: R * 0.5 }); G.fx.dustRing(this.x, this.y, R * 0.5, 18); G.fx.ring(this.x, this.y, 10, R * 1.5, '#ffd2b8', 0.55, 4); G.fx.burstRays(this.x, this.y, 10, '#ffb48a', 10, R * 1.3, 0.4);
      G.sfx('boom');
      for (let i = 1; i <= s.aftershock; i++) {
        const x = this.x, y = this.y;
        W.later(0.3 * i, () => { W.circleHit(x, y, R * 1.3, 26 * s.skillDmg, { kb: 200 }); G.fx.ring(x, y, R * 0.5, R * 1.3, '#ff9f7a', 0.35, 6); G.fx.shake(5); G.sfx('heavy'); });
      }
    }
  }

  passives(dt, W) {
    const s = this.st;
    if (s.trumpet) {
      this.trumpetT -= dt;
      if (this.trumpetT <= 0) {
        this.trumpetT = 7 / (1 + 0.3 * (s.trumpet - 1)) * (s.trumpetFast ? 0.6 : 1);
        W.circleHit(this.x, this.y, 210, 34 * s.trumpet, { kb: 420 });
        if (s.trumpetFast) for (let i = 0; i < 12; i++) W.shoot({ x: this.x, y: this.y, ang: i * G.TAU / 12, spd: 520, dmg: 12, r: 9, kind: 'orb', color: '#ffb020', life: 0.8, team: 'p', pierce: 2 });
        G.fx.ring(this.x, this.y, 20, 210, '#ffd166', 0.5, 10); G.fx.iconPop(this.x, this.y, 96, 'trumpet', 46); G.fx.pillar(this.x, this.y, '#ffd166', 0.5, 50, 420); G.fx.punch(0.03); G.sfx('boom');
      }
    }
    if (s.orbit) {
      this.orbitA += dt * 3.2;
      for (const f of this.orbits()) for (const e of W.enemies)
        if (e.alive && e.orbCd <= 0 && Math.hypot(e.x - f.x, e.y - f.y) < e.r + 16) { e.orbCd = 0.35; W.dealDamage(e, 9, { proc: false, kb: 90, ang: G.ang(this, e) }); }
    }
  }
  orbits() {
    const n = this.st.orbit, out = [];
    for (let i = 0; i < n; i++) { const a = this.orbitA + i * G.TAU / n; out.push({ x: this.x + Math.cos(a) * 75, y: this.y + Math.sin(a) * 48 }); }
    return out;
  }
  faithReady() { if (this.st.faithShield && this.faithT <= 0) { this.faithT = 4; return true; } return false; }

  hurt(dmg, W, sx, sy) {
    if (this.inv > 0 || this.leap || this.dashT > 0 || this.dead) return false;
    const s = this.st;
    if (this.shield > 0) { this.shield--; this.inv = 0.5; G.fx.ring(this.x, this.y - 20, 10, 55, '#fff1a8', 0.3, 5); G.fx.text(this.x, this.y - 60, '보호!', '#fff1a8', 18); G.sfx('ui'); return false; }
    if (s.fullArmor && G.chance(s.fullArmor)) { this.inv = 0.3; G.fx.text(this.x, this.y - 60, '전신갑주!', '#3ee07a', 18); return false; }
    const d = Math.max(1, Math.round(dmg * s.dmgTaken));
    this.hp -= d; this.flash = 0.12; this.inv = s.iframe;
    G.fx.text(this.x, this.y - 60, '-' + d, '#ff5a5a', 26); G.fx.shake(9); G.fx.flash('#ff2030', 0.12); G.sfx('hurt'); G.buzz(40); W.hitstop = 0.07; this.hurtT = 0.5;
    if (sx !== undefined) { G.fx.streak(this.x, this.y, Math.atan2(this.y - sy, this.x - sx), '#ff5a5a', 6, 420, { z: 34 }); G.fx.kick(Math.atan2(this.y - sy, this.x - sx), 6); }
    W.run.stats.taken += d;
    if (!s.noKnock && sx !== undefined) { const a = Math.atan2(this.y - sy, this.x - sx); this.vx += Math.cos(a) * 380; this.vy += Math.sin(a) * 380; }
    if (s.thorns) { W.circleHit(this.x, this.y, 115, 26 * s.thorns * (s.thornCrit ? 2.5 : 1), { kb: 260, proc: false }); G.fx.ring(this.x, this.y, 10, 115, '#7bd389', 0.3, 6); }
    if (s.reflect) { const e = W.nearestEnemy(this, 520); if (e) { W.rawDamage(e, d * s.reflect * 2, '#d0b3ff'); G.fx.spark(e.x, e.y - 20, '#d0b3ff', 10); } }
    if (this.hp <= 0) {
      if (s.revive > this.b.reviveUsed) {
        this.b.reviveUsed++; this.hp = Math.round(s.maxHp * 0.6); this.inv = 2.2;
        G.fx.text(this.x, this.y - 80, '생명의 면류관!', '#ffd166', 28, true, { icon: 'crown' }); G.fx.pillar(this.x, this.y, '#ffe9a0', 1.2, 110, 700); G.fx.burstRays(this.x, this.y, 40, '#ffe9a0', 16, 300, 0.9); G.fx.ring(this.x, this.y, 10, 260, '#ffd166', 0.7, 12); G.fx.flash('#fff6c2', 0.5); G.sfx('levelup');
        W.circleHit(this.x, this.y, 260, 0, { kb: 600, proc: false });
      } else { this.hp = 0; this.dead = true; }
    }
    return true;
  }
  heal(n, silent) {
    const v = Math.round(n * this.st.healMul); if (v <= 0) return;
    const before = this.hp; this.hp = Math.min(this.st.maxHp, this.hp + v);
    if (!silent && this.hp > before) G.fx.text(this.x, this.y - 60, '+' + (this.hp - before), '#7CFC9A', 18);
  }
  drinkPotion() {
    if (this.b.potions <= 0) { G.sfx('deny'); G.fx.text(this.x, this.y - 70, '물약 없음', '#ddd', 15); return; }
    if (this.hp >= this.st.maxHp) { G.fx.text(this.x, this.y - 70, '체력 가득', '#ddd', 15); return; }
    this.b.potions--; this.heal(this.st.maxHp * 0.35); G.sfx('heal'); G.fx.spark(this.x, this.y, '#7CFC9A', 18, 140, 0.9, 3.5, { z: 20, g: -140, up: 1.4 }); G.fx.pillar(this.x, this.y, '#7CFC9A', 0.5, 44, 260); G.fx.ring(this.x, this.y, 8, 70, '#7CFC9A', 0.4, 5);
  }
};

// ───────── 소환된 영 (청황색 말) ─────────
G.Spirit = class {
  constructor(x, y, P, temp) { Object.assign(this, { x, y, r: 13, P, temp, life: (temp ? 6 : 15) * (P.st.lifebook ? 1.6 : 1), gold: !!P.st.lifebook, anim: G.rand(0, 6), face: 0, cd: 0, target: null, flash: 0, dead: false }); }
  update(dt, W) {
    const P = this.P; this.life -= dt; this.anim += dt; this.cd -= dt; this.flash -= dt;
    if (!this.target || this.target.dead) this.target = (P.lock && !P.lock.dead) ? P.lock : W.nearestEnemy(this, 650);
    let tx = P.x + Math.cos(this.anim * 1.5) * 60, ty = P.y + Math.sin(this.anim * 1.5) * 40;
    if (this.target && this.target.alive) { tx = this.target.x; ty = this.target.y; }
    const a = Math.atan2(ty - this.y, tx - this.x), d = Math.hypot(tx - this.x, ty - this.y);
    if (d > 20) { this.x += Math.cos(a) * 270 * dt; this.y += Math.sin(a) * 270 * dt; this.face = a; }
    const t = this.target;
    if (t && t.alive && G.dist(this, t) < t.r + this.r + 14 && this.cd <= 0) {
      this.cd = 0.55;
      W.dealDamage(t, 9 * P.st.summonDmg, { kb: 60, proc: false, ang: a, poison: P.st.summonPoison });
      G.fx.spark(t.x, t.y - 20, '#6ee7b7', 5, 150);
    }
    if (this.life <= 0) {
      this.dead = true;
      if (P.st.summonBurst) { W.circleHit(this.x, this.y, 95, 22 * P.st.summonBurst, { proc: false, kb: 150 }); G.fx.ring(this.x, this.y, 10, 95, '#6ee7b7', 0.35, 6); G.sfx('boom'); }
      else G.fx.spark(this.x, this.y - 20, '#d8fff0', 10, 120);
    }
  }
};
