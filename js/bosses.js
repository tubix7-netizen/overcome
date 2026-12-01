'use strict';
// ───────── 보스 아트 ─────────
(() => {
  const TAU = Math.PI * 2, OLC = '#1a0f14', H = G.HEAD, W = G.WEAP, fs = G.fillStroke, limb = G.limb;
  // 보스 머리
  H.bMitre = (ctx, x, y, c, ol, P, back, t) => {
    H.mMitre(ctx, x, y, c, ol, P, back, t);
    if (!back) { G.glow(ctx, x + 3.5, y - 1, 6, P.eye, 0.7); ctx.fillStyle = P.eye; ctx.fillRect(x + 1, y - 1.6, 1.6, 1.2); ctx.fillRect(x + 4.1, y - 1.6, 1.5, 1.2); }
  };
  H.bProphet = (ctx, x, y, c, ol, P, back, t) => {
    if (!back) {
      G.ell(ctx, x + 1, y + 1, 5.5, 6.4, G.lg(ctx, x - 5, y - 6, x + 5, y + 6, [c('#e8c8a8'), c('#c49a78')]), ol, 1.2);
      ctx.beginPath(); ctx.moveTo(x - 2, y + 2); ctx.quadraticCurveTo(x - 1, y + 16, x + 3, y + 20); ctx.quadraticCurveTo(x + 5, y + 14, x + 7, y + 2); ctx.quadraticCurveTo(x + 3, y + 5, x - 2, y + 2);
      fs(ctx, G.lg(ctx, 0, y, 0, y + 20, [c('#f2eee6'), c('#a8a296')]), ol, 1);
      G.glow(ctx, x + 3.6, y - 0.4, 6, P.eye, 0.8); ctx.fillStyle = P.eye; ctx.fillRect(x + 1.4, y - 1, 1.6, 1.2); ctx.fillRect(x + 4.4, y - 1, 1.5, 1.2);
    }
    if (P.mitre) { ctx.beginPath(); ctx.moveTo(x - 6, y - 4); ctx.lineTo(x - 5, y - 15); ctx.quadraticCurveTo(x, y - 21, x + 5.4, y - 15); ctx.lineTo(x + 6.4, y - 4); ctx.closePath(); fs(ctx, G.lg(ctx, x - 6, 0, x + 6, 0, [c(G.shade(P.cloth, -0.2)), c(G.shade(P.cloth, 0.3))]), ol, 1.3); ctx.fillStyle = c(P.trim); ctx.fillRect(x - 6, y - 6, 12.4, 1.8); ctx.fillRect(x - 0.6, y - 18, 1.8, 12.4); }
    else {
      ctx.beginPath(); ctx.moveTo(x - 8, y + 7); ctx.quadraticCurveTo(x - 10, y - 6, x - 2, y - 11); ctx.quadraticCurveTo(x + 5, y - 13, x + 7, y - 8); ctx.quadraticCurveTo(x + 9, y - 3, x + 8, y + 3);
      ctx.quadraticCurveTo(x + 2, y - 6, x - 1, y + 7); ctx.closePath(); fs(ctx, G.lg(ctx, x - 8, y - 10, x + 8, y + 7, [c(G.shade(P.cloak, 0.2)), c(P.cloak), c(G.shade(P.cloak, -0.4))]), ol, 1.3);
    }
  };
  H.bDemon = (ctx, x, y, c, ol, P, back, t) => {
    G.ell(ctx, x, y, 6.4, 6.8, G.lg(ctx, x - 6, y - 7, x + 6, y + 6, [c(G.shade(P.skin, 0.2)), c(P.skin), c(G.shade(P.skin, -0.4))]), ol, 1.4);
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x + s * 3, y - 4.5); ctx.bezierCurveTo(x + s * 16, y - 6, x + s * 18, y - 18, x + s * 9, y - 24); ctx.quadraticCurveTo(x + s * 12, y - 13, x + s * 1, y - 6.6); ctx.closePath(); fs(ctx, G.lg(ctx, 0, y - 24, 0, y - 4, [c('#f4ead2'), c('#6a5a40'), c('#2a2018')]), ol, 1.2); }
    if (!back) {
      G.glow(ctx, x + 3.4, y - 1, 9, P.eye, 0.9); ctx.fillStyle = P.eye; ctx.beginPath(); ctx.moveTo(x + 0.6, y - 2.2); ctx.lineTo(x + 3.2, y - 1); ctx.lineTo(x + 0.6, y - 0.4); ctx.fill(); ctx.beginPath(); ctx.moveTo(x + 6.2, y - 2.2); ctx.lineTo(x + 3.8, y - 1); ctx.lineTo(x + 6.2, y - 0.4); ctx.fill();
      ctx.fillStyle = '#1a0a0a'; ctx.fillRect(x - 0.5, y + 2.6, 7, 2); ctx.fillStyle = '#f4ead2'; ctx.fillRect(x + 0.4, y + 2.6, 1, 1.6); ctx.fillRect(x + 4.6, y + 2.6, 1, 1.6);
    }
  };
  H.bQueen = (ctx, x, y, c, ol, P, back, t) => {
    const hairC = P.hair, sway = Math.sin(t * 1.8) * 1.2;
    ctx.beginPath(); ctx.moveTo(x - 6, y - 2); ctx.quadraticCurveTo(x - 9 + sway, y + 12, x - 7 + sway, y + 22); ctx.lineTo(x + 2 + sway, y + 20); ctx.quadraticCurveTo(x - 1, y + 8, x + 3, y + 2); ctx.closePath(); fs(ctx, G.lg(ctx, 0, y, 0, y + 22, [c(G.shade(hairC, 0.2)), c(hairC), c(G.shade(hairC, -0.4))]), ol, 1.2);
    G.ell(ctx, x + 0.6, y, 5.3, 6.2, G.lg(ctx, x - 5, y - 6, x + 5, y + 6, [c('#f6dcc6'), c('#e2b89a'), c('#b88a6a')]), ol, 1.3);
    if (!back) {
      ctx.fillStyle = '#20101a'; ctx.fillRect(x + 1, y - 1.4, 1.6, 1.3); ctx.fillRect(x + 4.1, y - 1.4, 1.5, 1.3);
      ctx.fillStyle = 'rgba(30,10,20,0.8)'; ctx.fillRect(x + 0.5, y - 2.4, 2.4, 0.6); ctx.fillRect(x + 3.8, y - 2.4, 2.2, 0.6);
      ctx.fillStyle = c('#b0203a'); ctx.fillRect(x + 2.6, y + 3, 2.6, 1.2);
    }
    ctx.beginPath(); ctx.moveTo(x - 6, y + 1); ctx.quadraticCurveTo(x - 7, y - 8, x, y - 8); ctx.quadraticCurveTo(x + 6.6, y - 8, x + 6.2, y - 2); ctx.quadraticCurveTo(x + 2, y - 5.5, x - 2, y - 3); ctx.quadraticCurveTo(x - 4, y - 1, x - 6, y + 1); ctx.closePath();
    fs(ctx, c(hairC), ol, 1.1);
    G.poly(ctx, [[x - 6.4, y - 6], [x - 7.4, y - 15], [x - 3.4, y - 10.6], [x, y - 17.5], [x + 3.4, y - 10.6], [x + 7.4, y - 15], [x + 6.4, y - 6]], G.lg(ctx, 0, y - 17, 0, y - 6, [c('#fff4b0'), c('#e8b030'), c('#8a5a10')]), ol, 1.2);
    G.ell(ctx, x, y - 8, 1.6, 1.6, c('#e0203a'), ol, 0.8); G.ell(ctx, x - 4, y - 7.6, 1, 1, c('#40a0ff'), null); G.ell(ctx, x + 4, y - 7.6, 1, 1, c('#40a0ff'), null);
  };
  H.bJezebel = (ctx, x, y, c, ol, P, back, t) => {
    H.bQueen(ctx, x, y, c, ol, P, back, t);
    if (!back) { G.glow(ctx, x + 3.4, y - 0.8, 7, '#ff8fd8', 0.7); }
  };
  W.chalice = (ctx, c, ol, t) => {
    ctx.save(); ctx.rotate(Math.PI / 2 - 0.2);
    ctx.beginPath(); ctx.moveTo(-7, -20); ctx.lineTo(7, -20); ctx.quadraticCurveTo(7, -8, 1.4, -6); ctx.lineTo(1.4, 2); ctx.lineTo(5, 4); ctx.lineTo(-5, 4); ctx.lineTo(-1.4, 2); ctx.lineTo(-1.4, -6); ctx.quadraticCurveTo(-7, -8, -7, -20); ctx.closePath();
    fs(ctx, G.lg(ctx, -7, 0, 7, 0, [c('#fff0a0'), c('#d8a030'), c('#7a4a10')]), ol, 1.3);
    G.ell(ctx, 0, -20, 7, 2, c('#8a0a20'), ol, 1);
    ctx.restore();
    G.glow(ctx, -20, 0, 18, '#ff3050', 0.4);
  };
  W.scepter = (ctx, c, ol, t, P) => {
    ctx.strokeStyle = ol; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(24, 0); ctx.stroke();
    ctx.strokeStyle = c('#d8a838'); ctx.lineWidth = 2.2; ctx.stroke();

    ctx.save(); ctx.translate(28, 0); ctx.fillStyle = c('#ffe28a'); G.star(ctx, 0, 0, 7, t, 0.45, 4); ctx.restore();
    G.glow(ctx, 28, 0, 20, P.eye || '#ffd84a', 0.6);
  };
  W.keys = (ctx, c, ol, t) => {
    W.chain(ctx, c, ol, t, 1.3);
    ctx.save(); ctx.translate(14, 6 + Math.sin(t * 5) * 2); ctx.rotate(0.6);
    ctx.strokeStyle = c('#d8a838'); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 3, 0, TAU); ctx.moveTo(3, 0); ctx.lineTo(12, 0); ctx.lineTo(12, 3); ctx.moveTo(9, 0); ctx.lineTo(9, 2.6); ctx.stroke(); ctx.restore();
  };
  const bigWings = (col, k = 1) => (ctx, c, ol, t, back) => {
    const f = Math.sin(t * 2.4) * 0.15;
    for (const s of [-1, 1]) {
      ctx.save(); ctx.translate(s * 4, -46); ctx.rotate(s * (0.15 + f)); ctx.scale(s * k, k);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(14, -28, 40, -26); ctx.lineTo(34, -18); ctx.quadraticCurveTo(38, -10, 36, -4); ctx.quadraticCurveTo(30, -6, 26, -2); ctx.quadraticCurveTo(26, 6, 22, 10); ctx.quadraticCurveTo(16, 4, 12, 6); ctx.quadraticCurveTo(6, 4, 0, 0);
      fs(ctx, G.lg(ctx, 0, -26, 30, 10, [c(G.shade(col, 0.15)), c(col), c(G.shade(col, -0.5))]), ol, 1.3);
      ctx.strokeStyle = c(G.shade(col, -0.45)); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(2, -2); ctx.lineTo(36, -18); ctx.moveTo(2, -1); ctx.lineTo(28, -4); ctx.moveTo(2, 0); ctx.lineTo(20, 8); ctx.stroke();
      ctx.restore();
    }
  };

  const figs = {};
  const bossFig = (b) => {
    const d = b.def; if (figs[d.name]) return figs[d.name];
    const P = { skin: '#d8b090', hair: '#2a1a14', cloak: G.shade(d.c, -0.25), cloak2: G.shade(d.c, -0.6), trim: d.a, tunic: d.c, tunic2: G.shade(d.c, -0.3), leather: G.shade(d.c, -0.55), pants: G.shade(d.c, -0.6), boots: '#2a1a1a', accent: d.a, accent2: d.a, cloth: d.c, eye: d.a };
    let F;
    if (d.shape === 'robe') F = d.hat === 'crown' ? { P: Object.assign(P, { hair: '#3a1420' }), head: 'bJezebel', body: 'rich', cape: true, weapon: 'scepter', weaponAim: 'staff', bulk: 1.35, sc: 2.0 }
      : { P, head: 'bMitre', body: 'rich', cape: true, weapon: 'staffOrb', weaponAim: 'staff', bulk: 1.4, sc: 2.15 };
    else if (d.shape === 'prophet') F = { P: Object.assign(P, { mitre: d.hat === 'mitre' }), head: 'bProphet', body: 'robe', cape: true, weapon: 'staffOrb', weaponAim: 'staff', bulk: 1.3, sc: 2.1 };
    else if (d.shape === 'horned') F = { P: Object.assign(P, { skin: '#a8323e', tunic: '#3a2a2e', tunic2: '#221820', pants: '#2a1a1e', boots: '#1a1012', eye: '#ffb703' }), head: 'bDemon', body: 'plate', cape: false, weapon: 'keys', bulk: 1.75, sc: 2.0, wings: bigWings('#5a1a24', 1.4), chains: true, headScale: 1.1, glove: '#a8323e', sleeve: '#a8323e' };
    else if (d.shape === 'queen') F = { P: Object.assign(P, { hair: '#1a0a10', tunic: '#a4243b', tunic2: '#5a0a1a', cloak: '#6a1a5a', cloak2: '#2a0a24', trim: '#ffd700' }), head: 'bQueen', body: 'rich', cape: true, weapon: 'chalice', weaponAim: 'staff', bulk: 1.7, sc: 2.1, glove: '#f0ccb0', sleeve: '#a4243b' };
    figs[d.name] = F; return F;
  };

  // 골렘 (돌 · 황금)
  function golem(ctx, b, c, ol) {
    const d = b.def, t = b.anim, gold = d.hat === 'crown', k = b.r / 54, wind = b.windup > 0 || b.jump;
    const base = d.c, hi = c(G.shade(base, 0.3)), mid = c(base), dk = c(G.shade(base, -0.45)), glowC = b.phase2 ? '#ff5a3a' : d.a;
    const fr = Math.cos(b.face) >= 0 ? 1 : -1, mv = b.moving ? 1 : 0, ph = t * 5, bob = Math.abs(Math.sin(ph)) * 3 * mv;
    ctx.save(); ctx.translate(b.x, b.y - (b.z || 0)); ctx.scale(k * fr * 1.6, k * 1.6);
    if (b.squash) ctx.scale(1 + b.squash * 0.2, 1 - b.squash * 0.25);
    const mat = (x0, y0, x1, y1) => gold ? G.lg(ctx, x0, y0, x1, y1, [c('#fff4b8'), c('#e8b840'), c('#8a5a10'), c('#d8a030')]) : G.lg(ctx, x0, y0, x1, y1, [hi, mid, dk]);
    const crack = (pts) => { ctx.strokeStyle = glowC; ctx.lineWidth = 1.4; ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke(); };
    // 다리
    for (const s of [-1, 1]) { const a = Math.sin(ph + (s > 0 ? 0 : Math.PI)) * 4 * mv; G.rrect(ctx, s * 9 - 6 + a, -30, 12, 30, 3); fs(ctx, mat(0, -30, 0, 0), ol, 1.6); G.rrect(ctx, s * 9 - 8 + a, -6, 16, 7, 2); fs(ctx, mat(0, -6, 0, 1), ol, 1.4); }
    ctx.save(); ctx.translate(0, -bob);
    // 뒤팔
    const armUp = wind ? -1 : 0;
    const arm = (s, front) => {
      ctx.save(); ctx.translate(s * 22, -78); ctx.rotate(armUp * (s > 0 ? 2.2 : -2.2) * 0.5 + (s > 0 ? 0.1 : -0.1) + Math.sin(t * 2 + s) * 0.05);
      G.rrect(ctx, -7, -4, 14, 26, 4); fs(ctx, mat(-7, 0, 7, 0), ol, 1.6);
      G.rrect(ctx, -9, 20, 18, 22, 5); fs(ctx, mat(-9, 20, 9, 42), ol, 1.6);
      if (!gold) crack([[-3, 24], [1, 30], [-2, 36]]); else { G.ell(ctx, 0, 30, 3, 3, c('#e0203a'), ol, 1); }
      ctx.restore();
    };
    arm(-1, false);
    // 몸통
    ctx.beginPath(); ctx.moveTo(-26, -84); ctx.lineTo(26, -86); ctx.lineTo(22, -48); ctx.lineTo(16, -30); ctx.lineTo(-16, -30); ctx.lineTo(-22, -48); ctx.closePath();
    fs(ctx, mat(-26, -86, 24, -30), ol, 2);
    ctx.fillStyle = gold ? c('rgba(255,250,220,0.35)') : c(G.shade(base, 0.4)); ctx.beginPath(); ctx.moveTo(-26, -84); ctx.lineTo(26, -86); ctx.lineTo(18, -78); ctx.lineTo(-20, -77); ctx.closePath(); ctx.fill();
    if (gold) { for (const [x, y] of [[-12, -66], [10, -60], [-4, -44], [14, -42]]) { G.ell(ctx, x, y, 3.4, 3.4, c('#ffe9a0'), ol, 1); ctx.fillStyle = c('#b8872e'); ctx.fillRect(x - 0.6, y - 2, 1.2, 4); } }
    else { crack([[-18, -70], [-10, -62], [-14, -52], [-6, -44]]); crack([[14, -78], [8, -66], [16, -56]]); }
    // 가슴 룬
    G.glow(ctx, 0, -64, 26, glowC, 0.6 + Math.sin(t * 4) * 0.15 + (wind ? 0.3 : 0));
    ctx.fillStyle = glowC; ctx.beginPath(); ctx.moveTo(0, -72); ctx.lineTo(6, -64); ctx.lineTo(0, -56); ctx.lineTo(-6, -64); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff6d0'; ctx.beginPath(); ctx.arc(0, -64, 2, 0, TAU); ctx.fill();
    // 머리
    ctx.save(); ctx.translate(2, -92 + Math.sin(t * 1.6) * 1);
    G.rrect(ctx, -11, -12, 22, 18, 4); fs(ctx, mat(-11, -12, 11, 6), ol, 1.6);
    ctx.fillStyle = '#120a08'; ctx.fillRect(-7, -5, 16, 5);
    G.glow(ctx, 3, -2.5, 14, glowC, 0.9); ctx.fillStyle = glowC; ctx.fillRect(-4, -4, 4, 2.6); ctx.fillRect(4, -4, 4, 2.6);
    if (gold) G.poly(ctx, [[-11, -11], [-12, -22], [-6, -16], [0, -26], [6, -16], [12, -22], [11, -11]], G.lg(ctx, 0, -26, 0, -11, [c('#fff4b0'), c('#d8a030')]), ol, 1.3);
    else { ctx.fillStyle = c('#4a5a2a'); ctx.beginPath(); ctx.ellipse(-4, -12, 8, 2.6, -0.1, 0, TAU); ctx.fill(); }
    ctx.restore();
    arm(1, true);
    ctx.restore();
    ctx.restore();
  }

  // 큰 붉은 용 (계 12:3 일곱 머리 · 열 뿔 · 일곱 왕관)
  function dragon(ctx, b, c, ol) {
    const d = b.def, t = b.anim, k = b.r / 64, wind = b.windup > 0, fr = Math.cos(b.face) >= 0 ? 1 : -1;
    const red = c(d.c), dk = c(G.shade(d.c, -0.5)), hi = c(G.shade(d.c, 0.25)), belly = c('#e8b070'), glowC = b.phase2 ? '#ffe070' : '#ff8a3a';
    ctx.save(); ctx.translate(b.x, b.y - (b.z || 0)); ctx.scale(k * fr * 1.5, k * 1.5);
    if (b.squash) ctx.scale(1 + b.squash * 0.15, 1 - b.squash * 0.2);
    // 날개
    const wf = Math.sin(t * 2.2) * 0.12 + (wind ? -0.2 : 0);
    for (const s of [-1, 1]) {
      ctx.save(); ctx.translate(s * 10, -86); ctx.rotate(s * (-0.25 + wf)); ctx.scale(s, 1);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(30, -60, 92, -62); ctx.lineTo(80, -44); ctx.quadraticCurveTo(84, -28, 78, -14); ctx.quadraticCurveTo(66, -20, 58, -10); ctx.quadraticCurveTo(54, 2, 44, 10); ctx.quadraticCurveTo(34, 0, 24, 6); ctx.quadraticCurveTo(12, 6, 0, 0);
      ctx.globalAlpha *= 0.95; fs(ctx, G.lg(ctx, 0, -60, 60, 10, [c('#7a1a1a'), c('#4a0a10'), c('#2a0608')]), ol, 1.6);
      ctx.strokeStyle = dk; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(0, -2); ctx.quadraticCurveTo(30, -58, 92, -62); ctx.moveTo(4, -2); ctx.lineTo(80, -44); ctx.moveTo(4, -1); ctx.lineTo(78, -14); ctx.moveTo(3, 0); ctx.lineTo(58, -10); ctx.moveTo(2, 0); ctx.lineTo(44, 10); ctx.stroke();
      ctx.strokeStyle = c('#c03030'); ctx.lineWidth = 1; ctx.stroke();
      ctx.restore();
    }
    // 꼬리
    ctx.beginPath(); ctx.moveTo(-20, -20); ctx.bezierCurveTo(-60, -10, -80, -30 + Math.sin(t * 2) * 6, -96, -14 + Math.sin(t * 2.6) * 8); ctx.lineTo(-90, -8 + Math.sin(t * 2.6) * 8); ctx.bezierCurveTo(-70, -16, -50, 4, -16, -4); ctx.closePath();
    fs(ctx, G.lg(ctx, 0, -30, 0, 0, [hi, red, dk]), ol, 1.6);
    G.poly(ctx, [[-96, -14 + Math.sin(t * 2.6) * 8], [-108, -24 + Math.sin(t * 2.6) * 8], [-102, -8 + Math.sin(t * 2.6) * 8]], dk, ol, 1.3);
    // 몸통 (똬리)
    ctx.beginPath(); ctx.ellipse(0, -22, 44, 22, 0, 0, TAU); fs(ctx, G.lg(ctx, 0, -44, 0, 0, [hi, red, dk]), ol, 2);
    ctx.beginPath(); ctx.moveTo(-26, -40); ctx.quadraticCurveTo(-34, -80, -8, -98); ctx.lineTo(14, -98); ctx.quadraticCurveTo(34, -78, 26, -40); ctx.closePath();
    fs(ctx, G.lg(ctx, -26, 0, 26, 0, [dk, red, hi, red]), ol, 2);
    ctx.beginPath(); ctx.moveTo(-12, -44); ctx.quadraticCurveTo(-16, -78, -2, -94); ctx.lineTo(6, -94); ctx.quadraticCurveTo(18, -78, 12, -44); ctx.closePath(); ctx.fillStyle = belly; ctx.fill();
    ctx.strokeStyle = c('#a86a3a'); ctx.lineWidth = 1; for (let y = -88; y < -46; y += 6) { ctx.beginPath(); ctx.moveTo(-12 + (y + 90) * 0.02, y); ctx.quadraticCurveTo(0, y + 2.4, 12, y); ctx.stroke(); }
    ctx.fillStyle = dk; for (let i = 0; i < 7; i++) { const x = -34 + i * 11; ctx.beginPath(); ctx.moveTo(x, -40 + Math.abs(i - 3) * 1.6); ctx.lineTo(x + 4, -48 + Math.abs(i - 3) * 1.6); ctx.lineTo(x + 7, -40 + Math.abs(i - 3) * 1.6); ctx.fill(); }
    // 앞발
    for (const s of [-1, 1]) { limb(ctx, [[s * 20, -50], [s * 30, -30], [s * 28, -6]], 8, red, ol); for (let i = -1; i <= 1; i++) { ctx.strokeStyle = c('#f0e6cc'); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(s * 28 + i * 3, -4); ctx.lineTo(s * 28 + i * 4 + 2, 1); ctx.stroke(); } }
    // 일곱 머리
    const heads = 7, horns = [2, 1, 2, 1, 2, 1, 1];
    const order = [0, 6, 1, 5, 2, 4, 3];
    for (const i of order) {
      const spread = (i - 3) / 3, baseA = -Math.PI / 2 + spread * 1.15, sway = Math.sin(t * 1.8 + i * 1.3) * 0.08 + (wind ? -0.06 * Math.sign(spread || 1) : 0);
      const L = 58 + (3 - Math.abs(i - 3)) * 10 + (wind ? -6 : 0), a = baseA + sway;
      const nx0 = spread * 12, ny0 = -92, mx = nx0 + Math.cos(a - 0.25 * spread) * L * 0.55, my = ny0 + Math.sin(a - 0.25 * spread) * L * 0.55, hx = nx0 + Math.cos(a) * L, hy = ny0 + Math.sin(a) * L;
      ctx.lineCap = 'round';
      ctx.strokeStyle = ol; ctx.lineWidth = 13; ctx.beginPath(); ctx.moveTo(nx0, ny0); ctx.quadraticCurveTo(mx, my, hx, hy); ctx.stroke();
      ctx.strokeStyle = red; ctx.lineWidth = 10.5; ctx.stroke();
      ctx.strokeStyle = belly; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(nx0 + 2, ny0); ctx.quadraticCurveTo(mx + 2, my + 1, hx + 1, hy + 2); ctx.stroke();
      // 머리
      const hf = spread >= 0 ? 1 : -1;
      ctx.save(); ctx.translate(hx, hy); ctx.scale(hf, 1); ctx.rotate(Math.abs(spread) * 0.35 - 0.1 + (wind ? 0.15 : 0));
      ctx.beginPath(); ctx.moveTo(-7, -6); ctx.quadraticCurveTo(4, -9, 15, -3); ctx.lineTo(17, 1); ctx.lineTo(8, 3 + (wind ? 3 : 0)); ctx.lineTo(15, 5 + (wind ? 4 : 0)); ctx.quadraticCurveTo(4, 9, -6, 6); ctx.closePath();
      fs(ctx, G.lg(ctx, 0, -9, 0, 8, [hi, red, dk]), ol, 1.4);
      if (wind) { G.glow(ctx, 14, 4, 16, glowC, 0.9); ctx.fillStyle = glowC; ctx.beginPath(); ctx.moveTo(8, 3); ctx.lineTo(16, 3); ctx.lineTo(15, 7); ctx.closePath(); ctx.fill(); }
      G.glow(ctx, 5, -3.6, 7, '#ffd84a', 0.9); ctx.fillStyle = '#ffe87a'; ctx.beginPath(); ctx.moveTo(2.6, -4.6); ctx.lineTo(8, -3.6); ctx.lineTo(3, -2.4); ctx.fill();
      for (let h = 0; h < horns[i]; h++) { ctx.beginPath(); ctx.moveTo(-4 + h * 4, -5); ctx.quadraticCurveTo(-10 + h * 4, -14, -16 + h * 5, -15 - h * 2); ctx.quadraticCurveTo(-8 + h * 4, -10, -1 + h * 4, -6); ctx.closePath(); fs(ctx, G.lg(ctx, 0, -15, 0, -5, [c('#f4ead2'), c('#6a5a40')]), ol, 0.9); }
      G.poly(ctx, [[-1, -7], [-1.6, -12], [1, -9.6], [3, -13], [5, -9.6], [7.4, -12], [7, -7]], G.lg(ctx, 0, -13, 0, -7, [c('#fff4b0'), c('#d8a030')]), ol, 0.8);
      ctx.restore();
    }
    ctx.restore();
  }

  G.drawBoss = (ctx, b) => {
    const d = b.def, c = G.painter(b), ol = OLC, t = b.anim || 0, wind = b.windup > 0;
    const auraC = b.phase2 ? '#ff3040' : d.a;
    G.glow(ctx, b.x, b.y - b.r * 1.6 - (b.z || 0), b.r * 3.2, auraC, 0.16 + (wind ? 0.18 : 0) + Math.sin(t * 3) * 0.04);
    if (d.shape === 'golem') return golem(ctx, b, c, ol);
    if (d.shape === 'dragon') return dragon(ctx, b, c, ol);
    if (d.shape === 'shadow') {
      for (let i = 0; i < 3; i++) { const k = (t * 0.8 + i / 3) % 1; G.glow(ctx, b.x + Math.sin(t * 2 + i * 2) * 20, b.y - 40 - k * 80, 40 * (1 - k), '#6a4ac0', 0.35 * (1 - k)); }
      return G.drawHero(ctx, { x: b.x, y: b.y, z: b.z, cls: b.mirrorCls || 'base', aim: b.face, t, move: b.moving ? 1 : 0, atk: wind || !!b.dashing, swing: wind ? -1.5 : b.dashing ? 0.8 : 0, flash: b.flash, dark: true, scale: 1.75, dash: !!b.dashing, aura: false, alpha: b.alpha });
    }
    const F = bossFig(b);
    const o = { x: b.x, y: b.y, z: b.z, t, aim: b.face, move: b.moving ? 0.7 : 0, flash: b.flash, scale: F.sc * (b.r / 48), squash: b.squash, alpha: b.alpha, dash: !!b.dashing };
    if (wind) { o.atk = true; o.swing = -1.4; o.lean = -0.1; }
    if (b.dashing) { o.atk = true; o.swing = 0.6; }
    G.figure(ctx, o, F);
    if (wind) { const s = o.scale; G.glow(ctx, b.x + Math.cos(b.face) * 20 * s, b.y - 46 * s, 22 * s, auraC, 0.6 + Math.sin(t * 18) * 0.2); }
  };
})();
