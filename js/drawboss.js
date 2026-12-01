'use strict';
// ───────── 보스 그래픽 + 방 배경(미리 렌더) ─────────
G.drawBoss = (ctx, b) => {
  const d = b.def, r = b.r, t = b.anim, fl = b.flash > 0;
  const col = c => fl ? G.shade(c, 0.55) : (b.windup > 0 && Math.floor(b.windup * 16) % 2 === 0) ? G.shade(c, 0.35) : c;
  const fr = Math.cos(b.face) >= 0 ? 1 : -1, OL = G.OL, poly = G.poly;
  if (d.shape === 'shadow') {
    G.glow(ctx, b.x, b.y - 40, 90, '#7b5cff', 0.45);
    G.drawHero(ctx, { x: b.x, y: b.y, z: b.z, cls: b.mirrorCls || 'base', aim: b.face, t, move: b.moving ? 1 : 0, scale: 1.45, dark: true, flash: b.flash, swing: b.swing || 0 });
    return;
  }
  ctx.save(); ctx.translate(b.x, b.y - (b.z || 0));
  const breathe = Math.sin(t * 2.2) * 0.03; ctx.scale(fr * (1 + breathe), 1 - breathe);
  if (b.phase2) G.glow(ctx, 0, -r, r * 2.4, d.a, 0.25 + Math.sin(t * 6) * 0.08);
  const eyes = (y, sp, rr, c2 = '#fff') => {
    for (const ex of [sp * 0.2, sp * 1.1]) { G.ell(ctx, ex, y, rr, rr * 1.2, c2, OL, 2.5); ctx.fillStyle = OL; ctx.beginPath(); ctx.arc(ex + rr * 0.3, y + rr * 0.1, rr * 0.5, 0, G.TAU); ctx.fill(); }
    ctx.strokeStyle = OL; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(-sp * 0.3, y - rr * 1.9); ctx.lineTo(sp * 0.5, y - rr * 1.3); ctx.moveTo(sp * 1.6, y - rr * 1.9); ctx.lineTo(sp * 0.8, y - rr * 1.3); ctx.stroke();
  };
  switch (d.shape) {
    case 'robe': case 'prophet': {
      ctx.beginPath(); ctx.moveTo(-r * 0.95, 0); ctx.quadraticCurveTo(-r * 0.9, -r * 1.4, -r * 0.45, -r * 1.65); ctx.lineTo(r * 0.45, -r * 1.65); ctx.quadraticCurveTo(r * 0.9, -r * 1.4, r * 0.95, 0); ctx.quadraticCurveTo(0, r * 0.15, -r * 0.95, 0);
      ctx.fillStyle = col(d.c); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 4; ctx.stroke();
      ctx.fillStyle = col(d.a); ctx.fillRect(-r * 0.12, -r * 1.6, r * 0.24, r * 1.6);
      ctx.strokeStyle = OL; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(r * 0.95, r * 0.05); ctx.lineTo(r * 0.95, -r * 2.5); ctx.stroke();
      ctx.strokeStyle = col('#8b5e34'); ctx.lineWidth = 4; ctx.stroke();
      G.ell(ctx, r * 0.95, -r * 2.62, r * 0.2, r * 0.2, col(d.a), OL, 3); G.glow(ctx, r * 0.95, -r * 2.62, r * 0.6, d.a, 0.7);
      G.ell(ctx, 0, -r * 1.95, r * 0.5, r * 0.47, col(d.shape === 'prophet' ? G.shade(d.c, -0.5) : '#ffe0c4'), OL, 4);
      if (d.shape === 'prophet') {
        for (const ex of [r * 0.02, r * 0.28]) { ctx.fillStyle = d.a; ctx.beginPath(); ctx.ellipse(ex, -r * 1.98, r * 0.07, r * 0.1, 0, 0, G.TAU); ctx.fill(); }
        ctx.beginPath(); ctx.moveTo(-r * 0.25, -r * 1.75); ctx.quadraticCurveTo(r * 0.1, -r * 0.9, r * 0.4, -r * 1.75); ctx.fillStyle = col('#f1f1f1'); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 3; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-r * 0.62, -r * 1.6); ctx.quadraticCurveTo(-r * 0.7, -r * 2.75, r * 0.05, -r * 2.75); ctx.quadraticCurveTo(r * 0.7, -r * 2.7, r * 0.62, -r * 1.6); ctx.quadraticCurveTo(r * 0.5, -r * 2.3, 0, -r * 2.35); ctx.quadraticCurveTo(-r * 0.5, -r * 2.3, -r * 0.62, -r * 1.6); ctx.fillStyle = col(d.c); ctx.fill(); ctx.stroke();
      } else {
        eyes(-r * 1.98, r * 0.22, r * 0.09);
        ctx.fillStyle = 'rgba(255,120,140,0.5)'; ctx.beginPath(); ctx.arc(-r * 0.2, -r * 1.8, r * 0.08, 0, G.TAU); ctx.fill();
      }
      if (d.hat === 'mitre') poly(ctx, [[-r * 0.35, -r * 2.35], [-r * 0.28, -r * 3.05], [0, -r * 3.35], [r * 0.28, -r * 3.05], [r * 0.35, -r * 2.35]], col(d.a), OL, 4);
      if (d.hat === 'crown') poly(ctx, [[-r * 0.38, -r * 2.32], [-r * 0.45, -r * 2.85], [-r * 0.18, -r * 2.6], [0, -r * 2.95], [r * 0.18, -r * 2.6], [r * 0.45, -r * 2.85], [r * 0.38, -r * 2.32]], col('#ffd60a'), OL, 3);
      break;
    }
    case 'horned': {
      G.ell(ctx, 0, -r, r * 1.05, r * 1.05, col(d.c), OL, 4);
      ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.beginPath(); ctx.ellipse(-r * 0.4, -r * 1.5, r * 0.35, r * 0.22, -0.5, 0, G.TAU); ctx.fill();
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * r * 0.4, -r * 1.85); ctx.quadraticCurveTo(s * r * 1.3, -r * 2.1, s * r * 1.2, -r * 3); ctx.quadraticCurveTo(s * r * 0.9, -r * 2.2, s * r * 0.05, -r * 1.95); ctx.fillStyle = col('#f1e3c8'); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 3.5; ctx.stroke(); }
      eyes(-r * 1.2, r * 0.35, r * 0.13, '#ffe066');
      ctx.fillStyle = '#fff'; poly(ctx, [[-r * 0.1, -r * 0.75], [r * 0.05, -r * 0.55], [r * 0.2, -r * 0.75], [r * 0.4, -r * 0.55], [r * 0.55, -r * 0.75]], '#fff', OL, 2.5);
      ctx.strokeStyle = col('#c0c6cc'); ctx.lineWidth = 4;
      for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.ellipse(-r * 0.9 + i * r * 0.36, -r * 0.35 + Math.sin(i) * 3, r * 0.14, r * 0.09, 0.4, 0, G.TAU); ctx.stroke(); }
      G.ell(ctx, r * 1.05, -r * 0.6, r * 0.25, r * 0.25, null, col('#ffb703'), 4);
      break;
    }
    case 'golem': {
      const gc = col(d.c);
      for (const s of [-1, 1]) G.ell(ctx, s * r * 1.05, -r * 0.65 + Math.sin(t * 3 + s) * 4, r * 0.38, r * 0.38, G.shade(d.c, -0.15), OL, 4);
      ctx.fillStyle = gc; ctx.strokeStyle = OL; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.roundRect(-r * 0.85, -r * 1.75, r * 1.7, r * 1.6, r * 0.3); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.roundRect(-r * 0.5, -r * 2.45, r * 1.0, r * 0.75, r * 0.2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-r * 0.4, -r * 1.4); ctx.lineTo(-r * 0.1, -r * 1.0); ctx.lineTo(-r * 0.3, -r * 0.6); ctx.moveTo(r * 0.5, -r * 1.6); ctx.lineTo(r * 0.3, -r * 1.2); ctx.stroke();
      for (const ex of [-r * 0.12, r * 0.25]) G.glow(ctx, ex, -r * 2.1, r * 0.25, d.a, 1);
      for (const ex of [-r * 0.12, r * 0.25]) G.ell(ctx, ex, -r * 2.1, r * 0.08, r * 0.1, col(d.a), null);
      if (d.hat === 'crown') poly(ctx, [[-r * 0.4, -r * 2.42], [-r * 0.5, -r * 2.9], [-r * 0.2, -r * 2.68], [0, -r * 3.0], [r * 0.2, -r * 2.68], [r * 0.5, -r * 2.9], [r * 0.4, -r * 2.42]], col('#ffd60a'), OL, 3);
      ctx.font = `${r * 0.5}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; if (d.hat === 'crown') ctx.fillText('💰', 0, -r * 1.0);
      break;
    }
    case 'queen': {
      const bc = col('#c1121f');
      G.ell(ctx, 0, -r * 0.7, r * 1.25, r * 0.7, bc, OL, 4);
      for (const lx of [-0.8, -0.3, 0.3, 0.8]) G.ell(ctx, lx * r, -r * 0.1 + Math.sin(t * 8 + lx * 4) * 2, r * 0.17, r * 0.22, G.shade('#c1121f', -0.3), OL, 3);
      for (let i = 0; i < 7; i++) {
        const a = -Math.PI * 0.95 + i * Math.PI * 0.15, nx = Math.cos(a) * r * 1.45, ny = -r * 0.9 + Math.sin(a) * r * 0.75 + Math.sin(t * 3 + i) * 3;
        ctx.strokeStyle = OL; ctx.lineWidth = r * 0.2; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * 0.7, -r * 0.8); ctx.lineTo(nx, ny); ctx.stroke();
        ctx.strokeStyle = bc; ctx.lineWidth = r * 0.13; ctx.stroke();
        G.ell(ctx, nx, ny, r * 0.2, r * 0.17, bc, OL, 3);
        ctx.fillStyle = '#ffe066'; ctx.beginPath(); ctx.arc(nx + r * 0.06, ny - r * 0.03, r * 0.04, 0, G.TAU); ctx.fill();
        ctx.strokeStyle = '#f1e3c8'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(nx - r * 0.05, ny - r * 0.14); ctx.lineTo(nx - r * 0.1, ny - r * 0.3); ctx.moveTo(nx + r * 0.08, ny - r * 0.14); ctx.lineTo(nx + r * 0.12, ny - r * 0.3); ctx.stroke();
      }
      ctx.beginPath(); ctx.moveTo(-r * 0.5, -r * 1.2); ctx.quadraticCurveTo(-r * 0.45, -r * 2.0, -r * 0.25, -r * 2.1); ctx.lineTo(r * 0.25, -r * 2.1); ctx.quadraticCurveTo(r * 0.45, -r * 2.0, r * 0.5, -r * 1.2); ctx.closePath();
      ctx.fillStyle = col('#7b2cbf'); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 3.5; ctx.stroke();
      G.ell(ctx, 0, -r * 2.35, r * 0.32, r * 0.3, col('#ffe0c4'), OL, 3.5);
      eyes(-r * 2.35, r * 0.14, r * 0.06);
      poly(ctx, [[-r * 0.25, -r * 2.58], [-r * 0.3, -r * 2.95], [-r * 0.1, -r * 2.78], [0, -r * 3.05], [r * 0.1, -r * 2.78], [r * 0.3, -r * 2.95], [r * 0.25, -r * 2.58]], col('#ffd700'), OL, 3);
      ctx.font = `${r * 0.45}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🏆', r * 0.6, -r * 1.85);
      break;
    }
    case 'dragon': {
      const dc = col(d.c);
      for (const s of [-1, 1]) {
        const fl2 = Math.sin(t * 5) * 0.15;
        ctx.beginPath(); ctx.moveTo(s * r * 0.4, -r * 1.3); ctx.quadraticCurveTo(s * r * 1.6, -r * (2.6 + fl2), s * r * 2.1, -r * (1.4 + fl2));
        ctx.quadraticCurveTo(s * r * 1.7, -r * 1.2, s * r * 1.8, -r * 0.7); ctx.quadraticCurveTo(s * r * 1.3, -r * 0.9, s * r * 0.6, -r * 0.6); ctx.closePath();
        ctx.fillStyle = col(G.shade(d.c, -0.35)); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 4; ctx.stroke();
      }
      ctx.strokeStyle = OL; ctx.lineWidth = r * 0.42; ctx.beginPath(); ctx.moveTo(-r * 0.6, -r * 0.2); ctx.quadraticCurveTo(-r * 1.6, r * 0.1, -r * 1.7 + Math.sin(t * 3) * 10, -r * 0.6); ctx.stroke();
      ctx.strokeStyle = dc; ctx.lineWidth = r * 0.3; ctx.stroke();
      G.ell(ctx, 0, -r * 0.85, r * 0.95, r * 0.85, dc, OL, 4);
      ctx.fillStyle = col('#ffd6a5'); ctx.beginPath(); ctx.ellipse(r * 0.1, -r * 0.7, r * 0.55, r * 0.6, 0, 0, G.TAU); ctx.fill();
      for (let i = 0; i < 7; i++) {
        const a = -Math.PI / 2 + (i - 3) * 0.33, len = r * (1.25 + (i % 2) * 0.25), sw = Math.sin(t * 2.5 + i * 0.9) * 0.08;
        const hx = Math.cos(a + sw) * len, hy = -r * 1.2 + Math.sin(a + sw) * len;
        ctx.strokeStyle = OL; ctx.lineWidth = r * 0.24; ctx.beginPath(); ctx.moveTo(0, -r * 1.2); ctx.quadraticCurveTo(hx * 0.4, hy + r * 0.2, hx, hy); ctx.stroke();
        ctx.strokeStyle = dc; ctx.lineWidth = r * 0.15; ctx.stroke();
        G.ell(ctx, hx, hy, r * 0.22, r * 0.19, dc, OL, 3);
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(hx + r * 0.07, hy - r * 0.04, r * 0.07, 0, G.TAU); ctx.fill();
        ctx.fillStyle = OL; ctx.beginPath(); ctx.arc(hx + r * 0.09, hy - r * 0.03, r * 0.035, 0, G.TAU); ctx.fill();
        poly(ctx, [[hx - r * 0.12, hy - r * 0.16], [hx - r * 0.14, hy - r * 0.32], [hx - r * 0.04, hy - r * 0.22], [hx + r * 0.03, hy - r * 0.34], [hx + r * 0.1, hy - r * 0.2], [hx + r * 0.16, hy - r * 0.3], [hx + r * 0.14, hy - r * 0.15]], '#ffd60a', OL, 1.5);
      }
      break;
    }
  }
  ctx.restore();
};

// ───────── 방 배경 미리 렌더링 ─────────
G.WALL_H = 150; G.PAD = 160;
G.buildRoomBG = (stage, w, h) => {
  const th = stage.theme, P = G.PAD, WH = G.WALL_H;
  const cv = document.createElement('canvas'); cv.width = w + P * 2; cv.height = h + P * 2 + WH;
  const c = cv.getContext('2d'); c.translate(P, P + WH);
  c.fillStyle = th.dark; c.fillRect(-P, -P - WH, cv.width, cv.height);
  if (th.deco === 'heaven' || th.deco === 'void') {
    for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(255,255,240,${G.rand(0.2, 0.9)})`; c.beginPath(); c.arc(G.rand(-P, w + P), G.rand(-P - WH, h + P), G.rand(0.5, 2), 0, G.TAU); c.fill(); }
  }
  // 바닥: 아이소메트릭 다이아몬드 타일
  c.save(); c.beginPath(); c.roundRect(0, 0, w, h, 18); c.clip();
  c.fillStyle = th.floorA; c.fillRect(0, 0, w, h);
  const TW = 96, TH = 48;
  for (let j = -1; j < h / (TH / 2) + 2; j++) for (let i = -1; i < w / TW + 2; i++) {
    const cx = i * TW + (j % 2 ? TW / 2 : 0), cy = j * TH / 2;
    c.beginPath(); c.moveTo(cx, cy - TH / 2); c.lineTo(cx + TW / 2, cy); c.lineTo(cx, cy + TH / 2); c.lineTo(cx - TW / 2, cy); c.closePath();
    c.fillStyle = (i + j) % 2 ? th.floorA : th.floorB; c.fill();
    c.fillStyle = `rgba(${G.chance(0.5) ? '255,255,255' : '0,0,0'},${G.rand(0, 0.05)})`; c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.08)'; c.lineWidth = 1.5; c.stroke();
  }
  const deco = th.deco;
  if (['marble', 'door', 'babylon', 'purple', 'gold'].includes(deco)) {
    c.fillStyle = G.shade(th.accent, -0.35); c.globalAlpha = 0.55; c.fillRect(w / 2 - 90, 0, 180, h);
    c.globalAlpha = 0.8; c.strokeStyle = th.accent; c.lineWidth = 5; c.strokeRect(w / 2 - 80, -10, 160, h + 20); c.globalAlpha = 1;
  }
  if (deco === 'heaven' || deco === 'void' || deco === 'altar') {
    c.strokeStyle = th.accent; c.globalAlpha = 0.35; c.lineWidth = 4;
    for (const rr of [140, 200, 260]) { c.beginPath(); c.ellipse(w / 2, h / 2, rr * 1.3, rr * 0.75, 0, 0, G.TAU); c.stroke(); }
    c.globalAlpha = 1;
  }
  for (let i = 0; i < 40; i++) {
    const x = G.rand(30, w - 30), y = G.rand(30, h - 30);
    if (deco === 'gold' || deco === 'babylon') { c.fillStyle = 'rgba(255,210,70,0.55)'; c.beginPath(); c.ellipse(x, y, 5, 3, 0, 0, G.TAU); c.fill(); }
    else if (deco === 'ash') { c.fillStyle = 'rgba(60,60,50,0.18)'; c.beginPath(); c.ellipse(x, y, G.rand(10, 30), G.rand(5, 12), 0, 0, G.TAU); c.fill(); }
    else { c.strokeStyle = 'rgba(0,0,0,0.12)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + G.rand(-25, 25), y + G.rand(-12, 12)); c.lineTo(x + G.rand(-25, 25), y + G.rand(-12, 12)); c.stroke(); }
  }
  if (deco === 'prison') { c.strokeStyle = 'rgba(30,40,60,0.35)'; c.lineWidth = 6; for (let x = 120; x < w; x += 300) { c.strokeRect(x, h / 2 - 40, 80, 80); } }
  // 벽 그림자
  const sg = c.createLinearGradient(0, 0, 0, 90); sg.addColorStop(0, 'rgba(0,0,0,0.45)'); sg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = sg; c.fillRect(0, 0, w, 90);
  c.restore();
  c.strokeStyle = G.OL; c.lineWidth = 5; c.beginPath(); c.roundRect(0, 0, w, h, 18); c.stroke();
  // 윗벽
  c.fillStyle = th.wall; c.fillRect(-20, -WH, w + 40, WH);
  c.strokeStyle = 'rgba(0,0,0,0.22)'; c.lineWidth = 2;
  for (let y = -WH + 26; y < 0; y += 26) { c.beginPath(); c.moveTo(-20, y); c.lineTo(w + 20, y); c.stroke(); for (let x = ((y / 26) % 2 ? 0 : 30) - 20; x < w + 20; x += 60) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 26); c.stroke(); } }
  c.fillStyle = th.wallTop; c.fillRect(-30, -WH - 18, w + 60, 22); c.strokeStyle = G.OL; c.lineWidth = 4; c.strokeRect(-30, -WH - 18, w + 60, 22);
  c.strokeRect(-20, -WH, w + 40, WH);
  const lights = [];
  for (let x = 140; x < w - 80; x += 260) {
    if (Math.abs(x - w / 2) < 200) continue;
    c.fillStyle = G.shade(th.wall, -0.4); c.beginPath(); c.moveTo(x - 30, -20); c.lineTo(x - 30, -95); c.arc(x, -95, 30, Math.PI, 0); c.lineTo(x + 30, -20); c.closePath(); c.fill(); c.strokeStyle = G.OL; c.lineWidth = 3; c.stroke();
    c.fillStyle = deco === 'babylon' ? '#7b1e3a' : G.shade(th.accent, -0.2); c.fillRect(x - 18, -110, 36, 70); c.strokeRect(x - 18, -110, 36, 70);
    c.fillStyle = '#c9a227'; c.fillRect(x + 50, -72, 8, 34); lights.push({ x: x + 54, y: -76 });
  }
  // 좌우/아랫벽 테두리
  c.fillStyle = G.shade(th.wall, -0.3);
  c.fillRect(-28, -WH, 28, h + WH + 10); c.fillRect(w, -WH, 28, h + WH + 10); c.fillRect(-28, h, w + 56, 26);
  c.strokeStyle = G.OL; c.lineWidth = 4; c.strokeRect(-28, -WH, 28, h + WH + 10); c.strokeRect(w, -WH, 28, h + WH + 10); c.strokeRect(-28, h, w + 56, 26);
  return { canvas: cv, ox: -P, oy: -P - WH, lights };
};
