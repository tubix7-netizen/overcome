'use strict';
// ───────── 그래픽 공용 도구 (색 · 도형 · 빛 · 불꽃) ─────────
G.OL = '#140c12';
const _hexCache = new Map();
G.rgb = c => {
  if (_hexCache.has(c)) return _hexCache.get(c);
  let r = 255, g = 255, b = 255;
  if (c[0] === '#') {
    let h = c.slice(1); if (h.length === 3) h = h.split('').map(x => x + x).join('');
    const n = parseInt(h.slice(0, 6), 16); r = n >> 16; g = (n >> 8) & 255; b = n & 255;
  } else { const m = c.match(/[\d.]+/g); if (m) { r = +m[0]; g = +m[1]; b = +m[2]; } }
  const out = [r, g, b]; _hexCache.set(c, out); return out;
};
const _shade = new Map();
// amt > 0 밝게, < 0 어둡게
G.shade = (c, amt) => {
  const k = c + '|' + amt; let v = _shade.get(k); if (v) return v;
  const [r, g, b] = G.rgb(c), f = amt < 0 ? 0 : 255, t = Math.abs(amt);
  v = `rgb(${Math.round(r + (f - r) * t)},${Math.round(g + (f - g) * t)},${Math.round(b + (f - b) * t)})`; _shade.set(k, v); return v;
};
G.mix = (a, b, t) => {
  const k = a + '|' + b + '|' + t; let v = _shade.get(k); if (v) return v;
  const A = G.rgb(a), B = G.rgb(b);
  v = `rgb(${Math.round(A[0] + (B[0] - A[0]) * t)},${Math.round(A[1] + (B[1] - A[1]) * t)},${Math.round(A[2] + (B[2] - A[2]) * t)})`; _shade.set(k, v); return v;
};
G.rgba = (c, a) => { const [r, g, b] = G.rgb(c); return `rgba(${r},${g},${b},${a})`; };
G.ell = (ctx, x, y, rx, ry, fill, stroke = G.OL, lw = 2) => {
  ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, G.TAU);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
};
G.poly = (ctx, pts, fill, stroke = G.OL, lw = 2) => {
  ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
};
G.shadow = (ctx, x, y, rx, a = 0.35) => {
  const g = ctx.createRadialGradient(x, y, 0, x, y, rx);
  g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(0.7, `rgba(0,0,0,${a * 0.7})`); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.42); ctx.translate(-x, -y);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rx, 0, G.TAU); ctx.fill(); ctx.restore();
};
G.glow = (ctx, x, y, r, color, a = 0.6) => {
  if (!(r > 0) || a <= 0 || !color) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, a); ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, G.TAU); ctx.fill(); ctx.restore();
};
G.star = (ctx, x, y, r, rot = 0, inner = 0.45, n = 5) => {
  ctx.beginPath();
  for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, rr = i % 2 ? r * inner : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  ctx.closePath(); ctx.fill();
};
G.lg = (ctx, x0, y0, x1, y1, stops) => { const g = ctx.createLinearGradient(x0, y0, x1, y1); stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c)); return g; };
G.rg = (ctx, x, y, r0, r1, stops) => { const g = ctx.createRadialGradient(x, y, r0, x, y, r1); stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c)); return g; };
G.rrect = (ctx, x, y, w, h, r) => { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); };

// 불꽃 (횃불 · 화로 · 촛불) — 바깥 주황 → 안쪽 흰빛, 일렁임
G.flame = (ctx, x, y, s, t, col = '#ffb04a', seed = 0) => {
  const f = Math.sin(t * 11 + seed) * 0.12 + Math.sin(t * 17 + seed * 2) * 0.08;
  G.glow(ctx, x, y - 10 * s, 34 * s, col, 0.55);
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const layer = (w, h, c, a, sway) => {
    ctx.globalAlpha = a; ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-w, 0);
    ctx.bezierCurveTo(-w, -h * 0.45, -w * 0.3 + sway, -h * 0.6, sway * 1.6, -h * (1 + f));
    ctx.bezierCurveTo(w * 0.3 + sway, -h * 0.6, w, -h * 0.45, w, 0);
    ctx.quadraticCurveTo(0, w * 0.7, -w, 0); ctx.fill();
  };
  const sw = Math.sin(t * 7 + seed) * 2.2;
  layer(8, 26, G.shade(col, -0.05), 0.85, sw); layer(5.5, 18, G.shade(col, 0.35), 0.9, sw * 0.7); ctx.globalCompositeOperation = 'lighter'; layer(3, 10, '#fff4d0', 0.75, sw * 0.4);
  ctx.restore();
};
G.isoFlame = G.flame; // story.js 호환

// 바닥 장판용 부드러운 원 (광역 효과 바닥)
G.softDisc = (ctx, x, y, r, col, a) => {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, G.rgba(col, 0)); g.addColorStop(0.7, G.rgba(col, a * 0.5)); g.addColorStop(1, G.rgba(col, a));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, G.TAU); ctx.fill();
};
// 결정적 난수 (같은 씨앗 → 같은 결과: 방 장식 재생성 시 동일)
G.seeded = seed => { let s = (seed * 9301 + 49297) % 233280 || 1; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; };
