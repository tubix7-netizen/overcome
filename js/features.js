'use strict';
// ───────── 방 안의 요소: 바닥 자국 · 부서지는 소품 · 함정 · 경고 표시 · 지역 분위기 · 보스 연출 ─────────
(() => {
  const WP = G.World.prototype, TAU = Math.PI * 2;

  // ═════ 1. 바닥 자국 (방이 끝날 때까지 남음)
  WP.decal = function (kind, x, y, o = {}) {
    const R = this.room; if (!R) return;
    const g = R.floor.getContext('2d'), r = o.r || 30; R.floorDirty = true;
    g.save(); g.translate(x, y);
    switch (kind) {
      case 'scorch': {
        const gr = g.createRadialGradient(0, 0, 0, 0, 0, r); gr.addColorStop(0, 'rgba(12,6,4,0.6)'); gr.addColorStop(0.6, 'rgba(20,10,6,0.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, r, r * 0.85, 0, 0, TAU); g.fill();
        g.strokeStyle = 'rgba(10,4,2,0.35)'; g.lineWidth = 2;
        for (let i = 0; i < 9; i++) { const a = G.rand(0, TAU), l = r * G.rand(0.5, 1.1); g.beginPath(); g.moveTo(Math.cos(a) * r * 0.3, Math.sin(a) * r * 0.3); g.lineTo(Math.cos(a) * l, Math.sin(a) * l * 0.85); g.stroke(); }
        break;
      }
      case 'crack': {
        g.lineCap = 'round';
        for (let i = 0; i < 7; i++) {
          let a = i / 7 * TAU + G.rand(-0.3, 0.3), px = 0, py = 0; const L = r * G.rand(0.6, 1.1);
          const pts = [[0, 0]]; for (let s = 0; s < 5; s++) { a += G.rand(-0.5, 0.5); px += Math.cos(a) * L / 5; py += Math.sin(a) * L / 5 * 0.85; pts.push([px, py]); }
          for (const [w, c] of [[4, 'rgba(0,0,0,0.5)'], [1.4, 'rgba(255,255,255,0.08)']]) { g.lineWidth = w * (c.includes('255') ? 1 : 1); g.strokeStyle = c; g.beginPath(); pts.forEach((p, k) => k ? g.lineTo(p[0] + (c.includes('255') ? -1 : 0), p[1] - (c.includes('255') ? 1 : 0)) : g.moveTo(p[0], p[1])); g.stroke(); }
        }
        g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(0, 0, r * 0.25, r * 0.2, 0, 0, TAU); g.fill();
        break;
      }
      case 'stain': {
        const col = o.col || '#5a1a1a';
        g.fillStyle = G.rgba(G.shade(col, -0.55), 0.38);
        g.beginPath(); g.ellipse(0, 0, r, r * 0.6, G.rand(0, 3), 0, TAU); g.fill();
        for (let i = 0; i < 7; i++) { const a = (o.ang ?? G.rand(0, TAU)) + G.rand(-0.7, 0.7), d = r * G.rand(0.8, 2); g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d * 0.8, G.rand(1.5, 4.5), 0, TAU); g.fill(); }
        break;
      }
      case 'arrow': {
        g.rotate(o.ang || 0); g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 3; g.beginPath(); g.moveTo(-14, 3); g.lineTo(2, 3); g.stroke();
        g.strokeStyle = '#8a7050'; g.lineWidth = 2; g.beginPath(); g.moveTo(-14, 0); g.lineTo(2, 0); g.stroke();
        g.fillStyle = '#e8e0d0'; g.beginPath(); g.moveTo(-14, 0); g.lineTo(-19, -3); g.lineTo(-11, 0); g.lineTo(-19, 3); g.fill();
        g.fillStyle = 'rgba(0,0,0,0.4)'; g.beginPath(); g.arc(3, 0, 2.4, 0, TAU); g.fill();
        break;
      }
      case 'shards': {
        const col = o.col || '#9a5a30';
        for (let i = 0; i < 9; i++) { const a = G.rand(0, TAU), d = G.rand(4, 26), s = G.rand(2.5, 6); g.save(); g.translate(Math.cos(a) * d, Math.sin(a) * d * 0.7); g.rotate(G.rand(0, 6)); g.fillStyle = G.shade(col, G.rand(-0.35, 0.15)); g.beginPath(); g.moveTo(-s, -s * 0.4); g.lineTo(s * 0.6, -s * 0.7); g.lineTo(s, s * 0.5); g.lineTo(-s * 0.3, s * 0.6); g.closePath(); g.fill(); g.restore(); }
        break;
      }
      case 'scuff': {
        g.rotate(o.ang || 0); g.strokeStyle = 'rgba(0,0,0,0.16)'; g.lineWidth = 3; g.lineCap = 'round';
        for (const dy of [-5, 5]) { g.beginPath(); g.moveTo(-30, dy); g.lineTo(0, dy * 0.6); g.stroke(); }
        break;
      }
      case 'rune': {
        g.scale(1, 1); g.strokeStyle = G.rgba(o.col || '#b18cff', 0.22); g.lineWidth = 2;
        g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); g.beginPath(); g.arc(0, 0, r * 0.7, 0, TAU); g.stroke();
        for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.beginPath(); g.moveTo(Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); g.stroke(); }
        break;
      }
    }
    g.restore();
  };

  // ═════ 2. 부서지는 소품 (항아리 · 상자 · 통 · 촛대 · 수정 · 금화 더미)
  WP.hitProps = function (test) {
    const R = this.room; if (!R) return;
    let broke = false;
    for (const p of R.decor) if (p.hp > 0 && test(p)) {
      p.hp--; p.hitT = 0.18;
      if (p.hp <= 0) { this.breakProp(p); broke = true; }
      else { G.fx.debris(p.x, p.y, G.BREAK_COL[p.kind] || '#8a6a4a', 3, { z: 14 }); G.sfx('hit'); }
    }
    if (broke) R.decor = R.decor.filter(p => !p.broken);
  };
  WP.hitPropsCircle = function (x, y, r) { this.hitProps(p => Math.hypot(p.x - x, p.y - y) < r + 16 * (p.s || 1)); };
  WP.hitPropsArc = function (P, a, range, arc) { this.hitProps(p => { const d = Math.hypot(p.x - P.x, p.y - P.y); return d < range + 16 && Math.abs(G.angDiff(a, Math.atan2(p.y - P.y, p.x - P.x))) < arc / 2 + 0.35; }); };
  WP.breakProp = function (p) {
    p.broken = true; const col = G.BREAK_COL[p.kind] || '#8a6a4a';
    G.fx.debris(p.x, p.y, col, 12, { z: 16 }); G.fx.debris(p.x, p.y, G.shade(col, -0.35), 6, { z: 10 }); G.fx.dust(p.x, p.y, 7);
    if (p.kind === 'crystal') { G.fx.spark(p.x, p.y, '#ead6ff', 16, 280, 0.6, 3.5, { z: 24, shape: 'star' }); G.fx.muzzle(p.x, p.y, 24, '#c8a0ff', 2); }
    if (p.kind === 'candles') G.fx.dust(p.x, p.y - 12, 6, 'rgba(70,70,80,0.55)');
    if (p.kind === 'barrel' || p.kind === 'crate') G.fx.spark(p.x, p.y, '#d8b080', 6, 200, 0.4, 2.5, { z: 14, glow: false });
    this.decal('shards', p.x, p.y, { col });
    G.sfx('break'); G.fx.shake(2.5); G.fx.ring(p.x, p.y, 6, 40, '#fff1c8', 0.2, 3);
    if (p.kind === 'coins') for (let i = 0, n = G.randi(4, 7); i < n; i++) this.dropGold(p.x, p.y, 1);
    else { if (G.chance(0.35)) for (let i = 0, n = G.randi(1, 3); i < n; i++) this.dropGold(p.x, p.y, 1); if (G.chance(0.05)) this.pickups.push({ kind: 'heart', x: p.x, y: p.y, t: 0 }); }
  };
  const om = WP.melee; WP.melee = function (P, a, range, arc, dmg, o) { om.call(this, P, a, range, arc, dmg, o); this.hitPropsArc(P, a, range, arc); };
  const oc = WP.circleHit; WP.circleHit = function (x, y, r, dmg, o = {}) { oc.call(this, x, y, r, dmg, o); if (dmg > 0 && r < 420) this.hitPropsCircle(x, y, r); };

  // ═════ 3. 함정 (가시 발판 · 불기둥 구멍) — 전투 중에만 작동, 적도 맞음
  WP.setupTraps = function () {
    this.traps = [];
    if (!(this.type === 'fight' || this.type === 'elite')) return;
    if (this.roomIdx === 0 && this.tier === 0) return;
    const deco = this.stage.theme.deco, fire = ['altar', 'babylon', 'purple', 'heaven'].includes(deco);
    const groups = G.randi(2, 3) + (this.type === 'elite' ? 1 : 0);
    const st0 = this.lay ? this.lay.start : { x: this.w / 2, y: this.h - 90 };
    const ok = this.lay ? (x, y) => this.walkable(x, y, 44) && Math.hypot(x - st0.x, y - st0.y) > 260 && !this.lay.prot.has((q => Math.floor(q.u) * this.lay.B + Math.floor(q.v))(this.lay.uv(x, y))) && !this.traps.some(q => Math.hypot(q.x - x, q.y - y) < 80) : (x, y) => x > 110 && x < this.w - 110 && y > 180 && y < this.h - 150 && Math.hypot(x - this.w / 2, y - (this.h - 90)) > 240 && !this.pillars.some(p => Math.hypot(p.x - x, p.y - y) < p.r + 70) && !this.traps.some(q => Math.hypot(q.x - x, q.y - y) < 80);
    for (let gi = 0, tries = 0; gi < groups && tries < 300; tries++) {
      const p0 = this.lay ? this.randPoint(40) : { x: G.rand(140, this.w - 140), y: G.rand(200, this.h - 180) }, x = p0.x, y = p0.y;
      if (fire && G.chance(0.6)) { if (!ok(x, y)) continue; this.traps.push({ kind: 'fire', x, y, r: 40, off: G.rand(0, 3.8), hitE: new Set() }); gi++; continue; }
      const horiz = G.chance(0.5), n = G.randi(2, 4), S = 60, pts = [];
      const dx = this.lay ? S / Math.SQRT2 : S, dy = this.lay ? (horiz ? -S : S) / Math.SQRT2 : 0;
      for (let i = 0; i < n; i++) pts.push(this.lay ? [x + i * dx, y + i * dy] : [x + (horiz ? i * S : 0), y + (horiz ? 0 : i * S)]);
      if (!pts.every(p => ok(p[0], p[1]))) continue;
      const base = G.rand(0, 3.3);
      pts.forEach((p, i) => this.traps.push({ kind: 'spike', x: p[0], y: p[1], s: S, off: base + i * 0.24, hitE: new Set() }));
      gi++;
    }
  };
  const SP = { period: 3.3, warn: 2.0, up: 2.55, down: 3.15 }, FP = { period: 3.9, warn: 2.3, burn: 3.0 };
  const trapState = (W, tr) => {
    if (W.state !== 'fight') return { s: 'idle', k: 0 };
    if (tr.kind === 'spike') { const ph = (W.time + tr.off) % SP.period; return ph < SP.warn ? { s: 'idle', k: 0 } : ph < SP.up ? { s: 'warn', k: (ph - SP.warn) / (SP.up - SP.warn) } : ph < SP.down ? { s: 'up', k: (ph - SP.up) / (SP.down - SP.up) } : { s: 'retract', k: (ph - SP.down) / (SP.period - SP.down) }; }
    const ph = (W.time + tr.off) % FP.period; return ph < FP.warn ? { s: 'idle', k: 0 } : ph < FP.burn ? { s: 'warn', k: (ph - FP.warn) / (FP.burn - FP.warn) } : { s: 'burn', k: (ph - FP.burn) / (FP.period - FP.burn) };
  };
  WP.trapState = function (tr) { return trapState(this, tr); };
  WP.drawTrapsBright3 = function (ctx, t) {
    if (!this.traps) return;
    for (const tr of this.traps) {
      if (tr.kind !== 'fire') continue;
      const st = trapState(this, tr), y = G.AY(tr.y);
      if (st.s === 'warn') G.glow(ctx, tr.x, y, 40 + st.k * 30, '#ff7a2a', 0.3 + st.k * 0.4);
      if (st.s === 'burn') { const a = st.k < 0.1 ? st.k / 0.1 : st.k > 0.85 ? (1 - st.k) / 0.15 : 1, sc = 1.6 + Math.sin(t * 20) * 0.1; ctx.save(); ctx.globalAlpha = a; G.flame(ctx, tr.x - 10, y, sc * 0.85, t, '#ff7a2a', tr.off); G.flame(ctx, tr.x + 10, y, sc * 0.85, t * 1.1, '#ff7a2a', tr.off + 2); G.flame(ctx, tr.x, y + 2, sc * 1.25, t, '#ffa040', tr.off + 5); ctx.restore(); }
    }
  };
  WP.updateTraps = function (dt) {
    if (!this.traps || !this.traps.length) return;
    const P = this.player, dP = (5 + this.tier * 1.3) * this.diff.dmg, dE = 18 + this.tier * 5;
    for (const tr of this.traps) {
      const st = trapState(this, tr), live = st.s === 'up' || st.s === 'burn';
      if (st.s !== tr.prev) {
        const near = Math.hypot(P.x - tr.x, P.y - tr.y) < 650;
        if (st.s === 'up') { G.fx.streak(tr.x, tr.y, -Math.PI / 2, '#e8eef4', 3, 260, { z: 6, spread: 1.2 }); if (near && !tr.off2) G.sfx('spike'); }
        if (st.s === 'burn') { G.fx.spark(tr.x, tr.y, '#ffb040', 12, 220, 0.6, 4, { z: 10, up: 2.5, g: -60 }); G.fx.ring(tr.x, tr.y, 10, tr.r * 1.4, '#ff9a3a', 0.3, 5); if (near) G.sfx('fire'); }
        if (!live) tr.hitE.clear();
        tr.prev = st.s; tr.hitP = false;
      }
      if (st.s === 'warn' && tr.kind === 'fire' && Math.random() < dt * 14) G.fx.dust(tr.x + G.rand(-12, 12), tr.y, 1, 'rgba(60,50,50,0.5)');
      if (st.s === 'burn' && Math.random() < dt * 30) G.fx.spark(tr.x + G.rand(-14, 14), tr.y, G.pick(['#ffb040', '#ff6a20', '#ffe08a']), 1, 60, 0.7, 3.5, { z: G.rand(10, 40), up: 2, g: -160 });
      if (!live) continue;
      const inside = (o, rr) => { if (tr.kind !== 'spike') return Math.hypot(o.x - tr.x, o.y - tr.y) < tr.r + rr * 0.4; let ax = o.x - tr.x, ay = o.y - tr.y; if (this.lay) { const q = (ax - ay) / Math.SQRT2; ay = (ax + ay) / Math.SQRT2; ax = q; } return Math.abs(ax) < tr.s / 2 + rr * 0.3 && Math.abs(ay) < tr.s / 2 + rr * 0.3; };
      if (!tr.hitP && !P.dead && P.z < 20 && inside(P, P.r)) { if (P.hurt(dP, this, tr.x, tr.y)) { tr.hitP = true; if (tr.kind === 'fire') G.fx.spark(P.x, P.y, '#ff9a3a', 8, 200, 0.4, 3, { z: 30 }); } }
      for (const e of this.enemies) {
        if (!e.alive || e.isBoss || tr.hitE.has(e) || (e.look && e.look.t === 'swarm') || !inside(e, e.r)) continue;
        tr.hitE.add(e); this.rawDamage(e, dE, tr.kind === 'fire' ? '#ffb070' : '#e8eef4');
        G.fx.streak(e.x, e.y, -Math.PI / 2, tr.kind === 'fire' ? '#ffb040' : '#ffffff', 4, 300, { z: 20 });
        if (tr.kind === 'fire') e.burn = { t: 2.5, tick: 0.5, dps: 6 + this.tier * 2 };
      }
    }
  };
  WP.drawTrapsGround = function (ctx, t, L) {
    if (!this.traps) return;
    for (const tr of this.traps) {
      const st = trapState(this, tr);
      ctx.save(); ctx.translate(tr.x, tr.y);
      if (tr.kind === 'spike') {
        if (this.lay) ctx.rotate(Math.PI / 4);
        const h = tr.s / 2 - 3;
        G.rrect(ctx, -h, -h, h * 2, h * 2, 6); ctx.fillStyle = G.lg(ctx, 0, -h, 0, h, ['#4e535c', '#2e3238']); ctx.fill(); ctx.strokeStyle = '#15171b'; ctx.lineWidth = 2; ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.1)'; ctx.lineWidth = 1; G.rrect(ctx, -h + 3, -h + 3, h * 2 - 6, h * 2 - 6, 4); ctx.stroke();
        const warn = st.s === 'warn', ext = st.s === 'up' ? Math.min(1, st.k * 8) : st.s === 'retract' ? 1 - st.k : warn ? 0.18 * st.k : 0;
        for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
          const hx = i * h * 0.6, hy = j * h * 0.6;
          ctx.fillStyle = warn ? `rgba(255,${80 + 60 * Math.sin(t * 30)},60,${0.5 + st.k * 0.5})` : '#0e0f12'; ctx.beginPath(); ctx.ellipse(hx, hy, 4.5, 3.4, 0, 0, TAU); ctx.fill();
          if (ext > 0) { const sh = 18 * ext; ctx.fillStyle = G.lg(ctx, hx - 4, 0, hx + 4, 0, ['#6a7078', '#eef2f6', '#8a929c']); ctx.beginPath(); ctx.moveTo(hx - 4, hy); ctx.lineTo(hx, hy - sh); ctx.lineTo(hx + 4, hy); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#1a1c20'; ctx.lineWidth = 1; ctx.stroke(); }
        }
        if (warn) L(tr.x, tr.y, 70, 0.5 * st.k, '#ff5030');
      } else {
        const r = tr.r;
        ctx.fillStyle = G.rg(ctx, 0, 0, r * 0.5, r + 8, ['#3a302a', '#1e1814']); ctx.beginPath(); ctx.ellipse(0, 0, r + 6, (r + 6) * 0.8, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#120c0a'; ctx.lineWidth = 2; ctx.stroke();
        const glow = st.s === 'warn' ? st.k : st.s === 'burn' ? 1 : 0.15 + Math.sin(t * 2 + tr.off) * 0.05;
        ctx.fillStyle = `rgba(${Math.round(40 + 215 * glow)},${Math.round(20 + 120 * glow)},20,1)`; ctx.beginPath(); ctx.ellipse(0, 0, r * 0.72, r * 0.58, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#1a1210'; ctx.lineWidth = 3.4; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * r * 0.26, -r * 0.55); ctx.lineTo(i * r * 0.26, r * 0.55); ctx.stroke(); }
        ctx.beginPath(); ctx.moveTo(-r * 0.7, 0); ctx.lineTo(r * 0.7, 0); ctx.stroke();
        if (glow > 0.2) L(tr.x, tr.y, 90 + glow * 160, 0.4 + glow * 0.5, '#ff8a3a');
      }
      ctx.restore();
    }
  };
  WP.drawTrapsBright = function (ctx, t) {
    if (!this.traps) return;
    for (const tr of this.traps) {
      if (tr.kind !== 'fire') continue;
      const st = trapState(this, tr);
      if (st.s === 'warn') { G.glow(ctx, tr.x, tr.y, 40 + st.k * 30, '#ff7a2a', 0.3 + st.k * 0.4); ctx.save(); ctx.globalAlpha = st.k; ctx.strokeStyle = 'rgba(255,120,60,0.8)'; ctx.lineWidth = 2; ctx.setLineDash([8, 6]); ctx.lineDashOffset = -t * 40; ctx.beginPath(); ctx.ellipse(tr.x, tr.y, tr.r, tr.r * 0.8, 0, 0, TAU); ctx.stroke(); ctx.restore(); }
      if (st.s === 'burn') {
        const a = st.k < 0.1 ? st.k / 0.1 : st.k > 0.85 ? (1 - st.k) / 0.15 : 1, sc = 1.6 + Math.sin(t * 20) * 0.1;
        ctx.save(); ctx.globalAlpha = a;
        G.flame(ctx, tr.x - 10, tr.y, sc * 0.85, t, '#ff7a2a', tr.off); G.flame(ctx, tr.x + 10, tr.y, sc * 0.85, t * 1.1, '#ff7a2a', tr.off + 2); G.flame(ctx, tr.x, tr.y + 2, sc * 1.25, t, '#ffa040', tr.off + 5);
        ctx.restore();
      }
    }
  };

  // ═════ 4. 총구 섬광 · 탄 소멸 · 화살 꽂힘 · 소환진
  const osh = WP.shoot;
  WP.shoot = function (o) {
    osh.call(this, o); const b = this.pshots[this.pshots.length - 1];
    if (this._mzT !== this.time) { this._mzT = this.time; G.fx.muzzle(b.x, b.y, b.h || 18, b.color || (b.kind === 'arrow' ? '#fff1c8' : '#ffffff'), b.kind === 'wave' ? 1.4 : 0.8); }
  };
  const oeb = WP.ebulletAt;
  WP.ebulletAt = function (x, y, ang, spd, dmg, o = {}) { oeb.call(this, x, y, ang, spd, dmg, o); if (this._emT !== this.time) { this._emT = this.time; G.fx.muzzle(x, y, 22, o.color || '#ff3d6e', 1); } };
  const ous = WP.updateShots;
  WP.updateShots = function (dt) {
    const pe = this.eshots, pp = this.pshots;
    for (const b of pp) { if (b.kind === 'orb' && Math.random() < 0.6) G.fx.spark(b.x, b.y, b.color || '#fff1a8', 1, 40, 0.35, 2.6, { z: b.h || 18, g: 0, up: 0.2 }); else if (b.kind === 'arrow' && Math.random() < 0.2) G.fx.spark(b.x, b.y, b.color || '#fff1c8', 1, 20, 0.2, 1.8, { z: b.h || 18, g: 0, up: 0 }); }
    ous.call(this, dt);
    if (pe.length !== this.eshots.length) { const alive = new Set(this.eshots); let n = 0; for (const b of pe) if (!alive.has(b) && n++ < 20) G.fx.muzzle(b.x, b.y, b.h || 22, b.color || '#ff3d6e', 0.55); }
    if (pp.length !== this.pshots.length) { const alive = new Set(this.pshots); for (const b of pp) if (!alive.has(b) && b.kind === 'arrow' && !b.hit.size && b.x > 0 && b.y > 0 && b.x < this.w && b.y < this.h && Math.random() < 0.7) this.decal('arrow', b.x, b.y, { ang: Math.atan2(b.vy, b.vx) }); }
  };
  const osm = WP.spawnMob;
  WP.spawnMob = function (look, x, y, fe) { const e = osm.call(this, look, x, y, fe); G.fx.pillar(x, y, this.room ? this.room.th.trim : '#fff1c8', 0.7, 34, 380); e._sp = 1; return e; };
  const osd = WP.spawnDoors;
  WP.spawnDoors = function () {
    osd.call(this);
    for (const d of this.doors) { if (d.locked) continue; d.openT = 0; G.fx.dust(d.x + (d.nx || 0) * 14, (d.y || 0) + (d.ny ?? 1) * 14, 10); }
    if (this.doors.length) { G.sfx('gate'); G.fx.shake(4); }
  };

  // ═════ 5. 경고 표시 · 부활 진 · 보스 2단계 · 문 · 분위기 갱신
  WP.updateEnv = function (dt) {
    const P = this.player;
    this.updateTraps(dt);
    const R = this.room;
    if (R) for (const p of R.decor) if (p.hitT > 0) p.hitT -= dt;
    if (P.dashT > 0) this.hitPropsCircle(P.x, P.y, 22);
    if (P.dashT > 0 && !P._scuffed) { P._scuffed = true; this.decal('scuff', P.x, P.y, { ang: P.dashDir }); G.fx.dustRing(P.x, P.y, 20, 8); }
    if (P.dashT <= 0) P._scuffed = false;
    if (R) for (const p of R.decor) if (p.hp > 0) for (const b of this.pshots) if (Math.hypot(b.x - p.x, b.y - p.y) < (b.r || 8) + 14 * (p.s || 1)) { this.hitProps(q => q === p); break; }
    for (const e of this.enemies) {
      const w = e.state === 'windup' || e.state === 'fuse' || (e.isBoss && e.windup > 0.25 && !e.gen);
      if (w && !e._w && e.spawn <= 0) e.alertT = 0.55;
      e._w = w; if (e.alertT > 0) e.alertT -= dt;
      if (e._sp && e.spawn <= 0) { e._sp = 0; G.fx.dustRing(e.x, e.y, e.r * 1.6, 10); G.fx.ring(e.x, e.y, 8, e.r * 3, '#fff1c8', 0.3, 4); }
      if (e.state === 'windup' && e.ai === 'charge' && Math.random() < dt * 12) G.fx.dust(e.x - Math.cos(e.face) * 10, e.y, 1);
      if (e.state === 'fuse' && Math.random() < dt * 30) G.fx.spark(e.x, e.y, '#ffd060', 1, 120, 0.3, 2.5, { z: 26 });
      if (e.state === 'windup' && e.ai === 'caster' && Math.random() < dt * 25) { const a = G.rand(0, TAU); G.fx.spark(e.x + Math.cos(a) * 30, e.y + Math.sin(a) * 18, e.look.c, 1, 30, 0.4, 2.5, { z: 4, up: 1.2, g: -100 }); }
    }
    const B = this.boss;
    if (B && !B.dead) {
      if (B.phase2 && !B._p2) {
        B._p2 = true; this.rageT = this.time; this.hitstop = Math.max(this.hitstop, 0.16);
        G.fx.pillar(B.x, B.y, '#ff4030', 1.0, 140, 700); G.fx.burstRays(B.x, B.y, B.r * 1.5, '#ff6040', 14, 320, 0.8); G.fx.dustRing(B.x, B.y, B.r * 1.4, 18); G.fx.punch(0.08);
        for (let i = 0; i < 3; i++) this.later(i * 0.18, () => G.fx.ring(B.x, B.y, 20, 260 + i * 80, '#ff5040', 0.5, 10 - i * 2));
        const a = Math.atan2(P.y - B.y, P.x - B.x); if (Math.hypot(P.x - B.x, P.y - B.y) < 320) { P.vx += Math.cos(a) * 700; P.vy += Math.sin(a) * 700; }
        this.decal('crack', B.x, B.y, { r: B.r * 2 });
      }
      if (B.phase2 && Math.random() < dt * 22) G.fx.spark(B.x + G.rand(-B.r, B.r), B.y + G.rand(-B.r * 0.3, B.r * 0.3), G.pick(['#ff5030', '#ff8a40']), 1, 40, 0.9, 3.5, { z: 8, up: 1.6, g: -140 });
    }
    for (const d of this.doors) if (d.openT !== undefined && d.openT < 2) { d.openT += dt; if (d.openT < 0.9 && Math.random() < dt * 20) { const s = G.rand(-44, 44), nx = d.nx || 0, ny = d.ny ?? 1; G.fx.dust(d.x + ny * s + nx * 10, (d.y || 0) - nx * s + ny * 10, 1); } }
    for (const s of this.allies) if (Math.random() < dt * 14) G.fx.spark(s.x, s.y, '#8ff0c8', 1, 20, 0.5, 3, { z: 20, g: -20, up: 0.3 });
    if (this.bossDeath) { const bd = this.bossDeath; bd.t += dt; if (Math.random() < dt * 30) G.fx.spark(bd.b.x + G.rand(-bd.b.r, bd.b.r), bd.b.y, '#fff1c8', 1, 80, 0.8, 3, { z: G.rand(10, bd.b.r * 2.5), up: 2, g: -200 }); }
    this.updateAmbience(dt);
  };

  // ═════ 6. 지역 분위기 (떠다니는 것들) · 빛줄기
  const AMB = {
    marble: { kind: 'mote', col: '#ffe0a0', n: 36, vy: -8, shafts: 3 }, prison: { kind: 'drip', col: '#a8c8ff', n: 0, vy: 0 }, altar: { kind: 'ember', col: '#ff8a3a', n: 44, vy: -36 },
    purple: { kind: 'petal', col: '#d8a0ff', n: 26, vy: 20, shafts: 2 }, ash: { kind: 'ash', col: '#c8c4b8', n: 70, vy: 26 }, door: { kind: 'mote', col: '#fff0b0', n: 44, vy: -10, shafts: 4 },
    gold: { kind: 'glitter', col: '#ffe070', n: 40, vy: -4, shafts: 3 }, void: { kind: 'wisp', col: '#9c80e8', n: 30, vy: -14 }, babylon: { kind: 'ember', col: '#ffb03a', n: 36, vy: -30, shafts: 2 },
    heaven: { kind: 'snow', col: '#e8f0ff', n: 60, vy: 16, shafts: 4 },
  };
  WP.initAmbience = function () {
    const R = this.room, cfg = AMB[this.stage.theme.deco] || AMB.marble;
    R.amb = []; R.ambCfg = cfg;
    for (let i = 0; i < cfg.n; i++) R.amb.push(newMote(this, cfg, true));
    R.shafts = [];
    for (let i = 0; i < (cfg.shafts || 0); i++) R.shafts.push({ x: (i + 0.5) / cfg.shafts * this.w + G.rand(-60, 60), w: G.rand(50, 90), len: G.rand(420, 620), lean: G.rand(0.25, 0.45), ph: G.rand(0, 6) });
    R.ripples = [];
  };
  function newMote(W, cfg, anywhere) {
    const c = W.cam || { x: W.w / 2, y: W.h / 2 };
    const x = c.x + G.rand(-800, 800), y = anywhere ? c.y + G.rand(-500, 500) : (cfg.vy > 0 ? c.y - 520 : c.y + 520);
    return { x, y, z: G.rand(10, 140), vx: G.rand(-10, 10), vy: cfg.vy * G.rand(0.6, 1.4), s: G.rand(0.6, 1.4), p: G.rand(0, 6), rot: G.rand(0, 6) };
  }
  WP.updateAmbience = function (dt) {
    const R = this.room; if (!R) return; if (!R.amb) this.initAmbience();
    const cfg = R.ambCfg, c = this.cam;
    for (const m of R.amb) {
      m.x += (m.vx + Math.sin(this.time * 0.8 + m.p) * 12) * dt; m.y += m.vy * dt; m.rot += dt * (cfg.kind === 'petal' ? 2 : 0.5);
      if (Math.abs(m.x - c.x) > 820 || Math.abs(m.y - c.y) > 560) Object.assign(m, newMote(this, cfg, false));
    }
    if (cfg.kind === 'drip' && Math.random() < dt * 2.5) { const x = c.x + G.rand(-600, 600), y = c.y + G.rand(-300, 350); if (x > 0 && y > 0 && x < this.w && y < this.h) R.ripples.push({ x, y, t: 0 }); }
    for (const r of R.ripples) r.t += dt; R.ripples = R.ripples.filter(r => r.t < 1.2);
  };
  WP.drawAmbience = function (ctx, t) {
    const R = this.room; if (!R || !R.amb) return;
    const cfg = R.ambCfg;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const s of R.shafts) {
      const a = 0.05 + Math.sin(t * 0.6 + s.ph) * 0.02, x0 = s.x, y0 = G.VIEW.K < 1 ? G.AY(0, G.WALL3 - 30) : -G.WALL_H + 20, x1 = x0 + s.len * s.lean, y1 = y0 + s.len;
      const g = ctx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, G.rgba(cfg.col, a * 1.6)); g.addColorStop(1, G.rgba(cfg.col, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x0 - s.w * 0.3, y0); ctx.lineTo(x0 + s.w * 0.3, y0); ctx.lineTo(x1 + s.w * 0.8, y1); ctx.lineTo(x1 - s.w * 0.8, y1); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = cfg.col; ctx.strokeStyle = cfg.col;
    for (const m of R.amb) {
      const x = m.x, y = G.AY(m.y, m.z), tw = 0.5 + Math.sin(t * 3 + m.p) * 0.5;
      if (cfg.kind === 'ember') { ctx.globalAlpha = 0.5 + tw * 0.5; ctx.beginPath(); ctx.arc(x, y, 1.2 * m.s + 0.6, 0, TAU); ctx.fill(); G.glow(ctx, x, y, 8 * m.s, cfg.col, 0.3); }
      else if (cfg.kind === 'ash') { ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 0.45; ctx.fillStyle = cfg.col; ctx.save(); ctx.translate(x, y); ctx.rotate(m.rot); ctx.fillRect(-1.8 * m.s, -1 * m.s, 3.6 * m.s, 2 * m.s); ctx.restore(); ctx.globalCompositeOperation = 'lighter'; }
      else if (cfg.kind === 'petal') { ctx.globalAlpha = 0.45; ctx.save(); ctx.translate(x, y); ctx.rotate(m.rot); ctx.beginPath(); ctx.ellipse(0, 0, 3.6 * m.s, 1.6 * m.s, 0, 0, TAU); ctx.fill(); ctx.restore(); }
      else if (cfg.kind === 'glitter') { ctx.globalAlpha = tw * tw * 0.9; G.star(ctx, x, y, 3.2 * m.s, t, 0.25, 4); }
      else if (cfg.kind === 'wisp') { G.glow(ctx, x, y, 14 * m.s, cfg.col, 0.25 + tw * 0.2); }
      else if (cfg.kind === 'snow') { ctx.globalAlpha = 0.35 + tw * 0.4; ctx.beginPath(); ctx.arc(x, y, 1.4 * m.s, 0, TAU); ctx.fill(); }
      else { ctx.globalAlpha = 0.18 + tw * 0.25; ctx.beginPath(); ctx.arc(x, y, 1.3 * m.s, 0, TAU); ctx.fill(); }
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    for (const r of R.ripples) { const k = r.t / 1.2, ry = G.AY(r.y); ctx.strokeStyle = `rgba(190,215,255,${0.35 * (1 - k)})`; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(r.x, ry, 4 + k * 26, (4 + k * 26) * 0.5, 0, 0, TAU); ctx.stroke(); if (k < 0.15) { ctx.fillStyle = 'rgba(200,220,255,0.6)'; ctx.fillRect(r.x - 1, ry - 30 * (1 - k / 0.15) - 4, 2, 6); } }
    ctx.restore();
  };

  // ═════ 7. 경고 표시 · 문 앞 빛 · 보스 최후 빛살 그리기
  WP.drawEnvGround = function (ctx, t, L) {
    this.drawTrapsGround(ctx, t, L);
    for (const d of this.doors) {
      if (d.openT === undefined) continue;
      const k = Math.min(1, d.openT / 0.9), col = (G.REWARD_ICON[d.reward] || G.REWARD_ICON.card)[1];
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(d.x, d.y || 0); ctx.rotate(Math.atan2(d.ny ?? 1, d.nx || 0) - Math.PI / 2);
      const g = ctx.createLinearGradient(0, 0, 0, 190); g.addColorStop(0, G.rgba(col, 0.28 * k)); g.addColorStop(1, G.rgba(col, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-44, 0); ctx.lineTo(44, 0); ctx.lineTo(96, 190); ctx.lineTo(-96, 190); ctx.closePath(); ctx.fill();
      ctx.restore(); L(d.x + (d.nx || 0) * 30, (d.y || 0) + (d.ny ?? 1) * 30, 240, 0.8 * k, col);
    }
  };
  WP.drawAlerts = function (ctx, t) {
    for (const e of this.enemies) {
      if (!(e.alertT > 0) || !e.alive) continue;
      const k = 1 - e.alertT / 0.55, sc = G.outBack(Math.min(1, k * 4)), a = e.alertT < 0.12 ? e.alertT / 0.12 : 1;
      const x = e.x, y = e.y - this.spriteH(e) - 22 - (e.z || 0);
      ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.scale(sc, sc);
      G.glow(ctx, 0, 0, 26, '#ff3030', 0.6);
      ctx.rotate(Math.PI / 4); G.rrect(ctx, -10, -10, 20, 20, 4); ctx.fillStyle = e.isBoss || e.elite ? '#ffb020' : '#e8202a'; ctx.fill(); ctx.strokeStyle = '#1a0608'; ctx.lineWidth = 2; ctx.stroke(); ctx.rotate(-Math.PI / 4);
      ctx.fillStyle = '#fff'; ctx.font = "900 17px 'Noto Sans KR', sans-serif"; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('!', 0, 1);
      ctx.restore();
    }
  };
  WP.drawAlerts3 = function (ctx, t) {
    for (const e of this.enemies) {
      if (!(e.alertT > 0) || !e.alive) continue;
      const k = 1 - e.alertT / 0.55, sc = G.outBack(Math.min(1, k * 4)), a = e.alertT < 0.12 ? e.alertT / 0.12 : 1;
      ctx.save(); ctx.globalAlpha = a; ctx.translate(e.x, G.AY(e.y, this.headZ(e) + 26 + (e.z || 0))); ctx.scale(sc, sc);
      G.glow(ctx, 0, 0, 26, '#ff3030', 0.6); ctx.rotate(Math.PI / 4); G.rrect(ctx, -10, -10, 20, 20, 4); ctx.fillStyle = e.isBoss || e.elite ? '#ffb020' : '#e8202a'; ctx.fill(); ctx.strokeStyle = '#1a0608'; ctx.lineWidth = 2; ctx.stroke(); ctx.rotate(-Math.PI / 4);
      ctx.fillStyle = '#fff'; ctx.font = "900 17px 'Noto Sans KR', sans-serif"; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('!', 0, 1); ctx.restore();
    }
  };
  WP.drawBossDeath3 = function (ctx, t) {
    const bd = this.bossDeath; if (!bd) return;
    const b = bd.b, k = Math.min(1, bd.t / 1.5), cy = G.AY(b.y, this.headZ(b) * 0.5);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(b.x, cy);
    const n = 5 + Math.floor(k * 10);
    for (let i = 0; i < n; i++) { const L = 200 + k * 500 + (i % 3) * 60, w = 6 + k * 18; ctx.rotate(2.39996 + t * 0.01); ctx.globalAlpha = 0.25 + k * 0.4; const g = ctx.createLinearGradient(0, 0, L, 0); g.addColorStop(0, '#ffffff'); g.addColorStop(0.3, G.rgba(b.def.a, 0.9)); g.addColorStop(1, G.rgba(b.def.a, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, -2); ctx.lineTo(L, -w); ctx.lineTo(L, w); ctx.lineTo(0, 2); ctx.closePath(); ctx.fill(); }
    ctx.globalAlpha = 1; G.glow(ctx, 0, 0, 80 + k * 160, '#ffffff', 0.4 + k * 0.5); ctx.restore();
  };
  WP.drawBossDeath = function (ctx, t) {
    const bd = this.bossDeath; if (!bd) return;
    const b = bd.b, k = Math.min(1, bd.t / 1.5), cy = b.y - b.r * 1.3;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(b.x, cy);
    const n = 5 + Math.floor(k * 10);
    for (let i = 0; i < n; i++) {
      const a = i * 2.4 + t * 0.6, L = 200 + k * 500 + (i % 3) * 60, w = 6 + k * 18;
      ctx.rotate(2.39996); ctx.globalAlpha = 0.25 + k * 0.4;
      const g = ctx.createLinearGradient(0, 0, L, 0); g.addColorStop(0, '#ffffff'); g.addColorStop(0.3, G.rgba(b.def.a, 0.9)); g.addColorStop(1, G.rgba(b.def.a, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, -2); ctx.lineTo(L, -w); ctx.lineTo(L, w); ctx.lineTo(0, 2); ctx.closePath(); ctx.fill();
    }
    ctx.globalAlpha = 1; G.glow(ctx, 0, 0, 80 + k * 160, '#ffffff', 0.4 + k * 0.5);
    ctx.restore();
  };

  // ═════ 8. 보스 처치 연출 (빛이 새어 나오며 연쇄 폭발 → 대폭발)
  WP.onBossDead = function (b) {
    for (const e of this.enemies) if (!e.dead) { e.dead = true; G.fx.spark(e.x, e.y, '#fff', 8, 200, 0.5, 4, { z: 30 }); G.fx.corpse(e); }
    this.eshots = []; this.tele = []; this.pull = null; this.traps = [];
    G.fx.flash('#ffffff', 0.4); G.fx.shake(12); G.sfx('boss'); this.hitstop = 0.3; this.slowmo = 2.2; G.fx.punch(0.1); G.buzz([60, 40, 120]);
    G.save.codex('bosses', this.stage.id); { const tk = G.BOSS_TALK[this.stage.id]; if (tk) this.say(b.def.name, tk.defeat, b.def.a); } this.run.stats.bosses = (this.run.stats.bosses || 0) + 1;
    this.state = 'reward'; this.bossDeath = { b, t: 0 }; b.windup = 0; b.dashing = null; b.jump = null; b.z = 0;
    let n = 0;
    const boom = () => {
      if (!this.bossDeath) return;
      const r = b.r, x = b.x + G.rand(-r, r), y = b.y + G.rand(-r * 0.5, r * 0.3), z = G.rand(20, r * 2.4);
      G.fx.spark(x, y, b.def.a, 14, 360, 0.6, 5, { z }); G.fx.impact(x, y, z, b.def.a, 1.7); G.fx.shake(7); G.sfx('boom'); b.flash = 0.1;
      if (++n < 8) this.later(0.17, boom);
    };
    this.later(0.25, boom);
    this.later(1.55, () => this.bossFinale(b));
  };
  WP.bossFinale = function (b) {
    this.bossDeath = null; b.gone = true;
    G.fx.flash('#ffffff', 0.85); G.fx.shake(22); G.sfx('boom'); this.hitstop = 0.14; G.fx.punch(0.16);
    G.fx.spark(b.x, b.y, b.def.a, 50, 620, 1.0, 6, { z: 60 }); G.fx.spark(b.x, b.y, '#ffffff', 28, 440, 0.8, 4, { z: 60, shape: 'star' }); G.fx.debris(b.x, b.y, G.shade(b.def.c, -0.2), 26, { z: 60 });
    G.fx.ring(b.x, b.y, 20, 440, b.def.a, 0.8, 14); G.fx.ring(b.x, b.y, 10, 260, '#ffffff', 0.5, 8); G.fx.burstRays(b.x, b.y, 70, b.def.a, 18, 420, 1.0); G.fx.pillar(b.x, b.y, '#fff1c8', 1.4, 130, 800);
    for (let i = 0; i < 14; i++) G.fx.soul(b.x + G.rand(-b.r, b.r), b.y + G.rand(-20, 20), '#fff6d8');
    this.decal('scorch', b.x, b.y, { r: b.r * 2.6 }); this.decal('crack', b.x, b.y, { r: b.r * 2.3 });
    G.fx.text(b.x, b.y - 120, `${this.stage.name} 정화 완료!`, '#fff1a8', 38, true);
    for (let i = 0; i < 20; i++) this.dropGold(b.x, b.y, Math.round(3 + this.tier));
    const setCh = 0.12 + (this.run.diff === 'truth' ? 0.05 : 0);
    this.dropItem(b.x + 60, b.y + 40, G.chance(setCh) ? G.randomSetItem(this.run.build, this.tier) : G.makeItem({ tier: this.tier, cls: this.run.build.cls, rar: G.chance(0.35) ? 'legend' : 'epic' }));
    this.g.addXp(40 + this.tier * 5);
    if (this.stage.promise) this.rewardQueue.push('promise');
    if (!this.stage.final) this.rewardQueue.push('card');
    this.later(1.3, () => this.nextReward());
  };
})();
