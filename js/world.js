'use strict';
// ───────── 방(전투 공간): 웨이브, 전투 판정, 투사체, 보상, 문 ─────────
G.World = class {
  constructor(game, stage, roomIdx, reward) {
    Object.assign(this, {
      g: game, run: game.run, diff: G.DIFFS[game.run.diff], stage, th: stage.theme, roomIdx, type: G.ROOMS[roomIdx], reward,
      tier: game.run.cleared.length, enemies: [], allies: [], pshots: [], eshots: [], zones: [], tele: [], beams: [], bolts: [],
      pickups: [], doors: [], pillars: [], timers: [], rewardQueue: [], time: 0, hitstop: 0, pull: null, state: 'fight', ctl: null, msgCd: 0,
    });
    if (reward === 'hub') this.type = 'hub';
    else if (reward === 'secret') { this.type = 'event'; this.eventKind = 'secret'; }
    else if ((reward === 'altar' || (G.isEventReward && G.isEventReward(reward))) && this.type === 'fight') { this.type = 'event'; this.eventKind = reward; }
    if (reward === 'trial' && this.type === 'fight') this.trial = true;
    const calm = this.type === 'shop' || this.type === 'event' || this.type === 'hub';
    this.w = calm ? 1300 : this.type === 'boss' ? 1700 : 1900;
    this.h = calm ? 880 : this.type === 'boss' ? 1150 : 1250;
    this.lay = G.makeLayout ? G.makeLayout(this) : null;
    if (this.lay) { this.w = this.lay.w; this.h = this.lay.h; }
    const P = this.player = game.player;
    Object.assign(P, { x: this.lay ? this.lay.start.x : this.w / 2, y: this.lay ? this.lay.start.y : this.h - 90, vx: 0, vy: 0, z: 0, lock: null, leap: null, dashT: 0, trail: [], dead: false, aim: -Math.PI / 2 });
    P.shield = P.st.roomShield; P.inv = 1.0; P.autoT = null;
    this.cam = { x: P.x, y: P.y - 200 }; this.slowmo = 0; this.corpseFx = true;
    this.makePillars();
    if (this.type === 'fight' || this.type === 'elite') this.setupFight(this.type === 'elite');
    else if (this.type === 'shop') { this.state = 'shop'; this.merchant = { x: this.w / 2, y: this.h * 0.42 }; this.shopItems = G.rollShop(this.run.build, this.tier); this.shopRerolls = 0; this.spawnDoors(); }
    else if (this.type === 'event') { if (this.eventKind === 'altar' || !this.eventKind) this.altar = { x: this.w / 2, y: this.h * 0.42, used: false }; this.setupSpecial(); this.spawnDoors(); }
    else if (this.type === 'hub') this.setupHub();
    this.setupTraps();
    if (this.type === 'boss') { this.state = 'intro'; this.introT = 2.6; this.spawnBosses(); G.sfx('boss'); }
  }
  makePillars() {
    const add = (x, y, r = 30, broken = G.chance(0.3)) => this.pillars.push({ x, y, r, h: G.rand(100, 130), broken });
    if (this.type === 'boss') { for (const [fx, fy] of [[0.2, 0.3], [0.8, 0.3], [0.2, 0.75], [0.8, 0.75]]) add(this.w * fx, this.h * fy, 32, false); return; }
    if (this.type === 'shop' || this.type === 'event') { add(160, 220, 28, false); add(this.w - 160, 220, 28, false); return; }
    if (this.type === 'hub') { for (const [fx, fy] of [[0.36, 0.25], [0.64, 0.25], [0.36, 0.62], [0.64, 0.62]]) add(this.w * fx, this.h * fy, 28, false); return; }
    const n = G.randi(3, 6);
    for (let i = 0, tries = 0; i < n && tries < 80; tries++) {
      const x = G.rand(170, this.w - 170), y = G.rand(220, this.h - 220);
      if (Math.hypot(x - this.w / 2, y - (this.h - 90)) < 260) continue;
      if (this.pillars.some(p => Math.hypot(p.x - x, p.y - y) < 260)) continue;
      add(x, y); i++;
    }
  }
  mult() { const t = this.tier, D = this.diff; return { hp: D.hp * Math.pow(D.hpG, t), dmg: D.dmg * Math.pow(D.dmgG, t), spd: D.spd * (1 + 0.012 * t), elite: G.chance(D.elite + t * 0.015 + (this.eliteRoom ? 0.1 : 0)) }; }
  bossMult() { const t = this.tier, D = this.diff, ease = Math.min(1, 0.8 + t * 0.1); return { hp: D.hp * Math.pow(D.hpG + 0.05, t) * ease, dmg: D.dmg * Math.pow(D.dmgG - 0.01, t) * ease, spd: D.spd }; }
  setupFight(elite) {
    if (this.trial) elite = true;
    const t = this.tier, D = this.diff, n = this.trial ? 4 : elite ? 3 : (t >= 4 ? 3 : 2);
    this.eliteRoom = elite; this.waves = []; this.waveIdx = 0; this.waveDelay = 1.0;
    for (let i = 0; i < n; i++) this.waves.push(Math.round((3.5 + t * 0.45 + i + (this.trial ? 2 : 0)) * D.count * (elite ? 1.15 : 1)));
  }
  spawnPoint(minD = 260) {
    const P = this.player;
    for (let i = 0; i < 40; i++) {
      const x = G.rand(80, this.w - 80), y = G.rand(80, this.h - 80);
      if (Math.hypot(x - P.x, y - P.y) > minD && !this.pillars.some(p => Math.hypot(p.x - x, p.y - y) < p.r + 40)) return { x, y };
    }
    return { x: this.w / 2, y: 120 };
  }
  spawnWave() {
    const n = this.waves[this.waveIdx++], mobs = this.mobPool ? this.mobPool() : this.stage.mobs;
    for (let i = 0; i < n; i++) {
      const look = G.pick(mobs), p = this.spawnPoint();
      if (look.t === 'swarm') for (let k = 0; k < 3; k++) this.spawnMob(look, p.x + G.rand(-40, 40), p.y + G.rand(-30, 30));
      else this.spawnMob(look, p.x, p.y, this.eliteRoom && i === 0);
    }
  }
  spawnMob(look, x, y, forceElite) {
    const m = this.mult(); if (forceElite) m.elite = true; if (look.t === 'swarm') m.elite = false;
    const e = new G.Enemy(G.MOBS[look.t], look, x, y, m); this.enemies.push(e); return e;
  }

  // ── 판정 ──
  collide(o) {
    o.x = G.clamp(o.x, o.r, this.w - o.r); o.y = G.clamp(o.y, o.r, this.h - o.r);
    for (const p of this.pillars) {
      const dx = o.x - p.x, dy = o.y - p.y, d = Math.hypot(dx, dy), m = p.r + o.r;
      if (d < m && d > 0.01) { o.x = p.x + dx / d * m; o.y = p.y + dy / d * m; }
    }
  }
  dealDamage(e, base, o = {}) {
    if (!e.alive || (e.isBoss && this.state === 'intro')) return 0;
    const P = this.player, s = P.st;
    let d = base * s.atk * P.conqMul();
    if (s.rage && P.hp < s.maxHp * 0.5) d *= 1 + s.rage;
    const crit = !o.noCrit && Math.random() < s.crit; if (crit) d *= s.critDmg; this.lastCrit = crit;
    d *= G.rand(0.92, 1.08);
    const ha = o.ang ?? G.ang(P, e); e.hitAng = ha;
    e.hurt(d, this, { kb: o.kb, ang: ha });
    const hz = e.isBoss ? e.r * 1.4 : 28, hx = e.x - Math.cos(ha) * e.r * 0.4, hy = e.y - Math.sin(ha) * e.r * 0.3;
    if (G.settings.dmgNum) G.fx.text(e.x, e.y - this.spriteH(e) + 10, Math.round(d) + (crit ? '!' : ''), crit ? '#ffc93c' : '#ffffff', crit ? 30 : 21, false, { crit });
    G.fx.streak(hx, hy, ha, crit ? '#ffe28a' : '#ffffff', crit ? 9 : 5, crit ? 620 : 480, { z: hz, spread: 0.6 });
    G.fx.impact(hx, hy, hz, crit ? '#ffc93c' : (e.look && e.look.c) || '#fff', crit ? 1.3 : 0.85);
    if (o.kb && o.kb > 150) G.fx.kick(ha, crit ? 5 : 3);
    G.sfx(crit ? 'crit' : 'hit');
    if (o.hitstop) this.hitstop = Math.max(this.hitstop, o.hitstop * (crit ? 1.6 : 1));
    if (crit) G.fx.shake(4);
    this.run.stats.dealt += d;
    if (s.lifesteal) { P.lsAcc = (P.lsAcc || 0) + d * s.lifesteal; if (P.lsAcc >= 1) { P.heal(Math.floor(P.lsAcc), true); P.lsAcc %= 1; } }
    if (o.proc !== false) {
      if (s.burn) e.burn = { t: 3, tick: 0.5, dps: base * s.atk * s.burn / 3 };
      if (s.chain && Math.random() < s.chain) this.chain(e, d * 0.5);
    }
    if (o.poison) e.poison = { t: 4, tick: 0.5, dps: (6 + e.maxHp * 0.015) * o.poison };
    return d;
  }
  rawDamage(e, d, color = '#fff') { if (!e.alive) return; e.hurt(d, this, {}); if (G.settings.dmgNum) G.fx.text(e.x, e.y - e.r * 2, Math.round(d), color, 15); this.run.stats.dealt += d; }
  chain(from, d) {
    let cur = from; const hit = new Set([from]);
    for (let i = 0; i < 3; i++) {
      let best = null, bd = 240;
      for (const e of this.enemies) if (e.alive && !hit.has(e)) { const dd = G.dist(cur, e); if (dd < bd) { bd = dd; best = e; } }
      if (!best) break;
      this.bolts.push({ x1: cur.x, y1: cur.y - cur.r, x2: best.x, y2: best.y - best.r, t: 0.2 });
      const s = this.player.st;
      hit.add(best); this.rawDamage(best, d * s.chainMul, '#9ad0ff'); cur = best;
      if (s.chainBurn && best.alive) best.burn = { t: 3, tick: 0.5, dps: d * 0.35 };
    }
  }
  melee(P, a, range, arc, dmg, o) {
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const d = G.dist(P, e), ea = G.ang(P, e);
      if (d < range + e.r * 0.8 && (Math.abs(G.angDiff(a, ea)) < arc / 2 + Math.atan2(e.r, Math.max(1, d)) || d < e.r + 14)) this.dealDamage(e, dmg, { ...o, ang: ea });
    }
  }
  circleHit(x, y, r, dmg, o = {}) {
    for (const e of this.enemies) {
      if (!e.alive || Math.hypot(e.x - x, e.y - y) > r + e.r) continue;
      const ang = Math.atan2(e.y - y, e.x - x);
      if (dmg > 0) this.dealDamage(e, dmg, { ...o, ang }); else if (!e.isBoss) { e.kx += Math.cos(ang) * (o.kb || 0); e.ky += Math.sin(ang) * (o.kb || 0); }
    }
  }
  hitPlayerCircle(x, y, r, dmg, src) { const P = this.player; if (Math.hypot(P.x - x, P.y - y) < r + P.r * 0.5) P.hurt(dmg, this, src ? src.x : x, src ? src.y : y); }
  hitPlayerCone(x, y, a, len, arc, dmg, src) { const P = this.player, d = Math.hypot(P.x - x, P.y - y); if (d < len + P.r * 0.5 && Math.abs(G.angDiff(a, Math.atan2(P.y - y, P.x - x))) < arc / 2) P.hurt(dmg, this, src.x, src.y); }
  hitPlayerLine(x, y, a, len, w, dmg, both) {
    const P = this.player, dx = P.x - x, dy = P.y - y, along = dx * Math.cos(a) + dy * Math.sin(a), perp = Math.abs(-dx * Math.sin(a) + dy * Math.cos(a));
    if (perp < w / 2 + P.r * 0.5 && (both ? Math.abs(along) < len : along > -10 && along < len)) P.hurt(dmg, this, x, y);
  }
  telegraph(o) { this.tele.push({ t: 0, color: 'rgba(255,60,70,', ...o }); }
  beam(x, y, a, len, w, color, both) { this.beams.push({ x, y, a, len, w, color, both, t: 0.3 }); }
  later(t, fn) { this.timers.push({ t, fn }); }
  shoot(o) { this.pshots.push({ h: 18, hit: new Set(), ...o, vx: Math.cos(o.ang) * o.spd, vy: Math.sin(o.ang) * o.spd }); }
  ebulletAt(x, y, ang, spd, dmg, o = {}) {
    const s = spd * this.diff.shot * (1 + 0.025 * this.tier);
    this.eshots.push({ x, y, h: 22, vx: Math.cos(ang) * s, vy: Math.sin(ang) * s, spd: s, dmg, r: o.r || 8, kind: o.kind || 'bullet', life: o.life || 4, homing: o.homing || 0, dropGold: o.dropGold || 0, color: o.color, fx: o.fx, team: 'e' });
  }
  ebullet(from, ang, spd, dmg, o) { this.ebulletAt(from.x + Math.cos(ang) * (from.r * 0.6), from.y + Math.sin(ang) * (from.r * 0.4), ang, spd, dmg, o); }
  clearEnemyShots() { for (const b of this.eshots) G.fx.spark(b.x, b.y - b.h, '#ffd6e0', 2, 80); this.eshots = []; }
  summon(x, y, temp) {
    const P = this.player, perm = this.allies.filter(a => !a.temp && !a.dead);
    if (!temp && perm.length >= P.st.maxSummons) perm[0].life = Math.min(perm[0].life, 0.01);
    this.allies.push(new G.Spirit(x, y, P, temp));
    G.fx.spark(x, y - 20, '#6ee7b7', 10, 160);
  }
  nearestEnemy(p, maxD = 9999) { let best = null, bd = maxD; for (const e of this.enemies) if (e.alive) { const d = G.dist(p, e); if (d < bd) { bd = d; best = e; } } return best; }
  pickTarget(P, cur) {
    const list = this.enemies.filter(e => e.alive && G.dist(P, e) < 900).sort((a, b) => G.dist(P, a) - G.dist(P, b));
    if (!list.length) return null;
    if (!cur) return list.find(e => e.isBoss) || list[0];
    const i = list.indexOf(cur); return list[(i + 1) % list.length];
  }
  assistTarget(P, ang, cone, maxD) {
    let best = null, bs = 1e9;
    for (const e of this.enemies) {
      if (!e.alive) continue; const d = G.dist(P, e); if (d > maxD) continue;
      const da = Math.abs(G.angDiff(ang, G.ang(P, e))); if (da > cone) continue;
      const sc = da * 300 + d; if (sc < bs) { bs = sc; best = e; }
    }
    return best;
  }

  kill(e) {
    if (e.dead) return; e.dead = true;
    const P = this.player, s = P.st, b = this.run.build;
    this.run.stats.kills++;
    if (!e.isBoss) G.save.codex('mobs', e.name);
    const col = (e.look && e.look.c) || '#fff';
    G.fx.spark(e.x, e.y, col, 12, 280, 0.55, 4.5, { z: 26 }); G.fx.spark(e.x, e.y, '#ffffff', 5, 200, 0.4, 3, { shape: 'star', z: 30 });
    G.fx.debris(e.x, e.y, G.shade(col, -0.3), 5); G.fx.soul(e.x, e.y);
    if (!e.selfDestruct && !e.isBoss) G.fx.corpse(e);
    if (!e.isBoss) this.decal('stain', e.x, e.y, { col, r: e.look && e.look.t === 'swarm' ? 7 : e.r * 0.9, ang: e.hitAng });
    this.hitstop = Math.max(this.hitstop, e.elite ? 0.09 : 0.045); G.fx.shake(e.elite ? 7 : 3);
    G.sfx('die');
    if (e.isBoss) return this.onBossDead(e);
    const coins = Math.max(1, Math.round(e.gold * G.rand(0.7, 1.3)));
    for (let i = 0; i < Math.min(6, coins); i++) this.dropGold(e.x, e.y, Math.ceil(coins / Math.min(6, coins)));
    if (G.chance(0.04)) this.pickups.push({ kind: 'heart', x: e.x, y: e.y, t: 0 });
    if (G.chance(e.elite ? 0.28 : 0.02)) this.dropItem(e.x, e.y, G.makeItem({ tier: this.tier, cls: b.cls, rar: e.elite ? G.pick(['rare', 'rare', 'epic']) : undefined }));
    this.g.addXp(e.xp);
    if (s.killHeal) P.heal(s.killHeal, true);
    if (s.conquer) P.conq.push(P.anim + 4);
    if (s.killSummon && G.chance(s.killSummon)) this.summon(e.x, e.y, true);
  }
  dropGold(x, y, v) { const a = G.rand(0, G.TAU), sp = G.rand(60, 200); this.pickups.push({ kind: 'gold', v, x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.7, z: 10, vz: G.rand(150, 260), t: 0 }); }
  dropItem(x, y, item) { this.pickups.push({ kind: 'item', item, x: G.clamp(x, 60, this.w - 60), y: G.clamp(y, 60, this.h - 60), t: 0, drop: true }); G.sfx('loot'); }
  onBossDead(b) {
    for (const e of this.enemies) if (!e.dead) { e.dead = true; G.fx.spark(e.x, e.y - e.r, '#fff', 8, 200); }
    this.eshots = []; this.tele = []; this.pull = null;
    G.fx.flash('#ffffff', 0.7); G.fx.shake(18); G.sfx('boom'); this.hitstop = 0.4; this.slowmo = 1.6; G.fx.punch(0.12); G.buzz([60, 40, 120]);
    G.fx.spark(b.x, b.y, b.def.a, 40, 520, 0.9, 6, { z: 60 }); G.fx.debris(b.x, b.y, G.shade(b.def.c, -0.2), 18, { z: 60 }); G.fx.ring(b.x, b.y, 20, 320, b.def.a, 0.7, 12);
    G.save.codex('bosses', this.stage.id); { const tk = G.BOSS_TALK[this.stage.id]; if (tk) this.say(b.def.name, tk.defeat, b.def.a); } this.run.stats.bosses = (this.run.stats.bosses || 0) + 1;
    G.fx.text(b.x, b.y - 120, `${this.stage.name} 정화 완료!`, '#fff1a8', 38, true);
    for (let i = 0; i < 20; i++) this.dropGold(b.x, b.y, Math.round(3 + this.tier));
    const setCh = 0.12 + (this.run.diff === 'truth' ? 0.05 : 0);
    this.dropItem(b.x + 60, b.y + 40, G.chance(setCh) ? G.randomSetItem(this.run.build, this.tier) : G.makeItem({ tier: this.tier, cls: this.run.build.cls, rar: G.chance(0.35) ? 'legend' : 'epic' }));
    this.g.addXp(40 + this.tier * 5);
    this.state = 'reward';
    if (this.stage.promise) this.rewardQueue.push('promise');
    if (!this.stage.final) this.rewardQueue.push('card');
    this.later(1.2, () => this.nextReward());
  }
  onRoomClear() {
    this.state = 'reward';
    const P = this.player, s = P.st;
    if (s.roomHeal || s.roomHealPct) P.heal(s.roomHeal + s.maxHp * s.roomHealPct);
    G.fx.text(P.x, P.y - 90, '정화 완료', '#fff1a8', 28, true); G.sfx('pick'); this.slowmo = 0.7; this.clearT = this.time;
    this.rewardQueue.push(this.reward || 'card');
    this.later(0.6, () => this.nextReward());
  }
  nextReward() {
    const k = this.rewardQueue.shift();
    if (!k) return this.spawnDoors();
    const meta = { card: ['card', '#ffd166'], gold: ['coin', '#ffcf3f'], heal: ['drop', '#6fd3ff'], item: ['chest', '#c08cff'] }[k];
    const pr = k === 'promise' ? G.PROMISES[this.stage.promise] : null;
    this.pickups.push({ kind: 'orb', reward: k, icon: pr ? (G.iconName(pr.icon) || 'crown') : meta[0], color: pr ? '#fff1a8' : meta[1], x: this.w / 2, y: this.h * 0.5, t: 0 });
  }
  applyReward(k) {
    const P = this.player, b = this.run.build;
    G.sfx('pick'); G.fx.ring(P.x, P.y, 10, 120, '#fff1a8', 0.4, 6); G.fx.burstRays(P.x, P.y, 44, '#fff1c8', 14, 220, 0.6); G.fx.pillar(P.x, P.y, '#fff1c8', 0.7, 60, 500); G.fx.punch(0.05);
    if (k === 'card') return this.g.offerCards(() => this.nextReward());
    if (k === 'promise') return this.g.grantPromise(this.stage.promise, () => this.nextReward());
    if (k === 'gold') { const v = Math.round((35 + this.tier * 9) * P.st.goldMul); b.gold += v; this.run.stats.gold += v; G.fx.text(P.x, P.y - 80, `+${v} 골드`, '#ffd34d', 26, true); G.sfx('coin'); for (let i = 0; i < 12; i++) G.fx.spark(P.x, P.y - 30, '#ffd34d', 2, 200); }
    if (k === 'heal') { P.heal(P.st.maxHp * 0.35); G.sfx('heal'); }
    if (k === 'item') this.dropItem(this.w / 2, this.h * 0.5 + 40, G.makeItem({ tier: this.tier + 1, cls: b.cls, rar: G.wpick(['rare', 'epic', 'legend'], r => ({ rare: 60, epic: 30, legend: 10 })[r]) }));
    this.later(0.5, () => this.nextReward());
  }
  spawnDoors() {
    if (this.lay) return this.layDoors();
    this.state = (this.type === 'shop' || this.type === 'event') ? this.type : 'doors';
    const next = G.ROOMS[this.roomIdx + 1], cx = this.w / 2;
    if (this.type === 'boss') { this.doors.push({ x: cx, y: 0, reward: 'exit', open: true }); return; }
    if (next === 'shop' || next === 'boss') { this.doors.push({ x: cx, y: 0, reward: next, open: true }); return; }
    const opts = G.shuffle(['card', 'card', 'gold', 'heal', 'item'].concat(next === 'fight' ? ['altar'] : []));
    const a = opts[0], b2 = opts.find(o => o !== a);
    this.doors.push({ x: cx - 200, y: 0, reward: a, open: true }, { x: cx + 200, y: 0, reward: b2, open: true });
    G.sfx('door');
  }

  // ── 갱신 ──
  update(dt) {
    if (this.hitstop > 0) { this.hitstop -= dt; dt *= 0.06; }
    else if (this.slowmo > 0) { this.slowmo -= dt; dt *= G.lerp(1, 0.3, Math.min(1, this.slowmo / 0.5)); }
    this.time += dt; this.msgCd -= dt;
    const P = this.player, c = this.isoCtl(this.ctl);
    for (const t of this.timers) { t.t -= dt; if (t.t <= 0) { t.done = true; t.fn(); } }
    this.timers = this.timers.filter(t => !t.done);
    if (this.state === 'intro') { this.introT -= dt; if (this.introT <= 0) this.state = 'fight'; }
    if (!P.dead) P.update(dt, this, c);
    if (this.pull && !P.dashT && !P.st.noPull) { const a = Math.atan2(this.pull.y - P.y, this.pull.x - P.x); P.x += Math.cos(a) * this.pull.f * dt; P.y += Math.sin(a) * this.pull.f * dt; this.collide(P); }
    if (this.state !== 'intro') for (const e of this.enemies) e.update(dt, this);
    for (let i = 0; i < this.enemies.length; i++) for (let j = i + 1; j < this.enemies.length; j++) {
      const a = this.enemies[i], b = this.enemies[j]; if (a.dead || b.dead) continue;
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), m = a.r + b.r;
      if (d < m && d > 0.01) { const push = (m - d) / 2, wa = a.isBoss ? 0 : 1, wb = b.isBoss ? 0 : 1; a.x -= dx / d * push * wa; a.y -= dy / d * push * wa; b.x += dx / d * push * wb; b.y += dy / d * push * wb; }
    }
    this.enemies = this.enemies.filter(e => !e.dead);
    for (const s of this.allies) s.update(dt, this);
    this.allies = this.allies.filter(s => !s.dead);
    this.updateShots(dt);
    for (const z of this.zones) {
      z.t += dt; z.tick -= dt;
      if (z.tick <= 0) { z.tick = z.every; for (const e of this.enemies) if (e.alive && Math.hypot(e.x - z.x, e.y - z.y) < z.r + e.r * 0.5) { this.dealDamage(e, z.dmg, { proc: false, kb: 0 }); if (z.slow) e.slowT = 0.5; } }
    }
    this.zones = this.zones.filter(z => z.t < z.dur);
    for (const t of this.tele) {
      t.t += dt;
      if (t.follow) { t.x = t.follow.x; t.y = t.follow.y; if (t.track) t.ang = G.ang(t.follow, P); }
      if (t.owner && t.owner.dead) t.cancel = true;
      else if (t.t >= t.dur) { t.cancel = true; if (t.onDone) t.onDone(); }
    }
    this.tele = this.tele.filter(t => !t.cancel);
    for (const b of this.beams) b.t -= dt; this.beams = this.beams.filter(b => b.t > 0);
    for (const b of this.bolts) b.t -= dt; this.bolts = this.bolts.filter(b => b.t > 0);
    this.updatePickups(dt);
    this.updateEnv(dt);
    if (this.state === 'fight' && this.waves) {
      const alive = this.enemies.length;
      if (this.waveIdx < this.waves.length && alive <= (this.waveIdx === 0 ? 0 : 1)) { this.waveDelay -= dt; if (this.waveDelay <= 0) { this.spawnWave(); this.waveDelay = 0.8; } }
      else if (this.waveIdx >= this.waves.length && alive === 0) this.onRoomClear();
    }
    if (this.doors.length && !P.dead) { if (this.lay) { if (this.checkDoors()) return; } else for (const d of this.doors) if (d.open && Math.abs(P.x - d.x) < 52 && P.y < 46) { this.g.enterRoom(d.reward); return; } }
    this.updateNear(c);
    if (c && c.relic) this.useRelic();
    G.music.combat = this.state === 'fight' && this.enemies.length > 0;
    const ct = this.camTarget(), tx = ct.x, ty = ct.y;
    const k = Math.min(1, dt * 6); this.cam.x = G.lerp(this.cam.x, tx, k); this.cam.y = G.lerp(this.cam.y, ty, k);
    G.fx.update(dt);
  }
  inPillar(x, y, pad = 0) { return this.pillars.some(p => Math.hypot(p.x - x, p.y - y) < p.r + pad); }
  updateShots(dt) {
    const P = this.player;
    for (const b of this.pshots) {
      if (b.homing) { const t = this.nearestEnemy(b, 320); if (t) { const want = Math.atan2(t.y - b.y, t.x - b.x), cur = Math.atan2(b.vy, b.vx), na = cur + G.clamp(G.angDiff(cur, want), -b.homing * dt, b.homing * dt); b.vx = Math.cos(na) * b.spd; b.vy = Math.sin(na) * b.spd; } }
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      if (b.x < 0 || b.y < 0 || b.x > this.w || b.y > this.h || (b.kind !== 'wave' && (this.inPillar(b.x, b.y) || this.solidAt(b.x, b.y)))) b.life = 0;
      for (const e of this.enemies) {
        if (b.life <= 0) break;
        if (!e.alive || b.hit.has(e) || Math.hypot(e.x - b.x, e.y - b.y) > b.r + e.r) continue;
        b.hit.add(e);
        this.dealDamage(e, b.dmg, { ang: Math.atan2(b.vy, b.vx), weaponShot: b.weaponShot, kb: b.kind === 'wave' ? 160 : 70 });
        if (b.stun && e.alive) { if (e.isBoss) e.rest = (e.rest || 0) + b.stun * 0.6; else e.stun = Math.max(e.stun || 0, b.stun); G.fx.spark(e.x, e.y, '#fff1c8', 8, 160, 0.5, 3, { z: 50, shape: 'star' }); }
        if (b.explode) { this.circleHit(b.x, b.y, b.explode, b.dmg * 0.5, { proc: false, kb: 120 }); G.fx.ring(b.x, b.y, 5, b.explode, b.color || '#ffb020', 0.25, 5); G.fx.spark(b.x, b.y, b.color || '#ffb020', 8, 200, 0.45, 3.5, { z: 18 }); G.fx.muzzle(b.x, b.y, 18, b.color || '#ffb020', 1.6); this.decal('scorch', b.x, b.y, { r: b.explode * 0.5 }); }
        if (b.split) for (const s of [-0.8, 0.8]) { const a = Math.atan2(b.vy, b.vx) + s; this.shoot({ x: b.x, y: b.y, ang: a, spd: 480, dmg: b.dmg * 0.45, r: 7, kind: 'orb', color: '#d6c2ff', life: 0.6, team: 'p', homing: 3, hit: new Set([e]) }); }
        if (b.pierce > 0) b.pierce--; else b.life = 0;
      }
    }
    this.pshots = this.pshots.filter(b => b.life > 0);
    for (const b of this.eshots) {
      if (b.homing) { const want = Math.atan2(P.y - b.y, P.x - b.x), cur = Math.atan2(b.vy, b.vx), na = cur + G.clamp(G.angDiff(cur, want), -b.homing * dt, b.homing * dt); b.vx = Math.cos(na) * b.spd; b.vy = Math.sin(na) * b.spd; }
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      if (b.x < -20 || b.y < -20 || b.x > this.w + 20 || b.y > this.h + 20 || this.solidAt(b.x, b.y)) b.life = 0;
      else if (this.inPillar(b.x, b.y)) { b.life = 0; G.fx.spark(b.x, b.y - b.h, '#ffd6e0', 3, 100); }
      if (b.life <= 0 && b.dropGold && G.chance(b.dropGold)) this.dropGold(G.clamp(b.x, 30, this.w - 30), G.clamp(b.y, 30, this.h - 30), 1);
      if (b.life > 0 && !P.dead && P.dashT > 0 && !b.grazed && P.perfectDodge && Math.hypot(P.x - b.x, P.y - b.y) < b.r + P.r * 1.5) { b.grazed = true; P.perfectDodge(this, b.x, b.y); }
      if (b.life > 0 && !P.dead && Math.hypot(P.x - b.x, P.y - b.y) < b.r + P.r * 0.8 && !(P.inv > 0 || P.dashT > 0 || P.leap)) {
        if (P.faithReady()) { G.fx.text(P.x, P.y - 70, '믿음의 방패!', '#9ad0ff', 16); G.fx.spark(b.x, b.y - b.h, '#9ad0ff', 8, 150); }
        else { const hp0 = P.hp; P.hurt(b.dmg * (1 - Math.min(0.7, P.st.magicDef || 0)), this, b.x - b.vx, b.y - b.vy); if (b.fx && P.hp < hp0 && this.bulletFx) this.bulletFx(b); }
        G.fx.impact(b.x, b.y, b.h || 20, b.color || '#ff3d6e', 0.8);
        b.life = 0;
      }
    }
    this.eshots = this.eshots.filter(b => b.life > 0);
  }
  updatePickups(dt) {
    const P = this.player, b = this.run.build;
    for (const p of this.pickups) {
      p.t += dt;
      if (p.kind === 'gold') {
        if (p.vz !== undefined) { p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vz -= 700 * dt; if (p.z <= 0) { p.z = 0; p.vz = undefined; } }
        const d = Math.hypot(P.x - p.x, P.y - p.y);
        if (p.t > 0.5 && (d < 170 || this.state !== 'fight')) { const a = Math.atan2(P.y - p.y, P.x - p.x), sp = 260 + p.t * 300; p.x += Math.cos(a) * sp * dt; p.y += Math.sin(a) * sp * dt; }
        if (p.t > 0.3 && d < 26) { p.got = true; const v = Math.round(p.v * P.st.goldMul); b.gold += v; this.run.stats.gold += v; G.sfx('coin'); const sp = this.toScreen(p.x, p.y - 10); G.fx.fly(sp.x, sp.y, 'coin', 110, 75); G.fx.spark(p.x, p.y, '#ffe070', 3, 90, 0.3, 2.5, { z: 12, shape: 'star' }); }
      } else if (p.kind === 'heart') { if (Math.hypot(P.x - p.x, P.y - p.y) < 30) { p.got = true; P.heal(10); G.sfx('heal'); G.fx.spark(P.x, P.y, '#7CFC9A', 12, 120, 0.7, 3, { z: 20, g: -120, up: 1.5 }); G.fx.ring(P.x, P.y, 6, 50, '#7CFC9A', 0.35, 4); } }
      else if (p.kind === 'item') {
        if (p.t > 0.4 && Math.hypot(P.x - p.x, P.y - p.y) < 34) {
          if (b.bag.length < G.BAG_MAX) { p.got = true; b.bag.push(p.item); G.sfx('loot'); G.fx.burstRays(p.x, p.y, 24, G.IRAR[p.item.rar].color, 10, 110, 0.45); G.fx.ring(p.x, p.y, 8, 70, G.IRAR[p.item.rar].color, 0.35, 5); if (p.item.set) G.save.codex('sets', p.item.slot); this.g.toast(`획득: <b style="color:${G.IRAR[p.item.rar].color}">${G.esc(p.item.name)}</b> — ${G.input.usingTouch ? '가방' : G.input.usingPad ? 'Back' : 'I'}에서 장착`); G.fx.text(P.x, P.y - 90, G.IRAR[p.item.rar].name || '획득', G.IRAR[p.item.rar].color, 20, true); }
          else if (this.msgCd <= 0) { this.msgCd = 2; G.fx.text(P.x, P.y - 80, '가방이 가득 찼습니다', '#ddd', 16); }
        }
      } else if (p.kind === 'orb') { if (p.t > 0.5 && Math.hypot(P.x - p.x, P.y - p.y) < 40) { p.got = true; this.applyReward(p.reward); } }
    }
    this.pickups = this.pickups.filter(p => !p.got);
  }
};
G.BAG_MAX = 20;
