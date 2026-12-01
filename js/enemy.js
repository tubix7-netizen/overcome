'use strict';
// ───────── 일반 적 ─────────
G.Enemy = class {
  constructor(def, look, x, y, m) {
    Object.assign(this, {
      x, y, z: 0, kx: 0, ky: 0, r: def.r, ai: def.ai, look, name: look.name, dmg: def.dmg * m.dmg, spd: def.spd * m.spd * G.rand(0.9, 1.1),
      gold: def.gold, xp: def.xp, state: 'move', t: G.rand(0.4, 1.2), anim: G.rand(0, 9), face: 0, flash: 0, windup: 0,
      burn: null, poison: null, slowT: 0, stun: 0, squash: 0, spawn: 0.7, elite: !!m.elite, moving: false, orbCd: 0, dead: false, atkAng: 0, strafe: G.chance(0.5) ? 1 : -1,
    });
    this.maxHp = Math.round(def.hp * m.hp);
    if (this.elite) { this.maxHp = Math.round(this.maxHp * 2.4); this.r *= 1.25; this.dmg *= 1.3; this.gold *= 4; this.xp *= 3; this.spd *= 1.05; }
    this.hp = this.maxHp;
  }
  get alive() { return !this.dead && this.spawn <= 0; }
  hurt(d, W, o = {}) {
    if (!this.alive) return;
    this.hp -= d; this.flash = 0.1; this.squash = 0.18;
    if (o.kb && !this.isBoss) {
      const kr = this.ai === 'tank' ? 0.25 : this.elite ? 0.5 : 1, a = o.ang ?? 0;
      this.kx += Math.cos(a) * o.kb * kr; this.ky += Math.sin(a) * o.kb * kr;
    }
    if (this.hp <= 0) W.kill(this);
  }
  statusTick(dt, W) {
    this.anim += dt; this.flash -= dt; this.orbCd -= dt; this.slowT -= dt; if (this.strikeT > 0) this.strikeT -= dt;
    this.squash *= Math.pow(0.001, dt);
    for (const k of ['burn', 'poison']) {
      const s = this[k]; if (!s) continue;
      s.t -= dt; s.tick -= dt;
      if (s.tick <= 0) { s.tick = 0.5; W.rawDamage(this, s.dps * 0.5, k === 'burn' ? '#ff9f43' : '#7bd389'); if (this.dead) return; }
      if (s.t <= 0) this[k] = null;
    }
  }
  moveTo(a, sp, dt) { this.x += Math.cos(a) * sp * dt; this.y += Math.sin(a) * sp * dt; this.moving = true; this.face = a; }
  update(dt, W) {
    this.statusTick(dt, W); if (this.dead) return;
    if (this.spawn > 0) { this.spawn -= dt; return; }
    this.x += this.kx * dt; this.y += this.ky * dt; const kd = Math.pow(0.002, dt); this.kx *= kd; this.ky *= kd;
    this.moving = false;
    if (this.stun > 0) { this.stun -= dt; W.collide(this); return; }
    const P = W.player, d = G.dist(this, P), a = G.ang(this, P), sp = this.spd * (this.slowT > 0 ? 0.5 : 1);
    this.t -= dt;
    if (this.windup > 0) this.windup -= dt;
    switch (this.ai) {
      case 'melee': case 'swarm': {
        if (this.state === 'move') {
          if (d > this.r + P.r + 26) this.moveTo(a, sp, dt);
          else if (this.t <= 0) {
            this.state = 'windup'; this.atkAng = a; this.face = a; this.windup = this.ai === 'swarm' ? 0.32 : 0.45;
            W.telegraph({ shape: 'cone', x: this.x, y: this.y, ang: a, len: this.r + 55, arc: 1.7, dur: this.windup, owner: this, follow: this });
          } else this.face = a;
        } else if (this.state === 'windup' && this.windup <= 0) {
          W.hitPlayerCone(this.x, this.y, this.atkAng, this.r + 55, 1.7, this.dmg, this);
          G.fx.slash(this.x, this.y, this.atkAng, this.r + 50, 1.7, '#ff5a5a', 0.15, 0.4); this.strikeT = 0.2; G.sfx('slash');
          this.state = 'move'; this.t = G.rand(0.6, 1.0); this.stun = 0.3;
        }
        break;
      }
      case 'ranged': {
        if (this.state === 'move') {
          if (d < 230) this.moveTo(a + Math.PI, sp, dt);
          else if (d > 400) this.moveTo(a, sp, dt);
          else { this.moveTo(a + this.strafe * Math.PI / 2, sp * 0.5, dt); if (G.chance(dt * 0.4)) this.strafe *= -1; }
          this.face = a;
          if (this.t <= 0 && d < 650) { this.state = 'windup'; this.windup = 0.55; W.telegraph({ shape: 'line', x: this.x, y: this.y, ang: a, len: 320, w: 10, dur: 0.55, owner: this, follow: this, track: true }); }
        } else if (this.state === 'windup') {
          this.face = a;
          if (this.windup <= 0) { W.ebullet(this, a, 320, this.dmg); if (this.elite) { W.ebullet(this, a - 0.25, 320, this.dmg); W.ebullet(this, a + 0.25, 320, this.dmg); } G.sfx('shoot'); this.state = 'move'; this.t = G.rand(1.6, 2.4); }
        }
        break;
      }
      case 'charge': {
        if (this.state === 'move') {
          if (d > 300) this.moveTo(a, sp, dt); else this.face = a;
          if (this.t <= 0 && d < 420) { this.state = 'windup'; this.atkAng = a; this.windup = 0.7; W.telegraph({ shape: 'line', x: this.x, y: this.y, ang: a, len: 360, w: this.r * 2.2, dur: 0.7, owner: this, follow: this }); }
        } else if (this.state === 'windup' && this.windup <= 0) { this.state = 'dash'; this.dashT = 0.45; this.hitP = false; G.sfx('dash'); }
        else if (this.state === 'dash') {
          this.dashT -= dt; this.moveTo(this.atkAng, 760, dt);
          if (!this.hitP && d < this.r + P.r + 8) { this.hitP = true; P.hurt(this.dmg, W, this.x, this.y); }
          if (Math.random() < 0.6) G.fx.dust(this.x, this.y, 1);
          if (this.dashT <= 0) { this.state = 'move'; this.stun = 0.7; this.t = G.rand(1.4, 2.2); G.fx.dustRing(this.x, this.y, 24, 8); }
          W.hitPropsCircle(this.x, this.y, this.r);
        }
        break;
      }
      case 'caster': {
        if (this.state === 'move') {
          const want = d < 260 ? a + Math.PI : d > 420 ? a : a + this.strafe * Math.PI / 2;
          this.moveTo(want, sp * 0.8, dt); this.face = a;
          if (this.t <= 0 && d < 700) { this.state = 'windup'; this.windup = 0.6; }
        } else if (this.state === 'windup' && this.windup <= 0) {
          if (G.chance(0.5)) { for (let i = -1; i <= 1; i++) W.ebullet(this, a + i * 0.3, 200, this.dmg, { homing: 1.2, life: 3 }); }
          else { const n = this.elite ? 12 : 8, o = G.rand(0, 1); for (let i = 0; i < n; i++) W.ebullet(this, o + i * G.TAU / n, 190, this.dmg); }
          G.sfx('magic'); this.state = 'move'; this.t = G.rand(2.4, 3.2); this.strafe *= -1;
        }
        break;
      }
      case 'tank': {
        if (this.state === 'move') {
          if (d > 90) this.moveTo(a, sp, dt); else this.face = a;
          if (d < 140 && this.t <= 0) { this.state = 'windup'; this.windup = 0.85; W.telegraph({ shape: 'circle', x: this.x, y: this.y, r: 120, dur: 0.85, owner: this, follow: this }); }
        } else if (this.state === 'windup' && this.windup <= 0) {
          W.hitPlayerCircle(this.x, this.y, 120, this.dmg, this); this.strikeT = 0.2; W.decal('crack', this.x + Math.cos(this.face) * 24, this.y + Math.sin(this.face) * 16, { r: 60 }); W.hitPropsCircle(this.x, this.y, 120);
          G.fx.ring(this.x, this.y, 20, 120, '#ffcf8a', 0.35, 8); G.fx.dust(this.x, this.y, 12); G.fx.debris(this.x + Math.cos(this.face) * 30, this.y + Math.sin(this.face) * 20, '#7a6a5a', 8); G.fx.shake(7); G.sfx('boom');
          this.state = 'move'; this.t = G.rand(1.5, 2.0); this.stun = 0.5;
        }
        break;
      }
      case 'bomber': {
        if (this.state === 'move') {
          this.moveTo(a, sp, dt);
          if (d < 75) { this.state = 'fuse'; this.windup = 0.7; W.telegraph({ shape: 'circle', x: this.x, y: this.y, r: 90, dur: 0.7, owner: this, follow: this }); }
        } else if (this.state === 'fuse') {
          this.squash = Math.sin(this.anim * 40) * 0.12;
          if (this.windup <= 0) {
            W.hitPlayerCircle(this.x, this.y, 90, this.dmg, this);
            G.fx.spark(this.x, this.y, '#ffb020', 26, 340, 0.6, 5, { z: 16 }); G.fx.ring(this.x, this.y, 10, 95, '#ffb020', 0.35, 8); G.fx.muzzle(this.x, this.y, 16, '#ffb020', 3); G.fx.debris(this.x, this.y, G.shade(this.look.c, -0.3), 10); G.fx.shake(7); G.sfx('boom'); W.decal('scorch', this.x, this.y, { r: 75 });
            this.selfDestruct = true; W.kill(this);
          }
        }
        break;
      }
    }
    W.collide(this);
  }
};

// ───────── 보스 ─────────
G.Boss = class extends G.Enemy {
  constructor(stage, x, y, m, W, def) {
    const d = def || stage.boss;
    super({ hp: d.hp, spd: d.spd, dmg: 13, r: d.r, ai: 'boss', gold: 0, xp: 40 }, { name: d.name }, x, y, { ...m, elite: false });
    this.def = d; this.stage = stage; this.isBoss = true; this.spawn = 0; this.queue = []; this.gen = null; this.wait = 0;
    this.rest = 2.2; this.phase2 = false; this.extra = W.diff.bossExtra; this.mirrorCls = W.player.b.cls; this.fade = 0;
  }
  nextPattern() {
    if (!this.queue.length) { this.queue = G.shuffle([...this.def.patterns]); if (this.extra) this.queue.push(G.pick(['rain', 'ring', 'aimed'])); }
    return this.queue.pop();
  }
  update(dt, W) {
    this.statusTick(dt, W); if (this.dead) return;
    const P = W.player; this.moving = false; if (this.windup > 0) this.windup -= dt;
    if (!this.phase2 && this.hp < this.maxHp * 0.5) {
      this.phase2 = true; this.gen = null; this.windup = 0; this.dashing = null; this.jump = null; this.fade = 0; this.rest = 1.2;
      G.fx.text(this.x, this.y - this.r * 3, '분노!', '#ff5a5a', 34, true); { const tk = G.BOSS_TALK[this.stage.id]; if (tk && !this.def.mini) W.say(this.def.name, tk.rage, this.def.a); } G.fx.shake(12); G.fx.flash('#ff3030', 0.25); G.sfx('boss');
      W.clearEnemyShots();
    }
    if (this.dashing) {
      const D = this.dashing; D.t -= dt; this.moveTo(D.a, D.sp, dt);
      if (!D.hit && G.dist(this, P) < this.r + P.r) { D.hit = true; P.hurt(this.dmg * 1.2, W, this.x, this.y); }
      if (Math.random() < 0.7) G.fx.dust(this.x, this.y, 2);
      const hitWall = W.lay ? !W.walkable(this.x + Math.cos(D.a) * (this.r + 10), this.y + Math.sin(D.a) * (this.r + 10), 0) : this.x < this.r + 5 || this.x > W.w - this.r - 5 || this.y < this.r + 5 || this.y > W.h - this.r - 5;
      if (D.t <= 0 || hitWall) { this.dashing = null; if (hitWall) { G.fx.shake(8); G.sfx('heavy'); } }
    }
    if (this.jump) { const J = this.jump; J.t += dt; const k = Math.min(1, J.t / J.dur); this.x = G.lerp(J.sx, J.tx, k); this.y = G.lerp(J.sy, J.ty, k); this.z = Math.sin(k * Math.PI) * 160; }
    else this.z = 0;
    if (this.gen) {
      this.wait -= dt;
      while (this.gen && this.wait <= 0) {
        const r = this.gen.next();
        if (r.done) { this.gen = null; this.rest = (this.phase2 ? 0.55 : 0.95) * G.rand(0.8, 1.2) * (this.extra ? 0.8 : 1) * (1 - Math.min(0.3, W.tier * 0.03)); }
        else this.wait += r.value || 0;
      }
    } else {
      const d = G.dist(this, P), a = G.ang(this, P);
      if (d > 300) this.moveTo(a, this.spd, dt);
      else if (d < 160) this.moveTo(a + Math.PI, this.spd * 0.6, dt);
      else { this.moveTo(a + Math.PI / 2, this.spd * 0.4, dt); }
      this.face = a; this.rest -= dt;
      if (this.rest <= 0) { const p = this.nextPattern(); this.gen = (G.PATTERNS[p] || G.PATTERNS.aimed)(this, W, P); this.wait = 0; }
    }
    if (!this.jump) W.collide(this);
  }
};

// ───────── 보스 패턴 (제너레이터: yield 대기초) ─────────
const PAT = G.PATTERNS = {};
const pw = b => (b.phase2 ? 1.35 : 1) * (b.extra ? 1.2 : 1);
PAT.aimed = function* (b, W, P) {
  const n = b.phase2 ? 3 : 2;
  for (let k = 0; k < n; k++) {
    b.windup = 0.45; yield 0.45; b.windup = 0;
    const a = G.ang(b, P), m = Math.round(5 * pw(b)) | 1;
    for (let i = 0; i < m; i++) W.ebullet(b, a + (i - (m - 1) / 2) * 0.15, 340, b.dmg * 0.8);
    G.sfx('shoot'); yield 0.35;
  }
};
PAT.ring = function* (b, W, P) {
  b.windup = 0.6; yield 0.6; b.windup = 0;
  const waves = b.phase2 ? 3 : 2;
  for (let w = 0; w < waves; w++) {
    const n = Math.round(16 * pw(b)), off = w * 0.2;
    for (let i = 0; i < n; i++) W.ebullet(b, off + i * G.TAU / n, 240, b.dmg * 0.8);
    G.fx.ring(b.x, b.y, 10, 90, b.def.a, 0.3); G.sfx('magic'); yield 0.5;
  }
};
PAT.spiral = function* (b, W, P) {
  b.windup = 0.5; yield 0.5; b.windup = 0;
  const dur = b.phase2 ? 3 : 2.4, arms = b.phase2 || b.extra ? 3 : 2; let a = G.rand(0, 6);
  for (let t = 0; t < dur; t += 0.1) { for (let k = 0; k < arms; k++) W.ebullet(b, a + k * G.TAU / arms, 230, b.dmg * 0.7); a += 0.28; if (t % 0.3 < 0.1) G.sfx('tele'); yield 0.1; }
};
PAT.charge = function* (b, W, P) {
  const n = b.phase2 ? 4 : 3;
  for (let k = 0; k < n; k++) {
    const a = G.ang(b, P); b.face = a; b.windup = 0.6;
    W.telegraph({ shape: 'line', x: b.x, y: b.y, ang: a, len: 560, w: b.r * 1.6, dur: 0.6, owner: b });
    yield 0.6; b.windup = 0; b.dashing = { a, t: 0.45, sp: 1250, hit: false }; G.sfx('dash');
    yield 0.6;
  }
};
PAT.slam = function* (b, W, P) {
  const n = b.phase2 ? 3 : 2;
  for (let k = 0; k < n; k++) {
    const tx = G.clamp(P.x + P.vx * 0.25, 80, W.w - 80), ty = G.clamp(P.y + P.vy * 0.25, 80, W.h - 80);
    W.telegraph({ shape: 'circle', x: tx, y: ty, r: 150, dur: 0.85, owner: b });
    b.jump = { sx: b.x, sy: b.y, tx, ty, t: 0, dur: 0.85 }; yield 0.85;
    b.jump = null; b.x = tx; b.y = ty; b.z = 0;
    W.hitPlayerCircle(tx, ty, 150, b.dmg * 1.3, b);
    G.fx.shake(12); G.fx.ring(tx, ty, 20, 150, b.def.a, 0.4, 10); G.fx.dustRing(tx, ty, 90, 16); G.fx.debris(tx, ty, '#6a5a4a', 12); G.sfx('boom'); W.decal('crack', tx, ty, { r: 120 }); W.hitPropsCircle(tx, ty, 150); G.fx.punch(0.04);
    if (b.phase2 || b.extra) for (let i = 0; i < 12; i++) W.ebullet(b, i * G.TAU / 12, 260, b.dmg * 0.7);
    yield 0.55;
  }
};
PAT.summon = function* (b, W, P) {
  b.windup = 0.7; G.sfx('summon'); yield 0.7; b.windup = 0;
  const n = Math.min(b.phase2 ? 5 : 3, 9 - W.enemies.length);
  for (let i = 0; i < n; i++) { const a = G.rand(0, G.TAU); W.spawnMob(b.stage.mobs[b.def.minion], G.clamp(b.x + Math.cos(a) * 170, 60, W.w - 60), G.clamp(b.y + Math.sin(a) * 120, 60, W.h - 60)); }
  yield 0.8;
};
PAT.rain = function* (b, W, P) {
  const n = Math.round((b.phase2 ? 13 : 9) * (b.extra ? 1.2 : 1));
  b.windup = 0.4; yield 0.4; b.windup = 0;
  for (let i = 0; i < n; i++) {
    const x = i === 0 ? P.x : P.x + G.rand(-170, 170) + P.vx * 0.3, y = i === 0 ? P.y : P.y + G.rand(-120, 120) + P.vy * 0.3;
    W.telegraph({ shape: 'circle', x, y, r: 70, dur: 0.9, owner: b, onDone: () => { W.hitPlayerCircle(x, y, 70, b.dmg, null); G.fx.spark(x, y, b.def.a, 12, 260, 0.45, 4, { z: 10 }); G.fx.ring(x, y, 10, 70, b.def.a, 0.3); G.fx.pillar(x, y, b.def.a, 0.35, 40, 500); W.decal('scorch', x, y, { r: 40 }); W.hitPropsCircle(x, y, 70); G.sfx('boom'); } });
    yield 0.15;
  }
  yield 0.9;
};
PAT.lines = function* (b, W, P) {
  const n = b.phase2 ? 5 : 3;
  for (let i = 0; i < n; i++) {
    const base = G.ang(b, P), cnt = b.phase2 ? 3 : 2;
    for (let k = 0; k < cnt; k++) {
      const a = base + k * Math.PI / cnt, x = b.x, y = b.y;
      W.telegraph({ shape: 'line', x, y, ang: a, len: 1500, w: 46, both: true, dur: 0.95, owner: b, onDone: () => { W.hitPlayerLine(x, y, a, 1500, 46, b.dmg * 1.1, true); W.beam(x, y, a, 1500, 46, b.def.a, true); } });
    }
    b.windup = 0.95; yield 0.95; b.windup = 0; G.fx.shake(8); G.sfx('boom'); yield 0.45;
  }
};
PAT.cage = function* (b, W, P) {
  const rounds = b.phase2 ? 2 : 1;
  for (let r = 0; r < rounds; r++) {
    b.windup = 0.5; yield 0.5; b.windup = 0;
    const n = 28, R = 320, gap = G.randi(0, n - 1);
    for (let i = 0; i < n; i++) { if (Math.abs(i - gap) <= 1 || Math.abs(i - gap) >= n - 1) continue; const a = i * G.TAU / n; W.ebulletAt(P.x + Math.cos(a) * R, P.y + Math.sin(a) * R * 0.85, a + Math.PI, 105, b.dmg * 0.8, { life: 3.4, color: '#9ad0ff' }); }
    G.sfx('magic'); G.fx.text(P.x, P.y - 90, '옥에 갇혔다!', '#9ad0ff', 20);
    yield 1.4;
  }
  yield* PAT.aimed(b, W, P);
};
PAT.charm = function* (b, W, P) {
  b.windup = 0.5; yield 0.5; b.windup = 0; G.fx.text(b.x, b.y - b.r * 3, '이리 오렴~', '#ff8fd8', 22);
  for (let t = 0; t < 2.0; t += 0.1) {
    W.pull = { x: b.x, y: b.y, f: b.phase2 ? 170 : 130 };
    if (Math.round(t * 10) % 4 === 0) { const a = G.ang(b, P); for (let k = -1; k <= 1; k++) W.ebullet(b, a + k * 0.35, 250, b.dmg * 0.7, { kind: 'heart', r: 11 }); }
    yield 0.1;
  }
  W.pull = null;
};
PAT.thief = function* (b, W, P) {
  const n = b.phase2 ? 3 : 2;
  for (let k = 0; k < n; k++) {
    b.fade = 1; G.fx.spark(b.x, b.y - 30, '#55554a', 20, 200, 0.6, 7, { glow: false }); yield 0.5;
    const a = P.aim + Math.PI;
    b.x = G.clamp(P.x + Math.cos(a) * 115, 70, W.w - 70); b.y = G.clamp(P.y + Math.sin(a) * 100, 70, W.h - 70); b.fade = 0;
    G.fx.text(b.x, b.y - b.r * 3, '도둑같이!', '#d9ed92', 20);
    W.telegraph({ shape: 'circle', x: b.x, y: b.y, r: 135, dur: 0.6, owner: b }); b.windup = 0.6; yield 0.6; b.windup = 0;
    W.hitPlayerCircle(b.x, b.y, 135, b.dmg * 1.2, b); G.fx.ring(b.x, b.y, 10, 135, '#d9ed92', 0.35, 8); G.fx.shake(8); G.sfx('boom');
    yield 0.5;
  }
};
PAT.gold = function* (b, W, P) {
  b.windup = 0.5; yield 0.5; b.windup = 0;
  const n = b.phase2 ? 4 : 3;
  for (let w = 0; w < n; w++) {
    const a = G.ang(b, P);
    for (let i = 0; i < 10; i++) W.ebullet(b, a + G.rand(-0.9, 0.9), G.rand(180, 330), b.dmg * 0.7, { kind: 'coin', r: 10, dropGold: 0.3 });
    G.sfx('coin'); yield 0.45;
  }
};
PAT.mirror = function* (b, W, P) {
  const c = b.mirrorCls;
  G.fx.text(b.x, b.y - 90, '…따라 해 볼까?', '#c9b6ff', 18);
  if (c === 'red') yield* PAT.slam(b, W, P);
  else if (c === 'pale') yield* PAT.summon(b, W, P);
  else if (c === 'black') yield* PAT.rain(b, W, P);
  else if (c === 'white') {
    for (let k = 0; k < (b.phase2 ? 4 : 3); k++) { b.windup = 0.35; yield 0.35; b.windup = 0; const a = G.ang(b, P); for (let i = -2; i <= 2; i++) W.ebullet(b, a + i * 0.12, 560, b.dmg * 0.7, { kind: 'arrow', color: '#b8a1ff' }); G.sfx('shoot'); yield 0.3; }
  } else {
    yield* PAT.charge(b, W, P);
    W.telegraph({ shape: 'circle', x: b.x, y: b.y, r: 150, dur: 0.55, owner: b, follow: b }); b.windup = 0.55; yield 0.55; b.windup = 0;
    W.hitPlayerCircle(b.x, b.y, 150, b.dmg, b); G.fx.slash(b.x, b.y, 0, 150, G.TAU, 'rgba(184,161,255,0.8)', 0.3, 0.4); G.sfx('heavy'); yield 0.4;
  }
};
