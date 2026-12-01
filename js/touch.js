'use strict';
// ───────── 터치 조작 (모바일 게임식) ─────────
// 왼쪽: 어디든 누르면 나타나는 플로팅 조이스틱 / 오른쪽: 큰 공격 버튼(누르고 있으면 연속 공격 · 자동 조준)
// 공격 버튼 주위 호를 따라 특수기(끌어서 조준 가능) · 대시 · 물약 / 우상단: 가방 · 일시정지
// 오른쪽 빈 곳을 눌러도 공격 · 상인/제단 앞에서는 공격 버튼이 '상호작용' 버튼으로 바뀜
G.touch = {
  get active() { return G.input.usingTouch; },
  L: null, ptr: {}, down: {}, pressed: {}, skillAim: null, anim: {}, readyFx: {},
  A: { x: 1144, y: 584 },
  BTN: [
    { id: 'attack', x: 1144, y: 584, r: 78 },
    { id: 'skill', x: 994, y: 600, r: 54 },
    { id: 'dash', x: 1050, y: 452, r: 48 },
    { id: 'potion', x: 1188, y: 420, r: 36 },
    { id: 'relic', x: 1206, y: 318, r: 34 },
    { id: 'inv', x: 1166, y: 46, r: 30, top: true },
    { id: 'pause', x: 1236, y: 46, r: 30, top: true },
  ],
  STICK_R: 78,
  init(cv) {
    const pos = e => G.toCanvas(e.clientX, e.clientY);
    cv.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse') return;
      e.preventDefault(); G.audio.unlock(); G.input.usingTouch = true; G.input.usingPad = false;
      const p = pos(e); try { cv.setPointerCapture(e.pointerId); } catch (err) { }
      if (!G.game || G.game.mode !== 'play') return;
      const b = this.BTN.find(b => Math.hypot(p.x - b.x, p.y - b.y) < b.r + (b.top ? 14 : 8) && this.visible(b.id));
      if (b) {
        let id = b.id;
        if (id === 'attack' && this.interactMode()) id = 'interact';
        this.ptr[e.pointerId] = { role: 'btn', id, ox: b.x, oy: b.y };
        this.down[id] = true; this.pressed[id] = true; this.anim[b.id] = 1;
        if (id === 'dash' || id === 'interact') G.buzz(12);
        if (id === 'skill') this.skillAim = { x: 0, y: 0, m: 0 };
        return;
      }
      if (p.x < G.W * 0.46) {
        if (this.L) return;
        const R = this.STICK_R, ox = G.clamp(p.x, R + 20, G.W * 0.46 - 20), oy = G.clamp(p.y, R + 90, G.H - R - 16);
        this.L = { ox, oy, x: 0, y: 0, m: 0, px: p.x, py: p.y };
        this.ptr[e.pointerId] = { role: 'L' };
        this.move(this.L, p.x, p.y);
      } else if (p.y > 90) { // 오른쪽 빈 곳 = 공격
        const id = this.interactMode() ? 'interact' : 'attack';
        this.ptr[e.pointerId] = { role: 'btn', id, ghost: true }; this.down[id] = true; this.pressed[id] = true; this.anim.attack = 1;
      }
    }, { passive: false });
    cv.addEventListener('pointermove', e => {
      const P = this.ptr[e.pointerId]; if (!P) return;
      e.preventDefault();
      const p = pos(e);
      if (P.role === 'L' && this.L) this.move(this.L, p.x, p.y);
      else if (P.role === 'btn' && P.id === 'skill' && this.skillAim) {
        const dx = p.x - P.ox, dy = p.y - P.oy, d = Math.hypot(dx, dy), m = Math.min(1, d / 90);
        this.skillAim = { x: d ? dx / d : 0, y: d ? dy / d : 0, m, dx: Math.min(d, 90) * (d ? dx / d : 0), dy: Math.min(d, 90) * (d ? dy / d : 0) };
      }
    }, { passive: false });
    const up = e => {
      const P = this.ptr[e.pointerId]; if (!P) return;
      if (P.role === 'btn') {
        this.down[P.id] = false;
        if (P.id === 'skill') { this.pressed.skillUp = true; this.releasedAim = this.skillAim && this.skillAim.m > 0.3 ? this.skillAim : null; this.skillAim = null; }
      } else if (P.role === 'L') this.L = null;
      delete this.ptr[e.pointerId];
    };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  },
  move(s, x, y) {
    const R = this.STICK_R;
    let dx = x - s.ox, dy = y - s.oy; const d = Math.hypot(dx, dy);
    if (d > R) { s.ox = x - dx / d * R; s.oy = y - dy / d * R; dx = dx / d * R; dy = dy / d * R; } // 따라오는 스틱
    const m = Math.hypot(dx, dy) / R, dz = 0.12;
    if (m < dz) { s.x = s.y = s.m = 0; return; }
    const k = Math.min(1, (m - dz) / (1 - dz - 0.12)) / m;
    s.x = dx / R * k; s.y = dy / R * k; s.m = Math.min(1, m * k);
  },
  interactMode() { const W = G.game && G.game.world; return !!(W && W.near && !W.enemies.some(e => e.alive && !e.dummy)); },
  visible(id) { if (id === 'relic') { const g = G.game; return !!(g && g.run && g.run.build.relic); } return true; },
  held(id) { return !!this.down[id]; },
  hit(id) { return !!this.pressed[id]; },
  endFrame() { this.pressed = {}; this.releasedAim = null; },
  reset() { this.L = null; this.ptr = {}; this.down = {}; this.pressed = {}; this.skillAim = null; },

  // ── 그리기 (화면 좌표)
  draw(ctx, W, dt) {
    if (!this.active) return;
    const P = W.player, s = P.st, t = W.time, b = P.b;
    ctx.save();
    // 조이스틱
    const R = this.STICK_R, st = this.L;
    const ox = st ? st.ox : 200, oy = st ? st.oy : 560;
    ctx.globalAlpha = st ? 0.9 : 0.35;
    const bg = ctx.createRadialGradient(ox, oy, R * 0.3, ox, oy, R);
    bg.addColorStop(0, 'rgba(255,255,255,0.02)'); bg.addColorStop(1, 'rgba(255,255,255,0.12)');
    ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(ox, oy, R, 0, G.TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2; ctx.stroke();
    if (st && st.m > 0) { const a = Math.atan2(st.y, st.x); ctx.strokeStyle = 'rgba(255,235,190,0.8)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(ox, oy, R - 2, a - 0.45, a + 0.45); ctx.stroke(); }
    const kx = ox + (st ? st.x : 0) * R * 0.8, ky = oy + (st ? st.y : 0) * R * 0.8;
    const kg = ctx.createRadialGradient(kx - 8, ky - 10, 2, kx, ky, 34);
    kg.addColorStop(0, 'rgba(255,255,255,0.75)'); kg.addColorStop(1, 'rgba(200,200,215,0.35)');
    ctx.fillStyle = kg; ctx.beginPath(); ctx.arc(kx, ky, 32, 0, G.TAU); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.globalAlpha = 1;
    // 버튼
    const cdMax = { base: 5, white: 4.5, red: 6, black: 7, pale: 6 }[b.cls] * s.skillCd;
    const inter = this.interactMode(), near = W.near;
    for (const B of this.BTN) {
      const id = B.id; this.anim[id] = Math.max(0, (this.anim[id] || 0) - (dt || 0.016) * 6);
      const pressed = this.down[id] || (id === 'attack' && (this.down.attack || this.down.interact));
      const sc = pressed ? 0.9 : 1 + (this.anim[id] || 0) * 0.04;
      let k = 0, icon, label = '', count = null, col = '#fff';
      if (id === 'relic' && !this.visible('relic')) { ctx.restore && 0; continue; }
      if (id === 'attack') { icon = inter ? (W.nearIcon || 'hand') : G.CLASS_ICON[b.cls]; label = inter ? (W.nearShort || '확인') : ''; col = inter ? '#ffe08a' : G.CLASSES[b.cls].accent; }
      if (id === 'relic') { const R = G.RELICS[b.relic.id]; icon = R.icon; k = 1 - Math.min(1, b.relic.ch / R.charge); col = R.color; count = null; }
      if (id === 'skill') { icon = G.SKILL_ICON[b.cls]; k = Math.max(0, P.skillCd) / cdMax; col = G.CLASSES[b.cls].accent; }
      if (id === 'dash') { icon = 'dash'; k = P.dashStock > 0 ? 0 : Math.max(0, P.dashCd) / s.dashCd; col = '#9ad8ff'; if (s.dashCharges > 1) count = P.dashStock; }
      if (id === 'potion') { icon = 'potion'; count = b.potions; k = b.potions > 0 ? 0 : 1; col = '#7be3a5'; }
      if (id === 'inv') icon = 'bag';
      if (id === 'pause') icon = 'pause';
      // 준비 완료 반짝임
      const ready = k <= 0; if (ready && this.readyFx[id] === false) { this.readyFx[id] = 0.4; } if (!ready) this.readyFx[id] = false; else if (this.readyFx[id] > 0) this.readyFx[id] -= dt || 0.016;
      ctx.save(); ctx.translate(B.x, B.y); ctx.scale(sc, sc);
      const r = B.r;
      ctx.globalAlpha = B.top ? 0.85 : 0.95;
      const fill = ctx.createRadialGradient(0, -r * 0.4, r * 0.1, 0, 0, r);
      fill.addColorStop(0, pressed ? 'rgba(80,60,40,0.75)' : 'rgba(40,32,44,0.62)'); fill.addColorStop(1, pressed ? 'rgba(30,20,16,0.8)' : 'rgba(10,8,14,0.62)');
      ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(0, 0, r, 0, G.TAU); ctx.fill();
      ctx.lineWidth = id === 'attack' ? 3 : 2; ctx.strokeStyle = inter && id === 'attack' ? `rgba(255,224,138,${0.6 + Math.sin(t * 6) * 0.3})` : G.rgba(col, 0.55); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.1)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(0, 0, r - 5, 0, G.TAU); ctx.stroke();
      if (icon) { ctx.globalAlpha = k > 0 ? 0.45 : 1; G.drawIcon(ctx, icon, 0, label ? -6 : 0, r * (id === 'attack' ? 0.95 : 1.05), { res: 2.5 }); ctx.globalAlpha = 1; }
      if (label) { ctx.font = `800 ${Math.round(15 * Math.min(1.3, G.ts()))}px 'Noto Sans KR', sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#ffe9b0'; ctx.fillText(label, 0, r * 0.52); }
      if (k > 0 && k < 1) {
        ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r - 2, -Math.PI / 2, -Math.PI / 2 + G.TAU * k); ctx.closePath(); ctx.fill();
        const rem = id === 'skill' ? P.skillCd : P.dashCd;
        if (rem > 0.5) { ctx.font = `800 ${Math.round(r * 0.5)}px 'Noto Sans KR', sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,0.8)'; ctx.strokeText(Math.ceil(rem), 0, 1); ctx.fillStyle = '#fff'; ctx.fillText(Math.ceil(rem), 0, 1); }
      }
      if (this.readyFx[id] > 0) { const q = this.readyFx[id] / 0.4; ctx.strokeStyle = G.rgba(col, q); ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, r + (1 - q) * 14, 0, G.TAU); ctx.stroke(); }
      if (count !== null) {
        ctx.fillStyle = count > 0 ? '#1a1418' : '#3a1010'; ctx.beginPath(); ctx.arc(r * 0.7, r * 0.7, 13, 0, G.TAU); ctx.fill(); ctx.strokeStyle = G.rgba(col, 0.8); ctx.lineWidth = 1.5; ctx.stroke();
        ctx.font = `800 15px 'Noto Sans KR', sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = count > 0 ? '#fff' : '#ff8a8a'; ctx.fillText(count, r * 0.7, r * 0.7 + 1);
      }
      ctx.restore();
    }
    // 특수기 조준선
    if (this.skillAim && this.skillAim.m > 0.3) {
      const B = this.BTN[1]; ctx.strokeStyle = 'rgba(255,240,200,0.7)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(B.x, B.y); ctx.lineTo(B.x + this.skillAim.dx, B.y + this.skillAim.dy); ctx.stroke();
      ctx.fillStyle = 'rgba(255,240,200,0.9)'; ctx.beginPath(); ctx.arc(B.x + this.skillAim.dx, B.y + this.skillAim.dy, 12, 0, G.TAU); ctx.fill();
    }
    ctx.restore();
  },
};
