'use strict';
// ───────── 아이소메트릭 투영 + 펜&잉크 질감 배경 (바닥·벽·절벽·소품) ─────────
const IC = Math.SQRT1_2;
G.proj = (x, y) => ({ x: (x - y) * IC, y: (x + y) * IC * 0.5 });
G.unproj = (sx, sy) => { const a = sx / IC, b = sy / (IC * 0.5); return { x: (a + b) / 2, y: (b - a) / 2 }; };
// 화면 방향(스틱/WASD) → 월드 방향 (크기 유지)
G.isoDir = (dx, dy) => { const m = Math.hypot(dx, dy); if (!m) return { x: 0, y: 0 }; const w = G.unproj(dx, dy), l = Math.hypot(w.x, w.y), k = m * (1 + 0.4 * (dy / m) * (dy / m)); return { x: w.x / l * k, y: w.y / l * k }; }; // 세로 이동이 화면에서 느려 보이지 않게 보정
// 월드 각도 → 화면 각도
G.scrAng = a => Math.atan2((Math.cos(a) + Math.sin(a)) * 0.5, Math.cos(a) - Math.sin(a));
G.ISO_C = IC;

// 지역별 어두운 팔레트 (하데스풍: 깊은 그림자 + 따뜻한 불빛)
const PAL = (floorA, floorB, joint, wall, wallDark, trim, accent, fire, moss, ambient, grade, voidC, decor) => ({ floorA, floorB, joint, wall, wallDark, trim, accent, fire, moss, ambient, grade, void: voidC, decor });
G.ISO_PAL = {
  marble: PAL('#3d5752', '#354c48', '#141f1d', '#2f4440', '#121b1a', '#c9a24e', '#e6c068', '#ffb04a', '#2f5a2c', 'rgba(3,9,10,0.6)', '#1f6b66', '#05090a', ['plant', 'plant', 'urn', 'rubble', 'candles']),
  prison: PAL('#3e4553', '#363c49', '#13161c', '#2b313c', '#0f1217', '#71839b', '#8fc7ff', '#7cc4ff', null, 'rgba(2,5,12,0.66)', '#2a4f7a', '#040509', ['rubble', 'rubble', 'urn', 'candles']),
  altar: PAL('#4f302d', '#462a27', '#1c0f0e', '#3c211f', '#170b0a', '#c97c3c', '#ff7a45', '#ff8a3d', null, 'rgba(10,3,2,0.6)', '#7a2a1a', '#090303', ['urn', 'candles', 'candles', 'rubble']),
  purple: PAL('#40314b', '#382b42', '#170f1d', '#2e2337', '#120c17', '#b47ed8', '#d39bff', '#c77dff', '#3a2f55', 'rgba(7,3,11,0.62)', '#5a2a7a', '#06030a', ['plant', 'crystal', 'urn', 'candles']),
  ash: PAL('#40413a', '#383932', '#181914', '#30312b', '#121310', '#8c8e6c', '#cfe07a', '#d7f07a', '#3d4a2a', 'rgba(5,6,3,0.64)', '#4a5a2a', '#060704', ['rubble', 'rubble', 'plant', 'urn']),
  door: PAL('#41526a', '#394a60', '#161e2b', '#2f3c52', '#111722', '#dcc57c', '#ffe28a', '#ffd27a', null, 'rgba(3,6,13,0.56)', '#2a4a7a', '#04060b', ['urn', 'candles', 'crystal', 'rubble']),
  gold: PAL('#3b524a', '#344842', '#151f1b', '#3b3725', '#17150c', '#d6b24c', '#ffd166', '#ffc24a', '#4a5a2a', 'rgba(5,7,3,0.58)', '#5a6a2a', '#060704', ['urn', 'urn', 'plant', 'candles']),
  void: PAL('#2b2442', '#26203b', '#0f0c1a', '#1e1832', '#0a0813', '#8c71d8', '#b8a1ff', '#a98bff', null, 'rgba(3,2,9,0.68)', '#3a2a7a', '#030208', ['crystal', 'crystal', 'rubble']),
  babylon: PAL('#4c232a', '#441f25', '#1b0b0e', '#3c1b21', '#17080b', '#e2b242', '#ffcf4d', '#ffb03a', null, 'rgba(9,2,3,0.58)', '#7a2a2a', '#080203', ['urn', 'urn', 'candles', 'rubble']),
  heaven: PAL('#252c55', '#20264c', '#0c0f22', '#1b2042', '#0a0c1c', '#eadba2', '#ffe9a8', '#fff0b8', null, 'rgba(2,3,12,0.58)', '#2a3a8a', '#02030b', ['crystal', 'candles', 'crystal']),
};

const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
const INK = '#07050a';
G.WALL_HH = 190;

function medallion(g, x, y, R, pal) {
  g.save(); g.translate(x, y);
  g.fillStyle = 'rgba(0,0,0,0.28)'; g.beginPath(); g.arc(0, 0, R * 1.03, 0, G.TAU); g.fill();
  g.strokeStyle = pal.trim; g.globalAlpha = 0.6;
  for (const [rr, lw] of [[R, 7], [R * 0.93, 2], [R * 0.62, 3], [R * 0.56, 1.5], [R * 0.22, 2]]) { g.lineWidth = lw; g.beginPath(); g.arc(0, 0, rr, 0, G.TAU); g.stroke(); }
  g.lineWidth = 1.5; g.globalAlpha = 0.35;
  for (let k = 0; k < 28; k++) { const a = k * G.TAU / 28; g.beginPath(); g.moveTo(Math.cos(a) * R * 0.62, Math.sin(a) * R * 0.62); g.lineTo(Math.cos(a) * R * 0.93, Math.sin(a) * R * 0.93); g.stroke(); }
  g.globalAlpha = 0.7; g.fillStyle = pal.trim;
  for (let k = 0; k < 7; k++) { // 일곱 금촛대 문양 (계 1:12)
    const a = k * G.TAU / 7 - Math.PI / 2, lx = Math.cos(a) * R * 0.78, ly = Math.sin(a) * R * 0.78;
    g.save(); g.translate(lx, ly); g.rotate(a + Math.PI / 2);
    g.fillRect(-2, -10, 4, 20); g.fillRect(-9, 8, 18, 4);
    g.beginPath(); g.moveTo(0, -24); g.quadraticCurveTo(7, -14, 0, -10); g.quadraticCurveTo(-7, -14, 0, -24); g.fill();
    g.restore();
  }
  g.globalAlpha = 0.45; g.beginPath();
  for (let i = 0; i < 14; i++) { const a = -Math.PI / 2 + i * Math.PI / 7, rr = i % 2 ? R * 0.09 : R * 0.2; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  g.closePath(); g.fill();
  g.restore();
}
function leaf(g, x, y, a, len, wid, col, hi) {
  g.save(); g.translate(x, y); g.rotate(a);
  g.fillStyle = col; g.beginPath(); g.ellipse(len / 2, 0, len / 2, wid, 0, 0, G.TAU); g.fill();
  g.strokeStyle = hi; g.lineWidth = 1; g.beginPath(); g.moveTo(2, 0); g.lineTo(len * 0.9, 0); g.stroke();
  g.restore();
}
function buildFloor(W, pal) {
  const w = W.w, h = W.h, c = mk(w, h), g = c.getContext('2d');
  g.fillStyle = pal.joint; g.fillRect(0, 0, w, h);
  const S = 96;
  for (let y = 0; y < h; y += S) {
    let x = -G.rand(0, S);
    while (x < w) {
      const sw = S * G.pick([1, 1, 1.5, 2]);
      g.fillStyle = G.chance(0.5) ? pal.floorA : pal.floorB; g.fillRect(x + 3, y + 3, sw - 6, S - 6);
      g.fillStyle = `rgba(${G.chance(0.5) ? '255,255,255' : '0,0,0'},${G.rand(0.02, 0.09)})`; g.fillRect(x + 3, y + 3, sw - 6, S - 6);
      g.fillStyle = 'rgba(255,255,255,0.07)'; g.fillRect(x + 3, y + 3, sw - 6, 3); g.fillRect(x + 3, y + 3, 3, S - 6);
      g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x + 3, y + S - 6, sw - 6, 3); g.fillRect(x + sw - 6, y + 3, 3, S - 6);
      if (G.chance(0.35)) { g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 1.6; g.beginPath(); let px = x + G.rand(10, sw - 10), py = y + G.rand(10, S - 10); g.moveTo(px, py); for (let k = 0; k < 5; k++) { px += G.rand(-20, 20); py += G.rand(-20, 20); g.lineTo(px, py); } g.stroke(); }
      x += sw;
    }
  }
  for (let i = 0; i < 45; i++) {
    const x = G.rand(0, w), y = G.rand(0, h), r = G.rand(40, 140), gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(0,0,0,${G.rand(0.1, 0.25)})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  medallion(g, w / 2, h / 2, Math.min(w, h) * 0.27, pal);
  if (pal.moss) {
    for (let i = 0; i < 220; i++) {
      const e = G.randi(0, 3), m = Math.abs(G.rand(-1, 1)) * 80;
      const x = e === 0 ? m : e === 1 ? w - m : G.rand(0, w), y = e === 2 ? m : e === 3 ? h - m : G.rand(0, h);
      for (let k = 0; k < 4; k++) leaf(g, x + G.rand(-10, 10), y + G.rand(-10, 10), G.rand(0, G.TAU), G.rand(14, 26), G.rand(3.5, 6), G.chance(0.5) ? pal.moss : G.shade(pal.moss, 0.15), 'rgba(0,0,0,0.25)');
    }
  }
  const E = 90;
  for (const [x0, y0, x1, y1, rx, ry, rw, rh] of [[0, 0, 0, E, 0, 0, w, E], [0, h, 0, h - E, 0, h - E, w, E], [0, 0, E, 0, 0, 0, E, h], [w, 0, w - E, 0, w - E, 0, E, h]]) {
    const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(rx, ry, rw, rh);
  }
  g.strokeStyle = INK; g.lineWidth = 8; g.strokeRect(0, 0, w, h);
  return c;
}
function buildWall(L, pal, avoid) {
  const H = G.WALL_HH, c = mk(L, H), g = c.getContext('2d'), torches = [];
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, pal.wallDark); gr.addColorStop(0.55, pal.wall); gr.addColorStop(1, G.shade(pal.wallDark, -0.2));
  g.fillStyle = gr; g.fillRect(0, 0, L, H);
  for (let r = 0, y = 30; y < H - 20; y += 32, r++) for (let x = (r % 2) * 42 - 42; x < L; x += 84) {
    g.fillStyle = `rgba(${G.chance(0.5) ? '255,255,255' : '0,0,0'},${G.rand(0.02, 0.08)})`; g.fillRect(x + 2, y + 2, 80, 28);
    g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(x + 2, y + 2, 80, 2); g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(x + 2, y + 28, 80, 2); g.fillRect(x + 80, y + 2, 2, 28);
  }
  for (let x = 150; x < L - 100; x += 300) {
    if (avoid(x)) continue;
    g.fillStyle = G.shade(pal.wallDark, -0.3); g.beginPath(); g.moveTo(x - 46, H - 18); g.lineTo(x - 46, 92); g.arc(x, 92, 46, Math.PI, 0); g.lineTo(x + 46, H - 18); g.fill();
    g.strokeStyle = pal.trim; g.globalAlpha = 0.55; g.lineWidth = 3; g.stroke(); g.globalAlpha = 1;
    if (G.chance(0.55)) { // 석상 실루엣
      g.fillStyle = G.shade(pal.wall, 0.12);
      g.beginPath(); g.ellipse(x, 78, 11, 13, 0, 0, G.TAU); g.fill();
      g.beginPath(); g.moveTo(x - 9, 88); g.quadraticCurveTo(x - 24, 120, x - 22, H - 24); g.lineTo(x + 22, H - 24); g.quadraticCurveTo(x + 24, 120, x + 9, 88); g.fill();
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x + 2, 90, 20, H - 116);
    } else { // 깃발
      g.fillStyle = G.shade(pal.accent, -0.45); g.fillRect(x - 24, 56, 48, 100);
      g.beginPath(); g.moveTo(x - 24, 156); g.lineTo(x, 140); g.lineTo(x + 24, 156); g.fill();
      g.strokeStyle = pal.trim; g.lineWidth = 2; g.strokeRect(x - 20, 60, 40, 86);
      g.fillStyle = pal.trim; g.beginPath(); g.arc(x, 96, 9, 0, G.TAU); g.fill();
    }
    for (const tx of [x - 150]) if (tx > 40 && !avoid(tx)) {
      g.fillStyle = '#2a1d12'; g.fillRect(tx - 4, 96, 8, 26); g.fillStyle = pal.trim; g.fillRect(tx - 9, 92, 18, 6);
      torches.push({ u: tx, z: H - 92 + 8 });
    }
  }
  g.fillStyle = G.shade(pal.wallDark, -0.1); g.fillRect(0, 0, L, 24);
  g.fillStyle = pal.trim; g.globalAlpha = 0.45; g.fillRect(0, 20, L, 3); g.globalAlpha = 1;
  const bb = g.createLinearGradient(0, H - 26, 0, H); bb.addColorStop(0, 'rgba(0,0,0,0)'); bb.addColorStop(1, 'rgba(0,0,0,0.6)'); g.fillStyle = bb; g.fillRect(0, H - 26, L, 26);
  g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 2); g.lineTo(L, 2); g.stroke();
  return { canvas: c, torches };
}
function buildCliff(L, pal) {
  const H = 130, c = mk(L, H), g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, G.shade(pal.wall, 0.05)); gr.addColorStop(0.45, pal.wallDark); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, L, H);
  g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 2;
  for (let x = 10; x < L; x += G.rand(18, 46)) { g.beginPath(); g.moveTo(x, 8); g.lineTo(x + G.rand(-8, 8), G.rand(40, 110)); g.stroke(); }
  g.fillStyle = pal.floorB; g.fillRect(0, 0, L, 9);
  g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(0, 0, L, 2);
  g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 9); g.lineTo(L, 9); g.stroke();
  return c;
}
function makeDecor(W, pal) {
  const out = [], w = W.w, h = W.h;
  const ok = (x, y) => !(y < 190 && Math.abs(x - w / 2) < 330) && Math.hypot(x - w / 2, y - (h - 90)) > 170 && !W.pillars.some(p => Math.hypot(p.x - x, p.y - y) < p.r + 50) && !out.some(o => Math.hypot(o.x - x, o.y - y) < 60);
  for (let i = 0, tries = 0; i < 16 && tries < 500; tries++) {
    const e = G.randi(0, 3), m = G.rand(30, 95);
    const x = e === 0 ? m : e === 1 ? w - m : G.rand(40, w - 40), y = e === 2 ? m : e === 3 ? h - m : G.rand(40, h - 40);
    if (!ok(x, y)) continue;
    out.push({ kind: G.pick(pal.decor), x, y, s: G.rand(0.85, 1.25), seed: G.rand(0, 99) }); i++;
  }
  for (const [x, y] of [[70, 70], [w - 80, 70], [70, h - 80]]) out.push({ kind: 'brazier', x, y, s: 1, seed: G.rand(0, 99) });
  return out;
}
G.buildIsoRoom = W => {
  const pal = G.ISO_PAL[W.stage.theme.deco] || G.ISO_PAL.marble, cx = W.w / 2;
  for (const p of W.pillars) if (!p.kind) { p.kind = W.type === 'boss' ? (p.y < W.h / 2 ? 'brazier' : 'statue') : G.pick(['column', 'column', 'statue', 'brazier']); p.seed = G.rand(0, 99); }
  const R = buildWall(W.w, pal, u => Math.abs(u - cx) < 300), Lw = buildWall(W.h, pal, () => false);
  const torches = R.torches.map(t => ({ x: t.u, y: 0, z: t.z })).concat(Lw.torches.map(t => ({ x: 0, y: t.u, z: t.z })));
  const motes = Array.from({ length: 70 }, () => ({ x: G.rand(0, G.W), y: G.rand(0, G.H), s: G.rand(0.3, 1), p: G.rand(0, 9) }));
  return { pal, floor: buildFloor(W, pal), wallR: R.canvas, wallL: Lw.canvas, cliffR: buildCliff(W.h, pal), cliffL: buildCliff(W.w, pal), torches, decor: makeDecor(W, pal), motes };
};

// ───────── 소품 그리기 (화면 좌표, 바닥 기준점) ─────────
const isoBox = (ctx, x, y, r, hgt, top, side) => {
  ctx.lineWidth = 2.5; ctx.strokeStyle = INK;
  ctx.fillStyle = G.shade(side, -0.25); ctx.beginPath(); ctx.moveTo(x - r, y - hgt); ctx.lineTo(x, y + r / 2 - hgt); ctx.lineTo(x, y + r / 2); ctx.lineTo(x - r, y); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = G.shade(side, -0.5); ctx.beginPath(); ctx.moveTo(x + r, y - hgt); ctx.lineTo(x, y + r / 2 - hgt); ctx.lineTo(x, y + r / 2); ctx.lineTo(x + r, y); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = top; ctx.beginPath(); ctx.moveTo(x, y - r / 2 - hgt); ctx.lineTo(x + r, y - hgt); ctx.lineTo(x, y + r / 2 - hgt); ctx.lineTo(x - r, y - hgt); ctx.closePath(); ctx.fill(); ctx.stroke();
};
G.isoBox = isoBox;
const drop = (ctx, x, y, w, h) => { ctx.beginPath(); ctx.moveTo(x, y - h); ctx.bezierCurveTo(x + w, y - h * 0.45, x + w, y, x, y); ctx.bezierCurveTo(x - w, y, x - w, y - h * 0.45, x, y - h); ctx.fill(); };
G.isoFlame = (ctx, x, y, s, t, col, seed = 0) => {
  const f = 1 + Math.sin(t * 17 + seed) * 0.1 + Math.sin(t * 29 + seed * 2) * 0.06;
  G.glow(ctx, x, y - 8 * s, 40 * s, col, 0.6);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.85; ctx.fillStyle = col; drop(ctx, x, y, 10 * s, 30 * s * f);
  ctx.globalAlpha = 0.9; ctx.fillStyle = '#fff1c2'; drop(ctx, x, y + 1, 5 * s, 17 * s * f);
  ctx.restore();
};
// 반환: 불꽃 위치 목록(발광 레이어에서 그림)
G.drawIsoProp = (ctx, p, x, y, t, pal) => {
  const s = p.s || 1, flames = [];
  switch (p.kind) {
    case 'column': {
      const r = p.r || 26, h = p.h || 140;
      isoBox(ctx, x, y, r * 1.45, 18, G.shade(pal.wall, 0.15), pal.wall);
      const gr = ctx.createLinearGradient(x - r, 0, x + r, 0);
      gr.addColorStop(0, G.shade(pal.wall, 0.28)); gr.addColorStop(0.4, G.shade(pal.wall, 0.12)); gr.addColorStop(1, G.shade(pal.wallDark, -0.3));
      ctx.fillStyle = gr; ctx.fillRect(x - r, y - 18 - h, r * 2, h);
      ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2;
      for (const k of [-0.5, 0, 0.5]) { ctx.beginPath(); ctx.moveTo(x + k * r, y - 22); ctx.lineTo(x + k * r, y - 14 - h); ctx.stroke(); }
      ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - r, y - 18); ctx.lineTo(x - r, y - 18 - h); ctx.moveTo(x + r, y - 18); ctx.lineTo(x + r, y - 18 - h); ctx.stroke();
      if (p.broken) { ctx.fillStyle = G.shade(pal.wall, 0.2); ctx.beginPath(); ctx.moveTo(x - r, y - 18 - h); ctx.lineTo(x - r * 0.3, y - 30 - h); ctx.lineTo(x + r * 0.3, y - 14 - h); ctx.lineTo(x + r, y - 26 - h); ctx.lineTo(x + r, y - 10 - h); ctx.lineTo(x - r, y - 10 - h); ctx.fill(); ctx.stroke(); }
      else isoBox(ctx, x, y - 18 - h + 4, r * 1.5, 16, G.shade(pal.wall, 0.2), pal.wall);
      break;
    }
    case 'statue': {
      isoBox(ctx, x, y, 34, 48, G.shade(pal.wall, 0.15), pal.wall);
      const by = y - 48, sc = G.shade(pal.wall, 0.22);
      ctx.fillStyle = sc; ctx.strokeStyle = INK; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x - 10, by - 80); ctx.quadraticCurveTo(x - 30, by - 40, x - 24, by); ctx.lineTo(x + 24, by); ctx.quadraticCurveTo(x + 30, by - 40, x + 10, by - 80); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(x, by - 92, 13, 15, 0, 0, G.TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.moveTo(x + 4, by - 78); ctx.quadraticCurveTo(x + 26, by - 40, x + 22, by); ctx.lineTo(x + 4, by); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 2; for (const k of [-10, 0, 10]) { ctx.beginPath(); ctx.moveTo(x + k * 0.5, by - 70); ctx.lineTo(x + k, by - 4); ctx.stroke(); }
      ctx.strokeStyle = pal.trim; ctx.lineWidth = 2; ctx.globalAlpha = 0.6; ctx.beginPath(); ctx.moveTo(x - 30, y - 30); ctx.lineTo(x, y - 15); ctx.lineTo(x + 30, y - 30); ctx.stroke(); ctx.globalAlpha = 1;
      break;
    }
    case 'brazier': {
      isoBox(ctx, x, y, 20 * s, 54 * s, G.shade(pal.wall, 0.1), pal.wall);
      const by = y - 54 * s;
      ctx.fillStyle = '#3a2614'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x - 30 * s, by - 18 * s); ctx.lineTo(x + 30 * s, by - 18 * s); ctx.lineTo(x + 16 * s, by + 4); ctx.lineTo(x - 16 * s, by + 4); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = pal.trim; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x - 26 * s, by - 12 * s); ctx.lineTo(x + 26 * s, by - 12 * s); ctx.stroke();
      ctx.fillStyle = '#ff6a1a'; ctx.beginPath(); ctx.ellipse(x, by - 18 * s, 27 * s, 8 * s, 0, 0, G.TAU); ctx.fill();
      flames.push({ x, y: by - 18 * s, s: 1.25 * s, seed: p.seed || 0, col: pal.fire, light: 380 });
      break;
    }
    case 'plant': {
      const col = pal.moss || '#2f4a2c';
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(x, y, 26 * s, 11 * s, 0, 0, G.TAU); ctx.fill();
      for (let k = 0; k < 11; k++) {
        const a = -Math.PI + (k / 10) * Math.PI + Math.sin(t * 1.5 + k + (p.seed || 0)) * 0.05;
        ctx.save(); ctx.translate(x, y - 4); ctx.rotate(a);
        ctx.fillStyle = k % 2 ? col : G.shade(col, 0.18); ctx.strokeStyle = INK; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.ellipse(18 * s, 0, 19 * s, 6 * s, 0, 0, G.TAU); ctx.fill(); ctx.stroke(); ctx.restore();
      }
      break;
    }
    case 'urn': {
      const c = pal === G.ISO_PAL.babylon || pal === G.ISO_PAL.gold ? '#9a7426' : '#6e4632';
      ctx.fillStyle = c; ctx.strokeStyle = INK; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x - 9 * s, y - 52 * s); ctx.quadraticCurveTo(x - 26 * s, y - 30 * s, x - 10 * s, y); ctx.lineTo(x + 10 * s, y); ctx.quadraticCurveTo(x + 26 * s, y - 30 * s, x + 9 * s, y - 52 * s); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillRect(x - 11 * s, y - 60 * s, 22 * s, 9 * s); ctx.strokeRect(x - 11 * s, y - 60 * s, 22 * s, 9 * s);
      ctx.fillStyle = pal.trim; ctx.globalAlpha = 0.7; ctx.fillRect(x - 19 * s, y - 32 * s, 38 * s, 5 * s); ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.moveTo(x + 2, y - 50 * s); ctx.quadraticCurveTo(x + 22 * s, y - 30 * s, x + 9 * s, y); ctx.lineTo(x + 2, y); ctx.fill();
      break;
    }
    case 'rubble': {
      for (let k = 0; k < 5; k++) {
        const ox = Math.sin(k * 2.3 + (p.seed || 0)) * 22 * s, oy = Math.cos(k * 1.7 + (p.seed || 0)) * 9 * s, r = (7 + (k % 3) * 4) * s;
        ctx.fillStyle = G.shade(pal.wall, k % 2 ? 0.12 : 0); ctx.strokeStyle = INK; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x + ox - r, y + oy); ctx.lineTo(x + ox - r * 0.6, y + oy - r); ctx.lineTo(x + ox + r * 0.7, y + oy - r * 0.8); ctx.lineTo(x + ox + r, y + oy); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      break;
    }
    case 'candles': {
      for (const [ox, oy, hh] of [[-12, 2, 22], [4, -4, 30], [14, 4, 16]]) {
        ctx.fillStyle = '#e9dcc2'; ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.fillRect(x + ox - 4, y + oy - hh, 8, hh); ctx.strokeRect(x + ox - 4, y + oy - hh, 8, hh);
        flames.push({ x: x + ox, y: y + oy - hh, s: 0.45, seed: ox + (p.seed || 0), col: pal.fire, light: 150 });
      }
      break;
    }
    case 'crystal': {
      for (const [ox, hh, w2] of [[-10, 34, 8], [6, 50, 10], [16, 24, 7]]) {
        ctx.fillStyle = G.shade(pal.accent, -0.35); ctx.strokeStyle = INK; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x + ox - w2, y); ctx.lineTo(x + ox, y - hh * s); ctx.lineTo(x + ox + w2, y); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.beginPath(); ctx.moveTo(x + ox - w2 * 0.6, y); ctx.lineTo(x + ox, y - hh * s); ctx.lineTo(x + ox, y); ctx.fill();
      }
      flames.push({ x, y: y - 26 * s, glowOnly: true, col: pal.accent, light: 170 });
      break;
    }
  }
  return flames;
};

// ───────── 벽에 박힌 문 (벽 평면 좌표에서 그림) ─────────
G.drawIsoDoor = (ctx, d, pal, t) => {
  const meta = G.REWARD_ICON[d.reward] || G.REWARD_ICON.card, c = meta[1], u = d.x, w = 100, h = 108;
  ctx.fillStyle = G.shade(pal.wallDark, -0.2); ctx.strokeStyle = INK; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(u - w / 2 - 18, 0); ctx.lineTo(u - w / 2 - 18, -h); ctx.arc(u, -h, w / 2 + 18, Math.PI, 0); ctx.lineTo(u + w / 2 + 18, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  const gr = ctx.createLinearGradient(0, -h - w / 2, 0, 0);
  gr.addColorStop(0, d.open ? c : '#0d0a10'); gr.addColorStop(0.7, d.open ? G.shade(c, 0.5) : '#060407'); gr.addColorStop(1, d.open ? '#fff8e0' : '#060407');
  ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(u - w / 2, 0); ctx.lineTo(u - w / 2, -h); ctx.arc(u, -h, w / 2, Math.PI, 0); ctx.lineTo(u + w / 2, 0); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = pal.trim; ctx.lineWidth = 3; ctx.stroke();
  if (!d.open) { ctx.strokeStyle = '#3a3040'; ctx.lineWidth = 6; for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(u + i * 26, 0); ctx.lineTo(u + i * 26, -h - 30); ctx.stroke(); } }
  else { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.25 + Math.sin(t * 4) * 0.08; ctx.fillStyle = c; ctx.fillRect(u - w / 2, -h * 0.6, w, h * 0.6); ctx.restore(); }
};
