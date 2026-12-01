'use strict';
// ───────── 2.5D 장면 (Three.js): 기울어진 카메라 · 조명/그림자 · 방 3D · 캐릭터 동기화 ─────────
// 게임 논리는 그대로 2D(x, y) + 높이(z). 화면 = x 가로, y 는 sinφ 로 눌리고, 높이는 cosφ 로 위로.
(() => {
  const R3 = G.R3 = { ok: false };
  const PITCH = 36 * Math.PI / 180;
  G.VIEW = { K: 1, C: 1, Kp: Math.sin(PITCH), Cp: Math.cos(PITCH) };
  G.AY = (y, z = 0) => y * G.VIEW.K - z * G.VIEW.C; // 공중 좌표 → 화면 세로
  R3.show = () => {};
  if (!window.THREE) return;
  const T = THREE, TAU = Math.PI * 2, PI = Math.PI, M3 = G.M3;
  const lin = hex => new T.Color(hex).convertSRGBToLinear();
  const WALL3 = 210;
  G.WALL3 = WALL3;

  R3.init = function () {
    try {
      const cv = document.createElement('canvas'); cv.id = 'gl';
      cv.style.cssText = 'position:absolute;left:0;top:0;width:1280px;height:720px;display:block;pointer-events:none;visibility:hidden';
      const wrap = document.getElementById('wrap'); wrap.insertBefore(cv, wrap.firstChild);
      const r = new T.WebGLRenderer({ canvas: cv, antialias: !G.isTouch, powerPreference: 'high-performance' });
      r.outputEncoding = T.sRGBEncoding; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.setClearColor(0x050307, 1);
      this.r = r; this.cv = cv; this.ok = true;
      cv.addEventListener('webglcontextlost', e => { e.preventDefault(); R3.lost = true; }, false);
      cv.addEventListener('webglcontextrestored', () => { R3.lost = false; const W = G.game && G.game.world; if (W) W.r3 = null; }, false);
      this.cam = new T.OrthographicCamera(-640, 640, 360, -360, 10, 6000);
      document.getElementById('game').style.position = 'relative';
    } catch (e) { this.ok = false; console.warn('WebGL 사용 불가 → 2D 화면으로', e); }
  };
  R3.resize = (w, h) => { if (R3.ok) { R3.r.setPixelRatio(1); R3.r.setSize(w, h, false); } };
  R3.show = on => { if (R3.ok) R3.cv.style.visibility = on ? 'visible' : 'hidden'; };

  // ── 재질
  const toon = (hex, o = {}) => new T.MeshToonMaterial(Object.assign({ color: lin(hex), gradientMap: M3.grad }, o));
  const vtoon = () => new T.MeshToonMaterial({ vertexColors: true, gradientMap: M3.grad });
  const OUT = new T.MeshBasicMaterial({ color: 0x0a0608, side: T.BackSide });
  const P = M3.P, GEO = M3.GEO, merge = M3.merge;
  const addMesh = (parts, parent, mat, o = {}) => { const m = new T.Mesh(merge(parts), mat); m.castShadow = o.cast !== false; m.receiveShadow = !!o.recv; parent.add(m); if (o.ol) { const g = m.geometry.clone(); const pos = g.attributes.position.array, nor = g.attributes.normal.array; for (let i = 0; i < pos.length; i++) pos[i] += nor[i] * o.ol; const om = new T.Mesh(g, OUT); m.add(om); } return m; };

  // ── 방 짓기
  R3.build = function (W) {
    const R = W.room, th = R.th, S = new T.Scene(), w = W.w, h = W.h, SD = G.SIDE;
    const vmat = vtoon();
    const voidC = lin(G.shade(th.wB, -0.75));
    S.background = voidC.clone(); S.fog = new T.Fog(voidC.clone(), 2300, 3300);
    // 조명
    const hemi = new T.HemisphereLight(lin(G.mix('#a8a0d0', th.fire, 0.12)), lin(G.shade(th.wB, -0.6)), 0.34); S.add(hemi);
    const key = new T.DirectionalLight(lin(G.mix('#ffe0c0', th.trim, 0.2)), 0.5);
    const rim = new T.DirectionalLight(lin(G.mix('#9ab8ff', th.fire, 0.3)), 0.45); rim.position.set(w / 2 + 300, 600, -900); rim.target.position.set(w / 2, 0, h / 2); S.add(rim, rim.target);
    const cx = w / 2, cz = h / 2;
    key.position.set(cx - 520, 820, cz - 760); key.target.position.set(cx, 0, cz); S.add(key, key.target);
    const Q = G.gfx(); this.r.shadowMap.enabled = Q.shadows;
    key.castShadow = Q.shadows; const ms = Q.smap; key.shadow.mapSize.set(ms, ms);
    const sc = key.shadow.camera, ext = Math.max(w, h) * 0.85 + 200; sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 10; sc.far = 3000; key.shadow.bias = -0.0008; key.shadow.normalBias = 1.2; sc.updateProjectionMatrix();
    const lights = [];
    let floor, ftex;
    if (W.lay) ({ floor, ftex } = buildLay(W, S, th, vmat, lights, R));
    else {
      // 바닥 (2D로 그린 바닥 캔버스를 그대로 재질로)
      ftex = new T.CanvasTexture(R.floor); ftex.encoding = T.sRGBEncoding; ftex.anisotropy = 4;
      floor = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshPhongMaterial({ map: ftex, shininess: 6, specular: 0x181818, color: 0xd8d0c8 }));
      floor.rotation.x = -PI / 2; floor.position.set(cx, 0, cz); floor.receiveShadow = true; S.add(floor);
      // 앞 절벽 · 심연
      const cliffTex = new T.CanvasTexture(R.capB); cliffTex.encoding = T.sRGBEncoding;
      const cliff = new T.Mesh(new T.BoxGeometry(w + SD * 2, 420, 60), [toon(G.shade(th.wB, -0.2)), toon(G.shade(th.wB, -0.2)), new T.MeshToonMaterial({ map: cliffTex, gradientMap: M3.grad }), toon('#000'), new T.MeshToonMaterial({ color: lin(G.shade(th.wB, -0.35)), gradientMap: M3.grad }), toon(G.shade(th.wB, -0.5))]);
      cliff.position.set(cx, -212, h + 30); cliff.receiveShadow = true; S.add(cliff);
      const ledge = addMesh([P(GEO.box(w + SD * 2, 14, 26), G.shade(th.wA, 0.05), [cx, 3, h + 13])], S, vmat, { recv: true });
      // 심연의 안개 (빛나는 바닥)
      const mistC = document.createElement('canvas'); mistC.width = mistC.height = 256; { const g = mistC.getContext('2d'), gr = g.createRadialGradient(128, 128, 10, 128, 128, 128); gr.addColorStop(0, G.rgba(th.fire, 0.4)); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }
      const mistT = new T.CanvasTexture(mistC);
      for (let i = 0; i < 5; i++) { const m = new T.Mesh(new T.PlaneGeometry(900, 900), new T.MeshBasicMaterial({ map: mistT, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false })); m.rotation.x = -PI / 2; m.position.set(cx + (i - 2) * 520, -380, h + 260 + (i % 2) * 120); S.add(m); }
      // 뒷벽 (2D 벽 캔버스를 정면 질감으로) — 높이 WALL3
      const wtex = new T.CanvasTexture(R.wall); wtex.encoding = T.sRGBEncoding; wtex.repeat.set(1, (G.WALL_H) / (G.WALL_H + G.WALL_CAP)); wtex.offset.set(0, 0);
      const wallMats = [toon(th.wB), toon(th.wB), toon(G.shade(th.wB, -0.2)), toon(th.wB), new T.MeshToonMaterial({ map: wtex, gradientMap: M3.grad }), toon(th.wB)];
      const wall = new T.Mesh(new T.BoxGeometry(w + SD * 2, WALL3, 50), wallMats); wall.position.set(cx, WALL3 / 2, -25); wall.receiveShadow = true; wall.castShadow = true; S.add(wall);
      addMesh([P(GEO.box(w + SD * 2 + 10, 14, 64), G.shade(th.wA, 0.12), [cx, WALL3 + 4, -26]), P(GEO.box(w + SD * 2, 6, 6), th.trim, [cx, WALL3 - 6, 2])], S, vmat, { recv: true });
      // 벽기둥 (입체)
      for (let x = 60; x < w; x += 210) { if (W._doorXs.some(dx => Math.abs(dx - x) < 100)) continue; addMesh([P(GEO.box(34, WALL3 - 20, 16), G.shade(th.wA, 0.12), [x, WALL3 / 2 - 6, 6]), P(GEO.box(44, 14, 22), G.shade(th.wA, 0.2), [x, WALL3 - 16, 8]), P(GEO.box(44, 12, 22), G.shade(th.wA, 0.05), [x, 6, 8])], S, vmat, { recv: true, ol: 0.8 }); }
      // 옆 난간 벽
      for (const sx of [-SD / 2, w + SD / 2]) {
        addMesh([P(GEO.box(SD, 70, h + 30), G.shade(th.wB, -0.05), [sx, 35, h / 2 - 15]), P(GEO.box(SD + 8, 10, h + 30), G.shade(th.wA, 0.1), [sx, 72, h / 2 - 15])].concat(Array.from({ length: Math.floor(h / 160) }, (_, i) => P(GEO.box(SD + 14, 90, 30), G.shade(th.wA, 0.15), [sx, 45, 120 + i * 160]))), S, vmat, { recv: true });
      }
      // 횃불 (벽)
      for (const tc of R.torches) { addMesh([P(GEO.cyl(3, 2, 18, 6), '#3a2a1a', [tc.x, 112, 10], [0.4, 0, 0]), P(GEO.cyl(6, 4, 6, 8), th.trim, [tc.x, 122, 14])], S, vmat); lights.push({ x: tc.x, y: 14, z: 132, col: th.fire, r: 380, i: 1.4, flame: 0.75 }); }
    }
    // 기둥
    for (const p of W.pillars) {
      if (p.hidden) continue;
      const Hh = p.broken ? 80 + (p.h % 30) : 190, r = p.r;
      const parts = [P(GEO.box(r * 2 + 16, 16, r * 2 + 16), G.shade(th.wA, 0.15), [0, 8, 0]), P(GEO.cyl(r * 0.92, r, Hh, 14), G.shade(th.wA, 0.22), [0, Hh / 2 + 14, 0])];
      for (let i = 0; i < 8; i++) { const a = i * TAU / 8; parts.push(P(GEO.box(2, Hh - 10, 2), G.shade(th.wB, -0.1), [Math.cos(a) * r * 0.95, Hh / 2 + 14, Math.sin(a) * r * 0.95])); }
      if (!p.broken) parts.push(P(GEO.box(r * 2 + 18, 18, r * 2 + 18), G.shade(th.wA, 0.25), [0, Hh + 22, 0]), P(GEO.cyl(r * 1.15, r * 0.9, 10, 14), G.shade(th.wA, 0.15), [0, Hh + 9, 0]), P(GEO.box(r * 2 + 20, 4, r * 2 + 20), th.trim, [0, Hh + 14, 0]));
      else for (let i = 0; i < 4; i++) parts.push(P(GEO.dod(8 + (i % 2) * 4), G.shade(th.wA, 0.1), [Math.cos(i * 1.7) * (r + 12), 6, Math.sin(i * 1.7) * (r + 12)]));
      const m = addMesh(parts, S, vmat, { recv: true, ol: 1 }); m.position.set(p.x, 0, p.y);
    }
    // 소품
    for (const p of R.decor) { const m = (p.kind === 'rubble' && G.illustration?.scenery('lowWall', 27*(p.s || 1))) || buildProp(p, th, vmat, lights); if (m) { m.position.set(p.x, 0, p.y); S.add(m); p.mesh = m; } }
    // 함정
    for (const tr of W.traps || []) {
      if (tr.kind === 'spike') {
        const base = addMesh([P(GEO.box(tr.s - 6, 4, tr.s - 6), '#3e434a', [0, 1, 0])], S, vmat, { recv: true, cast: false }); base.position.set(tr.x, 0, tr.y); if (W.lay) base.rotation.y = PI / 4;
        const sp = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) sp.push(P(GEO.cone(3.6, 18, 5), '#dfe6ec', [i * (tr.s / 2 - 3) * 0.6, 9, j * (tr.s / 2 - 3) * 0.6]));
        const sm = addMesh(sp, S, vmat, { ol: 0.4 }); sm.position.set(tr.x, -20, tr.y); if (W.lay) sm.rotation.y = PI / 4; tr.mesh = sm;
      } else { const m = addMesh([P(GEO.cyl(tr.r + 6, tr.r + 8, 6, 16), '#2a2220', [0, 2, 0])].concat([-2, -1, 0, 1, 2].map(i => P(GEO.box(3, 7, tr.r * 1.4), '#141010', [i * tr.r * 0.26, 3, 0]))), S, vmat, { recv: true, cast: false }); m.position.set(tr.x, 0, tr.y); tr.glowM = new T.Mesh(new T.CircleGeometry(tr.r * 0.7, 16), new T.MeshBasicMaterial({ color: 0x401010 })); tr.glowM.rotation.x = -PI / 2; tr.glowM.position.set(tr.x, 3.2, tr.y); S.add(tr.glowM); }
    }
    // 상인 · 제단
    if (W.merchant) { const rig = M3.merchant(); rig.root.position.set(W.merchant.x, 0, W.merchant.y); rig.root.rotation.y = -PI / 2; S.add(rig.root); W.merchant.rig = rig; lights.push({ x: W.merchant.x + 14, y: W.merchant.y, z: 110, col: '#ffcf7a', r: 320, i: 1.2 }); }
    if (W.altar) { const a = W.altar; const m = addMesh([P(GEO.box(96, 30, 50), '#6a5e50', [0, 15, 0]), P(GEO.box(108, 12, 60), '#9a8a76', [0, 34, 0]), P(GEO.cyl(12, 7, 12, 12), '#e8b840', [0, 46, 0]), P(GEO.cyl(3, 3, 16, 8), '#efe2c4', [-42, 48, 0]), P(GEO.cyl(3, 3, 16, 8), '#efe2c4', [42, 48, 0]), P(GEO.box(2, 18, 40), '#c9a24e', [0, 15, 25.5])], S, vmat, { recv: true, ol: 1 }); m.position.set(a.x, 0, a.y); lights.push({ x: a.x, y: a.y, z: 70, col: '#ffb04a', r: 340, i: 1.3, altar: a }); }
    // 특별한 방 · 쉼터 소품
    for (const q of W.props3 || []) { const m = buildStation(q, th, vmat, lights); if (m) { m.position.set(q.x, 0, q.y); S.add(m); q.mesh = m; } }
    if (W.well) { const wl = W.well, m = addMesh([P(GEO.cyl(46, 50, 34, 18), '#8a8276', [0, 17, 0]), P(GEO.tor(46, 6, Math.PI * 2, 6, 20), '#a89e90', [0, 34, 0], [Math.PI / 2, 0, 0]), P(GEO.box(6, 90, 6), '#5a4030', [-44, 45, 0]), P(GEO.box(6, 90, 6), '#5a4030', [44, 45, 0]), P(GEO.cone(64, 34, 4), '#6a3a2a', [0, 104, 0], [0, Math.PI / 4, 0]), P(GEO.cyl(4, 4, 80, 8), '#5a4030', [0, 84, 0], [0, 0, Math.PI / 2])], S, vmat, { recv: true, ol: 1 }); m.position.set(wl.x, 0, wl.y); const water = new T.Mesh(new T.CircleGeometry(42, 20), new T.MeshBasicMaterial({ color: lin('#3aa8d8') })); water.rotation.x = -Math.PI / 2; water.position.set(wl.x, 30, wl.y); S.add(water); lights.push({ x: wl.x, y: wl.y, z: 60, col: '#7fd8ff', r: 300, i: 1.2 }); }
    for (const ch of W.chests || []) { const g = new T.Group(); g.position.set(ch.x, 0, ch.y); S.add(g); const metal = ch.tier === 'gold' ? '#ffcf3f' : ch.tier === 'silver' ? '#c9d3dc' : '#6a5a4a', wood = ch.tier === 'gold' ? '#7a2a2a' : ch.tier === 'silver' ? '#3a4a6a' : '#8a5a34'; addMesh([P(GEO.box(52, 28, 34), wood, [0, 14, 0]), P(GEO.box(54, 5, 36), metal, [0, 3, 0]), P(GEO.box(6, 29, 36), metal, [-16, 14, 0]), P(GEO.box(6, 29, 36), metal, [16, 14, 0]), P(GEO.box(8, 10, 4), metal, [0, 22, 17.5])], g, vmat, { ol: 0.9 }); const lid = new T.Group(); lid.position.set(0, 28, -17); g.add(lid); addMesh([P(GEO.cyl(17, 17, 52, 12, false), wood, [0, 0, 17], [0, 0, Math.PI / 2], [1, 1, 1]), P(GEO.cyl(17.6, 17.6, 6, 12), metal, [-16, 0, 17], [0, 0, Math.PI / 2]), P(GEO.cyl(17.6, 17.6, 6, 12), metal, [16, 0, 17], [0, 0, Math.PI / 2])], lid, vmat, { ol: 0.9 }); ch.g = g; ch.lid = lid; lights.push({ x: ch.x, y: ch.y, z: 40, col: ch.col, r: 200, i: 0.8, chest: ch }); }
    if (W.npc) { const n = W.npc; const rig = n.spec ? M3.humanoid(n.spec) : n.kind === 'priest' ? M3.humanoid({ P: { skin: '#e0b898', hair: '#e8e4dc', cloak: '#efe8da', cloak2: '#b8ac94', trim: '#d8a838', tunic: '#f4eee2', tunic2: '#d8ccb4', leather: '#8a6a44', pants: '#d8ccb4', boots: '#6a5040', cloth: '#f4eee2', accent: '#d8a838', eye: '#ffe9a8' }, head: 'bProphet', body: 'robe', cape: true, weapon: 'staffOrb', weaponAim: 'staff', glowC: '#ffe9a8' }) : M3.humanoid({ P: { skin: '#d8a888', hair: '#c8c4bc', cloak: '#5a4a3a', cloak2: '#2a2218', trim: '#c9a24e', tunic: '#7a6a52', tunic2: '#4a3e30', leather: '#4a3020', pants: '#3a342c', boots: '#2a2018', cloth: '#6a5a44', accent: '#ffd27a', eye: '#ffd27a' }, head: 'mHood', body: 'robe', cape: true, weapon: 'staffOrb', weaponAim: 'staff', pack: true, glowC: '#ffd27a' }); rig.root.position.set(n.x, 0, n.y); rig.root.rotation.y = -Math.PI / 2; S.add(rig.root); n.rig = rig; lights.push({ x: n.x, y: n.y, z: 100, col: '#ffe6b0', r: 260, i: 0.9 }); }
    // 문틀 (문 자리마다)
    const doors = {};
    for (const x of W._doorXs) doors[x] = buildDoor(x, th, vmat, S);
    for (const sl of W._doorSlots || []) doors[sl.key] = buildDoor(sl, th, vmat, S);
    W.r3 = { S, key, hemi, floor, ftex, lights, doors, pls: [], rigs: new Map(), vmat, propList: R.decor.slice(), ghosts: [] };
    // 점광원 풀 (가까운 것만 켬)
    const nPL = G.gfx().lights;
    for (let i = 0; i < nPL; i++) { const pl = new T.PointLight(0xffffff, 0, 400, 1.3); S.add(pl); W.r3.pls.push(pl); }
    W.r3.playerLight = new T.PointLight(lin('#ffe2b8'), 1.2, 460, 1.2); S.add(W.r3.playerLight);
    W.r3.bossLight = new T.PointLight(0xffffff, 0, 500, 1.4); S.add(W.r3.bossLight);
  };

  // ── v1.1: 마름모 격자 방 (바닥 · 낭떠러지 · 뒷벽 · 돌덩이 · 횃불)
  function buildLay(W, S, th, vmat, lights, R) {
    const L = W.lay, CL = G.CELL, Cc = CL.C, w = W.w, h = W.h, SQ = Math.SQRT2;
    const ftex = new T.CanvasTexture(R.floor); ftex.encoding = T.sRGBEncoding; ftex.anisotropy = 4;
    const floor = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshPhongMaterial({ map: ftex, shininess: 6, specular: 0x181818, color: 0xd8d0c8, alphaTest: 0.5 }));
    floor.rotation.x = -PI / 2; floor.position.set(w / 2, 0, h / 2); floor.receiveShadow = true; S.add(floor);
    const isF = (i, j) => { const t = L.get(i, j); return t === CL.FLOOR || t === CL.NICHE || t === CL.BLOCK; };
    const mid = (u1, v1, u2, v2) => { const a = L.xy(u1, v1), b = L.xy(u2, v2); return [(a.x + b.x) / 2, (a.y + b.y) / 2]; };
    // 낭떠러지 면 (카메라 쪽 가장자리)
    const cl = [], top = G.shade(th.wA, -0.05), lo = G.shade(th.wB, -0.35), lipC = G.shade(th.fA, 0.08);
    for (let i = 0; i < L.A; i++) for (let j = 0; j < L.B; j++) {
      if (!isF(i, j)) continue;
      if (L.get(i - 1, j) === CL.VOID) { const [mx, my] = mid(i, j, i, j + 1), nx = -1 / SQ, ny = 1 / SQ, ry = -PI / 4; cl.push(P(GEO.box(Cc + 1, 46, 12), top, [mx + nx * 6, -23, my + ny * 6], [0, ry, 0]), P(GEO.box(Cc + 1, 1100, 12), lo, [mx + nx * 6, -596, my + ny * 6], [0, ry, 0]), P(GEO.box(Cc + 2, 6, 10), lipC, [mx + nx * 4, -2, my + ny * 4], [0, ry, 0])); }
      if (L.get(i, j + 1) === CL.VOID) { const [mx, my] = mid(i, j + 1, i + 1, j + 1), nx = 1 / SQ, ny = 1 / SQ, ry = PI / 4; cl.push(P(GEO.box(Cc + 1, 46, 12), top, [mx + nx * 6, -23, my + ny * 6], [0, ry, 0]), P(GEO.box(Cc + 1, 1100, 12), lo, [mx + nx * 6, -596, my + ny * 6], [0, ry, 0]), P(GEO.box(Cc + 2, 6, 10), lipC, [mx + nx * 4, -2, my + ny * 4], [0, ry, 0])); }
    }
    if (cl.length) addMesh(cl, S, vmat, { recv: true, cast: false });
    // 돌덩이
    const bl = [];
    for (let i = 0; i < L.A; i++) for (let j = 0; j < L.B; j++) if (L.get(i, j) === CL.BLOCK) {
      const p = L.center(i, j), hh = 58 + ((i * 7 + j * 13) % 3) * 8;
      const ruin = G.illustration?.scenery((i+j)%2 ? 'column' : 'obelisk', hh*1.8);
      if (ruin) { ruin.position.set(p.x,0,p.y); S.add(ruin); continue; }
      bl.push(P(GEO.box(Cc - 4, hh, Cc - 4), G.shade(th.wA, 0.04), [p.x, hh / 2, p.y], [0, PI / 4, 0]), P(GEO.box(Cc + 2, 8, Cc + 2), G.shade(th.wA, 0.16), [p.x, hh + 2, p.y], [0, PI / 4, 0]), P(GEO.box(Cc + 4, 2, Cc + 4), th.trim, [p.x, hh - 3, p.y], [0, PI / 4, 0]));
    }
    if (bl.length) addMesh(bl, S, vmat, { recv: true, ol: 0.9 });
    // 뒷벽 (북서 · 북동) — 낭떠러지 위를 지나도 끊기지 않게, 아래로 길게
    const runs = [], span = (n, f) => { let a = -1, b = -1; for (let k = 0; k < n; k++) if (f(k)) { if (a < 0) a = k; b = k; } return a < 0 ? null : [a, b]; };
    const nw = span(L.A, i => isF(i, 0)), ne = span(L.B, j => isF(L.A - 1, j));
    if (nw) { const a = L.xy(nw[0], 0), b = L.xy(nw[1] + 1, 0); runs.push({ a, b, rot: PI / 4, nx: 1 / SQ, ny: 1 / SQ }); }
    if (ne) { const a = L.xy(L.A, ne[0]), b = L.xy(L.A, ne[1] + 1); runs.push({ a, b, rot: -PI / 4, nx: -1 / SQ, ny: 1 / SQ }); }
    const slots = W._doorSlots || [], nearSlot = (x, y, d) => slots.some(s => Math.hypot(s.x - x, s.y - y) < d) || (L.slots.top && Math.hypot(L.slots.top.x - x, L.slots.top.y - y) < d + 40);
    const texW = R.wall.width;
    for (const rn of runs) {
      const len = Math.hypot(rn.b.x - rn.a.x, rn.b.y - rn.a.y) + 30, cx = (rn.a.x + rn.b.x) / 2 - rn.nx * 25, cz = (rn.a.y + rn.b.y) / 2 - rn.ny * 25;
      const tex = new T.CanvasTexture(R.wall); tex.encoding = T.sRGBEncoding; tex.wrapS = T.RepeatWrapping; tex.repeat.set(Math.min(1, len / texW), G.WALL_H / (G.WALL_H + G.WALL_CAP)); tex.offset.x = Math.random() * Math.max(0, 1 - len / texW);
      const mats = [toon(th.wB), toon(th.wB), toon(G.shade(th.wB, -0.2)), toon(th.wB), new T.MeshToonMaterial({ map: tex, gradientMap: M3.grad }), toon(th.wB)];
      const wall = new T.Mesh(new T.BoxGeometry(len, WALL3, 50), mats); wall.position.set(cx, WALL3 / 2, cz); wall.rotation.y = rn.rot; wall.receiveShadow = true; wall.castShadow = true; S.add(wall);
      const fnd = new T.Mesh(new T.BoxGeometry(len, 1100, 50), toon(G.shade(th.wB, -0.3))); fnd.position.set(cx, -550, cz); fnd.rotation.y = rn.rot; S.add(fnd);
      addMesh([P(GEO.box(len + 10, 14, 64), G.shade(th.wA, 0.12), [cx - rn.nx * 1, WALL3 + 4, cz - rn.ny * 1], [0, rn.rot, 0]), P(GEO.box(len, 6, 6), th.trim, [cx + rn.nx * 27, WALL3 - 6, cz + rn.ny * 27], [0, rn.rot, 0])], S, vmat, { recv: true });
      // 벽기둥 · 횃불
      const ux = (rn.b.x - rn.a.x) / (len - 30), uy = (rn.b.y - rn.a.y) / (len - 30), pil = []; let k = 0;
      for (let d = 80; d < len - 60; d += 210, k++) {
        const px = rn.a.x + ux * d, py = rn.a.y + uy * d;
        if (!nearSlot(px, py, 110)) pil.push(P(GEO.box(34, WALL3 - 20, 16), G.shade(th.wA, 0.12), [px + rn.nx * 8, WALL3 / 2 - 6, py + rn.ny * 8], [0, rn.rot, 0]), P(GEO.box(44, 14, 22), G.shade(th.wA, 0.2), [px + rn.nx * 10, WALL3 - 16, py + rn.ny * 10], [0, rn.rot, 0]), P(GEO.box(44, 12, 22), G.shade(th.wA, 0.05), [px + rn.nx * 10, 6, py + rn.ny * 10], [0, rn.rot, 0]));
        if (!nearSlot(px, py, 148) && G.illustration) {
          const verdant = th.moss && (W.stage.idx < 7 || W.type === 'hub');
          const motif = k % 3 === 0 && verdant ? 'foliage' : k % 3 === 1 ? 'lantern' : 'banner';
          const height = motif === 'foliage' ? 114 : motif === 'banner' ? 95 : 76;
          const ornament = G.illustration.scenery(motif,height);
          if (ornament) {
            ornament.position.set(px+rn.nx*31, motif === 'foliage' ? WALL3-4 : motif === 'banner' ? WALL3-95 : 44, py+rn.ny*31);
            if (motif === 'foliage') ornament.scale.x *= 1.34;
            S.add(ornament);
          }
        }
        const tx = px + ux * 105, ty = py + uy * 105;
        if (k % 2 === 0 && d + 105 < len - 60 && !nearSlot(tx, ty, 100)) { pil.push(P(GEO.cyl(3, 2, 18, 6), '#3a2a1a', [tx + rn.nx * 10, 112, ty + rn.ny * 10]), P(GEO.cyl(6, 4, 6, 8), th.trim, [tx + rn.nx * 14, 122, ty + rn.ny * 14])); lights.push({ x: tx + rn.nx * 16, y: ty + rn.ny * 16, z: 132, col: th.fire, r: 380, i: 1.4, flame: 0.75 }); }
      }
      if (pil.length) addMesh(pil, S, vmat, { recv: true, ol: 0.8 });
    }
    if (nw && ne) { const p = L.xy(L.A, 0); addMesh([P(GEO.box(60, WALL3 + 24, 60), G.shade(th.wA, 0.1), [p.x, (WALL3 + 24) / 2, p.y - 26], [0, PI / 4, 0]), P(GEO.box(70, 12, 70), G.shade(th.wA, 0.22), [p.x, WALL3 + 26, p.y - 26], [0, PI / 4, 0])], S, vmat, { recv: true, ol: 0.8 }); }
    // 심연의 안개
    return { floor, ftex };
  }
  function buildStation(q, th, vmat, lights) {
    const g = new T.Group(); let parts = [];
    if (q.kind === 'pew') parts = [P(GEO.box(150, 6, 30), '#6a4428', [0, 20, 0]), P(GEO.box(150, 34, 6), '#5a3a22', [0, 34, -14]), P(GEO.box(8, 20, 28), '#4a3020', [-70, 10, 0]), P(GEO.box(8, 20, 28), '#4a3020', [70, 10, 0])];
    if (q.kind === 'lectern') { parts = [P(GEO.cyl(5, 8, 56, 8), '#5a3a22', [0, 28, 0]), P(GEO.box(40, 4, 30), '#6a4428', [0, 58, 0], [0, 0, 0.35]), P(GEO.box(34, 3, 24), '#efe2c4', [1, 61, 0], [0, 0, 0.35]), P(GEO.box(24, 6, 24), '#4a3020', [0, 3, 0])]; lights.push({ x: q.x, y: q.y, z: 80, col: '#ffd27a', r: 260, i: 1.1, flame: 0.4 }); }
    if (q.kind === 'templeAltar') { parts = [P(GEO.box(110, 34, 60), '#c8c0b0', [0, 17, 0]), P(GEO.box(120, 10, 70), th.trim, [0, 38, 0]), P(GEO.cyl(2.4, 2.4, 50, 6), th.trim, [0, 68, 0])]; for (let i = 0; i < 7; i++) { const x = (i - 3) * 14; parts.push(P(GEO.cyl(1.4, 1.4, 16 - Math.abs(i - 3) * 3, 5), th.trim, [x, 86 - Math.abs(i - 3) * 6, 0]), P(GEO.cyl(3, 2, 3, 8), th.trim, [x, 94 - Math.abs(i - 3) * 6 * 1.4, 0])); } lights.push({ x: q.x, y: q.y + 40, z: 140, col: '#ffd27a', r: 360, i: 0.7 }); }
    if (q.kind === 'menorah') { // 일곱 금촛대 (계 1:12) — 쉼터 문 양옆
      const gold = '#d9b25a', gold2 = '#f0d488';
      parts = [P(GEO.cyl(26, 32, 8, 16), '#5a4a3a', [0, 4, 0]), P(GEO.cyl(18, 24, 10, 16), gold, [0, 13, 0]), P(GEO.cyl(9, 14, 10, 12), gold2, [0, 23, 0]), P(GEO.cyl(3.2, 4, 100, 10), gold, [0, 78, 0])];
      for (const R of [17, 33, 49]) { parts.push(P(GEO.tor(R, 2.6, PI, 6, 20), gold, [0, 92, 0], [0, 0, PI])); for (const sx of [-1, 1]) parts.push(P(GEO.cyl(2.6, 2.6, 34, 8), gold, [sx * R, 108, 0])); }
      for (const cx of [-49, -33, -17, 0, 17, 33, 49]) parts.push(P(GEO.cyl(5, 2.6, 6, 10), gold2, [cx, 128, 0]));
      for (let k = 0; k < 4; k++) parts.push(P(GEO.sph(3.4, 8, 6), gold2, [0, 40 + k * 22, 0]));
      lights.push({ x: q.x, y: q.y, z: 140, col: '#ffcf7a', r: 420, i: 1.25, flame: 0.3, multi: [-49, -33, -17, 0, 17, 33, 49].map(ox => [ox, 0, 132]) });
    }
    if (q.kind === 'dais') { parts = [P(GEO.cyl(q.r || 64, (q.r || 64) + 4, 6, 28), '#7a7062', [0, 3, 0]), P(GEO.cyl((q.r || 64) - 6, (q.r || 64) - 4, 2, 28), '#a89e8c', [0, 7, 0]), P(GEO.tor((q.r || 64) - 2, 1.6, TAU, 4, 40), q.col || '#e2c47e', [0, 7, 0], [PI / 2, 0, 0])]; addMesh(parts, g, vmat, { recv: true, cast: false }); return g; }
    if (q.kind === 'desk') { parts = [P(GEO.box(74, 6, 44), '#5a3a22', [0, 46, 0]), P(GEO.box(6, 44, 6), '#3a2414', [-32, 22, -16]), P(GEO.box(6, 44, 6), '#3a2414', [32, 22, -16]), P(GEO.box(6, 44, 6), '#3a2414', [-32, 22, 16]), P(GEO.box(6, 44, 6), '#3a2414', [32, 22, 16]), P(GEO.box(34, 4, 24), '#efe2c4', [-8, 51, 2], [0, 0.2, 0]), P(GEO.box(2, 5, 24), '#8a2a2a', [-8, 51, 2], [0, 0.2, 0]), P(GEO.cyl(2.2, 2.2, 22, 6), '#e8e0d0', [22, 60, -6], [0.5, 0, -0.3]), P(GEO.cyl(3, 3.4, 12, 10), '#efe2c4', [26, 55, 10]), P(GEO.cyl(6, 6, 2, 12), '#c9a24e', [26, 49, 10])]; lights.push({ x: q.x + 26, y: q.y + 10, z: 66, col: '#ffcf8a', r: 240, i: 0.9, flame: 0.3 }); }
    if (q.kind === 'board') parts = [P(GEO.box(6, 70, 6), '#5a3a22', [-28, 35, 0]), P(GEO.box(6, 70, 6), '#5a3a22', [28, 35, 0]), P(GEO.box(76, 44, 5), '#7a5a3a', [0, 58, 0]), P(GEO.box(60, 3, 6), '#efe2c4', [0, 66, 0]), P(GEO.box(48, 3, 6), '#efe2c4', [0, 56, 0])];
    if (q.kind === 'scrollStand') { parts = [P(GEO.cyl(14, 18, 40, 10), '#9a8a76', [0, 20, 0]), P(GEO.cyl(5, 5, 40, 10), '#e6d2a6', [0, 46, 0], [0, 0, Math.PI / 2]), P(GEO.box(36, 2, 22), '#efe2c4', [0, 44, 8])]; lights.push({ x: q.x, y: q.y, z: 70, col: '#ffe9a8', r: 220, i: 0.9 }); }
    if (q.kind === 'pedestal') { parts = [P(GEO.cyl(24, 28, 10, 12), '#6a6258', [0, 5, 0]), P(GEO.cyl(14, 17, 44, 10), '#8a8276', [0, 32, 0]), P(GEO.cyl(25, 21, 8, 12), '#9a9284', [0, 58, 0]), P(GEO.tor(19, 2, TAU, 5, 16), q.col || '#c9a0ff', [0, 62.5, 0], [PI / 2, 0, 0])]; lights.push({ x: q.x, y: q.y, z: 90, col: q.col || '#c9a0ff', r: 220, i: 1.0, ped: q }); }
    if (q.kind === 'broomTree') { parts = [P(GEO.cyl(5, 9, 60, 8), '#5a4030', [0, 30, 0]), P(GEO.cyl(2.5, 4, 40, 6), '#5a4030', [-14, 70, 4], [0, 0, 0.6]), P(GEO.cyl(2.5, 4, 40, 6), '#5a4030', [14, 72, -4], [0, 0, -0.6])]; for (let i = 0; i < 9; i++) { const a = i * 2.4, rr = 16 + (i % 3) * 12; parts.push(P(GEO.sph(22 - (i % 3) * 3, 10, 8), G.shade('#7a9a5a', (i % 4) * 0.06 - 0.08), [Math.cos(a) * rr, 84 + (i % 3) * 16, Math.sin(a) * rr * 0.7])); } for (let i = 0; i < 14; i++) { const a = i * 1.7; parts.push(P(GEO.sph(2.2, 6, 4), '#f4eee2', [Math.cos(a) * 34, 90 + (i % 5) * 9, Math.sin(a) * 26])); } }
    if (q.kind === 'campfire') { for (let i = 0; i < 8; i++) { const a = i * TAU / 8; parts.push(P(GEO.dod(6), '#7a7064', [Math.cos(a) * 20, 3, Math.sin(a) * 16])); } parts.push(P(GEO.cyl(3, 3, 34, 6), '#5a3a22', [0, 6, 0], [0, 0.6, PI / 2]), P(GEO.cyl(3, 3, 34, 6), '#4a3020', [0, 8, 0], [0, -0.6, PI / 2]), P(GEO.box(30, 3, 22), '#efe2c4', [44, 2, 8]), P(GEO.cyl(6, 7, 10, 10), '#b89a6a', [44, 8, 8]), P(GEO.cyl(5, 5, 12, 10), '#8a6a4a', [58, 6, -6])); lights.push({ x: q.x, y: q.y, z: 24, col: '#ff9a4a', r: 340, i: 1.6, flame: 0.9 }); }
    if (q.kind === 'anvil') parts = [P(GEO.box(30, 24, 24), '#4a3a2c', [0, 12, 0]), P(GEO.box(20, 10, 14), '#3a3e46', [0, 29, 0]), P(GEO.box(46, 8, 18), '#4a4e56', [0, 38, 0]), P(GEO.cone(7, 16, 4), '#4a4e56', [-30, 38, 0], [0, 0, PI / 2])];
    if (q.kind === 'forge') { parts = [P(GEO.box(70, 60, 50), '#6a5a4a', [0, 30, 0]), P(GEO.box(76, 8, 56), '#4a3e32', [0, 62, 0]), P(GEO.cyl(12, 16, 60, 8), '#5a4a3a', [0, 94, -8]), P(GEO.box(36, 24, 4), '#1a0c06', [0, 26, 26])]; lights.push({ x: q.x, y: q.y + 26, z: 28, col: '#ff7a2a', r: 360, i: 1.8, flame: 0.8 }); }
    if (q.kind === 'boulder') for (let i = 0; i < 3; i++) parts.push(P(GEO.dod(20 - i * 5), G.shade('#8a7a64', i * 0.08), [i * 18 - 14, 12 - i * 3, (i % 2) * 10]));
    if (!parts.length) return null;
    addMesh(parts, g, vmat, { recv: true, ol: 0.9 }); return g;
  }
  function buildDoor(x, th, vmat, S) {
    const g = new T.Group(); S.add(g);
    if (typeof x === 'object') { g.position.set(x.fx + x.nx * 2, 0, x.fy + x.ny * 2); g.rotation.y = x.rot; } else g.position.set(x, 0, 1);
    addMesh([P(GEO.box(20, 150, 18), G.shade(th.wA, 0.18), [-58, 75, 4]), P(GEO.box(20, 150, 18), G.shade(th.wA, 0.18), [58, 75, 4]), P(GEO.tor(58, 10, PI, 6, 16), G.shade(th.wA, 0.25), [0, 150, 4]), P(GEO.box(140, 10, 26), G.shade(th.wA, 0.1), [0, 4, 8]), P(GEO.tor(50, 2.4, PI, 4, 16), th.trim, [0, 150, 14])], g, vmat, { recv: true, ol: 0.8 });
    const dark = new T.Mesh(new T.PlaneGeometry(96, 196), new T.MeshBasicMaterial({ color: 0x050307 })); dark.position.set(0, 98, 1); g.add(dark);
    const glowMat = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false });
    const glow = new T.Mesh(new T.PlaneGeometry(96, 196), glowMat); glow.position.set(0, 98, 2); g.add(glow);
    const bars = new T.Group(); g.add(bars);
    const bp = []; for (let bx = -40; bx <= 40; bx += 13.3) bp.push(P(GEO.box(4, 200, 4), '#4a4e56', [bx, 100, 6])); bp.push(P(GEO.box(96, 6, 6), '#3a3e46', [0, 90, 6]), P(GEO.box(96, 6, 6), '#3a3e46', [0, 20, 6]));
    addMesh(bp, bars, vmat, { ol: 0.5 });
    return { g, glow, bars };
  }

  function buildProp(p, th, vmat, lights) {
    const s = p.s || 1, k = p.kind, g = new T.Group(); let parts = [];
    switch (k) {
      case 'brazier': parts = [P(GEO.cyl(1.6, 1.6, 34, 5), '#3a2a1a', [-8, 16, -5], [0.25, 0, 0.25]), P(GEO.cyl(1.6, 1.6, 34, 5), '#3a2a1a', [8, 16, -5], [0.25, 0, -0.25]), P(GEO.cyl(1.6, 1.6, 34, 5), '#3a2a1a', [0, 16, 8], [-0.3, 0, 0]), P(GEO.cyl(17, 9, 12, 14), '#8a6a44', [0, 36, 0]), P(GEO.cyl(14, 14, 2, 14), '#ff7a2a', [0, 42, 0])]; lights.push({ x: p.x, y: p.y, z: 58, col: th.fire, r: 420, i: 1.6, flame: 1.05, prop: p }); break;
      case 'urn': parts = [P(new T.LatheGeometry([[0, 0], [9, 2], [13, 12], [12, 22], [7, 30], [7, 34], [9, 36]].map(q => new T.Vector2(q[0], q[1])), 12), '#a8653a'), P(GEO.tor(11.5, 1, TAU, 4, 14), th.trim, [0, 16, 0], [PI / 2, 0, 0])]; break;
      case 'crate': parts = [P(GEO.box(30, 28, 30), '#8a6038', [0, 14, 0]), P(GEO.box(31, 3, 31), '#5a3a20', [0, 27, 0]), P(GEO.box(31, 3, 31), '#5a3a20', [0, 2, 0]), P(GEO.box(2, 28, 31), '#5a3a20', [14.5, 14, 0]), P(GEO.box(2, 28, 31), '#5a3a20', [-14.5, 14, 0])]; break;
      case 'barrel': parts = [P(new T.LatheGeometry([[0, 0], [11, 0], [13.5, 15], [11, 30], [0, 30]].map(q => new T.Vector2(q[0], q[1])), 14), '#7a4a2a'), P(GEO.tor(12.8, 1, TAU, 4, 16), '#4a4e56', [0, 7, 0], [PI / 2, 0, 0]), P(GEO.tor(12.8, 1, TAU, 4, 16), '#4a4e56', [0, 23, 0], [PI / 2, 0, 0])]; break;
      case 'candles': for (const [cx, hh, cz] of [[-8, 14, 2], [0, 22, -3], [8, 11, 4], [-3, 9, 8], [11, 17, -4]]) { parts.push(P(GEO.cyl(2.4, 2.6, hh, 8), '#efe2c4', [cx, hh / 2, cz])); } parts.push(P(GEO.cyl(15, 16, 2, 14), '#d8cca8', [0, 1, 0])); lights.push({ x: p.x, y: p.y, z: 28, col: '#ffc46a', r: 220, i: 0.9, flame: 0.28, multi: [[-8, 2, 16], [0, -3, 24], [8, 4, 13], [-3, 8, 11], [11, -4, 19]], prop: p }); break;
      case 'crystal': { const mt = new T.MeshToonMaterial({ color: lin(G.shade(th.fire, -0.35)), gradientMap: M3.grad, emissive: lin(G.shade(th.fire, -0.7)), transparent: true, opacity: 0.9 }); for (const [cx, hh, a] of [[-6, 34, -0.2], [5, 44, 0.15], [12, 22, 0.4], [-12, 20, -0.5]]) { const m = new T.Mesh(GEO.oct(hh / 3.4), mt); m.scale.set(0.6, 1.6, 0.6); m.position.set(cx, hh / 2, 0); m.rotation.z = a; m.castShadow = true; g.add(m); } lights.push({ x: p.x, y: p.y, z: 30, col: th.fire, r: 260, i: 0.9, prop: p }); break; }
      case 'plant': for (let i = 0; i < 9; i++) { const a = i * TAU / 9; parts.push(P(GEO.cone(3.2, 26 + (i % 3) * 6, 4), G.shade(th.moss || '#4a6a3a', (i % 3) * 0.12 - 0.1), [Math.cos(a) * 5, 12, Math.sin(a) * 5], [Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5], [1, 1, 0.35])); } parts.push(P(GEO.cyl(9, 7, 10, 10), '#6a4a34', [0, 5, 0])); break;
      case 'rubble': for (let i = 0; i < 5; i++) parts.push(P(GEO.dod(5 + (i % 3) * 3), G.shade(th.wA, (i % 2) * 0.15), [Math.cos(i * 2.2) * 12, 4, Math.sin(i * 2.2) * 9])); break;
      case 'bones': parts = [P(GEO.sph(6, 10, 8), '#e8e0cc', [0, 5, 0]), P(GEO.cyl(1.4, 1.4, 18, 5), '#ddd4bc', [8, 1.6, 4], [0, 0.6, PI / 2]), P(GEO.cyl(1.4, 1.4, 14, 5), '#ddd4bc', [-6, 1.6, 6], [0, -0.8, PI / 2])]; break;
      case 'chains': for (let i = 0; i < 9; i++) parts.push(P(GEO.tor(2.6, 0.8, TAU, 4, 8), '#6a727c', [-18 + i * 4.4, 1, Math.sin(i * 0.8) * 4], [PI / 2, i % 2 ? 0.8 : 0, 0])); parts.push(P(GEO.cyl(6, 6, 4, 10), '#3a3e44', [-24, 2, 0])); break;
      case 'coins': for (let i = 0; i < 12; i++) parts.push(P(GEO.cyl(4.5, 4.5, 1.4, 10), i % 3 ? '#f0c040' : '#ffe08a', [(i % 4 - 1.5) * 6, 1 + Math.floor(i / 4) * 1.5, (i % 3 - 1) * 5], [Math.random() * 0.3, 0, Math.random() * 0.3])); break;
    }
    if (parts.length) addMesh(parts, g, vmat, { ol: k === 'chains' || k === 'coins' ? 0 : 0.7, recv: true });
    g.scale.setScalar(s);
    return g;
  }

  // ── 카메라
  R3.place = function (W) {
    const Z = W.zoom(), cam = this.cam, V = G.VIEW;
    const sh = G.fx.shakeOffset(), cx = W.cam.x - sh.x / Z, cy = W.cam.y - sh.y / (Z * V.K);
    cam.left = -G.W / 2 / Z; cam.right = G.W / 2 / Z; cam.top = G.H / 2 / Z; cam.bottom = -G.H / 2 / Z; cam.updateProjectionMatrix();
    const D = 2000; cam.position.set(cx, Math.sin(PITCH) * D, cy + Math.cos(PITCH) * D); cam.lookAt(cx, 0, cy);
    return { cx, cy, Z };
  };

  // ── 매 프레임: 개체 동기화 + 그리기
  R3.render = function (W) {
    if (this.lost) return this.place(W);
    if (!W.r3) this.build(W);
    const X = W.r3, t = W.time, P = W.player, view = this.place(W);
    // 바닥 자국 갱신
    if (W.room.floorDirty && (!X.ftT || t - X.ftT > G.gfx().decal)) { X.ftex.needsUpdate = true; W.room.floorDirty = false; X.ftT = t; }
    // 캐릭터
    const seen = new Set();
    const rigFor = (e, make) => { let r = X.rigs.get(e); if (!r) { r = G.illustration?.rig(e, W) || make(); X.rigs.set(e, r); X.S.add(r.root); r.root.rotation.y = -(e.face ?? e.aim ?? 0); } seen.add(e); return r; };
    const face = (r, a, k = 0.25) => { const cur = r.root.rotation.y, want = -a; r.root.rotation.y = cur + G.angDiff(cur, want) * k; };
    if (!P.dead || W.g.mode === 'dying') {
      if (P._cls !== P.b.cls) { const old = X.rigs.get(P); if (old) { X.S.remove(old.root); old.dispose(); X.rigs.delete(P); } P._cls = P.b.cls; }
      const r = rigFor(P, () => M3.hero(P.b.cls));
      r.root.position.set(P.x, P.z || 0, P.y);
      const sd = P.spinDur || 0.3, aim = P.spinT > 0 ? (P.act ? P.act.a : P.aim) + (1 - P.spinT / sd) * TAU * Math.max(1, Math.round(sd / 0.3)) : P.act && P.act.m && !P.weapon().reaim ? P.act.a : P.aim; face(r, aim, P.spinT > 0 || P.swingT > 0 ? 1 : 0.3);
      const down = P.dead ? Math.min(1, (1.6 - W.g.deathT) * 2.5) : 0;
      let alpha; if (P.inv > 0 && !P.leap && P.dashT <= 0 && Math.floor(P.inv * 16) % 2 === 0 && P.flash <= 0) alpha = 0.45;
      r.update({ t: P.anim, move: P.moveK, atk: P.swingT > 0 || P.atkHold > 0 || !!P.chg || !!P.focus, swing: P.swing, dash: P.dashT > 0, flash: P.flash, down, alpha, squash: P.squash, draw: P.chg || P.focus ? 1 : P.atkAge < 0.25 ? 1 - P.atkAge * 4 : 0, hero: P });
      X.playerLight.position.set(P.x, 80, P.y + 20); X.playerLight.intensity = 1.25;
      // 대시 잔상
      if (P.dashT > 0 && (!X.ghostT || t - X.ghostT > 0.035)) { X.ghostT = t; ghost(X, r, G.HERO_PAL[P.b.cls].accent); }
    }
    for (const e of W.enemies) {
      const r = rigFor(e, () => M3.forEntity(e, W));
      r.root.position.set(e.x, e.z || 0, e.y);
      face(r, e.face, e.isBoss ? 0.12 : 0.2);
      const spawnK = e.spawn > 0 ? 1 - e.spawn / 0.7 : 1;
      const wind = e.windup > 0 && e.state !== 'move', strike = e.strikeT > 0;
      const o = { t: e.anim, move: e.moving ? 0.85 : 0, flash: e.flash, squash: e.squash, tint: e.tint, alpha: e.fade ? (e.isBoss ? 0.18 : Math.max(0.08, 1 - e.fade * 0.92)) : spawnK < 1 ? spawnK : undefined, state: e.state, windup: e.windup, jump: e.jump, phase2: e.phase2, lean: e.flash > 0 ? -0.35 : 0, jolt: e.jolt || 0 };
      e.jolt = 0; r.spawnK = spawnK;
      if (e.look && e.look.t === 'archer') { o.atk = true; o.draw = wind ? 1 : 0; }
      else if (wind) { o.atk = true; o.swing = -1.7; o.lean = -0.12; }
      else if (strike) { o.atk = true; o.swing = 1.4; o.lean = 0.15; }
      if (e.isBoss && e.dashing) { o.atk = true; o.swing = 0.8; o.dash = true; }
      r.update(o);

    }
    for (const c of G.fx.corpses) { const e = c.e, r = X.rigs.get(e); if (!r) continue; seen.add(e); r.root.position.set(e.x, 0, e.y); r.update({ t: e.anim, down: Math.min(1, c.t * 5), alpha: 1 - Math.max(0, (c.t - 0.35) / 0.55), flash: c.t < 0.08 ? 0.1 : 0 }); }
    if (W.bossDeath) { const b = W.bossDeath.b, r = X.rigs.get(b); if (r) { seen.add(b); r.root.position.set(b.x + G.rand(-1, 1) * (3 + W.bossDeath.t * 5), 0, b.y); r.update({ t: b.anim, flash: Math.sin(t * 40) > 0.5 ? 0.1 : 0, windup: 1 }); } }
    for (const [e, r] of X.rigs) if (!seen.has(e)) { X.S.remove(r.root); r.dispose(); X.rigs.delete(e); }
    for (const q of W.props3 || []) if (q.mesh) q.mesh.visible = !q.gone;
    for (const l of X.lights) if (l.ped && l.ped.gone) l.dead = true;
    if (W.npc && W.npc.rig) W.npc.rig.root.visible = !W.npc.gone;
    if (W.npc && W.npc.rig) { W.npc.rig.update({ t, move: 0 }); face(W.npc.rig, Math.atan2(P.y - W.npc.y, P.x - W.npc.x), 0.05); }
    for (const ch of W.chests || []) if (ch.lid) { if (ch.state === 'open') { ch.openT = Math.min(1, ch.openT + 1 / 30); ch.lid.rotation.x = -G.outBack(ch.openT) * 1.9; } ch.g.scale.y = ch.state === 'locked' ? 0.94 : 1; }
    for (const l of X.lights) if (l.chest) l.i = l.chest.state === 'locked' ? 0.1 : l.chest.state === 'open' ? 1.8 : 0.8;
    if (W.merchant && W.merchant.rig) { W.merchant.rig.update({ t, move: 0 }); face(W.merchant.rig, Math.atan2(P.y - W.merchant.y, P.x - W.merchant.x), 0.05); }
    // 잔상 페이드
    for (const gh of X.ghosts) { gh.t += 1 / 60; gh.mat.opacity = Math.max(0, 0.45 - gh.t * 1.5); }
    X.ghosts = X.ghosts.filter(gh => { if (gh.t > 0.3) { X.S.remove(gh.g); gh.mat.dispose(); return false; } return true; });
    // 소품 흔들림 · 파괴
    for (const p of W.room.decor) if (p.mesh) { if (p.hitT > 0) { const k = p.hitT / 0.18; p.mesh.rotation.z = Math.sin(t * 70) * 0.12 * k; } else p.mesh.rotation.z = 0; }
    for (const p of X.propList) if (p.broken && p.mesh && p.mesh.parent) p.mesh.parent.remove(p.mesh);
    for (const l of X.lights) if (l.prop && l.prop.broken) l.dead = true;
    // 함정
    for (const tr of W.traps || []) {
      const st = W.trapState(tr);
      if (tr.mesh) { const ext = st.s === 'up' ? Math.min(1, st.k * 8) : st.s === 'retract' ? 1 - st.k : st.s === 'warn' ? 0.25 * st.k : 0; tr.mesh.position.y = -20 + ext * 20; }
      if (tr.glowM) { const gl = st.s === 'warn' ? st.k : st.s === 'burn' ? 1 : 0.1; tr.glowM.material.color.copy(lin(G.mix('#401010', '#ffa040', gl))); }
    }
    // 문
    for (const sl of W._doorSlots || []) {
      const D = X.doors[sl.key], d = W.doors.find(q => q.key === sl.key), sealed = (W.state === 'fight' || W.state === 'intro' || W.state === 'reward') && W.sealedSlots().includes(sl.key);
      D.g.visible = !!d || sealed;
      if (d && d.locked) { D.bars.position.y = 0; D.glow.material.opacity = 0.22 + Math.sin(t * 3) * 0.08; D.glow.material.color.copy(lin('#ffd34d')); }
      else if (d) { const k = Math.min(1, (d.openT === undefined ? 9 : d.openT) / 0.9), ke = k * k * (3 - 2 * k); D.bars.position.y = ke * 190; D.glow.material.opacity = 0.55 * ke; D.glow.material.color.copy(lin((G.REWARD_ICON[d.reward] || G.REWARD_ICON.card)[1])); }
      else { D.bars.position.y = 0; D.glow.material.opacity = 0; }
    }
    for (const x of W._doorXs) {
      const D = X.doors[x], d = W.doors.find(q => Math.abs(q.x - x) < 5), sealed = (W.state === 'fight' || W.state === 'intro' || W.state === 'reward') && W.sealedDoorXs().some(q => Math.abs(q - x) < 5);
      D.g.visible = !!d || sealed;
      if (d) { const k = Math.min(1, (d.openT === undefined ? 9 : d.openT) / 0.9), ke = k * k * (3 - 2 * k); D.bars.position.y = ke * 190; D.glow.material.opacity = 0.55 * ke; D.glow.material.color.copy(lin((G.REWARD_ICON[d.reward] || G.REWARD_ICON.card)[1])); }
      else { D.bars.position.y = 0; D.glow.material.opacity = 0; }
    }
    // 점광원 배치: 카메라에 가까운 것부터
    const live = X.lights.filter(l => !l.dead).map(l => ({ l, d: Math.hypot(l.x - view.cx, l.y - view.cy) })).sort((a, b) => a.d - b.d);
    const extra = [];
    for (const z of W.zones) extra.push({ x: z.x, y: z.y, z: 30, col: z.color, r: z.r * 2.2, i: 1.2 });
    for (const tr of W.traps || []) if (tr.kind === 'fire' && W.trapState(tr).s === 'burn') extra.push({ x: tr.x, y: tr.y, z: 40, col: '#ff7a2a', r: 300, i: 1.6 });
    for (const pk of W.pickups) if (pk.kind === 'orb') extra.push({ x: pk.x, y: pk.y, z: 50, col: pk.color, r: 300, i: 1.4 });
    const pick = extra.concat(live.map(q => q.l)).slice(0, X.pls.length);
    X.pls.forEach((pl, i) => { const l = pick[i]; if (!l) { pl.intensity = 0; return; } pl.color.copy(lin(l.col)); pl.position.set(l.x, l.z, l.y + 6); pl.distance = l.r; pl.intensity = 1.5 * (l.i || 1) * (0.92 + Math.sin(t * 13 + l.x) * 0.06 + Math.sin(t * 7.3 + l.y) * 0.04) * (l.altar && l.altar.used ? 0.4 : 1); });
    const B = W.boss; if (B && !B.dead) { X.bossLight.position.set(B.x, 120, B.y + 20); X.bossLight.color.copy(lin(B.phase2 ? '#ff4030' : B.def.a)); X.bossLight.intensity = 1.1; } else X.bossLight.intensity = W.bossDeath ? 2.2 : 0;
    if (W.bossDeath) { const b = W.bossDeath.b; X.bossLight.position.set(b.x, 100, b.y + 20); X.bossLight.color.setRGB(1, 0.95, 0.85); }
    this.r.render(X.S, this.cam);
    X.flames = live.filter(q => q.l.flame).map(q => q.l);
    return view;
  };
  function ghost(X, r, col) {
    if (r.painted) {
      const mat = r.sprite.material.clone();
      mat.color.copy(lin(col)); mat.opacity = 0.4;
      const g = new T.Sprite(mat); g.position.copy(r.root.position); g.position.y += r.sprite.position.y;
      g.scale.copy(r.sprite.scale); g.center.copy(r.sprite.center);
      X.S.add(g); X.ghosts.push({g,mat,t:0}); return;
    }
    const mat = new T.MeshBasicMaterial({ color: lin(col), transparent: true, opacity: 0.45, depthWrite: false, blending: T.AdditiveBlending });
    const g = new T.Group(); r.root.updateMatrixWorld(true);
    r.root.traverse(o => { if (o.isMesh && o.material === r.mat) { const m = new T.Mesh(o.geometry, mat); o.matrixWorld.decompose(m.position, m.quaternion, m.scale); g.add(m); } });
    X.S.add(g); X.ghosts.push({ g, mat, t: 0 });
  }
  R3.dispose = function (W) {
    if (!W || !W.r3) return;
    for (const [, r] of W.r3.rigs) r.dispose();
    W.r3.S.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (m.map && !m.map.userData?.paintedAtlas) m.map.dispose(); m.dispose(); }); });
    W.r3 = null;
  };
})();
