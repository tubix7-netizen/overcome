'use strict';
// ───────── 카툰 2.5D 그래픽 (외부 이미지 없이 캔버스로 그림) ─────────
const OL = G.OL = '#120b14';
const shadeCache = new Map();
G.shade = (hex, amt) => {
  const key = hex + amt; if (shadeCache.has(key)) return shadeCache.get(key);
  let c = hex.replace('#', ''); if (c.length === 3) c = c.split('').map(x => x + x).join('');
  const n = parseInt(c, 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const f = amt < 0 ? 0 : 255, t = Math.abs(amt);
  r = Math.round(r + (f - r) * t); g = Math.round(g + (f - g) * t); b = Math.round(b + (f - b) * t);
  const out = `rgb(${r},${g},${b})`; shadeCache.set(key, out); return out;
};
G.ell = (ctx, x, y, rx, ry, fill, stroke = OL, lw = 3) => {
  ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, G.TAU);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
};
G.shadow = (ctx, x, y, rx, a = 0.3) => {
  ctx.fillStyle = `rgba(20,10,30,${a})`; ctx.beginPath(); ctx.ellipse(x, y, rx, rx * 0.4, 0, 0, G.TAU); ctx.fill();
};
G.glow = (ctx, x, y, r, color, a = 0.6) => {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a; ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, G.TAU); ctx.fill(); ctx.restore();
};
const poly = (ctx, pts, fill, stroke = OL, lw = 3) => {
  ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
};
G.poly = poly;

// ── 주인공 (직업별 의상/무기) ──
function heroHat(ctx, id, col, ol, back, t) {
  ctx.lineWidth = 3; ctx.strokeStyle = ol;
  const hairC = { base: '#6b4226', white: '#e8c872', red: '#3b1f1f', black: '#1a1a1a', pale: '#d8e2dc' }[id];
  if (back) { G.ell(ctx, 0, -47, 16.5, 15, col(hairC), ol, 3); }
  if (id === 'black' || id === 'pale') {
    const hc = id === 'black' ? '#2f2b45' : '#8fb38a';
    ctx.beginPath(); ctx.moveTo(-19, -40); ctx.quadraticCurveTo(-20, -64, 2, -70); ctx.quadraticCurveTo(id === 'black' ? 20 : 14, id === 'black' ? -78 : -66, 14, -62);
    ctx.quadraticCurveTo(21, -52, 19, -40); ctx.quadraticCurveTo(14, -52, 0, -54); ctx.quadraticCurveTo(-14, -52, -19, -40); ctx.closePath();
    ctx.fillStyle = col(hc); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = col(id === 'black' ? '#b18cff' : '#6ee7b7'); ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(-17, -42); ctx.quadraticCurveTo(0, -56, 17, -42); ctx.stroke();
    return;
  }
  if (!back) {
    ctx.beginPath(); ctx.ellipse(0, -49, 17, 13, 0, Math.PI, 0);
    ctx.quadraticCurveTo(12, -44, 4, -48); ctx.quadraticCurveTo(-4, -42, -10, -47); ctx.quadraticCurveTo(-14, -43, -17, -47);
    ctx.closePath(); ctx.fillStyle = col(hairC); ctx.fill(); ctx.strokeStyle = ol; ctx.stroke();
  }
  if (id === 'base') { ctx.fillStyle = col('#4f7cff'); ctx.fillRect(-16, -55, 32, 4); }
  if (id === 'white') { poly(ctx, [[-12, -58], [-12, -66], [-6, -61], [0, -69], [6, -61], [12, -66], [12, -58]], col('#f2c94c'), ol, 2.5); }
  if (id === 'red') {
    ctx.beginPath(); ctx.ellipse(0, -52, 17.5, 12, 0, Math.PI, 0); ctx.closePath(); ctx.fillStyle = col('#9aa3ad'); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-2, -63); ctx.quadraticCurveTo(-18 + Math.sin(t * 8) * 2, -78, -24, -60); ctx.quadraticCurveTo(-12, -66, -2, -63); ctx.fillStyle = col('#d64541'); ctx.fill(); ctx.stroke();
  }
}
function heroWeapon(ctx, id, la, o, col, ol, t) {
  ctx.save(); ctx.translate(9, -22);
  if (id === 'black') {
    ctx.rotate(Math.max(-0.5, Math.min(0.5, la * 0.25)));
    ctx.strokeStyle = ol; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(4, 8); ctx.lineTo(4, -34); ctx.stroke();
    ctx.strokeStyle = col('#c9a227'); ctx.lineWidth = 2.5; ctx.stroke();
    const tilt = Math.sin(t * 2.5) * 0.15 + (o.swing || 0) * 0.3;
    ctx.save(); ctx.translate(4, -34); ctx.rotate(tilt);
    ctx.strokeStyle = ol; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-17, 0); ctx.lineTo(17, 0); ctx.stroke();
    ctx.strokeStyle = col('#ffd166'); ctx.lineWidth = 2; ctx.stroke();
    for (const sx of [-15, 15]) {
      ctx.save(); ctx.translate(sx, 0); ctx.rotate(-tilt);
      ctx.strokeStyle = col('#ffd166'); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-6, 12); ctx.moveTo(0, 0); ctx.lineTo(6, 12); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(0, 13, 8, 3.5, 0, 0, Math.PI); ctx.fillStyle = col('#c9a227'); ctx.fill(); ctx.strokeStyle = ol; ctx.lineWidth = 2; ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
    G.glow(ctx, 4, -34, 16, '#b18cff', 0.8);
    ctx.restore(); return;
  }
  ctx.rotate(la + (o.swing || 0));
  if (id === 'base' || id === 'red') {
    const L = id === 'red' ? 58 : 38, W = id === 'red' ? 6 : 3.5;
    ctx.fillStyle = col('#6b4226'); ctx.strokeStyle = ol; ctx.lineWidth = 2.5;
    ctx.fillRect(-8, -2.5, 10, 5); ctx.strokeRect(-8, -2.5, 10, 5);
    poly(ctx, [[3, -W], [L - 8, -W], [L, 0], [L - 8, W], [3, W]], col(id === 'red' ? '#d7dee6' : '#eef3f8'), ol, 2.5);
    ctx.strokeStyle = col(id === 'red' ? '#d64541' : '#9fb6cc'); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(L - 10, 0); ctx.stroke();
    poly(ctx, [[1, -(W + 6)], [5, -(W + 6)], [5, W + 6], [1, W + 6]], col('#f2c94c'), ol, 2);
  } else if (id === 'white') {
    ctx.strokeStyle = ol; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(-2, 0, 20, -1.25, 1.25); ctx.stroke();
    ctx.strokeStyle = col('#a0703c'); ctx.lineWidth = 3.5; ctx.stroke();
    const pull = (o.swing || 0) !== 0 ? 8 : 0;
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(Math.cos(-1.25) * 20 - 2, Math.sin(-1.25) * 20); ctx.lineTo(-pull, 0); ctx.lineTo(Math.cos(1.25) * 20 - 2, Math.sin(1.25) * 20); ctx.stroke();
    ctx.strokeStyle = ol; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-pull, 0); ctx.lineTo(24, 0); ctx.stroke();
    poly(ctx, [[24, -3], [30, 0], [24, 3]], col('#f2c94c'), ol, 1.5);
  } else if (id === 'pale') {
    ctx.strokeStyle = ol; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(24, 0); ctx.stroke();
    ctx.strokeStyle = col('#e9e3d0'); ctx.lineWidth = 3; ctx.stroke();
    G.ell(ctx, 27, 0, 5.5, 5.5, col('#6ee7b7'), ol, 2);
    G.glow(ctx, 27, 0, 18 + Math.sin(t * 6) * 3, '#6ee7b7', 0.7);
  }
  ctx.restore();
}
G.drawHero = (ctx, o) => {
  const id = o.cls || 'base', C = G.CLASSES[id], fl = o.flash > 0, dk = o.dark;
  const col = c => fl ? '#ffffff' : dk ? G.shade(c, -0.72) : c;
  const ol = dk ? '#c9b6ff' : OL, s = o.scale || 1, t = o.t || 0, mv = o.move || 0;
  const aim = o.aim || 0, fr = Math.cos(aim) >= 0 ? 1 : -1, back = Math.sin(aim) < -0.5;
  const la = fr > 0 ? aim : Math.PI - aim;
  ctx.save(); ctx.translate(o.x, o.y - (o.z || 0)); ctx.scale(s * fr, s);
  if (o.alpha !== undefined) ctx.globalAlpha = o.alpha;
  const bob = Math.abs(Math.sin(t * 11)) * mv * 3, step = Math.sin(t * 11) * mv;
  if (back) heroWeapon(ctx, id, la, o, col, ol, t);
  G.ell(ctx, -7 + step * 5, -4, 6.5, 4.5, col('#5b4636'), ol, 2.5);
  G.ell(ctx, 7 - step * 5, -4, 6.5, 4.5, col('#5b4636'), ol, 2.5);
  ctx.translate(0, -bob);
  ctx.beginPath(); ctx.moveTo(-15, -6); ctx.quadraticCurveTo(-15, -29, -9, -32); ctx.lineTo(9, -32); ctx.quadraticCurveTo(15, -29, 15, -6); ctx.quadraticCurveTo(0, 0, -15, -6); ctx.closePath();
  ctx.fillStyle = col(C.color); ctx.fill(); ctx.strokeStyle = ol; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = col(C.accent); ctx.fillRect(-14, -20, 28, 5);
  if (id === 'red') { poly(ctx, [[-15, -30], [-22, -26], [-18, -18], [-13, -24]], col('#9aa3ad'), ol, 2); }
  G.ell(ctx, 0, -46, 16, 15, col('#ffe0c4'), ol, 3);
  heroHat(ctx, id, col, ol, back, t);
  if (!back) {
    ctx.fillStyle = dk ? '#ff5cf0' : OL;
    ctx.beginPath(); ctx.ellipse(2, -45, 2.4, 3.4, 0, 0, G.TAU); ctx.ellipse(10, -45, 2.4, 3.4, 0, 0, G.TAU); ctx.fill();
    if (!dk) {
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(2.8, -46.3, 1, 0, G.TAU); ctx.arc(10.8, -46.3, 1, 0, G.TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,120,140,0.45)'; ctx.beginPath(); ctx.ellipse(-3, -40, 3.5, 2, 0, 0, G.TAU); ctx.ellipse(14, -40, 3, 2, 0, 0, G.TAU); ctx.fill();
    }
  }
  if (!back) heroWeapon(ctx, id, la, o, col, ol, t);
  ctx.restore();
};

// ── 일반 몹 ──
G.drawMob = (ctx, e) => {
  const L = e.look, r = e.r, fl = e.flash > 0;
  const blink = e.windup > 0 && Math.floor(e.windup * 18) % 2 === 0;
  const col = c => fl ? '#ffffff' : blink ? G.shade(c, 0.4) : c;
  const t = e.anim, step = Math.sin(t * 10) * (e.moving ? 1 : 0), fr = Math.cos(e.face) >= 0 ? 1 : -1;
  ctx.save(); ctx.translate(e.x, e.y - (e.z || 0));
  const sq = e.squash || 0; ctx.scale((1 + sq) * fr, 1 - sq);
  if (L.hat !== 'antenna') { G.ell(ctx, -r * 0.45 + step * 3, -2, r * 0.32, r * 0.2, col(G.shade(L.a, -0.1)), OL, 2.5); G.ell(ctx, r * 0.45 - step * 3, -2, r * 0.32, r * 0.2, col(G.shade(L.a, -0.1)), OL, 2.5); }
  if (L.hat === 'antenna') {
    const fl2 = Math.sin(t * 40) * 0.4;
    ctx.save(); ctx.globalAlpha = 0.7; G.ell(ctx, -r * 0.6, -r * 1.6, r * 0.9, r * 0.45 * (1 + fl2), col('#ffffff'), OL, 2); G.ell(ctx, r * 0.5, -r * 1.7, r * 0.8, r * 0.4 * (1 - fl2), col('#ffffff'), OL, 2); ctx.restore();
  }
  if (L.hat === 'rock') poly(ctx, [[-r, -2], [-r * 1.05, -r * 1.2], [-r * 0.4, -r * 2], [r * 0.5, -r * 1.9], [r * 1.05, -r * 1.1], [r * 0.9, -2]], col(L.c));
  else if (L.hat === 'drop') { ctx.beginPath(); ctx.moveTo(0, -r * 2.5); ctx.quadraticCurveTo(r * 1.2, -r * 1.2, r, -r * 0.6); ctx.arc(0, -r * 0.8, r, 0.2, Math.PI - 0.2); ctx.quadraticCurveTo(-r * 1.2, -r * 1.2, 0, -r * 2.5); ctx.fillStyle = col(L.c); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 3; ctx.stroke(); }
  else G.ell(ctx, 0, -r, r, r * 1.05, col(L.c));
  ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.beginPath(); ctx.ellipse(-r * 0.35, -r * 1.45, r * 0.32, r * 0.22, -0.5, 0, G.TAU); ctx.fill();
  if (e.ai === 'tank') { ctx.fillStyle = col(L.a); ctx.fillRect(-r * 0.95, -r * 0.9, r * 1.9, r * 0.3); ctx.strokeStyle = OL; ctx.lineWidth = 2; ctx.strokeRect(-r * 0.95, -r * 0.9, r * 1.9, r * 0.3); }
  const ey = -r * 1.12;
  if (L.hat === 'blind') { ctx.fillStyle = col(L.a); ctx.fillRect(-r * 0.95, ey - r * 0.2, r * 1.9, r * 0.38); }
  else {
    for (const ex of [r * 0.05, r * 0.55]) { G.ell(ctx, ex, ey, r * 0.2, r * 0.25, '#fff', OL, 2); ctx.fillStyle = OL; ctx.beginPath(); ctx.arc(ex + r * 0.06, ey + r * 0.03, r * 0.1, 0, G.TAU); ctx.fill(); }
    ctx.strokeStyle = OL; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-r * 0.15, ey - r * 0.38); ctx.lineTo(r * 0.25, ey - r * 0.22); ctx.moveTo(r * 0.75, ey - r * 0.38); ctx.lineTo(r * 0.38, ey - r * 0.22); ctx.stroke();
  }
  ctx.strokeStyle = OL; ctx.lineWidth = 3; ctx.fillStyle = col(L.a);
  switch (L.hat) {
    case 'hood': ctx.beginPath(); ctx.moveTo(-r * 1.05, -r * 0.9); ctx.quadraticCurveTo(-r * 1.1, -r * 2.3, r * 0.1, -r * 2.35); ctx.quadraticCurveTo(r * 1.1, -r * 2.2, r * 1.05, -r * 0.9); ctx.quadraticCurveTo(r * 0.9, -r * 1.6, 0, -r * 1.65); ctx.quadraticCurveTo(-r * 0.9, -r * 1.6, -r * 1.05, -r * 0.9); ctx.fill(); ctx.stroke(); break;
    case 'helm': ctx.beginPath(); ctx.ellipse(0, -r * 1.55, r * 0.95, r * 0.6, 0, Math.PI, 0); ctx.closePath(); ctx.fillStyle = col('#9aa3ad'); ctx.fill(); ctx.stroke(); break;
    case 'horns': for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * r * 0.5, -r * 1.85); ctx.quadraticCurveTo(s * r * 1.2, -r * 2.2, s * r * 1.1, -r * 2.8); ctx.quadraticCurveTo(s * r * 0.85, -r * 2.25, s * r * 0.2, -r * 1.95); ctx.fillStyle = col('#f1e3c8'); ctx.fill(); ctx.stroke(); } break;
    case 'mitre': poly(ctx, [[-r * 0.6, -r * 1.85], [-r * 0.45, -r * 2.9], [0, -r * 3.2], [r * 0.45, -r * 2.9], [r * 0.6, -r * 1.85]], col(L.a)); break;
    case 'crown': poly(ctx, [[-r * 0.6, -r * 1.85], [-r * 0.7, -r * 2.55], [-r * 0.3, -r * 2.25], [0, -r * 2.7], [r * 0.3, -r * 2.25], [r * 0.7, -r * 2.55], [r * 0.6, -r * 1.85]], col('#f2c94c')); break;
    case 'chain': ctx.strokeStyle = col('#c0c6cc'); ctx.lineWidth = 3; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.ellipse(i * r * 0.38, -r * 0.55 - Math.abs(i) * 2, r * 0.17, r * 0.11, 0, 0, G.TAU); ctx.stroke(); } break;
    case 'antenna': ctx.beginPath(); ctx.moveTo(r * 0.1, -r * 1.9); ctx.quadraticCurveTo(r * 0.2, -r * 2.6, r * 0.7, -r * 2.7); ctx.moveTo(r * 0.45, -r * 1.85); ctx.quadraticCurveTo(r * 0.8, -r * 2.4, r * 1.1, -r * 2.4); ctx.stroke(); break;
    case 'halo': ctx.strokeStyle = col('#7a7a7a'); ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, -r * 2.4, r * 0.7, r * 0.22, 0, 0.4, G.TAU - 0.6); ctx.stroke(); break;
  }
  if (e.ai === 'ranged') { ctx.strokeStyle = OL; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(r * 0.9, -r * 0.8, r * 0.7, -1.2, 1.2); ctx.stroke(); ctx.strokeStyle = col('#a0703c'); ctx.lineWidth = 2.5; ctx.stroke(); }
  if (e.ai === 'caster') { ctx.strokeStyle = OL; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(r * 1.1, 0); ctx.lineTo(r * 1.1, -r * 2.2); ctx.stroke(); ctx.strokeStyle = col('#8b5e34'); ctx.lineWidth = 2.5; ctx.stroke(); G.ell(ctx, r * 1.1, -r * 2.35, r * 0.28, r * 0.28, col(L.a), OL, 2); }
  if (e.ai === 'bomber') { ctx.strokeStyle = OL; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(0, -r * 2.05); ctx.quadraticCurveTo(r * 0.4, -r * 2.5, r * 0.2, -r * 2.8); ctx.stroke(); if (e.state === 'fuse' || Math.sin(t * 15) > 0) G.glow(ctx, r * 0.2, -r * 2.85, r * 0.8, '#ffb020', 0.9); }
  ctx.restore();
};

// ── 소환수 (청황색 말) ──
G.drawSpirit = (ctx, s) => {
  const t = s.anim, fr = Math.cos(s.face) >= 0 ? 1 : -1, r = s.r;
  ctx.save(); ctx.translate(s.x, s.y - 14 - Math.sin(t * 4) * 4); ctx.scale(fr, 1);
  ctx.globalAlpha = Math.min(1, s.life) * 0.9;
  G.glow(ctx, 0, -r, r * 2.2, '#6ee7b7', 0.35);
  ctx.beginPath(); ctx.arc(0, -r, r, Math.PI, 0);
  for (let i = 0; i <= 4; i++) { const x = r - i * r / 2; ctx.lineTo(x, Math.sin(t * 10 + i) * 3 + (i % 2 ? 2 : 6)); }
  ctx.closePath(); ctx.fillStyle = s.flash > 0 ? '#fff' : '#d8fff0'; ctx.fill(); ctx.strokeStyle = '#2b6b55'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = '#2b6b55'; ctx.beginPath(); ctx.ellipse(r * 0.15, -r * 1.1, 2.2, 3.2, 0, 0, G.TAU); ctx.ellipse(r * 0.6, -r * 1.1, 2.2, 3.2, 0, 0, G.TAU); ctx.fill();
  ctx.restore();
};

// ── 상인 NPC ──
G.drawMerchant = (ctx, n, t) => {
  ctx.save(); ctx.translate(n.x, n.y);
  const b = Math.sin(t * 2) * 1.5;
  G.ell(ctx, 16, -40 + b, 20, 24, '#a0703c'); ctx.fillStyle = '#7a5230'; ctx.fillRect(4, -50 + b, 24, 5);
  G.ell(ctx, -6, -3, 7, 4.5, '#5b4636', OL, 2.5); G.ell(ctx, 8, -3, 7, 4.5, '#5b4636', OL, 2.5);
  ctx.beginPath(); ctx.moveTo(-17, -6); ctx.quadraticCurveTo(-16, -32, -9, -34); ctx.lineTo(9, -34); ctx.quadraticCurveTo(16, -32, 17, -6); ctx.quadraticCurveTo(0, 0, -17, -6); ctx.fillStyle = '#4a7c59'; ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 3; ctx.stroke();
  G.ell(ctx, 0, -48 + b, 16, 15, '#ffe0c4');
  ctx.beginPath(); ctx.ellipse(0, -51 + b, 18, 14, 0, Math.PI, 0); ctx.lineTo(18, -44 + b); ctx.quadraticCurveTo(0, -58 + b, -18, -44 + b); ctx.closePath(); ctx.fillStyle = '#2d6a4f'; ctx.fill(); ctx.stroke();
  ctx.fillStyle = OL; ctx.beginPath(); ctx.arc(-5, -45 + b, 2.2, 0, G.TAU); ctx.arc(5, -45 + b, 2.2, 0, G.TAU); ctx.fill();
  ctx.strokeStyle = OL; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -40 + b, 4, 0.2, Math.PI - 0.2); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-6, -36 + b); ctx.quadraticCurveTo(0, -18 + b, 6, -36 + b); ctx.fill();
  ctx.restore();
};

// ── 기둥 ──
G.drawPillar = (ctx, p, th) => {
  const r = p.r, h = p.h;
  G.ell(ctx, p.x, p.y, r * 1.25, r * 0.55, G.shade(th.wall, -0.1), OL, 3);
  const g = ctx.createLinearGradient(p.x - r, 0, p.x + r, 0);
  g.addColorStop(0, G.shade(th.wallTop, -0.15)); g.addColorStop(0.35, G.shade(th.wallTop, 0.3)); g.addColorStop(1, G.shade(th.wall, -0.2));
  ctx.fillStyle = g; ctx.fillRect(p.x - r, p.y - h, r * 2, h);
  ctx.strokeStyle = OL; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(p.x - r, p.y); ctx.lineTo(p.x - r, p.y - h); ctx.moveTo(p.x + r, p.y); ctx.lineTo(p.x + r, p.y - h); ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,0.15)'; ctx.lineWidth = 2;
  for (const dx of [-0.45, 0, 0.45]) { ctx.beginPath(); ctx.moveTo(p.x + dx * r, p.y - 6); ctx.lineTo(p.x + dx * r, p.y - h + 8); ctx.stroke(); }
  if (p.broken) poly(ctx, [[p.x - r, p.y - h], [p.x - r * 0.4, p.y - h - 12], [p.x + r * 0.2, p.y - h + 2], [p.x + r, p.y - h - 8], [p.x + r, p.y - h + 4], [p.x - r, p.y - h + 4]], G.shade(th.wallTop, 0.2), OL, 3);
  else { ctx.fillStyle = G.shade(th.wallTop, 0.15); ctx.strokeStyle = OL; ctx.lineWidth = 3; ctx.fillRect(p.x - r * 1.3, p.y - h - 12, r * 2.6, 14); ctx.strokeRect(p.x - r * 1.3, p.y - h - 12, r * 2.6, 14); }
};

// ── 줍는 것들 ──
G.drawPickup = (ctx, p, t) => {
  const bob = Math.sin(t * 4 + p.x) * 4;
  if (p.kind === 'gold') { G.shadow(ctx, p.x, p.y, 7, 0.25); G.ell(ctx, p.x, p.y - 8 - bob * 0.5 - (p.z || 0), 6.5, 6.5, '#ffd34d', '#8a5a00', 2); ctx.fillStyle = '#fff6c2'; ctx.fillRect(p.x - 1.5, p.y - 12 - bob * 0.5 - (p.z || 0), 3, 6); return; }
  if (p.kind === 'heart') { G.shadow(ctx, p.x, p.y, 8, 0.25); ctx.font = '20px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('❤️', p.x, p.y - 12 - bob); return; }
  if (p.kind === 'item') {
    const c = G.IRAR[p.item.rar].color;
    const g = ctx.createLinearGradient(0, p.y - 170, 0, p.y);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, c);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35 + Math.sin(t * 5) * 0.1; ctx.fillStyle = g; ctx.fillRect(p.x - 9, p.y - 170, 18, 170); ctx.restore();
    G.shadow(ctx, p.x, p.y, 14, 0.3);
    ctx.font = '26px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(p.item.icon, p.x, p.y - 18 - bob);
    ctx.font = '14px Jua, sans-serif'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,0.8)'; ctx.strokeText(p.item.name, p.x, p.y - 48 - bob); ctx.fillStyle = c; ctx.fillText(p.item.name, p.x, p.y - 48 - bob);
    return;
  }
  // 보상 구슬 (카드/약속/골드/회복 등)
  const c = p.color || '#ffd166';
  G.shadow(ctx, p.x, p.y, 22, 0.3);
  G.glow(ctx, p.x, p.y - 40 - bob, 60, c, 0.55);
  G.ell(ctx, p.x, p.y - 40 - bob, 24, 24, 'rgba(255,255,255,0.18)', c, 3);
  ctx.font = '30px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(p.icon, p.x, p.y - 40 - bob);
  ctx.strokeStyle = c; ctx.globalAlpha = 0.5 + Math.sin(t * 6) * 0.3; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(p.x, p.y, 30 + Math.sin(t * 6) * 4, 12, 0, 0, G.TAU); ctx.stroke(); ctx.globalAlpha = 1;
};

// ── 문 (다음 방 보상 미리보기) ──
G.drawAltar = (ctx, a, t) => {
  const x = a.x, y = a.y;
  G.poly(ctx, [[x - 50, y], [x - 44, y - 46], [x + 44, y - 46], [x + 50, y]], '#8a7a6a', OL, 3);
  G.poly(ctx, [[x - 60, y - 44], [x - 60, y - 58], [x + 60, y - 58], [x + 60, y - 44]], '#c2b098', OL, 3);
  ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.fillRect(x - 30, y - 36, 60, 20);
  for (const cx of [-42, 42]) {
    ctx.fillStyle = '#f5ecd7'; ctx.fillRect(x + cx - 4, y - 80, 8, 22); ctx.strokeStyle = OL; ctx.lineWidth = 2; ctx.strokeRect(x + cx - 4, y - 80, 8, 22);
    if (!a.used) { G.glow(ctx, x + cx, y - 86, 26, '#ffb020', 0.8); G.ell(ctx, x + cx, y - 86, 3.5, 6 + Math.sin(t * 10 + cx) * 1.5, '#fff1a8', null); }
  }
  if (!a.used) { G.glow(ctx, x, y - 105, 80, '#ff9f43', 0.35); ctx.font = '34px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('📜', x, y - 105 + Math.sin(t * 3) * 5); }
};
G.REWARD_ICON = { altar: ['🕯️', '#ff9f43', '기도의 제단'], card: ['🃏', '#ffd166', '축복 카드'], gold: ['🪙', '#ffcf3f', '금화 꾸러미'], heal: ['💧', '#6fd3ff', '회복의 샘'], item: ['🎁', '#b06cff', '장비 상자'], shop: ['🛒', '#7bd389', '상점'], boss: ['💀', '#ff5a5a', '보스'], exit: ['✨', '#fff1a8', '교회 정화'] };
G.drawDoor = (ctx, d, th, t) => {
  const [icon, c] = G.REWARD_ICON[d.reward] || G.REWARD_ICON.card;
  const x = d.x, y = d.y, w = 90, h = 130;
  ctx.fillStyle = G.shade(th.wall, -0.25); ctx.strokeStyle = OL; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(x - w / 2 - 14, y); ctx.lineTo(x - w / 2 - 14, y - h); ctx.arc(x, y - h, w / 2 + 14, Math.PI, 0); ctx.lineTo(x + w / 2 + 14, y); ctx.closePath(); ctx.fill(); ctx.stroke();
  const g = ctx.createLinearGradient(0, y - h - w / 2, 0, y);
  g.addColorStop(0, d.open ? c : '#1a1420'); g.addColorStop(1, d.open ? 'rgba(255,255,255,0.9)' : '#0d0a10');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.lineTo(x - w / 2, y - h); ctx.arc(x, y - h, w / 2, Math.PI, 0); ctx.lineTo(x + w / 2, y); ctx.closePath(); ctx.fill(); ctx.stroke();
  if (!d.open) { ctx.strokeStyle = '#4a3f55'; ctx.lineWidth = 5; for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(x + i * 24, y); ctx.lineTo(x + i * 24, y - h - 20); ctx.stroke(); } }
  else G.glow(ctx, x, y - 60, 110, c, 0.4 + Math.sin(t * 4) * 0.1);
  const b = Math.sin(t * 3) * 5;
  G.ell(ctx, x, y - h - 70 + b, 26, 26, 'rgba(20,10,30,0.7)', c, 3);
  ctx.font = '28px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(icon, x, y - h - 70 + b);
};

// ── 투사체 ──
G.drawShot = (ctx, b) => {
  const x = b.x, y = b.y - (b.h ?? 18);
  switch (b.kind) {
    case 'arrow': {
      const a = Math.atan2(b.vy, b.vx);
      ctx.save(); ctx.translate(x, y); ctx.rotate(a);
      ctx.strokeStyle = 'rgba(255,240,180,0.5)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-30, 0); ctx.lineTo(0, 0); ctx.stroke();
      ctx.strokeStyle = OL; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(8, 0); ctx.stroke();
      ctx.strokeStyle = '#f7e1a1'; ctx.lineWidth = 1.5; ctx.stroke();
      poly(ctx, [[8, -4], [15, 0], [8, 4]], b.color || '#f2c94c', OL, 1.5); ctx.restore(); break;
    }
    case 'wave': {
      const a = Math.atan2(b.vy, b.vx);
      ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = b.color || 'rgba(160,210,255,0.85)'; ctx.beginPath(); ctx.ellipse(0, 0, b.r * 0.7, b.r * 1.4, 0, -Math.PI / 2, Math.PI / 2); ctx.ellipse(-b.r * 0.3, 0, b.r * 0.45, b.r * 1.2, 0, Math.PI / 2, -Math.PI / 2, true); ctx.fill(); ctx.restore(); break;
    }
    case 'coin': G.ell(ctx, x, y, b.r, b.r, '#ffd34d', '#8a5a00', 2.5); ctx.fillStyle = '#8a5a00'; ctx.font = `${b.r * 1.3}px Jua`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('$', x, y + 1); break;
    case 'heart': ctx.font = `${b.r * 2.4}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('💗', x, y); break;
    default: {
      const c = b.color || (b.team === 'e' ? '#ff4d6d' : '#b18cff');
      G.glow(ctx, x, y, b.r * 3, c, 0.6);
      G.ell(ctx, x, y, b.r, b.r, c, b.team === 'e' ? '#3a0a14' : '#fff', 2);
      ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.arc(x - b.r * 0.25, y - b.r * 0.25, b.r * 0.4, 0, G.TAU); ctx.fill();
    }
  }
};
