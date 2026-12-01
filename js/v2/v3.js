'use strict';
// ───────── v3 전투 깊이 ─────────
// (조사: 뱀서류 = 자주 오는 강화 선택과 시너지 · 진화 / 데드셀 = 무기마다 위험-보상, 읽히는 적 / 하데스 = 이동과 타격의 연결)
// A. 공격 버튼: 누르면 콤보, '꾹' 누르고 있으면 모으기 → 놓으면 무기마다 다른 모은 공격 (모든 무기 공통 규칙)
//    큰 칼 = 대지 내려찍기 · 검 = 회전 발도 · 완드 = 속성 폭발(완드 공격엔 마무리 적중 시 동료 소환) · 저울 = 4타 마법 + 심판 유성 · 활 = 모아쏘기
// B. 기술 → 공격 연계: 기술에 맞은 적에게 '표식'. 표식 붙은 적을 공격하면 "연계!" 폭발 + 기술 쿨타임 감소
// C. 이동: 독수리 날개 전에는 달리기(꾹 누르면 빨라짐), 얻은 뒤엔 누르면 대시 · 계속 누르면 달리기
// D. 레벨 업마다 '은혜' 셋 중 하나 (강화 · 무기 전용 · 두 은혜를 끝까지 올리면 진화)
(() => {
  const PP = G.Player.prototype, WP = G.World.prototype, TAU = Math.PI * 2, H = G.HIT, W5 = G.WEAPONS;
  G.ATK_PACE = 0.7; G.DMG_SCALE = 1.15;

  // ═════ A. 모으기 공격 (꾹)
  const fxSlash = (P, a, range, arc, col, o = {}) => G.fx.slash(P.x, P.y, a, range * 0.95, arc, col, o.dur || 0.22, o.width || 0.6, P, { dir: o.dir || 1, heavy: true, kind: o.kind });
  const shot = (P, W, a, o) => { const p = P.shotFrom(a, o.from || 26); W.shoot(Object.assign({ x: p.x, y: p.y, ang: a, team: 'p', weaponShot: { key: P.act?.key, lvl: P.act?.lvl || 0 }, life: 0.8, r: 8, kind: 'arrow', pierce: 0 }, o, { dmg: o.dmg * G.DMG_SCALE })); };
  const M = o => Object.assign({ dur: 0.5, cancel: 0.36, move: 0.1, step: 0, hits: [], pose: 'slash' }, o);
  W5.base.hold = M({ charge: [0.32, 0.66, 1.0], dur: 0.5, cancel: 0.36, pose: 'spin', spin: 0.42, sfx: 'swing_h', name: '회전 발도', start: (P, W, A) => P.lunge(A.a, 60 + A.lvl * 45), hits: [{ t: 0.1, f: (P, W, A) => {
    const R = [118, 138, 162, 190][A.lvl]; H.circHit(P, W, A, P.x, P.y, { r: R, dmg: [24, 44, 68, 98][A.lvl], kb: 260 + A.lvl * 60, stop: 0.1, w: A.lvl >= 2 ? 'x' : 'h' });
    fxSlash(P, A.a, R, TAU, A.lvl >= 2 ? '#bfe3ff' : '#d8ecff', { width: 0.7, dur: 0.3 }); G.fx.ring(P.x, P.y, 20, R, '#cfe6ff', 0.35, 8); G.fx.dustRing(P.x, P.y, R * 0.6, 12);
    if (P.st.swordWave) for (let i = 0; i < 4 + A.lvl * 2; i++) shot(P, W, A.a + i * TAU / (4 + A.lvl * 2), { spd: 680, dmg: 12, r: 20, kind: 'wave', pierce: 99, life: 0.45 });
  } }] });
  W5.red.hold = M({ charge: [0.42, 0.84, 1.26], dur: 0.66, cancel: 0.46, move: 0, step: 60, sfx: 'swing_h', pose: 'overhead', name: '대지 내려찍기', hits: [{ t: 0.22, f: (P, W, A) => G.gsSlam(P, W, A, A.lvl) }] });
  delete W5.red.a3.charge;
  W5.pale.hold = M({ charge: [0.32, 0.66, 1.0], dur: 0.5, cancel: 0.36, pose: 'spin', spin: 0.4, sfx: 'wand_h', name: '속성 폭발', hits: [{ t: 0.1, f: (P, W, A) => {
    const R = [110, 132, 158, 186][A.lvl], E = G.WAND_EL[P.elem || 'green']; H.circHit(P, W, A, P.x, P.y, { r: R, dmg: [18, 32, 50, 72][A.lvl], kb: 200, pull: A.lvl ? 0 : 0, stop: 0.09, w: A.lvl >= 2 ? 'x' : 'h', onContact: e => G.callCompanion(P, W, A, e), onHit: e => E.on(W, e, 1 + A.lvl * 0.5) });
    fxSlash(P, A.a, R, TAU, E.col, { kind: 'scythe', width: 0.8, dur: 0.3 }); G.fx.ring(P.x, P.y, 20, R, E.col, 0.4, 9); for (let i = 0; i < 10; i++) G.fx.soul(P.x + G.rand(-R, R) * 0.7, P.y + G.rand(-R, R) * 0.5, E.col);
  } }] });
  W5.black.hold = M({ charge: [0.38, 0.76, 1.14], dur: 0.55, cancel: 0.4, move: 0.2, sfx: 'magic', pose: 'raise', name: '심판 유성', hits: [{ t: 0.12, f: (P, W, A) => {
    const t = P.targetPoint(W, 480), R = [90, 112, 135, 165][A.lvl] * P.st.zoneMul, dl = 0.38;
    W.telegraph({ shape: 'circle', x: t.x, y: t.y, r: R, dur: dl, color: 'rgba(190,150,255,', friendly: true });
    W.later(dl, () => { H.circHit(P, W, null, t.x, t.y, { r: R, dmg: [28, 52, 82, 118][A.lvl], kb: 300, stop: 0.1, w: A.lvl >= 2 ? 'x' : 'h' }); G.fx.pillar(t.x, t.y, '#c8a8ff', 0.8, 70 + A.lvl * 20, 800); G.fx.ring(t.x, t.y, 10, R, '#b18cff', 0.45, 10); W.decal('scorch', t.x, t.y, { r: R * 0.7 }); G.fx.shake(6 + A.lvl * 3); G.sfx('slam'); });
  } }] });
  W5.black.a4 = M({ dur: 0.8, cancel: 0.66, move: 0.15, pose: 'cast', sfx: 'beam', name: '저울 광선', hits: [0.14, 0.26, 0.38, 0.5, 0.62].map(t => ({ t, f: (P, W, A) => { A.set.clear(); H.lineHit(P, W, A, P.x, P.y, P.aim, 460, 46, { dmg: 7, kb: 40, w: 'l' }); W.beam(P.x, P.y, P.aim, 460, 34, '#b18cff'); } })) });
  W5.white.hold = M({ charge: [0.28, 0.58, 0.88], dur: 0.36, cancel: 0.26, move: 0.4, sfx: 'bow_big', pose: 'draw', name: '모아쏘기', hits: [{ t: 0.05, f: (P, W, A) => {
    const lv = A.lvl; shot(P, W, P.aim, { spd: 1400 + lv * 180, dmg: [12, 28, 48, 74][lv], r: 11 + lv * 4, pierce: 99, life: 0.9, color: '#fff1a8', kind: lv >= 2 ? 'wave' : 'arrow', explode: lv === 3 ? 90 : 0 });
    for (let i = 1; i <= P.st.multishot && lv; i++) shot(P, W, P.aim + (i % 2 ? 1 : -1) * 0.12 * Math.ceil(i / 2), { spd: 1300, dmg: [0, 14, 22, 32][lv], r: 9, pierce: 2 });
    G.fx.streak(P.x, P.y, P.aim, '#fff1a8', 6 + lv * 4, 600, { z: 30, spread: 0.2 }); P.lunge(P.aim + Math.PI, 30 + lv * 25); G.fx.shake(2 + lv * 2);
  } }] });
  W5.base.lines = ['3타: 베기 · 역베기 · 회전베기', '꾹 = 회전 발도 (모을수록 넓고 강하게)', '대시 직후 공격: 질풍베기'];
  W5.red.lines = ['3타: 내려베기 · 올려베기 · 내려찍기', '꾹 = 대지 내려찍기 (3단계, 모으는 동안 버팀)', '가장 강한 근접'];
  W5.pale.lines = ['3타: 찌르기 · 베기 · 영혼 낫 — 마무리 적중 시 동료 소환', '꾹 = 속성 폭발', '기술로 완드 속성 전환'];
  W5.black.lines = ['4타 마법: 심판구 · 쌍둥이 구 · 저울 낙인 · 저울 광선', '꾹 = 심판 유성 (지점)', '중거리 범위 마법'];
  W5.white.lines = ['3타: 속사 · 속사 · 세 갈래 (쏘며 이동)', '꾹 = 모아쏘기 (관통 · 3단계는 폭발)', '가장 약하지만 안전'];
  for (const [id, WD] of Object.entries(W5)) if (G.CLASSES[id]) { G.CLASSES[id].weaponLines = WD.lines; G.CLASSES[id].atkName = WD.lines[0].replace(/^\d타( 마법)?: /, ''); }
  // 콤보 길이 (저울 4타) · 꾹 누르기
  PP.pressAttack = function (W) {
    const WD = this.weapon(), now = this.anim;
    if (this.act && this.act.t < this.act.m.cancel) { this.buf = 0.32; return; }
    const since = this.act ? 0 : this.lastEnd === undefined ? 99 : now - this.lastEnd;
    if (since > 0.95) this.ci = 0;
    const maxN = WD.a4 ? 4 : 3;
    let key;
    if (this.dashEnd !== undefined && now - this.dashEnd < 0.38 && WD.dash) { key = 'dash'; this.ci = 1; }
    else { const n = (this.ci || 0) % maxN + 1; key = 'a' + n; this.ci = n === maxN ? 0 : n; }
    this.buf = 0; this.act = null; this.startMove(W, key);
  };
  const ouc = PP.updateCharge;
  PP.updateCharge = function (dt, W, held) { return ouc.call(this, dt * (1 + (this.st.chargeSpd || 0)), W, held); };

  // ═════ 완드 속성 (마지막으로 흡수한 영혼의 색)
  G.WAND_EL = {
    red: { name: '불', col: '#ff7a3a', on: (W, e, k = 1) => { e.burn = { t: 3, tick: 0.5, dps: (7 + W.tier * 2.5) * k }; } },
    blue: { name: '얼음', col: '#7ac8ff', on: (W, e, k = 1) => { e.slowT = Math.max(e.slowT, 1.5 * k); if (!e.isBoss && k > 1.2) e.stun = Math.max(e.stun || 0, 0.3); } },
    green: { name: '독', col: '#5ae08a', on: (W, e, k = 1) => { e.poison = { t: 4, tick: 0.5, dps: (5 + e.maxHp * 0.012) * k }; } },
    gold: { name: '반석', col: '#ffc83a', on: (W, e, k = 1) => { if (!e.isBoss && G.chance(0.25 * k)) e.stun = Math.max(e.stun || 0, 0.5); } },
    violet: { name: '번개', col: '#c08aff', on: (W, e, k = 1) => { if (G.chance(0.3 * k)) { const n = W.enemies.find(q => q !== e && q.alive && G.dist(q, e) < 220); if (n) { W.bolts.push({ x1: e.x, y1: e.y - 10, x2: n.x, y2: n.y - 10, t: 0.18, col: '#d8b8ff' }); W.dealDamage(n, 8 + W.tier * 2, { proc: false, noDist: true, kb: 30 }); } } } },
  };
  // The finisher calls one companion per attack, even when it hits a crowd.
  const familiar = { grunt: 'lion', charger: 'ox', tank: 'ox', archer: 'eagle', caster: 'knight', swarm: 'serpents', bomber: 'serpents' };
  G.callCompanion = (P, W, A, enemy) => {
    if (!A || A.calledAlly || W.time < (W.nextCompanion || 0)) return;
    A.calledAlly = true;
    W.nextCompanion = W.time + 4;
    const evolved = P.st.lifebook && A.key === 'hold' && A.lvl >= 2;
    const type = enemy?.look?.t;
    const kind = evolved ? (P.elem === 'red' ? 'phoenix' : type === 'swarm' ? 'locusts' : 'seraph') : (familiar[type] || 'knight');
    const C = G.CREATURES[kind];
    const living = W.allies.filter(a => !a.temp && !a.dead && a.life > 0.1);
    const groups = [...new Set(living.map(a => a.group || a))];
    if (groups.length >= P.st.maxSummons) {
      for (const ally of living) if ((ally.group || ally) === groups[0]) ally.life = .01;
    }
    const group = {};
    for (let n = 0; n < (C.count || 1); n++) {
      const a = n * G.TAU / (C.count || 1);
      const cr = G.companions.spawn(W, kind, P.x + 14*Math.cos(a), P.y + 14*Math.sin(a), {life:C.life*(P.st.lifebook ? 1.6 : 1)});
      cr.group = group;
    }
    G.fx.text(P.x, P.y - 85, C.name, C.col, 16, true);
  };
  // ═════ B. 기술 → 공격 연계 (표식)
  for (const [k, E] of Object.entries(G.ELEM)) {
    const on = E.on;
    E.on = function (W, e, L) { on.call(this, W, e, L); if (e && e.alive !== false) { e.mark = { el: k, col: E.col, until: W.time + 4.5 }; const P = W.player; if (P.st.markSpread) { let n = P.st.markSpread; for (const q of W.enemies) { if (n <= 0) break; if (q !== e && q.alive && !q.mark && G.dist(q, e) < 200) { q.mark = { el: k, col: E.col, until: W.time + 4.5 }; n--; } } } } };
  }
  const odd = WP.dealDamage;
  WP.dealDamage = function (e, base, o = {}) {
    const P = this.player, s = P.st, A = P.act, mine = (o.w || o.weaponShot) && !o.noDist && o.proc !== false;
    const move = o.weaponShot || A;
    if (mine && move) { if (move.key === 'hold') base *= 1 + (s.chargeMul || 0); if (move.key === 'a3' || move.key === 'a4') base *= 1 + (s.finMul || 0); }
    const d = odd.call(this, e, base, o);
    if (!d || !mine || !e) return d;
    if (P.b.cls === 'pale') { const E = G.WAND_EL[P.elem || 'green']; if (e.alive) E.on(this, e, 1); }
    const mk = e.mark;
    if (mk && mk.until > this.time) {
      e.mark = null;
      const big = move && move.key === 'hold' && move.lvl >= 1, bonus = (10 + base * 0.7) * (1 + (s.linkMul || 0)) * (big ? 1.6 : 1);
      const x = e.x, y = e.y, R = 90 * (big ? 1.4 : 1);
      for (const q of this.enemies) if (q.alive && Math.hypot(q.x - x, q.y - y) < R + q.r) odd.call(this, q, bonus * (q === e ? 1 : 0.5), { proc: false, noDist: true, kb: 160, ang: G.ang({ x, y }, q), w: 'h' });
      G.fx.ring(x, y, 10, R, mk.col, 0.35, 10); G.fx.burstRays(x, y, 26, mk.col, 12, R * 1.5, 0.4); G.fx.spark(x, y, mk.col, 16, 320, 0.5, 4.5, { z: 26, shape: 'star' });
      G.fx.text(x, y - 90, big ? '강한 연계!' : '연계!', mk.col, big ? 26 : 21, true); G.sfx('crit'); this.hitstop = Math.max(this.hitstop, 0.1); G.fx.shake(7);
      const cdr = 0.5 + (s.linkCd || 0); if (P.scd) for (let i = 0; i < 2; i++) P.scd[i] = Math.max(0, P.scd[i] - cdr);
      if (s.linkHeal) P.heal(s.linkHeal, true);
      if (s.stormLink) { let n = 3; for (const q of this.enemies) { if (n <= 0) break; if (q.alive && q !== e && G.dist(q, e) < 260) { this.bolts.push({ x1: x, y1: y - 10, x2: q.x, y2: q.y - 10, t: 0.22, col: '#bfe4ff' }); odd.call(this, q, bonus * 0.6, { proc: false, noDist: true, kb: 60, w: 'm' }); n--; } } G.sfx('zap'); }
      this.run.stats.links = (this.run.stats.links || 0) + 1;
      if (!G.save.meta.tipLink && G.save.data) { G.save.data.meta.tipLink = 1; G.ui.toast('<b>연계!</b> 기술에 맞은 적(표식)을 공격하면 폭발하고 기술 쿨타임이 줄어듭니다'); }
    }
    return d;
  };
  // 여리고의 함성 (진화): 모은 공격이 충격파 + 탄환 삭제
  const osm = PP.startMove;
  PP.startMove = function (W, key, lvl) {
    const r = osm.call(this, W, key, lvl);
    if (key === 'hold' && this.st.jericho && lvl >= 1) { W.clearEnemyShots(); W.later(0.2, () => { H.circHit(this, W, null, this.x, this.y, { r: 220, dmg: 30 + lvl * 15, kb: 520, w: 'x' }); G.fx.ring(this.x, this.y, 20, 240, '#ffd166', 0.5, 10); G.sfx('horn'); G.fx.shake(10); }); }
    return r;
  };

  // ═════ C. 달리기 · 대시
  const octl = G.ctl;
  G.ctl = () => { const c = octl(), I = G.input, T = G.touch && G.touch.active ? G.touch : null; c.dashHeld = T ? T.held('dash') : I.down('Space') || I.down('ShiftLeft') || I.down('ShiftRight') || I.pbtn(0); return c; };
  const opu = PP.update;
  PP.update = function (dt, W, c) {
    const s = this.st, b = this.b, has = G.hasDash(b);
    if (!has) c = Object.assign({}, c, { dash: false });
    const runK = c.dashHeld && !this.act && !this.chg && !this.focus && Math.hypot(c.move.x, c.move.y) > 0.3 ? 1.32 : 1;
    this.sprint = runK > 1;
    // 꾹 누르기 → 모으기 시작 (한 번 친 뒤에도 계속 누르고 있으면)
    const WD = this.weapon(), held = !!c.attack;
    this.holdT = held ? (this.holdT || 0) + dt : 0;
    if (held && WD.hold && !this.chg && !this.focus && this.holdT > 0.26 && (!this.act || (this.act.t >= this.act.m.cancel && this.act.key !== 'hold'))) { this.act = null; this.chg = { key: 'hold', t: 0, lvl: 0, m: WD.hold }; this.armorT = 0; }
    if (runK > 1) { s.moveSpd *= runK; if (G.chance(dt * 10)) G.fx.dust(this.x, this.y, 1); }
    const r = opu.call(this, dt, W, c);
    if (runK > 1) s.moveSpd /= runK;
    return r;
  };

  // ═════ D. 레벨 업 은혜 (셋 중 하나)
  const R = (id, icon, name, desc, max, mod, o = {}) => Object.assign({ id, icon, name, desc, max, mod }, o);
  const GR = G.GRACE = [
    R('might', 'fist', '힘', '공격력 +12%', 5, (s, n) => s.atk *= 1 + 0.12 * n),
    R('haste', 'bolt', '날랜 손', '공격 속도 +10%', 4, (s, n) => s.atkSpd *= 1 + 0.1 * n),
    R('vigor', 'heart', '강건함', '최대 체력 +20', 5, (s, n) => s.maxHp += 20 * n),
    R('rock', 'shield', '반석', '받는 피해 -8%', 3, (s, n) => s.dmgTaken *= Math.pow(0.92, n)),
    R('keen', 'target', '분별', '치명타 확률 +7%', 4, (s, n) => s.crit += 0.07 * n),
    R('right', 'burst', '능력의 오른손', '치명타 피해 +30%', 3, (s, n) => s.critDmg += 0.3 * n),
    R('swift', 'wingboot', '독수리 깃', '이동 속도 +8%', 3, (s, n) => s.moveSpd *= 1 + 0.08 * n),
    R('vine', 'grapes', '포도나무 가지', '가한 피해의 2% 회복', 3, (s, n) => s.lifesteal += 0.02 * n),
    R('patience', 'hourglass', '인내', '모으기 18% 빠르게 · 모은 공격 피해 +25%', 3, (s, n) => { s.chargeSpd = 0.18 * n; s.chargeMul = 0.25 * n; }),
    R('finish', 'swords', '마무리', '마지막 타(3타 · 4타) 피해 +30%', 3, (s, n) => s.finMul = 0.3 * n),
    R('link', 'sparkle', '연계', '연계 폭발 피해 +40%', 3, (s, n) => s.linkMul = 0.4 * n),
    R('linkcd', 'refresh', '이어 가기', '연계할 때 기술 쿨타임 0.4초 더 줄어듦', 3, (s, n) => s.linkCd = 0.4 * n),
    R('linkheal', 'drop', '위로', '연계할 때 체력 3 회복', 2, (s, n) => s.linkHeal = 3 * n),
    R('spread', 'seal', '번지는 표식', '기술 표식이 근처 적 1명에게 더 붙음', 2, (s, n) => s.markSpread = n),
    R('focus', 'hourglass', '기술 숙련', '기술 쿨타임 -10%', 4, (s, n) => s.skillCd *= Math.pow(0.9, n)),
    R('power', 'star', '기술 위력', '기술 피해 +20%', 4, (s, n) => s.skillDmg *= 1 + 0.2 * n),
    R('boom', 'bomb', '처치 폭발', '적을 쓰러뜨리면 주변에 폭발', 3, (s, n) => s.killBoom = n),
    R('potion', 'potion', '기름 준비', '물약 최대 +1 · 지금 물약 +1', 2, (s, n) => s.maxPotions += n, { now: g => { g.run.build.potions++; } }),
    R('wave', 'wave', '좌우에 날선 검', '마지막 타에 검기 +1', 3, (s, n) => s.swordWave += n, { cls: 'base' }),
    R('quake', 'quake', '여진', '모은 내려찍기 뒤 여진 +1', 2, (s, n) => s.aftershock += n, { cls: 'red' }),
    R('multi', 'bow', '다중 사격', '화살 +1', 3, (s, n) => s.multishot += n, { cls: 'white' }),
    R('pierce', 'arrow', '꿰뚫는 화살', '관통 +1', 2, (s, n) => s.pierce += n, { cls: 'white' }),
    R('split', 'orb', '흩어지는 별', '마법구가 맞으면 둘로 나뉨', 2, (s, n) => s.splitShot += n, { cls: 'black' }),
    R('zone', 'scale', '공의의 저울', '마법 범위 +20%', 3, (s, n) => s.zoneMul *= 1 + 0.2 * n, { cls: 'black' }),
    R('legion', 'ghost', '그 뒤를 따르는 자', '소환수 최대 +1', 2, (s, n) => s.maxSummons += n, { cls: 'pale' }),
    R('deathpow', 'skull', '사망의 권세', '소환수 피해 +25%', 3, (s, n) => s.summonDmg *= 1 + 0.25 * n, { cls: 'pale' }),
    // 진화: 두 은혜를 끝까지 올리면 등장
    R('stormLink', 'storm', '보좌의 번개', '[진화] 연계 폭발이 주변 적 셋에게 번개로 튐', 1, s => s.stormLink = 1, { evo: ['link', 'spread'] }),
    R('jericho', 'trumpet', '여리고의 함성', '[진화] 모은 공격이 큰 충격파 + 적 탄환 삭제', 1, s => s.jericho = 1, { evo: ['patience', 'finish'] }),
    R('throne', 'throne', '보좌의 권세', '[진화] 기술을 쓸 때마다 보좌의 빛이 내리침', 1, s => s.throneSkill = 1, { evo: ['focus', 'power'] }),
    R('lion', 'lion', '유다 지파의 사자', '[진화] 공격력 +20% · 치명타 +10%', 1, s => { s.atk *= 1.2; s.crit += 0.1; }, { evo: ['might', 'keen'] }),
  ];
  G.GRACE_BY = Object.fromEntries(GR.map(g => [g.id, g]));
  const orc = PP.recalc;
  PP.recalc = function () { const b = this.b, gr = b.grace || {}; orc.call(this); const s = this.st; for (const [id, n] of Object.entries(gr)) { const g = G.GRACE_BY[id]; if (g && n > 0) g.mod(s, n); } if (b.hp > s.maxHp) b.hp = s.maxHp; };
  G.rollGrace = (b, n = 3) => {
    const gr = b.grace || {};
    const evo = GR.filter(g => g.evo && !gr[g.id] && g.evo.every(q => (gr[q] || 0) >= G.GRACE_BY[q].max));
    const pool = GR.filter(g => !g.evo && (!g.cls || g.cls === b.cls) && (gr[g.id] || 0) < g.max);
    const out = evo.slice(0, 1);
    while (out.length < n && pool.length) { const g = G.wpick(pool, q => (q.cls ? 1.6 : 1) * ((gr[q.id] || 0) ? 1.3 : 1)); out.push(g); pool.splice(pool.indexOf(g), 1); }
    return out;
  };
  G.ui.gracePick = function (done) {
    const g = G.game, b = g.run.build, list = G.rollGrace(b); if (!list.length) return done && done();
    g.mode = 'menu';
    const card = (q, i) => { const n = (b.grace || {})[q.id] || 0, evo = !!q.evo; return `<button class="card ${evo ? 'rar-e' : q.cls ? 'rar-r' : ''}" data-nav data-act="pick" data-i="${i}"><div class="c-key">${i + 1}</div><div class="c-rar" style="color:${evo ? '#ffb020' : q.cls ? '#4da3ff' : '#c9d1d9'}">${evo ? '진화' : q.cls ? '무기 전용' : '은혜'} · ${evo ? '' : `${n} → ${n + 1} / ${q.max}`}</div><div class="c-icon">${G.iconImg(q.icon, 'big')}</div><div class="c-name">${q.name}</div><div class="c-desc">${q.desc}</div></button>`; };
    const pick = q => { b.grace = b.grace || {}; b.grace[q.id] = (b.grace[q.id] || 0) + 1; if (q.now) q.now(g); const before = g.player.st.maxHp; g.player.recalc(); if (g.player.st.maxHp > before) g.player.heal(g.player.st.maxHp - before, true); G.sfx('card'); g.resume(); G.ui.toast(`${q.name} — ${q.desc}`); if (done) done(); };
    this.show(`<div class="screen grace"><h2>레벨 ${b.level} — 은혜를 고르세요</h2><div class="sub">셋 중 하나 · 숫자키 1~3 · 두 은혜를 끝까지 올리면 '진화'가 나타납니다</div><div class="row">${list.map(card).join('')}</div></div>`, {
      pick: a => pick(list[+a.dataset.i]), digit: i => list[i] && pick(list[i]),
    });
    G.sfx('levelup');
  };
  // 레벨 업 → 은혜 고르기 (전투 중이면 바로 · 메뉴 중이면 끝나고)
  const oxp = G.game.addXp;
  G.game.addXp = function (n) { const b = this.run.build, lv = b.level; oxp.call(this, n * 1.5); const up = b.level - lv; if (up > 0 && !this.run.hub) this.pendingGrace = (this.pendingGrace || 0) + up; };
  const ofr = G.game.frame;
  G.game.frame = function (ts) {
    if (this.pendingGrace > 0 && this.mode === 'play' && this.world && !G.ui.open && !(this.player && this.player.dead)) { this.pendingGrace--; G.ui.gracePick(); }
    return ofr.call(this, ts);
  };
  // 처치 폭발
  const okl = WP.kill;
  WP.kill = function (e) {
    const was = !e.dead; okl.call(this, e); const s = this.player.st;
    if (was && s.killBoom && !e.isBoss && !e.dummy) { const x = e.x, y = e.y, r = 70 + s.killBoom * 15; this.later(0.05, () => { for (const q of this.enemies) if (q.alive && Math.hypot(q.x - x, q.y - y) < r + q.r) this.dealDamage(q, 10 + 6 * s.killBoom + this.tier * 3, { proc: false, noDist: true, kb: 160, w: 'm' }); G.fx.ring(x, y, 8, r, '#ffb060', 0.3, 7); G.fx.spark(x, y, '#ffb060', 8, 220, 0.4, 3.5, { z: 16 }); }); }
  };

  // ═════ 적: 조금 더 단단하게 (한 마리 한 마리 싸우는 맛)
  const omu = WP.mult;
  WP.mult = function () { const m = omu.call(this); m.hp *= 1.2; return m; };

  // ═════ 표식 · 완드 속성 · 달리기 표시
  const ohud = G.drawHUD;
  G.drawHUD = (ctx, W, g) => {
    if (W && g.mode !== 'result') {
      for (const e of W.enemies) {
        if (!e.alive || !e.mark || e.mark.until <= W.time) continue;
        const sp = W.toScreen(e.x, e.y), hz = (W.headZ ? W.headZ(e) : 60) * (G.VIEW.C || 1) * W.zoom(), y = sp.y - hz - 22, k = Math.min(1, (e.mark.until - W.time) / 1);
        ctx.save(); ctx.globalAlpha = 0.5 + 0.5 * k; ctx.translate(sp.x, y); ctx.rotate(Math.PI / 4 + W.time * 2);
        ctx.fillStyle = e.mark.col; ctx.fillRect(-7, -7, 14, 14); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.strokeRect(-7, -7, 14, 14); ctx.restore();
      }
    }
    ohud(ctx, W, g);
    if (W && W.player && W.player.b.cls === 'pale' && W.type !== 'hub') { const E = G.WAND_EL[W.player.elem || 'green']; ctx.save(); ctx.font = "800 12px 'Noto Sans KR', sans-serif"; ctx.textBaseline = 'middle'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.8)'; const s = `완드 속성: ${E.name}`; ctx.strokeText(s, 20, 158); ctx.fillStyle = E.col; ctx.fillText(s, 20, 158); ctx.restore(); }
  };
})();
