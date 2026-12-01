'use strict';
// ───────── 캐릭터 아트 v2: 관절 리그 · 셀 음영 · 망토 · 표정 (하데스풍 비율 + 귀여움 유지) ─────────
const INK2 = '#120b14';
const HERO_PAL = {
  base: { skin: '#f3d2b3', hair: '#6b4226', cloth: '#ece4d2', cloth2: '#b9ab90', pants: '#5a4a3a', cape: '#3d5a9e', cape2: '#22356a', trim: '#d9b45a', boots: '#4a3424', eye: '#3a5fb0' },
  white: { skin: '#f6d9bd', hair: '#f0d48a', cloth: '#f7f3e8', cloth2: '#c9c0aa', pants: '#d8cfb8', cape: '#eae3cf', cape2: '#b3a888', trim: '#e6c25a', boots: '#7a5a34', eye: '#2f8fd8' },
  red: { skin: '#eec7a4', hair: '#3b1f1f', cloth: '#b8322c', cloth2: '#6e1a17', pants: '#3a2a26', cape: '#8a1c1c', cape2: '#4a0c0c', trim: '#d9a441', boots: '#3a2a22', eye: '#c0392b', armor: '#b5bec8' },
  black: { skin: '#e8cbb0', hair: '#1d1a22', cloth: '#2f2a46', cloth2: '#16131f', pants: '#1d1a26', cape: '#272240', cape2: '#110e1c', trim: '#b18cff', boots: '#1d1a22', eye: '#b18cff' },
  pale: { skin: '#dfe6da', hair: '#dfe8df', cloth: '#9dbd96', cloth2: '#56704f', pants: '#3c4a3c', cape: '#5d7a62', cape2: '#2e4232', trim: '#6ee7b7', boots: '#3c4a3c', eye: '#3fd6a0' },
};
const lgx = (ctx, x0, x1, c0, c1) => { const g = ctx.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, c0); g.addColorStop(1, c1); return g; };
const lgy = (ctx, y0, y1, c0, c1) => { const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, c0); g.addColorStop(1, c1); return g; };
const limb = (ctx, x0, y0, x1, y1, w, c, ol) => {
  ctx.lineCap = 'round'; ctx.strokeStyle = ol; ctx.lineWidth = w + 3; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  ctx.strokeStyle = c; ctx.lineWidth = w; ctx.stroke(); ctx.lineCap = 'butt';
};
const fillStroke = (ctx, fill, ol, lw = 2.5) => { ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = ol; ctx.lineWidth = lw; ctx.stroke(); };

// ── 무기
function heroWeapon2(ctx, id, hx, hy, ang, P, col, ol, t, swing) {
  ctx.save(); ctx.translate(hx, hy);
  if (id === 'black') { // 저울 지팡이
    ctx.rotate(Math.max(-0.4, Math.min(0.4, ang * 0.2)));
    limb(ctx, 0, 10, 0, -40, 3, col('#c9a227'), ol);
    ctx.fillStyle = col('#c9a227'); ctx.beginPath(); ctx.moveTo(-5, -40); ctx.lineTo(0, -50); ctx.lineTo(5, -40); ctx.closePath(); ctx.fill(); ctx.strokeStyle = ol; ctx.lineWidth = 2; ctx.stroke();
    const tilt = Math.sin(t * 2.5) * 0.15 + swing * 0.3;
    ctx.save(); ctx.translate(0, -38); ctx.rotate(tilt);
    limb(ctx, -18, 0, 18, 0, 2.5, col('#ffd166'), ol);
    for (const sx of [-16, 16]) {
      ctx.save(); ctx.translate(sx, 0); ctx.rotate(-tilt);
      ctx.strokeStyle = col('#e8d39a'); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-6, 13); ctx.moveTo(0, 0); ctx.lineTo(6, 13); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(0, 14, 8, 3.5, 0, 0, Math.PI); fillStroke(ctx, col('#c9a227'), ol, 2);
      ctx.restore();
    }
    ctx.restore();
    G.glow(ctx, 0, -44, 18, P.trim, 0.85); G.ell(ctx, 0, -44, 4, 4, '#f4eaff', null);
    ctx.restore(); return;
  }
  ctx.rotate(ang);
  if (id === 'base' || id === 'red') {
    const big = id === 'red', L = big ? 60 : 40, W = big ? 6.5 : 3.8;
    limb(ctx, -9, 0, 2, 0, big ? 5 : 4, col('#5b3a22'), ol);
    G.ell(ctx, -11, 0, 3.2, 3.2, col(P.trim), ol, 1.5);
    ctx.beginPath(); ctx.moveTo(4, -W); ctx.lineTo(L - 9, -W * 0.85); ctx.lineTo(L, 0); ctx.lineTo(L - 9, W * 0.85); ctx.lineTo(4, W); ctx.closePath();
    fillStroke(ctx, lgy(ctx, -W, W, col(big ? '#eef2f6' : '#f6f9fc'), col(big ? '#8d97a3' : '#9fb0c2')), ol, 2.2);
    ctx.strokeStyle = col(big ? '#e0413a' : '#cfe0f0'); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(7, 0); ctx.lineTo(L - 12, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(1, -(W + 7)); ctx.quadraticCurveTo(5, 0, 1, W + 7); ctx.lineTo(5, W + 7); ctx.quadraticCurveTo(9, 0, 5, -(W + 7)); ctx.closePath(); fillStroke(ctx, col(P.trim), ol, 1.8);
    if (Math.abs(swing) > 0.05) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35; ctx.fillStyle = big ? '#ff8a6a' : '#bfe0ff'; ctx.fillRect(4, -W, L - 6, W * 2); ctx.restore(); }
  } else if (id === 'white') {
    const pull = Math.abs(swing) > 0 ? 7 : 0;
    ctx.strokeStyle = ol; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-2, -22); ctx.quadraticCurveTo(12, -12, 4, 0); ctx.quadraticCurveTo(12, 12, -2, 22); ctx.stroke();
    ctx.strokeStyle = col('#8a5a2c'); ctx.lineWidth = 3.4; ctx.stroke();
    G.ell(ctx, -2, -22, 2.4, 2.4, col(P.trim), ol, 1.2); G.ell(ctx, -2, 22, 2.4, 2.4, col(P.trim), ol, 1.2);
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(-2, -22); ctx.lineTo(-pull, 0); ctx.lineTo(-2, 22); ctx.stroke();
    limb(ctx, -pull, 0, 24, 0, 1.6, col('#f4e3b5'), ol);
    ctx.beginPath(); ctx.moveTo(24, -3.5); ctx.lineTo(31, 0); ctx.lineTo(24, 3.5); ctx.closePath(); fillStroke(ctx, col(P.trim), ol, 1.4);
    ctx.fillStyle = col('#f7f3e8'); ctx.beginPath(); ctx.moveTo(-pull - 2, 0); ctx.lineTo(-pull + 4, -4); ctx.lineTo(-pull + 6, 0); ctx.lineTo(-pull + 4, 4); ctx.closePath(); ctx.fill();
  } else if (id === 'pale') {
    limb(ctx, -4, 0, 24, 0, 3.4, col('#ece6d2'), ol);
    for (const k of [6, 13, 20]) { ctx.strokeStyle = col('#b9b19a'); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(k, -2); ctx.lineTo(k, 2); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(24, 0); ctx.lineTo(29, -6); ctx.lineTo(34, 0); ctx.lineTo(29, 6); ctx.closePath(); fillStroke(ctx, col(P.trim), ol, 2);
    G.glow(ctx, 29, 0, 20 + Math.sin(t * 6) * 3, P.trim, 0.75);
    for (let i = 0; i < 3; i++) { const a = t * 3 + i * 2.1; G.ell(ctx, 29 + Math.cos(a) * 11, Math.sin(a) * 11, 1.6, 1.6, '#d8fff0', null); }
  }
  ctx.restore();
}

// ── 머리장식 (앞)
function heroHead2(ctx, id, P, col, ol, back, dk, hy) {
  const hr = 13.5;
  ctx.beginPath(); ctx.ellipse(-1.5, hy - 1, hr + 1.6, hr + 1.2, 0, 0, G.TAU); fillStroke(ctx, col(P.hair), ol); // 뒷머리
  if (id === 'black' || id === 'pale') { // 두건
    const hc = id === 'black' ? P.cape : P.cape;
    ctx.beginPath(); ctx.moveTo(-18, hy + 9); ctx.quadraticCurveTo(-21, hy - 16, -2, hy - 21); ctx.quadraticCurveTo(id === 'black' ? 16 : 12, hy - 30, id === 'black' ? 19 : 14, hy - 17);
    ctx.quadraticCurveTo(20, hy - 4, 18, hy + 9); ctx.closePath(); fillStroke(ctx, lgx(ctx, -18, 18, col(G.shade(hc, 0.15)), col(P.cape2)), ol);
  }
  if (!back) {
    ctx.beginPath(); ctx.ellipse(0, hy, hr, hr - 0.5, 0, 0, G.TAU); fillStroke(ctx, lgx(ctx, -hr, hr, col(P.skin), col(G.shade(P.skin, -0.14))), ol);
    if (id === 'black' || id === 'pale') { ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.beginPath(); ctx.ellipse(0, hy - 8, hr, 6, 0, Math.PI, 0); ctx.fill(); }
    for (const ex of [2, 9.5]) {
      G.ell(ctx, ex, hy + 1, 2.7, 3.7, dk ? '#ff5cf0' : '#1d1420', null);
      if (!dk) { G.ell(ctx, ex + 0.2, hy + 2, 1.6, 1.8, col(P.eye), null); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex + 0.9, hy - 0.6, 1.1, 0, G.TAU); ctx.fill(); }
    }
    ctx.strokeStyle = ol; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(-0.5, hy - 5); ctx.lineTo(4.5, hy - 4.2); ctx.moveTo(7.5, hy - 4.2); ctx.lineTo(12, hy - 5.2); ctx.stroke();
    ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(6.5, hy + 6.2, 2.2, 0.2, Math.PI - 0.2); ctx.stroke();
    if (!dk) { ctx.fillStyle = 'rgba(255,110,130,0.4)'; ctx.beginPath(); ctx.ellipse(-3, hy + 5, 3.2, 1.8, 0, 0, G.TAU); ctx.ellipse(13, hy + 5, 2.4, 1.6, 0, 0, G.TAU); ctx.fill(); }
  } else {
    ctx.beginPath(); ctx.ellipse(0, hy, hr + 0.5, hr, 0, 0, G.TAU); fillStroke(ctx, lgx(ctx, -hr, hr, col(G.shade(P.hair, 0.12)), col(G.shade(P.hair, -0.25))), ol);
  }
  if (id === 'base' || id === 'white') { // 앞머리
    if (!back) {
      ctx.beginPath(); ctx.moveTo(-14.5, hy - 1); ctx.quadraticCurveTo(-13, hy - 17, 0, hy - 16); ctx.quadraticCurveTo(13, hy - 16, 14.5, hy - 3);
      [[11, hy - 6], [9, hy - 1.5], [6, hy - 7], [2.5, hy - 2.5], [-1, hy - 8], [-5, hy - 3], [-8, hy - 8], [-11.5, hy - 2]].forEach(p => ctx.lineTo(p[0], p[1]));
      ctx.closePath(); fillStroke(ctx, lgx(ctx, -14, 14, col(G.shade(P.hair, 0.18)), col(P.hair)), ol, 2);
    }
    if (id === 'base') { ctx.fillStyle = col(P.cape); ctx.fillRect(-14, hy - 10, 28, 3.5); ctx.strokeStyle = ol; ctx.lineWidth = 1.5; ctx.strokeRect(-14, hy - 10, 28, 3.5); }
    if (id === 'white') { // 월계관
      for (let i = -5; i <= 5; i++) { const a = -Math.PI / 2 + i * 0.26, x = Math.cos(a) * 15, y = hy - 3 + Math.sin(a) * 13; ctx.save(); ctx.translate(x, y); ctx.rotate(a + Math.PI / 2 + (i < 0 ? -0.6 : 0.6)); ctx.beginPath(); ctx.ellipse(0, 0, 2.2, 4.5, 0, 0, G.TAU); fillStroke(ctx, col(P.trim), ol, 1); ctx.restore(); }
    }
  }
  if (id === 'red') { // 투구 + 깃
    ctx.beginPath(); ctx.ellipse(0, hy - 3, 15, 12.5, 0, Math.PI, 0); ctx.lineTo(15, hy + 2); ctx.lineTo(9, hy + 2); ctx.lineTo(9, hy - 3); ctx.lineTo(-15, hy - 3); ctx.closePath();
    fillStroke(ctx, lgx(ctx, -15, 15, col('#e3e8ee'), col('#7f8994')), ol);
    ctx.strokeStyle = col(P.trim); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-14, hy - 4); ctx.lineTo(14, hy - 4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-3, hy - 15); ctx.quadraticCurveTo(-14, hy - 31, -27, hy - 18); ctx.quadraticCurveTo(-16, hy - 23, -6, hy - 13); ctx.closePath(); fillStroke(ctx, col(P.cape), ol, 2);
  }
  if (id === 'black' || id === 'pale') { ctx.strokeStyle = col(P.trim); ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(-16, hy + 6); ctx.quadraticCurveTo(0, hy - 13, 16, hy + 6); ctx.stroke(); }
}

G.drawHero = (ctx, o) => {
  const id = o.cls || 'base', P = HERO_PAL[id] || HERO_PAL.base, fl = o.flash > 0, dk = o.dark;
  const col = c => fl ? G.shade(c, 0.75) : dk ? G.shade(c, -0.72) : c;
  const ol = dk ? '#c9b6ff' : INK2, s = o.scale || 1, t = o.t || 0, mv = o.move || 0, sw = o.swing || 0;
  const aim = o.aim || 0, fr = Math.cos(aim) >= 0 ? 1 : -1, back = Math.sin(aim) < -0.55, la = fr > 0 ? aim : Math.PI - aim;
  ctx.save(); ctx.translate(o.x, o.y - (o.z || 0)); ctx.scale(s * fr, s);
  if (o.alpha !== undefined) ctx.globalAlpha = o.alpha;
  const cyc = t * 11, step = Math.sin(cyc) * mv, bob = Math.abs(Math.sin(cyc)) * mv * 2.2 + Math.sin(t * 2.4) * 0.7 * (1 - mv);
  const hipY = -20, lean = mv * 0.1 + (o.dash ? 0.4 : 0) + sw * 0.05;
  const leg = side => { const a = side * step * 0.6, hx = side * 4, fx = hx + Math.sin(a) * 9, fy = hipY + Math.cos(a) * 17; limb(ctx, hx, hipY, fx, fy - 2, 6, col(P.pants), ol); G.ell(ctx, fx + 2, fy - 1, 5.6, 3.6, col(P.boots), ol, 2.4); };
  const cape = () => {
    const flow = Math.sin(t * 5) * 2.4 - mv * 7 - (o.dash ? 10 : 0);
    ctx.beginPath(); ctx.moveTo(-9, -41); ctx.quadraticCurveTo(-16 + flow * 0.5, -24, -17 + flow, -5 + Math.sin(t * 7) * 1.5);
    ctx.lineTo(-11 + flow, -1); ctx.lineTo(-5 + flow * 0.8, -5); ctx.lineTo(1 + flow * 0.6, -1.5); ctx.lineTo(6 + flow * 0.4, -4);
    ctx.quadraticCurveTo(11, -22, 8, -41); ctx.closePath();
    fillStroke(ctx, lgx(ctx, -17, 9, col(P.cape), col(P.cape2)), ol);
  };
  const torso = () => {
    const robe = id === 'black' || id === 'pale', hem = robe ? -5 : -12;
    ctx.beginPath(); ctx.moveTo(-9, -43); ctx.quadraticCurveTo(-12, -30, robe ? -15 : -13, hem);
    if (id === 'pale') [[-10, hem + 4], [-6, hem - 1], [-2, hem + 3], [2, hem - 1], [6, hem + 4], [10, hem - 1]].forEach(p => ctx.lineTo(p[0], p[1]));
    else { ctx.lineTo(-6, hem + 2.5); ctx.lineTo(0, hem); ctx.lineTo(6, hem + 2.5); }
    ctx.lineTo(robe ? 15 : 13, hem); ctx.quadraticCurveTo(12, -30, 9, -43); ctx.closePath();
    fillStroke(ctx, lgx(ctx, -13, 13, col(P.cloth), col(P.cloth2)), ol);
    ctx.fillStyle = col(id === 'black' ? '#1a1626' : '#4a3424'); ctx.fillRect(-11.5, -27, 23, 4.2); ctx.strokeStyle = ol; ctx.lineWidth = 1.6; ctx.strokeRect(-11.5, -27, 23, 4.2);
    ctx.fillStyle = col(P.trim); ctx.fillRect(-2, -28, 5, 6);
    if (id === 'red') {
      ctx.beginPath(); ctx.moveTo(-9, -42); ctx.lineTo(9, -42); ctx.quadraticCurveTo(10, -32, 7, -28); ctx.lineTo(-7, -28); ctx.quadraticCurveTo(-10, -32, -9, -42); ctx.closePath();
      fillStroke(ctx, lgx(ctx, -9, 9, col('#eef2f6'), col('#7a8490')), ol, 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-5, -40); ctx.lineTo(-5, -31); ctx.stroke();
      for (const px of [-10, 10]) { ctx.beginPath(); ctx.ellipse(px, -40, 6.5, 4.6, px < 0 ? -0.3 : 0.3, 0, G.TAU); fillStroke(ctx, lgx(ctx, px - 6, px + 6, col('#dfe5ea'), col('#7a8490')), ol, 2); }
    } else if (id === 'white') {
      ctx.strokeStyle = col('#7a5a34'); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-8, -42); ctx.lineTo(9, -26); ctx.stroke();
      ctx.strokeStyle = col(P.trim); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -43, 8, 0.15, Math.PI - 0.15); ctx.stroke();
    } else if (id === 'black' || id === 'pale') {
      ctx.strokeStyle = col(P.trim); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(0, hem); ctx.stroke();
      if (id === 'pale') G.ell(ctx, 0, -38, 3.2, 3.2, col('#ece6d2'), ol, 1.5);
    } else { ctx.strokeStyle = col(P.cape); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(8, -42); ctx.lineTo(-9, -27); ctx.stroke(); }
  };
  leg(-1);
  ctx.save(); ctx.translate(0, -bob); ctx.translate(0, hipY); ctx.rotate(lean); ctx.translate(0, -hipY);
  if (!back) cape();
  const backHand = (() => { const a = Math.PI / 2 + 0.3 - step * 0.7, x = -7 + Math.cos(a) * 14, y = -38 + Math.sin(a) * 13; limb(ctx, -7, -38, x, y, 5.2, col(P.cloth2), ol); G.ell(ctx, x, y, 3.1, 3.1, col(P.skin), ol, 1.8); return { x, y }; })();
  ctx.restore();
  leg(1);
  ctx.save(); ctx.translate(0, -bob); ctx.translate(0, hipY); ctx.rotate(lean); ctx.translate(0, -hipY);
  const armA = id === 'black' ? 0.9 : la + sw * 0.85, hx = 7 + Math.cos(armA) * 14, hy = -38 + Math.sin(armA) * 12;
  if (back) heroWeapon2(ctx, id, hx, hy, la + sw, P, col, ol, t, sw);
  torso();
  if (back) cape();
  heroHead2(ctx, id, P, col, ol, back, dk, -57 + Math.sin(t * 2.4) * 0.4);
  if (!back) heroWeapon2(ctx, id, hx, hy, la + sw, P, col, ol, t, sw);
  limb(ctx, 7, -38, hx, hy, 5.4, col(P.cloth2), ol); G.ell(ctx, hx, hy, 3.3, 3.3, col(P.skin), ol, 1.8);
  ctx.restore();
  ctx.restore();
};

// ───────── 적: 인간형 · 짐승 · 곤충 ─────────
const oldMob = G.drawMob;
function mobHead(ctx, hx, hy, hr, L, col, ol, t, eyeC) {
  const hat = L.hat;
  const eyes = (y, sp = hr * 0.42, glow = true) => { for (const ex of [hx + hr * 0.08, hx + hr * 0.08 + sp]) { G.ell(ctx, ex, y, hr * 0.16, hr * 0.12, eyeC, null); if (glow) G.glow(ctx, ex, y, hr * 0.55, eyeC, 0.7); } };
  if (hat === 'helm') {
    ctx.beginPath(); ctx.ellipse(hx, hy, hr * 1.05, hr * 1.1, 0, 0, G.TAU); fillStroke(ctx, lgx(ctx, hx - hr, hx + hr, col('#c6ccd4'), col('#5d6670')), ol);
    ctx.fillStyle = '#0b080c'; ctx.fillRect(hx - hr * 0.2, hy - hr * 0.08, hr * 1.1, hr * 0.32); eyes(hy + hr * 0.08, hr * 0.42, true);
    ctx.strokeStyle = col('#e0c36a'); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(hx - hr * 0.1, hy - hr); ctx.lineTo(hx - hr * 0.1, hy - hr * 0.1); ctx.stroke();
    return;
  }
  if (hat === 'none' || hat === 'blind') {
    ctx.beginPath(); ctx.ellipse(hx, hy, hr, hr * 1.05, 0, 0, G.TAU); fillStroke(ctx, lgx(ctx, hx - hr, hx + hr, col(G.shade(L.c, 0.25)), col(G.shade(L.c, -0.15))), ol);
    if (hat === 'blind') { ctx.fillStyle = col(L.a); ctx.fillRect(hx - hr, hy - hr * 0.2, hr * 2, hr * 0.42); ctx.strokeStyle = ol; ctx.lineWidth = 1.5; ctx.strokeRect(hx - hr, hy - hr * 0.2, hr * 2, hr * 0.42); }
    else { eyes(hy, hr * 0.45, false); ctx.strokeStyle = ol; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(hx - hr * 0.1, hy - hr * 0.4); ctx.lineTo(hx + hr * 0.3, hy - hr * 0.25); ctx.moveTo(hx + hr * 0.9, hy - hr * 0.4); ctx.lineTo(hx + hr * 0.5, hy - hr * 0.25); ctx.stroke(); }
    ctx.strokeStyle = ol; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(hx + hr * 0.2, hy + hr * 0.5); ctx.lineTo(hx + hr * 0.7, hy + hr * 0.45); ctx.stroke();
    return;
  }
  // 두건 계열
  ctx.beginPath(); ctx.moveTo(hx - hr * 1.15, hy + hr * 0.9); ctx.quadraticCurveTo(hx - hr * 1.3, hy - hr * 1.1, hx + hr * 0.1, hy - hr * 1.5);
  ctx.quadraticCurveTo(hx + hr * 1.35, hy - hr * 0.9, hx + hr * 1.15, hy + hr * 0.9); ctx.closePath();
  fillStroke(ctx, lgx(ctx, hx - hr, hx + hr, col(G.shade(L.a, 0.18)), col(G.shade(L.a, -0.3))), ol);
  ctx.fillStyle = '#0b070c'; ctx.beginPath(); ctx.ellipse(hx + hr * 0.25, hy + hr * 0.15, hr * 0.72, hr * 0.62, 0, 0, G.TAU); ctx.fill();
  eyes(hy + hr * 0.1, hr * 0.42, true);
  if (hat === 'horns') for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(hx + sx * hr * 0.5, hy - hr * 0.9); ctx.quadraticCurveTo(hx + sx * hr * 1.5, hy - hr * 1.3, hx + sx * hr * 1.3, hy - hr * 2.2); ctx.quadraticCurveTo(hx + sx * hr * 1.0, hy - hr * 1.4, hx + sx * hr * 0.1, hy - hr * 1.15); fillStroke(ctx, col('#efe2c6'), ol, 2); }
  if (hat === 'mitre') { ctx.beginPath(); ctx.moveTo(hx - hr * 0.6, hy - hr * 1.1); ctx.lineTo(hx - hr * 0.45, hy - hr * 2.3); ctx.lineTo(hx + hr * 0.1, hy - hr * 2.7); ctx.lineTo(hx + hr * 0.65, hy - hr * 2.3); ctx.lineTo(hx + hr * 0.75, hy - hr * 1.1); ctx.closePath(); fillStroke(ctx, col(G.shade(L.c, 0.2)), ol, 2); ctx.fillStyle = col('#e0c36a'); ctx.fillRect(hx - hr * 0.05, hy - hr * 2.3, hr * 0.25, hr * 1.1); }
  if (hat === 'crown') { ctx.beginPath(); [[-0.6, -1.2], [-0.7, -1.9], [-0.3, -1.55], [0.05, -2.05], [0.4, -1.55], [0.8, -1.9], [0.7, -1.2]].forEach((p, i) => i ? ctx.lineTo(hx + p[0] * hr, hy + p[1] * hr) : ctx.moveTo(hx + p[0] * hr, hy + p[1] * hr)); ctx.closePath(); fillStroke(ctx, col('#f2c94c'), ol, 2); }
  if (hat === 'halo') { ctx.strokeStyle = col('#8a8a8a'); ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(hx, hy - hr * 1.9, hr * 0.8, hr * 0.25, 0, 0.5, G.TAU - 0.7); ctx.stroke(); }
}
function humanoid(ctx, e, col, ol, eyeC) {
  const L = e.look, r = e.r, t = e.anim, step = Math.sin(t * 10) * (e.moving ? 1 : 0), H = r * 2.75, tank = e.ai === 'tank', caster = e.ai === 'caster';
  const float = caster ? Math.sin(t * 3) * 3 - 6 : 0;
  ctx.translate(0, float);
  if (!caster) for (const sd of [-1, 1]) { const fx = sd * r * 0.32 + sd * step * r * 0.25; limb(ctx, sd * r * 0.25, -r * 0.6, fx, -2, r * (tank ? 0.42 : 0.3), col(G.shade(L.c, -0.45)), ol); G.ell(ctx, fx + 1.5, -2, r * 0.3, r * 0.17, col('#2a1d18'), ol, 2); }
  if (tank) { // 방패 뒤팔 + 둥근 갑옷
    ctx.beginPath(); ctx.ellipse(0, -H * 0.45, r * 1.05, H * 0.36, 0, 0, G.TAU); fillStroke(ctx, lgx(ctx, -r, r, col(G.shade(L.c, 0.15)), col(G.shade(L.c, -0.35))), ol, 3);
    ctx.strokeStyle = col(L.a); ctx.lineWidth = 3; for (const yy of [-0.62, -0.4]) { ctx.beginPath(); ctx.ellipse(0, H * yy, r * 0.9, r * 0.25, 0, 0.1, Math.PI - 0.1); ctx.stroke(); }
  } else {
    const hem = caster ? -2 : -r * 0.3, sway = Math.sin(t * 4) * 1.5;
    ctx.beginPath(); ctx.moveTo(-r * 0.5, -H * 0.75); ctx.quadraticCurveTo(-r * 0.75, -H * 0.4, -r * 0.92 + sway, hem); ctx.lineTo(-r * 0.3 + sway, hem + 3); ctx.lineTo(r * 0.3 + sway, hem); ctx.lineTo(r * 0.92 + sway, hem + 3); ctx.quadraticCurveTo(r * 0.75, -H * 0.4, r * 0.5, -H * 0.75); ctx.closePath();
    fillStroke(ctx, lgx(ctx, -r, r, col(G.shade(L.c, 0.1)), col(G.shade(L.c, -0.35))), ol);
    ctx.strokeStyle = col(L.a); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-r * 0.62, -H * 0.42); ctx.lineTo(r * 0.62, -H * 0.42); ctx.stroke();
    if (L.hat === 'chain') { ctx.strokeStyle = col('#c0c6cc'); ctx.lineWidth = 2.2; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.ellipse(i * r * 0.3, -H * 0.55 + Math.abs(i) * 3, r * 0.14, r * 0.09, 0.4, 0, G.TAU); ctx.stroke(); } }
  }
  const hx = r * 0.08, hy = -H * 0.86;
  // 무기 팔
  const wa = e.windup > 0 ? -0.9 : e.state === 'dash' ? 0.2 : 0.5 + Math.sin(t * 2) * 0.08;
  const sx = r * 0.45, sy = -H * 0.68, ax = sx + Math.cos(wa) * r * 0.75, ay = sy + Math.sin(wa) * r * 0.75;
  if (e.ai === 'ranged') { // 화살통 + 활
    ctx.fillStyle = col('#5a3a22'); ctx.fillRect(-r * 0.85, -H * 0.85, r * 0.32, H * 0.42); ctx.strokeStyle = ol; ctx.lineWidth = 1.5; ctx.strokeRect(-r * 0.85, -H * 0.85, r * 0.32, H * 0.42);
    ctx.strokeStyle = ol; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(r * 0.75, -H * 0.55, r * 0.75, -1.3, 1.3); ctx.stroke(); ctx.strokeStyle = col('#8a5a2c'); ctx.lineWidth = 2.6; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(r * 0.75 + Math.cos(-1.3) * r * 0.75, -H * 0.55 + Math.sin(-1.3) * r * 0.75); ctx.lineTo(r * 0.75 + Math.cos(1.3) * r * 0.75, -H * 0.55 + Math.sin(1.3) * r * 0.75); ctx.stroke();
  }
  mobHead(ctx, hx, hy, r * 0.62, L, col, ol, t, eyeC);
  limb(ctx, sx, sy, ax, ay, r * 0.26, col(G.shade(L.c, -0.2)), ol);
  if (e.ai === 'melee') { ctx.save(); ctx.translate(ax, ay); ctx.rotate(wa - 0.6); ctx.beginPath(); ctx.moveTo(0, -2); ctx.quadraticCurveTo(r * 0.9, -r * 0.5, r * 1.3, -r * 0.1); ctx.quadraticCurveTo(r * 0.8, -r * 0.05, 0, 2); ctx.closePath(); fillStroke(ctx, lgy(ctx, -r * 0.4, 2, col('#eef2f6'), col('#8d97a3')), ol, 1.8); ctx.restore(); }
  if (caster) { limb(ctx, ax, ay + r * 0.9, ax, ay - r * 1.5, 2.6, col('#6b4a2c'), ol); const oy = ay - r * 1.8 + Math.sin(t * 4) * 2; G.glow(ctx, ax, oy, r * 1.2, L.a, 0.8); G.ell(ctx, ax, oy, r * 0.28, r * 0.28, col(G.shade(L.a, 0.4)), ol, 1.6); }
  if (tank) { ctx.beginPath(); ctx.ellipse(r * 0.75, -H * 0.42, r * 0.5, r * 0.78, 0, 0, G.TAU); fillStroke(ctx, lgx(ctx, r * 0.3, r * 1.2, col(G.shade(L.a, 0.25)), col(G.shade(L.a, -0.3))), ol, 3); G.ell(ctx, r * 0.78, -H * 0.42, r * 0.16, r * 0.16, col('#e0c36a'), ol, 1.5); }
  G.ell(ctx, ax, ay, r * 0.15, r * 0.15, col(G.shade(L.c, 0.3)), ol, 1.5);
}
function beast(ctx, e, col, ol, eyeC) {
  const L = e.look, r = e.r, t = e.anim, run = e.state === 'dash' ? 2.2 : e.moving ? 1 : 0.15, g = t * 12 * Math.max(0.4, run / 1.2);
  for (const [lx, ph] of [[-0.6, 0], [0.55, Math.PI], [-0.35, Math.PI], [0.8, 0]]) { const sw = Math.sin(g + ph) * r * 0.25 * run; limb(ctx, lx * r, -r * 0.7, lx * r + sw, -2, r * 0.22, col(G.shade(L.c, -0.4)), ol); }
  ctx.beginPath(); ctx.ellipse(0, -r * 0.95, r * 1.15, r * 0.65, 0, 0, G.TAU); fillStroke(ctx, lgy(ctx, -r * 1.6, -r * 0.3, col(G.shade(L.c, 0.2)), col(G.shade(L.c, -0.3))), ol, 2.5);
  ctx.strokeStyle = ol; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-r * 1.1, -r * 1.05); ctx.quadraticCurveTo(-r * 1.5, -r * 1.4 + Math.sin(t * 6) * 3, -r * 1.55, -r * 0.9); ctx.stroke();
  const hx = r * 1.05, hy = -r * 1.15;
  ctx.beginPath(); ctx.ellipse(hx, hy, r * 0.55, r * 0.48, 0.2, 0, G.TAU); fillStroke(ctx, col(G.shade(L.c, 0.1)), ol, 2.5);
  ctx.beginPath(); ctx.ellipse(hx + r * 0.42, hy + r * 0.18, r * 0.24, r * 0.2, 0, 0, G.TAU); fillStroke(ctx, col(G.shade(L.c, 0.35)), ol, 1.8);
  for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(hx + sd * r * 0.15, hy - r * 0.4); ctx.quadraticCurveTo(hx + sd * r * 0.45 + r * 0.2, hy - r * 1.0, hx + r * 0.55 + sd * r * 0.1, hy - r * 1.05); ctx.quadraticCurveTo(hx + sd * r * 0.2 + r * 0.25, hy - r * 0.7, hx + sd * r * 0.05 + r * 0.1, hy - r * 0.35); fillStroke(ctx, col('#efe2c6'), ol, 1.8); }
  G.ell(ctx, hx + r * 0.22, hy - r * 0.08, r * 0.1, r * 0.08, eyeC, null); G.glow(ctx, hx + r * 0.22, hy - r * 0.08, r * 0.45, eyeC, 0.8);
  ctx.fillStyle = col(L.a); ctx.beginPath(); ctx.ellipse(0, -r * 1.45, r * 0.7, r * 0.18, 0, Math.PI, 0); ctx.fill();
}
function insect(ctx, e, col, ol, eyeC) {
  const L = e.look, r = e.r, t = e.anim, hover = Math.sin(t * 8) * 3 - r * 1.6, flap = Math.sin(t * 45);
  ctx.translate(0, hover);
  ctx.save(); ctx.globalAlpha *= 0.55;
  for (const sd of [-1, 1]) { ctx.save(); ctx.rotate(sd * (0.4 + flap * 0.45)); ctx.beginPath(); ctx.ellipse(sd * r * 0.2, -r * 1.1, r * 0.55, r * 1.15, sd * 0.3, 0, G.TAU); fillStroke(ctx, col(G.shade(L.c, 0.5)), ol, 1.5); ctx.restore(); }
  ctx.restore();
  ctx.beginPath(); ctx.ellipse(-r * 0.5, 0, r * 0.75, r * 0.45, -0.2, 0, G.TAU); fillStroke(ctx, lgy(ctx, -r * 0.5, r * 0.5, col(G.shade(L.c, 0.15)), col(G.shade(L.c, -0.35))), ol, 2);
  ctx.strokeStyle = col(L.a); ctx.lineWidth = 2; for (const k of [-0.8, -0.45, -0.1]) { ctx.beginPath(); ctx.moveTo(k * r, -r * 0.4); ctx.lineTo(k * r, r * 0.4); ctx.stroke(); }
  G.ell(ctx, r * 0.35, -r * 0.15, r * 0.48, r * 0.45, col(G.shade(L.c, 0.1)), ol, 2);
  G.ell(ctx, r * 0.55, -r * 0.25, r * 0.17, r * 0.19, eyeC, null); G.glow(ctx, r * 0.55, -r * 0.25, r * 0.6, eyeC, 0.7);
  ctx.strokeStyle = ol; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(r * 0.5, -r * 0.55); ctx.quadraticCurveTo(r * 0.7, -r * 1.2, r * 1.1, -r * 1.25); ctx.moveTo(r * 0.3, -r * 0.6); ctx.quadraticCurveTo(r * 0.4, -r * 1.2, r * 0.7, -r * 1.35); ctx.stroke();
}
G.drawMob = (ctx, e) => {
  if (e.ai === 'bomber') return oldMob(ctx, e);
  const L = e.look, fl = e.flash > 0, blink = e.windup > 0 && Math.floor(e.windup * 18) % 2 === 0;
  const col = c => fl ? G.shade(c, 0.75) : blink ? G.shade(c, 0.35) : c;
  const eyeC = L.hat === 'horns' || e.windup > 0 ? '#ff4a3a' : '#ffcf5a', fr = Math.cos(e.face) >= 0 ? 1 : -1;
  ctx.save(); ctx.translate(e.x, e.y - (e.z || 0));
  const sq = e.squash || 0; ctx.scale((1 + sq) * fr, 1 - sq);
  if (e.ai === 'charge') beast(ctx, e, col, INK2, eyeC);
  else if (e.ai === 'swarm') insect(ctx, e, col, INK2, eyeC);
  else humanoid(ctx, e, col, INK2, eyeC);
  ctx.restore();
};

// ── 소환된 영 (청황색 말)
G.drawSpirit = (ctx, s) => {
  const t = s.anim, fr = Math.cos(s.face) >= 0 ? 1 : -1, r = s.r;
  ctx.save(); ctx.translate(s.x, s.y - 18 - Math.sin(t * 4) * 4); ctx.scale(fr, 1);
  ctx.globalAlpha = Math.min(1, s.life) * 0.92;
  G.glow(ctx, 0, -r, r * 2.6, '#6ee7b7', 0.4);
  ctx.beginPath(); ctx.moveTo(-r, -r); ctx.quadraticCurveTo(-r, -r * 2.3, 0, -r * 2.3); ctx.quadraticCurveTo(r * 1.1, -r * 2.3, r, -r);
  ctx.quadraticCurveTo(r * 0.6, 0, -r * 0.2 + Math.sin(t * 8) * 3, r * 0.6); ctx.quadraticCurveTo(-r * 1.6 + Math.sin(t * 6) * 4, r * 0.9, -r * 1.9 + Math.sin(t * 5) * 5, r * 0.2);
  ctx.quadraticCurveTo(-r * 1.1, -r * 0.2, -r, -r); ctx.closePath();
  fillStroke(ctx, lgx(ctx, -r, r, s.flash > 0 ? '#ffffff' : '#e8fff5', '#8fd9bb'), '#1f5a48', 2.2);
  for (const ex of [r * 0.05, r * 0.55]) { G.ell(ctx, ex, -r * 1.35, 2.3, 3.4, '#0f3a2e', null); }
  ctx.fillStyle = '#0f3a2e'; ctx.beginPath(); ctx.ellipse(r * 0.3, -r * 0.85, 2.4, 1.6, 0, 0, G.TAU); ctx.fill();
  ctx.restore();
};
