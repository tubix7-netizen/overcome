'use strict';
// ───────── 월드 렌더링 (탑다운 3/4 시점) ─────────
// 순서: 벽·바닥 → 바닥 레이어(그림자·장판) → 깊이 정렬 스프라이트 → 조명 → 예고·투사체·베기·파티클(밝게) → 숫자 → 색보정
(() => {
  const TAU = Math.PI * 2;
  const WP = G.World.prototype;
  WP.isoCtl = function (c) { return c; };
  WP.doorSlots = function () { return [this.w / 2 - 200, this.w / 2, this.w / 2 + 200]; };
  WP.zoom = function () { return (G.settings.zoom || 1) * (1 + G.fx.zoomPunch); };
  WP.toWorld = function (sx, sy) { const Z = this.zoom(); return { x: this.cam.x + (sx - G.W / 2) / Z, y: this.cam.y + (sy - G.H / 2) / Z + 26 }; };
  WP.toScreen = function (x, y) { const Z = this.zoom(); return { x: (x - this.cam.x) * Z + G.W / 2, y: (y - this.cam.y) * Z + G.H / 2 }; };
  WP.mouseWorld = function () { return this.toWorld(G.input.mx, G.input.my); };
  WP.camTarget = function () {
    const P = this.player, Z = this.zoom(), vw = G.W / Z, vh = G.H / Z;
    let lx, ly;
    if (!G.input.stickAim() && !G.input.usingTouch) { lx = (G.input.mx - G.W / 2) * 0.14 / Z; ly = (G.input.my - G.H / 2) * 0.14 / Z; }
    else { lx = P.vx * 0.16; ly = P.vy * 0.14; }
    const tch = G.input.usingTouch;
    let tx = P.x + lx + (tch ? 40 : 0), ty = P.y - 36 + ly + (tch ? 36 : 0);
    const mx = tch ? 200 : 30, my = tch ? 80 : 20;
    const minX = -G.SIDE + vw / 2 - mx * 0.6, maxX = this.w + G.SIDE - vw / 2 + mx;
    const minY = -G.WALL_H - G.WALL_CAP + vh / 2 - 20, maxY = this.h + G.BOTTOM - vh / 2 + my;
    tx = minX > maxX ? this.w / 2 : G.clamp(tx, minX, maxX);
    ty = minY > maxY ? (this.h - G.WALL_H - G.WALL_CAP + G.BOTTOM) / 2 : G.clamp(ty, minY, maxY);
    return { x: tx, y: ty };
  };

  const lightCv = document.createElement('canvas'); lightCv.width = 640; lightCv.height = 360;
  const lctx = lightCv.getContext('2d');

  function teleShape(ctx, tl, k) {
    ctx.beginPath();
    if (tl.shape === 'circle') ctx.arc(tl.x, tl.y, Math.max(0.1, tl.r * k), 0, TAU);
    else if (tl.shape === 'line') {
      const x0 = tl.both ? -tl.len : 0, L = tl.both ? tl.len * 2 : tl.len, c = Math.cos(tl.ang), s = Math.sin(tl.ang), hw = tl.w / 2;
      const pt = (u, v) => [tl.x + c * u - s * v, tl.y + s * u + c * v];
      const Lk = tl.both ? L : L * k, x1 = tl.both ? x0 : 0;
      [[x1, -hw * (tl.both ? k : 1)], [x1 + Lk, -hw * (tl.both ? k : 1)], [x1 + Lk, hw * (tl.both ? k : 1)], [x1, hw * (tl.both ? k : 1)]].map(q => pt(...q)).forEach((p, i) => i ? ctx.lineTo(...p) : ctx.moveTo(...p)); ctx.closePath();
    } else if (tl.shape === 'cone') { ctx.moveTo(tl.x, tl.y); ctx.arc(tl.x, tl.y, tl.len * k, tl.ang - tl.arc / 2, tl.ang + tl.arc / 2); ctx.closePath(); }
  }

  WP.draw = function (ctx) {
    if (!this.room) { this.room = G.buildRoom(this); this.cam = this.camTarget(); }
    const R = this.room, th = R.th, P = this.player, t = this.time, Z = this.zoom();
    const sh = G.fx.shakeOffset(), cx = this.cam.x - sh.x, cy = this.cam.y - sh.y;
    const lights = [], flames = [];
    const L = (x, y, r, a, col) => lights.push({ x, y, r, a, col });

    // 0. 심연
    ctx.fillStyle = '#030205'; ctx.fillRect(0, 0, G.W, G.H);
    ctx.save();
    ctx.translate(G.W / 2, G.H / 2); ctx.scale(Z, Z); ctx.translate(-cx, -cy);
    const view = { x0: cx - G.W / 2 / Z - 80, x1: cx + G.W / 2 / Z + 80, y0: cy - G.H / 2 / Z - 200, y1: cy + G.H / 2 / Z + 120 };
    const vis = (x, y, m = 0) => x > view.x0 - m && x < view.x1 + m && y > view.y0 - m && y < view.y1 + m;

    // 1. 뒷벽 · 문 · 바닥 · 벽 윗면
    if (!this.lay) { ctx.drawImage(R.wall, -G.SIDE, -G.WALL_H - G.WALL_CAP);
    for (const d of this.doors) G.drawDoor(ctx, d, th, t, true);
    if (this.state === 'fight' || this.state === 'intro' || this.state === 'reward') for (const x of this.sealedDoorXs()) G.drawDoor(ctx, { x, reward: 'card' }, th, t, false); }
    for (const tc of R.torches) { flames.push({ x: tc.x, y: -tc.z, s: 0.75, col: th.fire, seed: tc.x }); L(tc.x, 20, 300, 0.85, th.fire); }
    ctx.drawImage(R.floor, 0, 0, this.w, this.h);
    if (R.decal) ctx.drawImage(R.decal, 0, 0);
    if (!this.lay) ctx.drawImage(R.capL, -G.SIDE, -G.WALL_H - G.WALL_CAP);  if (!this.lay) ctx.drawImage(R.capR, this.w, -G.WALL_H - G.WALL_CAP); if (!this.lay) ctx.drawImage(R.capB, -G.SIDE, this.h);
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(-G.SIDE, -G.WALL_H - G.WALL_CAP - 400, this.w + G.SIDE * 2, 400);

    // 2. 바닥 레이어
    const shd = (x, y, r, a = 0.45) => G.shadow(ctx, x, y, r, a);
    for (const p of R.decor) if (p.kind !== 'pillar') { }
    if (!P.dead || this.g.mode === 'dying') shd(P.x, P.y, 20 - Math.min(8, P.z / 14), 0.55);
    for (const e of this.enemies) if (vis(e.x, e.y)) shd(e.x, e.y, e.r * (e.isBoss ? 1.6 : 1.25) * (e.look && e.look.t === 'swarm' ? 0.8 : 1), e.spawn > 0 ? 0.2 : 0.5);
    for (const c of G.fx.corpses) shd(c.e.x, c.e.y, c.e.r * 1.2, 0.4 * (1 - c.t / 0.9));
    for (const s of this.allies) shd(s.x, s.y, 12, 0.25);
    if (this.merchant) shd(this.merchant.x, this.merchant.y, 34, 0.45);
    for (const z of this.zones) {
      const a = Math.min(1, (z.dur - z.t) * 2, z.t * 6);
      ctx.save(); ctx.globalAlpha = a;
      G.softDisc(ctx, z.x, z.y, z.r, z.color, 0.35);
      ctx.strokeStyle = z.color; ctx.lineWidth = 3; ctx.setLineDash([14, 10]); ctx.lineDashOffset = -t * 40; ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(z.x, z.y, z.r * 0.62, t * 2, t * 2 + TAU * 0.8); ctx.stroke();
      ctx.restore(); L(z.x, z.y, z.r * 2, 0.6 * a, z.color);
    }
    for (const e of this.enemies) if (e.spawn > 0) {
      const k = 1 - e.spawn / 0.7, col = th.trim;
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = col; ctx.globalAlpha = 0.8; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(e.x, e.y, e.r * 1.9, t * 4, t * 4 + TAU * 0.75); ctx.stroke();
      ctx.beginPath(); ctx.arc(e.x, e.y, e.r * 1.3 * k, -t * 5, -t * 5 + TAU * 0.6); ctx.stroke(); ctx.restore();
      L(e.x, e.y - 20, 140, 0.6, col);
    }
    G.fx.drawGround(ctx);
    this.drawEnvGround(ctx, t, L);

    // 3. 깊이 정렬 스프라이트
    const list = [], add = (y, f) => list.push({ y, f });
    for (const p of R.decor) if (vis(p.x, p.y, 60)) add(p.y, () => { for (const l of G.drawProp(ctx, p, t, th)) lightOf(l); });
    for (const p of this.pillars) if (!p.hidden && vis(p.x, p.y, 120)) add(p.y, () => G.drawProp(ctx, { kind: 'pillar', x: p.x, y: p.y, r: p.r, broken: p.broken, seed: p.h }, t, th));
    const lightOf = l => { if (l.kind === 'flame') flames.push({ x: l.x, y: l.y, s: l.s, col: l.col, seed: l.seed || l.x }); if (l.r) L(l.x, l.y + 20, l.r, l.kind === 'glow' ? 0.55 : 0.85, l.col); };
    if (this.merchant) { const m = this.merchant; add(m.y, () => G.drawMerchant(ctx, m, t)); L(m.x + 14, m.y - 80, 300, 0.85, '#ffcf7a'); }
    if (this.altar) { const al = this.altar; add(al.y, () => G.drawAltar(ctx, al, t)); L(al.x, al.y - 40, al.used ? 160 : 320, 0.85, '#ffb04a'); }
    for (const p of this.pickups) if (vis(p.x, p.y)) {
      add(p.y, () => G.drawPickup(ctx, p, t));
      if (p.kind === 'orb') L(p.x, p.y - 40, 260, 0.9, p.color); else if (p.kind === 'item') L(p.x, p.y - 20, 150, 0.7, G.IRAR[p.item.rar].color); else if (p.kind === 'gold') L(p.x, p.y - 8, 40, 0.4, '#ffd84a');
    }
    for (const c of G.fx.corpses) add(c.e.y, () => { const e = c.e; e.down = Math.min(1, c.t * 5); e.alpha = 1 - Math.max(0, (c.t - 0.35) / 0.55); e.flash = c.t < 0.08 ? 0.1 : 0; e.windup = 0; e.moving = false; if (e.isBoss) G.drawBoss(ctx, e); else G.drawMob(ctx, e); });
    for (const e of this.enemies) if (vis(e.x, e.y, 120)) add(e.y, () => this.drawEnemy(ctx, e, t));
    if (this.bossDeath) { const b = this.bossDeath.b; add(b.y, () => { const k = this.bossDeath ? this.bossDeath.t : 0, ox = b.x; b.x += G.rand(-1, 1) * (3 + k * 4); b.moving = false; G.drawBoss(ctx, b); b.x = ox; }); L(b.x, b.y - b.r, 500, 1, '#ffffff'); }
    for (const s of this.allies) { add(s.y, () => G.drawSpirit(ctx, s)); L(s.x, s.y - 14, 110, 0.5, '#6ee7b7'); }
    if (!P.dead || this.g.mode === 'dying') add(P.y, () => this.drawPlayer(ctx));
    list.sort((a, b) => a.y - b.y).forEach(q => q.f());

    // 4. 조명 (어둠 + 빛 구멍) — 월드 좌표 그대로 라이트맵에
    if (!P.dead) { L(P.x, P.y - 24, 330, 0.95, null); L(P.x, P.y - 24, 120, 0.5, G.HERO_PAL[P.b.cls].accent); }
    const B = this.boss; if (B && !B.dead) L(B.x, B.y - B.r, 320, 0.6, B.phase2 ? '#ff4040' : B.def.a);
    for (const e of this.enemies) if (e.elite && e.alive) L(e.x, e.y - 20, 120, 0.5, '#ffcf3f');
    for (const b of this.pshots) L(b.x, b.y - 18, 120, 0.55, b.color || '#fff1a8');
    for (let i = 0; i < Math.min(50, this.eshots.length); i++) { const b = this.eshots[i]; L(b.x, b.y - 20, 90, 0.45, b.color || '#ff4d6d'); }
    for (const r of G.fx.rings) { const k = r.t / r.dur; L(r.x, r.y, r.r1 * 1.6, 0.6 * (1 - k), r.color); }
    for (const s of G.fx.slashes) L(s.x, s.y - 20, s.range * 2.2, 0.5 * (1 - s.t / s.dur), '#cfe2ff');
    const LS = 0.5;
    lctx.setTransform(1, 0, 0, 1, 0, 0); lctx.globalCompositeOperation = 'source-over'; lctx.clearRect(0, 0, 640, 360);
    lctx.fillStyle = th.amb; lctx.fillRect(0, 0, 640, 360);
    lctx.setTransform(LS * Z, 0, 0, LS * Z, LS * (G.W / 2 - cx * Z), LS * (G.H / 2 - cy * Z));
    lctx.globalCompositeOperation = 'destination-out';
    for (const l of lights) {
      if (!vis(l.x, l.y, l.r)) continue;
      const g = lctx.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r);
      g.addColorStop(0, `rgba(0,0,0,${l.a})`); g.addColorStop(0.45, `rgba(0,0,0,${l.a * 0.6})`); g.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.fillStyle = g; lctx.fillRect(l.x - l.r, l.y - l.r, l.r * 2, l.r * 2);
    }
    ctx.restore();
    ctx.save(); ctx.globalAlpha = 0.72; ctx.drawImage(lightCv, 0, 0, G.W, G.H); ctx.restore();
    ctx.save(); ctx.translate(G.W / 2, G.H / 2); ctx.scale(Z, Z); ctx.translate(-cx, -cy);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const l of lights) if (l.col && vis(l.x, l.y, l.r)) {
      const r = l.r * 0.6, g = ctx.createRadialGradient(l.x, l.y, 0, l.x, l.y, r);
      g.addColorStop(0, l.col); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.globalAlpha = 0.12 * l.a; ctx.fillStyle = g; ctx.fillRect(l.x - r, l.y - r, r * 2, r * 2);
    }
    ctx.restore();

    // 5. 빛나는 것들 (어둠 위)
    for (const f of flames) if (vis(f.x, f.y)) G.flame(ctx, f.x, f.y, f.s, t, f.col, f.seed);
    this.drawTrapsBright(ctx, t);
    this.drawAmbience(ctx, t);
    this.drawBossDeath(ctx, t);
    // 문 위 보상 표식
    for (const d of this.doors) {
      const meta = G.REWARD_ICON[d.reward] || G.REWARD_ICON.card, y = -G.WALL_H + 2 + Math.sin(t * 2.5 + d.x) * 3, near = Math.abs(P.x - d.x) < 160 && P.y < 300;
      G.glow(ctx, d.x, y, 60, meta[1], 0.5);
      ctx.save(); ctx.translate(d.x, y); ctx.rotate(Math.PI / 4);
      G.rrect(ctx, -20, -20, 40, 40, 6); ctx.fillStyle = 'rgba(14,8,14,0.92)'; ctx.fill(); ctx.strokeStyle = meta[1]; ctx.lineWidth = 2.4; ctx.stroke();
      ctx.restore();
      G.drawIcon(ctx, meta[0], d.x, y, 34);
      if (near || G.input.usingTouch) { label(ctx, meta[2], d.x, y + 38, meta[1]); }
    }
    // 장판 위 표식 · 공격 예고
    for (const z of this.zones) { G.drawIcon(ctx, 'scale', z.x, z.y - 40 + Math.sin(t * 4) * 4, 40, { shadow: false }); }
    ctx.save();
    for (const tl of this.tele) {
      const k = Math.min(1, tl.t / tl.dur), pulse = 0.5 + Math.sin(t * 30) * 0.5 * (k > 0.7 ? 1 : 0), c = tl.friendly ? '255,170,90' : '255,50,66', c2 = tl.friendly ? '255,210,150' : '255,100,110';
      ctx.fillStyle = `rgba(${c},${0.1 + k * 0.08})`; teleShape(ctx, tl, 1); ctx.fill();
      ctx.fillStyle = `rgba(${c},${0.22 + pulse * 0.1})`; teleShape(ctx, tl, k); ctx.fill();
      ctx.strokeStyle = `rgba(${c2},${0.55 + k * 0.4})`; ctx.lineWidth = 2.5; teleShape(ctx, tl, 1); ctx.stroke();
      if (!tl.friendly && tl.shape === 'circle' && tl.r > 60) { ctx.save(); ctx.strokeStyle = `rgba(${c2},${0.5 * k})`; ctx.lineWidth = 1.5; ctx.setLineDash([6, 8]); ctx.lineDashOffset = t * 30; ctx.beginPath(); ctx.arc(tl.x, tl.y, tl.r * 0.62, 0, TAU); ctx.stroke(); ctx.restore(); }
    }
    ctx.restore();
    // 조준 표시 (패드·터치)
    if (!P.dead && (G.input.usingTouch || G.input.usingPad) && this.enemies.length) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5; ctx.strokeStyle = '#fff1c8'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      const a = P.aim, r1 = 34, r2 = 46; ctx.beginPath(); ctx.arc(P.x, P.y, r1, a - 0.35, a + 0.35); ctx.stroke();
      ctx.fillStyle = '#fff1c8'; ctx.beginPath(); ctx.moveTo(P.x + Math.cos(a) * r2, P.y + Math.sin(a) * r2); ctx.lineTo(P.x + Math.cos(a + 0.16) * (r1 + 2), P.y + Math.sin(a + 0.16) * (r1 + 2)); ctx.lineTo(P.x + Math.cos(a - 0.16) * (r1 + 2), P.y + Math.sin(a - 0.16) * (r1 + 2)); ctx.fill();
      ctx.restore();
    }
    if (G.touch.skillAim && G.touch.skillAim.m > 0.3 && !P.dead) {
      const a = Math.atan2(G.touch.skillAim.y, G.touch.skillAim.x), d = 260;
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(255,236,190,0.7)'; ctx.lineWidth = 16; ctx.lineCap = 'round'; ctx.globalAlpha = 0.35;
      ctx.beginPath(); ctx.moveTo(P.x + Math.cos(a) * 30, P.y + Math.sin(a) * 30); ctx.lineTo(P.x + Math.cos(a) * d, P.y + Math.sin(a) * d); ctx.stroke();
      ctx.globalAlpha = 0.8; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(P.x + Math.cos(a) * d, P.y + Math.sin(a) * d, 26, 0, TAU); ctx.stroke(); ctx.restore();
    }
    const tgt = P.lock && P.lock.alive ? P.lock : P.autoT && P.autoT.alive ? P.autoT : null;
    if (tgt) {
      ctx.save(); ctx.strokeStyle = P.lock ? '#ffd166' : 'rgba(255,241,200,0.75)'; ctx.lineWidth = 2.4; ctx.setLineDash([10, 7]); ctx.lineDashOffset = -t * 30;
      ctx.beginPath(); ctx.ellipse(tgt.x, tgt.y, tgt.r * 1.55, tgt.r * 0.75, 0, 0, TAU); ctx.stroke(); ctx.restore();
    }
    // 베기 · 광선 · 번개
    G.fx.drawSlashes(ctx);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const b of this.beams) {
      const k = b.t / 0.3; ctx.save(); ctx.translate(b.x, b.y - 10); ctx.rotate(b.a);
      const x0 = b.both ? -b.len : 0, Lb = b.both ? b.len * 2 : b.len;
      ctx.globalAlpha = k; ctx.fillStyle = b.color; ctx.fillRect(x0, -b.w / 2 * k, Lb, b.w * k); ctx.fillStyle = '#fff'; ctx.fillRect(x0, -b.w / 6 * k, Lb, b.w / 3 * k); ctx.restore();
    }
    for (const b of this.bolts) {
      ctx.globalAlpha = b.t / 0.2; ctx.strokeStyle = b.col || '#cfe8ff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(b.x1, b.y1 - 20);
      for (let i = 1; i < 6; i++) { const k = i / 6; ctx.lineTo(G.lerp(b.x1, b.x2, k) + G.rand(-12, 12), G.lerp(b.y1, b.y2, k) - 20 + G.rand(-12, 12)); }
      ctx.lineTo(b.x2, b.y2 - 20); ctx.stroke();
    }
    ctx.restore(); ctx.globalAlpha = 1;
    // 투사체
    for (const b of this.pshots) G.drawShot(ctx, b, t);
    for (const b of this.eshots) G.drawShot(ctx, b, t);
    if (P.st.orbit && !P.dead) for (const f of P.orbits()) { G.glow(ctx, f.x, f.y - 30, 26, '#ffb020', 0.9); G.ell(ctx, f.x, f.y - 30, 5.5, 5.5, '#fff1a8', '#ff7b00', 2); }
    G.fx.drawAir(ctx);
    // 적 체력바
    for (const e of this.enemies) if (e.alive && !e.isBoss && !e.dummy && !(e.fade > 0.5) && (e.hp < e.maxHp || e.elite) && vis(e.x, e.y)) {
      const w = e.elite ? 52 : 36, y = e.y - this.spriteH(e) - 10;
      ctx.fillStyle = 'rgba(8,4,10,0.85)'; G.rrect(ctx, e.x - w / 2 - 2, y - 2, w + 4, 7, 3); ctx.fill();
      const k = Math.max(0, e.hp / e.maxHp); e.hpLag = e.hpLag === undefined ? k : Math.max(k, e.hpLag - 0.016);
      ctx.fillStyle = '#fff3d0'; ctx.fillRect(e.x - w / 2, y, w * e.hpLag, 3);
      ctx.fillStyle = e.elite ? '#ffcf3f' : '#ff4a4a'; ctx.fillRect(e.x - w / 2, y, w * k, 3);
      if (e.elite) G.drawIcon(ctx, 'crown', e.x - w / 2 - 9, y + 1, 14, { shadow: false });
    }
    this.drawAlerts(ctx, t);
    // 상호작용 안내
    const key = G.input.usingTouch ? null : G.input.usingPad ? 'X' : 'E';
    if (key) {
      if (this.merchant && Math.hypot(P.x - this.merchant.x, P.y - this.merchant.y) < 110) label(ctx, `${key}  상점 열기`, this.merchant.x, this.merchant.y - 118, '#ffe08a', true);
      if (this.altar && !this.altar.used && Math.hypot(P.x - this.altar.x, P.y - this.altar.y) < 110) label(ctx, `${key}  기도하기`, this.altar.x, this.altar.y - 120, '#ffc07a', true);
    }
    G.fx.drawTexts(ctx);
    ctx.restore();

    // 6. 화면 효과
    ctx.save(); ctx.globalCompositeOperation = 'soft-light'; ctx.globalAlpha = 0.35; ctx.fillStyle = th.grade; ctx.fillRect(0, 0, G.W, G.H); ctx.restore();
    const vg = ctx.createRadialGradient(G.W / 2, G.H / 2, G.H * 0.42, G.W / 2, G.H / 2, G.H * 1.0);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.55)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, G.W, G.H);
    if (G.fx.flashA > 0) { ctx.globalAlpha = G.fx.flashA; ctx.fillStyle = G.fx.flashC; ctx.fillRect(0, 0, G.W, G.H); ctx.globalAlpha = 1; }
  };
  function label(ctx, text, x, y, col, box) {
    const fs = Math.round(13 * Math.min(1.3, G.ts())); ctx.font = `700 ${fs}px 'Noto Sans KR', sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (box) { const w = ctx.measureText(text).width + 26, h = fs + 12; ctx.fillStyle = 'rgba(10,6,10,0.88)'; G.rrect(ctx, x - w / 2, y - h / 2, w, h, h / 2); ctx.fill(); ctx.strokeStyle = G.rgba(col, 0.8); ctx.lineWidth = 1.5; ctx.stroke(); ctx.fillStyle = '#fff4dc'; ctx.fillText(text, x, y + 1); return; }
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,0.85)'; ctx.strokeText(text, x, y); ctx.fillStyle = col; ctx.fillText(text, x, y);
  }
  G.World.prototype.sealedDoorXs = function () { return this.type === 'boss' || G.ROOMS[this.roomIdx + 1] === 'shop' || G.ROOMS[this.roomIdx + 1] === 'boss' ? [this.w / 2] : [this.w / 2 - 200, this.w / 2 + 200]; };
  G.World.prototype.spriteH = function (e) { return e.isBoss ? e.r * 3.4 : e.look && e.look.t === 'swarm' ? 48 : e.look && e.look.t === 'bomber' ? 34 : e.ai === 'tank' ? 90 : e.ai === 'charge' ? 56 : 64; };

  G.World.prototype.drawPlayer = function (ctx) {
    const P = this.player, cls = P.b.cls;
    for (const tr of P.trail) G.drawHero(ctx, { x: tr.x, y: tr.y, cls, aim: P.aim, t: P.anim, move: 1, dash: true, alpha: tr.a * 0.55, tint: [G.HERO_PAL[cls].accent, 0.7], aura: false });
    let alpha;
    if (P.inv > 0 && !P.leap && P.dashT <= 0 && Math.floor(P.inv * 16) % 2 === 0 && P.flash <= 0) alpha = 0.5;
    const aim = P.spinT > 0 ? P.aim + (1 - P.spinT / 0.3) * TAU * (Math.cos(P.aim) >= 0 ? 1 : -1) : P.aim;
    const down = P.dead ? Math.min(1, (1.6 - this.g.deathT) * 2.5) : 0;
    G.drawHero(ctx, { x: P.x, y: P.y, z: P.z, cls, aim, t: P.anim, move: P.moveK, swing: P.swing, atk: P.swingT > 0 || P.atkHold > 0, atkT: P.atkAge, flash: P.flash, dash: P.dashT > 0, alpha, down, squash: P.squash });
    if (P.shield > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(255,241,168,0.65)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(P.x, P.y - 34 - P.z, 28, 42, 0, 0, TAU); ctx.stroke(); ctx.restore(); }
  };
  G.World.prototype.drawEnemy = function (ctx, e, t) {
    if (e.spawn > 0) {
      const k = 1 - e.spawn / 0.7;
      ctx.save(); ctx.globalAlpha = k; ctx.translate(e.x, e.y); ctx.scale(0.6 + k * 0.4, k); ctx.translate(-e.x, -e.y); G.drawMob(ctx, e); ctx.restore(); return;
    }
    if (e.isBoss) { e.alpha = e.fade ? 0.15 : undefined; G.drawBoss(ctx, e); return; }
    if (e.elite) G.glow(ctx, e.x, e.y - 30, 56, '#ffcf3f', 0.25 + Math.sin(t * 5) * 0.08);
    e.tint = e.burn ? ['#ff6a1a', 0.2 + Math.sin(t * 18) * 0.08] : e.poison ? ['#4ad070', 0.25] : e.slowT > 0 ? ['#8a6aff', 0.22] : null;
    if (e.fade) { ctx.save(); ctx.globalAlpha *= Math.max(0.08, 1 - e.fade * 0.92); G.drawMob(ctx, e); ctx.restore(); } else G.drawMob(ctx, e);
    const h = this.spriteH(e);
    if (e.burn) { G.flame(ctx, e.x + Math.sin(t * 3 + e.x) * 6, e.y - h * 0.35, 0.42, t, '#ff7a2a', e.x); if (Math.random() < 0.3) G.fx.spark(e.x + G.rand(-e.r, e.r) * 0.6, e.y, '#ff9f43', 1, 40, 0.5, 3.5, { up: 1.2, g: -120, z: h * 0.5 }); }
    if (e.poison && Math.random() < 0.3) G.fx.spark(e.x + G.rand(-e.r, e.r) * 0.6, e.y, G.pick(['#7bd389', '#a8f0b0']), 1, 20, 0.7, 3.5, { up: 0.8, g: -60, z: h * 0.4, glow: false });
    if (e.slowT > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(177,140,255,0.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(e.x, e.y, e.r * 1.3, e.r * 0.5, 0, 0, TAU); ctx.stroke(); ctx.restore(); }
  };

  // ───── 투사체
  G.drawShot = (ctx, b, t) => {
    const x = b.x, y = b.y - (b.h || 18), a = Math.atan2(b.vy, b.vx), enemy = b.team === 'e';
    if (b.kind === 'arrow') {
      const col = b.color || (enemy ? '#c8b0ff' : '#fff1c8');
      ctx.save(); ctx.translate(x, y); ctx.rotate(a);
      ctx.globalCompositeOperation = 'lighter'; const g = ctx.createLinearGradient(-46, 0, 0, 0); g.addColorStop(0, G.rgba(col, 0)); g.addColorStop(1, G.rgba(col, 0.8)); ctx.strokeStyle = g; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-46, 0); ctx.lineTo(0, 0); ctx.stroke();
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = '#1a0f14'; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(8, 0); ctx.stroke(); ctx.strokeStyle = '#d8c09a'; ctx.lineWidth = 1.6; ctx.stroke();
      G.poly(ctx, [[8, -3.6], [15, 0], [8, 3.6]], '#eef4fa', '#1a0f14', 1.2); G.poly(ctx, [[-16, 0], [-20, -4], [-12, -4], [-9, 0], [-12, 4], [-20, 4]], col, '#1a0f14', 1);
      ctx.restore(); G.glow(ctx, x + Math.cos(a) * 10, y + Math.sin(a) * 10, 14, col, 0.5); return;
    }
    if (b.kind === 'wave') {
      const col = b.color || 'rgba(150,200,255,0.9)';
      ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.globalCompositeOperation = 'lighter';
      const R = b.r * 1.3, g = ctx.createRadialGradient(-R * 0.6, 0, R * 0.3, -R * 0.6, 0, R * 1.2); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.7, col); g.addColorStop(1, '#ffffff');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(-R * 0.6, 0, R * 1.2, -1.1, 1.1); ctx.arc(-R * 1.1, 0, R * 1.05, 1.0, -1.0, true); ctx.closePath(); ctx.fill(); ctx.restore(); return;
    }
    if (b.kind === 'heart') { G.glow(ctx, x, y, 22, '#ff4fa0', 0.6); ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 8 + b.x) * 0.3); G.drawIcon(ctx, 'heart', 0, 0, 22, { col: '#ff6fb8', shadow: false }); ctx.restore(); return; }
    if (b.kind === 'coin') { G.glow(ctx, x, y, 18, '#ffd84a', 0.5); const sx = Math.abs(Math.cos(t * 10 + b.x * 0.1)); ctx.save(); ctx.translate(x, y); ctx.scale(Math.max(0.2, sx), 1); G.drawIcon(ctx, 'coin', 0, 0, 22, { shadow: false }); ctx.restore(); return; }
    // 구체 / 적 탄
    const col = b.color || (enemy ? '#ff3d6e' : '#fff1a8'), r = b.r || 8;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const tl = Math.min(3, Math.hypot(b.vx, b.vy) / 160);
    for (let i = 1; i <= 3; i++) { ctx.globalAlpha = 0.22 / i; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x - b.vx * 0.012 * i * tl, y - b.vy * 0.012 * i * tl, r * (1 - i * 0.18), 0, TAU); ctx.fill(); }
    ctx.globalAlpha = 1; G.glow(ctx, x, y, r * 3, col, 0.65);
    ctx.restore();
    if (enemy) {
      ctx.fillStyle = '#2a0610'; ctx.beginPath(); ctx.arc(x, y, r + 1.6, 0, TAU); ctx.fill();
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffe8ee'; ctx.beginPath(); ctx.arc(x, y, r * 0.55, 0, TAU); ctx.fill();
    } else {
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x - r * 0.2, y - r * 0.2, r * 0.5, 0, TAU); ctx.fill();
    }
  };

  // ───── 줍는 것
  const SLOT_ICON = { weapon: 'sword', helm: 'helm', armor: 'armor', belt: 'belt', boots: 'boots', shield: 'shield' };
  G.SLOT_ICON = SLOT_ICON;
  G.drawPickup = (ctx, p, t) => {
    const bob = Math.sin(t * 3 + p.x * 0.05) * 3;
    if (p.kind === 'gold') {
      const z = (p.z || 0), sx = Math.abs(Math.cos(t * 6 + p.x * 0.1));
      G.shadow(ctx, p.x, p.y, 7, 0.35);
      ctx.save(); ctx.translate(p.x, p.y - 8 - z); ctx.scale(Math.max(0.25, sx), 1);
      G.ell(ctx, 0, 0, 6.5, 6.5, G.lg(ctx, 0, -6, 0, 6, ['#fff3a8', '#f0c040', '#a8741a']), '#5a3a08', 1.4);
      ctx.fillStyle = '#fff8d0'; ctx.fillRect(-1.2, -4, 2.4, 8); ctx.restore();
      if (Math.sin(t * 5 + p.x) > 0.96) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = '#fff'; G.star(ctx, p.x + 3, p.y - 12 - z, 5, t * 3, 0.2, 4); ctx.restore(); }
      return;
    }
    if (p.kind === 'relic') {
      const R = G.RELICS[p.id], k = p.drop && p.t < 0.5 ? p.t / 0.5 : 1, z = p.drop && p.t < 0.5 ? Math.sin(k * Math.PI) * 80 : 0, y = p.y - 34 - bob - z;
      G.shadow(ctx, p.x, p.y, 18, 0.35); ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createLinearGradient(0, p.y - 140, 0, p.y); g.addColorStop(0, G.rgba(R.color, 0)); g.addColorStop(1, G.rgba(R.color, 0.4)); ctx.fillStyle = g; ctx.fillRect(p.x - 14, p.y - 140, 28, 140); ctx.restore();
      G.glow(ctx, p.x, y, 46, R.color, 0.8); ctx.save(); ctx.translate(p.x, y); ctx.rotate(Math.PI / 4); G.rrect(ctx, -19, -19, 38, 38, 7); ctx.fillStyle = 'rgba(20,12,16,0.85)'; ctx.fill(); ctx.strokeStyle = R.color; ctx.lineWidth = 2.4; ctx.stroke(); ctx.restore();
      G.drawIcon(ctx, R.icon, p.x, y, 34); return;
    }
    if (p.kind === 'heart') { G.shadow(ctx, p.x, p.y, 10, 0.3); G.glow(ctx, p.x, p.y - 16 - bob, 26, '#ff4060', 0.6); G.drawIcon(ctx, 'heart', p.x, p.y - 16 - bob, 22); return; }
    if (p.kind === 'item') {
      const col = G.IRAR[p.item.rar].color;
      if (p.drop && p.t < 0.5) { const k = p.t / 0.5, z = Math.sin(k * Math.PI) * 80; G.shadow(ctx, p.x, p.y, 10 + k * 4, 0.3); G.glow(ctx, p.x, p.y - 22 - z, 30, col, 0.7); ctx.save(); ctx.translate(p.x, p.y - 22 - z); ctx.rotate(k * Math.PI * 2); G.drawIcon(ctx, SLOT_ICON[p.item.slot] || 'chest', 0, 0, 28); ctx.restore(); return; }
      if (p.drop && !p.landed) { (p.__src || p).landed = true; G.fx.ring(p.x, p.y, 6, 60, col, 0.35, 5); G.fx.dustRing(p.x, p.y, 16, 8); G.fx.burstRays(p.x, p.y, 22, col, 8, 90, 0.4); }
      G.shadow(ctx, p.x, p.y, 14, 0.35);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createLinearGradient(0, p.y - 120, 0, p.y); g.addColorStop(0, G.rgba(col, 0)); g.addColorStop(1, G.rgba(col, 0.45));
      ctx.fillStyle = g; ctx.fillRect(p.x - 10, p.y - 120, 20, 120); ctx.restore();
      G.glow(ctx, p.x, p.y - 22 - bob, 34, col, 0.7);
      G.drawIcon(ctx, SLOT_ICON[p.item.slot] || 'chest', p.x, p.y - 22 - bob, 30);
      return;
    }
    if (p.kind === 'orb') {
      const y = p.y - 44 + bob, spawnK = Math.min(1, p.t * 3);
      G.shadow(ctx, p.x, p.y, 26, 0.4);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createLinearGradient(0, y - 160, 0, p.y); g.addColorStop(0, G.rgba(p.color, 0)); g.addColorStop(1, G.rgba(p.color, 0.35));
      ctx.fillStyle = g; ctx.fillRect(p.x - 18, y - 160, 36, 160 + 44);
      ctx.restore();
      G.glow(ctx, p.x, y, 70 * spawnK, p.color, 0.8);
      ctx.save(); ctx.translate(p.x, y); ctx.scale(spawnK, spawnK);
      ctx.strokeStyle = G.rgba(p.color, 0.9); ctx.lineWidth = 2;
      for (let i = 0; i < 2; i++) { ctx.save(); ctx.rotate(t * (i ? -1.2 : 1.6)); ctx.beginPath(); ctx.ellipse(0, 0, 30, 10, 0, 0, TAU); ctx.stroke(); ctx.restore(); }
      ctx.fillStyle = G.rg(ctx, -6, -6, 2, 26, ['#ffffff', G.rgba(p.color, 0.9), G.rgba(p.color, 0.2)]); ctx.beginPath(); ctx.arc(0, 0, 24, 0, TAU); ctx.fill();
      G.drawIcon(ctx, p.icon, 0, 0, 30);
      ctx.restore();
    }
  };
})();

// ───────── 2.5D 모드: 3D 장면 위에 효과·표식만 겹쳐 그림 ─────────
(() => {
  const TAU = Math.PI * 2, WP = G.World.prototype, V = G.VIEW;
  const z2D = WP.zoom, ts2D = WP.toScreen, tw2D = WP.toWorld, ct2D = WP.camTarget, draw2D = WP.draw;
  const on = () => G.R3.ok && !G.no3D;
  WP.zoom = function () { return on() ? (G.settings.zoom || 1) * 0.95 * (1 + G.fx.zoomPunch) : z2D.call(this); };
  WP.toWorld = function (sx, sy) { if (!on()) return tw2D.call(this, sx, sy); const Z = this.zoom(); return { x: this.cam.x + (sx - G.W / 2) / Z, y: this.cam.y + (sy - G.H / 2) / (Z * V.Kp) + 30 * V.Cp / V.Kp }; };
  WP.toScreen = function (x, y) { if (!on()) return ts2D.call(this, x, y); const Z = this.zoom(); return { x: (x - this.cam.x) * Z + G.W / 2, y: (y - this.cam.y) * V.Kp * Z + G.H / 2 }; };
  WP.camTarget = function () {
    if (!on()) return ct2D.call(this);
    const P = this.player, Z = this.zoom(), K = V.Kp, C = V.Cp, hw = G.W / 2 / Z, hh = G.H / 2 / Z / K, tch = G.input.usingTouch;
    let lx, ly;
    if (!G.input.stickAim() && !tch) { lx = (G.input.mx - G.W / 2) * 0.14 / Z; ly = (G.input.my - G.H / 2) * 0.14 / Z / K; } else { lx = P.vx * 0.16; ly = P.vy * 0.14; }
    let tx = P.x + lx + (tch ? 40 : 0), ty = P.y - 40 * C / K + ly + (tch ? 50 : 0);
    const minX = -G.SIDE - 30 + hw, maxX = this.w + G.SIDE + 30 - hw + (tch ? 160 : 0);
    const minY = -(G.WALL3 + 40) * C / K + hh, maxY = this.h + 140 - hh + (tch ? 80 : 0);
    tx = minX > maxX ? this.w / 2 : G.clamp(tx, minX, maxX); ty = minY > maxY ? (minY + maxY) / 2 : G.clamp(ty, minY, maxY);
    return { x: tx, y: ty };
  };
  WP.headZ = function (e) { const r = this.r3 && this.r3.rigs.get(e); return r ? r.height * (e.isBoss ? 1 : 1) : this.spriteH(e); };
  WP.draw = function (ctx) {
    if (!on()) { V.K = V.C = 1; G.R3.show(false); return draw2D.call(this, ctx); }
    V.K = V.Kp; V.C = V.Cp; G.R3.show(true);
    if (!this.room) { this.room = G.buildRoom(this); this.cam = this.camTarget(); }
    const view = G.R3.render(this), { cx, cy, Z } = view, K = V.K, C = V.C, t = this.time, P = this.player, th = this.room.th;
    const AY = G.AY;
    ctx.clearRect(0, 0, G.W, G.H);
    const ground = () => { ctx.save(); ctx.translate(G.W / 2, G.H / 2); ctx.scale(Z, Z * K); ctx.translate(-cx, -cy); };
    const air = () => { ctx.save(); ctx.translate(G.W / 2, G.H / 2); ctx.scale(Z, Z); ctx.translate(-cx, -cy * K); };
    const L = () => { };
    // ── 바닥 표식
    ground();
    for (const z of this.zones) {
      const a = Math.min(1, (z.dur - z.t) * 2, z.t * 6);
      ctx.save(); ctx.globalAlpha = a; G.softDisc(ctx, z.x, z.y, z.r, z.color, 0.35);
      ctx.strokeStyle = z.color; ctx.lineWidth = 3; ctx.setLineDash([14, 10]); ctx.lineDashOffset = -t * 40; ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(z.x, z.y, z.r * 0.62, t * 2, t * 2 + TAU * 0.8); ctx.stroke(); ctx.restore();
    }
    for (const e of this.enemies) if (e.spawn > 0) {
      const k = 1 - e.spawn / 0.7; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = th.trim; ctx.globalAlpha = 0.8; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(e.x, e.y, e.r * 1.9, t * 4, t * 4 + TAU * 0.75); ctx.stroke(); ctx.beginPath(); ctx.arc(e.x, e.y, e.r * 1.3 * k, -t * 5, -t * 5 + TAU * 0.6); ctx.stroke(); ctx.restore();
    }
    G.fx.drawGround(ctx);
    this.drawEnvGround(ctx, t, L);
    for (const tl of this.tele) {
      const k = Math.min(1, tl.t / tl.dur), pulse = 0.5 + Math.sin(t * 30) * 0.5 * (k > 0.7 ? 1 : 0), c = tl.friendly ? '255,170,90' : '255,50,66', c2 = tl.friendly ? '255,210,150' : '255,100,110';
      ctx.fillStyle = `rgba(${c},${0.12 + k * 0.08})`; teleShape(ctx, tl, 1); ctx.fill();
      ctx.fillStyle = `rgba(${c},${0.24 + pulse * 0.1})`; teleShape(ctx, tl, k); ctx.fill();
      ctx.strokeStyle = `rgba(${c2},${0.6 + k * 0.4})`; ctx.lineWidth = 2.5; teleShape(ctx, tl, 1); ctx.stroke();
    }
    if (!P.dead && (G.input.usingTouch || G.input.usingPad) && this.enemies.length) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.55; ctx.strokeStyle = '#fff1c8'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      const a = P.aim, r1 = 36, r2 = 50; ctx.beginPath(); ctx.arc(P.x, P.y, r1, a - 0.35, a + 0.35); ctx.stroke();
      ctx.fillStyle = '#fff1c8'; ctx.beginPath(); ctx.moveTo(P.x + Math.cos(a) * r2, P.y + Math.sin(a) * r2); ctx.lineTo(P.x + Math.cos(a + 0.16) * (r1 + 2), P.y + Math.sin(a + 0.16) * (r1 + 2)); ctx.lineTo(P.x + Math.cos(a - 0.16) * (r1 + 2), P.y + Math.sin(a - 0.16) * (r1 + 2)); ctx.fill(); ctx.restore();
    }
    if (G.touch.skillAim && G.touch.skillAim.m > 0.3 && !P.dead) {
      const a = Math.atan2(G.touch.skillAim.y, G.touch.skillAim.x), d = 260;
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(255,236,190,0.7)'; ctx.lineWidth = 16; ctx.lineCap = 'round'; ctx.globalAlpha = 0.35;
      ctx.beginPath(); ctx.moveTo(P.x + Math.cos(a) * 30, P.y + Math.sin(a) * 30); ctx.lineTo(P.x + Math.cos(a) * d, P.y + Math.sin(a) * d); ctx.stroke();
      ctx.globalAlpha = 0.8; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(P.x + Math.cos(a) * d, P.y + Math.sin(a) * d, 26, 0, TAU); ctx.stroke(); ctx.restore();
    }
    const tgt = P.lock && P.lock.alive ? P.lock : P.autoT && P.autoT.alive ? P.autoT : null;
    if (tgt) { ctx.save(); ctx.strokeStyle = P.lock ? '#ffd166' : 'rgba(255,241,200,0.8)'; ctx.lineWidth = 2.6; ctx.setLineDash([10, 7]); ctx.lineDashOffset = -t * 30; ctx.beginPath(); ctx.arc(tgt.x, tgt.y, tgt.r * 1.5, 0, TAU); ctx.stroke(); ctx.restore(); }
    G.fx.drawSlashes(ctx);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const b of this.beams) { const k = b.t / 0.3; ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.a); const x0 = b.both ? -b.len : 0, Lb = b.both ? b.len * 2 : b.len; ctx.globalAlpha = k; ctx.fillStyle = b.color; ctx.fillRect(x0, -b.w / 2 * k, Lb, b.w * k); ctx.fillStyle = '#fff'; ctx.fillRect(x0, -b.w / 6 * k, Lb, b.w / 3 * k); ctx.restore(); }
    ctx.restore();
    ctx.restore();
    // ── 공중 (빛 · 투사체 · 파티클 · 숫자)
    air();
    for (const l of this.r3.flames || []) {
      if (l.multi) for (const [ox, oz, hz] of l.multi) G.flame(ctx, l.x + ox, AY(l.y + oz, hz + 2), 0.28, t, l.col, ox);
      else G.flame(ctx, l.x, AY(l.y, l.z), l.flame, t, l.col, l.x);
    }
    this.drawTrapsBright3(ctx, t);
    for (const d of this.doors) {
      const meta = G.REWARD_ICON[d.reward] || G.REWARD_ICON.card, y = AY(d.y || 0, d.key === 'top' ? 250 : 236) + Math.sin(t * 2.5 + d.x) * 3, near = this.lay ? Math.hypot(P.x - d.x, P.y - d.y) < 260 : Math.abs(P.x - d.x) < 180 && P.y < 340;
      if (d.locked) { ctx.globalAlpha = 0.85 + Math.sin(t * 3) * 0.15; }
      const FM = d.fam && G.FAMS && G.FAMS[d.fam], dc = FM ? FM.col : meta[1];
      G.glow(ctx, d.x, y, 60, dc, 0.55);
      ctx.save(); ctx.translate(d.x, y); ctx.rotate(Math.PI / 4); G.rrect(ctx, -20, -20, 40, 40, 6); ctx.fillStyle = 'rgba(14,8,14,0.92)'; ctx.fill(); ctx.strokeStyle = dc; ctx.lineWidth = 2.4; ctx.stroke(); ctx.restore();
      G.drawIcon(ctx, meta[0], d.x, y, 34);
      if (FM) G.drawIcon(ctx, FM.icon, d.x + 22, y - 18, 20);
      if (near || G.input.usingTouch) label(ctx, d.locked ? '비밀의 방 · 잠김' : FM ? `${FM.name}의 축복` : meta[2], d.x, y + 38, dc);
      ctx.globalAlpha = 1;
    }
    for (const z of this.zones) if (z.icon !== false) G.drawIcon(ctx, z.icon || 'scale', z.x, AY(z.y, 46) + Math.sin(t * 4) * 4, 40, { shadow: false });
    const marks = [].concat((this.stations || []).map(s => [s, s.icon, s.short]), (this.chests || []).filter(c => c.state === 'closed').map(c => [c, 'chest', c.cost ? `${c.cost}G` : '무료']), this.well && this.well.tosses < this.well.max ? [[this.well, 'coin', '15G']] : [], this.chapel && !this.chapel.used ? [[this.chapel, 'pray', '장로']] : []);
    const calm = this.type === 'hub';
    for (const [o, ic, lb] of marks) {
      const y = AY(o.y, o.mz || 150) + Math.sin(t * 2.4 + o.x) * 4, nearO = this.interactObj === o;
      if (calm && !nearO) { ctx.globalAlpha = 0.75; G.glow(ctx, o.x, y, 22, '#ffe08a', 0.25); ctx.save(); ctx.translate(o.x, y); ctx.rotate(Math.PI / 4); ctx.strokeStyle = 'rgba(226,196,126,0.8)'; ctx.lineWidth = 1.2; ctx.strokeRect(-13, -13, 26, 26); ctx.restore(); G.drawIcon(ctx, ic, o.x, y, 20); ctx.globalAlpha = 1; continue; }
      G.glow(ctx, o.x, y, 30, '#ffe08a', 0.35); G.drawIcon(ctx, ic, o.x, y, 30); if (!calm) label(ctx, lb, o.x, y + 26, '#ffe9b0');
    }
    for (const s of this.allies) { const pr = Object.create(s); pr.y = AY(s.y); G.drawSpirit(ctx, pr); }
    const pks = this.pickups.slice().sort((a, b) => a.y - b.y);
    for (const p of pks) { const pr = Object.create(p); pr.__src = p; pr.y = AY(p.y); pr.z = (p.z || 0) * C; G.drawPickup(ctx, pr, t); }
    for (const b of this.pshots) { const pr = Object.create(b); pr.y = AY(b.y); pr.h = (b.h || 18) * C; pr.vy = b.vy * K; G.drawShot(ctx, pr, t); }
    for (const b of this.eshots) { const pr = Object.create(b); pr.y = AY(b.y); pr.h = (b.h || 22) * C; pr.vy = b.vy * K; G.drawShot(ctx, pr, t); }
    if (P.st.orbit && !P.dead) for (const f of P.orbits()) { const y = AY(f.y, 34); G.glow(ctx, f.x, y, 26, '#ffb020', 0.9); G.ell(ctx, f.x, y, 5.5, 5.5, '#fff1a8', '#ff7b00', 2); }
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const b of this.bolts) { ctx.globalAlpha = b.t / 0.2; ctx.strokeStyle = b.col || '#cfe8ff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(b.x1, AY(b.y1, 26)); for (let i = 1; i < 6; i++) { const k = i / 6; ctx.lineTo(G.lerp(b.x1, b.x2, k) + G.rand(-12, 12), AY(G.lerp(b.y1, b.y2, k), 26) + G.rand(-12, 12)); } ctx.lineTo(b.x2, AY(b.y2, 26)); ctx.stroke(); }
    ctx.restore(); ctx.globalAlpha = 1;
    this.drawAmbience(ctx, t);
    G.fx.drawAir(ctx);
    this.drawBossDeath3(ctx, t);
    for (const e of this.enemies) if (e.alive && !e.isBoss && !e.dummy && !(e.fade > 0.5) && (e.hp < e.maxHp || e.elite)) {
      const w = e.elite ? 52 : 38, y = AY(e.y, this.headZ(e) + 12);
      ctx.fillStyle = 'rgba(8,4,10,0.85)'; G.rrect(ctx, e.x - w / 2 - 2, y - 2, w + 4, 7, 3); ctx.fill();
      const k = Math.max(0, e.hp / e.maxHp); e.hpLag = e.hpLag === undefined ? k : Math.max(k, e.hpLag - 0.016);
      ctx.fillStyle = '#fff3d0'; ctx.fillRect(e.x - w / 2, y, w * e.hpLag, 3); ctx.fillStyle = e.elite ? '#ffcf3f' : '#ff4a4a'; ctx.fillRect(e.x - w / 2, y, w * k, 3);
      if (e.elite) G.drawIcon(ctx, 'crown', e.x - w / 2 - 9, y + 1, 14, { shadow: false });
      if (e.affix) { const A = G.ELITE_AFFIX[e.affix]; ctx.font = "800 11px 'Noto Sans KR', sans-serif"; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.85)'; ctx.strokeText(A.name, e.x, y - 9); ctx.fillStyle = A.col; ctx.fillText(A.name, e.x, y - 9); }
    }
    this.drawAlerts3(ctx, t);
    const key = G.input.usingTouch ? null : G.input.usingPad ? 'X' : 'E';
    if (key && this.near) { const o = this.near === 'shop' ? this.merchant : this.altar || this.interactObj; if (o) label(ctx, `${key}  ${this.nearLabel || (this.near === 'shop' ? '상점 열기' : '기도하기')}`, o.x, AY(o.y, 150), '#ffe08a', true); }
    G.fx.drawTexts(ctx);
    ctx.restore();
    // ── 화면 마무리
    const vg = ctx.createRadialGradient(G.W / 2, G.H / 2, G.H * 0.45, G.W / 2, G.H / 2, G.H * 1.05);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(20,0,30,0.28)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, G.W, G.H);
    if (G.fx.flashA > 0) { ctx.globalAlpha = G.fx.flashA; ctx.fillStyle = G.fx.flashC; ctx.fillRect(0, 0, G.W, G.H); ctx.globalAlpha = 1; }
  };
  function teleShape(ctx, tl, k) {
    ctx.beginPath();
    if (tl.shape === 'circle') ctx.arc(tl.x, tl.y, Math.max(0.1, tl.r * k), 0, TAU);
    else if (tl.shape === 'line') { const x0 = tl.both ? -tl.len : 0, Lx = tl.both ? tl.len * 2 : tl.len, c = Math.cos(tl.ang), s = Math.sin(tl.ang), hw = tl.w / 2 * (tl.both ? k : 1), Lk = tl.both ? Lx : Lx * k; const pt = (u, v) => [tl.x + c * u - s * v, tl.y + s * u + c * v]; [[x0, -hw], [x0 + Lk, -hw], [x0 + Lk, hw], [x0, hw]].map(q => pt(...q)).forEach((p, i) => i ? ctx.lineTo(...p) : ctx.moveTo(...p)); ctx.closePath(); }
    else if (tl.shape === 'cone') { ctx.moveTo(tl.x, tl.y); ctx.arc(tl.x, tl.y, tl.len * k, tl.ang - tl.arc / 2, tl.ang + tl.arc / 2); ctx.closePath(); }
  }
  function label(ctx, text, x, y, col, box) {
    const fs = Math.round(13 * Math.min(1.3, G.ts())); ctx.font = `700 ${fs}px 'Noto Sans KR', sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (box) { const w = ctx.measureText(text).width + 26, h = fs + 12; ctx.fillStyle = 'rgba(10,6,10,0.88)'; G.rrect(ctx, x - w / 2, y - h / 2, w, h, h / 2); ctx.fill(); ctx.strokeStyle = G.rgba(col, 0.8); ctx.lineWidth = 1.5; ctx.stroke(); ctx.fillStyle = '#fff4dc'; ctx.fillText(text, x, y + 1); return; }
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,0.85)'; ctx.strokeText(text, x, y); ctx.fillStyle = col; ctx.fillText(text, x, y);
  }
  G.label = label;
})();
