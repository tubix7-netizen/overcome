'use strict';
// ───────── v2 전투: 무기마다 다른 공격 패턴 ─────────
// 공격 버튼 하나로:  ① 3타 연속  ② 2타 후 잠깐 멈췄다가 3타 = '멈춤 콤보'(다른 마무리)
//                   ③ 큰 칼 3타는 꾹 눌러 모으기(3단계)  ④ 달리다가 공격 = 달리기 공격  ⑤ 대시 직후 공격 = 반격
// 데미지 서열: 큰 칼(근접) > 검 > 완드(근접) > 저울(마법·중거리) > 활(원거리).  멀리서 맞힐수록 약해짐(거리 보정).
// 대시는 처음엔 없음 → 첫 정예 · 중간 보스 · 보스를 쓰러뜨리면 '독수리 날개'를 얻어 해금.
(() => {
  const PP = G.Player.prototype, WP = G.World.prototype, TAU = Math.PI * 2;
  G.DMG_SCALE = 0.82;

  // ── 거리 보정: 붙어서 때릴수록 강하고, 멀리서 맞힐수록 약함
  G.distMul = d => d <= 150 ? 1.2 : d <= 320 ? 1.2 - (d - 150) / 170 * 0.2 : d <= 680 ? 1 - (d - 320) / 360 * 0.32 : 0.68;
  const odd = WP.dealDamage;
  WP.dealDamage = function (e, base, o = {}) {
    if (!e || !e.alive) return 0;
    const P = this.player;
    if (!o.noDist && !e.dummy) base *= G.distMul(G.dist(P, e));
    if (o.w) G.hitW = o.w;
    const d = odd.call(this, e, base, o);
    G.hitW = null;
    if (d && e) { e.hitT = 0.16; e.jolt = Math.min(1.4, (e.jolt || 0) + (o.w === 'x' ? 1.2 : o.w === 'h' ? 0.8 : 0.45)); }
    return d;
  };

  // ── 판정 도우미 (한 동작에서 같은 적은 한 번만: A.set)
  const strike = (P, W, e, o, ang) => {
    const dealt = W.dealDamage(e, o.dmg * G.DMG_SCALE, { kb: o.kb || 0, ang, hitstop: o.stop || 0, w: o.w || 'm', proc: o.proc, noDist: o.noDist });
    if (dealt && o.onContact) o.onContact(e);
    if (!e.alive) return;
    if (o.stun) { if (e.isBoss) e.rest = (e.rest || 0) + o.stun * 0.3; else e.stun = Math.max(e.stun || 0, o.stun); }
    if (o.pull) { const a = Math.atan2(P.y - e.y, P.x - e.x); if (!e.isBoss) { e.kx += Math.cos(a) * o.pull; e.ky += Math.sin(a) * o.pull; } }
    if (o.onHit) o.onHit(e);
  };
  const arcHit = (P, W, A, a, o) => {
    let n = 0;
    for (const e of W.enemies) {
      if (!e.alive || (A && A.set.has(e) && !o.multi)) continue;
      const d = G.dist(P, e), ea = G.ang(P, e);
      if (d < o.range + e.r * 0.8 && (Math.abs(G.angDiff(a, ea)) < o.arc / 2 + Math.atan2(e.r, Math.max(1, d)) || d < e.r + 16)) { if (A) A.set.add(e); strike(P, W, e, o, ea); n++; }
    }
    if (W.hitPropsArc) W.hitPropsArc(P, a, o.range, o.arc);
    return n;
  };
  const circHit = (P, W, A, x, y, o) => {
    let n = 0;
    for (const e of W.enemies) {
      if (!e.alive || (A && A.set.has(e) && !o.multi) || Math.hypot(e.x - x, e.y - y) > o.r + e.r) continue;
      if (A && !o.multi) A.set.add(e); strike(P, W, e, o, Math.atan2(e.y - y, e.x - x)); n++;
    }
    if (W.hitPropsCircle) W.hitPropsCircle(x, y, o.r);
    return n;
  };
  const lineHit = (P, W, A, x, y, a, len, w, o) => {
    let n = 0; const c = Math.cos(a), s = Math.sin(a);
    for (const e of W.enemies) {
      if (!e.alive || (A && A.set.has(e) && !o.multi)) continue;
      const dx = e.x - x, dy = e.y - y, along = dx * c + dy * s, perp = Math.abs(-dx * s + dy * c);
      if (along > -e.r && along < len + e.r && perp < w / 2 + e.r) { if (A && !o.multi) A.set.add(e); strike(P, W, e, o, a); n++; }
    }
    if (W.hitProps) W.hitProps(p => { const dx = p.x - x, dy = p.y - y, al = dx * c + dy * s; return al > 0 && al < len && Math.abs(-dx * s + dy * c) < w / 2 + 16; });
    return n;
  };
  G.HIT = { arcHit, circHit, lineHit, strike };

  const fxSlash = (P, a, range, arc, col, o = {}) => G.fx.slash(P.x, P.y, a, range * 0.95, arc, col, o.dur || 0.2, o.width || 0.5, P, { dir: o.dir || 1, heavy: !!o.heavy, kind: o.kind });
  const front = (P, a, d) => ({ x: P.x + Math.cos(a) * d, y: P.y + Math.sin(a) * d });
  const slam = (W, x, y, R, col, k = 1) => {
    G.fx.ring(x, y, 12, R, col, 0.32, 9 * k); G.fx.ring(x, y, 6, R * 1.35, '#fff6e0', 0.45, 3);
    G.fx.dustRing(x, y, R * 0.55, 10 + Math.round(6 * k)); G.fx.debris(x, y, '#8a7a6a', Math.round(5 * k)); W.decal('crack', x, y, { r: R * 0.75 });
    G.fx.spark(x, y, col, Math.round(10 * k), 320, 0.5, 4, { z: 10 });
  };
  const shot = (P, W, a, o) => { const p = P.shotFrom(a, o.from || 26); W.shoot(Object.assign({ x: p.x, y: p.y, ang: a, team: 'p', weaponShot: { key: P.act?.key, lvl: P.act?.lvl || 0 }, life: 0.7, r: 8, kind: 'arrow', pierce: 0 }, o, { dmg: o.dmg * G.DMG_SCALE })); };

  // ═════ 무기 정의
  // move: dur(전체) cancel(다음 입력 가능) move(이동 배율) step(앞으로 내딛기) hits[{t,f}] pose
  const M = (o) => Object.assign({ dur: 0.3, cancel: 0.18, move: 0.25, step: 0, hits: [], pose: 'slash' }, o);
  const W5 = G.WEAPONS = {};

  // ── 순례자 · 검: 빠른 3연 베기
  W5.base = {
    name: '검', range: 'melee', autoR: 330,
    lines: ['3타: 베기 · 역베기 · 회전베기', '멈춤 콤보(2타 후 잠깐 쉬고 공격): 삼연찌르기', '달리며 공격: 돌진 찌르기 · 대시 후 공격: 질풍베기'],
    a1: M({ dur: 0.3, cancel: 0.16, step: 46, sfx: 'swing_l', swing: [-1.7, 1.5], hits: [{ t: 0.06, f: (P, W, A) => { arcHit(P, W, A, A.a, { range: 100, arc: 1.95, dmg: 15, kb: 140, stop: 0.05, w: 'l' }); fxSlash(P, A.a, 100, 1.95, '#d8ecff', { dir: 1 }); } }] }),
    a2: M({ dur: 0.3, cancel: 0.16, step: 46, sfx: 'swing_l', swing: [1.7, -1.5], hits: [{ t: 0.06, f: (P, W, A) => { arcHit(P, W, A, A.a, { range: 100, arc: 1.95, dmg: 16, kb: 150, stop: 0.05, w: 'l' }); fxSlash(P, A.a, 100, 1.95, '#d8ecff', { dir: -1 }); } }] }),
    a3: M({ dur: 0.44, cancel: 0.32, step: 70, sfx: 'swing_m', pose: 'spin', spin: 0.3, hits: [{ t: 0.1, f: (P, W, A) => {
      circHit(P, W, A, P.x, P.y, { r: 122, dmg: 27, kb: 320, stop: 0.08, w: 'm' });
      fxSlash(P, A.a, 122, TAU, '#9fd0ff', { heavy: true, dur: 0.26 }); G.fx.ring(P.x, P.y, 20, 122, '#cfe6ff', 0.3, 6); G.fx.shake(5); G.fx.punch(0.03);
      if (P.st.swordWave) for (let i = 0; i < P.st.swordWave; i++) shot(P, W, A.a + (i - (P.st.swordWave - 1) / 2) * 0.25, { spd: 720, dmg: 16, r: 22, kind: 'wave', pierce: 99, life: 0.6 });
    } }] }),
    pause: M({ dur: 0.7, cancel: 0.56, move: 0.15, sfx: 'swing_l', pose: 'thrust', name: '삼연찌르기', hits: [0.05, 0.15, 0.25].map((t, i) => ({ t, f: (P, W, A) => {
      A.set.clear(); P.lunge(A.a, 30); lineHit(P, W, A, P.x, P.y, A.a + (i - 1) * 0.12, 150, 46, { dmg: 9, kb: 60, stop: 0.03, w: 'l' });
      G.fx.slash(P.x, P.y, A.a + (i - 1) * 0.12, 150, 0.22, '#e6f4ff', 0.12, 0.25, P, { kind: 'thrust' }); G.sfx('swing_l');
    } })).concat([{ t: 0.4, f: (P, W, A) => {
      A.set.clear(); P.lunge(A.a, 110); lineHit(P, W, A, P.x, P.y, A.a, 185, 64, { dmg: 22, kb: 300, stop: 0.09, w: 'm', stun: 0.5 });
      G.fx.slash(P.x, P.y, A.a, 190, 0.3, '#9fd0ff', 0.2, 0.45, P, { kind: 'thrust', heavy: true }); G.fx.streak(P.x + Math.cos(A.a) * 150, P.y + Math.sin(A.a) * 150, A.a, '#cfe6ff', 8, 520, { z: 26, spread: 0.6 }); G.fx.shake(6); G.sfx('swing_m');
    } }]) }),
    run: M({ dur: 0.38, cancel: 0.26, move: 0, name: '돌진 찌르기', pose: 'thrust', sfx: 'swing_m', start: (P, W, A) => P.lunge(A.a, 150), hits: [{ t: 0.08, f: (P, W, A) => { lineHit(P, W, A, P.x, P.y, A.a, 135, 56, { dmg: 21, kb: 260, stop: 0.06, w: 'm' }); G.fx.slash(P.x, P.y, A.a, 140, 0.3, '#cfe6ff', 0.16, 0.4, P, { kind: 'thrust' }); } }] }),
    dash: M({ dur: 0.36, cancel: 0.24, step: 40, name: '질풍베기', sfx: 'swing_m', swing: [-2, 2], hits: [{ t: 0.05, f: (P, W, A) => { arcHit(P, W, A, A.a, { range: 125, arc: 2.7, dmg: 23, kb: 240, stop: 0.06, w: 'm' }); fxSlash(P, A.a, 125, 2.7, '#bfe3ff', { heavy: true }); } }] }),
  };

  // ── 붉은 말 · 큰 칼: 느리고 가장 묵직함, 3타는 꾹 눌러 모으기
  const gsSlam = (P, W, A, lvl) => {
    const R = [118, 140, 170, 210][lvl], dmg = [58, 98, 145, 205][lvl], c = front(P, A.a, 72);
    circHit(P, W, A, c.x, c.y, { r: R, dmg, kb: 340 + lvl * 60, stop: [0.1, 0.13, 0.16, 0.2][lvl], w: lvl ? 'x' : 'h', stun: lvl ? 0.4 + lvl * 0.2 : 0 });
    slam(W, c.x, c.y, R, lvl >= 2 ? '#ffb070' : '#ff9a7a', 1 + lvl * 0.5);
    G.fx.shake(9 + lvl * 3); G.fx.punch(0.05 + lvl * 0.025); G.buzz(30 + lvl * 25);
    if (lvl >= 2) { // 땅이 갈라지는 균열
      const len = lvl === 3 ? 400 : 260;
      W.later(0.08, () => { lineHit(P, W, null, c.x, c.y, A.a, len, 70, { dmg: dmg * 0.45, kb: 200, w: 'm' }); for (let k = 1; k <= 5; k++) { const q = front(c, A.a, len * k / 5); W.later(k * 0.035, () => { G.fx.dust(q.x, q.y, 5); G.fx.debris(q.x, q.y, '#8a6a5a', 3); W.decal('crack', q.x, q.y, { r: 34 }); }); } });
    }
    if (lvl === 3) { G.fx.flash('#fff2d8', 0.25); G.fx.burstRays(c.x, c.y, 20, '#ffc890', 16, R * 1.4, 0.5); W.hitstop = Math.max(W.hitstop, 0.12); }
    if (P.st.swordWave) for (let i = 0; i < P.st.swordWave; i++) shot(P, W, A.a + (i - (P.st.swordWave - 1) / 2) * 0.25, { spd: 700, dmg: 30 + lvl * 10, r: 34, kind: 'wave', pierce: 99, life: 0.6, color: 'rgba(255,150,120,0.85)' });
    for (let i = 1; i <= P.st.aftershock && lvl; i++) W.later(0.3 * i, () => { circHit(P, W, null, c.x, c.y, { r: R * 1.25, dmg: 26, kb: 200 }); G.fx.ring(c.x, c.y, R * 0.5, R * 1.25, '#ff9f7a', 0.35, 6); G.fx.shake(5); G.sfx('slam'); });
  };
  G.gsSlam = gsSlam;
  W5.red = {
    name: '큰 칼', range: 'melee', autoR: 360,
    lines: ['3타: 내려베기 · 올려베기 · 내려찍기', '3타를 꾹 누르면 모으기 (3단계, 모으는 동안 버팀)', '멈춤 콤보: 대검 회오리 · 달리며: 어깨 돌진 · 대시 후: 도약 내려찍기'],
    a1: M({ dur: 0.56, cancel: 0.36, move: 0.12, step: 52, sfx: 'swing_h', swing: [-1.9, 1.6], pose: 'heavy', hits: [{ t: 0.17, f: (P, W, A) => { arcHit(P, W, A, A.a, { range: 140, arc: 2.5, dmg: 34, kb: 240, stop: 0.08, w: 'h' }); fxSlash(P, A.a, 140, 2.5, '#ff8a6a', { heavy: true, dir: 1, width: 0.62, dur: 0.24 }); G.fx.shake(4); } }] }),
    a2: M({ dur: 0.58, cancel: 0.38, move: 0.12, step: 52, sfx: 'swing_h', swing: [1.9, -1.6], pose: 'heavy', hits: [{ t: 0.18, f: (P, W, A) => { arcHit(P, W, A, A.a, { range: 142, arc: 2.5, dmg: 38, kb: 260, stop: 0.085, w: 'h' }); fxSlash(P, A.a, 142, 2.5, '#ff8a6a', { heavy: true, dir: -1, width: 0.62, dur: 0.24 }); G.fx.shake(4); } }] }),
    a3: M({ dur: 0.66, cancel: 0.46, move: 0, step: 60, sfx: 'swing_h', pose: 'overhead', charge: [0.42, 0.84, 1.26], hits: [{ t: 0.22, f: (P, W, A) => gsSlam(P, W, A, A.lvl) }] }),
    pause: M({ dur: 0.95, cancel: 0.82, move: 0.55, name: '대검 회오리', pose: 'spin', spin: 0.95, sfx: 'swing_h', hits: [0.1, 0.32, 0.54, 0.76].map(t => ({ t, f: (P, W, A) => { A.set.clear(); circHit(P, W, A, P.x, P.y, { r: 128, dmg: 25, kb: 130, stop: 0.04, w: 'h' }); fxSlash(P, A.a + t * 9, 128, TAU, '#ff9a7a', { heavy: true, dur: 0.22 }); G.sfx('swing_h'); G.fx.dustRing(P.x, P.y, 60, 6); } })) }),
    run: M({ dur: 0.44, cancel: 0.3, move: 0, name: '어깨 돌진', pose: 'heavy', sfx: 'swing_h', start: (P, W, A) => { P.lunge(A.a, 175); P.armorT = 0.3; }, hits: [{ t: 0.1, f: (P, W, A) => { arcHit(P, W, A, A.a, { range: 92, arc: 1.7, dmg: 30, kb: 420, stop: 0.09, w: 'h', stun: 0.7 }); G.fx.ring(P.x + Math.cos(A.a) * 40, P.y + Math.sin(A.a) * 40, 10, 80, '#ffb4a2', 0.25, 6); G.fx.shake(6); } }] }),
    dash: M({ dur: 0.56, cancel: 0.44, move: 0, name: '도약 내려찍기', pose: 'overhead', sfx: 'swing_h', start: (P, W, A) => { A.leap = 1; P.lunge(A.a, 120); }, tick: (P, W, A) => { P.z = A.t < 0.3 ? Math.sin(A.t / 0.3 * Math.PI * 0.5) * 80 : Math.max(0, 80 - (A.t - 0.3) * 1200); }, hits: [{ t: 0.33, f: (P, W, A) => { P.z = 0; circHit(P, W, A, P.x, P.y, { r: 130, dmg: 50, kb: 340, stop: 0.11, w: 'h' }); slam(W, P.x, P.y, 130, '#ff9a7a', 1.3); G.fx.shake(10); G.sfx('slam'); } }] }),
  };

  // ── 청황색 말 · 완드(근접): 혼불 찌르기 · 영혼 낫 — 맞힌 적의 적중 시 동료 소환
  const callAlly = (P, W, A) => enemy => G.callCompanion(P, W, A, enemy);
  W5.pale = {
    name: '완드', range: 'melee', autoR: 330,
    lines: ['3타: 혼불 찌르기 · 혼불 베기 · 영혼 낫 (적중 시 동료 소환)', '멈춤 콤보: 망령의 손 (적을 끌어당김)', '달리며: 유령 질주 · 대시 후: 낫 회전 · 완드 마무리로 동료 소환'],
    a1: M({ dur: 0.27, cancel: 0.14, step: 40, sfx: 'wand_l', pose: 'thrust', hits: [{ t: 0.06, f: (P, W, A) => { arcHit(P, W, A, A.a, { range: 98, arc: 1.35, dmg: 12, kb: 100, stop: 0.04, w: 'l' }); G.fx.slash(P.x, P.y, A.a, 100, 0.5, '#8ff0c8', 0.14, 0.3, P, { kind: 'thrust' }); } }] }),
    a2: M({ dur: 0.3, cancel: 0.16, step: 40, sfx: 'wand_l', swing: [1.6, -1.4], hits: [{ t: 0.07, f: (P, W, A) => { arcHit(P, W, A, A.a, { range: 102, arc: 2.1, dmg: 13, kb: 120, stop: 0.045, w: 'l' }); fxSlash(P, A.a, 102, 2.1, '#8ff0c8', { dir: -1 }); } }] }),
    a3: M({ dur: 0.46, cancel: 0.32, step: 60, sfx: 'wand_h', swing: [-2.4, 2.2], pose: 'heavy', hits: [{ t: 0.12, f: (P, W, A) => { arcHit(P, W, A, A.a, { range: 128, arc: 3.6, dmg: 22, kb: 210, stop: 0.07, w: 'm', onContact: callAlly(P, W, A) }); fxSlash(P, A.a, 128, 3.6, '#5effc0', { heavy: true, width: 0.7, dur: 0.26, kind: 'scythe' }); G.fx.shake(4); } }] }),
    pause: M({ dur: 0.55, cancel: 0.42, move: 0.1, name: '망령의 손', pose: 'cast', sfx: 'wand_h', hits: [{ t: 0.18, f: (P, W, A) => {
      arcHit(P, W, A, A.a, { range: 240, arc: 1.5, dmg: 16, pull: 520, stun: 0.35, stop: 0.05, w: 'm', onContact: callAlly(P, W, A) });
      for (let i = 0; i < 14; i++) { const d = G.rand(60, 230), q = A.a + G.rand(-0.7, 0.7); G.fx.soul(P.x + Math.cos(q) * d, P.y + Math.sin(q) * d, '#8ff0c8'); }
      G.fx.slash(P.x, P.y, A.a, 240, 1.5, '#5effc0', 0.25, 0.8, P, { kind: 'scythe' });
    } }] }),
    run: M({ dur: 0.4, cancel: 0.28, move: 0, name: '유령 질주', pose: 'thrust', sfx: 'wand_l', start: (P, W, A) => { P.lunge(A.a, 165); P.inv = Math.max(P.inv, 0.25); }, hits: [0.05, 0.15, 0.25].map(t => ({ t, f: (P, W, A) => { circHit(P, W, A, P.x, P.y, { r: 56, dmg: 11, kb: 80, w: 'l' }); G.fx.soul(P.x, P.y, '#bfffe6'); } })) }),
    dash: M({ dur: 0.4, cancel: 0.28, name: '낫 회전', pose: 'spin', spin: 0.3, sfx: 'wand_h', hits: [{ t: 0.08, f: (P, W, A) => { circHit(P, W, A, P.x, P.y, { r: 115, dmg: 20, kb: 220, stop: 0.06, w: 'm', onContact: callAlly(P, W, A) }); fxSlash(P, A.a, 115, TAU, '#5effc0', { heavy: true, kind: 'scythe' }); } }] }),
  };

  // ── 검은 말 · 저울(마법): 심판구 · 쌍구 · 저울 낙인 (중거리)
  const orb = (P, W, a, dmg, o = {}) => shot(P, W, a, Object.assign({ spd: 640, dmg, r: 11, kind: 'orb', color: '#b18cff', homing: 2.6, life: 0.85, from: 30, split: P.st.splitShot }, o));
  W5.black = {
    name: '저울', range: 'mid', autoR: 520, reaim: true,
    lines: ['3타: 심판구 · 쌍둥이 구 · 저울 낙인(지점 폭발)', '멈춤 콤보: 저울 광선 (관통)', '달리며: 흩어지는 구 · 대시 후: 심판의 파동'],
    a1: M({ dur: 0.36, cancel: 0.2, move: 0.55, pose: 'cast', sfx: 'orb', hits: [{ t: 0.08, f: (P, W, A) => orb(P, W, P.aim, 11) }] }),
    a2: M({ dur: 0.36, cancel: 0.2, move: 0.55, pose: 'cast', sfx: 'orb', hits: [{ t: 0.08, f: (P, W, A) => { orb(P, W, P.aim - 0.15, 8); orb(P, W, P.aim + 0.15, 8); } }] }),
    a3: M({ dur: 0.52, cancel: 0.36, move: 0.3, pose: 'raise', sfx: 'orb', hits: [{ t: 0.1, f: (P, W, A) => {
      const t = P.targetPoint(W, 440), R = 92 * P.st.zoneMul;
      W.telegraph({ shape: 'circle', x: t.x, y: t.y, r: R, dur: 0.32, color: 'rgba(190,150,255,', friendly: true });
      W.later(0.32, () => { circHit(P, W, null, t.x, t.y, { r: R, dmg: 27, kb: 220, stop: 0.07, w: 'm' }); G.fx.pillar(t.x, t.y, '#c8a8ff', 0.6, 60, 560); G.fx.ring(t.x, t.y, 10, R, '#b18cff', 0.35, 8); W.decal('rune', t.x, t.y, { r: R * 0.8, col: '#b18cff' }); G.fx.shake(4); G.sfx('magic_boom'); });
    } }] }),
    pause: M({ dur: 0.8, cancel: 0.68, move: 0.15, name: '저울 광선', pose: 'cast', sfx: 'beam', hits: [0.14, 0.26, 0.38, 0.5, 0.62].map(t => ({ t, f: (P, W, A) => { A.set.clear(); lineHit(P, W, A, P.x, P.y, P.aim, 460, 46, { dmg: 6.5, kb: 40, w: 'l' }); W.beam(P.x, P.y, P.aim, 460, 34, '#b18cff'); } })) }),
    run: M({ dur: 0.4, cancel: 0.26, move: 0.8, name: '흩어지는 구', pose: 'cast', sfx: 'orb', hits: [{ t: 0.06, f: (P, W, A) => { for (const s of [-0.4, 0, 0.4]) orb(P, W, P.aim + s, 8, { spd: 520, homing: 3.5 }); } }] }),
    dash: M({ dur: 0.42, cancel: 0.3, move: 0.3, name: '심판의 파동', pose: 'raise', sfx: 'magic_boom', hits: [{ t: 0.06, f: (P, W, A) => { circHit(P, W, A, P.x, P.y, { r: 125, dmg: 17, kb: 340, stop: 0.05, w: 'm' }); G.fx.ring(P.x, P.y, 10, 125, '#b18cff', 0.35, 10); G.fx.burstRays(P.x, P.y, 30, '#d6c2ff', 12, 140, 0.4); } }] }),
  };

  // ── 흰 말 · 활: 멀리서 빠르게, 그러나 가장 약함 (피하면서 쏘기)
  W5.white = {
    name: '활', range: 'far', autoR: 760, reaim: true,
    lines: ['3타: 속사 · 속사 · 세 갈래 화살', '멈춤 콤보: 꿰뚫는 화살 · 쏘면서 움직일 수 있음', '달리며: 물러나며 쏘기 · 대시 후: 회전 사격 · 공격을 길게 눌러 모아쏘기'],
    a1: M({ dur: 0.32, cancel: 0.2, move: 0.8, pose: 'draw', sfx: 'bow', hits: [{ t: 0.05, f: (P, W, A) => shot(P, W, P.aim, { spd: 1150, dmg: 8, pierce: P.st.pierce, explode: P.st.explodeShot ? 50 : 0 }) }] }),
    a2: M({ dur: 0.32, cancel: 0.2, move: 0.8, pose: 'draw', sfx: 'bow', hits: [{ t: 0.05, f: (P, W, A) => shot(P, W, P.aim, { spd: 1150, dmg: 8, pierce: P.st.pierce, explode: P.st.explodeShot ? 50 : 0 }) }] }),
    a3: M({ dur: 0.36, cancel: 0.24, move: 0.7, pose: 'draw', sfx: 'bow', hits: [{ t: 0.06, f: (P, W, A) => { const n = 3 + P.st.multishot; for (let i = 0; i < n; i++) shot(P, W, P.aim + (i - (n - 1) / 2) * 0.15, { spd: 1100, dmg: 6.5, pierce: P.st.pierce }); } }] }),
    pause: M({ dur: 0.42, cancel: 0.3, move: 0.4, name: '꿰뚫는 화살', pose: 'draw', sfx: 'bow_big', hits: [{ t: 0.08, f: (P, W, A) => { shot(P, W, P.aim, { spd: 1450, dmg: 17, r: 11, pierce: 99, color: '#fff1a8', life: 0.8 }); G.fx.streak(P.x, P.y, P.aim, '#fff1a8', 6, 420, { z: 30, spread: 0.2 }); } }] }),
    run: M({ dur: 0.36, cancel: 0.22, move: 0, name: '물러나며 쏘기', pose: 'draw', sfx: 'bow', start: (P, W, A) => P.lunge(P.aim + Math.PI, 110), hits: [{ t: 0.07, f: (P, W, A) => shot(P, W, P.aim, { spd: 1200, dmg: 10, pierce: 1 + P.st.pierce }) }] }),
    dash: M({ dur: 0.36, cancel: 0.24, move: 0.5, name: '회전 사격', pose: 'spin', spin: 0.3, sfx: 'bow', hits: [{ t: 0.06, f: (P, W, A) => { for (let i = 0; i < 8; i++) shot(P, W, P.aim + i * TAU / 8, { spd: 950, dmg: 5.5, pierce: 1 }); } }] }),
  };

  // ═════ 플레이어 동작 실행기
  PP.weapon = function () { return W5[this.b.cls] || W5.base; };
  PP.startMove = function (W, key, lvl = 0) {
    const WD = this.weapon(), m = WD[key]; if (!m) return;
    const tgt = this.autoT && this.autoT.alive && G.dist(this, this.autoT) < WD.autoR ? this.autoT : null;
    const A = this.act = { key, m, t: 0, lvl, a: this.aim, done: new Set(), set: new Set() };
    this.atkAge = 0; this.atkN = (this.atkN || 0) + 1; this.lastKey = key;
    if (m.swing) this.swingAnim(m.swing[0], m.swing[1], Math.min(0.2, m.dur * 0.45));
    this.atkHold = m.dur; this.spinT = m.spin || 0; this.spinDur = m.spin || 0.3;
    if (m.step) { const td = tgt ? G.dist(this, tgt) : 999; this.lunge(A.a, m.step + (WD.range === 'melee' && td > 90 && td < 230 ? 40 : 0)); }
    if (m.start) m.start(this, W, A);
    if (m.sfx) G.sfx(m.sfx);
    if (m.name && key !== 'a1') G.fx.text(this.x, this.y - 96, m.name, '#ffe9b0', 15);
    this.squash = key === 'a3' || key === 'pause' ? -0.18 : -0.1;
    // 공격 직후의 무기 끝 섬광
    if (WD.range === 'melee') G.fx.streak(this.x + Math.cos(A.a) * 30, this.y + Math.sin(A.a) * 30, A.a, '#ffffff', 2, 200, { z: 30, spread: 0.4 });
  };
  PP.tickMove = function (dt, W) {
    const A = this.act; if (!A) return;
    A.t += dt * this.st.atkSpd;
    const m = A.m;
    for (let i = 0; i < m.hits.length; i++) if (!A.done.has(i) && A.t >= m.hits[i].t) { A.done.add(i); m.hits[i].f(this, W, A); }
    if (m.tick) m.tick(this, W, A, dt);
    if (A.t >= m.dur) { this.act = null; this.lastEnd = this.anim; if (A.leap) this.z = 0; }
  };
  // 공격 버튼 처리
  PP.pressAttack = function (W) {
    const WD = this.weapon(), now = this.anim;
    if (this.act && this.act.t < this.act.m.cancel) { this.buf = 0.32; return; }
    const since = this.act ? 0 : this.lastEnd === undefined ? 99 : now - this.lastEnd;
    if (since > 0.95) this.ci = 0;
    let key;
    if (this.dashEnd !== undefined && now - this.dashEnd < 0.38 && WD.dash) key = 'dash';
    else if (this.runT > 0.5 && (this.ci || 0) === 0 && WD.run) key = 'run';
    else { const n = (this.ci || 0) + 1; key = n === 3 && since >= 0.24 && since <= 0.95 && WD.pause ? 'pause' : 'a' + n; }
    this.ci = key === 'a1' ? 1 : key === 'a2' ? 2 : key === 'run' || key === 'dash' ? 1 : 0;
    this.runT = 0; this.buf = 0;
    const m = WD[key];
    if (m.charge) { this.chg = { key, t: 0, lvl: 0, m }; this.armorT = 0; return; }
    this.act = null; this.startMove(W, key);
  };
  PP.updateCharge = function (dt, W, held) {
    const C = this.chg, L = C.m.charge;
    C.t += dt; this.armorT = 0.1;
    const lvl = C.t >= L[2] ? 3 : C.t >= L[1] ? 2 : C.t >= L[0] ? 1 : 0;
    if (lvl > C.lvl) { C.lvl = lvl; G.sfx('charge' + lvl); G.fx.ring(this.x, this.y, 50, 10, ['#ffd27a', '#ffb070', '#ff7a50'][lvl - 1], 0.25, 4 + lvl * 2); G.fx.spark(this.x, this.y, '#ffd27a', 6 + lvl * 4, 160, 0.4, 3, { z: 40, shape: 'star' }); this.squash = 0.12; G.buzz(10 + lvl * 8); }
    if (G.chance(dt * (8 + lvl * 10))) { const q = G.rand(0, TAU); G.fx.spark(this.x + Math.cos(q) * 60, this.y + Math.sin(q) * 40, lvl >= 2 ? '#ff9a6a' : '#ffe0a8', 1, 30, 0.4, 3, { z: G.rand(10, 60), g: -60 }); }
    if (!held || C.t > 2.6) { const k = C.key; this.chg = null; this.armorT = 0; this.startMove(W, k, C.t < 0.2 ? 0 : C.lvl); }
  };

  // ═════ 대시 해금: 독수리 날개 (사 40:31)
  G.hasDash = b => !!(b && b.dash);
  const okill = WP.kill;
  WP.kill = function (e) {
    const was = !e.dead; okill.call(this, e);
    if (!was || e.dummy) return;
    const b = this.run.build;
    if (!b.dash && !b.wingsDropped && (e.elite || e.isBoss || (e.def && e.def.mini)) && this.type !== 'hub') { b.wingsDropped = true; const p = { kind: 'wings', x: e.x, y: e.y, t: 0 }; this.pickups.push(p); if (this.snapIn) this.snapIn(p, 30); G.fx.pillar(p.x, p.y, '#bfe8ff', 1, 60, 600); G.sfx('unlock'); }
  };
  const oup = WP.updatePickups;
  WP.updatePickups = function (dt) {
    const P = this.player, b = this.run.build;
    for (const p of this.pickups) if (p.kind === 'wings' && p.t > 0.5 && Math.hypot(P.x - p.x, P.y - p.y) < 44) {
      p.got = true; b.dash = true; P.recalc(); P.dashStock = P.st.dashCharges;
      G.sfx('unlock'); G.fx.burstRays(P.x, P.y, 40, '#bfe8ff', 18, 260, 0.8); G.fx.pillar(P.x, P.y, '#e6f6ff', 1, 80, 700); G.fx.flash('#e6f6ff', 0.25);
      G.fx.text(P.x, P.y - 100, '대시 해금!', '#bfe8ff', 30, true, { icon: 'dash' });
      G.ui.toast(`<b>독수리 날개</b>를 얻었다 — 이제 <b>${G.input.usingTouch ? '대시 버튼' : G.input.usingPad ? 'A' : 'Space'}</b>로 대시할 수 있습니다 (사 40:31)`);
    }
    return oup.call(this, dt);
  };
  const odp = G.drawPickup;
  G.drawPickup = (ctx, p, t) => {
    if (p.kind !== 'wings') return odp(ctx, p, t);
    const bob = Math.sin(t * 3) * 5; G.shadow(ctx, p.x, p.y, 14, 0.35); G.glow(ctx, p.x, p.y - 34 + bob, 56, '#bfe8ff', 0.7); G.drawIcon(ctx, 'dash', p.x, p.y - 34 + bob, 40);
  };

  // ═════ 갱신 (이전 덧씌우기 대신 새로 작성)
  PP.update = function (dt, W, c) {
    const s = this.st, b = this.b; this.anim += dt;
    for (const k of ['atkCd', 'skillCd', 'dashCd', 'inv', 'flash', 'comboT', 'swingT', 'spinT', 'faithT', 'slowT', 'atkHold', 'hurtT', 'pdT', 'pdBuff', 'mightT', 'buf', 'armorT', 'lockMsgT']) if (this[k] > 0) this[k] -= dt;
    this.atkAge += dt; this.squash *= Math.pow(0.0005, dt);
    // 상태 이상 (화상 · 얼음)
    const B = this.burnP;
    if (B) { B.t -= dt; B.tick -= dt; if (B.tick <= 0) { B.tick = 0.5; if (this.hp > 1) { const v = Math.min(this.hp - 1, Math.round(B.dps * 0.5)); this.hp -= v; W.run.stats.taken += v; G.fx.text(this.x + G.rand(-12, 12), this.y - 58, '-' + v, '#ff9f43', 15); } G.fx.spark(this.x, this.y, '#ff8a3a', 4, 90, 0.45, 3, { z: 30, g: -120 }); } if (B.t <= 0) this.burnP = null; }
    if (this.chillT > 0) { this.chillT -= dt; this.slowT = Math.max(this.slowT, 0.05); }
    // 대시 충전
    if (G.hasDash(b) && this.dashStock < s.dashCharges && this.dashCd <= 0) { this.dashStock++; if (this.dashStock < s.dashCharges) this.dashCd = s.dashCd; }
    this.swing = this.swingT > 0 ? G.lerp(this.swingFrom, this.swingTo, G.outCubic(1 - this.swingT / this.swingDur)) : this.atkHold > 0 ? this.swingTo : 0;
    this.aimVecUsed = !!(c.aimVec && c.aimVec.m > 0.3);
    const WD = this.weapon(), lockAim = this.act && !WD.reaim && WD.range === 'melee';
    const keep = this.aim; this.updateAim(W, c); if (lockAim) this.aim = keep;
    if (this.leap) return this.updateLeap(dt, W);
    const atkHeld = !!c.attack, atkHit = atkHeld && !this.atkPrev; this.atkPrev = atkHeld;
    if (this.dashT > 0) {
      this.dashT -= dt;
      const sp = s.dashDist / 0.17;
      this.x += Math.cos(this.dashDir) * sp * dt; this.y += Math.sin(this.dashDir) * sp * dt; W.collide(this);
      this.trailT -= dt; if (this.trailT <= 0) { this.trailT = 0.025; this.trail.push({ x: this.x, y: this.y, a: 0.6 }); }
      if (s.dashDmg) for (const e of W.enemies) if (e.alive && !this.dashHit.has(e) && G.dist(e, this) < e.r + 30) { this.dashHit.add(e); W.dealDamage(e, 14 * s.dashDmg * (s.seraph ? 2 : 1), { ang: this.dashDir, kb: 200, noDist: true }); }
      if (Math.random() < 0.5) G.fx.dust(this.x, this.y, 1);
      if (this.dashT <= 0) this.dashEnd = this.anim;
      if (atkHit) this.buf = 0.3;
    } else {
      // 공격 후딜레이는 이동으로 끊을 수 있음 (판정이 끝난 뒤) → 피하면서 싸우기
      if (this.act && this.act.key !== 'skill' && this.act.t >= this.act.m.cancel && this.act.done.size >= this.act.m.hits.length && Math.hypot(c.move.x, c.move.y) > 0.5 && !this.buf) { this.lastEnd = this.anim; this.act = null; this.atkHold = Math.min(this.atkHold, 0.05); }
      const mvK = this.chg ? 0.3 : this.act ? this.act.m.move : 1;
      const sp = s.moveSpd * (this.slowT > 0 ? 0.55 : 1) * mvK;
      const acc = this.act ? 7 : Math.hypot(c.move.x, c.move.y) > 0.1 ? 7.5 : 9; // 묵직하게: 천천히 붙고 살짝 미끄러지며 멈춤
      this.vx = G.lerp(this.vx, c.move.x * sp, Math.min(1, dt * acc));
      this.vy = G.lerp(this.vy, c.move.y * sp, Math.min(1, dt * acc));
      this.x += this.vx * dt; this.y += this.vy * dt; W.collide(this);
      this.moveK = Math.min(1, Math.hypot(this.vx, this.vy) / 140);
      this.runT = !this.act && !this.chg && Math.hypot(c.move.x, c.move.y) > 0.7 ? (this.runT || 0) + dt : 0;
      if (this.moveK > 0.5 && Math.random() < dt * 6) G.fx.dust(this.x, this.y, 1, 'rgba(200,190,170,0.35)');
      if (this.moveK > 0.6 && !this.act) { this.stepT = (this.stepT || 0) - dt; if (this.stepT <= 0) { this.stepT = 0.27; G.sfx('step'); } }
      // 대시 (해금 후) — 공격·모으기를 끊고 나감
      if (c.dash) {
        if (!G.hasDash(b)) { if (!(this.lockMsgT > 0)) { this.lockMsgT = 1.2; G.fx.text(this.x, this.y - 80, '대시 잠김 — 독수리 날개 필요', '#bfe8ff', 15); G.sfx('deny'); } }
        else if (this.dashStock > 0) {
          this.act = null; this.chg = null; this.armorT = 0;
          this.dashDir = Math.hypot(c.move.x, c.move.y) > 0.2 ? Math.atan2(c.move.y, c.move.x) : this.aim;
          this.squash = -0.15; this.trailT = 0;
          if (this.dashStock === s.dashCharges || this.dashCd <= 0) this.dashCd = s.dashCd;
          this.dashStock--; this.dashT = 0.17; this.inv = Math.max(this.inv, s.seraph ? 0.6 : 0.22); this.dashHit.clear();
          G.sfx('dash'); G.fx.dust(this.x, this.y, 6); G.fx.streak(this.x, this.y, this.dashDir + Math.PI, '#e6f2ff', 7, 320, { z: 26, spread: 0.35 });
        }
      }
      // 공격
      if (this.dashT <= 0) {
        if (this.chg) this.updateCharge(dt, W, atkHeld);
        else {
          if (atkHit) this.pressAttack(W);
          else if (this.buf > 0 && (!this.act || this.act.t >= this.act.m.cancel)) this.pressAttack(W);
          else if (atkHeld && !this.act && !(this.buf > 0)) this.pressAttack(W); // 누르고 있으면 계속 이어 침
        }
        if (this.skillInput) this.skillInput(dt, W, c);
        if (c.potion) this.drinkPotion();
      }
    }
    this.tickMove(dt, W);
    // 멈춤 콤보 타이밍 표시용
    const since = this.lastEnd === undefined ? 99 : this.anim - this.lastEnd;
    this.pauseWin = !this.act && !this.chg && this.ci === 2 && WD.pause ? (since < 0.24 ? 'wait' : since <= 0.95 ? 'ready' : null) : null;
    for (const t of this.trail) t.a -= dt * 2.5;
    this.trail = this.trail.filter(t => t.a > 0);
    this.passives(dt, W);
  };
  // 모으기 중 버티기
  const ohurt = PP.hurt;
  PP.hurt = function (dmg, W, sx, sy) {
    if (this.armorT > 0 && !this.dead) { const nk = this.st.noKnock; this.st.noKnock = 1; const r = ohurt.call(this, dmg * 0.7, W, sx, sy); this.st.noKnock = nk; return r; }
    const r = ohurt.call(this, dmg, W, sx, sy);
    if (r && this.chg) { this.chg = null; }
    return r;
  };
  // 무기 이름 갱신
  for (const [id, WD] of Object.entries(W5)) { const C = G.CLASSES[id]; if (!C) continue; C.atkName = WD.lines[0].replace(/^3타: /, ''); C.weaponLines = WD.lines; }
  G.CLASSES.base.desc = '빠른 3연 베기와 멈춤 콤보. 균형 잡힌 근접.';
  G.CLASSES.red.desc = '가장 강한 근접. 3타를 꾹 눌러 모아 내려찍는다. 느리지만 묵직하다.';
  G.CLASSES.white.desc = '멀리서 빠르게 쏘지만 가장 약하다. 움직이며 피하면서 싸운다.';
  G.CLASSES.black.desc = '중거리 마법 3타: 심판구 · 쌍둥이 구 · 저울 낙인. 범위 공격이 강하다.';
  G.CLASSES.pale.desc = '완드로 붙어서 영혼을 뜯어낸다. 모은 영혼의 조합에 따라 다른 소환수가 나온다.';
})();

// ───────── v2.1: 자동 조준 · 락온 끄기 (궁수 기술 「매의 눈」 동안만 자동 조준) · 공격 속도 늦춤 ─────────
(() => {
  const PP = G.Player.prototype;
  G.ATK_PACE = 0.8; // 모든 공격 동작을 20% 느리게
  G.DMG_SCALE = 0.92; // 느려진 만큼 한 방은 조금 더 세게
  const otm = PP.tickMove;
  PP.tickMove = function (dt, W) { return otm.call(this, dt * G.ATK_PACE, W); };
  PP.updateAim = function (W, c) {
    this.lock = null; this.autoT = null;
    if (this.hawkT > 0) { // 매의 눈: 가까운 적을 자동으로 겨눔
      const e = W.nearestEnemy(this, 900);
      if (e) { this.aim = G.ang(this, e); this.autoT = e; return; }
    }
    const mv = Math.hypot(c.move.x, c.move.y) > 0.2 ? Math.atan2(c.move.y, c.move.x) : null;
    if (G.input.usingTouch) {
      if (c.aimVec && c.aimVec.m > 0.25) { this.aim = Math.atan2(c.aimVec.y, c.aimVec.x); return; }
      if (mv !== null) this.aim = this.turnTo(mv, 0.35);
      return;
    }
    if (G.input.stickAim()) {
      const rs = c.rstick;
      if (rs.m > 0.3) this.aim = Math.atan2(rs.y, rs.x); else if (mv !== null) this.aim = this.turnTo(mv, 0.35);
      return;
    }
    const mw = W.mouseWorld(); this.aim = Math.atan2(mw.y - this.y, mw.x - this.x);
  };
  PP.targetPoint = function (W, maxD) {
    let tx, ty;
    if (this.hawkT > 0 && this.autoT && this.autoT.alive) { tx = this.autoT.x; ty = this.autoT.y; }
    else if (!G.input.stickAim() && !G.input.usingTouch) { const mw = W.mouseWorld(); tx = mw.x; ty = mw.y; }
    else { tx = this.x + Math.cos(this.aim) * maxD * 0.8; ty = this.y + Math.sin(this.aim) * maxD * 0.8; }
    const d = Math.hypot(tx - this.x, ty - this.y);
    if (d > maxD) { tx = this.x + (tx - this.x) / d * maxD; ty = this.y + (ty - this.y) / d * maxD; }
    return { x: G.clamp(tx, 40, W.w - 40), y: G.clamp(ty, 40, W.h - 40) };
  };
  const opu = PP.update;
  PP.update = function (dt, W, c) { if (this.hawkT > 0) { this.hawkT -= dt; if (this.hawkT <= 0) G.fx.text(this.x, this.y - 90, '매의 눈 끝', '#ccc', 14); } return opu.call(this, dt, W, c); };
  if (G.settings) G.settings.assist = false;
})();
