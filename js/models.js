'use strict';
// ───────── 3D 툰 모델 (Three.js): 관절 인물 · 짐승 · 곤충 · 덩어리 · 보스 ─────────
// 모든 모델은 +X 를 바라보도록 만들고, root.rotation.y = -바라보는각 으로 돌립니다. 단위 = 월드 픽셀.
(() => {
  if (!window.THREE) return;
  const T = THREE, TAU = Math.PI * 2, PI = Math.PI;
  const M3 = G.M3 = {};
  const grad = (() => { const d = new Uint8Array([64, 64, 64, 255, 140, 140, 140, 255, 215, 215, 215, 255, 255, 255, 255, 255]); const t = new T.DataTexture(d, 4, 1, T.RGBAFormat); t.minFilter = t.magFilter = T.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; })();
  M3.grad = grad;
  const lin = hex => new T.Color(hex).convertSRGBToLinear();
  const GEO = {
    sph: (r, w = 14, h = 11, ts = 0, tl = PI) => new T.SphereGeometry(r, w, h, 0, TAU, ts, tl),
    box: (x, y, z) => new T.BoxGeometry(x, y, z),
    cyl: (rt, rb, h, s = 12, open = false) => new T.CylinderGeometry(rt, rb, h, s, 1, open),
    cone: (r, h, s = 10) => new T.ConeGeometry(r, h, s),
    tor: (R, r, arc = TAU, s = 8, ts = 22) => new T.TorusGeometry(R, r, s, ts, arc),
    oct: r => new T.OctahedronGeometry(r, 0),
    dod: r => new T.DodecahedronGeometry(r, 0),
  };
  M3.GEO = GEO;
  const _m = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _p = new T.Vector3(), _s = new T.Vector3();
  // 부품: 기본 도형을 위치·회전·크기로 굽고 정점 색을 칠함
  const P = (geo, color, pos = [0, 0, 0], rot = [0, 0, 0], scl = 1) => {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); geo.dispose && geo.dispose();
    const sc = typeof scl === 'number' ? [scl, scl, scl] : scl;
    _m.compose(_p.set(pos[0], pos[1], pos[2]), _q.setFromEuler(_e.set(rot[0], rot[1], rot[2])), _s.set(sc[0], sc[1], sc[2]));
    g.applyMatrix4(_m);
    const c = lin(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    g.setAttribute('color', new T.BufferAttribute(a, 3));
    if (g.attributes.uv) g.deleteAttribute('uv');
    return g;
  };
  M3.P = P;
  const merge = parts => {
    let n = 0; for (const p of parts) n += p.attributes.position.count;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), cl = new Float32Array(n * 3); let o = 0;
    for (const p of parts) { pos.set(p.attributes.position.array, o * 3); nor.set(p.attributes.normal.array, o * 3); cl.set(p.attributes.color.array, o * 3); o += p.attributes.position.count; p.dispose(); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('color', new T.BufferAttribute(cl, 3)); g.computeBoundingSphere(); return g;
  };
  M3.merge = merge;
  const outlineGeo = (g, t) => { const pos = g.attributes.position.array.slice(), nor = g.attributes.normal.array; for (let i = 0; i < pos.length; i++) pos[i] += nor[i] * t; const o = new T.BufferGeometry(); o.setAttribute('position', new T.BufferAttribute(pos, 3)); o.computeBoundingSphere(); return o; };

  // ── 모델 묶음: 재질(정점색 툰) + 먹선 + 발광 부품
  class Rig {
    constructor() {
      this.root = new T.Group();
      this.mat = new T.MeshToonMaterial({ vertexColors: true, gradientMap: grad, side: T.DoubleSide });
      this.omat = new T.MeshBasicMaterial({ color: 0x0a0609, side: T.BackSide });
      this.glows = []; this.mats = [this.mat, this.omat];
    }
    mesh(parts, parent, ol = 0.65) {
      const g = merge(parts), m = new T.Mesh(g, this.mat); m.castShadow = true; parent.add(m);
      if (ol) { const o = new T.Mesh(outlineGeo(g, ol), this.omat); parent.add(o); }
      return m;
    }
    glow(geo, color, parent, pos = [0, 0, 0], scl = 1) {
      const mt = new T.MeshBasicMaterial({ color: lin(color), transparent: true }); this.mats.push(mt);
      const m = new T.Mesh(geo, mt); m.position.set(...pos); if (typeof scl === 'number') m.scale.setScalar(scl); else m.scale.set(...scl); parent.add(m);
      this.glows.push({ m, color }); return m;
    }
    joint(parent, x = 0, y = 0, z = 0, order) { const j = new T.Group(); j.position.set(x, y, z); if (order) j.rotation.order = order; parent.add(j); return j; }
    // 피격 섬광 · 그림자화 · 투명도 · 색조
    look(o) {
      const fl = o.flash > 0 ? Math.min(1, o.flash / 0.1) : 0;
      if (fl) this.mat.emissive.setRGB(fl * 0.9, fl * 0.9, fl * 0.9);
      else if (o.tint) { const c = lin(o.tint[0]); this.mat.emissive.setRGB(c.r * o.tint[1] * 1.6, c.g * o.tint[1] * 1.6, c.b * o.tint[1] * 1.6); }
      else this.mat.emissive.setRGB(this.baseEm || 0, this.baseEm || 0, this.baseEm || 0);
      const a = o.alpha === undefined ? 1 : Math.max(0, o.alpha);
      if (a !== this._a) { this._a = a; for (const m of this.mats) { m.transparent = a < 1 || m.userData.keepT; m.opacity = a; m.depthWrite = a >= 1; } }
    }
    dispose() { this.root.traverse(o => { if (o.geometry) o.geometry.dispose(); }); for (const m of this.mats) m.dispose(); }
  }
  M3.Rig = Rig;

  // ═════ 무기 (손 관절 기준, 팔 방향 = -Y)
  const WPN = {
    sword(R, h, P2) {
      R.mesh([P(GEO.cyl(1, 1, 6, 6), '#4a2e1c', [0, 2, 0]), P(GEO.sph(1.6, 8, 6), '#d8b25a', [0, 5.4, 0]), P(GEO.box(1.6, 1.6, 9), '#d8b25a', [0, -1.2, 0]),
        P(GEO.box(0.8, 28, 3.2), '#dfe7ee', [0, -16.5, 0]), P(GEO.cone(1.6, 5, 4), '#eef3f8', [0, -33, 0], [PI, PI / 4, 0], [0.5, 1, 1])], h, 0.45);
    },
    greatsword(R, h) {
      R.mesh([P(GEO.cyl(1.2, 1.2, 10, 6), '#3a2418', [0, 4, 0]), P(GEO.sph(2.2, 8, 6), '#c9963c', [0, 9.5, 0]), P(GEO.box(2.2, 2.4, 15), '#c9963c', [0, -1.5, 0]),
        P(GEO.box(1.1, 44, 5.4), '#c8d2dc', [0, -25, 0]), P(GEO.box(1.3, 34, 1.4), '#8a1c24', [0, -22, 0]), P(GEO.cone(2.7, 7, 4), '#d8e0e8', [0, -50, 0], [PI, PI / 4, 0], [0.45, 1, 1])], h, 0.5);
    },
    dagger(R, h) { R.mesh([P(GEO.cyl(0.9, 0.9, 5, 6), '#3a2a20', [0, 1.5, 0]), P(GEO.box(1.4, 1.2, 6), '#8a6a3a', [0, -1, 0]), P(GEO.box(0.7, 14, 2.6), '#cfd8e0', [0, -9, 0], [0, 0, 0.1])], h, 0.4); },
    spear(R, h) { R.mesh([P(GEO.cyl(0.9, 0.9, 52, 6), '#6a4a2c', [0, -10, 0]), P(GEO.cone(2.2, 9, 4), '#dfe6ec', [0, -40, 0], [PI, 0, 0])], h, 0.4); },
    maul(R, h) { R.mesh([P(GEO.cyl(1.4, 1.4, 34, 6), '#4a3020', [0, -12, 0]), P(GEO.box(10, 10, 14), '#7a828c', [0, -31, 0])], h, 0.5); },
    club(R, h) { R.mesh([P(GEO.cyl(3.2, 1.2, 24, 7), '#6a4a30', [0, -10, 0]), P(GEO.cone(1, 3.5, 4), '#c9d3dc', [2.6, -18, 0], [0, 0, -PI / 2]), P(GEO.cone(1, 3.5, 4), '#c9d3dc', [-2.6, -15, 0], [0, 0, PI / 2])], h, 0.45); },
    chain(R, h, t) { const parts = []; for (let i = 0; i < 6; i++) parts.push(P(GEO.tor(1.4, 0.45, TAU, 4, 8), '#8a929c', [0, -3 - i * 3.2, 0], [0, i % 2 ? PI / 2 : 0, 0])); parts.push(P(GEO.sph(5, 10, 8), '#5a6068', [0, -25, 0])); for (let i = 0; i < 6; i++) { const a = i * TAU / 6; parts.push(P(GEO.cone(1.2, 3.6, 4), '#c9d3dc', [Math.cos(a) * 5, -25, Math.sin(a) * 5], [0, -a, -PI / 2])); } R.mesh(parts, h, 0.4); },
    bow(R, h, gold) {
      const arc = P(GEO.tor(15, 1.1, PI * 0.92, 6, 18), gold ? '#e2b84a' : '#6a4426', [0, 0, 0], [0, PI / 2, PI / 2 - PI * 0.46]);
      R.mesh([arc, P(GEO.cyl(0.25, 0.25, 29, 3), '#f0e6d0', [-4.6, 0, 0]), P(GEO.cyl(1.3, 1.3, 5, 6), '#5a3a20', [1, 0, 0])], h, 0.4);
    },
    staffOrb(R, h, col) { R.mesh([P(GEO.cyl(1.1, 1.1, 54, 6), '#4a3428', [0, 4, 0]), P(GEO.tor(3.6, 0.7, TAU, 5, 12), '#c9a24e', [0, 30, 0], [PI / 2, 0, 0])], h, 0.4); R.glow(GEO.sph(3.3, 10, 8), col, h, [0, 31.5, 0]); },
    scaleStaff(R, h, col) {
      R.mesh([P(GEO.cyl(1.2, 1.2, 58, 6), '#2a2236', [0, 6, 0]), P(GEO.sph(2.2, 8, 6), '#d4b45a', [0, 35, 0]), P(GEO.box(1.2, 1.2, 26), '#e8c66a', [0, 37, 0]),
        P(GEO.cyl(5, 3, 1.4, 10), '#c9a24e', [0, 27, -12]), P(GEO.cyl(5, 3, 1.4, 10), '#c9a24e', [0, 27, 12]), P(GEO.cyl(0.25, 0.25, 10, 3), '#e8c66a', [0, 32, -12]), P(GEO.cyl(0.25, 0.25, 10, 3), '#e8c66a', [0, 32, 12])], h, 0.4);
      R.glow(GEO.sph(2.8, 10, 8), col, h, [0, 40, 0]);
    },
    wand(R, h) { R.mesh([P(GEO.cyl(0.9, 0.7, 22, 6), '#ddd6c2', [0, -8, 0]), P(GEO.sph(2.4, 8, 6), '#ece6d2', [0, -20, 0])], h, 0.4); R.glow(GEO.sph(2.6, 10, 8), '#6ee7b7', h, [0, -23.5, 0]); },
    scepter(R, h, col) { R.mesh([P(GEO.cyl(1.1, 1.1, 40, 6), '#d8a838', [0, 2, 0]), P(GEO.oct(4), '#ffe28a', [0, 24, 0])], h, 0.4); R.glow(GEO.sph(3.2, 10, 8), col, h, [0, 24, 0]); },
    chalice(R, h) { R.mesh([P(GEO.cyl(5, 1.4, 7, 10), '#f0c040', [0, 6, 4]), P(GEO.cyl(0.8, 0.8, 5, 6), '#d8a030', [0, 1.5, 4]), P(GEO.cyl(3, 3, 1, 10), '#d8a030', [0, -1, 4])], h, 0.4); R.glow(GEO.cyl(4.4, 4.4, 0.5, 10), '#c01830', h, [0, 9.4, 4]); },
    keys(R, h, t) { WPN.chain(R, h, t); R.mesh([P(GEO.tor(2, 0.5, TAU, 4, 8), '#d8a838', [3, -8, 0]), P(GEO.box(0.8, 7, 0.8), '#d8a838', [3, -13, 0])], h, 0.3); },
  };

  // ═════ 머리 장식
  const HEADS = {
    hair(R, hd, S, P0) { R.mesh([P(GEO.sph(6.9, 14, 8, 0, PI * 0.52), P0.hair, [-0.6, 0.5, 0], [0, 0, 0.25], [1, 1, 1.02]), P(GEO.box(3, 3, 12), P0.hair, [3.4, 4.4, 0], [0, 0, -0.5])], hd, 0.45); },
    pilgrim(R, hd, S, P0) { HEADS.hair(R, hd, S, P0); R.mesh([P(GEO.tor(6.5, 0.9, TAU, 5, 18), P0.accent, [0, 1.8, 0], [PI / 2, 0, -0.15], [1, 1, 0.96]), P(GEO.box(1.2, 9, 2.4), P0.accent, [-6.6, -2, 0.8], [0, 0, 0.5])], hd, 0.35); },
    laurel(R, hd, S, P0) { HEADS.hair(R, hd, S, P0); const parts = [P(GEO.tor(6.8, 0.5, TAU * 0.8, 4, 16), '#d8a838', [0, 2.6, 0], [PI / 2, 0, 0])]; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU * 0.8 + 0.6; parts.push(P(GEO.sph(1.5, 6, 4), i % 2 ? '#f0c95a' : '#c99a3a', [Math.cos(a) * 6.9, 2.8, Math.sin(a) * 6.9], [0, -a, 0], [1.6, 0.6, 0.8])); } R.mesh(parts, hd, 0.3); },
    greathelm(R, hd, S, P0) {
      R.mesh([P(GEO.cyl(7.4, 7.1, 11, 14), '#b8c2cc', [0, -1, 0]), P(GEO.sph(7.4, 14, 8, 0, PI / 2), '#c8d2dc', [0, 4.4, 0]), P(GEO.box(2, 1.4, 11), '#14101a', [6.6, 0.6, 0]), P(GEO.box(2, 5, 1.6), '#14101a', [6.7, -2.2, 0]), P(GEO.tor(7.5, 0.6, TAU, 4, 18), P0.trim, [0, 3, 0], [PI / 2, 0, 0])], hd, 0.5);
      const pl = []; for (let i = 0; i < 6; i++) { const a = i / 5; pl.push(P(GEO.sph(2.4 - a * 0.9, 8, 6), '#c82a32', [-a * 10, 11 + Math.sin(a * PI) * 4 - a * 4, 0], [0, 0, 0], [1.4, 1, 0.8])); } R.mesh(pl, hd, 0.35);
    },
    hood(R, hd, col, deep, glow) {
      R.mesh([P(GEO.sph(8, 14, 10), col, [-1.2, 1.2, 0], [0, 0, 0.15], [1.05, 1.08, 1]), P(GEO.cone(4, 8, 8), col, [-6.5, 6, 0], [0, 0, 2.2])], hd, 0.55);
      R.mesh([P(GEO.sph(5.4, 12, 8), deep ? '#08050a' : '#2a1820', [4.2, 0, 0], [0, 0, 0], [0.55, 1, 0.95])], hd, 0);
      if (glow) { R.glow(GEO.sph(0.9, 6, 4), glow, hd, [6.4, 0.6, -2]); R.glow(GEO.sph(0.9, 6, 4), glow, hd, [6.4, 0.6, 2]); }
    },
    hoodMage(R, hd, S, P0) { HEADS.hood(R, hd, P0.cloak, false, P0.accent); R.mesh([P(GEO.tor(7.2, 0.5, PI, 4, 12), P0.trim, [1.2, 0, 0], [0, PI / 2, PI / 2])], hd, 0); },
    hoodPale(R, hd, S, P0) { HEADS.hood(R, hd, P0.cloak, true, null); R.mesh([P(GEO.sph(4.6, 10, 8), '#ece6d6', [4.4, -0.4, 0], [0, 0, 0], [0.5, 1, 0.9])], hd, 0.3); R.glow(GEO.sph(0.9, 6, 4), P0.accent, hd, [6.8, 0.6, -1.8]); R.glow(GEO.sph(0.9, 6, 4), P0.accent, hd, [6.8, 0.6, 1.8]); },
    mHood(R, hd, S, P0) { HEADS.hood(R, hd, P0.cloth, true, P0.eye); },
    mHelm(R, hd, S, P0) { R.mesh([P(GEO.sph(7.2, 14, 8, 0, PI * 0.55), '#9aa4ae', [0, 0.6, 0]), P(GEO.box(1.4, 7, 1.6), '#8a949e', [6.6, -1, 0]), P(GEO.tor(7.1, 0.7, TAU, 4, 16), P0.accent2, [0, 0.8, 0], [PI / 2, 0, 0])], hd, 0.45); },
    mMitre(R, hd, S, P0) { R.mesh([P(GEO.cyl(4.5, 6.2, 13, 10), P0.cloth, [0, 9, 0], [0, 0, 0], [0.8, 1, 1]), P(GEO.box(1, 13, 1.6), '#e2b04a', [4.8, 9, 0]), P(GEO.cone(4.6, 9, 4), '#f0ead8', [4, -5, 0], [PI, 0, 0], [0.5, 1, 0.9])], hd, 0.45); },
    mCrown(R, hd, S, P0) { const parts = [P(GEO.cyl(6.4, 6.4, 3.4, 12, true), '#e8b840', [0, 5.6, 0])]; for (let i = 0; i < 6; i++) { const a = i * TAU / 6; parts.push(P(GEO.cone(1.2, 4, 4), '#f0c84a', [Math.cos(a) * 6.2, 9, Math.sin(a) * 6.2])); } R.mesh(parts, hd, 0.35); R.glow(GEO.sph(1.1, 6, 4), '#ff2040', hd, [6.5, 5.6, 0]); },
    mBald(R, hd, S, P0) { R.mesh([P(GEO.box(1.4, 2.4, 6), '#2a2026', [5.6, -4.4, 0])], hd, 0); },
    mRagged(R, hd, S, P0) { R.mesh([P(GEO.sph(7, 10, 6, 0, PI * 0.5), '#3a3028', [-1, 1, 0])], hd, 0.4); R.glow(GEO.sph(0.8, 6, 4), P0.eye, hd, [6, 0.8, -2]); R.glow(GEO.sph(0.8, 6, 4), P0.eye, hd, [6, 0.8, 2]); },
    mBlind(R, hd, S, P0) { HEADS.hair(R, hd, S, { hair: '#5a4030' }); R.mesh([P(GEO.tor(6.7, 1.2, TAU, 4, 16), '#e9e0cc', [0, 0.8, 0], [PI / 2, 0, 0])], hd, 0.3); },
    mHalo(R, hd, S, P0) { HEADS.hair(R, hd, S, { hair: '#2a2632' }); R.mesh([P(GEO.tor(7, 1, TAU * 0.78, 5, 16), '#6a6040', [-1, 12, 0], [PI / 2 - 0.2, 0, 0.3])], hd, 0.35); R.glow(GEO.sph(0.8, 6, 4), '#ff4a5a', hd, [6.2, 0.6, -2]); R.glow(GEO.sph(0.8, 6, 4), '#ff4a5a', hd, [6.2, 0.6, 2]); },
    mHorns(R, hd, S, P0) { const p = []; for (const s of [-1, 1]) for (let i = 0; i < 4; i++) p.push(P(GEO.cone(2 - i * 0.4, 5, 6), i < 2 ? '#e8dcc0' : '#7a6a4a', [-i * 1.6, 5 + i * 3, s * (5 + i * 1.6)], [s * 0.4, 0, 0.3 + i * 0.2])); R.mesh(p, hd, 0.35); R.glow(GEO.sph(0.9, 6, 4), P0.eye, hd, [6, 0.6, -2]); R.glow(GEO.sph(0.9, 6, 4), P0.eye, hd, [6, 0.6, 2]); },
    mChain(R, hd, S, P0) { R.mesh([P(GEO.cone(3.6, 7, 6), '#2a2026', [4.6, -6, 0], [PI, 0, 0], [0.6, 1, 1])], hd, 0.3); },
    bMitre(R, hd, S, P0) { HEADS.mMitre(R, hd, S, P0); R.glow(GEO.sph(0.8, 6, 4), P0.eye, hd, [6, 0.6, -2]); R.glow(GEO.sph(0.8, 6, 4), P0.eye, hd, [6, 0.6, 2]); },
    bProphet(R, hd, S, P0) { if (P0.mitre) HEADS.mMitre(R, hd, S, P0); else HEADS.hood(R, hd, P0.cloak, false, P0.eye); R.mesh([P(GEO.cone(5, 16, 8), '#ece6da', [4.2, -9, 0], [PI, 0, 0.2], [0.6, 1, 1])], hd, 0.35); },
    bDemon(R, hd, S, P0) { const p = []; for (const s of [-1, 1]) for (let i = 0; i < 5; i++) p.push(P(GEO.cone(2.8 - i * 0.45, 6, 6), i < 3 ? '#f0e6cc' : '#5a4a30', [-i * 2.2 + 1, 5 + i * 3.6, s * (6 + i * 2.4)], [s * 0.6, 0, 0.2 + i * 0.25])); R.mesh(p, hd, 0.4); R.glow(GEO.sph(1.1, 6, 4), P0.eye, hd, [6.2, 0.8, -2.2]); R.glow(GEO.sph(1.1, 6, 4), P0.eye, hd, [6.2, 0.8, 2.2]); },
    bKing(R, hd, S, P0) { HEADS.mCrown(R, hd, S, P0); R.mesh([P(GEO.cone(5, 13, 8), '#4a3020', [4.2, -7.5, 0], [Math.PI, 0, 0.2], [0.6, 1, 1])], hd, 0.35); },
    bQueen(R, hd, S, P0) { R.mesh([P(GEO.sph(7, 14, 8, 0, PI * 0.6), P0.hair, [-0.8, 0.6, 0]), P(GEO.box(4, 20, 11), P0.hair, [-5, -9, 0])], hd, 0.45); HEADS.mCrown(R, hd, S, P0); },
  };

  // ═════ 인물 리그
  // S: { P 팔레트, head, body, cape, weapon, bulk, height, skirt('short'|'robe'|'gown'), wings, glowC }
  M3.humanoid = (S) => {
    const R = new Rig(), P0 = S.P, w = S.bulk || 1, H = S.height || 1, root = R.root;
    const body = R.joint(root), hips = R.joint(body, 0, 40 * H, 0);
    const plate = S.body === 'plate', robe = S.body === 'robe' || S.body === 'rich' || S.body === 'tatter';
    // 골반 · 허리띠
    R.mesh([P(GEO.cyl(7.2 * w, 7.6 * w, 9, 12), plate ? '#59606a' : P0.pants, [0, 1, 0], [0, 0, 0], [0.75, 1, 1]), P(GEO.tor(7.8 * w, 1.3, TAU, 5, 18), P0.leather, [0, 5, 0], [PI / 2, 0, 0], [0.78, 1, 1]), P(GEO.box(2, 3.4, 3.4), '#e8c060', [5.9 * w, 5, 0])].concat(S.pouch ? [P(GEO.box(3, 4, 3), G.shade(P0.leather, 0.15), [1, 1.5, 7.4 * w])] : []), hips);
    // 다리
    const legs = [];
    for (const s of [-1, 1]) {
      const th = R.joint(hips, 0, -1, s * 4.2 * w), kn = R.joint(th, 0, -19 * H, 0);
      R.mesh([P(GEO.cyl(3.7 * w, 3 * w, 19 * H, 10), plate ? '#59606a' : P0.pants, [0, -9.5 * H, 0])].concat(plate ? [P(GEO.sph(3.4, 8, 6), '#c4ccd4', [0.8, -19 * H, 0])] : []), th);
      R.mesh([P(GEO.cyl(3 * w, 2.5 * w, 17 * H, 10), P0.boots, [0, -8.5 * H, 0]), P(GEO.box(8.5 * w, 3.4, 4.6 * w), G.shade(P0.boots, -0.15), [2, -17.6 * H, 0]), P(GEO.cyl(3.4 * w, 3.1 * w, 3, 10), G.shade(P0.boots, 0.12), [0, -1.5, 0])], kn);
      legs.push({ th, kn });
    }
    // 치마 · 로브 자락
    let skirt = null;
    if (S.body !== 'plate' || true) {
      const len = robe ? 33 * H : 15, r2 = robe ? (S.body === 'rich' ? 15 : 13) * w : 11 * w;
      skirt = R.joint(hips, 0, -2, 0);
      R.mesh([P(GEO.cyl(7.8 * w, r2, len, 14, true), plate ? P0.cloak : P0.tunic2, [0, -len / 2 + 3, 0], [0, 0, 0], [0.82, 1, 1]), P(GEO.tor(r2 * 0.98, 0.7, TAU, 4, 18), P0.trim, [0, -len + 3.2, 0], [PI / 2, 0, 0], [0.82, 1, 1])], skirt, 0);
      if (plate) R.mesh([P(GEO.cyl(8.6 * w, 10 * w, 6, 12, true), '#a8b2bc', [0, 1, 0], [0, 0, 0], [0.82, 1, 1])], skirt, 0);
    }
    // 몸통
    const chest = R.joint(hips, 0, 5, 0);
    const tp = [P(GEO.cyl(9.6 * w, 7.4 * w, 20 * H, 14), robe ? P0.cloak : P0.tunic, [0, 10 * H, 0], [0, 0, 0], [0.7, 1, 1]), P(GEO.cyl(2.6, 2.8, 6, 8), P0.skin, [0.6, 21 * H, 0])];
    if (plate) tp.push(P(GEO.sph(10, 14, 10), '#c8d0d8', [1.6, 11 * H, 0], [0, 0, 0], [0.62, 0.98 * H, 1 * w]), P(GEO.box(1, 14, 1.2), P0.trim, [7.6, 11 * H, 0]));
    else if (S.body === 'mail') tp.push(P(GEO.box(2, 22 * H, 9 * w), P0.accent2, [6.2 * w, 7 * H, 0]), P(GEO.box(0.6, 8, 1.6), P0.trim, [7.3 * w, 12, 0]), P(GEO.box(0.6, 1.6, 5), P0.trim, [7.3 * w, 14, 0]));
    else if (robe) { tp.push(P(GEO.box(1.4, 20 * H, 2.4), P0.trim, [6.6 * w, 9 * H, 0])); if (S.body === 'rich') for (const y of [6, 12, 17]) tp.push(P(GEO.sph(1.3, 6, 4), '#ffd84a', [7 * w, y * H, 0])); if (P0.rune) tp.push(P(GEO.oct(2.2), P0.accent, [7 * w, 14 * H, 0])); }
    else { tp.push(P(GEO.box(1.6, 26, 2.6), P0.leather, [6.6 * w, 10 * H, 0], [0.62, 0, 0]), P(GEO.tor(4.2, 1, PI, 4, 10), P0.tunic2, [5.4 * w, 19 * H, 0], [0, PI / 2, PI])); }
    if (S.chains) for (let i = 0; i < 7; i++) tp.push(P(GEO.tor(1.4, 0.45, TAU, 4, 8), '#8a929c', [6.6 * w, 4 + i * 2.6, -7 + i * 2.2], [0, i % 2 ? 0 : PI / 2, 0]));
    R.mesh(tp, chest);
    if (plate) for (const s of [-1, 1]) R.mesh([P(GEO.sph(6.4 * w, 12, 8, 0, PI / 2), '#c4ccd4', [0, 17.4 * H, s * 10.4 * w], [s * 0.35, 0, 0], [1, 0.8, 1]), P(GEO.tor(5.8 * w, 0.6, PI, 4, 12), P0.trim, [0, 17 * H, s * 10.4 * w], [s * 0.35 + PI / 2, 0, 0])], chest, 0.45);
    if (S.quiver) R.mesh([P(GEO.cyl(2.4, 2.2, 17, 8), '#7a5a3a', [-6, 13, -4], [0.5, 0, 0.2]), P(GEO.cone(1, 3, 4), '#f2ece0', [-7.4, 22, -8.4]), P(GEO.cone(1, 3, 4), '#f2ece0', [-6, 22.6, -8]), P(GEO.cone(1, 3, 4), '#f2ece0', [-4.8, 22, -8.8])], chest, 0.35);
    if (S.pack) R.mesh([P(GEO.box(9, 18, 15), '#6a4a2c', [-9, 12, 0]), P(GEO.box(7, 6, 9), '#7a2a2a', [-10, 23, -3]), P(GEO.box(6, 5, 8), '#2a4a6a', [-10, 27, 3]), P(GEO.cyl(0.6, 0.6, 26, 4), '#5a3a20', [-11, 30, 5])], chest, 0.5);
    // 날개
    if (S.wings) for (const s of [-1, 1]) { const wj = R.joint(chest, -5, 16 * H, s * 4); wj.userData.side = s; const sc = S.wings === 'big' ? 1.7 : 1; R.mesh([P(GEO.box(1, 14 * sc, 26 * sc), S.wingC || '#3a3446', [-2, 6 * sc, s * 13 * sc], [s * 0.5, 0, 0]), P(GEO.box(1, 9 * sc, 18 * sc), G.shade(S.wingC || '#3a3446', -0.3), [-1.6, -1 * sc, s * 16 * sc], [s * 0.2, 0, 0])], wj, 0.4); (R.wings = R.wings || []).push(wj); }
    // 머리
    const neck = R.joint(chest, 0.8, 23 * H, 0), head = R.joint(neck, 0, 4.6, 0);
    if (S.headScale) head.scale.setScalar(S.headScale);
    const covered = ['greathelm', 'hood', 'hoodMage', 'hoodPale', 'mHood'].includes(S.head);
    if (!covered || S.head === 'hoodMage') R.mesh([P(GEO.sph(6.2, 14, 11), P0.skin, [0, 0, 0], [0, 0, 0], [0.98, 1.08, 0.92]), P(GEO.box(1, 1.6, 1.2), '#1a1014', [5.7, 0.8, -2.1]), P(GEO.box(1, 1.6, 1.2), '#1a1014', [5.7, 0.8, 2.1]), P(GEO.cone(1.1, 2.6, 4), G.shade(P0.skin, -0.12), [6.4, -0.8, 0], [0, 0, -PI / 2])], head, 0.5);
    (HEADS[S.head] || HEADS.hair)(R, head, S, P0);
    // 팔
    const arms = [];
    for (const s of [-1, 1]) {
      const sh = R.joint(chest, 0, 17.5 * H, s * 10.6 * w, 'YXZ'), el = R.joint(sh, 0, -12.5 * H, 0), hand = R.joint(el, 0, -12 * H, 0);
      R.mesh([P(GEO.sph(3.6 * w, 10, 8), S.sleeve || (robe ? P0.cloak : P0.tunic), [0, -1, 0]), P(GEO.cyl(3 * w, 2.6 * w, 12.5 * H, 10), S.sleeve || (robe ? P0.cloak : P0.tunic), [0, -6.2 * H, 0])], sh);
      R.mesh([P(GEO.cyl(2.6 * w, 2.2 * w, 12 * H, 10), S.vambrace || S.sleeve || P0.skin, [0, -6 * H, 0]), P(GEO.sph(2.7 * w, 8, 6), S.glove || P0.skin, [0, -12.4 * H, 0])], el);
      arms.push({ sh, el, hand, s });
    }
    // 무기 (오른손 = +Z)
    const wh = R.joint(arms[1].hand, 0, -1, 0);
    if (S.weapon === 'bow') { const lh = R.joint(arms[0].hand, 0, -1, 0); WPN.bow(R, lh, S.goldBow); R.bowJ = lh; }
    else if (S.weapon && WPN[S.weapon]) WPN[S.weapon](R, wh, S.glowC || P0.accent || '#b18cff');
    // 망토
    let cape = null;
    if (S.cape) {
      const g = new T.PlaneGeometry(18 * w, 36 * H, 3, 8); g.translate(0, -18 * H, 0); g.rotateY(PI / 2);
      const n = g.attributes.position.count, cols = new Float32Array(n * 3), c1 = lin(P0.cloak), c2 = lin(P0.cloak2);
      for (let i = 0; i < n; i++) { const k = -g.attributes.position.getY(i) / (36 * H); const c = c1.clone().lerp(c2, k); cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b; }
      g.setAttribute('color', new T.BufferAttribute(cols, 3)); g.deleteAttribute('uv');
      cape = new T.Mesh(g, R.mat); cape.castShadow = true; cape.position.set(-5.2 * w, 20 * H, 0); chest.add(cape);
      cape.userData.base = g.attributes.position.array.slice();
    }
    Object.assign(R, { body, hips, chest, head, neck, legs, arms, skirt, cape, S, wh, ph: Math.random() * 6 });
    R.height = 82 * H * (S.headScale ? 1 : 1);
    R.update = (o) => animHumanoid(R, o);
    return R;
  };
  function animHumanoid(R, o) {
    const S = R.S, t = o.t || 0, mv = Math.min(1, o.move || 0), atk = !!o.atk, sw = o.swing || 0, dash = o.dash ? 1 : 0;
    const ph = t * 10.5, sn = Math.sin(ph), cs = Math.cos(ph), breath = Math.sin(t * 2.3);
    R.body.position.y = Math.abs(sn) * 2.4 * mv + breath * 0.3 * (1 - mv);
    // 다리
    for (const [i, L] of R.legs.entries()) {
      const p = i ? 1 : -1, swg = sn * 0.7 * mv * p;
      L.th.rotation.z = swg + (atk && !S.alwaysAim ? (i ? 0.25 : -0.3) : 0) + dash * (i ? 0.5 : -0.4);
      L.kn.rotation.z = -Math.max(0, cs * p) * 1.1 * mv - (atk ? 0.15 : 0) - dash * 0.5;
    }
    // 상체
    R.chest.rotation.z = -(mv * 0.13 + dash * 0.42 + (o.lean || 0));
    R.chest.rotation.y = atk && !S.alwaysAim ? G.clamp(sw * 0.35, -0.7, 0.7) : 0;
    R.head.rotation.z = R.chest.rotation.z * -0.4;
    // 팔
    const [A, B] = R.arms;
    A.sh.rotation.set(0, 0, -sn * 0.6 * mv + 0.08 + dash * -0.6); A.sh.rotation.x = -0.12; A.el.rotation.z = 0.25 + mv * 0.3;
    if (S.weapon === 'bow') {
      if (atk) { A.sh.rotation.set(0, -0.15, 1.5); A.el.rotation.z = 0.05; B.sh.rotation.set(0, 0.5, 1.45); B.el.rotation.z = 1.3 - (o.draw || 0) * 0.5; }
      else { B.sh.rotation.set(0, 0, sn * 0.6 * mv + 0.1); B.el.rotation.z = 0.3; }
      if (R.bowJ) R.bowJ.rotation.set(0, 0, atk ? -1.5 : -0.4);
    } else if (S.weaponAim === 'staff') {
      if (atk) { B.sh.rotation.set(0, 0.1, 1.2 + sw * 0.2); B.el.rotation.z = 0.2; R.wh.rotation.set(0, 0, -0.6); }
      else { B.sh.rotation.set(0, 0, 0.18 + sn * 0.2 * mv); B.el.rotation.z = 1.25; R.wh.rotation.set(0, 0, -1.25); }
    } else if (S.alwaysAim) {
      B.sh.rotation.set(0, 0, atk ? 1.45 : 0.15 + sn * 0.5 * mv); B.el.rotation.z = atk ? 0.05 : 0.4; R.wh.rotation.set(0, 0, atk ? 0 : 0.8);
    } else {
      if (atk) { B.sh.rotation.set(0, G.clamp(-sw * 0.9, -2.6, 2.6), 1.3); B.el.rotation.z = 0.15; R.wh.rotation.set(0, 0, 0.25); if (S.twoHand) { A.sh.rotation.set(0, G.clamp(-sw * 0.9, -2.6, 2.6) + 0.6, 1.25); A.el.rotation.z = 0.5; } }
      else { B.sh.rotation.set(0, 0, sn * 0.55 * mv + 0.12); B.el.rotation.z = 0.35; R.wh.rotation.set(0, 0, S.twoHand ? 0.9 : 0.55); if (S.twoHand) { A.sh.rotation.set(0, 0.4, 0.3); A.el.rotation.z = 0.9; } }
    }
    // 날개
    if (R.wings) for (const wj of R.wings) wj.rotation.x = wj.userData.side * (0.3 + Math.sin(t * 3) * 0.15);
    // 망토 (속도에 따라 뒤로 휘날림)
    if (R.cape) {
      const g = R.cape.geometry, a = g.attributes.position.array, b = R.cape.userData.base, n = a.length / 3, Hc = 36 * (S.height || 1);
      const fl = mv * 10 + dash * 16 + 2;
      for (let i = 0; i < n; i++) { const y = b[i * 3 + 1], z = b[i * 3 + 2], k = -y / Hc; a[i * 3] = b[i * 3] - k * k * fl - Math.sin(t * 4.5 + k * 4 + z * 0.15) * 1.6 * k; a[i * 3 + 1] = y + k * k * fl * 0.25; }
      g.attributes.position.needsUpdate = true; g.computeVertexNormals();
    }
    if (R.skirt) R.skirt.rotation.z = -mv * 0.08 + Math.sin(ph) * 0.03 * mv;
    // 쓰러짐 · 찌그러짐 · 등장
    const d = o.down || 0;
    R.body.rotation.z = d * 1.5; R.body.position.x = -d * 14; if (d) R.body.position.y = d * 4;
    const sq = o.squash || 0; R.body.scale.set(1 + sq * 0.3, 1 - sq * 0.4, 1 + sq * 0.3);
    R.look(o);
  }

  // ═════ 짐승 (황소)
  M3.beast = (L, r) => {
    const R = new Rig(), c = L.c, dk = G.shade(c, -0.38), root = R.root, k = r / 19 * 1.05;
    const body = R.joint(root); body.scale.setScalar(k);
    R.mesh([P(GEO.sph(14, 16, 12), c, [0, 26, 0], [0, 0, 0], [1.55, 0.82, 0.78]), P(GEO.sph(10, 12, 10), G.shade(L.a, 0), [9, 32, 0], [0, 0, -0.3], [1.2, 0.9, 0.9]), P(GEO.cyl(1.2, 0.5, 16, 5), dk, [-22, 26, 0], [0, 0, 1.0])], body);
    const head = R.joint(body, 21, 30, 0);
    R.mesh([P(GEO.sph(7, 12, 10), c, [3, 0, 0], [0, 0, 0], [1.2, 0.95, 0.85]), P(GEO.sph(4.4, 10, 8), G.shade(c, 0.3), [10, -2.6, 0], [0, 0, 0], [1, 0.8, 1.1]), P(GEO.box(1, 1.4, 4), '#1a0e0e', [14.2, -2.4, 0])].concat([-1, 1].flatMap(s => [0, 1, 2].map(i => P(GEO.cone(1.8 - i * 0.4, 5, 6), i < 2 ? '#f0e6cc' : '#8a7a5a', [1 - i * 1.6, 4 + i * 3.4, s * (6 + i * 2.6)], [s * (0.9 - i * 0.3), 0, -0.3 + i * 0.25])))), head, 0.6);
    R.eyes = [R.glow(GEO.sph(1, 6, 4), '#ffb04a', head, [7.6, 2, -3.6]), R.glow(GEO.sph(1, 6, 4), '#ffb04a', head, [7.6, 2, 3.6])];
    const legs = [];
    for (const [x, s] of [[12, -1], [12, 1], [-12, -1], [-12, 1]]) { const j = R.joint(body, x, 22, s * 6.5); R.mesh([P(GEO.cyl(3.4, 2.4, 20, 8), x > 0 ? c : dk, [0, -9, 0]), P(GEO.cyl(2.8, 3, 3, 8), '#2a2020', [0, -20, 0])], j); legs.push(j); }
    Object.assign(R, { body, head, legs, height: 46 * k });
    R.update = o => {
      const t = o.t || 0, mv = o.move ? 1 : 0, dash = o.state === 'dash', wind = o.state === 'windup', sp = dash ? 22 : 12, ph = t * sp;
      legs.forEach((j, i) => j.rotation.z = Math.sin(ph + (i % 2 ? PI : 0) + (i > 1 ? PI / 2 : 0)) * 0.6 * mv);
      body.position.y = Math.abs(Math.sin(ph)) * 2 * mv; body.rotation.z = wind ? -0.12 : 0;
      head.rotation.z = wind ? -0.45 : dash ? -0.3 : Math.sin(t * 2) * 0.05;
      const ec = wind || dash ? lin('#ff3020') : lin('#ffb04a'); for (const e of R.eyes) e.material.color.copy(ec);
      body.rotation.x = (o.down || 0) * 1.4; R.look(o);
    };
    return R;
  };
  // ═════ 곤충
  M3.insect = (L, r) => {
    const R = new Rig(), root = R.root, k = r / 11 * 1.2, body = R.joint(root, 0, 22, 0); body.scale.setScalar(k);
    R.mesh([P(GEO.sph(4.6, 10, 8), G.shade(L.a, 0.1), [-6, 0, 0], [0, 0, 0.2], [1.6, 0.8, 0.8]), P(GEO.sph(3.8, 10, 8), L.c, [1, 0.6, 0]), P(GEO.sph(3, 10, 8), L.c, [5.4, 1.2, 0])].concat([-1, 1].flatMap(s => [P(GEO.cyl(0.3, 0.3, 7, 3), '#1a1014', [7, 5, s * 1.8], [s * 0.4, 0, -0.5]), P(GEO.cyl(0.35, 0.35, 6, 3), '#1a1014', [1, -3, s * 2.4], [s * 0.6, 0, 0.2])])), body, 0.35);
    R.glow(GEO.sph(1, 6, 4), '#ffcf6a', body, [7.6, 2.4, -1.4]); R.glow(GEO.sph(1, 6, 4), '#ffcf6a', body, [7.6, 2.4, 1.4]);
    const wings = [-1, 1].map(s => { const j = R.joint(body, 0, 3, s * 1.5); const g = new T.PlaneGeometry(12, 7); g.translate(0, 0, 0); const mt = new T.MeshBasicMaterial({ color: lin(G.shade(L.c, 0.5)), transparent: true, opacity: 0.55, side: T.DoubleSide, depthWrite: false }); mt.userData.keepT = true; R.mats.push(mt); const m = new T.Mesh(g, mt); m.rotation.x = PI / 2; m.position.set(-3, 0, s * 6); j.add(m); j.userData.s = s; return j; });
    Object.assign(R, { body, height: 34 });
    R.update = o => { const t = o.t || 0; body.position.y = 22 + Math.sin(t * 7) * 3; for (const j of wings) j.rotation.x = j.userData.s * Math.sin(t * 40) * 0.8; R.look(o); };
    return R;
  };
  // ═════ 덩어리 (걸림돌 · 물방울)
  M3.blob = (L, r) => {
    const R = new Rig(), root = R.root, k = r / 15, body = R.joint(root); body.scale.setScalar(k);
    if (L.hat === 'rock') { R.mesh([P(GEO.dod(13), L.c, [0, 12, 0], [0.3, 0.5, 0], [1, 0.85, 1])], body, 0.6); R.core = R.glow(GEO.oct(4), '#ff8a3a', body, [5, 14, 0]); }
    else { R.mesh([P(GEO.sph(12, 16, 12), L.c, [0, 11, 0], [0, 0, 0], [1, 0.9, 1]), P(GEO.cone(7, 12, 12), L.c, [0, 23, 0])], body, 0.6); R.core = R.glow(GEO.sph(4.4, 10, 8), G.shade(L.a, 0.3), body, [3, 11, 0]); }
    Object.assign(R, { body, height: 32 });
    R.update = o => { const t = o.t || 0, fuse = o.state === 'fuse', pul = fuse ? 1 + Math.abs(Math.sin(t * 22)) * 0.14 : 1, hop = o.move ? Math.abs(Math.sin(t * 9)) * 5 : 0; body.position.y = hop; body.scale.set(k * pul, k * pul * (1 - (o.move ? Math.sin(t * 18) * 0.05 : 0)), k * pul); R.core.material.color.copy(lin(fuse ? '#ffd060' : L.hat === 'rock' ? '#ff8a3a' : G.shade(L.a, 0.3))); R.core.scale.setScalar(fuse ? 1.6 : 1); R.look(o); };
    return R;
  };

  // ═════ 주인공 · 적 사양
  const HP = G.HERO_PAL;
  M3.WPN = WPN; M3.HEADS = HEADS; M3.animHumanoid = (R, o) => animHumanoid(R, o);
  M3.HERO = {
    base: { P: HP.base, head: 'pilgrim', body: 'tunic', cape: true, weapon: 'sword', vambrace: '#6b4428', pouch: true, glove: '#5a3a24' },
    white: { P: HP.white, head: 'laurel', body: 'tunic', cape: true, weapon: 'bow', alwaysAim: true, goldBow: true, quiver: true, vambrace: '#8a6a44', glove: '#8a6a44' },
    red: { P: HP.red, head: 'greathelm', body: 'plate', cape: true, weapon: 'greatsword', twoHand: true, bulk: 1.1, glove: '#59606a', sleeve: '#59606a' },
    black: { P: HP.black, head: 'hoodMage', body: 'robe', cape: true, weapon: 'scaleStaff', weaponAim: 'staff', sleeve: '#2e2648', glove: '#e2c0a2', glowC: '#c4a4ff' },
    pale: { P: HP.pale, head: 'hoodPale', body: 'tatter', cape: true, weapon: 'wand', alwaysAim: true, sleeve: '#7e988a', glove: '#cfcab8' },
  };
  M3.hero = (cls, dark) => { const R = M3.humanoid(M3.HERO[cls] || M3.HERO.base); if (dark) { R.mat.color.set(0x2a2040); R.omat.color.set(0x9a7aff); R.baseEm = 0.02; } return R; };
  M3.mobSpec = (L) => {
    const c = L.c, a = L.a;
    const P0 = { skin: '#d8b090', hair: '#3a2a20', cloak: G.shade(a, -0.1), cloak2: G.shade(a, -0.45), trim: G.shade(c, 0.35), tunic: c, tunic2: G.shade(c, -0.22), leather: G.shade(a, -0.3), pants: G.shade(a, -0.35), boots: G.shade(a, -0.55), accent: c, accent2: a, cloth: G.mix(a, c, 0.3), eye: '#ff5a4a' };
    const hatMap = { hood: 'mHood', helm: 'mHelm', mitre: 'mMitre', crown: 'mCrown', chain: 'mChain', none: 'mRagged', blind: 'mBlind', halo: 'mHalo', horns: 'mHorns' };
    const S = { P: P0, head: hatMap[L.hat] || 'mRagged', body: 'rags', cape: false, weapon: 'dagger' };
    if (L.hat === 'hood') { S.body = 'robe'; P0.eye = G.shade(c, 0.4); }
    if (L.hat === 'helm') { S.body = 'mail'; P0.tunic = '#6e747e'; }
    if (L.hat === 'mitre') { S.body = 'robe'; P0.cloth = c; }
    if (L.hat === 'crown') { S.body = 'rich'; P0.trim = '#ffd84a'; }
    if (L.hat === 'halo') { S.body = 'robe'; S.wings = true; }
    if (L.t === 'grunt') S.weapon = L.hat === 'helm' ? 'spear' : L.hat === 'none' ? 'club' : 'dagger';
    if (L.t === 'archer') { S.weapon = 'bow'; S.alwaysAim = true; }
    if (L.t === 'caster') { S.weapon = 'staffOrb'; S.weaponAim = 'staff'; S.glowC = G.shade(c, 0.45); P0.eye = G.shade(c, 0.45); }
    if (L.t === 'tank') { S.weapon = L.hat === 'chain' ? 'chain' : 'maul'; S.bulk = 1.45; S.height = 1.12; S.body = L.hat === 'helm' ? 'plate' : L.hat === 'crown' ? 'rich' : S.body; S.headScale = 0.92; S.chains = L.hat === 'chain'; }
    return S;
  };
  M3.mob = (e) => {
    const L = e.look;
    if (L.t === 'charger') return M3.beast(L, e.r);
    if (L.t === 'swarm') return M3.insect(L, e.r);
    if (L.t === 'bomber') return M3.blob(L, e.r);
    const R = M3.humanoid(M3.mobSpec(L)); const s = (e.ai === 'tank' ? 1 : 0.95) * (e.elite ? 1.18 : 1); R.root.scale.setScalar(s); R.height *= s; return R;
  };
  M3.merchant = () => { const R = M3.humanoid({ P: { skin: '#d8a888', hair: '#5a5050', cloak: '#5a3a5a', cloak2: '#2a1a2a', trim: '#e2b04a', tunic: '#7a4a6a', tunic2: '#4a2a40', leather: '#3a2418', pants: '#3a3040', boots: '#2a2020', cloth: '#6a4a3a', accent: '#ffd27a', eye: '#ffd27a' }, head: 'mHood', body: 'robe', pack: true, weapon: null }); R.root.scale.setScalar(1.08); return R; };

  // ═════ 보스
  M3.boss = (b) => {
    const d = b.def, s = b.r / 48;
    if (d.shape === 'shadow') { const R = M3.hero(b.mirrorCls || 'base', true); R.root.scale.setScalar(1.75); R.height *= 1.75; return R; }
    if (d.shape === 'golem') return golem(b);
    if (d.shape === 'dragon') return dragon(b);
    const P0 = { skin: '#d8b090', hair: '#2a1a14', cloak: G.shade(d.c, -0.25), cloak2: G.shade(d.c, -0.6), trim: d.a, tunic: d.c, tunic2: G.shade(d.c, -0.3), leather: G.shade(d.c, -0.55), pants: G.shade(d.c, -0.6), boots: '#2a1a1a', accent: d.a, accent2: d.a, cloth: d.c, eye: d.a };
    let S;
    if (d.shape === 'robe') S = d.hat === 'crown' ? { P: Object.assign(P0, { hair: '#3a1420' }), head: 'bQueen', body: 'rich', cape: true, weapon: 'scepter', weaponAim: 'staff', bulk: 1.3, sc: 2.0 } : { P: P0, head: 'bMitre', body: 'rich', cape: true, weapon: 'staffOrb', weaponAim: 'staff', bulk: 1.35, sc: 2.1 };
    else if (d.shape === 'prophet') S = { P: Object.assign(P0, { mitre: d.hat === 'mitre' }), head: 'bProphet', body: 'robe', cape: true, weapon: 'staffOrb', weaponAim: 'staff', bulk: 1.3, sc: 2.05 };
    else if (d.shape === 'king') S = { P: Object.assign(P0, { hair: '#3a2a20' }), head: 'bKing', body: 'rich', cape: true, weapon: 'scepter', weaponAim: 'staff', bulk: 1.45, sc: 2.05 };
    else if (d.shape === 'horned') S = { P: Object.assign(P0, { skin: '#a8323e', tunic: '#3a2a2e', tunic2: '#221820', pants: '#2a1a1e', boots: '#1a1012', eye: '#ffb703' }), head: 'bDemon', body: 'plate', weapon: 'keys', bulk: 1.7, sc: 2.0, wings: 'big', wingC: '#5a1a24', chains: true, glove: '#a8323e', sleeve: '#a8323e' };
    else S = { P: Object.assign(P0, { hair: '#1a0a10', tunic: '#a4243b', tunic2: '#5a0a1a', cloak: '#6a1a5a', cloak2: '#2a0a24', trim: '#ffd700' }), head: 'bQueen', body: 'rich', cape: true, weapon: 'chalice', weaponAim: 'staff', bulk: 1.65, sc: 2.05, glove: '#f0ccb0', sleeve: '#a4243b' };
    S.glowC = d.a;
    const R = M3.humanoid(S); const sc = S.sc * s; R.root.scale.setScalar(sc); R.height *= sc; return R;
  };
  function golem(b) {
    const d = b.def, R = new Rig(), gold = d.hat === 'crown', k = b.r / 54 * 1.55, root = R.root;
    const c = gold ? '#e8b840' : d.c, dk = G.shade(c, -0.35), hi = G.shade(c, 0.2);
    const body = R.joint(root); body.scale.setScalar(k);
    const legs = [-1, 1].map(s => { const j = R.joint(body, 0, 30, s * 9); R.mesh([P(GEO.box(12, 30, 12), dk, [0, -15, 0]), P(GEO.box(16, 7, 15), c, [1, -27, 0])], j); return j; });
    const torso = R.joint(body, 0, 30, 0);
    R.mesh([P(GEO.box(30, 38, 50), c, [0, 26, 0], [0, 0, 0], [0.8, 1, 1]), P(GEO.box(26, 10, 46), hi, [0, 48, 0], [0, 0, 0], [0.8, 1, 1]), P(GEO.box(16, 14, 18), c, [2, 60, 0])].concat(gold ? [-1, 0, 1].map(i => P(GEO.cyl(2.6, 2.6, 1, 10), '#fff0a0', [12.3, 26 + i * 8, i * 10], [0, 0, PI / 2])) : []), torso, 0.8);
    R.glow(GEO.oct(5), d.a, torso, [12.5, 34, 0]);
    R.eye = R.glow(GEO.box(1.5, 2, 9), d.a, torso, [11.2, 61, 0]);
    if (gold) R.mesh([0, 1, 2, 3, 4].map(i => P(GEO.cone(2.2, 7, 4), '#ffe08a', [Math.cos(i * TAU / 5) * 7 + 2, 71, Math.sin(i * TAU / 5) * 7])), torso, 0.4);
    const arms = [-1, 1].map(s => { const j = R.joint(torso, 0, 46, s * 29, 'YXZ'); R.mesh([P(GEO.box(13, 24, 13), dk, [0, -10, 0]), P(GEO.box(17, 20, 17), c, [0, -32, 0])], j); return j; });
    Object.assign(R, { body, height: 110 * k });
    R.update = o => {
      const t = o.t || 0, mv = o.move ? 1 : 0, ph = t * 5, wind = o.windup > 0 || o.jump;
      legs.forEach((j, i) => j.rotation.z = Math.sin(ph + i * PI) * 0.35 * mv);
      body.position.y = Math.abs(Math.sin(ph)) * 3 * mv;
      arms.forEach((j, i) => { j.rotation.z = wind ? 2.6 : Math.sin(ph + i * PI) * 0.3 * mv + 0.1; j.rotation.x = (i ? 1 : -1) * (wind ? 0.3 : 0.1); });
      R.eye.material.color.copy(lin(o.phase2 ? '#ff5a3a' : d.a));
      R.look(o);
    };
    return R;
  }
  function dragon(b) {
    const d = b.def, R = new Rig(), k = b.r / 64 * 1.45, root = R.root, red = d.c, dk = G.shade(d.c, -0.5), belly = '#e8b070';
    const body = R.joint(root); body.scale.setScalar(k);
    R.mesh([P(GEO.sph(30, 16, 12), red, [0, 30, 0], [0, 0, 0], [1.2, 0.75, 1]), P(GEO.sph(18, 14, 12), red, [4, 62, 0], [0, 0, -0.2], [0.9, 1.4, 1]), P(GEO.sph(12, 12, 10), belly, [14, 58, 0], [0, 0, -0.2], [0.6, 1.5, 0.9])]
      .concat([0, 1, 2, 3, 4, 5].map(i => P(GEO.sph(10 - i * 1.4, 10, 8), i % 2 ? red : dk, [-30 - i * 11, 22 - i * 2, Math.sin(i) * 8])))
      .concat([-1, 1].flatMap(s => [P(GEO.cyl(5, 4, 30, 8), red, [12, 16, s * 22], [s * 0.2, 0, 0]), P(GEO.cone(2, 6, 5), '#f0e6cc', [16, 1, s * 22], [0, 0, -PI / 2])]))
      .concat([0, 1, 2, 3, 4, 5, 6].map(i => P(GEO.cone(3, 8, 4), dk, [-14 + i * 6, 52 + Math.sin(i) * 4, 0], [0, 0, 0.3]))), body, 0.9);
    const wings = [-1, 1].map(s => { const j = R.joint(body, -2, 72, s * 12); const p = []; for (let i = 0; i < 4; i++) p.push(P(GEO.box(2, 50 - i * 8, 28), i % 2 ? '#5a0a10' : '#7a1a1a', [-6 - i * 4, 20 - i * 4, s * (18 + i * 16)], [s * (0.35 + i * 0.15), 0, -0.2])); p.push(P(GEO.cyl(2, 1.2, 70, 6), dk, [-6, 30, s * 30], [s * 1.0, 0, -0.2])); R.mesh(p, j, 0.6); j.userData.s = s; return j; });
    const necks = [];
    for (let i = 0; i < 7; i++) {
      const sp = (i - 3) / 3, j = R.joint(body, 10, 72, sp * 14); j.userData = { sp, i }; const segs = [];
      let parent = j;
      for (let q = 0; q < 6; q++) { const sj = R.joint(parent, q ? 9 : 0, 0, 0); R.mesh([P(GEO.sph(5.2 - q * 0.35, 10, 8), q % 2 ? red : G.shade(red, 0.08), [4.5, 0, 0], [0, 0, 0], [1.3, 1, 1])], sj, 0.45); segs.push(sj); parent = sj; }
      const hd = R.joint(parent, 10, 0, 0);
      R.mesh([P(GEO.sph(6, 12, 10), red, [3, 0, 0], [0, 0, 0], [1.4, 0.9, 1]), P(GEO.box(9, 3, 6), G.shade(red, 0.1), [10, -2, 0]), P(GEO.box(8, 2, 5), dk, [9, -4.6, 0])].concat([-1, 1].flatMap(s => i % 2 && s < 0 ? [] : [P(GEO.cone(1.6, 8, 5), '#f0e6cc', [-2, 6, s * 3], [s * 0.5, 0, 0.9])])).concat([0, 1, 2, 3].map(q => P(GEO.cone(0.9, 3, 4), '#ffd84a', [1 + Math.cos(q * TAU / 4) * 2.6, 6.4, Math.sin(q * TAU / 4) * 2.6]))).concat([P(GEO.cyl(3, 3, 2, 10, true), '#ffd84a', [1, 5.4, 0])]), hd, 0.45);
      R.glow(GEO.sph(1, 6, 4), '#ffe060', hd, [7, 2, -3]); R.glow(GEO.sph(1, 6, 4), '#ffe060', hd, [7, 2, 3]);
      const mouth = R.glow(GEO.sph(2.6, 8, 6), '#ff8a3a', hd, [13, -3, 0]); mouth.visible = false;
      necks.push({ j, segs, hd, mouth, sp, i });
    }
    Object.assign(R, { body, height: 150 * k });
    R.update = o => {
      const t = o.t || 0, wind = o.windup > 0;
      for (const w of wings) w.rotation.x = w.userData.s * (Math.sin(t * 2.2) * 0.25 + (wind ? 0.4 : 0.15));
      for (const N of necks) {
        const base = N.sp * 0.95, lift = 0.55 + (3 - Math.abs(N.i - 3)) * 0.08;
        N.j.rotation.set(0, -base * 1.25, lift + Math.sin(t * 1.7 + N.i) * 0.08 - (wind ? 0.15 : 0));
        N.segs.forEach((s, q) => { if (q) s.rotation.set(Math.sin(t * 2 + N.i + q) * 0.08, 0, 0.12 + Math.sin(t * 1.8 + N.i * 0.7 + q * 0.6) * 0.07); });
        N.hd.rotation.z = -0.9 - (wind ? 0.25 : 0); N.mouth.visible = wind;
      }
      body.position.y = Math.sin(t * 1.5) * 2;
      R.look(o);
    };
    return R;
  }
  M3.forEntity = (e, W) => {
    if (e.isBoss) return M3.boss(e);
    return M3.mob(e);
  };
})();
