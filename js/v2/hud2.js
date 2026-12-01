'use strict';
// ───────── v2 HUD: 영혼 잔 · 교회 지도(작게) · 콤보 표시 · 모으기 고리 ─────────
(() => {
  const SANS = "'Noto Sans KR', 'Apple SD Gothic Neo', sans-serif";
  const ts = () => Math.min(1.35, G.ts());
  const text = (ctx, s, x, y, size, color = '#f6ead0', align = 'left', weight = 800, stroke = true) => {
    ctx.font = `${weight} ${Math.round(size * ts())}px ${SANS}`; ctx.textAlign = align; ctx.textBaseline = 'middle';
    if (stroke) { ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(0,0,0,0.75)'; ctx.strokeText(s, x, y); }
    ctx.fillStyle = color; ctx.fillText(s, x, y);
  };
  // ── 교회 지도 (작게, 우상단)
  const drawMini = (ctx, W, g) => {
    const L = g.run && g.run.lat; if (!L || W.type === 'hub') return;
    const touch = G.input.usingTouch, s = 0.27, cx = G.W - (touch ? 190 : 86), cy = touch ? 196 : 150, N = 4;
    const pos = (i, j) => ({ x: cx + (j - i) * 78 * s, y: cy - (i + j) * 56 * s });
    ctx.save();
    ctx.fillStyle = 'rgba(8,6,12,0.55)'; ctx.beginPath(); const T = pos(3, 3), B2 = pos(0, 0), Lf = pos(3, 0), Rt = pos(0, 3);
    ctx.moveTo(T.x, T.y - 16); ctx.lineTo(Rt.x + 18, Rt.y); ctx.lineTo(B2.x, B2.y + 16); ctx.lineTo(Lf.x - 18, Lf.y); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(216,179,106,0.35)'; ctx.lineWidth = 1; ctx.stroke();
    const [ci, cj] = L.cur, nexts = W.doors.length ? W.doors.filter(d => typeof d.to === 'number').map(d => d.to) : [];
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const p = pos(i, j), key = i + ',' + j, M = G.NODE[L.T[i][j]], cur = i === ci && j === cj, seen = L.seen.includes(key), nx = nexts.includes(i * N + j);
      for (const [a, b] of [[i + 1, j], [i, j + 1]]) if (a < N && b < N) { const q = pos(a, b); ctx.strokeStyle = seen && L.seen.includes(a + ',' + b) ? 'rgba(255,224,138,0.8)' : 'rgba(255,255,255,0.12)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); }
      const r = cur ? 9 : 7;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.PI / 4);
      ctx.fillStyle = cur ? '#fff1c8' : seen ? 'rgba(60,46,30,0.95)' : 'rgba(18,12,20,0.9)'; ctx.fillRect(-r, -r, r * 2, r * 2);
      ctx.strokeStyle = nx ? `rgba(255,241,200,${0.6 + Math.sin(W.time * 6) * 0.4})` : G.rgba(M.col, seen ? 0.9 : 0.55); ctx.lineWidth = nx ? 2.4 : 1.2; ctx.strokeRect(-r, -r, r * 2, r * 2);
      ctx.restore();
      G.drawIcon(ctx, M.icon, p.x, p.y, cur ? 13 : 11, { shadow: false });
    }
    if (!touch) text(ctx, 'M 지도', cx, cy + 22, 9.5, 'rgba(240,225,200,0.6)', 'center', 700, false);
    ctx.restore();
  };

  // ── 플레이어 머리 위: 콤보 칸 · 멈춤 콤보 신호 · 모으기 고리
  const drawCombo = (ctx, W) => {
    const P = W.player; if (P.dead) return;
    const sp = W.toScreen(P.x, P.y), hz = (W.headZ ? W.headZ(P) : 80) * (G.VIEW.C || 1) * W.zoom(), x = sp.x, y = sp.y - hz - 26;
    const ch = P.chg || P.focus, WD = P.weapon();
    if (ch) {
      const S2 = P.focus ? G.SKILLS[(P.b.skills[P.focus.i] || {}).id] : null, L = P.focus ? S2.charge : P.chg.m.charge, max = L[2], k = Math.min(1, ch.t / max), lvl = ch.lvl;
      ctx.save(); ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(x, y, 18, 0, G.TAU); ctx.stroke();
      const col = ['#fff1c8', '#ffd27a', '#ffa060', '#ff5a3a'][lvl];
      ctx.strokeStyle = col; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x, y, 18, -Math.PI / 2, -Math.PI / 2 + G.TAU * k); ctx.stroke();
      for (const q of L) { const a = -Math.PI / 2 + G.TAU * q / max; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + Math.cos(a) * 18, y + Math.sin(a) * 18, 2.5, 0, G.TAU); ctx.fill(); }
      text(ctx, lvl ? ['', 'Ⅰ', 'Ⅱ', 'Ⅲ'][lvl] : '', x, y + 1, 14, col, 'center', 900);
      if (lvl === 3) { G.glow(ctx, x, y, 40, '#ff7a4a', 0.4 + Math.sin(W.time * 20) * 0.2); }
      ctx.restore(); return;
    }
    const ci = P.act ? (P.lastKey === 'a1' ? 1 : P.lastKey === 'a2' ? 2 : P.lastKey === 'a3' || P.lastKey === 'pause' ? 3 : P.ci || 0) : P.ci || 0;
    const show = P.act || P.pauseWin; if (!show || !(W.enemies.length || W.type === 'hub')) return;
    for (let i = 0; i < 3; i++) {
      const px = x - 14 + i * 14, on = i < ci, nxt = i === ci && P.pauseWin === 'ready' && i === 2;
      ctx.save(); ctx.translate(px, y); ctx.rotate(Math.PI / 4);
      ctx.fillStyle = on ? (P.lastKey === 'pause' ? '#9fd0ff' : '#ffe08a') : nxt ? `rgba(159,208,255,${0.5 + Math.sin(W.time * 16) * 0.5})` : 'rgba(0,0,0,0.5)';
      ctx.fillRect(-4, -4, 8, 8); ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 1; ctx.strokeRect(-4, -4, 8, 8); ctx.restore();
    }
    if (P.pauseWin === 'ready' && WD.pause && !G.save.meta.tipPause) text(ctx, '지금 공격 → ' + WD.pause.name, x, y - 16, 11, '#9fd0ff', 'center', 800);
  };

  const ohud = G.drawHUD;
  G.drawHUD = (ctx, W, g) => {
    if (W && W.type !== 'hub' && (g.mode === 'play' || g.mode === 'dying')) { ctx.save(); drawCombo(ctx, W); ctx.restore(); }
    ohud(ctx, W, g);
    if (!W || W.type === 'hub' || g.mode === 'result') return;
    ctx.save(); drawMini(ctx, W, g); ctx.restore();
    // 처음 몇 번 안내
    const m = G.save.data && G.save.data.meta, P = W.player;
    if (m && P && P.lastKey === 'pause' && !m.tipPause) { m.tipPause = 1; G.ui.toast(`<b>멈춤 콤보!</b> 2타 뒤 잠깐 쉬었다 공격하면 다른 마무리가 나갑니다`); }
  };
})();
