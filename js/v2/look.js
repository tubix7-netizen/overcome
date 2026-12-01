'use strict';
// ───────── v2 그래픽: 밝고 쫀득한 카툰 3D ─────────
//  · 밝은 조명 + 부드러운 3단 툰 음영 + 테두리 빛(림 라이트)
//  · 큰 머리(2.5~3등신)의 귀여운 비율, 캐릭터 크게
//  · 모든 모델에 젤리 스프링: 맞으면 찌그러졌다 튕겨 오름 · 등장할 때 '뿅'
//  · 공격 자세(내려찍기 · 찌르기 · 모으기 · 시전) · 3D 검기 궤적 · 타격 별
(() => {
  if (!window.THREE || !G.M3 || !G.R3) return;
  const T = THREE, M3 = G.M3, R3 = G.R3, TAU = Math.PI * 2, PI = Math.PI;
  const lin = hex => new T.Color(hex).convertSRGBToLinear();
  const on = () => R3.ok && !G.no3D;

  // ═════ 1. 툰 음영: 그림자를 밝게 (3단) + 테두리 빛
  { const d = M3.grad.image.data; const steps = [150, 150, 210, 255]; for (let i = 0; i < 4; i++) { d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = steps[i]; } M3.grad.needsUpdate = true; }
  const RIM = `
    float rimK = 1.0 - clamp(dot(normal, vec3(0.0, 0.0, 1.0)), 0.0, 1.0);
    outgoingLight += diffuseColor.rgb * smoothstep(0.45, 0.75, rimK) * 0.32 + vec3(1.0, 0.95, 0.85) * smoothstep(0.7, 0.92, rimK) * 0.2;
    gl_FragColor = vec4( outgoingLight, diffuseColor.a );`;
  T.MeshToonMaterial.prototype.onBeforeCompile = function (sh) { sh.fragmentShader = sh.fragmentShader.replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );', RIM); };

  // ═════ 2. 귀여운 비율 · 크게
  for (const k of Object.keys(M3.HERO)) M3.HERO[k].headScale = 1.34;
  M3.HERO.pale.alwaysAim = false; // 완드는 이제 근접으로 휘두름
  const ohero = M3.hero;
  M3.hero = (cls, dark) => {
    const R = ohero(cls, dark); R.root.scale.multiplyScalar(1.14); R.height *= 1.14;
    if (cls === 'pale' && R.wh) R.wh.scale.setScalar(1.7);
    const base = R.update; R.update = o => { base(o); if (o.hero) heroPose(R, o, o.hero); };
    return R;
  };
  const oms = M3.mobSpec;
  M3.mobSpec = L => Object.assign(oms(L), { headScale: 1.22 });

  // 공격 자세
  function heroPose(R, o, P) {
    const A = P.act, [La, Ra] = R.arms, chg = P.chg || P.focus;
    if (chg) {
      const k = Math.min(1, chg.t / 0.6), w = P.b.cls;
      R.body.position.y -= 2.5 * k; for (const L of R.legs) { L.th.rotation.z += 0.35 * k; L.kn.rotation.z -= 0.55 * k; }
      if (w === 'white') return;
      R.chest.rotation.z = 0.22 * k; Ra.sh.rotation.set(0, -0.3, 2.6 * k + 0.3); Ra.el.rotation.z = 0.6; R.wh.rotation.set(0, 0, 0.4);
      if (R.S.twoHand) { La.sh.rotation.set(0, 0.5, 2.5 * k + 0.3); La.el.rotation.z = 0.8; }
      return;
    }
    if (!A || !A.m) return;
    const id = A.m.pose, k = Math.min(1, A.t / Math.max(0.05, A.m.dur));
    if (id === 'overhead') {
      const hitT = (A.m.hits[0] && A.m.hits[0].t) || 0.2, up = A.t < hitT ? 1 - A.t / hitT * 0.3 : Math.max(0, 1 - (A.t - hitT) * 9);
      const ang = 0.5 + 2.4 * up; R.chest.rotation.z = up > 0.6 ? 0.2 : -0.35; Ra.sh.rotation.set(0, 0, ang); Ra.el.rotation.z = 0.2; R.wh.rotation.set(0, 0, 0.1);
      if (R.S.twoHand) { La.sh.rotation.set(0, 0.45, ang); La.el.rotation.z = 0.5; }
      if (up < 0.5) for (const L of R.legs) { L.th.rotation.z += 0.3; L.kn.rotation.z -= 0.5; }
    } else if (id === 'thrust') {
      const e = Math.min(1, k * 4); R.chest.rotation.z = -0.28 * e; Ra.sh.rotation.set(0, 0, 1.55); Ra.el.rotation.z = 0.05 * (1 - e); R.wh.rotation.set(0, 0, 1.5);
    } else if (id === 'cast' || id === 'raise') {
      const e = Math.sin(Math.min(1, k * 2) * PI * 0.5); Ra.sh.rotation.set(0, 0.1, id === 'raise' ? 2.7 * e : 1.5); Ra.el.rotation.z = 0.15; R.chest.rotation.z = id === 'raise' ? 0.15 * e : -0.1;
    } else if (id === 'heavy') {
      R.chest.rotation.z -= 0.18 * (1 - k);
    }
  }

  // ═════ 3. 젤리 스프링 (모든 모델)
  const olook = M3.Rig.prototype.look;
  M3.Rig.prototype.look = function (o) {
    olook.call(this, o);
    const ud = this.root.userData; if (ud.s0 === undefined) ud.s0 = this.root.scale.x;
    const fl = (o.flash || 0) > 0.05;
    if (fl && !this._fl) this._jv = (this._jv || 0) - 4.5; this._fl = fl;
    if (o.jolt) this._jv = (this._jv || 0) - o.jolt * 5;
    if (o.squash && o.squash < -0.05 && !this._sq) this._jv = (this._jv || 0) + 3; this._sq = o.squash < -0.05;
    let j = this._j || 0, v = this._jv || 0; const dt = 1 / 60;
    for (let i = 0; i < 2; i++) { const a = -260 * j - 13 * v; v += a * dt / 2; j += v * dt / 2; }
    j = G.clamp(j, -0.35, 0.35); this._j = j; this._jv = v;
    const sp = this.spawnK === undefined ? 1 : Math.max(0.01, this.spawnK), s0 = ud.s0;
    this.root.scale.set(s0 * (1 - j * 0.5) * (sp < 1 ? 0.6 + sp * 0.4 : 1), s0 * (1 + j) * sp, s0 * (1 - j * 0.5) * (sp < 1 ? 0.6 + sp * 0.4 : 1));
  };
  // 플레이어 젤리: 공격 · 대시 때 살짝 늘어남
  const opose = R3.render;

  // ═════ 4. 조명 · 바닥을 밝게
  const obuild = R3.build;
  R3.build = function (W) {
    obuild.call(this, W);
    const X = W.r3, S = X.S, th = W.room.th;
    X.hemi.intensity = 0.78; X.hemi.color.copy(lin(G.mix('#fff4e8', th.fire, 0.1))); X.hemi.groundColor.copy(lin(G.mix('#6a5a7a', th.wB, 0.4)));
    S.traverse(o => { if (o.isDirectionalLight) { if (o.castShadow || o === X.key) { o.intensity = 1.05; o.color.copy(lin('#fff0dc')); } else { o.intensity = 0.7; o.color.copy(lin(G.mix('#a8c8ff', th.fire, 0.25))); } } });
    X.key.shadow.radius = 3;
    const bg = lin(G.mix(G.shade(th.wB, -0.45), '#3a2a50', 0.35)); S.background = bg; if (S.fog) { S.fog.color.copy(bg); S.fog.near = 2600; S.fog.far = 3800; }
    if (X.floor && X.floor.material) { X.floor.material.color.setRGB(1.06, 1.04, 1.0); X.floor.material.shininess = 14; X.floor.material.specular = new T.Color(0x2a2620); }
    X.playerLight.intensity = 0.9; X.playerLight.distance = 520;
    X.vfx = [];
  };
  // 바닥 · 벽 그림을 밝고 선명하게
  const obr = G.buildRoom;
  G.buildRoom = function (W) {
    const R = obr(W);
    for (const k of ['floor', 'wall']) { const c = R[k]; if (!c || !c.getContext) continue; const g = c.getContext('2d'); try { g.save(); g.globalCompositeOperation = 'copy'; g.filter = k === 'floor' ? 'brightness(1.18) saturate(1.3) contrast(1.05)' : 'brightness(1.12) saturate(1.25)'; g.drawImage(c, 0, 0); g.restore(); } catch (e) { } }
    return R;
  };

  // ═════ 5. 3D 효과: 검기 궤적 · 타격 별 · 땅 충격파
  const SLASH_V = `attribute float aT; attribute float aR; varying float vT; varying float vR; void main(){ vT = aT; vR = aR; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
  const SLASH_F = `uniform vec3 uCol; uniform float uP; uniform float uA; uniform float uLen; varying float vT; varying float vR;
    void main(){ float head = uP, tail = uP - uLen; if (vT > head || vT < tail) discard;
      float al = clamp((vT - tail) / max(0.001, head - tail), 0.0, 1.0);
      float body = smoothstep(0.0, 0.45, vR) * (1.0 - smoothstep(0.97, 1.0, vR));
      float core = smoothstep(0.6, 0.88, vR) * (1.0 - smoothstep(0.95, 1.0, vR));
      vec3 c = mix(uCol * 1.25, vec3(1.0), core * 0.85 * al);
      float a = body * pow(al, 0.5) * uA * (0.55 + 0.45 * vR); gl_FragColor = vec4(c * a * 1.3, a); }`;
  const arcGeo = (r0, r1, arc, n = 30) => {
    const pos = [], aT = [], aR = [], idx = [];
    for (let i = 0; i <= n; i++) { const a = -arc / 2 + arc * i / n; for (let k = 0; k < 2; k++) { const r = k ? r1 : r0; pos.push(Math.cos(a) * r, 0, Math.sin(a) * r); aT.push(i / n); aR.push(k); } if (i) { const b = (i - 1) * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('aT', new T.Float32BufferAttribute(aT, 1)); g.setAttribute('aR', new T.Float32BufferAttribute(aR, 1)); g.setIndex(idx); return g;
  };
  const starTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 2, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 16; i++) { const a = i * PI / 8, r = i % 2 ? 10 : 62; g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } g.closePath(); g.fill(); return new T.CanvasTexture(c); })();
  const ringTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 30, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.75, 'rgba(255,255,255,0.35)'); gr.addColorStop(0.92, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); })();
  const V = G.vfx3 = {
    add(o) { const W = G.game.world; if (!W || !W.r3 || !on()) return false; W.r3.S.add(o.obj); W.r3.vfx.push(o); return true; },
    slash(x, y, ang, range, arc, color, dur, width, follow, o = {}) {
      const full = arc >= TAU - 0.01, thin = o.kind === 'thrust', r1 = range * (thin ? 1.02 : 1.04), r0 = thin ? range * 0.15 : range * Math.max(0.12, 1 - (width || 0.5) * (o.heavy ? 1.35 : 1.15));
      const geo = thin ? arcGeo(r0, r1, Math.max(0.12, arc), 2) : arcGeo(r0, r1, full ? TAU : arc, full ? 48 : 30);
      const mat = new T.ShaderMaterial({ uniforms: { uCol: { value: lin(color.startsWith('rgba') ? '#ffffff' : color) }, uP: { value: 0 }, uA: { value: 1 }, uLen: { value: full ? 0.9 : 0.85 } }, vertexShader: SLASH_V, fragmentShader: SLASH_F, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide });
      const m = new T.Mesh(geo, mat), grp = new T.Group(); grp.add(m);
      if (thin) { m.rotation.y = PI / 2; m.scale.set(1, 1, 1); }
      const dir = o.dir || 1, tilt = full ? 0.12 : (o.heavy ? 0.42 : 0.3) * dir;
      m.rotation.x = tilt; if (dir < 0 && !full) m.scale.z = -1;
      const D = dur || 0.2;
      return V.add({ obj: grp, t: 0, dur: D * 1.5, follow, x, y, ang, mat, geo, kind: 'slash', h: o.heavy ? 30 : 26, thin, upd(k) { mat.uniforms.uP.value = thin ? 1.85 * Math.min(1, k * 2.2) : Math.min(1.9, k * 2.6); mat.uniforms.uA.value = 1 - Math.max(0, (k - 0.55) / 0.45); if (thin) mat.uniforms.uLen.value = 1.2; grp.scale.setScalar(1 + k * 0.08); } });
    },
    star(x, y, z, color, size = 1) {
      const mat = new T.SpriteMaterial({ map: starTex, color: lin(color), transparent: true, depthWrite: false, blending: T.AdditiveBlending, rotation: Math.random() * TAU });
      const s = new T.Sprite(mat); s.position.set(x, z, y);
      return V.add({ obj: s, t: 0, dur: 0.16, mat, kind: 'star', upd(k) { const sc = 64 * size * (0.4 + G.outBack(Math.min(1, k * 2.5)) * 0.9); s.scale.set(sc, sc, 1); mat.opacity = 1 - k; } });
    },
    ring(x, y, r0, r1, color, dur) {
      const mat = new T.MeshBasicMaterial({ map: ringTex, color: lin(color), transparent: true, depthWrite: false, blending: T.AdditiveBlending });
      const m = new T.Mesh(new T.PlaneGeometry(2, 2), mat); m.rotation.x = -PI / 2; m.position.set(x, 4, y);
      return V.add({ obj: m, t: 0, dur, mat, geo: m.geometry, kind: 'ring', upd(k) { const r = G.lerp(r0, r1, G.outCubic(k)); m.scale.set(r, r, 1); mat.opacity = (1 - k) * 0.9; } });
    },
    update(W, dt) {
      const L = W.r3 && W.r3.vfx; if (!L) return;
      for (const o of L) {
        o.t += dt; const k = Math.min(1, o.t / o.dur);
        if (o.kind === 'slash') { const f = o.follow; const x = f ? f.x : o.x, y = f ? f.y : o.y; o.obj.position.set(x, o.h + ((f && f.z) || 0), y); o.obj.rotation.y = -o.ang; }
        o.upd(k);
      }
      W.r3.vfx = L.filter(o => { if (o.t >= o.dur) { W.r3.S.remove(o.obj); if (o.geo) o.geo.dispose(); o.mat.dispose(); return false; } return true; });
    },
  };
  // 예전 2D 효과를 3D로 바꿔 그림 (3D가 안 되면 2D 그대로)
  const FX = G.fx, oslash = FX.slash, oimpact = FX.impact, oring = FX.ring;
  FX.slash = function (x, y, ang, range, arc, color = '#fff', dur = 0.18, width = 0.45, follow = null, o = {}) {
    if (on() && V.slash(x, y, ang, range, arc, color, dur, width, follow, o)) return;
    return oslash.call(this, x, y, ang, range, arc, color, dur, width, follow, o);
  };
  FX.impact = function (x, y, z, color = '#fff', size = 1) { if (on()) V.star(x, y, z || 24, color, size); return oimpact.call(this, x, y, z, color, size); };
  FX.ring = function (x, y, r0, r1, color = '#fff', dur = 0.35, w = 6) { if (on() && w >= 6 && r1 > 60) V.ring(x, y, r0, r1, color, dur); return oring.call(this, x, y, r0, r1, color, dur, w); };

  // 매 프레임: 효과 갱신 + 플레이어 젤리(공격 · 대시)
  R3.render = function (W) {
    if (W.r3) V.update(W, Math.min(0.05, (W.time - (W._vt ?? W.time)) || 1 / 60));
    W._vt = W.time;
    return opose.call(this, W);
  };

  // ═════ 6. 카메라 조금 더 가까이 · 화면 마무리 밝게
  const WP = G.World.prototype, oz = WP.zoom;
  WP.zoom = function () { return on() ? (G.settings.zoom || 1) * 1.1 * (1 + G.fx.zoomPunch) : oz.call(this); };
})();
