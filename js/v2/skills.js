'use strict';
// ───────── v2 기술: 두루마리로 얻는 기술 2칸 ─────────
// 같은 기술이라도 손에 든 무기에 따라 다르게 나감 (검=검기 · 큰 칼=내려찍기 · 활=특수 화살 · 저울=지점 마법 · 완드=소환/기운)
// 같은 두루마리를 또 얻으면 기술이 강해짐 (Ⅰ→Ⅱ→Ⅲ).  「집중」은 꾹 눌러 모았다가 놓는 기술 (활 = 모아쏘기).
(() => {
  const PP = G.Player.prototype, WP = G.World.prototype, TAU = Math.PI * 2, H = () => G.HIT;
  const ROMAN = ['', 'Ⅰ', 'Ⅱ', 'Ⅲ'];
  G.ROMAN = ROMAN;

  // ── 지속 효과 (폭풍 구름 · 소용돌이 등)
  WP.task = function (o) { (this.tasks || (this.tasks = [])).push(Object.assign({ t: 0, acc: 0, every: 0.3 }, o)); };
  const oupd = WP.update;
  WP.update = function (dt) {
    const t0 = this.time, r = oupd.call(this, dt), sdt = this.time - t0;
    if (this.tasks && this.tasks.length) {
      for (const k of this.tasks) { k.t += sdt; k.acc += sdt; if (k.frame) k.frame(this, k, sdt); while (k.acc >= k.every && k.t <= k.dur) { k.acc -= k.every; if (k.tick) k.tick(this, k); } }
      this.tasks = this.tasks.filter(k => { if (k.t > k.dur) { if (k.end) k.end(this, k); return false; } return true; });
    }
    return r;
  };
  // 약점 노출 (빛): 받는 피해 +25%
  const odd = WP.dealDamage;
  WP.dealDamage = function (e, base, o = {}) { if (e && e.expUntil > this.time) base *= 1.25; return odd.call(this, e, base, o); };
  // 투사체 명중 시 속성 효과
  const ous = WP.updateShots;
  WP.updateShots = function (dt) {
    const list = this.pshots.filter(b => b.onHit), sizes = list.map(b => b.hit.size);
    ous.call(this, dt);
    list.forEach((b, i) => { if (b.hit.size > sizes[i]) { let k = 0; for (const e of b.hit) if (k++ >= sizes[i]) b.onHit(e, b); } });
  };

  // ── 속성
  const chainBolt = (W, from, dmg, n) => {
    let cur = from; const hit = new Set([from]);
    for (let i = 0; i < n; i++) {
      let best = null, bd = 260;
      for (const e of W.enemies) if (e.alive && !hit.has(e)) { const d = G.dist(cur, e); if (d < bd) { bd = d; best = e; } }
      if (!best) break;
      W.bolts.push({ x1: cur.x, y1: cur.y - 10, x2: best.x, y2: best.y - 10, t: 0.22, col: '#bfe4ff' });
      hit.add(best); W.dealDamage(best, dmg, { proc: false, kb: 40, noDist: true, w: 'l' }); if (best.alive) best.stun = Math.max(best.stun || 0, 0.15); cur = best;
    }
    G.sfx('zap');
  };
  const EL = G.ELEM = {
    fire: { col: '#ff8a3a', c2: '#ffd27a', icon: 'fire', on: (W, e, L) => { e.burn = { t: 3, tick: 0.5, dps: (10 + W.tier * 3) * L.k }; } },
    thunder: { col: '#8fc8ff', c2: '#e6f4ff', icon: 'bolt', on: (W, e, L) => { if (!e._chained) { e._chained = 1; W.later(0.05, () => { e._chained = 0; if (e.alive || true) chainBolt(W, e, 12 * L.k, 1 + L.lv); }); } } },
    wind: { col: '#9ff0d0', c2: '#e6fff6', icon: 'tornado', on: (W, e) => { if (!e.isBoss) e.stun = Math.max(e.stun || 0, 0.25); } },
    rock: { col: '#d8b888', c2: '#fff0d0', icon: 'quake', on: (W, e) => { if (e.isBoss) e.rest = (e.rest || 0) + 0.25; else e.stun = Math.max(e.stun || 0, 0.9); } },
    water: { col: '#5fc8ff', c2: '#d8f4ff', icon: 'drop', on: (W, e, L) => { e.slowT = Math.max(e.slowT, 2.5); const P = W.player; P.waterHeal = (P.waterHeal || 0) + 0.6 * L.lv; if (P.waterHeal >= 1) { P.heal(Math.floor(P.waterHeal), true); P.waterHeal %= 1; } } },
    trumpet: { col: '#ffd166', c2: '#fff4c8', icon: 'trumpet', on: () => { } },
    light: { col: '#fff0a0', c2: '#ffffff', icon: 'sunrise', on: (W, e) => { e.expUntil = W.time + 4; if (!e.isBoss) e.stun = Math.max(e.stun || 0, 0.5); } },
    focus: { col: '#fff1c8', c2: '#ffffff', icon: 'target', on: () => { } },
  };

  // ── 공용 모양
  const o = (L, x) => Object.assign({ proc: false, onHit: e => EL[L.el].on(L.W, e, L) }, x);
  const sc = (L, d) => d * L.k; // 피해 계수
  const wave = (P, W, L, a, x = {}) => { const p = P.shotFrom(a, 26); W.shoot(Object.assign({ x: p.x, y: p.y, ang: a, spd: 760, dmg: sc(L, 26), r: 26, kind: 'wave', pierce: 99, life: 0.65, team: 'p', color: G.rgba(EL[L.el].col, 0.85), onHit: e => EL[L.el].on(W, e, L) }, x)); };
  const arrow = (P, W, L, a, x = {}) => { const p = P.shotFrom(a, 26); W.shoot(Object.assign({ x: p.x, y: p.y, ang: a, spd: 1150, dmg: sc(L, 14), r: 10, kind: 'arrow', pierce: 0, life: 0.75, team: 'p', color: EL[L.el].c2, onHit: e => EL[L.el].on(W, e, L) }, x)); };
  const boom = (W, x, y, R, L, dmg, extra = {}) => { H().circHit(W.player, W, null, x, y, o(L, Object.assign({ r: R, dmg, kb: 260, stop: 0.07, w: 'h' }, extra))); G.fx.ring(x, y, 10, R, EL[L.el].col, 0.4, 9); G.fx.spark(x, y, EL[L.el].c2, 14, 300, 0.5, 4, { z: 20 }); G.fx.dustRing(x, y, R * 0.5, 10); };
  const meteor = (W, x, y, R, L, dmg, delay) => { W.telegraph({ shape: 'circle', x, y, r: R, dur: delay, color: 'rgba(255,170,90,', friendly: true }); W.later(delay, () => { boom(W, x, y, R, L, dmg); G.fx.pillar(x, y, EL[L.el].col, 0.55, 54, 620); W.decal('scorch', x, y, { r: R * 0.6 }); G.fx.shake(5); G.sfx('slam'); }); };
  const strikeAt = (W, x, y, R, L, dmg) => { W.bolts.push({ x1: x + G.rand(-30, 30), y1: y - 520, x2: x, y2: y, t: 0.25, col: '#e6f4ff' }); G.fx.pillar(x, y, '#bfe4ff', 0.3, 30, 700); H().circHit(W.player, W, null, x, y, o(L, { r: R, dmg, kb: 60, stop: 0.03, w: 'm' })); G.fx.ring(x, y, 6, R, '#bfe4ff', 0.25, 5); G.sfx('zap'); };
  const pullTo = (W, x, y, R, f) => { for (const e of W.enemies) if (e.alive && !e.isBoss && Math.hypot(e.x - x, e.y - y) < R) { const a = Math.atan2(y - e.y, x - e.x); e.kx += Math.cos(a) * f; e.ky += Math.sin(a) * f; } };
  const pose = (P, W, id, dur = 0.32, mv = 0.35) => { P.act = { key: 'skill', m: { dur, cancel: dur * 0.7, move: mv, hits: [], pose: id }, t: 0, a: P.aim, done: new Set(), set: new Set() }; P.atkHold = dur; P.atkAge = 0; P.squash = -0.16; };
  const fam = (P, W, kind, L, extra) => G.companions.spawn(W, kind, P.x + G.rand(-30, 30), P.y + G.rand(-20, 20), Object.assign({ temp: true, life: 9 + L.lv * 2, power: L.k }, extra));

  // ═════ 기술 목록
  const S = (id, name, icon, verse, cd, desc, forms, x = {}) => Object.assign({ id, name, icon, verse, cd, desc, f: forms, el: id }, x);
  G.SKILLS = {
    focus: S('focus', '집중', 'target', '잠 4:25', 5.5, '꾹 눌러 모았다가 놓으면 강한 일격', {
      white: (P, W, L) => { const lv = L.chg; arrow(P, W, L, P.aim, { spd: 1500 + lv * 200, dmg: sc(L, [16, 38, 64, 96][lv]), r: 12 + lv * 5, pierce: 99, life: 0.9, color: '#fff1a8', kind: lv >= 2 ? 'wave' : 'arrow', explode: lv === 3 ? 90 : 0 }); G.fx.streak(P.x, P.y, P.aim, '#fff1a8', 8 + lv * 4, 600, { z: 30, spread: 0.2 }); P.lunge(P.aim + Math.PI, 40 + lv * 30); G.fx.shake(3 + lv * 2); G.sfx(lv >= 2 ? 'bow_big' : 'bow'); },
      base: (P, W, L) => { const lv = L.chg, len = [120, 180, 250, 320][lv], a = P.aim, x0 = P.x, y0 = P.y; P.lunge(a, len * 0.9); P.inv = Math.max(P.inv, 0.25); W.later(0.06, () => { H().lineHit(P, W, null, x0, y0, a, len + 40, 70, o(L, { dmg: sc(L, [24, 44, 66, 92][lv]), kb: 200, stop: 0.08 + lv * 0.02, w: lv >= 2 ? 'x' : 'h' })); G.fx.slash(x0, y0, a, len + 40, 0.3, '#e6f4ff', 0.25, 0.55, null, { kind: 'thrust', heavy: true }); }); G.sfx('swing_m'); },
      red: (P, W, L) => { const lv = L.chg, len = [200, 280, 360, 460][lv], a = P.aim; pose(P, W, 'overhead', 0.4, 0); W.later(0.12, () => { H().lineHit(P, W, null, P.x, P.y, a, len, 90, o(L, { dmg: sc(L, [36, 66, 100, 140][lv]), kb: 320, stop: 0.1 + lv * 0.02, w: 'x', stun: 0.3 + lv * 0.2 })); for (let k = 1; k <= 6; k++) { const q = { x: P.x + Math.cos(a) * len * k / 6, y: P.y + Math.sin(a) * len * k / 6 }; W.later(k * 0.03, () => { G.fx.dust(q.x, q.y, 6); G.fx.debris(q.x, q.y, '#8a6a5a', 4); W.decal('crack', q.x, q.y, { r: 40 }); }); } G.fx.shake(8 + lv * 3); G.sfx('slam'); }); },
      black: (P, W, L) => { const lv = L.chg; pose(P, W, 'cast', 0.5, 0.1); for (let i = 0; i < 3 + lv; i++) W.later(i * 0.09, () => { H().lineHit(P, W, null, P.x, P.y, P.aim, 520, 50 + lv * 14, o(L, { dmg: sc(L, [9, 13, 18, 24][lv]), kb: 50, multi: true, w: 'm' })); W.beam(P.x, P.y, P.aim, 520, 40 + lv * 12, '#fff1c8'); }); G.sfx('beam'); },
      pale: (P, W, L) => { const lv = L.chg, R = [110, 140, 175, 210][lv]; pose(P, W, 'spin', 0.35, 0.2); P.spinT = 0.3; H().circHit(P, W, null, P.x, P.y, o(L, { r: R, dmg: sc(L, [18, 32, 48, 66][lv]), kb: -200, pull: 300, stop: 0.08, w: 'h', onHit: e => EL.focus.on(W, e, L) })); G.fx.slash(P.x, P.y, P.aim, R, TAU, '#5effc0', 0.3, 0.7, P, { kind: 'scythe', heavy: true }); G.sfx('wand_h'); },
    }, { hold: true, charge: [0.32, 0.66, 1.0] }),

    fire: S('fire', '불기둥', 'fire', '출 13:21', 7, '불로 태움 (화상)', {
      base: (P, W, L) => { pose(P, W, 'slash'); P.swingAnim(-1.8, 1.8, 0.14); H().arcHit(P, W, null, P.aim, o(L, { range: 130, arc: 2.4, dmg: sc(L, 26), kb: 200, stop: 0.06, w: 'h' })); G.fx.slash(P.x, P.y, P.aim, 130, 2.4, '#ff8a3a', 0.24, 0.6, P, { heavy: true }); for (const d of [-0.18, 0, 0.18]) wave(P, W, L, P.aim + d, { dmg: sc(L, 16), r: 22 }); G.sfx('fire'); },
      red: (P, W, L) => { pose(P, W, 'overhead', 0.42, 0); const a = P.aim; W.later(0.12, () => { boom(W, P.x + Math.cos(a) * 60, P.y + Math.sin(a) * 60, 130, L, sc(L, 40)); G.fx.shake(8); G.sfx('slam'); for (let k = 1; k <= 5; k++) { const x = P.x + Math.cos(a) * (60 + k * 80), y = P.y + Math.sin(a) * (60 + k * 80); W.later(k * 0.09, () => { if (W.floorAt(x, y)) { boom(W, x, y, 62, L, sc(L, 22), { kb: 120, w: 'm' }); G.fx.pillar(x, y, '#ff8a3a', 0.5, 46, 420); W.decal('scorch', x, y, { r: 40 }); G.sfx('fire'); } }); } }); },
      white: (P, W, L) => { const t = P.targetPoint(W, 560); pose(P, W, 'draw', 0.3, 0.5); G.sfx('bow_big'); for (let i = 0; i < 10 + L.lv * 2; i++) W.later(0.12 + i * 0.05, () => { const x = t.x + G.rand(-110, 110), y = t.y + G.rand(-80, 80); G.fx.streak(x, y - 4, Math.PI / 2, '#ffd27a', 2, 300, { z: 120 }); H().circHit(P, W, null, x, y, o(L, { r: 46, dmg: sc(L, 8), kb: 40, w: 'l', multi: true })); G.fx.spark(x, y, '#ff8a3a', 5, 160, 0.4, 3, { z: 6 }); }); W.telegraph({ shape: 'circle', x: t.x, y: t.y, r: 130, dur: 0.6, color: 'rgba(255,150,80,', friendly: true }); },
      black: (P, W, L) => { const t = P.targetPoint(W, 460); pose(P, W, 'raise', 0.42, 0.25); for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + G.rand(0, 1), d = i ? 70 : 0; meteor(W, t.x + Math.cos(a) * d, t.y + Math.sin(a) * d, 90, L, sc(L, 30), 0.45 + i * 0.18); } G.sfx('magic'); },
      pale: (P, W, L) => { pose(P, W, 'cast'); fam(P, W, 'firewisp', L); fam(P, W, 'firewisp', L); G.sfx('summon'); },
    }),

    thunder: S('thunder', '보좌의 번개', 'bolt', '계 4:5', 7, '번개가 주변 적에게 튐', {
      base: (P, W, L) => { const a = P.aim, x0 = P.x, y0 = P.y; P.lunge(a, 160); P.inv = Math.max(P.inv, 0.2); pose(P, W, 'thrust', 0.3, 0); W.later(0.05, () => { H().lineHit(P, W, null, x0, y0, a, 230, 70, o(L, { dmg: sc(L, 30), kb: 160, stop: 0.07, w: 'h' })); G.fx.slash(x0, y0, a, 230, 0.3, '#bfe4ff', 0.2, 0.5, null, { kind: 'thrust', heavy: true }); for (let k = 0; k < 3; k++) strikeAt(W, x0 + Math.cos(a) * (70 + k * 70), y0 + Math.sin(a) * (70 + k * 70), 50, L, sc(L, 10)); }); },
      red: (P, W, L) => { pose(P, W, 'overhead', 0.42, 0); W.later(0.14, () => { boom(W, P.x, P.y, 140, L, sc(L, 38)); G.fx.shake(8); G.sfx('slam'); const tg = W.enemies.filter(e => e.alive && G.dist(e, P) < 380).slice(0, 5 + L.lv); tg.forEach((e, i) => W.later(0.06 * i, () => e.alive && strikeAt(W, e.x, e.y, 60, L, sc(L, 20)))); }); },
      white: (P, W, L) => { pose(P, W, 'draw', 0.28, 0.5); arrow(P, W, L, P.aim, { dmg: sc(L, 22), spd: 1400, color: '#e6f4ff', onHit: e => { chainBolt(W, e, sc(L, 16), 3 + L.lv); strikeAt(W, e.x, e.y, 50, L, sc(L, 8)); } }); G.sfx('bow_big'); },
      black: (P, W, L) => { const t = P.targetPoint(W, 460), R = 150; pose(P, W, 'raise', 0.4, 0.3); G.sfx('magic'); W.task({ dur: 2.6, every: 0.32, x: t.x, y: t.y, frame: (W2, k) => { if (G.chance(0.3)) G.fx.spark(k.x + G.rand(-R, R), k.y + G.rand(-R * 0.7, R * 0.7), '#bfe4ff', 1, 40, 0.4, 3, { z: 120 }); }, tick: (W2, k) => { const in_ = W2.enemies.filter(e => e.alive && Math.hypot(e.x - k.x, e.y - k.y) < R); const e = in_.length ? G.pick(in_) : null; if (e) strikeAt(W2, e.x, e.y, 56, L, sc(L, 15)); else strikeAt(W2, k.x + G.rand(-R, R) * 0.7, k.y + G.rand(-R, R) * 0.5, 56, L, sc(L, 15)); } }); W.zones.push({ x: t.x, y: t.y, r: R, t: 0, dur: 2.6, tick: 99, every: 99, dmg: 0, color: '#8fc8ff', icon: 'storm' }); },
      pale: (P, W, L) => { pose(P, W, 'cast'); fam(P, W, 'stormwolf', L); G.sfx('summon'); },
    }),

    wind: S('wind', '회오리바람', 'tornado', '왕하 2:11', 8, '휘감아 끌어당기고 여러 번 벰', {
      base: (P, W, L) => { pose(P, W, 'spin', 0.9, 0.7); P.spinT = 0.9; P.spinDur = 0.9; for (let i = 0; i < 5; i++) W.later(0.05 + i * 0.17, () => { pullTo(W, P.x, P.y, 220, 120); H().circHit(P, W, null, P.x, P.y, o(L, { r: 125, dmg: sc(L, 11), kb: 30, w: 'm', multi: true })); G.fx.slash(P.x, P.y, P.aim + i * 1.3, 125, TAU, '#9ff0d0', 0.2, 0.5, P, {}); G.sfx('swing_l'); }); },
      red: (P, W, L) => { pose(P, W, 'spin', 1.1, 0.6); P.spinT = 1.1; P.spinDur = 1.1; for (let i = 0; i < 6; i++) W.later(0.05 + i * 0.18, () => { pullTo(W, P.x, P.y, 260, 160); H().circHit(P, W, null, P.x, P.y, o(L, { r: 150, dmg: sc(L, 16), kb: 40, w: 'h', multi: true })); G.fx.slash(P.x, P.y, P.aim + i * 1.3, 150, TAU, '#9ff0d0', 0.22, 0.6, P, { heavy: true }); G.fx.dustRing(P.x, P.y, 90, 8); G.sfx('swing_h'); }); },
      white: (P, W, L) => { pose(P, W, 'draw', 0.3, 0.5); const p = P.shotFrom(P.aim, 26); W.shoot({ x: p.x, y: p.y, ang: P.aim, spd: 330, dmg: 0, r: 60, kind: 'wave', pierce: 999, life: 1.6, team: 'p', color: 'rgba(160,240,208,0.7)', tornado: { L, acc: 0 } }); G.sfx('wind'); },
      black: (P, W, L) => { const t = P.targetPoint(W, 440), R = 170; pose(P, W, 'raise', 0.4, 0.3); G.sfx('wind'); W.task({ dur: 2.4, every: 0.3, x: t.x, y: t.y, frame: (W2, k, dt) => { pullTo(W2, k.x, k.y, R * 1.3, 420 * dt * 4); }, tick: (W2, k) => H().circHit(P, W2, null, k.x, k.y, o(L, { r: R * 0.7, dmg: sc(L, 9), kb: 0, w: 'l', multi: true })) }); W.zones.push({ x: t.x, y: t.y, r: R, t: 0, dur: 2.4, tick: 99, every: 99, dmg: 0, color: '#9ff0d0', icon: 'tornado' }); },
      pale: (P, W, L) => { pose(P, W, 'cast'); P.ghostAura = { t: 4 + L.lv, L }; G.sfx('wind'); },
    }),

    rock: S('rock', '반석', 'quake', '마 7:24', 9, '기절시키고 보호막을 얻음', {
      base: (P, W, L) => { pose(P, W, 'thrust', 0.3, 0); P.lunge(P.aim, 60); H().arcHit(P, W, null, P.aim, o(L, { range: 110, arc: 1.8, dmg: sc(L, 24), kb: 380, stop: 0.09, w: 'h' })); P.shield = (P.shield || 0) + 1; G.fx.ring(P.x, P.y, 10, 60, '#fff0d0', 0.3, 6); G.fx.text(P.x, P.y - 90, '보호막 +1', '#fff0d0', 16); G.sfx('slam'); },
      red: (P, W, L) => { pose(P, W, 'overhead', 0.45, 0); W.later(0.14, () => { for (let r = 0; r < 3; r++) W.later(r * 0.14, () => { const R = 110 + r * 70; H().circHit(P, W, null, P.x, P.y, o(L, { r: R, dmg: sc(L, 20), kb: 120, w: 'h' })); G.fx.ring(P.x, P.y, R - 40, R, '#d8b888', 0.3, 12); G.fx.dustRing(P.x, P.y, R, 12); for (let i = 0; i < 8; i++) { const q = i * TAU / 8 + r; G.fx.debris(P.x + Math.cos(q) * R, P.y + Math.sin(q) * R, '#a08868', 2); } G.fx.shake(6); G.sfx('slam'); }); P.shield = (P.shield || 0) + 1; }); },
      white: (P, W, L) => { pose(P, W, 'draw', 0.3, 0.4); arrow(P, W, L, P.aim, { dmg: sc(L, 30), r: 14, spd: 900, color: '#d8b888', kb: 0, onHit: e => { EL.rock.on(W, e); if (!e.isBoss) { const a = Math.atan2(e.y - P.y, e.x - P.x); e.kx += Math.cos(a) * 500; e.ky += Math.sin(a) * 500; } G.fx.debris(e.x, e.y, '#a08868', 6); } }); P.shield = (P.shield || 0) + 1; G.sfx('bow_big'); },
      black: (P, W, L) => { const t = P.targetPoint(W, 440); pose(P, W, 'raise', 0.4, 0.3); W.telegraph({ shape: 'circle', x: t.x, y: t.y, r: 120, dur: 0.3, color: 'rgba(220,190,140,', friendly: true }); W.later(0.3, () => { boom(W, t.x, t.y, 120, L, sc(L, 30)); for (let i = 0; i < 10; i++) { const q = i * TAU / 10; G.fx.debris(t.x + Math.cos(q) * 110, t.y + Math.sin(q) * 80, '#a08868', 3); } G.sfx('slam'); G.fx.shake(6); }); P.shield = (P.shield || 0) + 1; },
      pale: (P, W, L) => { pose(P, W, 'cast'); fam(P, W, 'golem', L); P.shield = (P.shield || 0) + 1; G.sfx('summon'); },
    }),

    water: S('water', '생수', 'drop', '요 7:38', 9, '느리게 하고 맞힐 때마다 회복', {
      base: (P, W, L) => { pose(P, W, 'slash'); P.swingAnim(1.8, -1.8, 0.14); wave(P, W, L, P.aim, { r: 40, dmg: sc(L, 24), spd: 640, life: 0.8 }); H().arcHit(P, W, null, P.aim, o(L, { range: 120, arc: 2.2, dmg: sc(L, 16), kb: 160, w: 'm' })); G.sfx('water'); },
      red: (P, W, L) => { pose(P, W, 'overhead', 0.42, 0); W.later(0.14, () => { for (let r = 0; r < 2; r++) W.later(r * 0.18, () => { boom(W, P.x, P.y, 150 + r * 80, L, sc(L, 22), { kb: 420 }); G.fx.ring(P.x, P.y, 20, 150 + r * 80, '#d8f4ff', 0.5, 5); }); G.fx.shake(7); G.sfx('water'); }); },
      white: (P, W, L) => { pose(P, W, 'draw', 0.3, 0.5); for (let i = 0; i < 5; i++) arrow(P, W, L, P.aim + (i - 2) * 0.12, { dmg: sc(L, 10), color: '#bfeaff' }); G.sfx('water'); },
      black: (P, W, L) => { const t = P.targetPoint(W, 420), R = 150; pose(P, W, 'raise', 0.4, 0.3); W.zones.push({ x: t.x, y: t.y, r: R, t: 0, dur: 3.5, tick: 0, every: 0.4, dmg: sc(L, 7), slow: true, color: '#5fc8ff', icon: 'drop' }); W.task({ dur: 3.5, every: 0.4, tick: () => { if (Math.hypot(P.x - t.x, P.y - t.y) < R) P.heal(2 + L.lv, true); } }); G.sfx('water'); },
      pale: (P, W, L) => { pose(P, W, 'cast'); fam(P, W, 'healspirit', L); G.sfx('summon'); },
    }),

    trumpet: S('trumpet', '여리고의 나팔', 'trumpet', '수 6:20', 10, '적 탄환을 지우고 크게 밀쳐 냄', {
      base: (P, W, L) => { pose(P, W, 'raise', 0.35); W.clearEnemyShots(); H().arcHit(P, W, null, P.aim, o(L, { range: 260, arc: 1.6, dmg: sc(L, 22), kb: 620, w: 'h' })); G.fx.slash(P.x, P.y, P.aim, 260, 1.6, '#ffd166', 0.3, 0.8, P, { heavy: true }); G.sfx('horn'); G.fx.shake(6); },
      red: (P, W, L) => { pose(P, W, 'overhead', 0.42, 0); W.clearEnemyShots(); W.later(0.12, () => { boom(W, P.x, P.y, 300, L, sc(L, 34), { kb: 700 }); G.fx.ring(P.x, P.y, 40, 340, '#fff4c8', 0.6, 4); G.fx.shake(12); G.fx.punch(0.06); G.sfx('horn'); }); },
      white: (P, W, L) => { pose(P, W, 'draw', 0.3); W.clearEnemyShots(); wave(P, W, L, P.aim, { r: 60, dmg: sc(L, 18), spd: 900, color: 'rgba(255,209,102,0.8)', kb: 0, onHit: e => { if (!e.isBoss) { const a = Math.atan2(e.y - P.y, e.x - P.x); e.kx += Math.cos(a) * 700; e.ky += Math.sin(a) * 700; } } }); G.sfx('horn'); },
      black: (P, W, L) => { const t = P.targetPoint(W, 420); pose(P, W, 'raise', 0.35); W.clearEnemyShots(); W.later(0.15, () => { boom(W, t.x, t.y, 200, L, sc(L, 30), { kb: 650 }); G.fx.shake(7); G.sfx('horn'); }); },
      pale: (P, W, L) => { pose(P, W, 'raise', 0.35); W.clearEnemyShots(); boom(W, P.x, P.y, 220, L, sc(L, 22), { kb: 560 }); for (const a of W.allies) { a.rage = 6; G.fx.spark(a.x, a.y, '#ffd166', 8, 140, 0.5, 3, { z: 30 }); } G.sfx('horn'); },
    }),

    light: S('light', '다메섹의 빛', 'sunrise', '행 9:3', 9, '기절시키고 약점을 드러냄 (받는 피해 +25%)', {
      base: (P, W, L) => { pose(P, W, 'slash', 0.35); for (const d of [0, Math.PI / 2]) H().lineHit(P, W, null, P.x - Math.cos(P.aim + d) * 120, P.y - Math.sin(P.aim + d) * 120, P.aim + d, 240, 50, o(L, { dmg: sc(L, 24), kb: 120, w: 'h' })); for (const d of [0, Math.PI / 2]) W.beam(P.x - Math.cos(P.aim + d) * 120, P.y - Math.sin(P.aim + d) * 120, P.aim + d, 240, 40, '#fff0a0'); G.fx.burstRays(P.x, P.y, 30, '#fff6c2', 12, 160, 0.4); G.sfx('holy'); },
      red: (P, W, L) => { pose(P, W, 'overhead', 0.42, 0); W.later(0.14, () => { boom(W, P.x, P.y, 170, L, sc(L, 42)); G.fx.pillar(P.x, P.y, '#fff6c2', 0.9, 120, 900); G.fx.flash('#fff6d8', 0.2); G.fx.shake(9); G.sfx('holy'); }); },
      white: (P, W, L) => { pose(P, W, 'draw', 0.3, 0.3); H().lineHit(P, W, null, P.x, P.y, P.aim, 900, 40, o(L, { dmg: sc(L, 30), kb: 60, w: 'h' })); W.beam(P.x, P.y, P.aim, 900, 30, '#fff0a0'); G.sfx('holy'); },
      black: (P, W, L) => { const t = P.targetPoint(W, 460); pose(P, W, 'raise', 0.4, 0.3); W.telegraph({ shape: 'circle', x: t.x, y: t.y, r: 110, dur: 0.35, color: 'rgba(255,240,160,', friendly: true }); W.later(0.35, () => { boom(W, t.x, t.y, 110, L, sc(L, 44)); G.fx.pillar(t.x, t.y, '#fff6c2', 0.9, 110, 900); G.fx.burstRays(t.x, t.y, 40, '#fff6c2', 14, 200, 0.5); G.sfx('holy'); }); },
      pale: (P, W, L) => { pose(P, W, 'raise'); fam(P, W, 'angel', L); G.sfx('summon'); },
    }),
  };

  // 궁수 전용: 매의 눈 — 몇 초 동안 자동 조준 + 화살 유도
  G.SKILLS.hawk = S('hawk', '매의 눈', 'eye', '사 40:31', 14, '몇 초 동안 가장 가까운 적을 자동으로 겨눔 (궁수 전용)', {
    white: (P, W, L) => { P.hawkT = 5 + L.lv * 1.5; G.fx.ring(P.x, P.y, 10, 90, '#fff1a8', 0.4, 6); G.fx.text(P.x, P.y - 100, `매의 눈 ${Math.round(P.hawkT)}초`, '#fff1a8', 18, true); G.sfx('holy'); },
  }, { only: 'white' });
  G.SKILL_LIST = Object.keys(G.SKILLS);
  G.skillDesc = (id, cls) => {
    const S2 = G.SKILLS[id], F = { base: '검', red: '큰 칼', white: '활', black: '저울', pale: '완드' }[cls];
    if (id === 'hawk') return cls === 'white' ? '활: 몇 초 동안 자동 조준 · 쿨타임 동안은 직접 조준' : '궁수만 쓸 수 있음';
    const per = {
      focus: { base: '발도 — 모은 만큼 멀리 베며 지나감', red: '대지 가르기 — 앞으로 땅을 쪼갬', white: '모아쏘기 — 관통하는 큰 화살 (3단계는 폭발)', black: '심판 광선 — 굵은 관통 광선', pale: '영혼 수확 — 끌어당기며 베고 영혼을 뜯어냄' },
      fire: { base: '불꽃 검기 3갈래', red: '내려찍고 앞으로 불기둥 다섯', white: '불화살 비 (지점)', black: '유성 셋 (지점)', pale: '불도깨비 둘 소환' },
      thunder: { base: '번개 찌르기 돌진', red: '내려찍고 주변 적에게 낙뢰', white: '연쇄 번개 화살', black: '폭풍 구름 (지점 · 낙뢰 계속)', pale: '폭풍 늑대 소환' },
      wind: { base: '회오리 베기 (움직이며 5연타)', red: '대검 회오리 (끌어당기며 6연타)', white: '회오리 화살 (천천히 날며 끌어당김)', black: '소용돌이 (지점 · 끌어당김)', pale: '망령의 바람 (몸 주위를 도는 영)' },
      rock: { base: '방패 강타 + 보호막', red: '지진 세 겹 + 보호막', white: '바위 화살 (멀리 밀침) + 보호막', black: '바위 감옥 (지점) + 보호막', pale: '돌 수호자 소환 + 보호막' },
      water: { base: '물결 검기 (느리게 · 회복)', red: '해일 내려찍기 (멀리 밀침)', white: '얼음 화살 다섯', black: '치유의 비 (지점 · 안에 서면 회복)', pale: '생수의 영 소환 (회복)' },
      trumpet: { base: '나팔 파동 (부채꼴)', red: '거대한 충격파', white: '소리 화살 (밀쳐 냄)', black: '지점 충격파', pale: '충격파 + 소환수 격노' },
      light: { base: '십자 빛 베기', red: '빛의 기둥 내려찍기', white: '빛줄기 (화면 끝까지)', black: '빛의 기둥 (지점)', pale: '천사 소환' },
    };
    return `${F}: ${per[id][cls]}`;
  };

  // ═════ 기술 칸 · 쿨타임 · 입력
  const slots = b => b.skills || (b.skills = [null, null]);
  G.skillCdOf = (P, sl) => { const S2 = G.SKILLS[sl.id]; return S2.cd * P.st.skillCd * (1 - 0.12 * (sl.lv - 1)); };
  PP.castSkill = function (W, i, chg = 0) {
    const sl = slots(this.b)[i], S2 = G.SKILLS[sl.id], s = this.st;
    const L = { W, lv: sl.lv, el: S2.el, k: s.skillDmg * (1 + 0.3 * (sl.lv - 1)) * G.DMG_SCALE, chg };
    if (this.b.cls === 'pale') this.elem = sl.id === 'fire' ? 'red' : 'green';
    if (!G.save.meta.codex.skills?.[sl.id]) G.save.codex('skills', sl.id);
    const fn = S2.f[this.b.cls] || S2.f.base; if (!fn) { G.fx.text(this.x, this.y - 84, '이 무기로는 쓸 수 없음', '#ddd', 15); return; } fn(this, W, L);
    this.scd[i] = G.skillCdOf(this, sl); this.scdMax[i] = this.scd[i];
    G.fx.iconPop(this.x, this.y, 110, S2.icon, 34, 0.6);
    if (s.throneSkill) { const x = this.x, y = this.y; W.later(0.18, () => { W.circleHit(x, y, 175, 34 * s.skillDmg, { kb: 220, proc: false }); G.fx.pillar(x, y, '#fff1a8', 1.0, 90, 700); G.fx.ring(x, y, 10, 175, '#ffe08a', 0.5, 10); G.fx.shake(7); }); }
  };
  PP.skillInput = function (dt, W, c) {
    const b = this.b, sl = slots(b), held = [!!c.skill, !!c.skill2];
    this.scd = this.scd || [0, 0]; this.scdMax = this.scdMax || [1, 1]; this.skPrev = this.skPrev || [false, false];
    for (let i = 0; i < 2; i++) if (this.scd[i] > 0) this.scd[i] -= dt;
    const touch = G.input.usingTouch;
    for (let i = 0; i < 2; i++) {
      const h = held[i], prev = this.skPrev[i], press = h && !prev, rel = !h && prev; this.skPrev[i] = h;
      const s = sl[i];
      if (!s) { if (press && !(this.lockMsgT > 0)) { this.lockMsgT = 1; G.fx.text(this.x, this.y - 84, `무기 기술을 준비하는 중`, '#e6d2a6', 15); G.sfx('deny'); } continue; }
      const S2 = G.SKILLS[s.id];
      if (S2.hold) {
        if (press && this.scd[i] <= 0 && !this.focus) { this.focus = { i, t: 0, lvl: 0 }; this.act = null; this.chg = null; }
        else if (press && this.scd[i] > 0) G.sfx('deny');
        if (this.focus && this.focus.i === i) {
          const F = this.focus; F.t += dt; this.armorT = Math.max(this.armorT || 0, 0.05);
          const lv = F.t >= S2.charge[2] ? 3 : F.t >= S2.charge[1] ? 2 : F.t >= S2.charge[0] ? 1 : 0;
          if (lv > F.lvl) { F.lvl = lv; G.sfx('charge' + lv); G.fx.ring(this.x, this.y, 56, 8, '#fff1c8', 0.22, 3 + lv * 2); this.squash = 0.1; }
          if (!h || F.t > 2.5) { this.focus = null; this.castSkill(W, i, F.lvl); }
        }
        continue;
      }
      const go = touch ? rel : press;
      if (go) { if (this.scd[i] <= 0) this.castSkill(W, i); else { G.sfx('deny'); G.fx.text(this.x, this.y - 84, `${Math.ceil(this.scd[i])}초`, '#ddd', 15); } }
    }
  };
  // 이동 속도: 집중 중엔 느림
  const opu = PP.update;
  PP.update = function (dt, W, c) {
    if (this.focus) { this.slowT = Math.max(this.slowT, 0.05); }
    // 망령의 바람 (완드 · 바람)
    if (this.ghostAura) {
      const A = this.ghostAura; A.t -= dt; A.acc = (A.acc || 0) + dt; this.orbitA = (this.orbitA || 0) + dt * 5;
      if (A.acc > 0.25) { A.acc = 0; for (let k = 0; k < 3; k++) { const q = this.orbitA + k * TAU / 3, x = this.x + Math.cos(q) * 90, y = this.y + Math.sin(q) * 60; H().circHit(this, W, null, x, y, { r: 40, dmg: 7 * A.L.k, kb: 120, w: 'l', proc: false }); G.fx.soul(x, y, '#9ff0d0'); } }
      if (A.t <= 0) this.ghostAura = null;
    }
    return opu.call(this, dt, W, c);
  };
  // 회오리 화살: 날아가며 끌어당김
  const ous2 = WP.updateShots;
  WP.updateShots = function (dt) {
    for (const b of this.pshots) if (b.tornado) { const T2 = b.tornado; pullTo(this, b.x, b.y, 170, 900 * dt); T2.acc += dt; if (T2.acc > 0.2) { T2.acc = 0; H().circHit(this.player, this, null, b.x, b.y, o(T2.L, { r: 64, dmg: T2.L.k * 8, kb: 0, w: 'l', multi: true })); } if (G.chance(0.5)) G.fx.spark(b.x, b.y, '#bff6e0', 1, 120, 0.4, 3, { z: G.rand(5, 60) }); }
    return ous2.call(this, dt);
  };

})();
