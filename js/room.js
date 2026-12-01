'use strict';
// ───────── 방 배경 (탑다운 3/4 시점): 바닥 · 뒷벽 · 옆벽 · 소품 · 문 ─────────
(() => {
  const TAU = Math.PI * 2;
  G.WALL_H = 150; G.WALL_CAP = 34; G.SIDE = 64; G.BOTTOM = 64;
  const T = (o) => o;
  // 지역별 팔레트
  G.ROOM_THEMES = {
    marble: T({ fA: '#958670', fB: '#887a64', grout: '#3a3128', wA: '#6c5a46', wB: '#463a2e', trim: '#d4a94e', fire: '#ffb04a', moss: '#5f7d3c', amb: 'rgba(10,6,4,0.58)', grade: '#3a5a50', tile: 'square', rug: '#6a2228', deco: ['plant', 'urn', 'rubble', 'candles', 'plant', 'urn', 'crate'] }),
    prison: T({ fA: '#6c7179', fB: '#61666e', grout: '#24272c', wA: '#4c515a', wB: '#30343b', trim: '#8a96a6', fire: '#8fc7ff', moss: '#3e4e3a', amb: 'rgba(3,6,12,0.66)', grade: '#2a4a6a', tile: 'cobble', deco: ['rubble', 'chains', 'crate', 'barrel', 'bones', 'crate'] }),
    altar: T({ fA: '#875849', fB: '#7a4e40', grout: '#2c1612', wA: '#5c2e26', wB: '#3a1a14', trim: '#d08a48', fire: '#ff7a35', moss: null, amb: 'rgba(12,3,2,0.62)', grade: '#6a2a1a', tile: 'hex', deco: ['urn', 'candles', 'candles', 'barrel', 'bones', 'urn'] }),
    purple: T({ fA: '#6c587a', fB: '#614e6e', grout: '#281c30', wA: '#483456', wB: '#2c1e36', trim: '#c79ae8', fire: '#d08aff', moss: '#4a3a62', amb: 'rgba(8,3,12,0.62)', grade: '#5a2a7a', tile: 'diamond', rug: '#3a1a4a', deco: ['plant', 'crystal', 'urn', 'candles', 'urn'] }),
    ash: T({ fA: '#75746a', fB: '#6a695f', grout: '#2a2a24', wA: '#545448', wB: '#383830', trim: '#a8aa80', fire: '#d7f07a', moss: '#4a5a32', amb: 'rgba(6,7,4,0.66)', grade: '#4a5a2a', tile: 'square', deco: ['rubble', 'bones', 'crate', 'urn', 'rubble', 'crate'] }),
    door: T({ fA: '#a4b4c6', fB: '#97a7b9', grout: '#3a4656', wA: '#6a82a0', wB: '#465a76', trim: '#ffe08a', fire: '#ffe28a', moss: null, amb: 'rgba(4,8,16,0.52)', grade: '#2a4a7a', tile: 'square', rug: '#2a3a6a', deco: ['urn', 'candles', 'crystal', 'plant', 'urn'] }),
    gold: T({ fA: '#889878', fB: '#7c8c6c', grout: '#2c3424', wA: '#686842', wB: '#44442a', trim: '#e8c04a', fire: '#ffc44a', moss: '#4a5a2a', amb: 'rgba(6,8,3,0.58)', grade: '#5a6a2a', tile: 'square', rug: '#5a4a10', deco: ['urn', 'coins', 'barrel', 'crate', 'coins', 'barrel'] }),
    void: T({ fA: '#3c3254', fB: '#352c4b', grout: '#120e1c', wA: '#2a2240', wB: '#18122a', trim: '#9c80e8', fire: '#b8a1ff', moss: null, amb: 'rgba(4,2,12,0.66)', grade: '#3a2a7a', tile: 'square', deco: ['crystal', 'crystal', 'rubble'] }),
    babylon: T({ fA: '#86383e', fB: '#793036', grout: '#280c0e', wA: '#5c1c24', wB: '#380e14', trim: '#f0c040', fire: '#ffb03a', moss: null, amb: 'rgba(10,2,3,0.60)', grade: '#7a2a2a', tile: 'diamond', rug: '#2a0a3a', deco: ['urn', 'barrel', 'candles', 'coins', 'barrel'] }),
    heaven: T({ fA: '#36468a', fB: '#30407e', grout: '#121a3c', wA: '#263264', wB: '#182046', trim: '#f0e0a0', fire: '#fff0b8', moss: null, amb: 'rgba(2,3,14,0.58)', grade: '#2a3a8a', tile: 'glass', deco: ['crystal', 'candles', 'crystal'] }),
  };
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
  const vary = (col, r, amt) => G.shade(col, (r() - 0.5) * amt);

  // ── 바닥
  // ── v1.1: 마름모 격자 바닥 (바닥 칸만 그리고, 낭떠러지는 비움)
  function buildLayFloor(W, th, r) {
    const L = W.lay, CL = G.CELL, w = W.w, h = W.h, fq = G.gfx ? G.gfx().floorQ : 1, c = mk(w * fq, h * fq), g = c.getContext('2d');
    g.scale(fq, fq);
    const rough = th.tile === 'cobble', glass = th.tile === 'glass', fine = th.tile === 'marble';
    const isF = (i, j) => { const t = L.get(i, j); return t === CL.FLOOR || t === CL.NICHE || t === CL.BLOCK; };
    const pts = (i, j, e) => [L.xy(i + e, j + e), L.xy(i + 1 - e, j + e), L.xy(i + 1 - e, j + 1 - e), L.xy(i + e, j + 1 - e)];
    const path = q => { g.beginPath(); q.forEach((p, k) => k ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); g.closePath(); };
    const all = new Path2D();
    for (let i = 0; i < L.A; i++) for (let j = 0; j < L.B; j++) if (isF(i, j)) { const q = pts(i, j, -0.004); all.moveTo(q[0].x, q[0].y); for (let k = 1; k < 4; k++) all.lineTo(q[k].x, q[k].y); all.closePath(); }
    g.fillStyle = th.grout; g.fill(all);
    const tile = (q, col, sub) => {
      path(q); g.fillStyle = col; g.fill();
      G.illustration?.tile(g, q, col, th);
      g.save(); path(q); g.clip();
      const x0 = q[0].x, y0 = q[1].y, x1 = q[2].x, y1 = q[3].y;
      const sh = g.createLinearGradient(x0, y0, x1, y1); sh.addColorStop(0, glass ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.08)'); sh.addColorStop(0.55, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(0,0,0,0.15)');
      g.fillStyle = sh; g.fillRect(x0, y0, x1 - x0, y1 - y0);
      if (fine || (!rough && r() < 0.5)) { g.strokeStyle = `rgba(${r() < 0.6 ? '255,255,255' : '0,0,0'},${0.05 + r() * 0.06})`; g.lineWidth = 0.8 + r() * 0.8; g.beginPath(); let px = x0 + r() * 20, py = (y0 + y1) / 2 + (r() - 0.5) * 30; g.moveTo(px, py); for (let k = 0; k < 5; k++) { px += (x1 - x0) / 5; py += (r() - 0.5) * 24; g.lineTo(px, py); } g.stroke(); }
      for (let k = 0; k < (rough ? 8 : sub ? 2 : 5); k++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '0,0,0'},${0.025 + r() * 0.045})`; g.beginPath(); g.arc(G.lerp(x0, x1, r()), G.lerp(y0, y1, r()), 1.5 + r() * (rough ? 9 : 6), 0, TAU); g.fill(); }
      if (r() < (rough ? 0.3 : 0.08)) { g.strokeStyle = 'rgba(0,0,0,0.32)'; g.lineWidth = 1.1; g.beginPath(); let px = G.lerp(x0, x1, 0.3 + r() * 0.4), py = G.lerp(y0, y1, 0.3 + r() * 0.4); g.moveTo(px, py); for (let k = 0; k < 4; k++) { px += (r() - 0.5) * 22; py += (r() - 0.5) * 18; g.lineTo(px, py); } g.stroke(); }
      if (glass) for (let k = 0; k < 3; k++) { g.fillStyle = `rgba(255,250,220,${0.2 + r() * 0.5})`; g.beginPath(); g.arc(G.lerp(x0, x1, r()), G.lerp(y0, y1, r()), 0.4 + r() * 1.4, 0, TAU); g.fill(); }
      g.restore();
      g.lineWidth = 1.5; g.strokeStyle = glass ? 'rgba(200,220,255,0.22)' : 'rgba(255,255,255,0.1)'; g.beginPath(); g.moveTo(q[3].x, q[3].y); g.lineTo(q[0].x, q[0].y); g.lineTo(q[1].x, q[1].y); g.stroke();
      g.strokeStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.moveTo(q[1].x, q[1].y); g.lineTo(q[2].x, q[2].y); g.lineTo(q[3].x, q[3].y); g.stroke();
    };
    const gap = (rough ? 3 : 2.2) / CL.C;
    for (let i = 0; i < L.A; i++) for (let j = 0; j < L.B; j++) {
      if (!isF(i, j)) continue;
      const base = vary((i + j) & 1 ? th.fA : th.fB, r, rough ? 0.16 : glass ? 0.06 : 0.07);
      const edge = L.get(i, j - 1) === CL.WALL || L.get(i + 1, j) === CL.WALL;
      if (!edge && !rough && r() < 0.18) { for (const [a, b] of [[0, 0], [0.5, 0], [0.5, 0.5], [0, 0.5]]) { const q = [L.xy(i + a + gap, j + b + gap), L.xy(i + a + 0.5 - gap, j + b + gap), L.xy(i + a + 0.5 - gap, j + b + 0.5 - gap), L.xy(i + a + gap, j + b + 0.5 - gap)]; tile(q, vary(base, r, 0.06), true); } }
      else tile(pts(i, j, gap), edge ? G.shade(base, -0.06) : base);
      if (!rough && !edge && r() < 0.07) { const p = L.center(i, j), q = 6; g.fillStyle = G.rgba(th.trim, 0.55); g.beginPath(); g.moveTo(p.x, p.y - q); g.lineTo(p.x + q * 1.4, p.y); g.lineTo(p.x, p.y + q); g.lineTo(p.x - q * 1.4, p.y); g.closePath(); g.fill(); }
    }
    // 꼭짓점 상감
    if (!rough) for (let i = 1; i < L.A; i++) for (let j = 1; j < L.B; j++) { if ((i + j) % 3 || !isF(i, j) || !isF(i - 1, j) || !isF(i, j - 1) || !isF(i - 1, j - 1)) continue; const p = L.xy(i, j), q = 3.6; g.fillStyle = G.rgba(th.trim, glass ? 0.75 : 0.5); g.beginPath(); g.moveTo(p.x, p.y - q); g.lineTo(p.x + q, p.y); g.lineTo(p.x, p.y + q); g.lineTo(p.x - q, p.y); g.closePath(); g.fill(); }
    // 벽 아래 그늘 · 금테, 낭떠러지 가장자리 밝은 턱
    g.save(); g.clip(all);
    for (let i = 0; i < L.A; i++) for (let j = 0; j < L.B; j++) {
      if (!isF(i, j)) continue;
      if (L.get(i, j - 1) === CL.WALL) { const a = L.xy(i, j), b = L.xy(i + 1, j), a2 = L.xy(i, j + 0.9), gr = g.createLinearGradient((a.x + b.x) / 2, (a.y + b.y) / 2, (a.x + b.x) / 2 + (a2.x - a.x), (a.y + b.y) / 2 + (a2.y - a.y)); gr.addColorStop(0, 'rgba(0,0,0,0.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; path(pts(i, j, 0)); g.fill(); const t0 = L.xy(i, j + 0.2), t1 = L.xy(i + 1, j + 0.2); g.strokeStyle = G.rgba(th.trim, rough ? 0.18 : 0.45); g.lineWidth = 1.6; g.beginPath(); g.moveTo(t0.x, t0.y); g.lineTo(t1.x, t1.y); g.stroke(); }
      if (L.get(i + 1, j) === CL.WALL) { const a = L.xy(i + 1, j), b = L.xy(i + 1, j + 1), a2 = L.xy(i + 0.1, j), gr = g.createLinearGradient((a.x + b.x) / 2, (a.y + b.y) / 2, (a.x + b.x) / 2 + (a2.x - a.x), (a.y + b.y) / 2 + (a2.y - a.y)); gr.addColorStop(0, 'rgba(0,0,0,0.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; path(pts(i, j, 0)); g.fill(); const t0 = L.xy(i + 0.8, j), t1 = L.xy(i + 0.8, j + 1); g.strokeStyle = G.rgba(th.trim, rough ? 0.18 : 0.45); g.lineWidth = 1.6; g.beginPath(); g.moveTo(t0.x, t0.y); g.lineTo(t1.x, t1.y); g.stroke(); }
      for (const [a, b, u0, v0, u1, v1] of [[-1, 0, i, j, i, j + 1], [0, 1, i, j + 1, i + 1, j + 1]]) if (L.get(i + a, j + b) === CL.VOID) { const p0 = L.xy(u0, v0), p1 = L.xy(u1, v1); g.strokeStyle = 'rgba(255,240,210,0.16)'; g.lineWidth = 3; g.beginPath(); g.moveTo(p0.x, p0.y); g.lineTo(p1.x, p1.y); g.stroke(); }
    }
    // 이끼 · 얼룩
    if (th.moss) for (let n = 0; n < 120; n++) { const i = Math.floor(r() * L.A), j = Math.floor(r() * L.B); if (!isF(i, j) || !(L.get(i, j - 1) === CL.WALL || L.get(i + 1, j) === CL.WALL || L.get(i - 1, j) === CL.VOID || L.get(i, j + 1) === CL.VOID)) continue; const p = L.xy(i + r(), j + r()); for (let k = 0; k < 3; k++) { g.fillStyle = G.rgba(k % 2 ? th.moss : G.shade(th.moss, 0.2), 0.5 + r() * 0.3); g.beginPath(); g.ellipse(p.x + (r() - 0.5) * 18, p.y + (r() - 0.5) * 14, 4 + r() * 8, 3 + r() * 5, r() * 3, 0, TAU); g.fill(); } }
    for (let n = 0; n < 18; n++) { const p = L.xy(r() * L.A, r() * L.B), rr = 30 + r() * 90, gr = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, rr); gr.addColorStop(0, `rgba(0,0,0,${0.06 + r() * 0.1})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(p.x - rr, p.y - rr, rr * 2, rr * 2); }
    if (W.stage.theme.deco === 'gold') for (let n = 0; n < 40; n++) { const p = L.xy(r() * L.A, r() * L.B); g.fillStyle = '#e8c04a'; g.beginPath(); g.ellipse(p.x, p.y, 4, 2.6, 0, 0, TAU); g.fill(); }
    // Pools of warm light follow the room, across seams and below all combat telegraphs.
    const sun = g.createRadialGradient(w*.26,h*.30,0,w*.26,h*.30,w*.60);
    sun.addColorStop(0, 'rgba(255,227,148,.27)');
    sun.addColorStop(.55, 'rgba(250,216,149,.07)');
    sun.addColorStop(1, 'rgba(250,216,149,0)');
    g.fillStyle=sun; g.fillRect(0,0,w,h);
    // 가운데 문양 (가운데 칸들이 바닥일 때)
    const mc = L.uv(L.cx, L.cy), mi = Math.floor(mc.u), mj = Math.floor(mc.v);
    let clear = true; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (L.get(mi + a, mj + b) !== CL.FLOOR) clear = false;
    if (W.paintFloor) W.paintFloor(g, th, r, medallion);
    else if (clear && W.type !== 'shop') medallion(g, L.cx, L.cy, Math.min(L.A, L.B) * CL.K * (W.type === 'boss' ? 0.5 : 0.36), th, W.type === 'boss' ? 0.85 : 0.5);
    g.restore();
    return c;
  }
  function buildFloor(W, th, r) {
    if (W.lay) return buildLayFloor(W, th, r);
    const w = W.w, h = W.h, c = mk(w, h), g = c.getContext('2d');
    g.fillStyle = th.grout; g.fillRect(0, 0, w, h);
    // ── 하데스식 마름모 타일 (v1.1): 가장자리 석판 띠 + 안쪽 마름모 판석 + 금빛 상감
    const kind = th.tile, rough = kind === 'cobble', glass = kind === 'glass', fine = kind === 'marble';
    const BAND = W.type === 'hub' ? 64 : 54, D = fine ? 58 : rough ? 44 : 50; // D = 마름모 반대각선
    // 가장자리 띠: 긴 석판
    for (const [x0, y0, x1, y1, hor] of [[0, 0, w, BAND, 1], [0, h - BAND, w, h, 1], [0, BAND, BAND, h - BAND, 0], [w - BAND, BAND, w, h - BAND, 0]]) {
      const L = hor ? x1 - x0 : y1 - y0, step = BAND * 2;
      for (let p = hor ? x0 : y0, k = 0; p < (hor ? x1 : y1); p += step, k++) {
        const sx = hor ? p : x0, sy = hor ? y0 : p, sw = hor ? Math.min(step, x1 - p) : x1 - x0, sh = hor ? y1 - y0 : Math.min(step, y1 - p);
        const col = vary(G.shade(k % 2 ? th.fA : th.fB, -0.16), r, 0.08);
        g.fillStyle = col; g.fillRect(sx + 1.5, sy + 1.5, sw - 3, sh - 3);
        g.fillStyle = 'rgba(255,255,255,0.07)'; g.fillRect(sx + 1.5, sy + 1.5, sw - 3, 2);
        g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(sx + 1.5, sy + sh - 3.5, sw - 3, 2);
        for (let q = 0; q < 5; q++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '0,0,0'},${0.03 + r() * 0.04})`; g.beginPath(); g.arc(sx + r() * sw, sy + r() * sh, 2 + r() * 8, 0, TAU); g.fill(); }
      }
    }
    // 안쪽 마름모 판석
    g.save(); g.beginPath(); g.rect(BAND, BAND, w - BAND * 2, h - BAND * 2); g.clip();
    const gap = rough ? 3.2 : 2.2;
    for (let row = -1, cy = BAND - D; cy < h + D; row++, cy += D) {
      for (let cx = BAND + ((row & 1) ? D : 0) - 2 * D; cx < w + 2 * D; cx += 2 * D) {
        const odd = row & 1, base = odd ? th.fA : th.fB;
        const col = vary(base, r, rough ? 0.16 : glass ? 0.06 : 0.07);
        const j = rough ? () => (r() - 0.5) * 5 : () => 0;
        const pts = [[cx + j(), cy - D + gap + j()], [cx + D - gap + j(), cy + j()], [cx + j(), cy + D - gap + j()], [cx - D + gap + j(), cy + j()]];
        const path = () => { g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); };
        path(); g.fillStyle = col; g.fill();
        g.save(); path(); g.clip();
        const sh = g.createLinearGradient(cx - D * 0.6, cy - D, cx + D * 0.6, cy + D);
        sh.addColorStop(0, glass ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.08)'); sh.addColorStop(0.55, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(0,0,0,0.14)');
        g.fillStyle = sh; g.fillRect(cx - D, cy - D, D * 2, D * 2);
        if (fine || (!rough && r() < 0.5)) { // 대리석 결
          g.strokeStyle = `rgba(${r() < 0.6 ? '255,255,255' : '0,0,0'},${0.05 + r() * 0.06})`; g.lineWidth = 0.8 + r() * 0.8; g.beginPath();
          let px = cx - D + r() * D * 0.6, py = cy + (r() - 0.5) * D; g.moveTo(px, py); for (let k = 0; k < 5; k++) { px += D * 0.35; py += (r() - 0.5) * D * 0.5; g.lineTo(px, py); } g.stroke();
        }
        for (let k = 0; k < (rough ? 8 : 4); k++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '0,0,0'},${0.025 + r() * 0.045})`; g.beginPath(); g.arc(cx + (r() - 0.5) * D * 1.2, cy + (r() - 0.5) * D, 1.5 + r() * (rough ? 9 : 6), 0, TAU); g.fill(); }
        if (r() < (rough ? 0.3 : 0.1)) { g.strokeStyle = 'rgba(0,0,0,0.32)'; g.lineWidth = 1.1; g.beginPath(); let px = cx + (r() - 0.5) * D, py = cy + (r() - 0.5) * D * 0.8; g.moveTo(px, py); for (let k = 0; k < 4; k++) { px += (r() - 0.5) * 22; py += (r() - 0.5) * 22; g.lineTo(px, py); } g.stroke(); }
        if (glass) for (let k = 0; k < 3; k++) { g.fillStyle = `rgba(255,250,220,${0.2 + r() * 0.5})`; g.beginPath(); g.arc(cx + (r() - 0.5) * D, cy + (r() - 0.5) * D * 0.8, 0.4 + r() * 1.4, 0, TAU); g.fill(); }
        g.restore();
        // 모서리 빛 (위쪽 두 변 밝게, 아래쪽 두 변 어둡게)
        g.lineWidth = 1.6; g.strokeStyle = glass ? 'rgba(200,220,255,0.22)' : 'rgba(255,255,255,0.1)';
        g.beginPath(); g.moveTo(pts[3][0], pts[3][1]); g.lineTo(pts[0][0], pts[0][1]); g.lineTo(pts[1][0], pts[1][1]); g.stroke();
        g.strokeStyle = 'rgba(0,0,0,0.28)'; g.beginPath(); g.moveTo(pts[1][0], pts[1][1]); g.lineTo(pts[2][0], pts[2][1]); g.lineTo(pts[3][0], pts[3][1]); g.stroke();
      }
    }
    // 금빛(쇠) 상감: 네 판석이 만나는 꼭짓점
    if (!rough) for (let row = 0, y = BAND; y < h; row++, y += D) for (let x = BAND + ((row & 1) ? 0 : D); x < w; x += 2 * D) {
      if ((row + Math.round(x / D)) % 4) continue;
      const q = glass ? 4 : 3.4; g.fillStyle = G.rgba(th.trim, glass ? 0.75 : 0.55); g.beginPath(); g.moveTo(x, y - q); g.lineTo(x + q, y); g.lineTo(x, y + q); g.lineTo(x - q, y); g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x - 0.6, y - q + 1, 1.2, 1.2);
    } else for (let row = 0, y = BAND; y < h; row++, y += D) for (let x = BAND + ((row & 1) ? 0 : D); x < w; x += 2 * D) { if ((row + Math.round(x / D)) % 3) continue; g.fillStyle = 'rgba(30,32,36,0.8)'; g.beginPath(); g.arc(x, y, 3, 0, TAU); g.fill(); g.fillStyle = 'rgba(200,210,220,0.3)'; g.beginPath(); g.arc(x - 0.8, y - 0.8, 1.2, 0, TAU); g.fill(); }
    g.restore();
    // 띠와 판석 사이 경계선 (금테)
    g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 4; g.strokeRect(BAND, BAND, w - BAND * 2, h - BAND * 2);
    g.strokeStyle = G.rgba(th.trim, rough ? 0.22 : 0.55); g.lineWidth = 1.6; g.strokeRect(BAND + 3, BAND + 3, w - BAND * 2 - 6, h - BAND * 2 - 6);
    g.strokeStyle = G.rgba(th.trim, rough ? 0.12 : 0.28); g.lineWidth = 1; g.strokeRect(BAND - 4, BAND - 4, w - BAND * 2 + 8, h - BAND * 2 + 8);
    // 중앙 양탄자 / 문양
    const cx = w / 2, cy = h / 2;
    if (th.rug && (W.type === 'shop' || W.type === 'event')) {
      const rw = Math.min(520, w * 0.4), rh = Math.min(300, h * 0.36);
      g.save(); g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 12; g.fillStyle = th.rug; g.fillRect(cx - rw / 2, cy - rh / 2, rw, rh); g.restore();
      g.strokeStyle = th.trim; g.globalAlpha = 0.75; g.lineWidth = 3; g.strokeRect(cx - rw / 2 + 10, cy - rh / 2 + 10, rw - 20, rh - 20); g.lineWidth = 1.2; g.strokeRect(cx - rw / 2 + 18, cy - rh / 2 + 18, rw - 36, rh - 36);
      g.globalAlpha = 0.35; for (let x = cx - rw / 2 + 30; x < cx + rw / 2 - 30; x += 22) { g.beginPath(); g.moveTo(x, cy - rh / 2 + 24); g.lineTo(x + 11, cy - rh / 2 + 32); g.lineTo(x + 22, cy - rh / 2 + 24); g.stroke(); g.beginPath(); g.moveTo(x, cy + rh / 2 - 24); g.lineTo(x + 11, cy + rh / 2 - 32); g.lineTo(x + 22, cy + rh / 2 - 24); g.stroke(); }
      g.globalAlpha = 1; medallion(g, cx, cy, Math.min(rw, rh) * 0.3, th, 0.7);
      for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.12})`; g.fillRect(cx - rw / 2 + r() * rw, cy - rh / 2 + r() * rh, 2, 2); }
    } else if (W.paintFloor) W.paintFloor(g, th, r, medallion);
    else medallion(g, cx, cy, Math.min(w, h) * 0.24, th, W.type === 'boss' ? 0.85 : 0.55);
    // 이끼 · 흠집 · 물웅덩이 · 데칼
    if (th.moss) for (let i = 0; i < 160; i++) {
      const e = Math.floor(r() * 4), m = Math.abs(r() - r()) * 110;
      const x = e === 0 ? m : e === 1 ? w - m : r() * w, y = e === 2 ? m : e === 3 ? h - m : r() * h;
      for (let k = 0; k < 3; k++) { g.fillStyle = G.rgba(k % 2 ? th.moss : G.shade(th.moss, 0.2), 0.55 + r() * 0.3); g.beginPath(); g.ellipse(x + (r() - 0.5) * 18, y + (r() - 0.5) * 18, 4 + r() * 8, 3 + r() * 5, r() * 3, 0, TAU); g.fill(); }
    }
    for (let i = 0; i < 22; i++) { const x = r() * w, y = r() * h, rr = 30 + r() * 90, gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, `rgba(0,0,0,${0.08 + r() * 0.12})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
    if (th.tile === 'cobble') for (let i = 0; i < 4; i++) { const x = 100 + r() * (w - 200), y = 100 + r() * (h - 200); g.fillStyle = 'rgba(60,80,110,0.35)'; g.beginPath(); g.ellipse(x, y, 40 + r() * 40, 16 + r() * 14, r(), 0, TAU); g.fill(); g.fillStyle = 'rgba(200,220,255,0.12)'; g.beginPath(); g.ellipse(x - 8, y - 4, 16, 4, 0, 0, TAU); g.fill(); }
    if (W.stage.theme.deco === 'gold') for (let i = 0; i < 40; i++) { const x = r() * w, y = r() * h; g.fillStyle = '#e8c04a'; g.beginPath(); g.ellipse(x, y, 4, 2.6, 0, 0, TAU); g.fill(); g.fillStyle = '#fff0a0'; g.fillRect(x - 1, y - 1.5, 2, 1); }
    if (W.stage.theme.deco === 'void') for (let i = 0; i < 18; i++) { const x = r() * w, y = r() * h; g.strokeStyle = G.rgba(th.trim, 0.35); g.lineWidth = 1.4; g.beginPath(); let px = x, py = y; g.moveTo(px, py); for (let k = 0; k < 5; k++) { px += (r() - 0.5) * 60; py += (r() - 0.5) * 60; g.lineTo(px, py); } g.stroke(); }
    // 벽 그림자 (뒷벽 아래, 옆벽 옆)
    const sh = (x0, y0, x1, y1, rx, ry, rw, rh, a) => { const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, `rgba(0,0,0,${a})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(rx, ry, rw, rh); };
    sh(0, 0, 0, 120, 0, 0, w, 120, 0.6); sh(0, 0, 60, 0, 0, 0, 60, h, 0.45); sh(w, 0, w - 60, 0, w - 60, 0, 60, h, 0.45); sh(0, h, 0, h - 40, 0, h - 40, w, 40, 0.35);
    return c;
  }
  function medallion(g, x, y, R, th, a) {
    g.save(); g.translate(x, y); g.globalAlpha = a;
    g.fillStyle = 'rgba(0,0,0,0.22)'; g.beginPath(); g.arc(0, 0, R * 1.04, 0, TAU); g.fill();
    g.strokeStyle = th.trim;
    for (const [rr, lw] of [[R, 5], [R * 0.93, 1.6], [R * 0.6, 2.6], [R * 0.54, 1.2], [R * 0.2, 1.8]]) { g.lineWidth = lw; g.beginPath(); g.arc(0, 0, rr, 0, TAU); g.stroke(); }
    g.lineWidth = 1.2; g.globalAlpha = a * 0.5;
    for (let k = 0; k < 28; k++) { const an = k * TAU / 28; g.beginPath(); g.moveTo(Math.cos(an) * R * 0.6, Math.sin(an) * R * 0.6); g.lineTo(Math.cos(an) * R * 0.93, Math.sin(an) * R * 0.93); g.stroke(); }
    g.globalAlpha = a; g.fillStyle = th.trim;
    for (let k = 0; k < 7; k++) { // 일곱 금촛대 (계 1:12)
      const an = k * TAU / 7 - Math.PI / 2;
      g.save(); g.translate(Math.cos(an) * R * 0.77, Math.sin(an) * R * 0.77); g.rotate(an + Math.PI / 2);
      g.fillRect(-1.8, -9, 3.6, 18); g.fillRect(-8, 7, 16, 3.6);
      g.beginPath(); g.moveTo(0, -21); g.quadraticCurveTo(6, -13, 0, -9.5); g.quadraticCurveTo(-6, -13, 0, -21); g.fill(); g.restore();
    }
    g.globalAlpha = a * 0.6; g.beginPath();
    for (let i = 0; i < 14; i++) { const an = -Math.PI / 2 + i * Math.PI / 7, rr = i % 2 ? R * 0.08 : R * 0.18; g.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); }
    g.closePath(); g.fill(); g.restore();
  }

  // ── 뒷벽 (정면)
  function buildWall(W, th, r) {
    const S = G.SIDE, L = W.w + S * 2, H = G.WALL_H, CAP = G.WALL_CAP, c = mk(L, H + CAP), g = c.getContext('2d'), torches = [];
    g.translate(0, CAP);
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, G.shade(th.wB, -0.1)); gr.addColorStop(0.5, th.wA); gr.addColorStop(1, G.shade(th.wB, -0.25));
    g.fillStyle = gr; g.fillRect(0, 0, L, H);
    for (let row = 0, y = 10; y < H - 14; y += 24, row++) for (let x = (row % 2) * 30 - 30; x < L; x += 60) {
      const sh = (r() - 0.5) * 0.14;
      g.fillStyle = sh > 0 ? `rgba(255,255,255,${sh * 0.6})` : `rgba(0,0,0,${-sh})`; g.fillRect(x + 1.5, y + 1.5, 57, 21);
      g.fillStyle = 'rgba(255,255,255,0.07)'; g.fillRect(x + 1.5, y + 1.5, 57, 2);
      g.fillStyle = 'rgba(0,0,0,0.38)'; g.fillRect(x + 1.5, y + 21.5, 57, 2); g.fillRect(x + 58.5, y + 1.5, 2, 22);
    }
    const doorXs = W._doorXs || [];
    const avoid = x => doorXs.some(dx => Math.abs(dx + S - x) < 110);
    // 기둥(벽기둥) + 사이 장식
    const step = 210;
    for (let x = S + 40; x < L - S - 20; x += step) {
      if (!avoid(x)) {
        const pg = g.createLinearGradient(x - 16, 0, x + 16, 0); pg.addColorStop(0, G.shade(th.wA, -0.25)); pg.addColorStop(0.4, G.shade(th.wA, 0.18)); pg.addColorStop(1, G.shade(th.wB, -0.3));
        g.fillStyle = pg; g.fillRect(x - 15, 6, 30, H - 12);
        g.fillStyle = 'rgba(0,0,0,0.25)'; for (const fx of [-8, 0, 8]) g.fillRect(x + fx - 1, 18, 2, H - 34);
        g.fillStyle = G.shade(th.wA, 0.12); g.fillRect(x - 20, 4, 40, 10); g.fillRect(x - 20, H - 16, 40, 10);
        g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x - 20, 13, 40, 3); g.fillRect(x - 20, H - 7, 40, 3);
      }
      const mx = x + step / 2;
      if (mx > L - S - 60 || avoid(mx)) continue;
      const kind = r();
      if (kind < 0.42) { // 벽감 + 석상
        g.fillStyle = G.shade(th.wB, -0.45); g.beginPath(); g.moveTo(mx - 34, H - 18); g.lineTo(mx - 34, 52); g.arc(mx, 52, 34, Math.PI, 0); g.lineTo(mx + 34, H - 18); g.fill();
        g.strokeStyle = G.rgba(th.trim, 0.55); g.lineWidth = 2.5; g.stroke();
        const sg = g.createLinearGradient(mx - 16, 0, mx + 16, 0); sg.addColorStop(0, G.shade(th.wA, 0.05)); sg.addColorStop(1, G.shade(th.wA, 0.35));
        g.fillStyle = sg; g.beginPath(); g.ellipse(mx, 44, 8, 10, 0, 0, TAU); g.fill();
        g.beginPath(); g.moveTo(mx - 7, 52); g.quadraticCurveTo(mx - 20, 80, mx - 16, H - 22); g.lineTo(mx + 16, H - 22); g.quadraticCurveTo(mx + 20, 80, mx + 7, 52); g.fill();
        g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.moveTo(mx + 2, 54); g.quadraticCurveTo(mx + 14, 82, mx + 12, H - 22); g.lineTo(mx + 16, H - 22); g.quadraticCurveTo(mx + 20, 80, mx + 7, 52); g.fill();
        g.fillStyle = G.shade(th.wA, 0.1); g.fillRect(mx - 22, H - 24, 44, 8);
      } else if (kind < 0.8) { // 깃발
        g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(mx - 20, 30, 44, 92);
        const bg = g.createLinearGradient(mx - 22, 0, mx + 22, 0); bg.addColorStop(0, G.shade(th.trim, -0.62)); bg.addColorStop(0.5, G.shade(th.trim, -0.45)); bg.addColorStop(1, G.shade(th.trim, -0.7));
        g.fillStyle = bg; g.beginPath(); g.moveTo(mx - 22, 26); g.lineTo(mx + 22, 26); g.lineTo(mx + 22, 112); g.lineTo(mx, 100); g.lineTo(mx - 22, 112); g.closePath(); g.fill();
        g.strokeStyle = th.trim; g.lineWidth = 2; g.beginPath(); g.moveTo(mx - 17, 30); g.lineTo(mx + 17, 30); g.lineTo(mx + 17, 104); g.lineTo(mx, 94); g.lineTo(mx - 17, 104); g.closePath(); g.stroke();
        g.fillStyle = '#3a2a1a'; g.fillRect(mx - 28, 22, 56, 5); g.fillStyle = th.trim; g.beginPath(); g.arc(mx - 28, 24.5, 3.4, 0, TAU); g.arc(mx + 28, 24.5, 3.4, 0, TAU); g.fill();
        g.save(); g.translate(mx, 62); g.fillStyle = th.trim; g.fillRect(-1.8, -14, 3.6, 28); g.fillRect(-9, -6, 18, 3.6); g.beginPath(); g.arc(0, 0, 12, 0, TAU); g.lineWidth = 1.5; g.strokeStyle = th.trim; g.stroke(); g.restore();
      } else { // 횃불만
      }
      if (!W.lay && r() < 0.75 && !avoid(x + 50)) { const tx = x + (r() < 0.5 ? 46 : -46); if (!avoid(tx)) { g.fillStyle = '#2a1d12'; g.fillRect(tx - 3, 62, 6, 22); g.fillStyle = th.trim; g.fillRect(tx - 7, 58, 14, 5); g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(tx, 90, 10, 3, 0, 0, TAU); g.fill(); torches.push({ x: tx - S, y: 0, z: H - 56 }); } }
    }
    // 처마 · 걸레받이
    g.fillStyle = G.shade(th.wA, 0.08); g.fillRect(0, 0, L, 8); g.fillStyle = th.trim; g.globalAlpha = 0.6; g.fillRect(0, 7, L, 2.5); g.globalAlpha = 1;
    g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(0, 9.5, L, 3);
    g.fillStyle = G.shade(th.wB, -0.15); g.fillRect(0, H - 12, L, 12); g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(0, H - 12, L, 2);
    // 벽 윗면 (위에서 보이는 두께)
    g.translate(0, -CAP);
    const cg = g.createLinearGradient(0, 0, 0, CAP); cg.addColorStop(0, G.shade(th.wB, -0.35)); cg.addColorStop(1, G.shade(th.wA, -0.05));
    g.fillStyle = cg; g.fillRect(0, 0, L, CAP);
    for (let x = (r() * 40) | 0; x < L; x += 48 + r() * 30) { g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x, 2, 2, CAP - 4); }
    g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(0, CAP - 3, L, 2);
    return { canvas: c, torches };
  }
  function buildCap(w, h, th, r, vertical) {
    const c = mk(w, h), g = c.getContext('2d');
    const gr = vertical ? g.createLinearGradient(0, 0, w, 0) : g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, G.shade(th.wB, -0.3)); gr.addColorStop(1, G.shade(th.wA, -0.1));
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const n = vertical ? h : w;
    for (let p = (r() * 40) | 0; p < n; p += 44 + r() * 30) { g.fillStyle = 'rgba(0,0,0,0.3)'; if (vertical) g.fillRect(2, p, w - 4, 2); else g.fillRect(p, 2, 2, h - 4); }
    for (let i = 0; i < n / 8; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '0,0,0'},${r() * 0.06})`; g.fillRect(r() * w, r() * h, 6, 6); }
    return c;
  }

  // ── 소품
  const OL = '#1a0f14';
  function layDecor(W, th, r) {
    const L = W.lay, CL = G.CELL, out = [];
    if (W.hubDecor) return W.hubDecor.map(d => Object.assign({ s: 1, seed: r() * 99, hp: 0 }, d));
    const objs = [].concat(W.stations || [], W.props3 || [], W.chests || [], [W.merchant, W.altar, W.well, W.chapel, W.npc].filter(Boolean), L.slots ? Object.values(L.slots).map(s => ({ x: s.x, y: s.y })) : []);
    const far = (x, y, d) => !objs.some(o => Math.hypot(o.x - x, o.y - y) < d) && !W.pillars.some(p => Math.hypot(p.x - x, p.y - y) < p.r + 46) && !out.some(o => Math.hypot(o.x - x, o.y - y) < 64) && Math.hypot(x - L.start.x, y - L.start.y) > 170;
    const cand = [];
    for (let i = 0; i < L.A; i++) for (let j = 0; j < L.B; j++) {
      if (L.get(i, j) !== CL.FLOOR || L.prot.has(i * L.B + j)) continue;
      if (L.get(i, j - 1) === CL.WALL) cand.push({ i, j, du: 0.5, dv: 0.22, wall: 1 });
      if (L.get(i + 1, j) === CL.WALL) cand.push({ i, j, du: 0.78, dv: 0.5, wall: 1 });
      if (L.get(i - 1, j) === CL.VOID && r() < 0.35) cand.push({ i, j, du: 0.25, dv: 0.5 });
      if (L.get(i, j + 1) === CL.VOID && r() < 0.35) cand.push({ i, j, du: 0.5, dv: 0.75 });
    }
    const secret = W.eventKind === 'secret', kinds = secret ? ['coins', 'coins', 'urn', 'candles', 'coins'] : th.deco;
    const nB = W.type === 'boss' ? 4 : W.type === 'hub' ? 0 : 3;
    const walls = G.shuffle(cand.filter(c => c.wall));
    for (const c of walls) { if (out.filter(o => o.kind === 'brazier').length >= nB) break; const p = L.xy(c.i + c.du, c.j + c.dv); if (far(p.x, p.y, 110) && !out.some(o => o.kind === 'brazier' && Math.hypot(o.x - p.x, o.y - p.y) < 420)) out.push({ kind: 'brazier', x: p.x, y: p.y, s: 1, seed: r() * 99 }); }
    const n = secret ? 14 : W.type === 'shop' || W.type === 'event' ? 8 : W.type === 'boss' ? 8 : 16;
    for (const c of G.shuffle(cand)) {
      if (out.length >= n + nB) break;
      const p = L.xy(c.i + c.du + (r() - 0.5) * 0.3, c.j + c.dv + (r() - 0.5) * 0.3); if (!far(p.x, p.y, 90)) continue;
      const kind = kinds[Math.floor(r() * kinds.length)];
      out.push({ kind, x: p.x, y: p.y, s: 0.85 + r() * 0.35, seed: r() * 99, hp: G.BREAK_HP[kind] || 0 });
    }
    return out;
  }
  function makeDecor(W, th, r) {
    if (W.lay) return layDecor(W, th, r);
    const out = [], w = W.w, h = W.h;
    const ok = (x, y, pad = 70) => !(y < 130 && (W._doorXs || []).some(dx => Math.abs(x - dx) < 150)) && Math.hypot(x - w / 2, y - (h - 90)) > 160 && !W.pillars.some(p => Math.hypot(p.x - x, p.y - y) < p.r + 46) && !out.some(o => Math.hypot(o.x - x, o.y - y) < pad);
    if (W.hubDecor) return W.hubDecor.map(d => Object.assign({ s: 1, seed: r() * 99, hp: 0 }, d));
    const n = W.type === 'hub' ? 6 : W.type === 'shop' || W.type === 'event' ? 9 : 22;
    for (let i = 0, tries = 0; i < n && tries < 600; tries++) {
      const e = Math.floor(r() * 4), m = 26 + r() * 50;
      const x = e === 0 ? m : e === 1 ? w - m : 40 + r() * (w - 80), y = e === 2 ? 26 + r() * 30 : e === 3 ? h - m : 40 + r() * (h - 80);
      if (!ok(x, y)) continue;
      const kind = th.deco[Math.floor(r() * th.deco.length)];
      out.push({ kind, x, y, s: 0.85 + r() * 0.35, seed: r() * 99, hp: G.BREAK_HP[kind] || 0 }); i++;
    }
    for (const [x, y] of [[46, 40], [w - 46, 40], [46, h - 40], [w - 46, h - 40]]) out.push({ kind: 'brazier', x, y, s: 1, seed: r() * 99 });
    return out;
  }
  G.BREAK_HP = { urn: 1, crate: 2, barrel: 2, candles: 1, crystal: 2, coins: 1 };
  G.BREAK_COL = { urn: '#9a5a30', crate: '#8a6038', barrel: '#7a4a2a', candles: '#efe2c4', crystal: '#c8a0ff', coins: '#f0c040' };
  // 소품 그리기 (발 위치 x,y 기준) → 불빛 정보 반환
  G.drawProp = (ctx, p, t, th) => {
    const x = p.x, y = p.y, s = p.s || 1, lights = [];
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    if (p.hitT > 0) { const k = p.hitT / 0.18; ctx.rotate(Math.sin(t * 70) * 0.1 * k); ctx.scale(1 + k * 0.08, 1 - k * 0.06); }
    switch (p.kind) {
      case 'crate': {
        G.shadow(ctx, 2, 0, 22, 0.45);
        ctx.fillStyle = G.lg(ctx, 0, -18, 0, 0, ['#8a6038', '#5a3a20']); ctx.fillRect(-16, -18, 32, 18); ctx.strokeStyle = OL; ctx.lineWidth = 1.5; ctx.strokeRect(-16, -18, 32, 18);
        ctx.fillStyle = G.lg(ctx, 0, -34, 0, -18, ['#c08a54', '#9a6a3a']); ctx.beginPath(); ctx.moveTo(-16, -18); ctx.lineTo(-12, -32); ctx.lineTo(20, -32); ctx.lineTo(16, -18); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = 'rgba(40,20,10,0.6)'; ctx.lineWidth = 1; for (const yy of [-12, -6]) { ctx.beginPath(); ctx.moveTo(-15, yy); ctx.lineTo(15, yy); ctx.stroke(); }
        ctx.beginPath(); ctx.moveTo(-14, -21); ctx.lineTo(18, -29); ctx.stroke();
        ctx.fillStyle = '#5a5e66'; for (const [cx2, cy2] of [[-16, -18], [16, -18], [-16, -2], [16, -2]]) ctx.fillRect(cx2 - 2, cy2 - 2, 4, 4);
        break;
      }
      case 'barrel': {
        G.shadow(ctx, 2, 0, 18, 0.45);
        ctx.beginPath(); ctx.moveTo(-13, -30); ctx.quadraticCurveTo(-17, -15, -13, 0); ctx.lineTo(13, 0); ctx.quadraticCurveTo(17, -15, 13, -30); ctx.closePath();
        ctx.fillStyle = G.lg(ctx, -16, 0, 16, 0, ['#4a2a18', '#9a6438', '#6a4024', '#3a2012']); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.strokeStyle = '#4a4e56'; ctx.lineWidth = 2.2; for (const yy of [-24, -6]) { ctx.beginPath(); ctx.moveTo(-15.5, yy); ctx.quadraticCurveTo(0, yy + 3, 15.5, yy); ctx.stroke(); }
        ctx.strokeStyle = 'rgba(30,14,6,0.5)'; ctx.lineWidth = 1; for (const xx of [-6, 0, 6]) { ctx.beginPath(); ctx.moveTo(xx, -29); ctx.lineTo(xx * 1.1, -1); ctx.stroke(); }
        G.ell(ctx, 0, -30, 13, 4.5, G.lg(ctx, 0, -34, 0, -26, ['#b07a46', '#7a4a28']), OL, 1.4);
        break;
      }
      case 'pillar': {
        const R = p.r / s, Hh = p.broken ? 70 + (p.seed || 0) % 30 : 150;
        G.shadow(ctx, 6, 4, R * 1.5, 0.45);
        G.rrect(ctx, -R - 6, -14, (R + 6) * 2, 16, 3); ctx.fillStyle = G.lg(ctx, 0, -14, 0, 2, [G.shade(th.wA, 0.25), G.shade(th.wB, -0.2)]); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 1.6; ctx.stroke();
        const sg = G.lg(ctx, -R, 0, R, 0, [G.shade(th.wB, -0.2), G.shade(th.wA, 0.3), G.shade(th.wA, 0.05), G.shade(th.wB, -0.35)]);
        ctx.beginPath(); ctx.moveTo(-R + 2, -12);
        if (p.broken) { ctx.lineTo(-R + 2, -Hh); ctx.lineTo(-R * 0.3, -Hh - 12); ctx.lineTo(R * 0.2, -Hh + 4); ctx.lineTo(R * 0.6, -Hh - 8); ctx.lineTo(R - 2, -Hh + 2); }
        else { ctx.lineTo(-R + 2, -Hh); ctx.lineTo(R - 2, -Hh); }
        ctx.lineTo(R - 2, -12); ctx.closePath(); ctx.fillStyle = sg; ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 1.6; ctx.stroke();
        ctx.strokeStyle = 'rgba(0,0,0,0.22)'; ctx.lineWidth = 1.2; for (const fx of [-R * 0.5, 0, R * 0.5]) { ctx.beginPath(); ctx.moveTo(fx, -16); ctx.lineTo(fx, -Hh + (p.broken ? 8 : 4)); ctx.stroke(); }
        if (!p.broken) {
          G.rrect(ctx, -R - 7, -Hh - 14, (R + 7) * 2, 14, 2.5); ctx.fillStyle = G.lg(ctx, 0, -Hh - 14, 0, -Hh, [G.shade(th.wA, 0.35), G.shade(th.wB, -0.1)]); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 1.6; ctx.stroke();
          ctx.fillStyle = th.trim; ctx.globalAlpha = 0.7; ctx.fillRect(-R - 6, -Hh - 3, (R + 6) * 2, 2); ctx.globalAlpha = 1;
          ctx.fillStyle = G.shade(th.wB, -0.35); ctx.beginPath(); ctx.ellipse(0, -Hh - 14, R + 7, 5, 0, 0, TAU); ctx.fill();
        } else { ctx.fillStyle = G.shade(th.wA, 0.1); for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(-R - 6 + i * 9, -4 + (i % 2) * 3, 5 + (i % 2) * 2, 0, TAU); ctx.fill(); } }
        break;
      }
      case 'brazier': {
        G.shadow(ctx, 0, 0, 24, 0.4);
        ctx.strokeStyle = OL; ctx.lineWidth = 4.4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(-4, -30); ctx.moveTo(12, 0); ctx.lineTo(4, -30); ctx.moveTo(0, 2); ctx.lineTo(0, -30); ctx.stroke();
        ctx.strokeStyle = '#4a3a2a'; ctx.lineWidth = 2.4; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-17, -38); ctx.quadraticCurveTo(-15, -26, 0, -26); ctx.quadraticCurveTo(15, -26, 17, -38); ctx.closePath(); ctx.fillStyle = G.lg(ctx, -17, 0, 17, 0, ['#5a4a3a', '#a8865a', '#3a2a1e']); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 1.6; ctx.stroke();
        G.ell(ctx, 0, -38, 17, 4.5, '#2a1208', OL, 1.4); G.ell(ctx, 0, -38.5, 12, 2.8, '#ff8a3a', null);
        lights.push({ x, y: y - 46 * s, kind: 'flame', s: 1.05 * s, col: th.fire, r: 300 });
        break;
      }
      case 'urn': {
        G.shadow(ctx, 0, 0, 15, 0.4);
        ctx.beginPath(); ctx.moveTo(-6, -34); ctx.lineTo(6, -34); ctx.quadraticCurveTo(4, -30, 10, -24); ctx.quadraticCurveTo(16, -12, 8, -2); ctx.lineTo(-8, -2); ctx.quadraticCurveTo(-16, -12, -10, -24); ctx.quadraticCurveTo(-4, -30, -6, -34); ctx.closePath();
        ctx.fillStyle = G.lg(ctx, -14, 0, 14, 0, ['#5a3420', '#b8743f', '#7a4a28', '#3a2214']); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.strokeStyle = th.trim; ctx.globalAlpha = 0.6; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-12, -18); ctx.quadraticCurveTo(0, -15, 12, -18); ctx.stroke(); ctx.globalAlpha = 1;
        G.ell(ctx, 0, -34, 6.5, 2, '#2a1810', OL, 1.2);
        break;
      }
      case 'candles': {
        G.shadow(ctx, 0, 0, 18, 0.25);
        for (const [cx, h2, cy] of [[-10, 16, 2], [0, 24, -2], [9, 12, 3], [-3, 10, 6], [14, 18, -1]]) {
          G.rrect(ctx, cx - 2.6, cy - h2, 5.2, h2, 1.2); ctx.fillStyle = G.lg(ctx, cx - 3, 0, cx + 3, 0, ['#d8c8a0', '#f6ecd6', '#bca880']); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 1; ctx.stroke();
          lights.push({ x: x + cx * s, y: y + (cy - h2 - 2) * s, kind: 'flame', s: 0.28 * s, col: '#ffc46a', r: h2 > 20 ? 170 : 0, seed: cx });
        }
        ctx.fillStyle = 'rgba(240,230,200,0.6)'; ctx.beginPath(); ctx.ellipse(0, 3, 16, 4, 0, 0, TAU); ctx.fill();
        break;
      }
      case 'plant': {
        G.shadow(ctx, 0, 0, 18, 0.3);
        const sw = Math.sin(t * 1.2 + (p.seed || 0)) * 0.05;
        for (let i = 0; i < 9; i++) {
          const a = -Math.PI / 2 + (i - 4) * 0.32 + sw, L = 22 + (i % 3) * 7;
          ctx.save(); ctx.rotate(a + Math.PI / 2); ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-6, -L * 0.5, 0, -L); ctx.quadraticCurveTo(6, -L * 0.5, 0, 0);
          ctx.fillStyle = G.lg(ctx, 0, 0, 0, -L, [G.shade(th.moss || '#4a6a3a', -0.3), G.shade(th.moss || '#4a6a3a', 0.25)]); ctx.fill(); ctx.strokeStyle = 'rgba(10,20,10,0.6)'; ctx.lineWidth = 0.8; ctx.stroke(); ctx.restore();
        }
        break;
      }
      case 'crystal': {
        G.shadow(ctx, 0, 0, 16, 0.3);
        for (const [cx, hh, a, w2] of [[-6, 30, -0.2, 6], [5, 40, 0.15, 7], [12, 20, 0.4, 5], [-12, 18, -0.5, 5]]) {
          ctx.save(); ctx.translate(cx, 0); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(-w2, 0); ctx.lineTo(-w2 * 0.8, -hh * 0.75); ctx.lineTo(0, -hh); ctx.lineTo(w2 * 0.8, -hh * 0.75); ctx.lineTo(w2, 0); ctx.closePath();
          ctx.fillStyle = G.lg(ctx, -w2, 0, w2, 0, [G.shade(th.fire, -0.3), G.shade(th.fire, 0.4), G.shade(th.fire, -0.1)]); ctx.globalAlpha = 0.9; ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = OL; ctx.lineWidth = 1.2; ctx.stroke();
          ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, -hh); ctx.lineTo(-w2 * 0.3, -4); ctx.stroke(); ctx.restore();
        }
        lights.push({ x, y: y - 24 * s, kind: 'glow', col: th.fire, r: 200 });
        break;
      }
      case 'rubble': {
        for (const [cx, cy, rr] of [[-12, 0, 8], [2, -2, 11], [14, 2, 7], [-4, 6, 6], [8, 8, 5]]) { ctx.beginPath(); ctx.moveTo(cx - rr, cy); ctx.lineTo(cx - rr * 0.6, cy - rr); ctx.lineTo(cx + rr * 0.7, cy - rr * 0.8); ctx.lineTo(cx + rr, cy); ctx.lineTo(cx + rr * 0.3, cy + rr * 0.4); ctx.closePath(); ctx.fillStyle = G.lg(ctx, 0, cy - rr, 0, cy, [G.shade(th.wA, 0.3), G.shade(th.wB, -0.2)]); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 1.1; ctx.stroke(); }
        break;
      }
      case 'bones': {
        ctx.fillStyle = '#d8d0bc'; ctx.strokeStyle = OL; ctx.lineWidth = 1;
        G.ell(ctx, 0, -6, 7, 6, G.lg(ctx, 0, -12, 0, 0, ['#f0e8d4', '#a8a090']), OL, 1.1); ctx.fillStyle = '#1a1414'; ctx.fillRect(-4, -7, 2.6, 2.6); ctx.fillRect(1, -7, 2.6, 2.6);
        for (const [a, l] of [[0.3, 16], [2.6, 14], [1.4, 12]]) { ctx.save(); ctx.rotate(a); G.rrect(ctx, 4, -1.4, l, 2.8, 1.4); ctx.fillStyle = '#e0d8c4'; ctx.fill(); ctx.stroke(); ctx.restore(); }
        break;
      }
      case 'chains': {
        ctx.strokeStyle = '#6a727c'; ctx.lineWidth = 1.6; for (let i = 0; i < 10; i++) { ctx.beginPath(); ctx.ellipse(-20 + i * 4.4, Math.sin(i * 0.8) * 4, 2.6, 1.6, i % 2 ? 0 : 0.8, 0, TAU); ctx.stroke(); }
        G.ell(ctx, -24, 0, 6, 3, '#3a3e44', OL, 1.2);
        break;
      }
      case 'coins': {
        for (let i = 0; i < 9; i++) { const cx = (i % 3 - 1) * 8 + ((i / 3) | 0) * 3, cy = -((i / 3) | 0) * 4 + (i % 3) * 2; G.ell(ctx, cx, cy, 5, 2.4, G.lg(ctx, 0, cy - 2, 0, cy + 2, ['#fff0a0', '#c9962c']), OL, 0.8); }
        lights.push({ x, y: y - 6, kind: 'glow', col: '#ffd84a', r: 90 });
        break;
      }
    }
    ctx.restore();
    return lights;
  };

  // ── 문 (뒷벽에 박힌 아치)
  G.drawDoor = (ctx, d, th, t, open) => {
    const x = d.x, w = 92, hh = 124, col = (G.REWARD_ICON[d.reward] || G.REWARD_ICON.card)[1];
    const k = open ? Math.min(1, (d.openT === undefined ? 9 : d.openT) / 0.9) : 0, ke = k * k * (3 - 2 * k);
    ctx.save(); ctx.translate(x, 0);
    // 문틀
    ctx.beginPath(); ctx.moveTo(-w / 2 - 14, 0); ctx.lineTo(-w / 2 - 14, -hh + 10); ctx.arc(0, -hh + 10, w / 2 + 14, Math.PI, 0); ctx.lineTo(w / 2 + 14, 0); ctx.closePath();
    ctx.fillStyle = G.lg(ctx, -w, 0, w, 0, [G.shade(th.wA, -0.1), G.shade(th.wA, 0.3), G.shade(th.wB, -0.2)]); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = open ? G.mix(th.trim, col, ke * 0.6) : th.trim; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -hh + 10, w / 2 + 8, Math.PI, 0); ctx.stroke();
    if (!open) { ctx.fillStyle = '#c03030'; ctx.beginPath(); ctx.arc(0, -hh - 6, 5, 0, TAU); ctx.fill(); }
    // 입구
    const arch = () => { ctx.beginPath(); ctx.moveTo(-w / 2, 0); ctx.lineTo(-w / 2, -hh + 10); ctx.arc(0, -hh + 10, w / 2, Math.PI, 0); ctx.lineTo(w / 2, 0); ctx.closePath(); };
    arch(); ctx.fillStyle = '#0a0608'; ctx.fill();
    ctx.save(); arch(); ctx.clip();
    if (k > 0) {
      const g = ctx.createLinearGradient(0, -hh, 0, 0); g.addColorStop(0, '#050307'); g.addColorStop(1, G.rgba(col, 0.6 * ke)); ctx.fillStyle = g; ctx.fillRect(-w, -hh - 20, w * 2, hh + 20);
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 7; i++) { const q = (t * 0.5 + i / 7) % 1; ctx.globalAlpha = (1 - q) * 0.55 * ke; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(Math.sin(i * 2.3 + t) * 26, -q * hh, 2 + (1 - q) * 2, 0, TAU); ctx.fill(); }
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    }
    if (k < 1) { // 쇠창살 (열리면 위로 올라감)
      ctx.translate(0, -ke * (hh + 14));
      ctx.strokeStyle = '#1a1a20'; ctx.lineWidth = 6; for (let bx = -w / 2 + 10; bx < w / 2; bx += 15) { ctx.beginPath(); ctx.moveTo(bx, -hh); ctx.lineTo(bx, 4); ctx.stroke(); }
      ctx.strokeStyle = '#6a6e76'; ctx.lineWidth = 2.5; for (let bx = -w / 2 + 10; bx < w / 2; bx += 15) { ctx.beginPath(); ctx.moveTo(bx, -hh); ctx.lineTo(bx, 4); ctx.stroke(); }
      ctx.fillStyle = '#3a3e46'; ctx.fillRect(-w / 2, -hh * 0.55, w, 6); ctx.fillRect(-w / 2, -16, w, 6);
      ctx.fillStyle = '#8a8e96'; for (let bx = -w / 2 + 10; bx < w / 2; bx += 15) { ctx.beginPath(); ctx.moveTo(bx - 3, 2); ctx.lineTo(bx, 9); ctx.lineTo(bx + 3, 2); ctx.fill(); }
    }
    ctx.restore();
    arch(); ctx.strokeStyle = OL; ctx.lineWidth = 2; ctx.stroke();
    // 문턱
    ctx.fillStyle = G.shade(th.wA, 0.15); ctx.fillRect(-w / 2 - 16, -6, w + 32, 8); ctx.strokeRect(-w / 2 - 16, -6, w + 32, 8);
    ctx.restore();
  };
  G.REWARD_ICON = { altar: ['candle', '#ff9f43', '기도의 제단'], card: ['card', '#ffd166', '축복 카드'], gold: ['coin', '#ffcf3f', '금화 꾸러미'], heal: ['drop', '#6fd3ff', '회복의 샘'], item: ['chest', '#c08cff', '장비 상자'], shop: ['shop', '#7bd389', '상점'], boss: ['skull', '#ff5a5a', '보스'], exit: ['exit', '#fff1a8', '교회 정화'] };

  G.buildRoom = W => {
    const key = W.stage.theme.deco, th = G.ROOM_THEMES[key] || G.ROOM_THEMES.marble;
    const seed = (W._seed = W._seed || Math.floor(Math.random() * 1e6)), r = G.seeded(seed);
    W._doorXs = W.lay ? [] : W.doorSlots(); W._doorSlots = W.lay ? W.slotList() : [];
    const floor = buildFloor(W, th, r), wall = buildWall(W, th, r);
    const capL = buildCap(G.SIDE, W.h + G.WALL_H + G.WALL_CAP + G.BOTTOM, th, r, true), capR = buildCap(G.SIDE, W.h + G.WALL_H + G.WALL_CAP + G.BOTTOM, th, r, true), capB = buildCap(W.w + G.SIDE * 2, G.BOTTOM, th, r, false);
    const decor = makeDecor(W, th, r);
    const motes = Array.from({ length: 50 }, () => ({ x: r() * G.W, y: r() * G.H, s: 0.3 + r(), p: r() * 6 }));
    return { th, floor, wall: wall.canvas, torches: wall.torches, capL, capR, capB, decor, motes, canvases: [floor, wall.canvas, capL, capR, capB] };
  };
})();
