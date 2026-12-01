'use strict';
// ───────── v3 주인공 모델: 둥글둥글한 2.5등신 카툰 캐릭터 ─────────
// 예전 모델은 각진 도형을 이어 붙여 엉성해 보였음 → 부드러운 구 · 원기둥 · 회전체로 다시 만듦.
// 관절 구조(몸 · 골반 · 다리 · 가슴 · 팔 · 머리 · 무기 손)는 예전과 같아서 걷기 · 공격 모션이 그대로 동작.
// 큰 둥근 머리 · 큰 눈(깜빡임) · 볼터치 · 앞머리 · 직업별 머리 장식 · 짧고 둥근 팔다리 · 큰 장화 · 망토
(() => {
  if (!window.THREE || !G.M3) return;
  const T = THREE, M3 = G.M3, P = M3.P, GEO = M3.GEO, TAU = Math.PI * 2, PI = Math.PI;
  const lin = hex => new T.Color(hex).convertSRGBToLinear();
  const sph = (r, ws = 22, hs = 16, ts = 0, tl = PI) => new T.SphereGeometry(r, ws, hs, 0, TAU, ts, tl);
  const cyl = (a, b, h, s = 18) => new T.CylinderGeometry(a, b, h, s, 1, false);
  const lathe = (pts, s = 22) => new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), s);
  const GEAR = { base: 'band', white: 'laurel', red: 'helm', black: 'wizard', pale: 'hood' };

  const OWN_EYES = ['mHood', 'mRagged', 'mHalo', 'mHorns', 'bMitre', 'bDemon', 'mChain'];
  const HOODED = ['mHood', 'hood', 'hoodMage', 'hoodPale', 'bMitre'];
  M3.chibi = (cls, S) => {
    const R = new M3.Rig(), P0 = S.P, root = R.root, two = !!S.twoHand, plate = S.body === 'plate', robe = S.body === 'robe' || S.body === 'tatter' || S.body === 'rich', hero = !!cls;
    const Hs = S.height || 1, w = S.bulk || 1;
    const base = R.joint(root); base.scale.set(Hs * (0.85 + 0.15 * w), Hs, Hs * (0.85 + 0.15 * w));
    const body = R.joint(base), hips = R.joint(body, 0, 24, 0);
    const shirt = plate ? '#c8d0d8' : robe ? P0.cloak : P0.tunic, shirt2 = plate ? '#8a949e' : robe ? P0.cloak2 : P0.tunic2;
    // 골반 · 치마자락
    const skirt = R.joint(hips, 0, -1, 0);
    R.mesh([P(lathe([[0, -9], [robe ? 10.5 : 8.6, -9], [robe ? 9 : 8, -4], [7.4, 1], [0, 1]]), robe ? shirt2 : plate ? '#59606a' : P0.tunic2, [0, 0, 0], [0, 0, 0], [0.92, 1, 1]),
      P(GEO.tor(robe ? 10.2 : 8.4, 0.7, TAU, 6, 26), P0.trim, [0, -8.6, 0], [PI / 2, 0, 0], [0.92, 1, 1])], skirt, 0.5);
    // 다리 (짧고 둥글게) + 큰 장화
    const legs = [];
    for (const s of [-1, 1]) {
      const th = R.joint(hips, 0, -1, s * 4.4), kn = R.joint(th, 0, -10, 0);
      R.mesh([P(cyl(3.5, 3.1, 10), plate ? '#59606a' : P0.pants, [0, -5, 0]), P(sph(3.3), plate ? '#c4ccd4' : P0.pants, [0.3, -10, 0])], th, 0.45);
      R.mesh([P(cyl(3.1, 3.3, 7), P0.boots, [0, -3.5, 0]), P(sph(4.4, 18, 12), P0.boots, [1.6, -8.4, 0], [0, 0, 0], [1.45, 0.82, 1.05]), P(GEO.box(9.5, 1.6, 6.4), G.shade(P0.boots, -0.25), [1.8, -11.2, 0]), P(GEO.tor(3.3, 0.6, TAU, 5, 18), G.shade(P0.boots, 0.2), [0, -0.6, 0], [PI / 2, 0, 0])], kn, 0.45);
      legs.push({ th, kn });
    }
    // 몸통 (둥근 회전체)
    const chest = R.joint(hips, 0, 2, 0);
    R.mesh([P(lathe([[0, 0], [8.2, 0], [9.2, 5], [8.6, 10], [6.4, 14.2], [3.2, 16], [0, 16.2]]), shirt, [0, 0, 0], [0, 0, 0], [0.86, 1, 1]),
      P(GEO.tor(8.4, 1.2, TAU, 6, 26), P0.leather, [0, 1.6, 0], [PI / 2, 0, 0], [0.86, 1, 1]), P(sph(1.5, 10, 8), P0.trim, [7.3, 1.6, 0]),
      P(GEO.tor(4.6, 1.3, TAU, 6, 20), P0.accent || P0.trim, [0.4, 14.2, 0], [PI / 2, 0, 0])].concat(
      plate ? [P(sph(4, 14, 10), '#e6ecf0', [6.4, 8, 0], [0, 0, 0], [0.5, 1, 1.4]), P(GEO.box(0.8, 9, 1.2), P0.trim, [7.8, 7.5, 0])] :
      robe ? [P(GEO.box(1.2, 13, 2.2), P0.trim, [7.4, 6.8, 0]), P(GEO.oct(1.6), P0.accent, [7.9, 10, 0])] :
      [P(GEO.box(1.4, 15, 2.2), P0.leather, [6.6, 7.5, 2.2], [0.55, 0, 0])]), chest, 0.55);
    if (plate) for (const s of [-1, 1]) R.mesh([P(sph(5.6, 18, 12, 0, PI / 2), '#d4dbe2', [0, 12.6, s * 8.6], [s * 0.4, 0, 0], [1.05, 0.8, 1]), P(GEO.tor(5.2, 0.6, PI, 5, 14), P0.trim, [0, 12.4, s * 8.6], [s * 0.4 + PI / 2, 0, 0])], chest, 0.45);
    if (S.quiver) R.mesh([P(cyl(2.4, 2.1, 15, 12), '#8a5a34', [-7, 10, -3], [0.5, 0, 0.25]), P(GEO.cone(1, 3, 6), '#f2ece0', [-8.4, 18, -7]), P(GEO.cone(1, 3, 6), '#f2ece0', [-7.2, 18.6, -6.4]), P(GEO.cone(1, 3, 6), '#f2ece0', [-6.2, 18, -7.4])], chest, 0.35);
    // 팔 (짧고 둥글게 · 장갑 손)
    const arms = [];
    for (const s of [-1, 1]) {
      const sh = R.joint(chest, 0, 12.6, s * 9.4, 'YXZ'), el = R.joint(sh, 0, -8, 0), hand = R.joint(el, 0, -7.4, 0);
      const sl = S.sleeve || shirt;
      R.mesh([P(sph(3.3, 16, 12), sl, [0, -0.6, 0]), P(cyl(2.9, 2.6, 8, 14), sl, [0, -4.2, 0])], sh, 0.45);
      R.mesh([P(cyl(2.6, 2.4, 7.4, 14), S.vambrace || sl, [0, -3.7, 0]), P(sph(3.1, 16, 12), S.glove || P0.skin, [0, -8, 0], [0, 0, 0], [1, 1.05, 1.05])], el, 0.45);
      arms.push({ sh, el, hand, s });
    }
    // 머리 (크고 둥글게)
    const neck = R.joint(chest, 0.4, 15.6, 0), head = R.joint(neck, 0, 1.4, 0);
    const hooded = !hero && (HOODED.includes(S.head) || (S.head === 'bProphet' && !P0.mitre));
    R.mesh([P(sph(11, 30, 22), hooded ? '#1e1420' : P0.skin, [0, 10, 0], [0, 0, 0], [1, 0.95, 0.98])], head, 0.6);
    // 얼굴: 큰 눈 · 하이라이트 · 볼터치 · 입
    const eyeC = cls === 'pale' ? '#1a3a30' : hero ? '#2a1a24' : G.shade(P0.eye || '#ff5a4a', -0.45);
    const myEyes = hero || !(OWN_EYES.includes(S.head) || hooded);
    const eyes = !myEyes ? [] : [-1, 1].map(s => { const g = R.joint(head, 10.1, 9.6, s * 3.9); R.mesh([P(sph(1.75, 14, 12), eyeC, [0, 0, 0], [0, 0, 0], [0.55, 1.45, 1])], g, 0); R.glow(sph(0.62, 8, 6), '#ffffff', g, [0.75, 0.9, -s * 0.35]); return g; });
    if (myEyes) R.mesh([P(sph(1.7, 12, 10), hero ? '#ff9a9a' : '#e88a7a', [9.1, 6.8, -6.2], [0, 0, 0], [0.35, 0.55, 1.2]), P(sph(1.7, 12, 10), hero ? '#ff9a9a' : '#e88a7a', [9.1, 6.8, 6.2], [0, 0, 0], [0.35, 0.55, 1.2]), P(GEO.box(0.6, 0.7, hero ? 2.2 : 3.2), '#6a2a2a', [10.75, 5.6, 0])].concat(hero ? [] : [P(GEO.box(1, 0.9, 3.4), '#2a1a18', [10.3, 12.4, -3.6], [0.45, 0, 0]), P(GEO.box(1, 0.9, 3.4), '#2a1a18', [10.3, 12.4, 3.6], [-0.45, 0, 0])]), head, 0);
    if (hooded && !OWN_EYES.includes(S.head)) { R.glow(sph(0.9, 8, 6), P0.eye || '#ffcf6a', head, [10.6, 10.4, -3.2]); R.glow(sph(0.9, 8, 6), P0.eye || '#ffcf6a', head, [10.6, 10.4, 3.2]); }
    if (cls === 'pale') { R.glow(sph(0.7, 8, 6), P0.accent, eyes[0], [0.9, 0.2, 0]); R.glow(sph(0.7, 8, 6), P0.accent, eyes[1], [0.9, 0.2, 0]); }
    // 머리카락 · 장식
    const gear = hero ? GEAR[cls] || 'band' : 'heads', covered = gear === 'helm' || gear === 'wizard' || gear === 'hood' || gear === 'heads';
    if (gear === 'heads') { const hg = R.joint(head, 0, 10, 0); hg.scale.setScalar(1.66); (M3.HEADS[S.head] || M3.HEADS.hair)(R, hg, S, P0); }
    if (!covered) R.mesh([P(sph(11.9, 30, 20, 0, PI * 0.56), P0.hair, [-0.6, 10.6, 0], [0, 0, 0.28]), P(sph(9.6, 22, 16), P0.hair, [-4.4, 7.4, 0], [0, 0, 0], [0.8, 1, 1.04]),
      P(sph(4.2, 14, 10), P0.hair, [8, 17.4, -4.2], [0.3, 0, -0.5], [0.8, 1, 1]), P(sph(4.4, 14, 10), P0.hair, [8.6, 18, 0.4], [0, 0, -0.55], [0.8, 1, 1]), P(sph(4, 14, 10), P0.hair, [8, 17.2, 4.6], [-0.3, 0, -0.5], [0.8, 1, 1]),
      P(sph(3.4, 12, 10), P0.hair, [4.6, 8, -10], [0, 0, 0], [0.8, 1.4, 0.6]), P(sph(3.4, 12, 10), P0.hair, [4.6, 8, 10], [0, 0, 0], [0.8, 1.4, 0.6])], head, 0.55);
    if (gear === 'band') R.mesh([P(GEO.tor(11.5, 1.1, TAU, 6, 30), P0.accent, [0, 14.4, 0], [PI / 2, 0, -0.22]), P(GEO.box(1, 7, 2.4), P0.accent, [-11.8, 11.6, 1.6], [0.2, 0, 0.5]), P(GEO.box(1, 6, 2.4), P0.accent, [-11.4, 11.4, -1.4], [-0.2, 0, 0.7])], head, 0.4);
    if (gear === 'laurel') { const pp = [P(GEO.tor(11.6, 0.5, TAU * 0.82, 4, 24), '#d8a838', [0, 15.4, 0], [PI / 2, 0, 0])]; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU * 0.82 + 0.55; pp.push(P(sph(1.8, 8, 6), i % 2 ? '#f0c95a' : '#c99a3a', [Math.cos(a) * 11.8, 15.6, Math.sin(a) * 11.8], [0, -a, 0], [1.7, 0.6, 0.8])); } R.mesh(pp, head, 0.3); }
    if (gear === 'helm') {
      R.mesh([P(sph(12.6, 30, 20, 0, PI * 0.58), '#d0d8e0', [0, 10.2, 0]), P(GEO.tor(12.2, 1, TAU, 6, 30), P0.trim, [0, 7.6, 0], [PI / 2, 0, 0]), P(GEO.box(1.6, 6, 1.8), '#b8c2cc', [12.1, 8.2, 0]),
        P(sph(4, 12, 10), '#c8d0d8', [0, 5.5, -11], [0, 0, 0], [1.2, 1, 0.4]), P(sph(4, 12, 10), '#c8d0d8', [0, 5.5, 11], [0, 0, 0], [1.2, 1, 0.4])], head, 0.55);
      const pl = []; for (let i = 0; i < 7; i++) { const a = i / 6; pl.push(P(sph(3 - a * 1.2, 12, 10), i % 2 ? '#e0404a' : '#c82a32', [2 - a * 14, 23 + Math.sin(a * PI) * 5 - a * 5, 0], [0, 0, 0], [1.4, 1, 0.8])); } R.mesh(pl, head, 0.4);
    }
    if (gear === 'wizard') { R.mesh([P(sph(12.6, 30, 20, 0, PI * 0.62), P0.cloak, [-0.8, 10.4, 0], [0, 0, 0.3]), P(GEO.cone(6.5, 14, 16), P0.cloak, [-7.5, 21, 0], [0, 0, 1.2]), P(GEO.tor(11.4, 0.8, PI, 5, 20), P0.trim, [1.6, 10, 0], [0, PI / 2, PI / 2]), P(sph(3.6, 12, 10), P0.hair, [8.2, 15.4, 0], [0, 0, -0.5], [0.8, 1, 1.6])], head, 0.55); R.glow(GEO.oct(1.5), P0.accent, head, [-13.6, 25, 0]); }
    if (gear === 'hood') R.mesh([P(sph(12.8, 30, 20, 0, PI * 0.66), P0.cloak2, [-1.2, 10.2, 0], [0, 0, 0.35]), P(sph(9.4, 20, 14), P0.cloak2, [-5, 6.4, 0], [0, 0, 0], [0.8, 1.1, 1.1]), P(GEO.tor(11.2, 0.8, PI, 5, 20), P0.trim, [2.2, 10, 0], [0, PI / 2, PI / 2]), P(sph(3.2, 12, 10), P0.hair, [8.4, 15.6, 0], [0, 0, -0.5], [0.8, 1, 1.8])], head, 0.55);
    // 날개 (타락한 천사 · 스랍 등)
    if (S.wings) { R.wings = []; for (const sd of [-1, 1]) { const wj = R.joint(chest, -6, 12, sd * 4); wj.userData.side = sd; const k = S.wings === 'big' ? 1.6 : 1.1, wc = S.wingC || '#3a3446'; R.mesh([P(sph(7 * k, 16, 12), wc, [-3, 7 * k, sd * 10 * k], [sd * 0.5, 0, 0], [0.25, 1, 1.4]), P(sph(5 * k, 14, 10), G.shade(wc, 0.15), [-2.6, 1 * k, sd * 15 * k], [sd * 0.2, 0, 0], [0.25, 0.9, 1.3])], wj, 0.4); R.wings.push(wj); } }
    if (S.chains) { const cp = []; for (let i = 0; i < 7; i++) cp.push(P(GEO.tor(1.5, 0.5, TAU, 4, 8), '#8a929c', [6.8, 3 + i * 1.8, -6 + i * 2], [0, i % 2 ? 0 : PI / 2, 0])); R.mesh(cp, chest, 0); }
    if (S.pack) R.mesh([P(GEO.box(8, 14, 12), '#6a4a2c', [-9, 9, 0]), P(sph(4, 12, 10), '#7a2a2a', [-10, 17, -2.5]), P(sph(3.4, 12, 10), '#2a4a6a', [-10, 18, 3])], chest, 0.45);
    // 무기 (조금 크게 — 카툰 비율)
    const wh = R.joint(arms[1].hand, 0, -1.4, 0); wh.scale.setScalar(1.12);
    if (S.weapon === 'bow') { const lh = R.joint(arms[0].hand, 0, -1.4, 0); lh.scale.setScalar(1.12); M3.WPN.bow(R, lh, S.goldBow); R.bowJ = lh; }
    else if (S.weapon && M3.WPN[S.weapon]) M3.WPN[S.weapon](R, wh, S.glowC || P0.accent || '#b18cff');
    // 망토
    let cape = null;
    if (S.cape) {
      const ch = 26, g = new T.PlaneGeometry(16, ch, 4, 8); g.translate(0, -ch / 2, 0); g.rotateY(PI / 2);
      const n = g.attributes.position.count, cols = new Float32Array(n * 3), c1 = lin(P0.cloak), c2 = lin(P0.cloak2);
      for (let i = 0; i < n; i++) { const k = -g.attributes.position.getY(i) / ch, c = c1.clone().lerp(c2, k); cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b; }
      g.setAttribute('color', new T.BufferAttribute(cols, 3)); g.deleteAttribute('uv');
      cape = new T.Mesh(g, R.mat); cape.castShadow = true; cape.position.set(-6.6, 14.6, 0); chest.add(cape); cape.userData.base = g.attributes.position.array.slice();
      R.mesh([P(GEO.tor(3.4, 0.9, TAU, 5, 16), P0.trim, [-6, 14.6, 0], [0, PI / 2, 0])], chest, 0.3);
    }
    Object.assign(R, { body, hips, chest, head, neck, legs, arms, skirt, cape, wh, eyes, ph: Math.random() * 6, S: Object.assign({}, S, { height: 26 / 36 }) });
    R.height = 72 * Hs;
    R.update = o => {
      M3.animHumanoid(R, o);
      // 눈 깜빡임 · 숨쉬기
      const t = o.t || 0, bl = ((t + R.ph) % (hero ? 3.4 : 4.6)) < 0.11 ? 0.12 : 1; for (const e of eyes) e.scale.y = bl;
      R.head.position.y = 1.4 + Math.sin(t * 2.3) * 0.25;
    };
    return R;
  };
  // 적 · 보스 · 상인 · NPC · 소환수(기사 · 스랍)도 모두 같은 카툰 모델로
  const oldHumanoid = M3.humanoid;
  M3.humanoid = S => { try { return M3.chibi(null, S); } catch (e) { console.warn('chibi 실패 → 예전 모델', e); return oldHumanoid(S); } };
  // 덩어리(물방울 · 걸림돌)에 귀여운 눈
  const oblob = M3.blob;
  M3.blob = (L, r) => {
    const R = oblob(L, r), b = R.body;
    if (b) { for (const sd of [-1, 1]) { R.mesh([P(sph(3, 14, 12), '#ffffff', [9.5, 15, sd * 4.2], [0, 0, 0], [0.5, 1.1, 1])], b, 0.3); R.mesh([P(sph(1.7, 12, 10), '#1a1018', [11, 15, sd * 4], [0, 0, 0], [0.5, 1.2, 1])], b, 0); R.glow(sph(0.55, 8, 6), '#ffffff', b, [11.8, 15.9, sd * 3.6]); } R.mesh([P(GEO.box(1, 0.9, 3), '#1a1018', [10.6, 18.8, -4.6], [0.4, 0, 0]), P(GEO.box(1, 0.9, 3), '#1a1018', [10.6, 18.8, 4.6], [-0.4, 0, 0])], b, 0); }
    return R;
  };
  const olds = M3.hero;
  M3.hero = (cls, dark) => {
    const S = M3.HERO[cls] || M3.HERO.base;
    let R; try { R = M3.chibi(cls, S); } catch (e) { console.warn('chibi 모델 실패 → 예전 모델', e); return olds(cls, dark); }
    if (dark) { R.mat.color.set(0x2a2040); R.omat.color.set(0x9a7aff); R.baseEm = 0.02; }
    return R;
  };
})();

// ───────── 이야기 장면용 2D 카툰 주인공 (3D 모델과 같은 스타일) ─────────
(() => {
  const TAU = Math.PI * 2;
  const rr = (ctx, x, y, w, h, r) => { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); };
  const ol = (ctx, fill) => { ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = 2.2; ctx.strokeStyle = '#1a0f14'; ctx.stroke(); };
  // o: { x, y(발 위치), cls, scale, view: 'back' | 'left' | 'front', t }
  G.drawChibi2D = (ctx, o) => {
    const P = (G.HERO_PAL && G.HERO_PAL[o.cls || 'base']) || G.HERO_PAL.base, k = o.scale || 2.4, t = o.t || 0, view = o.view || 'front';
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(k, k);
    const bob = Math.sin(t * 2.3) * 0.4;
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(0, 0, 13, 4, 0, 0, TAU); ctx.fill();
    // 다리 · 장화
    for (const sx of [-5, 5]) { rr(ctx, sx - 3.6, -14, 7.2, 10, 3); ol(ctx, P.pants); rr(ctx, sx - 4.6 + (view === 'left' ? -2 : 0), -6, 9.2, 6.4, 3); ol(ctx, P.boots); }
    // 망토 (뒷모습은 크게)
    if (view === 'back') { ctx.beginPath(); ctx.moveTo(-11, -34); ctx.quadraticCurveTo(-15, -16, -12, -8); ctx.lineTo(12, -8); ctx.quadraticCurveTo(15, -16, 11, -34); ctx.closePath(); ol(ctx, P.cloak); }
    // 몸통
    ctx.beginPath(); ctx.moveTo(-9, -12); ctx.quadraticCurveTo(-11, -26, -6, -33); ctx.lineTo(6, -33); ctx.quadraticCurveTo(11, -26, 9, -12); ctx.closePath(); ol(ctx, view === 'back' ? P.cloak2 : P.tunic);
    if (view !== 'back') { rr(ctx, -9.5, -17, 19, 3.4, 1.6); ol(ctx, P.leather); }
    if (view === 'left') { ctx.beginPath(); ctx.moveTo(4, -32); ctx.quadraticCurveTo(14, -20, 10, -9); ctx.lineTo(4, -10); ctx.closePath(); ol(ctx, P.cloak); }
    // 팔 · 손 · 칼
    if (view !== 'back') { ctx.save(); ctx.translate(view === 'left' ? -7 : 9, -24); ctx.rotate(view === 'left' ? 0.5 : -0.3); rr(ctx, -2.6, 0, 5.2, 10, 2.6); ol(ctx, P.tunic); ctx.beginPath(); ctx.arc(0, 11, 3, 0, TAU); ol(ctx, P.skin); ctx.fillStyle = '#dfe7ee'; ctx.strokeStyle = '#1a0f14'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-1.2, 12); ctx.lineTo(-1.2, 34); ctx.lineTo(0, 37); ctx.lineTo(1.2, 34); ctx.lineTo(1.2, 12); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#d8b25a'; ctx.fillRect(-4, 11, 8, 2); ctx.restore(); }
    // 머리 (크고 둥글게)
    ctx.save(); ctx.translate(0, -50 + bob);
    ctx.beginPath(); ctx.arc(0, 0, 17, 0, TAU); ol(ctx, view === 'back' ? P.hair : P.skin);
    if (view === 'back') { ctx.fillStyle = G.shade(P.hair, 0.15); ctx.beginPath(); ctx.arc(-4, -6, 6, 0, TAU); ctx.fill(); }
    else {
      const fx = view === 'left' ? -5 : 0;
      // 머리카락: 위쪽 덮개 + 앞머리
      ctx.beginPath(); ctx.arc(0, -2, 17.5, Math.PI * 1.02, Math.PI * 1.98); ctx.quadraticCurveTo(10, -6, 4 + fx, -2); ctx.quadraticCurveTo(-2 + fx, -9, -8 + fx, -2); ctx.quadraticCurveTo(-14, -4, -17, -1); ctx.closePath(); ol(ctx, P.hair);
      // 눈 · 하이라이트 · 볼터치
      const eyes = view === 'left' ? [-8] : [-6, 6], blink = ((t % 3.4) < 0.12) ? 0.15 : 1;
      for (const ex of eyes) { ctx.fillStyle = '#2a1a24'; ctx.beginPath(); ctx.ellipse(ex, 3, 2.3, 3.6 * blink, 0, 0, TAU); ctx.fill(); if (blink > 0.5) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex + 0.8, 1.6, 0.9, 0, TAU); ctx.fill(); } ctx.fillStyle = 'rgba(255,140,140,0.55)'; ctx.beginPath(); ctx.ellipse(ex - (ex < 0 ? 2 : -2), 8, 2.8, 1.5, 0, 0, TAU); ctx.fill(); }
    }
    // 머리띠 (성도)
    if ((o.cls || 'base') === 'base') { ctx.strokeStyle = P.accent; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, -2, 16.6, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke(); if (view === 'back') { ctx.fillStyle = P.accent; ctx.fillRect(-1.5, -6, 3, 12); } }
    ctx.restore();
    ctx.restore();
  };
})();
