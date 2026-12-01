'use strict';
// ───────── v2 터치 조작: 큰 공격 버튼 + 기술 2개(끌어서 조준 · 꾹 눌러 모으기) + 대시(해금 후) + 물약 + 지도 ─────────
(() => {
  const T = G.touch, TAU = Math.PI * 2;
  T.BTN = [
    { id: 'attack', x: 1140, y: 588, r: 80 },
    { id: 'skill1', x: 988, y: 622, r: 50 },
    { id: 'skill2', x: 1010, y: 492, r: 50 },
    { id: 'dash', x: 1118, y: 432, r: 46 },
    { id: 'potion', x: 1222, y: 402, r: 34 },
    { id: 'map', x: 1096, y: 46, r: 30, top: true },
    { id: 'inv', x: 1166, y: 46, r: 30, top: true },
    { id: 'pause', x: 1236, y: 46, r: 30, top: true },
  ];
  T.visible = function () { return true; };
  T.init = function (cv) {
    const pos = e => G.toCanvas(e.clientX, e.clientY);
    cv.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse') return;
      e.preventDefault(); G.audio.unlock(); G.input.usingTouch = true; G.input.usingPad = false;
      const p = pos(e); try { cv.setPointerCapture(e.pointerId); } catch (err) { }
      if (!G.game || G.game.mode !== 'play') return;
      const b = this.BTN.find(b => Math.hypot(p.x - b.x, p.y - b.y) < b.r + (b.top ? 14 : 8));
      if (b) {
        let id = b.id;
        if (id === 'attack' && this.interactMode()) id = 'interact';
        this.ptr[e.pointerId] = { role: 'btn', id, ox: b.x, oy: b.y };
        this.down[id] = true; this.pressed[id] = true; this.anim[b.id] = 1;
        if (id === 'dash' || id === 'interact') G.buzz(12);
        if (id === 'skill1' || id === 'skill2') this.skillAim = { x: 0, y: 0, m: 0, id };
        return;
      }
      if (p.x < G.W * 0.46) {
        if (this.L) return;
        const R = this.STICK_R, ox = G.clamp(p.x, R + 20, G.W * 0.46 - 20), oy = G.clamp(p.y, R + 90, G.H - R - 16);
        this.L = { ox, oy, x: 0, y: 0, m: 0 }; this.ptr[e.pointerId] = { role: 'L' }; this.move(this.L, p.x, p.y);
      } else if (p.y > 90) {
        const id = this.interactMode() ? 'interact' : 'attack';
        this.ptr[e.pointerId] = { role: 'btn', id, ghost: true }; this.down[id] = true; this.pressed[id] = true; this.anim.attack = 1;
      }
    }, { passive: false });
    cv.addEventListener('pointermove', e => {
      const P = this.ptr[e.pointerId]; if (!P) return;
      e.preventDefault(); const p = pos(e);
      if (P.role === 'L' && this.L) this.move(this.L, p.x, p.y);
      else if (P.role === 'btn' && (P.id === 'skill1' || P.id === 'skill2') && this.skillAim) {
        const dx = p.x - P.ox, dy = p.y - P.oy, d = Math.hypot(dx, dy), m = Math.min(1, d / 90);
        this.skillAim = { x: d ? dx / d : 0, y: d ? dy / d : 0, m, dx: Math.min(d, 90) * (d ? dx / d : 0), dy: Math.min(d, 90) * (d ? dy / d : 0), id: P.id };
      }
    }, { passive: false });
    const up = e => {
      const P = this.ptr[e.pointerId]; if (!P) return;
      if (P.role === 'btn') { this.down[P.id] = false; if (P.id === 'skill1' || P.id === 'skill2') { this.releasedAim = this.skillAim && this.skillAim.m > 0.3 ? this.skillAim : null; this.skillAim = null; } }
      else if (P.role === 'L') this.L = null;
      delete this.ptr[e.pointerId];
    };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  };

  T.draw = function (ctx, W, dt) {
    if (!this.active) return;
    const P = W.player, s = P.st, t = W.time, b = P.b;
    ctx.save();
    // 조이스틱
    const R = this.STICK_R, st = this.L, ox = st ? st.ox : 200, oy = st ? st.oy : 560;
    ctx.globalAlpha = st ? 0.9 : 0.35;
    const bg = ctx.createRadialGradient(ox, oy, R * 0.3, ox, oy, R); bg.addColorStop(0, 'rgba(255,255,255,0.03)'); bg.addColorStop(1, 'rgba(255,255,255,0.14)');
    ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(ox, oy, R, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 2.5; ctx.stroke();
    if (st && st.m > 0) { const a = Math.atan2(st.y, st.x); ctx.strokeStyle = 'rgba(255,235,190,0.9)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(ox, oy, R - 2, a - 0.45, a + 0.45); ctx.stroke(); }
    const kx = ox + (st ? st.x : 0) * R * 0.8, ky = oy + (st ? st.y : 0) * R * 0.8;
    const kg = ctx.createRadialGradient(kx - 8, ky - 10, 2, kx, ky, 34); kg.addColorStop(0, 'rgba(255,255,255,0.85)'); kg.addColorStop(1, 'rgba(210,210,225,0.4)');
    ctx.fillStyle = kg; ctx.beginPath(); ctx.arc(kx, ky, 32, 0, TAU); ctx.fill();
    ctx.globalAlpha = 1;
    const inter = this.interactMode(), sk = b.skills || [null, null], scd = P.scd || [0, 0], scm = P.scdMax || [1, 1];
    for (const B of this.BTN) {
      const id = B.id; this.anim[id] = Math.max(0, (this.anim[id] || 0) - (dt || 0.016) * 6);
      if (id === 'map' && !(G.game.run && G.game.run.lat)) continue;
      const pressed = this.down[id] || (id === 'attack' && (this.down.attack || this.down.interact));
      const sc = pressed ? 0.88 : 1 + (this.anim[id] || 0) * 0.06;
      let k = 0, icon, label = '', count = null, col = '#fff', lock = false, lv = 0, rem = 0;
      if (id === 'attack') { icon = inter ? (W.nearIcon || 'hand') : G.CLASS_ICON[b.cls]; label = inter ? (W.nearShort || '확인') : ''; col = inter ? '#ffe08a' : G.CLASSES[b.cls].accent; }
      if (id === 'skill1' || id === 'skill2') { const i = id === 'skill1' ? 0 : 1, q = sk[i]; if (!q) { icon = 'lock'; lock = true; } else { const S2 = G.SKILLS[q.id]; icon = S2.icon; k = Math.max(0, scd[i]) / scm[i]; rem = scd[i]; col = G.ELEM[q.id] ? G.ELEM[q.id].col : '#fff'; lv = q.lv; } }
      if (id === 'dash') { if (!G.hasDash(b)) { icon = 'wingboot'; label = '달리기'; col = '#9ad8ff'; } else { icon = 'dash'; k = P.dashStock > 0 ? 0 : Math.max(0, P.dashCd) / s.dashCd; col = '#9ad8ff'; if (s.dashCharges > 1) count = P.dashStock; rem = P.dashStock > 0 ? 0 : P.dashCd; } }
      if (id === 'potion') { icon = 'potion'; count = b.potions; k = b.potions > 0 ? 0 : 1; col = '#7be3a5'; }
      if (id === 'map') icon = 'scroll';
      if (id === 'inv') icon = 'bag';
      if (id === 'pause') icon = 'pause';
      const ready = k <= 0 && !lock; if (ready && this.readyFx[id] === false) this.readyFx[id] = 0.4; if (!ready) this.readyFx[id] = false; else if (this.readyFx[id] > 0) this.readyFx[id] -= dt || 0.016;
      ctx.save(); ctx.translate(B.x, B.y); ctx.scale(sc, sc);
      const r = B.r; ctx.globalAlpha = lock ? 0.5 : B.top ? 0.85 : 0.95;
      const fill = ctx.createRadialGradient(0, -r * 0.4, r * 0.1, 0, 0, r);
      fill.addColorStop(0, pressed ? 'rgba(90,70,50,0.8)' : 'rgba(50,40,56,0.65)'); fill.addColorStop(1, pressed ? 'rgba(30,20,16,0.85)' : 'rgba(12,10,18,0.65)');
      ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
      ctx.lineWidth = id === 'attack' ? 3.5 : 2.5; ctx.strokeStyle = inter && id === 'attack' ? `rgba(255,224,138,${0.6 + Math.sin(t * 6) * 0.3})` : G.rgba(col, 0.6); ctx.stroke();
      if (icon) { ctx.globalAlpha = lock ? 0.5 : k > 0 ? 0.45 : 1; G.drawIcon(ctx, icon, 0, label ? -6 : 0, r * (lock ? 0.6 : id === 'attack' ? 0.95 : 1.05), { res: 2.5 }); ctx.globalAlpha = 1; }
      if (label) { ctx.font = `800 ${Math.round(15 * Math.min(1.3, G.ts()))}px 'Noto Sans KR', sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#ffe9b0'; ctx.fillText(label, 0, r * 0.52); }
      if (k > 0 && k < 1) {
        ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r - 2, -Math.PI / 2, -Math.PI / 2 + TAU * k); ctx.closePath(); ctx.fill();
        if (rem > 0.5) { ctx.font = `900 ${Math.round(r * 0.5)}px 'Noto Sans KR', sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,0.8)'; ctx.strokeText(Math.ceil(rem), 0, 1); ctx.fillStyle = '#fff'; ctx.fillText(Math.ceil(rem), 0, 1); }
      }
      if (lv) { ctx.font = `900 13px 'Noto Sans KR', sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.8)'; ctx.strokeText(G.ROMAN[lv], -r * 0.62, -r * 0.62); ctx.fillStyle = '#ffe08a'; ctx.fillText(G.ROMAN[lv], -r * 0.62, -r * 0.62); }
      if (this.readyFx[id] > 0) { const q = this.readyFx[id] / 0.4; ctx.strokeStyle = G.rgba(col, q); ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, r + (1 - q) * 14, 0, TAU); ctx.stroke(); }
      if (count !== null) {
        ctx.fillStyle = count > 0 ? '#1a1418' : '#3a1010'; ctx.beginPath(); ctx.arc(r * 0.7, r * 0.7, 13, 0, TAU); ctx.fill(); ctx.strokeStyle = G.rgba(col, 0.8); ctx.lineWidth = 1.5; ctx.stroke();
        ctx.font = `800 15px 'Noto Sans KR', sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = count > 0 ? '#fff' : '#ff8a8a'; ctx.fillText(count, r * 0.7, r * 0.7 + 1);
      }
      ctx.restore();
    }
    if (this.skillAim && this.skillAim.m > 0.3) {
      const B = this.BTN.find(q => q.id === this.skillAim.id); ctx.strokeStyle = 'rgba(255,240,200,0.75)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(B.x, B.y); ctx.lineTo(B.x + this.skillAim.dx, B.y + this.skillAim.dy); ctx.stroke();
      ctx.fillStyle = 'rgba(255,240,200,0.9)'; ctx.beginPath(); ctx.arc(B.x + this.skillAim.dx, B.y + this.skillAim.dy, 12, 0, TAU); ctx.fill();
    }
    ctx.restore();
  };

  // ── 통합 조작 (v2): 기술 2개 · 지도
  const I = G.input;
  G.ctl = () => {
    const m = { x: 0, y: 0 };
    if (I.down('KeyW') || I.down('ArrowUp')) m.y -= 1;
    if (I.down('KeyS') || I.down('ArrowDown')) m.y += 1;
    if (I.down('KeyA') || I.down('ArrowLeft')) m.x -= 1;
    if (I.down('KeyD') || I.down('ArrowRight')) m.x += 1;
    const ls = I.stick(0); if (ls.m) { m.x = ls.x; m.y = ls.y; }
    const Tt = G.touch && G.touch.active ? G.touch : null;
    if (Tt && Tt.L) { m.x = Tt.L.x; m.y = Tt.L.y; }
    const len = Math.hypot(m.x, m.y); if (len > 1) { m.x /= len; m.y /= len; }
    if (Tt) return {
      move: m, rstick: { x: 0, y: 0, m: 0 }, attack: Tt.held('attack'), skill: Tt.held('skill1'), skill2: Tt.held('skill2'), aimVec: Tt.releasedAim || Tt.skillAim,
      dash: Tt.hit('dash'), interact: Tt.hit('interact'), potion: Tt.hit('potion'), lock: false, cycle: false, inv: Tt.hit('inv'), pause: Tt.hit('pause') || I.hit('Escape'),
    };
    const rs = I.stick(1);
    if (I.phit(12)) I.pressed.KeyM = true; // 패드 십자 ↑ = 지도
    return {
      move: m, rstick: rs,
      attack: I.ldown || I.down('KeyJ') || I.pbtn(7) || rs.m > 0.45,
      skill: I.rdown || I.down('KeyK') || I.pbtn(5) || I.pbtn(6),
      skill2: I.down('KeyF') || I.down('KeyL') || I.pbtn(3) || I.pbtn(4),
      dash: I.hit('Space') || I.hit('ShiftLeft') || I.hit('ShiftRight') || I.phit(0),
      interact: I.hit('KeyE') || I.phit(2),
      potion: I.hit('KeyQ') || I.phit(1),
      lock: I.hit('Tab') || I.hit('KeyT'),
      cycle: I.hit('KeyR') || I.wheel !== 0,
      relic: false,
      inv: I.hit('KeyI') || I.hit('KeyB') || I.phit(8),
      pause: I.hit('Escape') || I.hit('KeyP') || I.phit(9),
    };
  };
})();
