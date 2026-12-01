'use strict';
// ───────── 전투 HUD (단순 · 깔끔 · 화려하게) ─────────
G.CLASS_ICON = { base: 'sword', white: 'bow', red: 'swords', black: 'scale', pale: 'wand' };
G.SKILL_ICON = { base: 'spiral', white: 'crown', red: 'burst', black: 'scale', pale: 'ghost' };
(() => {
  const SKILL_CD = { base: 5, white: 4.5, red: 6, black: 7, pale: 6 };
  const SANS = "'Noto Sans KR', 'Apple SD Gothic Neo', sans-serif", SERIF = "'Nanum Myeongjo', 'AppleMyungjo', serif";
  const GOLD = '#d8b36a';
  const ts = () => Math.min(1.35, G.ts());
  const text = (ctx, s, x, y, size, color = '#f6ead0', align = 'left', font = SANS, weight = 800, stroke = true) => {
    ctx.font = `${weight} ${Math.round(size * ts())}px ${font}`; ctx.textAlign = align; ctx.textBaseline = 'middle';
    if (stroke) { ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(0,0,0,0.75)'; ctx.strokeText(s, x, y); }
    ctx.fillStyle = color; ctx.fillText(s, x, y);
  };
  const pill = (ctx, x, y, w, h, fill = 'rgba(8,6,12,0.62)', stroke = 'rgba(255,255,255,0.12)') => { G.rrect(ctx, x, y, w, h, h / 2); ctx.fillStyle = fill; ctx.fill(); if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); } };
  let hpLag = 1, lastHp = null, hpFlash = 0, goldShown = null, goldPop = 0;

  G.drawHUD = (ctx, W, g) => {
    const P = W.player, b = g.run.build, s = P.st, C = G.CLASSES[b.cls], touch = G.input.usingTouch, pad = G.input.usingPad, t = W.time, H = G.H, dt = 1 / 60;
    ctx.save();
    // ── 피격 / 빈사 테두리
    const hpK = Math.max(0, P.hp / s.maxHp);
    if (hpK < 0.3 && !P.dead) { const a = (0.25 + Math.sin(t * 5) * 0.12) * (1 - hpK / 0.3); edge(ctx, '#c00010', a); }
    if (P.hurtT > 0) edge(ctx, '#ff1020', P.hurtT * 0.7);

    if (W.type === 'hub') {
      const m = G.save.data.meta, D0 = G.DIFFS[m.diff || 'normal'] || G.DIFFS.normal;
      text(ctx, `기록 ${G.save.slot}`, 26, 30, 12, 'rgba(240,225,200,0.7)', 'left', SANS, 700);
      text(ctx, D0.name, 26, 52, 17, D0.color, 'left', SERIF, 800);
      G.drawIcon(ctx, 'coin', 36, 82, 20); text(ctx, `달란트 ${m.talents}`, 52, 83, 14, '#ffd86a', 'left', SANS, 800);
      if (!touch) text(ctx, `${pad ? 'Start' : 'Esc'} 메뉴`, G.W - 20, 26, 11, 'rgba(240,225,200,0.6)', 'right', SANS, 700);
      if (W.time < 9) { ctx.globalAlpha = Math.min(1, (9 - W.time) / 1.5); const hint = '안쪽 꼭짓점의 문으로 들어가면 여정이 시작됩니다'; ctx.font = `700 ${Math.round(13 * ts())}px ${SANS}`; const w = ctx.measureText(hint).width + 40, y = touch ? 100 : H - 60; pill(ctx, G.W / 2 - w / 2, y - 16, w, 32, 'rgba(8,6,12,0.72)', 'rgba(216,179,106,0.35)'); text(ctx, hint, G.W / 2, y + 1, 13, '#f3d79a', 'center', SANS, 700, false); ctx.globalAlpha = 1; }
      const sb2 = W.subtitle; if (sb2 && W.time < sb2.until) { text(ctx, sb2.name, G.W / 2, 110, 13, sb2.color, 'center', SANS, 800); text(ctx, `"${sb2.text}"`, G.W / 2, 140, 18, '#f6ead0', 'center', SERIF, 800); }
      G.fx.drawFlies(ctx); G.touch.draw(ctx, W, dt); ctx.restore(); return;
    }
    // ── 좌상단: 초상 + 체력
    const px = 54, py = 54, pr = 34;
    ctx.fillStyle = 'rgba(8,6,12,0.75)'; ctx.beginPath(); ctx.arc(px, py, pr + 4, 0, G.TAU); ctx.fill();
    const rg = ctx.createLinearGradient(px - pr, py - pr, px + pr, py + pr); rg.addColorStop(0, '#f4dc9a'); rg.addColorStop(0.5, '#a8803a'); rg.addColorStop(1, '#f0d08a');
    ctx.strokeStyle = rg; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(px, py, pr, 0, G.TAU); ctx.stroke();
    const ig = ctx.createRadialGradient(px, py - 10, 4, px, py, pr); ig.addColorStop(0, G.rgba(C.accent, 0.45)); ig.addColorStop(1, 'rgba(10,6,14,0.9)'); ctx.fillStyle = ig; ctx.beginPath(); ctx.arc(px, py, pr - 2, 0, G.TAU); ctx.fill();
    G.drawIcon(ctx, G.CLASS_ICON[b.cls], px, py - 2, 40, { res: 2.5 });
    // XP 고리
    const need = g.xpNeed(), xk = Math.min(1, b.xp / need);
    ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(px, py, pr + 7, 0, G.TAU); ctx.stroke();
    ctx.strokeStyle = '#ffd86a'; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(px, py, pr + 7, -Math.PI / 2, -Math.PI / 2 + G.TAU * xk); ctx.stroke(); ctx.lineCap = 'butt';
    ctx.fillStyle = '#1a1018'; ctx.beginPath(); ctx.arc(px + pr * 0.72, py + pr * 0.72, 13, 0, G.TAU); ctx.fill(); ctx.strokeStyle = GOLD; ctx.lineWidth = 1.5; ctx.stroke();
    text(ctx, `${b.level}`, px + pr * 0.72, py + pr * 0.72 + 1, 13, '#ffe9b0', 'center', SANS, 900, false);
    // 체력바
    if (lastHp !== null && P.hp < lastHp) hpFlash = 0.25; lastHp = P.hp; hpFlash -= dt;
    hpLag = hpLag > hpK ? Math.max(hpK, hpLag - dt * 0.6) : hpK;
    const bx = 100, by = 30, bw = Math.min(290, 200 + s.maxHp * 0.5), bh = 22;
    G.rrect(ctx, bx - 3, by - 3, bw + 6, bh + 6, 8); ctx.fillStyle = 'rgba(8,6,12,0.8)'; ctx.fill();
    ctx.save(); G.rrect(ctx, bx, by, bw, bh, 6); ctx.clip();
    ctx.fillStyle = '#2a0c10'; ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = '#fff2d0'; ctx.fillRect(bx, by, bw * hpLag, bh);
    const hg = ctx.createLinearGradient(0, by, 0, by + bh); const low = hpK < 0.3;
    hg.addColorStop(0, low ? '#ff6a5a' : '#ff5a4e'); hg.addColorStop(0.55, low ? '#d0202a' : '#c8202e'); hg.addColorStop(1, '#7a0a16');
    ctx.fillStyle = hg; ctx.fillRect(bx, by, bw * hpK, bh);
    ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(bx, by + 2, bw * hpK, 5);
    if (hpFlash > 0) { ctx.fillStyle = `rgba(255,255,255,${hpFlash * 2})`; ctx.fillRect(bx, by, bw, bh); }
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1; for (let v = 25; v < s.maxHp; v += 25) { const x = bx + bw * v / s.maxHp; ctx.beginPath(); ctx.moveTo(x, by + 4); ctx.lineTo(x, by + bh); ctx.stroke(); }
    ctx.restore();
    G.rrect(ctx, bx - 0.5, by - 0.5, bw + 1, bh + 1, 6.5); ctx.strokeStyle = 'rgba(255,230,180,0.35)'; ctx.lineWidth = 1; ctx.stroke();
    text(ctx, `${Math.ceil(P.hp)} / ${s.maxHp}`, bx + 10, by + bh / 2 + 1, 14, '#fff6e4', 'left', SANS, 900);
    for (let i = 0; i < P.shield; i++) { const sx = bx + bw - 12 - i * 22; G.drawIcon(ctx, 'shield', sx, by + bh / 2, 22, { col: '#ffe9a0' }); }
    // 골드 · 물약
    if (goldShown === null || goldShown > b.gold) goldShown = b.gold; if (goldShown < b.gold) { goldShown = Math.min(b.gold, goldShown + Math.max(1, (b.gold - goldShown) * 0.2)); goldPop = 0.15; } goldPop -= dt;
    let rx = bx;
    G.drawIcon(ctx, 'coin', rx + 10, by + bh + 22, 22 * (1 + Math.max(0, goldPop) * 1.5)); text(ctx, `${Math.round(goldShown)}`, rx + 26, by + bh + 23, 16, '#ffd86a', 'left', SANS, 900); rx += 40 + `${Math.round(goldShown)}`.length * 10;
    if (!touch) { G.drawIcon(ctx, 'potion', rx + 10, by + bh + 22, 22); text(ctx, `${b.potions}/${s.maxPotions}`, rx + 24, by + bh + 23, 15, '#9ff0c0', 'left', SANS, 900); rx += 70; }
    if (b.keys) { G.drawIcon(ctx, 'key', rx + 10, by + bh + 22, 22); text(ctx, `${b.keys}`, rx + 24, by + bh + 23, 15, '#ffd86a', 'left', SANS, 900); rx += 50; }
    if (s.revive > b.reviveUsed) { G.drawIcon(ctx, 'crown', rx + 10, by + bh + 22, 20); rx += 30; }
    if (P.conq.length && s.conquer) { G.drawIcon(ctx, 'horse', rx + 10, by + bh + 22, 20); text(ctx, `${Math.min(15 * s.conquer, P.conq.length)}`, rx + 22, by + bh + 23, 14, '#fff1a8'); rx += 46; }
    // v2: 영혼 잔 · 기술 칸 · 약속
    let ix = 18, iy = 112;
    for (const id of b.promises) { if (ix > 520) break; const p = G.PROMISES[id]; badge(ctx, ix + 13, iy, G.iconName(p.icon) || 'crown', '#ffe08a', 0); ix += 30; }

    // ── 상단 중앙: 지역 · 방 진행
    const st = W.stage, D = G.DIFFS[g.run.diff], B = W.boss, bossOn = B && !B.dead && W.state !== 'intro';
    if (W.type === 'hub') {
      const m = G.save.data.meta, cx = G.W / 2; pill(ctx, cx - 170, 14, 340, 50);
      text(ctx, '순례자의 쉼터', cx, 30, 15, '#f3e3c3', 'center', SERIF, 800);
      text(ctx, `달란트 ${m.talents} · 여정 ${m.runs} · 승리 ${m.wins}`, cx, 50, 11, '#d8b36a', 'center', SANS, 700, false);
    } else if (!bossOn) {
      const nm = `${st.name}${st.special ? '' : ' 교회'}`, cx = G.W / 2;
      pill(ctx, cx - 130, 14, 260, 50);
      text(ctx, nm, cx, 30, 15, '#f3e3c3', 'center', SERIF, 800);
      const L = g.run.lat, nd = W.node && G.NODE[W.node];
      if (L && nd) { const step = L.cur[0] + L.cur[1] + 1; G.drawIcon(ctx, nd.icon, cx - 70, 50, 16); text(ctx, `${nd.name} · ${step}/7`, cx - 58, 50, 11, nd.col, 'left', SANS, 800, false); }
      text(ctx, D.name, cx + 98, 50, 11, D.color, 'center', SANS, 800, false);
    }
    // ── 보스 체력
    if (bossOn) {
      const BL = (W.bosses || [B]), many = BL.length > 1, tot = BL.reduce((a, q) => a + q.maxHp, 0), cur = BL.reduce((a, q) => a + Math.max(0, q.dead ? 0 : q.hp), 0);
      const bw2 = 430, bx2 = G.W / 2 - bw2 / 2 + 20, by2 = 44, k = cur / tot;
      B.hpLag = B.hpLag === undefined ? k : Math.max(k, B.hpLag - dt * 0.25);
      text(ctx, many ? `${st.bossTitle} — ${BL.filter(q => !q.dead).length}/${BL.length}` : B.def.name, G.W / 2 + 20, 24, 18, '#f6dca0', 'center', SERIF, 800);
      G.rrect(ctx, bx2 - 4, by2 - 4, bw2 + 8, 22, 6); ctx.fillStyle = 'rgba(8,4,8,0.85)'; ctx.fill(); ctx.strokeStyle = 'rgba(216,179,106,0.6)'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.save(); G.rrect(ctx, bx2, by2, bw2, 14, 4); ctx.clip();
      ctx.fillStyle = '#2a0a0e'; ctx.fillRect(bx2, by2, bw2, 14); ctx.fillStyle = '#ffe9c0'; ctx.fillRect(bx2, by2, bw2 * B.hpLag, 14);
      const bg = ctx.createLinearGradient(0, by2, 0, by2 + 14); bg.addColorStop(0, B.phase2 ? '#ff7a4a' : '#e84a4a'); bg.addColorStop(1, B.phase2 ? '#8a1a0a' : '#7a0a16');
      ctx.fillStyle = bg; ctx.fillRect(bx2, by2, bw2 * k, 14); ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(bx2, by2 + 1, bw2 * k, 4);
      ctx.restore();
      ctx.fillStyle = '#f6dca0'; ctx.fillRect(bx2 + bw2 / 2 - 1, by2 - 6, 2, 26);
      text(ctx, many ? (BL.length > 4 ? `${B.def.title} — 남은 ${BL.filter(q => !q.dead).length}` : BL.filter(q => !q.dead).map(q => q.def.name).join(' · ')) : B.def.title, G.W / 2 + 20, 74, 11, '#cdb89a', 'center', SANS, 700);
    }

    // ── 우상단 (PC): 키 안내
    if (!touch) {
      // 하단 중앙 기술 막대
      const sk = b.skills || [null, null], scd = P.scd || [0, 0], scm = P.scdMax || [1, 1], dashOn = G.hasDash(b);
      const skSlot = (i, key) => { const q = sk[i]; if (!q) return { icon: 'lock', key, k: 1, empty: true }; const S2 = G.SKILLS[q.id]; return { icon: S2.icon, key, k: Math.max(0, scd[i]) / scm[i], rem: scd[i], lv: q.lv }; };
      const slots = [
        { icon: G.CLASS_ICON[b.cls], key: pad ? 'RT' : 'L', k: 0 },
        skSlot(0, pad ? 'RB' : 'R'), skSlot(1, pad ? 'Y' : 'F'),
        dashOn ? { icon: 'dash', key: pad ? 'A' : 'Space', k: P.dashStock > 0 ? 0 : Math.max(0, P.dashCd) / s.dashCd, n: s.dashCharges > 1 ? P.dashStock : null } : { icon: 'wingboot', key: pad ? 'A' : 'Space', k: 0 },
        { icon: 'potion', key: pad ? 'B' : 'Q', k: b.potions > 0 ? 0 : 1, n: b.potions },
      ];
      const sw = 62, x0 = G.W / 2 - (slots.length * sw) / 2 + sw / 2, y0 = H - 50;
      pill(ctx, x0 - sw / 2 - 10, y0 - 34, slots.length * sw + 20, 68, 'rgba(8,6,12,0.55)');
      slots.forEach((o, i) => {
        const x = x0 + i * sw;
        G.rrect(ctx, x - 25, y0 - 25, 50, 50, 10); ctx.fillStyle = 'rgba(20,14,22,0.9)'; ctx.fill(); ctx.strokeStyle = o.k > 0 ? 'rgba(255,255,255,0.12)' : 'rgba(216,179,106,0.55)'; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.globalAlpha = o.empty ? 0.25 : o.k > 0 ? 0.4 : 1; G.drawIcon(ctx, o.icon, x, y0 - 2, o.empty ? 24 : 36, { res: 2.5 }); ctx.globalAlpha = 1;
        if (o.lv) text(ctx, G.ROMAN[o.lv], x - 18, y0 - 17, 10, '#ffe08a', 'center', SANS, 900);
        if (o.rem > 0.5) text(ctx, `${Math.ceil(o.rem)}`, x, y0 - 2, 16, '#fff', 'center', SANS, 900);
        if (o.k > 0 && o.k < 1) { ctx.save(); G.rrect(ctx, x - 25, y0 - 25, 50, 50, 10); ctx.clip(); ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.beginPath(); ctx.moveTo(x, y0); ctx.arc(x, y0, 40, -Math.PI / 2, -Math.PI / 2 + G.TAU * o.k); ctx.closePath(); ctx.fill(); ctx.restore(); if (o.rem > 0.5) text(ctx, Math.ceil(o.rem), x, y0, 18, '#fff', 'center', SANS, 900); }
        pill(ctx, x - 16, y0 + 15, 32, 16, 'rgba(0,0,0,0.85)', 'rgba(216,179,106,0.4)'); text(ctx, o.key, x, y0 + 23.5, 9.5, '#f3e3c3', 'center', SANS, 800, false);
        if (o.n !== null && o.n !== undefined) text(ctx, `${o.n}`, x + 20, y0 - 18, 12, '#fff', 'center', SANS, 900);
      });
    }

    // ── 화면 밖 적 표시
    for (const e of W.enemies) {
      if (!e.alive || e.dummy || e.fade > 0.5) continue;
      const sp = W.toScreen(e.x, e.y - 30), m = 40;
      if (sp.x > -10 && sp.x < G.W + 10 && sp.y > -10 && sp.y < H + 10) continue;
      const cx = G.W / 2, cy = H / 2, a = Math.atan2(sp.y - cy, sp.x - cx);
      const ex = G.clamp(sp.x, m, G.W - m), ey = G.clamp(sp.y, m + 70, H - m);
      ctx.save(); ctx.translate(ex, ey); ctx.rotate(a); ctx.globalAlpha = 0.85;
      ctx.fillStyle = e.isBoss ? '#ff4040' : e.elite ? '#ffcf3f' : '#ff6a5a'; ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-6, -8); ctx.lineTo(-2, 0); ctx.lineTo(-6, 8); ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    // ── 안내 문구
    const hint = W.state === 'doors' ? (W.doors.length > 1 ? `↖ ↗ 두 문 중 하나로 — ${touch ? '지도 버튼' : pad ? '십자 ↑' : 'M'}으로 앞길을 확인하세요` : '안쪽 문으로 나아가세요') :
      W.state === 'reward' && W.pickups.some(p => p.kind === 'orb') ? '빛나는 보상을 획득하세요' :
      W.state === 'shop' ? (touch ? '상인에게 다가가 상점 버튼 — 다 고르면 안쪽 문으로' : `상인에게 다가가 ${pad ? 'X' : 'E'} — 다 고르면 안쪽 문으로`) :
      W.state === 'event' ? ({ altar: W.altar && W.altar.used ? '안쪽 문으로 나아가세요' : '제단에서 기도할 수 있습니다 (그냥 지나가도 됩니다)', chapel: W.chapel && W.chapel.used ? '안쪽 문으로 나아가세요' : '장로에게 다가가 대화하세요 — 한 가지를 부탁할 수 있습니다', well: '우물에 동전을 던져 보세요 (15골드) — 무엇이 떠오를지 모릅니다', vault: W.chests && W.chests.some(c => c.state === 'open') ? '안쪽 문으로 나아가세요' : '상자는 하나만 열 수 있습니다 — 탐심을 조심하세요', wild: W.wild && W.wild.done ? '안쪽 문으로 나아가세요' : '받침대의 제안을 받을 수도, 시험하는 자에게 말씀으로 맞설 수도 있습니다', juniper: W.juniper && W.juniper.used ? '안쪽 문으로 나아가세요' : '모닥불 곁에서 쉬어 가세요 — 하나를 고를 수 있습니다', forge: W.forge && W.forge.used ? '안쪽 문으로 나아가세요' : '모루 앞에서 브살렐에게 장비 하나를 맡기세요' }[W.eventKind || 'altar'] || '') :
      W.state === 'hub' ? '위쪽 문으로 들어가면 여정이 시작됩니다 · 제단(강화) · 독서대(도감) · 게시판(설정)' :
      W.trial && W.state === 'fight' && W.time < 6 ? '시험의 방 — 끝까지 버티면 성물과 장비가 주어집니다' : '';
    if (hint) {
      ctx.font = `700 ${Math.round(13 * ts())}px ${SANS}`; const w = ctx.measureText(hint).width + 40, y = touch ? 100 : H - 118;
      pill(ctx, G.W / 2 - w / 2, y - 16, w, 32, 'rgba(8,6,12,0.72)', 'rgba(216,179,106,0.35)');
      text(ctx, hint, G.W / 2, y + 1, 13, '#f3d79a', 'center', SANS, 700, false);
    }
    // ── 보스 대사 자막
    const sb = W.subtitle;
    if (sb && W.time < sb.until) {
      ctx.globalAlpha = Math.min(1, (sb.until - W.time) / 0.4);
      const sg = ctx.createLinearGradient(G.W / 2 - 460, 0, G.W / 2 + 460, 0); sg.addColorStop(0, 'rgba(0,0,0,0)'); sg.addColorStop(0.5, 'rgba(0,0,0,0.8)'); sg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = sg; ctx.fillRect(G.W / 2 - 460, 92, 920, 78);
      text(ctx, sb.name, G.W / 2, 110, 13, sb.color, 'center', SANS, 800);
      text(ctx, `"${sb.text}"`, G.W / 2, 144, 18, '#f6ead0', 'center', SERIF, 800);
      ctx.globalAlpha = 1;
    }
    // ── 배너 (지역 진입 · 보스 등장 · 방 정화)
    const banner = (a, small, big, sub, bigColor) => {
      ctx.globalAlpha = a;
      const bgr = ctx.createLinearGradient(0, 0, G.W, 0); bgr.addColorStop(0, 'rgba(0,0,0,0)'); bgr.addColorStop(0.5, 'rgba(0,0,0,0.72)'); bgr.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = bgr; ctx.fillRect(0, 250, G.W, 146);
      const lg = ctx.createLinearGradient(G.W / 2 - 320, 0, G.W / 2 + 320, 0); lg.addColorStop(0, 'rgba(216,179,106,0)'); lg.addColorStop(0.5, 'rgba(216,179,106,0.9)'); lg.addColorStop(1, 'rgba(216,179,106,0)');
      ctx.fillStyle = lg; ctx.fillRect(G.W / 2 - 320, 258, 640, 1.5); ctx.fillRect(G.W / 2 - 320, 388, 640, 1.5);
      text(ctx, small, G.W / 2, 280, 14, '#cdb89a', 'center', SANS, 700);
      const sc = 1 + Math.max(0, 1 - a) * 0.1;
      ctx.save(); ctx.translate(G.W / 2, 322); ctx.scale(sc, sc); text(ctx, big, 0, 0, 44 / ts() * Math.min(1.15, ts()), bigColor, 'center', SERIF, 800); ctx.restore();
      text(ctx, sub, G.W / 2, 366, 14, '#f3e3c3', 'center', SANS, 700);
      ctx.globalAlpha = 1;
    };
    if (W.roomIdx === 0 && W.time < 3 && W.state !== 'intro') {
      const a = W.time < 0.4 ? W.time / 0.4 : W.time > 2.3 ? (3 - W.time) / 0.7 : 1;
      banner(a, st.verse, `${st.name}${st.special ? '' : ' 교회'}`, `"${st.overcome}"`, '#f6e6c3');
    }
    if (W.state === 'intro' && B) {
      const k = W.introT, a = k > 2.2 ? (2.6 - k) / 0.4 : k < 0.4 ? k / 0.4 : 1;
      const many = W.bosses && W.bosses.length > 1;
      banner(Math.max(0, Math.min(1, a)), many ? W.bosses.map(q => q.def.name.replace(/^.* · /, '')).join(' · ') : B.def.title, many ? st.bossTitle : (st.bossTitle && st.bossTitle !== B.def.name ? `${st.bossTitle} · ${B.def.name}` : B.def.name), `"${B.def.quote}"  (${B.def.verse})`, '#f6c86b');
    }
    if (W.clearT !== undefined && W.time - W.clearT < 1.6 && W.type !== 'boss') {
      const k = W.time - W.clearT, a = k < 0.15 ? k / 0.15 : k > 1.1 ? (1.6 - k) / 0.5 : 1;
      ctx.globalAlpha = a; const sc = k < 0.15 ? 1.4 - k / 0.15 * 0.4 : 1;
      ctx.save(); ctx.translate(G.W / 2, 200); ctx.scale(sc, sc);
      const lg = ctx.createLinearGradient(-260, 0, 260, 0); lg.addColorStop(0, 'rgba(216,179,106,0)'); lg.addColorStop(0.5, 'rgba(216,179,106,0.9)'); lg.addColorStop(1, 'rgba(216,179,106,0)');
      ctx.fillStyle = lg; ctx.fillRect(-260, 26, 520, 1.5);
      text(ctx, '정화 완료', 0, 0, 34, '#fff1c8', 'center', SERIF, 800); ctx.restore(); ctx.globalAlpha = 1;
    }
    // 분노 배너 (보스 2단계)
    if (W.rageT !== undefined && W.time - W.rageT < 1.5) {
      const k = W.time - W.rageT, a = k < 0.12 ? k / 0.12 : k > 1.0 ? (1.5 - k) / 0.5 : 1, sc = k < 0.12 ? 1.6 - k / 0.12 * 0.6 : 1;
      ctx.save(); ctx.globalAlpha = a; ctx.translate(G.W / 2, 220); ctx.scale(sc, sc);
      const rg = ctx.createLinearGradient(-300, 0, 300, 0); rg.addColorStop(0, 'rgba(120,0,0,0)'); rg.addColorStop(0.5, 'rgba(120,0,0,0.7)'); rg.addColorStop(1, 'rgba(120,0,0,0)'); ctx.fillStyle = rg; ctx.fillRect(-300, -34, 600, 68);
      text(ctx, '분 노', 0, 0, 40, '#ff6a5a', 'center', SERIF, 800); ctx.restore();
    }
    G.fx.drawFlies(ctx);
    G.touch.draw(ctx, W, dt);
    ctx.restore();
  };
  function badge(ctx, x, y, icon, col, n) {
    ctx.fillStyle = 'rgba(10,6,12,0.8)'; ctx.beginPath(); ctx.arc(x, y, 13, 0, G.TAU); ctx.fill();
    ctx.strokeStyle = G.rgba(col, 0.8); ctx.lineWidth = 1.5; ctx.stroke();
    G.drawIcon(ctx, icon, x, y, 19, { shadow: false });
    if (n > 1) { ctx.fillStyle = '#1a1018'; ctx.beginPath(); ctx.arc(x + 10, y + 9, 7, 0, G.TAU); ctx.fill(); ctx.font = `900 10px 'Noto Sans KR', sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.fillText(n, x + 10, y + 9.5); }
  }
  function edge(ctx, col, a) {
    if (a <= 0) return;
    const g = ctx.createRadialGradient(G.W / 2, G.H / 2, G.H * 0.35, G.W / 2, G.H / 2, G.H * 0.95);
    g.addColorStop(0, G.rgba(col, 0)); g.addColorStop(1, G.rgba(col, Math.min(0.8, a)));
    ctx.fillStyle = g; ctx.fillRect(0, 0, G.W, G.H);
  }
})();
