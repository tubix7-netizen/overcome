'use strict';
// ───────── 이펙트: 파티클 · 불꽃 줄기 · 충격 · 피해 숫자 · 베기 궤적 · 화면 흔들림/반동 ─────────
G.fx = {
  parts: [], texts: [], slashes: [], rings: [], impacts: [], corpses: [], pillars: [], pops: [], flies: [], rays: [], shakeA: 0, flashA: 0, flashC: '#fff', kickX: 0, kickY: 0, zoomPunch: 0,
  reset() { this.parts = []; this.texts = []; this.slashes = []; this.rings = []; this.impacts = []; this.corpses = []; this.pillars = []; this.pops = []; this.flies = []; this.rays = []; this.shakeA = 0; this.flashA = 0; this.kickX = this.kickY = 0; this.zoomPunch = 0; },
  spark(x, y, color, n = 8, spd = 220, life = 0.45, size = 4, o = {}) {
    for (let i = 0; i < n && this.parts.length < 900; i++) {
      const a = o.ang !== undefined ? o.ang + G.rand(-(o.spread || 0.6), o.spread || 0.6) : G.rand(0, G.TAU);
      const v = G.rand(0.35, 1) * spd;
      this.parts.push({ x, y, z: o.z ?? 14, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.8, vz: G.rand(60, 220) * (o.up ?? 1), life: life * G.rand(0.6, 1.2), max: life, size: size * G.rand(0.6, 1.3), color, g: o.g ?? 520, glow: o.glow ?? true, shape: o.shape || 'dot', rot: G.rand(0, 6) });
    }
  },
  // 방향성 불꽃 줄기 (타격감 핵심)
  streak(x, y, ang, color = '#fff', n = 6, spd = 520, o = {}) {
    for (let i = 0; i < n && this.parts.length < 900; i++) {
      const a = ang + G.rand(-(o.spread ?? 0.7), o.spread ?? 0.7), v = G.rand(0.45, 1) * spd;
      this.parts.push({ x, y, z: o.z ?? 26, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: G.rand(-40, 120), life: G.rand(0.12, 0.26), max: 0.26, size: G.rand(1.6, 3) * (o.w || 1), color, g: 300, glow: true, shape: 'streak', drag: 5 });
    }
  },
  debris(x, y, color, n = 6, o = {}) {
    for (let i = 0; i < n && this.parts.length < 900; i++) {
      const a = G.rand(0, G.TAU), v = G.rand(60, 240);
      this.parts.push({ x, y, z: o.z ?? 20, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7, vz: G.rand(150, 360), life: G.rand(0.5, 0.9), max: 0.9, size: G.rand(2.5, 5), color, g: 900, glow: false, shape: 'chunk', rot: G.rand(0, 6), spin: G.rand(-14, 14) });
    }
  },
  dust(x, y, n = 6, color = 'rgba(220,210,190,0.7)') {
    for (let i = 0; i < n && this.parts.length < 900; i++) this.parts.push({ x: x + G.rand(-10, 10), y: y + G.rand(-4, 4), z: 2, vx: G.rand(-60, 60), vy: G.rand(-24, 24), vz: G.rand(20, 60), life: G.rand(0.3, 0.6), max: 0.6, size: G.rand(5, 10), color, g: 0, glow: false, shape: 'smoke' });
  },
  soul(x, y, color = '#e8f6ff') { this.parts.push({ x, y, z: 30, vx: G.rand(-14, 14), vy: 0, vz: 70, life: 0.9, max: 0.9, size: 7, color, g: -30, glow: true, shape: 'soul', rot: G.rand(0, 6) }); },
  impact(x, y, z, color = '#fff', size = 1) { this.impacts.push({ x, y, z, color, size, t: 0, dur: 0.16, rot: G.rand(0, 6) }); },
  // 총구 섬광 · 시전 섬광 (별 없이 빛만)
  muzzle(x, y, z, color = '#fff', size = 1) { if (this.impacts.length < 120) this.impacts.push({ x, y, z, color, size, t: 0, dur: 0.1, rot: 0, glowOnly: true }); },
  // 하늘에서 내리꽂는 빛기둥
  pillar(x, y, color = '#fff1c8', dur = 0.6, w = 40, h = 420) { this.pillars.push({ x, y, color, dur, w, h, t: 0 }); },
  // 아이콘이 톡 튀어올랐다 사라짐
  iconPop(x, y, z, icon, size = 40, dur = 0.9) { this.pops.push({ x, y, z, icon, size, dur, t: 0 }); },
  // 사방으로 퍼지는 빛줄기 (보상 획득 · 보스 처치)
  burstRays(x, y, z, color = '#fff1c8', n = 10, len = 160, dur = 0.5) { this.rays.push({ x, y, z, color, n, len, dur, t: 0, rot: G.rand(0, 6) }); },
  dustRing(x, y, r = 40, n = 12, color = 'rgba(210,200,180,0.6)') {
    for (let i = 0; i < n && this.parts.length < 900; i++) { const a = i / n * G.TAU + G.rand(-0.2, 0.2), v = G.rand(90, 170); this.parts.push({ x: x + Math.cos(a) * r * 0.5, y: y + Math.sin(a) * r * 0.5, z: 4, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: G.rand(10, 40), life: G.rand(0.4, 0.7), max: 0.7, size: G.rand(7, 12), color, g: 0, glow: false, shape: 'smoke', drag: 4 }); }
  },
  // 화면 좌표에서 HUD로 날아가는 아이콘 (골드 등)
  fly(sx, sy, icon, tx, ty, onArrive) { if (this.flies.length < 40) this.flies.push({ sx, sy, icon, tx, ty, t: 0, dur: G.rand(0.45, 0.6), arc: G.rand(-80, 80), onArrive }); },
  text(x, y, str, color = '#fff', size = 20, big = false, o = {}) {
    if (this.texts.length > 80) this.texts.shift();
    let icon = o.icon; str = String(str);
    if (G.stripEmoji) { const m = str.match(/[\u2600-\u27BF]|[\uD83C-\uDBFF][\uDC00-\uDFFF]/); if (m) { icon = icon || G.iconName(m[0]) || G.iconName(m[0] + '\uFE0F'); str = G.stripEmoji(str).replace(/\uFE0F/g, '').trim(); } }
    this.texts.push({ x: x + G.rand(-10, 10), y, str, color, size, t: 0, life: big ? 1.1 : 0.8, big, crit: o.crit, vx: big ? 0 : G.rand(-30, 30), icon });
  },
  slash(x, y, ang, range, arc, color = '#fff', dur = 0.18, width = 0.45, follow = null, o = {}) {
    this.slashes.push({ x, y, ang, range, arc, color, t: 0, dur, width, follow, dir: o.dir || 1, heavy: o.heavy });
  },
  ring(x, y, r0, r1, color = '#fff', dur = 0.35, w = 6) { this.rings.push({ x, y, r0, r1, color, t: 0, dur, w }); },
  shake(a) { if (G.settings && !G.settings.shake) return; this.shakeA = Math.min(24, Math.max(this.shakeA, a)); },
  kick(ang, amt) { if (G.settings && !G.settings.shake) return; this.kickX += Math.cos(ang) * amt; this.kickY += Math.sin(ang) * amt; },
  punch(a) { this.zoomPunch = Math.max(this.zoomPunch, a); },
  flash(c = '#fff', a = 0.35) { this.flashC = c; this.flashA = Math.max(this.flashA, a); },
  corpse(e) { if (this.corpses.length > 30) this.corpses.shift(); this.corpses.push({ e, t: 0, vx: (e.kx || 0) * 0.5 + G.rand(-20, 20), vy: (e.ky || 0) * 0.5 }); },

  update(dt) {
    for (const p of this.parts) {
      p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vz -= p.g * dt;
      if (p.z < 0) { p.z = 0; p.vz *= -0.3; p.vx *= 0.55; p.vy *= 0.55; }
      const dr = p.drag || 2.2; p.vx *= 1 - Math.min(1, dt * dr); p.vy *= 1 - Math.min(1, dt * dr); p.rot += dt * (p.spin || 6);
    }
    this.parts = this.parts.filter(p => p.life > 0);
    for (const t of this.texts) t.t += dt;
    this.texts = this.texts.filter(t => t.t < t.life);
    for (const s of this.slashes) { s.t += dt; if (s.follow) { s.x = s.follow.x; s.y = s.follow.y; } }
    this.slashes = this.slashes.filter(s => s.t < s.dur);
    for (const r of this.rings) r.t += dt;
    this.rings = this.rings.filter(r => r.t < r.dur);
    for (const m of this.impacts) m.t += dt;
    this.impacts = this.impacts.filter(m => m.t < m.dur);
    for (const c of this.corpses) { c.t += dt; c.e.x += c.vx * dt; c.e.y += c.vy * dt; c.vx *= 1 - Math.min(1, dt * 6); c.vy *= 1 - Math.min(1, dt * 6); }
    this.corpses = this.corpses.filter(c => c.t < 0.9);
    for (const a of [this.pillars, this.pops, this.rays]) for (const o of a) o.t += dt;
    this.pillars = this.pillars.filter(o => o.t < o.dur); this.pops = this.pops.filter(o => o.t < o.dur); this.rays = this.rays.filter(o => o.t < o.dur);
    for (const f of this.flies) { f.t += dt; if (f.t >= f.dur && !f.done) { f.done = true; if (f.onArrive) f.onArrive(); } }
    this.flies = this.flies.filter(f => !f.done);
    this.shakeA *= Math.pow(0.002, dt); if (this.shakeA < 0.2) this.shakeA = 0;
    const kd = Math.pow(0.0001, dt); this.kickX *= kd; this.kickY *= kd;
    this.zoomPunch *= Math.pow(0.002, dt);
    this.flashA = Math.max(0, this.flashA - dt * 2.2);
  },
  shakeOffset() { const a = this.shakeA * Math.min(1, this.shakeA / 12) * 0.8; return { x: G.rand(-a, a) + this.kickX, y: G.rand(-a, a) + this.kickY }; },

  // 바닥 레이어 (월드 좌표)
  drawGround(ctx) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const r of this.rings) {
      const k = r.t / r.dur, rad = G.lerp(r.r0, r.r1, G.outCubic(k));
      ctx.globalAlpha = (1 - k) * 0.9; ctx.strokeStyle = r.color; ctx.lineWidth = r.w * (1 - k * 0.6);
      ctx.beginPath(); ctx.arc(r.x, r.y, rad, 0, G.TAU); ctx.stroke();
    }
    ctx.restore(); ctx.globalAlpha = 1;
  },
  drawSlashes(ctx) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const s of this.slashes) {
      const k = s.t / s.dur, sweep = G.outCubic(Math.min(1, k * 1.8)), cy = s.y - 22 * G.VIEW.C / G.VIEW.K;
      const a0 = s.dir > 0 ? s.ang - s.arc / 2 : s.ang + s.arc / 2, a1 = a0 + s.dir * s.arc * sweep, tail = a0 + s.dir * s.arc * Math.max(0, sweep - 0.75 - k * 0.4);
      const rOut = s.range * (1 + k * 0.08), rIn = rOut * (1 - s.width * (1 - k * 0.6));
      const fade = 1 - k * k;
      // 초승달 몸통
      const g = ctx.createRadialGradient(s.x, cy, rIn, s.x, cy, rOut);
      g.addColorStop(0, G.rgba(s.color, 0)); g.addColorStop(0.6, G.rgba(s.color, 0.55 * fade)); g.addColorStop(0.92, G.rgba(s.color, 0.95 * fade)); g.addColorStop(1, `rgba(255,255,255,${fade})`);
      ctx.fillStyle = g; ctx.beginPath();
      const steps = 18;
      for (let i = 0; i <= steps; i++) { const a = tail + (a1 - tail) * i / steps, w = Math.sin(Math.PI * Math.min(1, (i / steps) * 1.15)); const rr = rOut - (rOut - rIn) * (0.2 + w * 0.8); if (!i) ctx.moveTo(s.x + Math.cos(a) * rOut, cy + Math.sin(a) * rOut); ctx.lineTo(s.x + Math.cos(a) * rOut, cy + Math.sin(a) * rOut); }
      for (let i = steps; i >= 0; i--) { const a = tail + (a1 - tail) * i / steps, w = Math.sin(Math.PI * Math.min(1, (i / steps) * 1.15)); const rr = rOut - (rOut - rIn) * w; ctx.lineTo(s.x + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
      ctx.closePath(); ctx.fill();
      // 날 끝 하이라이트
      ctx.strokeStyle = `rgba(255,255,255,${0.9 * fade})`; ctx.lineWidth = s.heavy ? 3.4 : 2.2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(s.x, cy, rOut * 0.985, Math.min(tail, a1) + (s.dir > 0 ? (a1 - tail) * 0.35 : 0), Math.max(tail, a1) - (s.dir < 0 ? (tail - a1) * 0.35 : 0)); ctx.stroke();
      if (k < 0.5) { const ex = s.x + Math.cos(a1) * rOut, ey = cy + Math.sin(a1) * rOut; G.glow(ctx, ex, ey, 26, s.color, 0.8 * (1 - k * 2)); }
    }
    ctx.restore();
  },
  // 공중 레이어 (월드 좌표, z는 화면 위로)
  drawAir(ctx) {
    ctx.save();
    for (const p of this.parts) {
      if (p.glow) continue;
      const a = Math.max(0, p.life / p.max);
      if (p.shape === 'chunk') { ctx.globalAlpha = Math.min(1, a * 2); ctx.fillStyle = p.color; ctx.save(); ctx.translate(p.x, G.AY(p.y, p.z)); ctx.rotate(p.rot); ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.7); ctx.restore(); }
      else { ctx.globalAlpha = a * 0.45; ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, G.AY(p.y, p.z), p.size * (1.7 - a * 0.7), 0, G.TAU); ctx.fill(); }
    }
    ctx.globalCompositeOperation = 'lighter';
    for (const p of this.parts) {
      if (!p.glow) continue;
      const a = Math.max(0, p.life / p.max), sz = p.size * (0.5 + a * 0.5), x = p.x, y = G.AY(p.y, p.z);
      ctx.globalAlpha = a; ctx.fillStyle = p.color; ctx.strokeStyle = p.color;
      if (p.shape === 'streak') { const L = Math.hypot(p.vx, p.vy) * 0.045 + 4; const an = Math.atan2(p.vy - p.vz * 0.3, p.vx); ctx.lineWidth = sz; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - Math.cos(an) * L, y - Math.sin(an) * L); ctx.stroke(); }
      else if (p.shape === 'star') G.star(ctx, x, y, sz * 1.5, p.rot, 0.4, 4);
      else if (p.shape === 'soul') { G.glow(ctx, x, y, 18 * a + 6, p.color, a * 0.8); ctx.beginPath(); ctx.arc(x, y, 3 * a + 1, 0, G.TAU); ctx.fill(); }
      else { ctx.beginPath(); ctx.arc(x, y, sz, 0, G.TAU); ctx.fill(); }
    }
    for (const m of this.impacts) {
      const k = m.t / m.dur, x = m.x, y = G.AY(m.y, m.z), R = (14 + k * 30) * m.size;
      if (m.glowOnly) { G.glow(ctx, x, y, 34 * m.size, m.color, 1 - k); ctx.globalAlpha = 1 - k; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, 6 * m.size * (1 - k), 0, G.TAU); ctx.fill(); continue; }
      ctx.globalAlpha = 1 - k; ctx.fillStyle = '#ffffff';
      G.star(ctx, x, y, R * (1 - k * 0.4), m.rot, 0.18, 4);
      ctx.strokeStyle = m.color; ctx.lineWidth = 3 * (1 - k); ctx.beginPath(); ctx.arc(x, y, R * 0.8, 0, G.TAU); ctx.stroke();
    }
    for (const p of this.pillars) {
      const k = p.t / p.dur, a = k < 0.15 ? k / 0.15 : 1 - (k - 0.15) / 0.85, w = p.w * (k < 0.15 ? 0.4 + k / 0.15 * 0.6 : 1 - (k - 0.15) * 0.5);
      const by = G.AY(p.y, 0), hh = p.h * G.VIEW.C, g = ctx.createLinearGradient(0, by - hh, 0, by); g.addColorStop(0, G.rgba(p.color, 0)); g.addColorStop(0.7, G.rgba(p.color, 0.55 * a)); g.addColorStop(1, G.rgba(p.color, 0.9 * a));
      ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.fillRect(p.x - w / 2, by - hh, w, hh);
      ctx.fillStyle = `rgba(255,255,255,${0.7 * a})`; ctx.fillRect(p.x - w * 0.12, by - hh, w * 0.24, hh);
      ctx.save(); ctx.translate(p.x, by); ctx.scale(1, 0.4); G.glow(ctx, 0, 0, w * 1.6, p.color, a); ctx.restore();
    }
    for (const r of this.rays) {
      const k = r.t / r.dur, a = (1 - k), L = r.len * (0.4 + G.outCubic(k) * 0.6);
      ctx.save(); ctx.translate(r.x, G.AY(r.y, r.z)); ctx.rotate(r.rot + k * 0.4); ctx.globalAlpha = a * 0.8; ctx.fillStyle = r.color;
      for (let i = 0; i < r.n; i++) { ctx.rotate(G.TAU / r.n); ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(L, -1); ctx.lineTo(L, 1); ctx.lineTo(0, 4); ctx.closePath(); ctx.fill(); }
      ctx.restore();
    }
    ctx.restore(); ctx.globalAlpha = 1;
    for (const p of this.pops) {
      const k = p.t / p.dur, sc = k < 0.18 ? G.outBack(k / 0.18) : 1, a = k > 0.7 ? (1 - k) / 0.3 : 1;
      const py = G.AY(p.y, p.z) - k * 30; ctx.save(); ctx.globalAlpha = a; G.glow(ctx, p.x, py, p.size * 1.3, '#ffe9a0', 0.5 * a);
      G.drawIcon(ctx, p.icon, p.x, py, p.size * sc); ctx.restore();
    }
  },
  // HUD 위로 날아가는 아이콘 (화면 좌표)
  drawFlies(ctx) {
    for (const f of this.flies) {
      const k = Math.min(1, f.t / f.dur), e = k * k * (3 - 2 * k), x = G.lerp(f.sx, f.tx, e) + Math.sin(k * Math.PI) * f.arc, y = G.lerp(f.sy, f.ty, e) - Math.sin(k * Math.PI) * 60;
      G.drawIcon(ctx, f.icon, x, y, 20 - k * 4, { shadow: false });
    }
  },
  drawTexts(ctx) {
    ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (const tx of this.texts) {
      const k = tx.t / tx.life, pop = tx.t < 0.12 ? G.outBack(tx.t / 0.12) * 1.25 : tx.t < 0.2 ? G.lerp(1.25, 1, (tx.t - 0.12) / 0.08) : 1;
      ctx.globalAlpha = k > 0.65 ? (1 - k) / 0.35 : 1;
      const size = Math.round(tx.size * pop * Math.min(1.25, G.ts() * 0.85));
      ctx.font = `900 ${size}px 'Noto Sans KR', 'Apple SD Gothic Neo', sans-serif`;
      let x = tx.x + tx.vx * k * 0.6; const y = G.AY(tx.y, 30) - G.outCubic(Math.min(1, k * 1.4)) * (tx.big ? 46 : 34);
      if (tx.icon) { const w = tx.str ? ctx.measureText(tx.str).width : 0, isz = size * 1.3; G.drawIcon(ctx, tx.icon, x - (w ? w / 2 + isz * 0.3 : 0), y, isz); x += w ? isz * 0.3 : 0; }
      if (!tx.str) continue;
      ctx.lineWidth = Math.max(3, size * 0.2); ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(12,4,8,0.95)'; ctx.strokeText(tx.str, x, y);
      if (tx.crit) { const g = ctx.createLinearGradient(0, y - size / 2, 0, y + size / 2); g.addColorStop(0, '#fff6c8'); g.addColorStop(1, tx.color); ctx.fillStyle = g; } else ctx.fillStyle = tx.color;
      ctx.fillText(tx.str, x, y);
    }
    ctx.restore();
  },
};
