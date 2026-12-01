'use strict';
// ───────── 캐릭터 아트: 관절 리그 인물(주인공 · 인간형 적) · 짐승 · 곤충 · 덩어리 · 영 · 상인 ─────────
// 원점 = 발 아래(바닥 접점), 위쪽이 -y. 오른쪽을 보는 자세로 그리고 왼쪽은 좌우 반전.
(() => {
  const TAU = Math.PI * 2, OLC = '#1a0f14';
  const painter = o => {
    const fl = o.flash > 0 ? Math.min(1, o.flash / 0.1) : 0;
    if (o.dark) return c => G.mix(c, '#100b1e', 0.8);
    if (fl) return c => G.mix(c, '#ffffff', 0.5 + fl * 0.4);
    if (o.tint) return c => G.mix(c, o.tint[0], o.tint[1]);
    return c => c;
  };
  const lineP = (ctx, pts) => { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); };
  // 팔다리: 외곽선 → 본색 → 위쪽 하이라이트
  function limb(ctx, pts, w, col, ol) {
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    lineP(ctx, pts); ctx.strokeStyle = ol; ctx.lineWidth = w + 2; ctx.stroke();
    ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke();
    ctx.save(); ctx.translate(-w * 0.16, -w * 0.18); lineP(ctx, pts); ctx.strokeStyle = 'rgba(255,255,255,0.14)'; ctx.lineWidth = w * 0.38; ctx.stroke(); ctx.restore();
  }
  const fs = (ctx, fill, ol, lw = 1.6) => { ctx.fillStyle = fill; ctx.fill(); if (ol) { ctx.strokeStyle = ol; ctx.lineWidth = lw; ctx.stroke(); } };
  const metal = (ctx, x0, y0, x1, y1, c, base) => G.lg(ctx, x0, y0, x1, y1, [c(G.shade(base, 0.55)), c(base), c(G.shade(base, -0.35)), c(G.shade(base, 0.1))]);
  const cloth = (ctx, x0, x1, c, base) => G.lg(ctx, x0, 0, x1, 0, [c(G.shade(base, -0.28)), c(base), c(G.shade(base, 0.16))]);
  G.limb = limb;

  // ───── 무기 (손 위치에서 각도 a 방향으로)
  const W = {};
  W.sword = (ctx, c, ol, k = 1, glow) => {
    const L = 30 * k, w = 2.4 * k;
    ctx.fillStyle = c('#5a3a24'); ctx.fillRect(-6 * k, -1.4 * k, 7 * k, 2.8 * k);
    G.ell(ctx, -6.8 * k, 0, 2 * k, 2 * k, c('#d8b25a'), ol, 1.2);
    ctx.beginPath(); ctx.moveTo(2 * k, -w); ctx.lineTo(L - 5 * k, -w); ctx.lineTo(L, 0); ctx.lineTo(L - 5 * k, w); ctx.lineTo(2 * k, w); ctx.closePath();
    fs(ctx, G.lg(ctx, 0, -w, 0, w, [c('#ffffff'), c('#cfd9e4'), c('#7d8996')]), ol, 1.3);
    ctx.strokeStyle = c('rgba(90,105,120,0.8)'); ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(4 * k, 0); ctx.lineTo(L - 7 * k, 0); ctx.stroke();
    G.rrect(ctx, -0.5 * k, -5.2 * k, 3 * k, 10.4 * k, 1.2 * k); fs(ctx, G.lg(ctx, 0, -5 * k, 0, 5 * k, [c('#f6dc8a'), c('#b8872e')]), ol, 1.2);
    if (glow) G.glow(ctx, L * 0.6, 0, 16 * k, glow, 0.35);
  };
  W.greatsword = (ctx, c, ol) => {
    const L = 46, w = 4;
    ctx.fillStyle = c('#3a2418'); ctx.fillRect(-10, -1.8, 11, 3.6);
    G.ell(ctx, -11, 0, 2.6, 2.6, c('#c9963c'), ol, 1.2);
    ctx.beginPath(); ctx.moveTo(2, -w); ctx.lineTo(L - 9, -w - 0.6); ctx.lineTo(L, 0); ctx.lineTo(L - 9, w + 0.6); ctx.lineTo(2, w); ctx.closePath();
    fs(ctx, G.lg(ctx, 0, -w, 0, w, [c('#f4f6f8'), c('#b8c2cc'), c('#5e6670')]), ol, 1.4);
    ctx.fillStyle = c('#8a1c24'); ctx.fillRect(5, -1, L - 18, 2);
    ctx.strokeStyle = c('rgba(255,255,255,0.7)'); ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(5, -w + 1); ctx.lineTo(L - 10, -w + 0.6); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -8); ctx.quadraticCurveTo(3, -4, 2.6, 0); ctx.quadraticCurveTo(3, 4, 0, 8); ctx.lineTo(-2.2, 7); ctx.lineTo(-1, 0); ctx.lineTo(-2.2, -7); ctx.closePath();
    fs(ctx, G.lg(ctx, 0, -8, 0, 8, [c('#ffe39a'), c('#a8741e')]), ol, 1.2);
  };
  W.dagger = (ctx, c, ol, k = 1) => {
    ctx.fillStyle = c('#3a2a20'); ctx.fillRect(-4 * k, -1.2 * k, 5 * k, 2.4 * k);
    ctx.beginPath(); ctx.moveTo(1 * k, -2.2 * k); ctx.quadraticCurveTo(12 * k, -4 * k, 18 * k, 1 * k); ctx.quadraticCurveTo(10 * k, 0, 1 * k, 2 * k); ctx.closePath();
    fs(ctx, G.lg(ctx, 0, -3, 0, 2, [c('#e8eef2'), c('#7a8590')]), ol, 1.2);
    ctx.fillStyle = c('#8a6a3a'); ctx.fillRect(0, -3.4 * k, 1.8 * k, 6.8 * k);
  };
  W.spear = (ctx, c, ol, k = 1) => {
    ctx.strokeStyle = ol; ctx.lineWidth = 4 * k; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-14 * k, 0); ctx.lineTo(30 * k, 0); ctx.stroke();
    ctx.strokeStyle = c('#7a5634'); ctx.lineWidth = 2.2 * k; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(28 * k, -3.4 * k); ctx.lineTo(40 * k, 0); ctx.lineTo(28 * k, 3.4 * k); ctx.lineTo(30 * k, 0); ctx.closePath(); fs(ctx, G.lg(ctx, 0, -3, 0, 3, [c('#eef2f6'), c('#7a8590')]), ol, 1.2);
  };
  W.maul = (ctx, c, ol, k = 1) => {
    ctx.strokeStyle = ol; ctx.lineWidth = 5 * k; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-8 * k, 0); ctx.lineTo(26 * k, 0); ctx.stroke();
    ctx.strokeStyle = c('#5e4030'); ctx.lineWidth = 3 * k; ctx.stroke();
    G.rrect(ctx, 22 * k, -9 * k, 12 * k, 18 * k, 2.5 * k); fs(ctx, metal(ctx, 0, -9 * k, 0, 9 * k, c, '#8a929c'), ol, 1.5);
    ctx.fillStyle = c('#4a5058'); ctx.fillRect(22 * k, -2 * k, 12 * k, 4 * k);
  };
  W.bow = (ctx, c, ol, k = 1, draw = 0, gold) => {
    const R = 17 * k, pull = draw * 7 * k;
    ctx.lineCap = 'round';
    ctx.strokeStyle = c('rgba(240,230,210,0.9)'); ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(-2 * k, -R); ctx.lineTo(-2 * k - pull, 0); ctx.lineTo(-2 * k, R); ctx.stroke();
    const arc = () => { ctx.beginPath(); ctx.moveTo(-2 * k, -R); ctx.quadraticCurveTo(10 * k, -R * 0.75, 5 * k, -3 * k); ctx.quadraticCurveTo(7 * k, 0, 5 * k, 3 * k); ctx.quadraticCurveTo(10 * k, R * 0.75, -2 * k, R); };
    arc(); ctx.strokeStyle = ol; ctx.lineWidth = 4.2 * k; ctx.stroke(); ctx.strokeStyle = c(gold ? '#e8c15a' : '#7a4e2a'); ctx.lineWidth = 2.4 * k; ctx.stroke();
    ctx.strokeStyle = c(gold ? '#fff4c8' : '#a8784a'); ctx.lineWidth = 0.8; ctx.stroke();
    if (draw > 0.05) {
      ctx.strokeStyle = c('#c9b38a'); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-2 * k - pull, 0); ctx.lineTo(18 * k, 0); ctx.stroke();
      G.poly(ctx, [[18 * k, -2.2], [23 * k, 0], [18 * k, 2.2]], c('#dfe6ec'), ol, 1);
    }
  };
  W.staffOrb = (ctx, c, ol, k = 1, col = '#b18cff', t = 0) => {
    ctx.strokeStyle = ol; ctx.lineWidth = 4 * k; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-14 * k, 0); ctx.lineTo(26 * k, 0); ctx.stroke();
    ctx.strokeStyle = c('#4a3428'); ctx.lineWidth = 2.2 * k; ctx.stroke();
    ctx.strokeStyle = c('#c9a24e'); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(22 * k, -4 * k); ctx.quadraticCurveTo(27 * k, -7 * k, 31 * k, -3 * k); ctx.moveTo(22 * k, 4 * k); ctx.quadraticCurveTo(27 * k, 7 * k, 31 * k, 3 * k); ctx.stroke();
    G.glow(ctx, 30 * k, 0, 16 * k, col, 0.55 + Math.sin(t * 6) * 0.15);
    G.ell(ctx, 30 * k, 0, 4.2 * k, 4.2 * k, G.rg(ctx, 29 * k, -1.5 * k, 0, 4.5 * k, ['#ffffff', col, G.shade(col, -0.4)]), ol, 1.2);
  };
  W.scaleStaff = (ctx, c, ol, t, sw, gl) => { // 검은 말 탄 자: 저울 지팡이
    ctx.strokeStyle = ol; ctx.lineWidth = 4.2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(30, 0); ctx.stroke();
    ctx.strokeStyle = c('#2a2236'); ctx.lineWidth = 2.4; ctx.stroke();
    ctx.strokeStyle = c('#d4b45a'); ctx.lineWidth = 1; ctx.beginPath(); for (let x = -12; x < 26; x += 6) { ctx.moveTo(x, -1.6); ctx.lineTo(x + 2, 1.6); } ctx.stroke();
    ctx.save(); ctx.translate(31, 0); ctx.rotate(-Math.PI / 2 - (sw || 0) * 0.2);
    const tilt = Math.sin(t * 2.4) * 0.16;
    G.ell(ctx, 0, 0, 3.2, 3.2, c('#d4b45a'), ol, 1.2);
    ctx.rotate(tilt); ctx.strokeStyle = ol; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-13, 0); ctx.lineTo(13, 0); ctx.stroke();
    ctx.strokeStyle = c('#f2d27a'); ctx.lineWidth = 1.6; ctx.stroke();
    for (const sx of [-12, 12]) {
      ctx.save(); ctx.translate(sx, 0); ctx.rotate(-tilt);
      ctx.strokeStyle = c('rgba(242,210,122,0.9)'); ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-4.5, 9); ctx.moveTo(0, 0); ctx.lineTo(4.5, 9); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-6, 9); ctx.quadraticCurveTo(0, 14, 6, 9); ctx.closePath(); fs(ctx, c('#c9a24e'), ol, 1.1);
      ctx.restore();
    }
    ctx.restore();
    G.glow(ctx, 31, 0, 22, gl || '#b18cff', 0.5 + Math.sin(t * 5) * 0.12);
  };
  W.wand = (ctx, c, ol, t) => { // 청황색: 녹색 혼불 완드
    ctx.strokeStyle = ol; ctx.lineWidth = 3.6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(19, 0); ctx.stroke();
    ctx.strokeStyle = c('#d8d2c0'); ctx.lineWidth = 2; ctx.stroke();
    for (const x of [4, 10]) { ctx.fillStyle = c('#8a8576'); ctx.fillRect(x, -1.6, 1.4, 3.2); }
    G.ell(ctx, 21, 0, 3, 3.6, c('#ece6d2'), ol, 1.1);
    ctx.save(); ctx.translate(23, 0); ctx.rotate(Math.PI / 2);
    G.flame(ctx, 0, 0, 0.42, t, '#6ee7b7', 3); ctx.restore();
  };
  W.club = (ctx, c, ol, k = 1) => {
    ctx.beginPath(); ctx.moveTo(-6 * k, -1.6 * k); ctx.lineTo(18 * k, -4.5 * k); ctx.quadraticCurveTo(24 * k, 0, 18 * k, 4.5 * k); ctx.lineTo(-6 * k, 1.6 * k); ctx.closePath();
    fs(ctx, G.lg(ctx, 0, -4, 0, 4, [c('#8a6444'), c('#4a3020')]), ol, 1.3);
    ctx.fillStyle = c('#b9c2cc'); for (const x of [10, 15, 19]) { ctx.beginPath(); ctx.moveTo(x * k, -4 * k); ctx.lineTo((x + 1.5) * k, -7 * k); ctx.lineTo((x + 3) * k, -3.6 * k); ctx.fill(); }
  };
  W.chain = (ctx, c, ol, t, k = 1) => {
    ctx.strokeStyle = c('#9aa2ac'); ctx.lineWidth = 1.6;
    for (let i = 0; i < 7; i++) { const x = i * 5 * k, y = Math.sin(t * 6 + i) * 2.5 * (i / 7); ctx.beginPath(); ctx.ellipse(x, y, 3 * k, 1.8 * k, i % 2 ? 0 : 0.7, 0, TAU); ctx.stroke(); }
    G.ell(ctx, 36 * k, Math.sin(t * 6 + 7) * 2.5, 6 * k, 6 * k, metal(ctx, 30 * k, -6, 42 * k, 6, c, '#7d858e'), ol, 1.4);
    ctx.fillStyle = c('#c9d3dc'); for (let i = 0; i < 6; i++) { const a = i * TAU / 6, x = 36 * k + Math.cos(a) * 7 * k, y = Math.sin(t * 6 + 7) * 2.5 + Math.sin(a) * 7 * k; ctx.beginPath(); ctx.arc(x, y, 1.4 * k, 0, TAU); ctx.fill(); }
  };

  // ───── 머리
  const HEAD = {};
  const face = (ctx, x, y, c, ol, skin, back, eyes = 'normal', eyeCol) => {
    G.ell(ctx, x, y, 5.5, 6.4, G.lg(ctx, x - 5, y - 6, x + 5, y + 6, [c(G.shade(skin, 0.18)), c(skin), c(G.shade(skin, -0.3))]), ol, 1.4);
    if (back) return;
    ctx.fillStyle = c(G.shade(skin, -0.25)); ctx.beginPath(); ctx.moveTo(x + 5.2, y - 0.5); ctx.lineTo(x + 6.6, y + 1.8); ctx.lineTo(x + 5, y + 2.4); ctx.fill();
    if (eyes === 'glow') { G.glow(ctx, x + 3.4, y - 0.6, 7, eyeCol, 0.8); ctx.fillStyle = eyeCol; ctx.fillRect(x + 0.8, y - 1.3, 2, 1.3); ctx.fillRect(x + 4, y - 1.3, 1.8, 1.3); return; }
    if (eyes === 'none') return;
    ctx.fillStyle = c('#241418'); ctx.fillRect(x + 1, y - 1.6, 1.4, 1.8); ctx.fillRect(x + 4.1, y - 1.6, 1.3, 1.8);
    ctx.fillStyle = c('rgba(40,20,20,0.6)'); ctx.fillRect(x + 0.6, y - 3.2, 2.4, 0.8); ctx.fillRect(x + 3.8, y - 3.2, 2, 0.8);
    ctx.fillStyle = c('rgba(120,60,50,0.55)'); ctx.fillRect(x + 2.6, y + 3.4, 2.6, 0.8);
  };
  HEAD.hair = (ctx, x, y, c, ol, P, back) => {
    face(ctx, x, y, c, ol, P.skin, back);
    ctx.beginPath(); ctx.moveTo(x - 6, y + 2); ctx.quadraticCurveTo(x - 7.5, y - 8, x - 1, y - 8.2); ctx.quadraticCurveTo(x + 6, y - 9, x + 6.6, y - 2.5);
    if (back) { ctx.quadraticCurveTo(x + 6.5, y + 5, x + 2, y + 6); ctx.quadraticCurveTo(x - 4, y + 6, x - 6, y + 2); }
    else { ctx.quadraticCurveTo(x + 3.5, y - 5.6, x + 1, y - 4.6); ctx.quadraticCurveTo(x - 1.5, y - 2.5, x - 2.2, y + 1.5); ctx.quadraticCurveTo(x - 4, y + 3.5, x - 6, y + 2); }
    ctx.closePath(); fs(ctx, G.lg(ctx, x, y - 9, x, y + 4, [c(G.shade(P.hair, 0.25)), c(P.hair), c(G.shade(P.hair, -0.3))]), ol, 1.4);
    ctx.strokeStyle = c(G.shade(P.hair, 0.35)); ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(x - 4, y - 5); ctx.quadraticCurveTo(x, y - 8, x + 4, y - 6); ctx.stroke();
  };
  HEAD.pilgrim = (ctx, x, y, c, ol, P, back) => {
    HEAD.hair(ctx, x, y, c, ol, P, back);
    ctx.fillStyle = c(P.accent); ctx.beginPath(); ctx.moveTo(x - 6.4, y - 3.2); ctx.quadraticCurveTo(x, y - 6.4, x + 6.6, y - 3.6); ctx.lineTo(x + 6.6, y - 2.2); ctx.quadraticCurveTo(x, y - 4.8, x - 6.4, y - 1.8); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = c(P.accent); ctx.lineWidth = 1.6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - 6, y - 2.6); ctx.quadraticCurveTo(x - 10, y - 1, x - 12, y + 3.5); ctx.stroke();
  };
  HEAD.laurel = (ctx, x, y, c, ol, P, back, t) => {
    HEAD.hair(ctx, x, y, c, ol, P, back);
    for (let i = 0; i < 7; i++) {
      const a = Math.PI + 0.2 + i * 0.47, lx = x + Math.cos(a) * 6.2, ly = y - 3 + Math.sin(a) * 3.2;
      ctx.save(); ctx.translate(lx, ly); ctx.rotate(a + Math.PI / 2 + 0.6); ctx.beginPath(); ctx.ellipse(0, 0, 2.6, 1.2, 0, 0, TAU);
      fs(ctx, c(i % 2 ? '#e8c15a' : '#c99a3a'), ol, 0.8); ctx.restore();
    }
  };
  HEAD.greathelm = (ctx, x, y, c, ol, P, back, t) => {
    ctx.beginPath(); ctx.moveTo(x - 6.4, y + 5.6); ctx.lineTo(x - 6.8, y - 3); ctx.quadraticCurveTo(x - 6, y - 9.4, x, y - 9.6); ctx.quadraticCurveTo(x + 6.6, y - 9.4, x + 7, y - 3); ctx.lineTo(x + 6.6, y + 5.6); ctx.quadraticCurveTo(x, y + 7.4, x - 6.4, y + 5.6); ctx.closePath();
    fs(ctx, metal(ctx, x - 7, y - 9, x + 7, y + 6, c, '#a8b2bc'), ol, 1.4);
    if (!back) {
      ctx.fillStyle = c('#15101a'); ctx.fillRect(x - 1, y - 2.4, 8, 2); ctx.fillRect(x + 2.4, y - 0.4, 2, 5);
      ctx.fillStyle = c(P.trim); ctx.fillRect(x - 6.6, y - 4.4, 13.4, 1.2);
    }
    ctx.strokeStyle = c('rgba(255,255,255,0.5)'); ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(x - 4, y - 7); ctx.quadraticCurveTo(x - 5.4, y - 2, x - 4.8, y + 3); ctx.stroke();
    const fl = Math.sin(t * 7) * 1.5;
    ctx.beginPath(); ctx.moveTo(x - 1, y - 9.4); ctx.quadraticCurveTo(x - 8 + fl, y - 18, x - 18 + fl, y - 12); ctx.quadraticCurveTo(x - 12 + fl * 0.5, y - 12, x - 9, y - 7); ctx.quadraticCurveTo(x - 6, y - 9, x - 1, y - 9.4);
    fs(ctx, G.lg(ctx, x, y - 16, x - 16, y - 8, [c('#e0434b'), c('#7a121a')]), ol, 1.2);
  };
  const hood = (ctx, x, y, c, ol, col, back, deep) => {
    ctx.beginPath(); ctx.moveTo(x - 8, y + 7); ctx.quadraticCurveTo(x - 9.5, y - 6, x - 2, y - 10.5); ctx.quadraticCurveTo(x + 4, y - 12.5, x + 6.4, y - 8.5);
    ctx.quadraticCurveTo(x + 9, y - 3, x + 7.6, y + 6.8); ctx.quadraticCurveTo(x, y + 9.5, x - 8, y + 7); ctx.closePath();
    fs(ctx, G.lg(ctx, x - 8, y - 10, x + 8, y + 7, [c(G.shade(col, 0.2)), c(col), c(G.shade(col, -0.4))]), ol, 1.4);
    if (!back) {
      ctx.beginPath(); ctx.moveTo(x - 0.5, y + 6.8); ctx.quadraticCurveTo(x - 1.6, y - 4, x + 3.4, y - 6.6); ctx.quadraticCurveTo(x + 7.6, y - 4.5, x + 7.2, y + 6); ctx.closePath();
      ctx.fillStyle = deep ? 'rgba(8,4,10,0.95)' : c('rgba(20,10,16,0.55)'); ctx.fill();
    } else { ctx.strokeStyle = c(G.shade(col, -0.35)); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x - 1, y - 9); ctx.quadraticCurveTo(x - 3, y, x - 1, y + 7); ctx.stroke(); }
  };
  HEAD.hoodMage = (ctx, x, y, c, ol, P, back, t) => {
    if (!back) face(ctx, x + 1, y + 1, c, ol, P.skin, false);
    hood(ctx, x, y, c, ol, P.cloak, back, false);
    if (!back) { ctx.fillStyle = c(G.shade(P.skin, -0.1)); ctx.beginPath(); ctx.ellipse(x + 3.6, y + 2, 3.2, 4, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#1a1018'; ctx.fillRect(x + 2, y + 0.4, 1.3, 1.6); ctx.fillRect(x + 4.8, y + 0.4, 1.2, 1.6); G.glow(ctx, x + 4, y + 1, 6, P.accent, 0.35); }
    ctx.strokeStyle = c(P.trim); ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(x - 7.4, y + 6.4); ctx.quadraticCurveTo(x - 8.8, y - 5.6, x - 2, y - 9.8); ctx.stroke();
  };
  HEAD.hoodPale = (ctx, x, y, c, ol, P, back, t) => {
    hood(ctx, x, y, c, ol, P.cloak, back, !back);
    if (!back) {
      ctx.beginPath(); ctx.moveTo(x + 1.4, y - 3.6); ctx.quadraticCurveTo(x + 6.8, y - 4.4, x + 6.4, y + 1); ctx.quadraticCurveTo(x + 5.6, y + 5.6, x + 3, y + 5.4); ctx.quadraticCurveTo(x + 0.4, y + 3, x + 1.4, y - 3.6);
      fs(ctx, G.lg(ctx, x, y - 4, x, y + 5, [c('#f4f0e4'), c('#bdb6a2')]), ol, 1);
      ctx.fillStyle = '#0b0a0c'; ctx.beginPath(); ctx.ellipse(x + 2.8, y - 0.6, 1.1, 1.5, 0, 0, TAU); ctx.ellipse(x + 5.2, y - 0.6, 1, 1.5, 0, 0, TAU); ctx.fill();
      G.glow(ctx, x + 4, y - 0.6, 5, P.accent, 0.7); ctx.fillStyle = P.accent; ctx.fillRect(x + 2.4, y - 0.9, 0.8, 0.8); ctx.fillRect(x + 4.8, y - 0.9, 0.8, 0.8);
    }
  };
  // 적 머리
  HEAD.mHood = (ctx, x, y, c, ol, P, back, t, e) => { hood(ctx, x, y, c, ol, P.cloth, back, true); if (!back) { const g = P.eye; G.glow(ctx, x + 4, y + 0.5, 7, g, 0.9); ctx.fillStyle = g; ctx.fillRect(x + 1.6, y - 0.1, 1.8, 1.2); ctx.fillRect(x + 4.6, y - 0.1, 1.6, 1.2); } };
  HEAD.mHelm = (ctx, x, y, c, ol, P, back, t) => {
    face(ctx, x, y + 0.6, c, ol, P.skin, back, 'normal');
    ctx.beginPath(); ctx.moveTo(x - 6.8, y + 1); ctx.quadraticCurveTo(x - 7, y - 9.6, x, y - 9.8); ctx.quadraticCurveTo(x + 7, y - 9.6, x + 6.9, y - 1.2); ctx.lineTo(x + 6.9, y - 2.6); ctx.lineTo(x - 6.8, y - 2.6); ctx.closePath();
    ctx.beginPath(); ctx.moveTo(x - 6.8, y + 2); ctx.quadraticCurveTo(x - 7.2, y - 9.6, x, y - 9.8); ctx.quadraticCurveTo(x + 7.2, y - 9.6, x + 7, y - 2); ctx.lineTo(x - 0.5, y - 2.4); ctx.lineTo(x - 2, y + 4); ctx.closePath();
    fs(ctx, metal(ctx, x - 7, y - 10, x + 7, y + 2, c, '#9aa4ae'), ol, 1.3);
    if (!back) { ctx.fillStyle = c('#8a949e'); ctx.fillRect(x + 3.8, y - 3, 1.6, 6); }
    ctx.fillStyle = c(P.accent2); ctx.fillRect(x - 6.6, y - 3.4, 13.4, 1.3);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(x - 4, y - 7.6); ctx.quadraticCurveTo(x - 5.6, y - 4.6, x - 5.2, y - 3.4); ctx.stroke();
  };
  HEAD.mMitre = (ctx, x, y, c, ol, P, back, t) => {
    face(ctx, x, y, c, ol, P.skin, back);
    if (!back) { ctx.beginPath(); ctx.moveTo(x - 1, y + 2.5); ctx.quadraticCurveTo(x + 3, y + 12, x + 6.6, y + 3); ctx.quadraticCurveTo(x + 3, y + 5, x - 1, y + 2.5); fs(ctx, c('#d8d0c0'), ol, 1); }
    ctx.beginPath(); ctx.moveTo(x - 6, y - 4); ctx.lineTo(x - 5, y - 15); ctx.quadraticCurveTo(x, y - 21, x + 5.4, y - 15); ctx.lineTo(x + 6.4, y - 4); ctx.closePath();
    fs(ctx, G.lg(ctx, x - 6, 0, x + 6, 0, [c(G.shade(P.cloth, -0.2)), c(G.shade(P.cloth, 0.25))]), ol, 1.3);
    ctx.fillStyle = c('#e2b04a'); ctx.fillRect(x - 6, y - 6, 12.4, 1.8); ctx.fillRect(x - 0.6, y - 18, 1.8, 12.4);
  };
  HEAD.mCrown = (ctx, x, y, c, ol, P, back, t) => {
    face(ctx, x, y, c, ol, P.skin, back);
    if (!back) { ctx.fillStyle = c(G.shade(P.skin, -0.12)); ctx.beginPath(); ctx.ellipse(x + 1.5, y + 4.6, 5, 2.6, 0, 0, Math.PI); ctx.fill(); }
    G.poly(ctx, [[x - 6, y - 4], [x - 6.4, y - 11], [x - 3, y - 7.6], [x, y - 12.4], [x + 3, y - 7.6], [x + 6.4, y - 11], [x + 6, y - 4]], G.lg(ctx, 0, y - 12, 0, y - 4, [c('#fff0a0'), c('#c9962c')]), ol, 1.2);
    G.ell(ctx, x, y - 5.6, 1.2, 1.2, c('#e0473f'), null);
  };
  HEAD.mBald = (ctx, x, y, c, ol, P, back, t) => {
    face(ctx, x, y, c, ol, P.skin, back);
    if (!back) { ctx.fillStyle = c('rgba(60,20,20,0.6)'); ctx.fillRect(x + 0.4, y - 2.8, 6, 1.2); }
    ctx.strokeStyle = c('rgba(255,255,255,0.3)'); ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(x - 1, y - 2, 4.6, -2.6, -1.4); ctx.stroke();
  };
  HEAD.mRagged = (ctx, x, y, c, ol, P, back, t) => {
    face(ctx, x, y, c, ol, G.mix(P.skin, '#8a9a7a', 0.35), back, 'glow', P.eye);
    ctx.beginPath(); ctx.moveTo(x - 6, y + 3); ctx.lineTo(x - 7, y - 6); ctx.quadraticCurveTo(x - 1, y - 11, x + 6, y - 5); ctx.lineTo(x + 4, y - 4); ctx.lineTo(x + 2, y - 6.4); ctx.lineTo(x, y - 4.6); ctx.lineTo(x - 2.4, y - 6.4); ctx.lineTo(x - 4.4, y - 1); ctx.closePath();
    fs(ctx, c('#4a4038'), ol, 1.1);
  };
  HEAD.mBlind = (ctx, x, y, c, ol, P, back, t) => {
    HEAD.hair(ctx, x, y, c, ol, { skin: P.skin, hair: '#5a4030' }, back);
    ctx.fillStyle = c('#e9e0cc'); ctx.fillRect(x - 6.2, y - 2.8, 13.2, 3.4); ctx.strokeStyle = ol; ctx.lineWidth = 0.9; ctx.strokeRect(x - 6.2, y - 2.8, 13.2, 3.4);
    ctx.strokeStyle = c('#e9e0cc'); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x - 6, y - 1); ctx.quadraticCurveTo(x - 10, y + 1, x - 11, y + 5); ctx.stroke();
  };
  HEAD.mHalo = (ctx, x, y, c, ol, P, back, t) => {
    face(ctx, x, y, c, ol, '#b8b4c2', back, 'glow', '#ff4a5a');
    HEAD.hair(ctx, x, y, c, ol, { skin: '#b8b4c2', hair: '#2a2632' }, true);
    if (!back) { face(ctx, x, y, c, ol, '#b8b4c2', false, 'glow', '#ff4a5a'); ctx.beginPath(); ctx.moveTo(x - 6, y + 2); ctx.quadraticCurveTo(x - 7.5, y - 8, x - 1, y - 8.2); ctx.quadraticCurveTo(x + 6, y - 9, x + 6.6, y - 2.5); ctx.quadraticCurveTo(x + 2, y - 5, x - 2.2, y + 1.5); ctx.closePath(); fs(ctx, c('#2a2632'), ol, 1.2); }
    ctx.save(); ctx.translate(x, y - 12 + Math.sin(t * 2) * 1); ctx.rotate(0.25);
    ctx.strokeStyle = c('#4a4438'); ctx.lineWidth = 3.2; ctx.beginPath(); ctx.ellipse(0, 0, 7.5, 2.4, 0, 0.3, TAU - 0.9); ctx.stroke();
    ctx.strokeStyle = c('#a89a5a'); ctx.lineWidth = 1.4; ctx.stroke(); ctx.restore();
  };
  HEAD.mHorns = (ctx, x, y, c, ol, P, back, t) => {
    face(ctx, x, y, c, ol, P.skin, back, 'glow', P.eye);
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x + s * 3 - 1, y - 5); ctx.quadraticCurveTo(x + s * 12, y - 8, x + s * 10, y - 17); ctx.quadraticCurveTo(x + s * 8, y - 10, x + s * 1.5 - 1, y - 6.5); ctx.closePath(); fs(ctx, G.lg(ctx, 0, y - 17, 0, y - 5, [c('#f0e6cc'), c('#7a6a4a')]), ol, 1.1); }
  };
  HEAD.mChain = (ctx, x, y, c, ol, P, back, t) => {
    HEAD.mBald(ctx, x, y, c, ol, P, back, t);
    if (!back) { ctx.fillStyle = c('#2a2026'); ctx.beginPath(); ctx.moveTo(x - 1, y + 2.4); ctx.quadraticCurveTo(x + 3, y + 8, x + 6.4, y + 2.4); ctx.quadraticCurveTo(x + 3, y + 4, x - 1, y + 2.4); ctx.fill(); }
  };

  // ───── 인물 리그
  // F: { P 팔레트, head, body('tunic'|'plate'|'robe'|'tatter'|'mail'|'rich'|'rags'), cape, weapon, twoHand, bulk, skirt }
  function figure(ctx, o, F) {
    const c = painter(o), ol = o.dark ? '#b8a1ff' : OLC, P = F.P;
    const t = o.t || 0, mv = Math.min(1, o.move || 0), sw = o.swing || 0, atk = !!o.atk;
    const aim = o.aim || 0, fr = Math.cos(aim) >= 0 ? 1 : -1, back = Math.sin(aim) < -0.5;
    const la = fr > 0 ? aim : Math.PI - aim;
    const bulk = F.bulk || 1, s = (o.scale || 1);
    ctx.save(); ctx.translate(o.x, o.y - (o.z || 0)); ctx.scale(s * fr, s);
    if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
    if (o.squash) ctx.scale(1 + o.squash * 0.5, 1 - o.squash * 0.6);
    if (o.down) { ctx.rotate(-o.down * 1.45); ctx.translate(o.down * 6, 0); }
    const ph = t * 10.5, bob = Math.abs(Math.sin(ph)) * 2.4 * mv, breath = Math.sin(t * 2.3) * 0.5 * (1 - mv);
    const lean = mv * 0.11 + (o.dash ? 0.4 : 0) + (o.lean || 0);
    const hipY = -24, hipW = 4.2 * bulk;
    const stance = atk ? 0.25 : 0;
    // 다리
    const legDraw = side => {
      const p2 = ph + (side > 0 ? 0 : Math.PI);
      const swg = Math.sin(p2) * 0.6 * mv + side * stance * 0.5, lift = Math.max(0, Math.cos(p2)) * mv;
      const th = 12.5, sh = 12.5, hx = side * hipW * 0.55;
      const a1 = Math.PI / 2 - swg, kx = hx + Math.cos(a1) * th, ky = hipY + Math.sin(a1) * th;
      const a2 = a1 + lift * 0.95, fx = kx + Math.cos(a2) * sh, fy = Math.min(0, ky + Math.sin(a2) * sh - lift * 1.5);
      const lw = (F.body === 'plate' ? 5.2 : 4.4) * bulk;
      limb(ctx, [[hx, hipY], [kx, ky]], lw, c(P.pants), ol);
      limb(ctx, [[kx, ky], [fx, fy - 1]], lw * 0.92, c(P.boots), ol);
      if (F.body === 'plate') { ctx.save(); ctx.translate(kx, ky); G.ell(ctx, 0.6, 0, 2.6, 2.4, metal(ctx, -2, -2, 2, 2, c, '#b9c2cc'), ol, 1); ctx.restore(); }
      ctx.beginPath(); ctx.moveTo(fx - 2.6 * bulk, fy - 3); ctx.lineTo(fx + 3.6 * bulk, fy - 2.4); ctx.quadraticCurveTo(fx + 5.6 * bulk, fy - 1, fx + 5 * bulk, fy + 0.6); ctx.lineTo(fx - 2.8 * bulk, fy + 0.6); ctx.closePath();
      fs(ctx, c(G.shade(P.boots, -0.15)), ol, 1.3);
    };
    // 망토
    const cape = (front) => {
      if (!F.cape) return;
      const fl = Math.sin(t * 4.2) * 1.6 - mv * 6 - (o.dash ? 9 : 0), fl2 = Math.sin(t * 5.6 + 1) * 1.4;
      ctx.beginPath(); ctx.moveTo(-7 * bulk, -47); ctx.quadraticCurveTo(-12 * bulk + fl * 0.4, -30, -14 * bulk + fl, -6 + fl2);
      ctx.lineTo(-8 * bulk + fl * 0.9, -3.6); ctx.lineTo(-2 + fl * 0.7, -6 + fl2 * 0.6); ctx.lineTo(3 + fl * 0.5, -3.8); ctx.quadraticCurveTo(7 * bulk, -26, 6 * bulk, -47); ctx.closePath();
      fs(ctx, G.lg(ctx, -14, -40, 6, -6, [c(G.shade(P.cloak, 0.12)), c(P.cloak), c(P.cloak2)]), ol, 1.5);
      ctx.strokeStyle = c(G.shade(P.cloak2, -0.25)); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-4, -44); ctx.quadraticCurveTo(-7 + fl * 0.5, -24, -8 + fl * 0.8, -6); ctx.moveTo(1, -44); ctx.quadraticCurveTo(0 + fl * 0.4, -24, -1 + fl * 0.6, -7); ctx.stroke();
      ctx.strokeStyle = c(P.trim); ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(-14 * bulk + fl, -6 + fl2); ctx.lineTo(-8 * bulk + fl * 0.9, -3.6); ctx.lineTo(-2 + fl * 0.7, -6 + fl2 * 0.6); ctx.lineTo(3 + fl * 0.5, -3.8); ctx.stroke();
    };
    // 몸통
    const torso = () => {
      const B = F.body, w = bulk, robe = B === 'robe' || B === 'tatter' || B === 'rich', hem = robe ? -3.5 : -14;
      const legSw = Math.sin(ph) * 2.2 * mv;
      // 치마/로브 자락
      ctx.beginPath(); ctx.moveTo(-6.8 * w, -31); ctx.lineTo((robe ? -10 : -8.2) * w - legSw * 0.3, hem);
      if (B === 'tatter') [[-6, hem + 3], [-3, hem - 1.5], [0, hem + 2.6], [3, hem - 1.5], [6, hem + 3]].forEach(p => ctx.lineTo(p[0] * w + legSw * 0.2, p[1]));
      else { ctx.quadraticCurveTo(0 + legSw * 0.4, hem + 2.4, (robe ? 10 : 8.2) * w + legSw * 0.3, hem); }
      ctx.lineTo((robe ? 10 : 8.2) * w + legSw * 0.3, hem); ctx.lineTo(6.8 * w, -31); ctx.closePath();
      const skirtC = B === 'plate' ? P.cloak : P.tunic2;
      fs(ctx, cloth(ctx, -10 * w, 10 * w, c, skirtC), ol, 1.5);
      if (robe) { ctx.strokeStyle = c(G.shade(skirtC, -0.3)); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-3 * w, -28); ctx.lineTo(-5 * w - legSw * 0.2, hem + 1); ctx.moveTo(3 * w, -28); ctx.lineTo(4 * w + legSw * 0.2, hem + 1); ctx.stroke(); }
      ctx.strokeStyle = c(P.trim); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo((robe ? -10 : -8.2) * w - legSw * 0.3 + 0.6, hem - 1.2); ctx.quadraticCurveTo(legSw * 0.4, hem + 1.2, (robe ? 10 : 8.2) * w + legSw * 0.3 - 0.6, hem - 1.2); ctx.stroke();
      // 상체
      ctx.beginPath(); ctx.moveTo(-8.5 * w, -47); ctx.quadraticCurveTo(-10.4 * w, -38, -6.8 * w, -30); ctx.lineTo(6.8 * w, -30); ctx.quadraticCurveTo(10.6 * w, -38, 8.6 * w, -47); ctx.quadraticCurveTo(0, -50.5, -8.5 * w, -47); ctx.closePath();
      fs(ctx, cloth(ctx, -10 * w, 10 * w, c, P.tunic), ol, 1.5);
      if (B === 'plate') {
        ctx.beginPath(); ctx.moveTo(-7.8 * w, -46); ctx.quadraticCurveTo(-9.6 * w, -38, -6.4 * w, -31); ctx.lineTo(6.4 * w, -31); ctx.quadraticCurveTo(9.8 * w, -38, 7.8 * w, -46); ctx.quadraticCurveTo(0, -49, -7.8 * w, -46); ctx.closePath();
        fs(ctx, metal(ctx, -8, -48, 8, -30, c, '#b9c2cc'), ol, 1.3);
        ctx.strokeStyle = c('rgba(70,80,92,0.8)'); ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(0.6, -47); ctx.lineTo(0.6, -31); ctx.moveTo(-6, -37); ctx.quadraticCurveTo(0, -34, 6.6, -37); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-5, -45); ctx.quadraticCurveTo(-7, -40, -5, -34); ctx.stroke();
        for (let i = 0; i < 2; i++) { G.rrect(ctx, -7 * w, -30 + i * 4.4, 14 * w, 4.6, 1.2); fs(ctx, metal(ctx, 0, -30 + i * 4.4, 0, -25 + i * 4.4, c, '#a8b2bc'), ol, 1); }
      } else if (B === 'mail') {
        ctx.fillStyle = c(G.shade(P.tunic, -0.2)); for (let yy = -45; yy < -32; yy += 2.6) for (let xx = -6; xx < 7; xx += 2.6) { ctx.beginPath(); ctx.arc(xx + (yy % 5.2 ? 1.3 : 0), yy, 0.8, 0, TAU); ctx.fill(); }
        ctx.beginPath(); ctx.moveTo(-4 * w, -47); ctx.lineTo(4 * w, -47); ctx.lineTo(4.6 * w, -20); ctx.lineTo(0, -17); ctx.lineTo(-4.6 * w, -20); ctx.closePath(); fs(ctx, cloth(ctx, -5, 5, c, P.accent2), ol, 1.2);
        ctx.fillStyle = c(P.trim); ctx.fillRect(-1, -42, 2, 8); ctx.fillRect(-3, -39, 6, 2);
      } else if (B === 'robe' || B === 'rich') {
        ctx.strokeStyle = c(P.trim); ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(-3.6 * w, -48); ctx.lineTo(0.5, -36); ctx.lineTo(4.6 * w, -48); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0.5, -36); ctx.lineTo(0.5, -4); ctx.stroke();
        if (B === 'rich') { for (const [x, y] of [[-3, -40], [3.6, -40], [0.5, -26], [0.5, -16]]) G.ell(ctx, x * w, y, 1.4, 1.4, c('#ffd84a'), ol, 0.8); }
        if (P.rune) { G.glow(ctx, 0.5, -38, 9, P.accent, 0.4); ctx.fillStyle = c(P.accent); ctx.beginPath(); ctx.moveTo(0.5, -42); ctx.lineTo(2.6, -38); ctx.lineTo(0.5, -34); ctx.lineTo(-1.6, -38); ctx.closePath(); ctx.fill(); }
      } else if (B === 'tatter') {
        ctx.strokeStyle = c(P.trim); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-6, -46); ctx.lineTo(0.5, -36); ctx.lineTo(6.6, -46); ctx.stroke();
        G.ell(ctx, 0.5, -38, 2.4, 2.8, c('#ece6d2'), ol, 1); ctx.fillStyle = '#1a1416'; ctx.fillRect(-0.4, -39, 0.9, 1.2); ctx.fillRect(1.2, -39, 0.9, 1.2);
      } else if (B === 'rags') {
        ctx.strokeStyle = c(G.shade(P.tunic, -0.35)); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-6, -44); ctx.lineTo(-2, -36); ctx.moveTo(4, -45); ctx.lineTo(6, -38); ctx.stroke();
      } else {
        ctx.strokeStyle = c(G.shade(P.tunic, -0.32)); ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(-2.4, -46); ctx.lineTo(0.5, -41); ctx.lineTo(3.6, -46); ctx.stroke();
        ctx.strokeStyle = ol; ctx.lineWidth = 3.6; ctx.beginPath(); ctx.moveTo(-7 * w, -46); ctx.lineTo(6 * w, -31); ctx.stroke();
        ctx.strokeStyle = c(P.leather); ctx.lineWidth = 2.2; ctx.stroke();
        ctx.fillStyle = c(P.trim); ctx.fillRect(-1.2, -40, 2, 2);
      }
      if (F.chains) { ctx.strokeStyle = c('#8a929c'); ctx.lineWidth = 1.4; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.ellipse(-7 * w + i * 1.7 * w, -46 + i * 1.8, 1.4, 0.9, 0.6, 0, TAU); ctx.stroke(); } }
      // 허리띠
      G.rrect(ctx, -7.2 * w, -32, 14.4 * w, 3.6, 1); fs(ctx, c(P.leather), ol, 1.1);
      G.rrect(ctx, -1.4, -32.6, 3.6, 4.8, 0.8); fs(ctx, G.lg(ctx, 0, -33, 0, -28, [c('#ffe9a0'), c('#b8872e')]), ol, 0.9);
      if (F.pouch) { G.rrect(ctx, -6.6 * w, -30, 4, 5, 1.2); fs(ctx, c(G.shade(P.leather, 0.1)), ol, 1); }
      // 어깨 보호대
      if (B === 'plate') for (const sx of [-1, 1]) {
        ctx.save(); ctx.translate(sx * 8 * w, -46); ctx.rotate(sx * 0.35);
        ctx.beginPath(); ctx.ellipse(0, 0, 5.4 * w, 4.2, 0, Math.PI, 0); ctx.lineTo(5.4 * w, 1.6); ctx.quadraticCurveTo(0, 3.2, -5.4 * w, 1.6); ctx.closePath();
        fs(ctx, metal(ctx, -5, -4, 5, 3, c, '#c4ccd4'), ol, 1.2);
        ctx.strokeStyle = c(P.trim); ctx.lineWidth = 0.9; ctx.beginPath(); ctx.ellipse(0, 0.5, 4.4 * w, 2.6, 0, Math.PI, 0); ctx.stroke();
        ctx.restore();
      }
      if (F.quiver && !back) { ctx.save(); ctx.translate(-6, -44); ctx.rotate(-0.5); G.rrect(ctx, -2.6, -6, 5.2, 16, 1.5); fs(ctx, c('#7a5a3a'), ol, 1.1); ctx.fillStyle = c('#f2ece0'); for (const xx of [-1.6, 0, 1.6]) { ctx.beginPath(); ctx.moveTo(xx - 1, -6); ctx.lineTo(xx, -10); ctx.lineTo(xx + 1, -6); ctx.fill(); } ctx.restore(); }
    };
    // 팔
    const shoulder = { x: 7.2 * bulk, y: -45 }, bshoulder = { x: -6.6 * bulk, y: -45 };
    const armW = (F.body === 'plate' ? 4.4 : 3.8) * bulk;
    const restA = F.rest !== undefined ? F.rest : 1.15;
    // 무기 팔 각도
    let wa = atk || F.alwaysAim ? la + sw : restA + Math.sin(t * 2.3) * 0.04 + Math.sin(ph) * 0.12 * mv;
    if (F.weaponAim === 'staff' && !atk) wa = -1.15 + Math.sin(t * 2) * 0.05;
    const armA = atk || F.alwaysAim ? la + sw * 0.8 : (F.weaponAim === 'staff' ? 0.9 : restA - 0.15);
    const upper = 8.6, fore = 8.2;
    const elbow = { x: shoulder.x + Math.cos(armA + 0.45) * upper, y: shoulder.y + Math.sin(armA + 0.45) * upper };
    const hand = { x: elbow.x + Math.cos(armA - 0.15) * fore, y: elbow.y + Math.sin(armA - 0.15) * fore };
    if (F.weaponAim === 'staff' && !atk) { hand.x = shoulder.x + 6; hand.y = shoulder.y + 12; elbow.x = shoulder.x + 4; elbow.y = shoulder.y + 7; }
    const backArmSwing = -Math.sin(ph) * 0.55 * mv;
    const drawBackArm = () => {
      if (F.twoHand && atk) return;
      const a = Math.PI / 2 + 0.25 + backArmSwing, ex = bshoulder.x + Math.cos(a) * upper, ey = bshoulder.y + Math.sin(a) * upper, hx = ex + Math.cos(a - 0.3) * fore, hy = ey + Math.sin(a - 0.3) * fore;
      limb(ctx, [[bshoulder.x, bshoulder.y], [ex, ey], [hx, hy]], armW, c(G.shade(F.sleeve || P.tunic, -0.15)), ol);
      G.ell(ctx, hx, hy, 2.4 * bulk, 2.4 * bulk, c(F.glove || P.skin), ol, 1.1);
    };
    const drawWeapon = () => {
      if (!F.weapon) return;
      ctx.save(); ctx.translate(hand.x, hand.y); ctx.rotate(wa);
      const k = F.wk || 1;
      if (F.weapon === 'sword') W.sword(ctx, c, ol, k, o.wglow);
      else if (F.weapon === 'greatsword') W.greatsword(ctx, c, ol);
      else if (F.weapon === 'dagger') W.dagger(ctx, c, ol, k);
      else if (F.weapon === 'spear') W.spear(ctx, c, ol, k);
      else if (F.weapon === 'maul') W.maul(ctx, c, ol, k);
      else if (F.weapon === 'club') W.club(ctx, c, ol, k);
      else if (F.weapon === 'chain') W.chain(ctx, c, ol, t, k);
      else if (F.weapon === 'bow') W.bow(ctx, c, ol, k, o.draw || 0, F.goldBow);
      else if (F.weapon === 'staffOrb') W.staffOrb(ctx, c, ol, k, P.eye || P.accent, t);
      else if (F.weapon === 'scaleStaff') W.scaleStaff(ctx, c, ol, t, sw, P.accent);
      else if (F.weapon === 'wand') W.wand(ctx, c, ol, t);
      else if (W[F.weapon]) W[F.weapon](ctx, c, ol, t, P, o);
      ctx.restore();
    };
    const drawFrontArm = () => {
      limb(ctx, [[shoulder.x, shoulder.y], [elbow.x, elbow.y], [hand.x, hand.y]], armW, c(F.sleeve || P.tunic), ol);
      if (F.body === 'plate') { G.ell(ctx, elbow.x, elbow.y, 2.6, 2.4, metal(ctx, elbow.x - 2, elbow.y - 2, elbow.x + 2, elbow.y + 2, c, '#b9c2cc'), ol, 1); }
      if (F.vambrace) { ctx.save(); ctx.translate((elbow.x + hand.x) / 2, (elbow.y + hand.y) / 2); ctx.rotate(Math.atan2(hand.y - elbow.y, hand.x - elbow.x)); G.rrect(ctx, -3, -2.6 * bulk, 6, 5.2 * bulk, 1.2); fs(ctx, c(F.vambrace), ol, 1); ctx.restore(); }
      if (F.twoHand && atk) { const h2 = { x: hand.x - Math.cos(wa) * 6, y: hand.y - Math.sin(wa) * 6 }; limb(ctx, [[bshoulder.x + 3, bshoulder.y + 1], [h2.x - 2, h2.y + 2], [h2.x, h2.y]], armW, c(G.shade(F.sleeve || P.tunic, -0.1)), ol); G.ell(ctx, h2.x, h2.y, 2.6 * bulk, 2.6 * bulk, c(F.glove || P.skin), ol, 1.1); }
      G.ell(ctx, hand.x, hand.y, 2.6 * bulk, 2.6 * bulk, c(F.glove || P.skin), ol, 1.1);
    };
    const headX = 0.8, headY = -56.5 + breath * 0.6;
    const drawHead = () => { ctx.save(); if (F.headScale) { ctx.translate(headX, headY); ctx.scale(F.headScale, F.headScale); ctx.translate(-headX, -headY); } HEAD[F.head](ctx, headX, headY, c, ol, P, back, t, o); ctx.restore(); };
    // ─ 그리기 순서
    if (F.wings) F.wings(ctx, c, ol, t, back);
    ctx.save(); ctx.translate(0, -bob); ctx.translate(0, hipY); ctx.rotate(lean); ctx.translate(0, -hipY);
    if (!back) cape();
    drawBackArm();
    if (back) drawWeapon();
    ctx.restore();
    legDraw(-1); legDraw(1);
    ctx.save(); ctx.translate(0, -bob); ctx.translate(0, hipY); ctx.rotate(lean); ctx.translate(0, -hipY);
    ctx.save(); ctx.translate(0, hipY); ctx.scale(1, 1 + breath * 0.012); ctx.translate(0, -hipY);
    torso();
    ctx.restore();
    if (back) { drawHead(); cape(); if (F.quiver) { ctx.save(); ctx.translate(-2, -44); ctx.rotate(-0.4); G.rrect(ctx, -3, -6, 6, 17, 1.5); fs(ctx, c('#7a5a3a'), ol, 1.1); ctx.restore(); } drawFrontArm(); }
    else { drawHead(); drawWeapon(); drawFrontArm(); }
    ctx.restore();
    ctx.restore();
    return { hand, wa };
  }
  G.figure = figure; G.HEAD = HEAD; G.WEAP = W; G.painter = painter; G.fillStroke = fs; G.metalG = metal;

  // ───── 주인공 (직업별)
  const HP = {
    base: { skin: '#e9c3a0', hair: '#4a2e1c', cloak: '#2b4472', cloak2: '#16254a', trim: '#c9a24e', tunic: '#d9cbaa', tunic2: '#9c8a64', leather: '#6b4428', pants: '#3b3846', boots: '#4a3020', accent: '#5b8cff' },
    white: { skin: '#f0d2b2', hair: '#e2c27a', cloak: '#f0ebe0', cloak2: '#b0a896', trim: '#e2b04a', tunic: '#f6f1e6', tunic2: '#d2c6a8', leather: '#8a6a44', pants: '#c9c0ae', boots: '#7a5a3a', accent: '#ffe08a' },
    red: { skin: '#d9a684', hair: '#2a1a16', cloak: '#a3242e', cloak2: '#4e0c14', trim: '#d6a048', tunic: '#6e1a22', tunic2: '#4a1016', leather: '#3e2418', pants: '#2e2830', boots: '#59606a', accent: '#ff8a6a' },
    black: { skin: '#e2c0a2', hair: '#151018', cloak: '#2e2648', cloak2: '#110d1e', trim: '#b18cff', tunic: '#332a50', tunic2: '#221b38', leather: '#2a2030', pants: '#1e1a28', boots: '#18141e', accent: '#c4a4ff', rune: true },
    pale: { skin: '#d8d6c8', hair: '#cfd8d0', cloak: '#7e988a', cloak2: '#3e5248', trim: '#6ee7b7', tunic: '#93ab9c', tunic2: '#5e7568', leather: '#3e4640', pants: '#343c36', boots: '#262c28', accent: '#8ff0c8' },
  };
  G.HERO_PAL = HP;
  const HF = {
    base: { P: HP.base, head: 'pilgrim', body: 'tunic', cape: true, weapon: 'sword', vambrace: '#6b4428', pouch: true, glove: '#5a3a24' },
    white: { P: HP.white, head: 'laurel', body: 'tunic', cape: true, weapon: 'bow', alwaysAim: true, goldBow: true, quiver: true, vambrace: '#8a6a44', glove: '#8a6a44' },
    red: { P: HP.red, head: 'greathelm', body: 'plate', cape: true, weapon: 'greatsword', twoHand: true, rest: 1.35, bulk: 1.12, glove: '#59606a', sleeve: '#59606a' },
    black: { P: HP.black, head: 'hoodMage', body: 'robe', cape: true, weapon: 'scaleStaff', weaponAim: 'staff', sleeve: '#2e2648', glove: '#e2c0a2' },
    pale: { P: HP.pale, head: 'hoodPale', body: 'tatter', cape: true, weapon: 'wand', alwaysAim: true, sleeve: '#7e988a', glove: '#cfcab8' },
  };
  G.drawHero = (ctx, o) => {
    const F = HF[o.cls] || HF.base;
    if (o.cls === 'white') o.draw = o.atk ? Math.max(0, 1 - (o.atkT || 0) * 6) : 0;
    if (!o.dark && !o.alpha && o.aura !== false) G.glow(ctx, o.x, o.y - (o.z || 0) - 34 * (o.scale || 1), 46 * (o.scale || 1), F.P.accent, 0.08);
    return figure(ctx, o, F);
  };

  // ───── 일반 적
  const MOB_F = {};
  const mobFig = (e) => {
    const L = e.look, key = L.t + '|' + L.hat + '|' + L.c;
    let F = MOB_F[key]; if (F) return F;
    const c = L.c, a = L.a;
    const P = { skin: '#d8b090', hair: '#3a2a20', cloak: G.shade(a, -0.1), cloak2: G.shade(a, -0.45), trim: G.shade(c, 0.35), tunic: c, tunic2: G.shade(c, -0.22), leather: G.shade(a, -0.3), pants: G.shade(a, -0.35), boots: G.shade(a, -0.55), accent: c, accent2: a, cloth: G.mix(a, c, 0.3), eye: '#ff5a4a' };
    const hatMap = { hood: 'mHood', helm: 'mHelm', mitre: 'mMitre', crown: 'mCrown', chain: 'mChain', none: 'mRagged', blind: 'mBlind', halo: 'mHalo', horns: 'mHorns' };
    F = { P, head: hatMap[L.hat] || 'mRagged', body: 'rags', cape: false, weapon: 'dagger', rest: 0.9 };
    if (L.hat === 'hood') { F.body = 'robe'; P.eye = G.shade(c, 0.4); }
    if (L.hat === 'helm') { F.body = 'mail'; P.tunic = '#6e747e'; }
    if (L.hat === 'mitre') { F.body = 'robe'; P.cloth = c; }
    if (L.hat === 'crown') { F.body = 'rich'; P.trim = '#ffd84a'; }
    if (L.hat === 'halo') { F.body = 'robe'; F.wings = darkWings; }
    if (L.t === 'grunt') { F.weapon = L.hat === 'helm' ? 'spear' : L.hat === 'none' ? 'club' : 'dagger'; }
    if (L.t === 'archer') { F.weapon = 'bow'; F.alwaysAim = true; }
    if (L.t === 'caster') { F.weapon = 'staffOrb'; F.weaponAim = 'staff'; P.eye = G.shade(c, 0.45); }
    if (L.t === 'tank') { F.weapon = L.hat === 'chain' ? 'chain' : 'maul'; F.bulk = 1.45; F.body = L.hat === 'helm' ? 'plate' : L.hat === 'crown' ? 'rich' : F.body; F.headScale = 0.9; F.chains = L.hat === 'chain'; F.wk = 1.15; F.rest = 1.0; }
    MOB_F[key] = F; return F;
  };
  function darkWings(ctx, c, ol, t, back) {
    const f = Math.sin(t * 3) * 0.12;
    for (const s of [-1, 1]) {
      ctx.save(); ctx.translate(s * 3, -44); ctx.rotate(s * (0.3 + f)); ctx.scale(s, 1);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(14, -14, 24, -8); ctx.lineTo(20, -3); ctx.lineTo(22, 2); ctx.lineTo(16, 3); ctx.lineTo(17, 8); ctx.lineTo(10, 7); ctx.quadraticCurveTo(4, 6, 0, 0);
      fs(ctx, G.lg(ctx, 0, -10, 20, 8, [c('#4a4458'), c('#1e1a28')]), ol, 1.2); ctx.restore();
    }
  }
  const mobScale = e => (e.ai === 'tank' ? 1.0 : 0.94) * (e.elite ? 1.18 : 1);
  G.drawMob = (ctx, e) => {
    const L = e.look, t = e.anim || 0;
    if (L.t === 'charger' || (L.t === 'tank' && L.hat === 'horns' && e.ai !== 'tank')) return beast(ctx, e);
    if (L.t === 'swarm') return insect(ctx, e);
    if (L.t === 'bomber') return blob(ctx, e);
    const F = mobFig(e);
    const wind = e.windup > 0 && e.state !== 'move', strike = e.strikeT > 0;
    const o = { x: e.x, y: e.y, z: e.z, t, aim: e.face, move: e.moving ? 0.85 : 0, flash: e.flash, scale: mobScale(e) * (e.ai === 'tank' ? 1.12 : 1), squash: e.squash, tint: e.tint, alpha: e.alpha, down: e.down, lean: e.flash > 0 ? -0.32 : 0 };
    if (F.weapon === 'bow') { o.atk = true; o.swing = 0; o.draw = wind ? 1 : 0; }
    else if (wind) { o.atk = true; o.swing = -1.7; o.lean = -0.12; }
    else if (strike) { o.atk = true; o.swing = 1.2 - (0.2 - e.strikeT) * 6; o.lean = 0.15; }
    if (L.t === 'caster' && wind) { o.atk = true; o.swing = -0.9; }
    figure(ctx, o, F);
    if (wind && L.t === 'caster') G.glow(ctx, e.x + Math.cos(e.face) * 24, e.y - 50, 30, F.P.eye, 0.6 + Math.sin(t * 20) * 0.2);
  };

  // 짐승 (돌진형 황소)
  function beast(ctx, e) {
    const L = e.look, c = painter(e), ol = OLC, t = e.anim || 0, fr = Math.cos(e.face) >= 0 ? 1 : -1;
    const wind = e.state === 'windup', dash = e.state === 'dash', mv = e.moving || dash ? 1 : 0;
    const s = (e.r / 19) * 1.05;
    ctx.save(); ctx.translate(e.x, e.y - (e.z || 0)); ctx.scale(s * fr, s);
    if (e.alpha !== undefined) ctx.globalAlpha *= e.alpha;
    if (e.squash) ctx.scale(1 + e.squash * 0.4, 1 - e.squash * 0.5);
    if (e.down) { ctx.rotate(-e.down * 0.5); }
    const sp = dash ? 22 : 12, ph = t * sp, bob = Math.abs(Math.sin(ph)) * 2 * mv;
    const body = c(L.c), dk = c(G.shade(L.c, -0.38)), hi = c(G.shade(L.c, 0.25));
    const legP = (x, p, front) => { const a = Math.sin(ph + p) * 0.55 * mv, kx = x + Math.sin(a) * 6, ky = -12; limb(ctx, [[x, -20 - bob], [kx, ky], [kx + Math.sin(a * 1.4) * 5, -1.5]], 5, front ? body : dk, ol); G.ell(ctx, kx + Math.sin(a * 1.4) * 5, -1, 3, 2, c('#2a2020'), ol, 1); };
    legP(-14, Math.PI, false); legP(12, 0, false);
    ctx.save(); ctx.translate(0, -bob); if (wind) ctx.rotate(0.12);
    // 꼬리
    ctx.strokeStyle = ol; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-20, -30); ctx.quadraticCurveTo(-28, -26 + Math.sin(t * 6) * 3, -27, -16); ctx.stroke(); ctx.strokeStyle = dk; ctx.lineWidth = 1.6; ctx.stroke();
    // 몸
    ctx.beginPath(); ctx.moveTo(-21, -30); ctx.quadraticCurveTo(-22, -42, -8, -42); ctx.quadraticCurveTo(6, -48, 16, -40); ctx.quadraticCurveTo(22, -32, 18, -22); ctx.quadraticCurveTo(0, -17, -18, -21); ctx.quadraticCurveTo(-23, -24, -21, -30); ctx.closePath();
    fs(ctx, G.lg(ctx, 0, -46, 0, -18, [hi, body, dk]), ol, 1.6);
    ctx.strokeStyle = c(G.shade(L.c, -0.25)); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-6, -40); ctx.quadraticCurveTo(-4, -30, -8, -22); ctx.moveTo(6, -44); ctx.quadraticCurveTo(10, -34, 8, -24); ctx.stroke();
    ctx.fillStyle = c(G.shade(L.a, 0)); ctx.beginPath(); ctx.moveTo(4, -45); ctx.quadraticCurveTo(14, -48, 18, -40); ctx.quadraticCurveTo(12, -40, 6, -38); ctx.closePath(); ctx.fill();
    // 머리
    ctx.save(); ctx.translate(18, -34 + (wind ? 6 : 0)); ctx.rotate(wind ? 0.35 : dash ? 0.25 : Math.sin(t * 2) * 0.05);
    ctx.beginPath(); ctx.moveTo(-4, -8); ctx.quadraticCurveTo(8, -10, 12, -2); ctx.quadraticCurveTo(14, 6, 9, 8); ctx.quadraticCurveTo(2, 9, -3, 5); ctx.closePath();
    fs(ctx, G.lg(ctx, 0, -10, 0, 8, [hi, body, dk]), ol, 1.5);
    G.ell(ctx, 10, 5, 4.2, 3.2, c(G.shade(L.c, 0.35)), ol, 1.1);
    ctx.fillStyle = '#1a0e0e'; ctx.fillRect(11.5, 4, 1.2, 1.2);
    const eyeC = wind || dash ? '#ff3a2a' : '#ffb04a'; G.glow(ctx, 5, -3, 6, eyeC, 0.8); ctx.fillStyle = eyeC; ctx.fillRect(4, -4, 2.6, 1.6);
    for (const hs of [0, 1]) { ctx.beginPath(); ctx.moveTo(-1 + hs * 3, -7); ctx.quadraticCurveTo(-6 + hs * 4, -18, 6 + hs * 4, -20 + hs * 2); ctx.quadraticCurveTo(-1 + hs * 4, -14, 2 + hs * 3, -6); ctx.closePath(); fs(ctx, G.lg(ctx, 0, -20, 0, -6, [c('#f4ead2'), c('#8a7a5a')]), ol, 1.1); }
    ctx.restore();
    ctx.restore();
    legP(-10, 0, true); legP(15, Math.PI, true);
    ctx.restore();
  }
  // 곤충 (황충 · 나방 · 좀)
  function insect(ctx, e) {
    const L = e.look, c = painter(e), ol = OLC, t = e.anim || 0, fr = Math.cos(e.face) >= 0 ? 1 : -1;
    const hov = 18 + Math.sin(t * 7) * 3, s = e.r / 11 * 1.25;
    ctx.save(); ctx.translate(e.x, e.y - hov - (e.z || 0)); ctx.scale(s * fr, s);
    if (e.alpha !== undefined) ctx.globalAlpha *= e.alpha;
    if (e.squash) ctx.scale(1 + e.squash * 0.5, 1 - e.squash * 0.5);
    const flap = Math.sin(t * 38), body = c(L.c), dk = c(G.shade(L.a, -0.2));
    const wing = (side) => { ctx.save(); ctx.translate(-1, -6); ctx.scale(1, side > 0 ? flap : -flap * 0.7); ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-6, -16, -16, -12); ctx.quadraticCurveTo(-12, -4, 0, 0); ctx.globalAlpha *= 0.75; fs(ctx, G.lg(ctx, -16, -14, 0, 0, [c(G.shade(L.c, 0.5)), c(G.rgba(L.a, 0.6))]), c(G.shade(L.a, -0.3)), 1); ctx.restore(); };
    wing(-1);
    ctx.beginPath(); ctx.ellipse(-6, -4, 7, 3.6, -0.2, 0, TAU); fs(ctx, G.lg(ctx, 0, -8, 0, 0, [c(G.shade(L.a, 0.1)), dk]), ol, 1.2);
    ctx.strokeStyle = c(G.shade(L.a, -0.4)); ctx.lineWidth = 0.8; for (const x of [-9, -6, -3]) { ctx.beginPath(); ctx.moveTo(x, -7); ctx.lineTo(x - 0.6, -1); ctx.stroke(); }
    G.ell(ctx, 2, -5, 4.6, 4, G.lg(ctx, 0, -9, 0, -1, [c(G.shade(L.c, 0.3)), body]), ol, 1.2);
    G.ell(ctx, 7, -6, 3.4, 3.2, body, ol, 1.2);
    const eyeC = e.state === 'windup' ? '#ff3a2a' : '#ffcf6a'; G.glow(ctx, 8.6, -6.6, 5, eyeC, 0.8); ctx.fillStyle = eyeC; ctx.beginPath(); ctx.arc(8.6, -6.8, 1.2, 0, TAU); ctx.fill();
    ctx.strokeStyle = ol; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(8, -9); ctx.quadraticCurveTo(10, -15, 14, -15); ctx.moveTo(6.6, -9); ctx.quadraticCurveTo(7, -14, 10, -16); ctx.stroke();
    for (const x of [-1, 2, 5]) { ctx.beginPath(); ctx.moveTo(x, -2); ctx.lineTo(x + 1.4, 2 + Math.sin(t * 20 + x) * 0.8); ctx.stroke(); }
    wing(1);
    ctx.restore();
  }
  // 덩어리 (걸림돌 · 물방울 · 포도주)
  function blob(ctx, e) {
    const L = e.look, c = painter(e), ol = OLC, t = e.anim || 0, fuse = e.state === 'fuse';
    const s = e.r / 15, pulse = fuse ? 1 + Math.abs(Math.sin(t * 22)) * 0.12 : 1, hop = e.moving ? Math.abs(Math.sin(t * 9)) * 5 : 0;
    ctx.save(); ctx.translate(e.x, e.y - hop - (e.z || 0)); ctx.scale(s * pulse, s * pulse * (1 - (e.moving ? Math.sin(t * 18) * 0.04 : 0)));
    if (e.alpha !== undefined) ctx.globalAlpha *= e.alpha;
    if (e.squash) ctx.scale(1 + e.squash * 0.5, 1 - e.squash * 0.5);
    const glowC = fuse ? '#ffb020' : L.c;
    if (L.hat === 'rock') {
      ctx.beginPath(); ctx.moveTo(-13, -2); ctx.lineTo(-15, -12); ctx.lineTo(-8, -22); ctx.lineTo(3, -24); ctx.lineTo(13, -17); ctx.lineTo(14, -6); ctx.lineTo(8, 0); ctx.lineTo(-6, 1); ctx.closePath();
      fs(ctx, G.lg(ctx, -10, -24, 10, 0, [c(G.shade(L.c, 0.25)), c(L.c), c(G.shade(L.c, -0.45))]), ol, 1.5);
      ctx.fillStyle = c(G.shade(L.c, 0.32)); ctx.beginPath(); ctx.moveTo(-8, -22); ctx.lineTo(3, -24); ctx.lineTo(13, -17); ctx.lineTo(2, -18); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = fuse ? '#ffd27a' : '#ff8a3a'; ctx.lineWidth = fuse ? 2 : 1.3; ctx.beginPath(); ctx.moveTo(-9, -6); ctx.lineTo(-3, -12); ctx.lineTo(1, -8); ctx.lineTo(7, -14); ctx.moveTo(-3, -12); ctx.lineTo(-4, -18); ctx.stroke();
      G.glow(ctx, 0, -10, fuse ? 30 : 16, glowC, fuse ? 0.8 : 0.35);
    } else {
      const wob = Math.sin(t * 6) * 1.2;
      ctx.beginPath(); ctx.moveTo(0, -26 - wob); ctx.bezierCurveTo(6, -18, 15, -12, 14, -4); ctx.quadraticCurveTo(12, 1, 0, 1); ctx.quadraticCurveTo(-12, 1, -14, -4); ctx.bezierCurveTo(-15, -12, -6, -18, 0, -26 - wob); ctx.closePath();
      ctx.globalAlpha *= 0.92; fs(ctx, G.rg(ctx, -4, -12, 1, 18, [c(G.shade(L.c, 0.55)), c(L.c), c(G.shade(L.a, -0.2))]), ol, 1.5);
      ctx.fillStyle = c(G.shade(L.a, -0.25)); ctx.globalAlpha = 0.7; ctx.beginPath(); ctx.ellipse(0, -8, 6, 6, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
      G.glow(ctx, 0, -8, fuse ? 28 : 10, glowC, fuse ? 0.9 : 0.4);
      ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.beginPath(); ctx.ellipse(-5, -15, 2, 3.4, 0.4, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
  G.drawBeast = beast;

  // ───── 소환된 영 (청황색 말의 영)
  G.drawSpirit = (ctx, s) => {
    const t = s.anim || 0, fr = Math.cos(s.face || 0) >= 0 ? 1 : -1, hov = 14 + Math.sin(t * 4) * 3, a = Math.min(1, (s.life || 1) * 2);
    ctx.save(); ctx.translate(s.x, s.y - hov); ctx.scale(fr, 1); ctx.globalAlpha *= 0.85 * a;
    ctx.globalCompositeOperation = 'lighter';
    G.glow(ctx, 0, -8, 30, s.gold ? '#ffe08a' : '#6ee7b7', 0.5);
    ctx.globalCompositeOperation = 'source-over';
    if (s.gold) { ctx.strokeStyle = 'rgba(255,230,150,0.9)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(4, -28, 7, 2.4, 0, 0, G.TAU); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(10, -18); ctx.quadraticCurveTo(14, -6, 8, 0); ctx.quadraticCurveTo(-4, 6 + Math.sin(t * 7) * 3, -22, 2 + Math.sin(t * 6) * 4);
    ctx.quadraticCurveTo(-10, -2, -6, -8); ctx.quadraticCurveTo(-6, -18, 2, -22); ctx.closePath();
    ctx.fillStyle = G.lg(ctx, -20, 0, 12, -20, s.gold ? ['rgba(255,214,120,0)', 'rgba(255,230,160,0.8)', 'rgba(255,250,230,0.95)'] : ['rgba(110,231,183,0)', 'rgba(150,245,210,0.75)', 'rgba(230,255,245,0.95)']); ctx.fill();
    ctx.beginPath(); ctx.moveTo(6, -20); ctx.quadraticCurveTo(15, -22, 17, -14); ctx.lineTo(13, -12); ctx.quadraticCurveTo(10, -15, 6, -14); ctx.closePath(); ctx.fillStyle = 'rgba(220,255,240,0.95)'; ctx.fill();
    ctx.fillStyle = '#0d3a2a'; ctx.fillRect(11, -17, 2, 1.6);
    ctx.strokeStyle = 'rgba(200,255,235,0.6)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(4, -21); ctx.quadraticCurveTo(-4, -26 + Math.sin(t * 8) * 2, -12, -20); ctx.stroke();
    ctx.restore();
  };

  // ───── 상인
  G.drawMerchant = (ctx, n, t) => {
    const ol = OLC, c = x => x;
    ctx.save(); ctx.translate(n.x, n.y);
    // 짐 꾸러미
    G.rrect(ctx, -22, -64, 26, 40, 5); fs(ctx, G.lg(ctx, -22, 0, 4, 0, ['#5a3a24', '#8a5a34']), ol, 1.6);
    for (const [x, y, w, h, col] of [[-26, -74, 14, 12, '#7a2a2a'], [-14, -78, 16, 14, '#2a4a6a'], [-24, -88, 20, 10, '#6a5a2a']]) { G.rrect(ctx, x, y, w, h, 2.5); fs(ctx, G.lg(ctx, 0, y, 0, y + h, [G.shade(col, 0.25), col]), ol, 1.3); }
    ctx.strokeStyle = '#3a2418'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-22, -50); ctx.lineTo(4, -54); ctx.moveTo(-22, -36); ctx.lineTo(4, -40); ctx.stroke();
    ctx.strokeStyle = ol; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-6, -90); ctx.lineTo(-6, -104); ctx.lineTo(10, -104); ctx.stroke();
    ctx.strokeStyle = '#7a5634'; ctx.lineWidth = 1.6; ctx.stroke();
    const lx = 10, ly = -100 + Math.sin(t * 2) * 1.5;
    G.rrect(ctx, lx - 4, ly, 8, 11, 2); fs(ctx, '#3a2a1a', ol, 1.2); ctx.fillStyle = '#ffd27a'; ctx.fillRect(lx - 2.6, ly + 2, 5.2, 7);
    G.glow(ctx, lx, ly + 5, 40, '#ffb04a', 0.55);
    ctx.restore();
    figure(ctx, { x: n.x + 4, y: n.y, t, aim: 0.5, move: 0, scale: 1.08 }, { P: { skin: '#d8a888', hair: '#5a5050', cloak: '#5a3a5a', cloak2: '#2a1a2a', trim: '#e2b04a', tunic: '#7a4a6a', tunic2: '#4a2a40', leather: '#3a2418', pants: '#3a3040', boots: '#2a2020', cloth: '#6a4a3a', accent: '#ffd27a', eye: '#ffd27a' }, head: 'mHood', body: 'robe', cape: false, weapon: null, rest: 1.2 });
    ctx.save(); ctx.translate(n.x + 4, n.y - 61); G.ell(ctx, 4, 0.6, 1.2, 1.2, '#ffd27a', null); G.ell(ctx, 7, 0.6, 1.2, 1.2, '#ffd27a', null); ctx.restore();
  };

  // ───── 기도의 제단 (계 8:4 향연)
  G.drawAltar = (ctx, a, t) => {
    const ol = OLC;
    ctx.save(); ctx.translate(a.x, a.y);
    G.rrect(ctx, -46, -30, 92, 30, 4); fs(ctx, G.lg(ctx, 0, -30, 0, 0, ['#8a7a6a', '#4a4038']), ol, 1.8);
    G.rrect(ctx, -52, -40, 104, 12, 3); fs(ctx, G.lg(ctx, 0, -40, 0, -28, ['#b8a690', '#6a5e50']), ol, 1.6);
    ctx.strokeStyle = '#c9a24e'; ctx.lineWidth = 1.4; ctx.strokeRect(-38, -24, 76, 18);
    ctx.fillStyle = '#c9a24e'; ctx.beginPath(); ctx.moveTo(-4, -22); ctx.lineTo(4, -22); ctx.lineTo(2, -8); ctx.lineTo(-2, -8); ctx.closePath(); ctx.fill();
    // 금향로
    ctx.beginPath(); ctx.moveTo(-12, -52); ctx.quadraticCurveTo(-12, -40, 0, -40); ctx.quadraticCurveTo(12, -40, 12, -52); ctx.closePath(); fs(ctx, G.lg(ctx, -12, 0, 12, 0, ['#ffe9a0', '#c9962c', '#8a5a1a']), ol, 1.4);
    G.ell(ctx, 0, -52, 12, 3, '#3a2010', ol, 1.2);
    if (!a.used) {
      G.glow(ctx, 0, -54, 40, '#ffb04a', 0.6);
      for (let i = 0; i < 6; i++) { const k = ((t * 0.35 + i / 6) % 1), x = Math.sin(t * 1.4 + i * 2.1) * 10 * k, y = -54 - k * 90; ctx.globalAlpha = (1 - k) * 0.35; ctx.fillStyle = '#e8e0f0'; ctx.beginPath(); ctx.arc(x, y, 4 + k * 12, 0, TAU); ctx.fill(); }
      ctx.globalAlpha = 1;
    }
    for (const x of [-40, 40]) { G.rrect(ctx, x - 3, -56, 6, 16, 1.2); fs(ctx, '#efe2c4', ol, 1.1); if (!a.used) G.flame(ctx, x, -56, 0.32, t, '#ffb04a', x); }
    ctx.restore();
  };
})();
