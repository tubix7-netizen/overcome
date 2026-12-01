'use strict';
// ───────── v2.3 조작 · 모션 다시 다듬기 ─────────
// 1. 일반 공격 = 깔끔한 3타 (달리기 · 멈춤 콤보처럼 의도치 않게 나가던 기술 제거). 대시 직후 공격 · 큰 칼 모으기는 유지
// 2. 자동 조준 (기본 켜짐): 공격할 때 앞쪽의 적을 겨눔. 터치 = 위쪽 조준 버튼 / PC = T / 패드 = 오른쪽 스틱 누르기
// 3. 공격 모션: 준비(뒤로 젖힘) → 휘두르기(몸통 비틀기 · 앞발 내딛기) → 마무리. 내려찍기는 들어 올렸다가 앉으며 찍음
(() => {
  const PP = G.Player.prototype, TAU = Math.PI * 2, PI = Math.PI;
  if (G.settings.aimAssist === undefined) G.settings.aimAssist = true;

  // ═════ 1. 공격 단순화
  for (const WD of Object.values(G.WEAPONS)) {
    delete WD.pause; delete WD.run;
    // 준비 동작이 보이도록 판정을 아주 조금 늦춤
    for (const k of ['a1', 'a2', 'a3']) { const m = WD[k]; if (!m || WD.range !== 'melee') continue; for (const h of m.hits) h.t += 0.035; m.dur += 0.035; m.cancel += 0.035; }
  }
  const L = {
    base: ['3타: 베기 · 역베기 · 회전베기', '대시 직후 공격: 질풍베기'],
    red: ['3타: 내려베기 · 올려베기 · 내려찍기', '3타를 꾹 누르면 모으기 (3단계)', '대시 직후 공격: 도약 내려찍기'],
    pale: ['3타: 혼불 찌르기 · 혼불 베기 · 영혼 낫 (적중 시 동료 소환)', '대시 직후 공격: 낫 회전', '완드 마무리로 동료 소환'],
    black: ['3타: 심판구 · 쌍둥이 구 · 저울 낙인(지점 폭발)', '대시 직후 공격: 심판의 파동'],
    white: ['3타: 속사 · 속사 · 세 갈래 화살 · 쏘면서 이동', '대시 직후 공격: 회전 사격', '공격을 길게 눌러 모아쏘기'],
  };
  for (const [id, l] of Object.entries(L)) { G.WEAPONS[id].lines = l; if (G.CLASSES[id]) G.CLASSES[id].weaponLines = l; }
  // 궁수 「매의 눈」 제거 (자동 조준으로 대체)
  delete G.SKILLS.hawk; G.SKILL_LIST = Object.keys(G.SKILLS);
  const fixSkills = b => { if (b && b.skills) b.skills = b.skills.map(s => s && G.SKILLS[s.id] ? s : null); };
  const ocr = G.game.continueRun; G.game.continueRun = function () { const r = G.save.data && G.save.data.run; if (r) fixSkills(r.build); return ocr.call(this); };

  // ═════ 2. 자동 조준
  PP.assistPick = function (W, dir, cone) {
    const R = this.weapon().autoR + 40, cur = this.autoT;
    let best = null, bs = 1e9;
    for (const e of W.enemies) {
      if (!e.alive || e.dummy || e.fade > 0.5) continue;
      const d = G.dist(this, e); if (d > R) continue;
      const da = dir === null ? 0 : Math.abs(G.angDiff(dir, G.ang(this, e)));
      if (cone && da > cone) continue;
      let sc = d + da * 160; if (e === cur) sc *= 0.7; if (e.isBoss) sc *= 0.9;
      if (sc < bs) { bs = sc; best = e; }
    }
    return best;
  };
  PP.updateAim = function (W, c) {
    this.lock = null;
    const touch = G.input.usingTouch, pad = !touch && G.input.stickAim();
    const mv = Math.hypot(c.move.x, c.move.y) > 0.2 ? Math.atan2(c.move.y, c.move.x) : null;
    let manual = null;
    if (touch) { if (c.aimVec && c.aimVec.m > 0.25) manual = Math.atan2(c.aimVec.y, c.aimVec.x); }
    else if (pad) { const rs = c.rstick; if (rs.m > 0.3) manual = Math.atan2(rs.y, rs.x); }
    else { const mw = W.mouseWorld(); manual = Math.atan2(mw.y - this.y, mw.x - this.x); }
    // 겨눌 기본 방향: 직접 조준 > 이동 방향 > 지금 바라보는 방향
    const base = manual !== null ? manual : mv !== null ? mv : this.aim;
    if (G.settings.aimAssist && W.type !== 'hub') {
      // PC 마우스는 커서 근처(부채꼴)만 살짝 보정, 터치 · 패드는 앞쪽 적을 넓게 잡음
      const T = this.assistPick(W, manual !== null || mv !== null ? base : null, !touch && !pad ? 0.75 : manual !== null ? 1.0 : null);
      this.autoT = T;
      const busy = c.attack || c.skill || c.skill2 || this.act || this.chg || this.focus;
      if (T && busy) { this.aim = G.ang(this, T); return; }
    } else this.autoT = null;
    if (manual !== null) this.aim = manual;
    else if (mv !== null) this.aim = this.turnTo(mv, 0.35);
  };
  PP.targetPoint = function (W, maxD) {
    let tx, ty;
    if (G.settings.aimAssist && this.autoT && this.autoT.alive) { tx = this.autoT.x; ty = this.autoT.y; }
    else if (!G.input.stickAim() && !G.input.usingTouch) { const mw = W.mouseWorld(); tx = mw.x; ty = mw.y; }
    else { tx = this.x + Math.cos(this.aim) * maxD * 0.8; ty = this.y + Math.sin(this.aim) * maxD * 0.8; }
    const d = Math.hypot(tx - this.x, ty - this.y);
    if (d > maxD) { tx = this.x + (tx - this.x) / d * maxD; ty = this.y + (ty - this.y) / d * maxD; }
    return { x: G.clamp(tx, 40, W.w - 40), y: G.clamp(ty, 40, W.h - 40) };
  };
  // 근접: 겨눈 적이 살짝 멀면 그쪽으로 한 걸음 더 (끌려가듯 붙음)
  const osm = PP.startMove;
  PP.startMove = function (W, key, lvl) {
    const r = osm.call(this, W, key, lvl), T = this.autoT, WD = this.weapon();
    if (this.act && T && T.alive && WD.range === 'melee' && G.settings.aimAssist) { const d = G.dist(this, T) - T.r; if (d > 70 && d < 240) this.lunge(G.ang(this, T), Math.min(90, (d - 60) * 0.6)); }
    return r;
  };
  // 켜고 끄기
  G.toggleAim = () => {
    G.settings.aimAssist = !G.settings.aimAssist; G.saveSettings && G.saveSettings();
    const P = G.game.player; if (P && G.game.world) G.fx.text(P.x, P.y - 96, G.settings.aimAssist ? '자동 조준 켜짐' : '자동 조준 꺼짐', G.settings.aimAssist ? '#fff1a8' : '#cccccc', 18, true);
    G.sfx('ui');
  };
  const opu = PP.update;
  PP.update = function (dt, W, c) { if (c.lock || G.input.phit(10) || G.input.phit(11)) G.toggleAim(); this.hawkT = 0; return opu.call(this, dt, W, c); };
  // 터치: 위쪽에 작은 조준 버튼
  const T = G.touch;
  T.BTN.push({ id: 'aim', x: 1240, y: 506, r: 32 }); // 공격 버튼 오른쪽 위 (엄지 닿는 곳)
  const odraw = T.draw;
  T.draw = function (ctx, W, dt) {
    const B = this.BTN.find(b => b.id === 'aim'); const save = this.BTN; this.BTN = save.filter(b => b.id !== 'aim');
    odraw.call(this, ctx, W, dt); this.BTN = save;
    if (!this.active) return;
    const on = G.settings.aimAssist, pr = this.down.aim;
    ctx.save(); ctx.translate(B.x, B.y); if (pr) ctx.scale(0.88, 0.88);
    ctx.globalAlpha = 0.9; ctx.fillStyle = on ? 'rgba(70,56,30,0.75)' : 'rgba(12,10,18,0.6)'; ctx.beginPath(); ctx.arc(0, 0, B.r, 0, TAU); ctx.fill();
    ctx.strokeStyle = on ? 'rgba(255,224,138,0.9)' : 'rgba(255,255,255,0.3)'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.globalAlpha = on ? 1 : 0.45; G.drawIcon(ctx, 'target', 0, -3, 30, { res: 2.5 });
    ctx.font = "800 10px 'Noto Sans KR', sans-serif"; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = on ? '#ffe9b0' : '#bbb'; ctx.fillText(on ? '켜짐' : '꺼짐', 0, B.r * 0.62);
    ctx.restore();
  };
  const octl = G.ctl;
  G.ctl = () => { const c = octl(); if (G.touch && G.touch.active) c.lock = G.touch.hit('aim'); return c; };
  // PC: 오른쪽 위에 상태 표시
  const ohud = G.drawHUD;
  G.drawHUD = (ctx, W, g) => {
    ohud(ctx, W, g);
    if (!W || G.input.usingTouch || g.mode !== 'play' || W.type === 'hub') return;
    const on = G.settings.aimAssist, pad = G.input.usingPad, s = `${pad ? 'R3' : 'T'}  자동 조준 ${on ? '켜짐' : '꺼짐'}`;
    ctx.save(); ctx.font = `800 ${Math.round(11 * Math.min(1.35, G.ts()))}px 'Noto Sans KR', sans-serif`; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,0.75)'; ctx.strokeText(s, G.W - 20, 24); ctx.fillStyle = on ? '#ffe08a' : 'rgba(240,225,200,0.6)'; ctx.fillText(s, G.W - 20, 24); ctx.restore();
  };

  // ═════ 3. 공격 모션
  if (!window.THREE || !G.M3) return;
  const M3 = G.M3, ease = t => 1 - Math.pow(1 - t, 3), back = t => G.outBack(Math.min(1, t)), clamp01 = t => Math.max(0, Math.min(1, t));
  const lerpR = (o, x, y, z, w) => { o.x = G.lerp(o.x, x, w); o.y = G.lerp(o.y, y, w); o.z = G.lerp(o.z, z, w); };
  // 한 동작의 진행: 준비(0→hit) · 휘두름(hit→hit+0.09) · 멈춤 · 풀림(끝 30%)
  const phase = (A) => {
    const m = A.m, hitT = (m.hits[0] && m.hits[0].t) || m.dur * 0.3, t = A.t;
    const wind = ease(clamp01(t / Math.max(0.04, hitT))), strike = t < hitT ? 0 : back((t - hitT) / 0.09);
    const rel = clamp01((t - m.dur * 0.7) / (m.dur * 0.3)), w = 1 - ease(rel);
    return { wind, strike, w, hitT };
  };
  const pose = (R, o, P) => {
    const A = P.act, [La, Ra] = R.arms, S = R.S, cls = P.b.cls, two = !!S.twoHand;
    if (!A || !A.m || A.key === 'skill' && !A.m.pose) return;
    const { wind, strike, w } = phase(A), id = A.m.pose, dir = A.m.swing ? Math.sign(A.m.swing[1] - A.m.swing[0]) || 1 : 1;
    const legs = R.legs, lunge = (k) => { if (!legs) return; const [Lf, Lb] = [legs[0], legs[1]]; Lf.th.rotation.z += 0.55 * k * w; Lf.kn.rotation.z -= 0.25 * k * w; Lb.th.rotation.z -= 0.45 * k * w; Lb.kn.rotation.z -= 0.35 * k * w; R.body.position.y -= 2.5 * k * w; };
    if (S.weapon === 'bow') return; // 활은 원래 자세
    if (id === 'overhead') {
      // 들어 올림 → 앉으며 내려찍기
      const up = 1 - strike, armZ = G.lerp(G.lerp(1.2, 2.95, wind), 0.7, strike);
      R.chest.rotation.z = G.lerp(R.chest.rotation.z, G.lerp(0.28 * wind, -0.5, strike), w);
      lerpR(Ra.sh.rotation, 0, 0.05, armZ, w); Ra.el.rotation.z = G.lerp(Ra.el.rotation.z, G.lerp(0.5, 0.05, strike), w); R.wh.rotation.z = G.lerp(R.wh.rotation.z, G.lerp(0.9 * up, 0.15, strike), w);
      if (two) { lerpR(La.sh.rotation, 0, 0.55, armZ - 0.05, w); La.el.rotation.z = G.lerp(La.el.rotation.z, 0.6, w); }
      if (legs && strike > 0) { for (const L of legs) { L.th.rotation.z += 0.45 * strike * w; L.kn.rotation.z -= 0.85 * strike * w; } R.body.position.y -= 6 * strike * w; }
      return;
    }
    if (id === 'thrust') {
      const armZ = G.lerp(G.lerp(1.3, 1.05, wind), 1.58, strike);
      R.chest.rotation.y = G.lerp(R.chest.rotation.y, G.lerp(-0.45 * wind, 0.3, strike), w); R.chest.rotation.z = G.lerp(R.chest.rotation.z, -0.3 * strike, w);
      lerpR(Ra.sh.rotation, 0, G.lerp(-0.35 * wind, 0.12, strike), armZ, w); Ra.el.rotation.z = G.lerp(Ra.el.rotation.z, G.lerp(1.7 * wind, 0.02, strike), w); R.wh.rotation.z = G.lerp(R.wh.rotation.z, G.lerp(1.2 * wind, 0, strike), w);
      lunge(strike); return;
    }
    if (id === 'cast' || id === 'raise') {
      const armZ = G.lerp(G.lerp(1.2, id === 'raise' ? 2.6 : 2.1, wind), 1.5, strike);
      lerpR(Ra.sh.rotation, 0, 0.1, armZ, w); Ra.el.rotation.z = G.lerp(Ra.el.rotation.z, G.lerp(0.7, 0.05, strike), w);
      R.chest.rotation.z = G.lerp(R.chest.rotation.z, G.lerp(0.15 * wind, -0.2, strike), w); lunge(strike * 0.6); return;
    }
    if (id === 'spin') { lerpR(Ra.sh.rotation, -0.5, 0, 1.5, w); Ra.el.rotation.z = 0.05; R.wh.rotation.z = 0.1; if (two) lerpR(La.sh.rotation, 0.3, 0.5, 1.4, w); lunge(0.4); return; }
    // 베기 (slash · heavy): 젖혔다가 몸통을 비틀며 가로질러 벰
    const heavy = id === 'heavy' || two, sw0 = -1.35 * dir, sw1 = 1.25 * dir;
    const yaw = G.lerp(sw0 * wind, sw1, strike), armZ = G.lerp(G.lerp(1.2, heavy ? 1.75 : 1.55, wind), heavy ? 1.0 : 1.12, strike);
    R.chest.rotation.y = G.lerp(R.chest.rotation.y, G.lerp(-0.55 * dir * wind, 0.6 * dir, strike), w);
    R.chest.rotation.z = G.lerp(R.chest.rotation.z, G.lerp(0.08 * wind, heavy ? -0.38 : -0.24, strike), w);
    R.head.rotation.y = G.lerp(R.head.rotation.y || 0, -R.chest.rotation.y * 0.5, w);
    lerpR(Ra.sh.rotation, G.lerp(-0.35 * wind, 0.15, strike), yaw, armZ, w);
    Ra.el.rotation.z = G.lerp(Ra.el.rotation.z, G.lerp(1.1 * wind, 0.08, strike), w);
    R.wh.rotation.z = G.lerp(R.wh.rotation.z, G.lerp(-0.4 * wind, -0.05, strike), w);
    if (two) { lerpR(La.sh.rotation, 0.3, yaw + 0.55, armZ - 0.1, w); La.el.rotation.z = G.lerp(La.el.rotation.z, 0.7, w); }
    lunge(strike);
  };
  // 모으기 자세: 무기를 뒤로 크게 들고 웅크림 (큰 칼 · 집중)
  const chargePose = (R, P) => {
    const C = P.chg || P.focus; if (!C) return;
    const k = ease(clamp01(C.t / 0.45)), [La, Ra] = R.arms, two = !!R.S.twoHand;
    if (R.S.weapon === 'bow') return;
    R.chest.rotation.z = 0.25 * k; R.chest.rotation.y = -0.3 * k;
    lerpR(Ra.sh.rotation, 0, -0.2, 2.8, k); Ra.el.rotation.z = 0.5; R.wh.rotation.z = 0.9 * k;
    if (two) lerpR(La.sh.rotation, 0, 0.35, 2.75, k);
    if (R.legs) { for (const L of R.legs) { L.th.rotation.z += 0.3 * k; L.kn.rotation.z -= 0.6 * k; } R.body.position.y -= 3.5 * k; }
    const sh = Math.sin(P.anim * 40) * 0.02 * (C.lvl || 0); R.body.position.x = sh * 30;
  };
  const ohero = M3.hero;
  M3.hero = (cls, dark) => {
    const R = ohero(cls, dark); R.jellyK = 0.45;
    const base = R.update; R.update = o => { base(o); if (R.head) R.head.rotation.y = 0; const P = o.hero; if (P) { if (P.chg || P.focus) chargePose(R, P); else pose(R, o, P); } };
    return R;
  };
  // 젤리는 주인공에겐 약하게 (덜 출렁이게)
  const olook = M3.Rig.prototype.look;
  M3.Rig.prototype.look = function (o) {
    const k = this.jellyK; if (k === undefined) return olook.call(this, o);
    const ud = this.root.userData, j0 = this._j || 0, v0 = this._jv || 0;
    olook.call(this, o);
    this._jv = G.lerp(v0, this._jv, k); this._j = G.lerp(j0, this._j, k);
    const s0 = ud.s0, j = this._j; this.root.scale.set(s0 * (1 - j * 0.5), s0 * (1 + j), s0 * (1 - j * 0.5));
  };
})();
