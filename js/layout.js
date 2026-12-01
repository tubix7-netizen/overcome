'use strict';
// ───────── v1.1: 하데스식 마름모 방 · 무작위 지형 생성 ─────────
// 카메라는 그대로, 방 자체를 45° 돌린 격자(u, v)로 만든다.
//  - 왼쪽 꼭짓점 (0,0) · 위 꼭짓점 (A,0) · 오른쪽 꼭짓점 (A,B) · 아래 꼭짓점 (0,B)
//  - 뒤쪽 두 변(북서 v=0, 북동 u=A)은 벽, 앞쪽 두 변(남서 u=0, 남동 v=B)은 낭떠러지
//  - 칸: 0 낭떠러지 · 1 바닥 · 2 돌덩이 · 3 벽 · 4 문 자리
(() => {
  const SQ = Math.SQRT2, TAU = Math.PI * 2;
  const C = 84, K = C / SQ, M = 70;
  const VOID = 0, FLOOR = 1, BLOCK = 2, WALL = 3, NICHE = 4;
  G.CELL = { VOID, FLOOR, BLOCK, WALL, NICHE, C, K, M };
  const R = (a, b) => G.randi(a, b);

  class Lay {
    constructor(A, B) { this.A = A; this.B = B; this.g = new Uint8Array(A * B).fill(FLOOR); this.w = this.h = Math.round((A + B) * K + 2 * M); this.pillars = []; this.prot = new Set(); this.kind = 'open'; }
    xy(u, v) { return { x: M + (u + v) * K, y: M + this.A * K + (v - u) * K }; }
    uv(x, y) { const dx = x - M, dy = y - M - this.A * K; return { u: (dx - dy) / (2 * K), v: (dx + dy) / (2 * K) }; }
    get(i, j) { if (j < 0 || i >= this.A) return WALL; if (i < 0 || j >= this.B) return VOID; return this.g[i * this.B + j]; }
    set(i, j, t) { if (i >= 0 && j >= 0 && i < this.A && j < this.B && !this.prot.has(i * this.B + j)) this.g[i * this.B + j] = t; }
    force(i, j, t) { if (i >= 0 && j >= 0 && i < this.A && j < this.B) this.g[i * this.B + j] = t; }
    at(x, y) { const p = this.uv(x, y); return this.get(Math.floor(p.u), Math.floor(p.v)); }
    center(i, j) { return this.xy(i + 0.5, j + 0.5); }
    rect(i0, j0, i1, j1, t) { for (let i = i0; i < i1; i++) for (let j = j0; j < j1; j++) this.set(i, j, t); }
    protect(i0, j0, i1, j1) { for (let i = i0; i < i1; i++) for (let j = j0; j < j1; j++) if (i >= 0 && j >= 0 && i < this.A && j < this.B) { this.prot.add(i * this.B + j); this.g[i * this.B + j] = FLOOR; } }
    count(t = FLOOR) { let n = 0; for (const q of this.g) if (q === t) n++; return n; }
    // 방 가운데 (화면 기준)
    get cx() { return this.w / 2; } get cy() { return this.h / 2; }
  }
  G.Lay = Lay;

  // ── 문 자리
  function slotTop(L) { const p = L.xy(L.A - 1, 1), f = L.xy(L.A - 0.66, 0.66); return { key: 'top', x: p.x, y: p.y, fx: f.x, fy: f.y, rot: 0, nx: 0, ny: 1 }; }
  function slotNW(L, i) { const p = L.xy(i, 0); return { key: 'nw' + i, x: p.x, y: p.y, fx: p.x, fy: p.y, rot: Math.PI / 4, nx: 1 / SQ, ny: 1 / SQ, i, side: 'nw' }; }
  function slotNE(L, j) { const p = L.xy(L.A, j); return { key: 'ne' + j, x: p.x, y: p.y, fx: p.x, fy: p.y, rot: -Math.PI / 4, nx: -1 / SQ, ny: 1 / SQ, j, side: 'ne' }; }

  // ── 무작위 지형 규칙
  const SHAPES = { open: 3, chasm: 2, ring: 2, islands: 2, cross: 2, lshape: 2, pillars: 2, split: 1, garden: 2 };
  function carve(L, kind) {
    const A = L.A, B = L.B;
    const cutCorner = (side, k) => side ? L.rect(A - k, B - k, A, B, VOID) : L.rect(0, 0, k, k, VOID);
    if (G.chance(0.45)) cutCorner(0, R(2, 3)); if (G.chance(0.45)) cutCorner(1, R(2, 3));
    // 앞쪽 가장자리 홈
    for (let n = R(0, 2); n > 0; n--) { const d = R(1, 2), len = R(2, 3); if (G.chance(0.5)) { const j0 = R(2, B - 7); L.rect(0, j0, d, j0 + len, VOID); } else { const i0 = R(4, A - 4); L.rect(i0, B - d, i0 + len, B, VOID); } }
    if (kind === 'chasm' || kind === 'split') {
      const alongU = G.chance(0.5), a = alongU ? R(Math.floor(A * 0.35), Math.floor(A * 0.55)) : R(Math.floor(B * 0.4), Math.floor(B * 0.6)), wd = kind === 'split' ? 2 : R(1, 2);
      if (alongU) L.rect(a, 0, a + wd, B, VOID); else L.rect(0, a, A, a + wd, VOID);
      const n = kind === 'split' ? 1 : R(1, 2), span = alongU ? B : A;
      for (let k = 0; k < n; k++) { const b0 = R(2, span - 4); if (alongU) for (let i = a; i < a + wd; i++) { L.force(i, b0, FLOOR); L.force(i, b0 + 1, FLOOR); } else for (let j = a; j < a + wd; j++) { L.force(b0, j, FLOOR); L.force(b0 + 1, j, FLOOR); } }
    }
    if (kind === 'ring') {
      const i0 = R(3, 4), j0 = R(3, 4), i1 = A - R(3, 4), j1 = B - R(3, 4);
      L.rect(i0, j0, i1, j1, VOID); L.rect(i0 + 1, j0 + 1, i1 - 1, j1 - 1, FLOOR);
      const mi = Math.floor((i0 + i1) / 2), mj = Math.floor((j0 + j1) / 2), br = G.shuffle([[i0, mj], [i1 - 1, mj], [mi, j0], [mi, j1 - 1]]).slice(0, R(2, 4));
      for (const [i, j] of br) { L.force(i, j, FLOOR); if (i === i0 || i === i1 - 1) L.force(i, j + 1, FLOOR); else L.force(i + 1, j, FLOOR); }
    }
    if (kind === 'islands' || kind === 'garden') for (let n = R(3, 6); n > 0; n--) { const w = R(1, kind === 'garden' ? 2 : 3), h = R(1, 2), i = R(2, A - 4), j = R(2, B - 4); L.rect(i, j, i + w, j + h, kind === 'garden' ? BLOCK : VOID); }
    if (kind === 'cross') { const k = Math.round(Math.min(A, B) * G.rand(0.3, 0.38)); cutCorner(0, k); cutCorner(1, k); }
    if (kind === 'lshape') cutCorner(G.chance(0.5) ? 1 : 0, Math.round(Math.min(A, B) * G.rand(0.42, 0.5)));
    if (kind === 'open') for (let n = R(1, 2); n > 0; n--) { const i = R(3, A - 5), j = R(3, B - 5); L.rect(i, j, i + R(1, 2), j + R(1, 2), VOID); }
    // 돌덩이
    for (let n = R(kind === 'pillars' ? 0 : 1, kind === 'garden' ? 2 : 4); n > 0; n--) { const i = R(2, A - 3), j = R(2, B - 3), s = G.pick([[1, 1], [1, 2], [2, 1], [2, 2]]); L.rect(i, j, i + s[0], j + s[1], BLOCK); }
  }
  // 시작 칸에서 닿는 곳만 남김
  function flood(L, si, sj) {
    const A = L.A, B = L.B, seen = new Uint8Array(A * B), q = [[si, sj]]; seen[si * B + sj] = 1;
    while (q.length) { const [i, j] = q.pop(); for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= A || b >= B || seen[a * B + b] || L.get(a, b) !== FLOOR) continue; seen[a * B + b] = 1; q.push([a, b]); } }
    return seen;
  }

  function gen(W, plain) {
    const T = W.type, fight = T === 'fight' || T === 'elite';
    let A, B;
    if (T === 'hub') A = B = 12; else if (T === 'shop' || T === 'event') A = B = W.eventKind === 'secret' ? 9 : 11; else if (T === 'boss') A = B = 15;
    else { A = R(12, 16); B = R(12, 16); if (A + B > 29) B = 29 - A; }
    const L = new Lay(A, B);
    const next = G.ROOMS[W.roomIdx + 1], ex = W.exits; // v2: 교회 지도에서 정한 출구 (['nw','ne'] / ['top'])
    const single = ex ? ex.length === 1 && ex[0] === 'top' : T === 'hub' || T === 'boss' || W.miniRoom || next === 'shop' || next === 'boss' || W.gauntletRoom;
    L.single = single;
    // 문 자리 · 보호 구역
    L.slots = {}; L.use = [];
    if (single) { L.force(A - 1, 0, NICHE); L.slots.top = slotTop(L); L.use.push('top'); L.protect(A - 3, 0, A - 1, 3); L.protect(A - 1, 1, A, 3); L.force(A - 1, 0, NICHE); }
    else {
      const id = R(Math.ceil(A * 0.5), A - 3), jd = R(3, Math.floor(B * 0.5));
      if (!ex || ex.includes('nw')) { L.slots.nw = slotNW(L, id); L.use.push('nw'); L.protect(id - 2, 0, id + 2, 3); }
      if (!ex || ex.includes('ne')) { L.slots.ne = slotNE(L, jd); L.use.push('ne'); L.protect(A - 3, jd - 2, A, jd + 2); }
    }
    // 비밀의 문 자리 (전투 방에서만, 문 생길 때 드러남)
    if (fight && !W.trial && G.chance(G.SECRET_CHANCE || 0.3)) {
      const nwUsed = L.slots.nw ? L.slots.nw.i : A - 1, neUsed = L.slots.ne ? L.slots.ne.j : 0;
      const opts = [];
      for (let i = 3; i <= A - 3; i++) if (Math.abs(i - nwUsed) >= 4) opts.push(['nw', i]);
      for (let j = 3; j <= B - 3; j++) if (Math.abs(j - neUsed) >= 4) opts.push(['ne', j]);
      if (opts.length) { const [s, n] = G.pick(opts); L.slots.sec = s === 'nw' ? slotNW(L, n) : slotNE(L, n); L.slots.sec.key = 'sec'; L.slots.sec.secret = true; if (s === 'nw') L.protect(n - 1, 0, n + 1, 2); else L.protect(A - 2, n - 1, A, n + 1); }
    }
    // 시작 자리 (아래 꼭짓점 근처)
    L.protect(0, B - 4, 4, B);
    L.start = L.xy(1.7, B - 1.7);
    if (T === 'hub') L.start = { x: L.cx, y: L.cy + 560 };
    // 지형
    if (fight && !plain) { L.kind = G.wpick(Object.keys(SHAPES), k => SHAPES[k]); carve(L, L.kind); }
    else if (T === 'boss') { L.rect(0, 0, 3, 3, VOID); L.rect(A - 3, B - 3, A, B, VOID); }
    // 닿지 않는 바닥 → 낭떠러지, 혼자 뜬 돌덩이 → 낭떠러지
    const seen = flood(L, 1, B - 2);
    for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) { const t = L.get(i, j); if (t === FLOOR && !seen[i * B + j]) L.force(i, j, VOID); }
    for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) if (L.get(i, j) === BLOCK && ![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => L.get(i + a, j + b) === FLOOR)) L.force(i, j, VOID);
    // 문 앞이 닿는지
    const reach = (i, j) => i >= 0 && j >= 0 && i < A && j < B && L.get(i, j) === FLOOR;
    for (const k of Object.keys(L.slots)) { const s = L.slots[k]; const ok = s.key === 'top' ? reach(A - 2, 0) || reach(A - 1, 1) : s.side === 'nw' ? reach(s.i - 1, 0) && reach(s.i, 0) : reach(A - 1, s.j - 1) && reach(A - 1, s.j); if (!ok) return null; }
    if (fight && L.count(FLOOR) < A * B * 0.5) return null;
    // 둥근 기둥
    const P = L.pillars, open = (i, j) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (L.get(i + a, j + b) !== FLOOR || L.prot.has((i + a) * B + j + b)) return false; return true; };
    if (T === 'hub') for (const [dx, dy] of [[-470, -110], [470, -110], [-470, 110], [470, 110]]) P.push({ x: L.cx + dx, y: L.cy + dy, r: 26, h: 120, broken: false });
    if (T === 'boss') for (const [u, v] of [[4.5, 4.5], [A - 4.5, B - 4.5], [A - 4.5, 4.5], [4.5, B - 4.5]]) { const p = L.xy(u, v); P.push({ x: p.x, y: p.y, r: 32, h: 120, broken: false }); }
    else if (T === 'shop' || T === 'event') { if (W.eventKind !== 'secret') for (const [u, v] of [[A / 2, 1.6], [A - 1.6, B / 2]]) { const p = L.xy(u, v); P.push({ x: p.x, y: p.y, r: 28, h: 120, broken: false }); } }
    else if (fight) {
      if (L.kind === 'pillars') { for (let i = 2; i < A - 2; i += 3) for (let j = 2; j < B - 2; j += 3) if (open(i, j) && G.chance(0.8)) { const p = L.center(i, j); P.push({ x: p.x, y: p.y, r: 28, h: G.rand(100, 130), broken: G.chance(0.25) }); } }
      else for (let n = R(0, 3), tries = 0; n > 0 && tries < 60; tries++) { const i = R(2, A - 3), j = R(2, B - 3); if (!open(i, j) || P.some(p => Math.hypot(p.x - L.center(i, j).x, p.y - L.center(i, j).y) < 300)) continue; const p = L.center(i, j); P.push({ x: p.x, y: p.y, r: 30, h: G.rand(100, 130), broken: G.chance(0.3) }); n--; }
    }
    return L;
  }
  G.makeLayout = W => { for (let t = 0; t < 40; t++) { const L = gen(W, t >= 30); if (L) return L; } return gen(W, true); };

  // ═════ 세계에 붙이기
  const WP = G.World.prototype;
  // 가장 가까운 바닥 칸
  function nearestFloor(L, u, v) {
    let best = null, bd = 1e9; const ci = Math.floor(u), cj = Math.floor(v);
    for (let rad = 0; rad < Math.max(L.A, L.B) && !best; rad++) {
      for (let i = ci - rad; i <= ci + rad; i++) for (let j = cj - rad; j <= cj + rad; j++) {
        if (Math.max(Math.abs(i - ci), Math.abs(j - cj)) !== rad || L.get(i, j) !== FLOOR) continue;
        const d = Math.hypot(u - G.clamp(u, i, i + 1), v - G.clamp(v, j, j + 1)); if (d < bd) { bd = d; best = { i, j, d }; }
      }
    }
    return best;
  }
  WP.collide = function (o) {
    const L = this.lay;
    if (!L) { o.x = G.clamp(o.x, o.r, this.w - o.r); o.y = G.clamp(o.y, o.r, this.h - o.r); }
    else {
      const rr = Math.min(0.48, o.r / C); let p = L.uv(o.x, o.y), u = p.u, v = p.v;
      if (L.get(Math.floor(u), Math.floor(v)) !== FLOOR) { const nf = nearestFloor(L, u, v); if (nf) { u = G.clamp(u, nf.i + rr, nf.i + 1 - rr); v = G.clamp(v, nf.j + rr, nf.j + 1 - rr); } }
      for (let pass = 0; pass < 2; pass++) {
        const i0 = Math.floor(u - rr), i1 = Math.floor(u + rr), j0 = Math.floor(v - rr), j1 = Math.floor(v + rr);
        for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
          if (L.get(i, j) === FLOOR) continue;
          const qx = G.clamp(u, i, i + 1), qy = G.clamp(v, j, j + 1), dx = u - qx, dy = v - qy, d = Math.hypot(dx, dy);
          if (d >= rr || d < 1e-6) continue;
          u = qx + dx / d * rr; v = qy + dy / d * rr;
        }
      }
      const q = L.xy(u, v); o.x = q.x; o.y = q.y;
    }
    for (const p of this.pillars) {
      const dx = o.x - p.x, dy = o.y - p.y, d = Math.hypot(dx, dy), m = p.r + o.r;
      if (d < m && d > 0.01) { o.x = p.x + dx / d * m; o.y = p.y + dy / d * m; }
    }
  };
  WP.floorAt = function (x, y) { return !this.lay || this.lay.at(x, y) === FLOOR; };
  WP.solidAt = function (x, y) { if (!this.lay) return false; const t = this.lay.at(x, y); return t === BLOCK || t === WALL || t === NICHE; };
  WP.walkable = function (x, y, pad = 0) { if (!this.lay) return x > pad && y > pad && x < this.w - pad && y < this.h - pad; const L = this.lay; return L.at(x, y) === FLOOR && (!pad || (L.at(x + pad, y) === FLOOR && L.at(x - pad, y) === FLOOR && L.at(x, y + pad) === FLOOR && L.at(x, y - pad) === FLOOR)) && !this.inPillar(x, y, pad); };
  WP.randPoint = function (pad = 40, test) {
    const L = this.lay;
    for (let t = 0; t < 120; t++) {
      const p = L ? L.xy(G.rand(0.3, L.A - 0.3), G.rand(0.3, L.B - 0.3)) : { x: G.rand(pad, this.w - pad), y: G.rand(pad, this.h - pad) };
      if (this.walkable(p.x, p.y, pad) && (!test || test(p.x, p.y))) return p;
    }
    return { x: this.w / 2, y: this.h / 2 };
  };
  WP.snapIn = function (o, pad = 30) {
    if (!this.lay || this.walkable(o.x, o.y, pad)) return o;
    const cx = this.w / 2, cy = this.h / 2;
    for (let k = 1; k <= 20; k++) { const x = G.lerp(o.x, cx, k / 20), y = G.lerp(o.y, cy, k / 20); if (this.walkable(x, y, pad)) { o.x = x; o.y = y; return o; } }
    const p = this.randPoint(pad); o.x = p.x; o.y = p.y; return o;
  };
  WP.spawnPoint = function (minD = 260) {
    const P = this.player;
    for (let i = 0; i < 60; i++) { const p = this.randPoint(40); if (Math.hypot(p.x - P.x, p.y - P.y) > minD) return p; }
    return this.randPoint(40);
  };
  WP.makePillars = function () { if (this.lay) { for (const p of this.lay.pillars) this.pillars.push(Object.assign({}, p)); } };

  // 문 자리 목록 (3D 문틀 · 닫힌 문)
  WP.slotList = function () { const L = this.lay; return L.use.map(k => L.slots[k]).concat(L.slots.sec ? [L.slots.sec] : []); };
  WP.sealedSlots = function () { return this.lay.use.map(k => this.lay.slots[k].key); };
  WP.doorSlots = function () { return []; };
  WP.sealedDoorXs = function () { return []; };
  const mkDoor = (s, reward) => ({ x: s.x, y: s.y, key: s.key, rot: s.rot, nx: s.nx, ny: s.ny, reward, open: true });
  WP.layDoors = function () {
    this.state = (this.type === 'shop' || this.type === 'event') ? this.type : 'doors';
    const next = G.ROOMS[this.roomIdx + 1], S = this.lay.slots;
    if (this.type === 'boss') { this.doors.push(mkDoor(S.top, 'exit')); return; }
    if (S.top && !S.nw) this.doors.push(mkDoor(S.top, next === 'shop' || next === 'boss' ? next : 'card'));
    else {
      const opts = G.shuffle(['card', 'gold', 'heal', 'item', 'key'].concat(this.tier < 2 ? ['card'] : []).concat(next === 'fight' ? ['altar'] : []));
      const a = opts[0], b2 = opts.find(o => o !== a);
      this.doors.push(mkDoor(S.nw, a), mkDoor(S.ne, b2));
    }
    if (S.sec && !this.secretShown) { this.secretShown = true; const d = mkDoor(S.sec, 'secret'); d.open = false; d.locked = true; this.doors.push(d); this.later(0.9, () => { G.fx.dust(d.x + d.nx * 20, d.y + d.ny * 20, 16); G.fx.shake(5); G.sfx('gate'); G.ui.toast('<b>비밀의 문</b>이 드러났다 — 열쇠로 열 수 있습니다'); }); }
    G.sfx('door');
  };
  // 문 들어가기 (가까이 걸어가면)
  WP.checkDoors = function () {
    const P = this.player;
    for (const d of this.doors) if (d.open && Math.hypot(P.x - d.x, P.y - d.y) < P.r + (d.key === 'top' ? 34 : 26)) { this.g.enterRoom(d.reward); return true; }
    return false;
  };

  // ── 적 길찾기: 플레이어까지의 거리 지도 (0.3초마다)
  WP.updateFlow = function () {
    const L = this.lay; if (!L) return;
    const A = L.A, B = L.B, d = this.flow || (this.flow = new Int16Array(A * B)); d.fill(-1);
    const p = L.uv(this.player.x, this.player.y), si = G.clamp(Math.floor(p.u), 0, A - 1), sj = G.clamp(Math.floor(p.v), 0, B - 1);
    const q = [si * B + sj]; d[si * B + sj] = 0;
    for (let h = 0; h < q.length; h++) {
      const c = q[h], i = (c / B) | 0, j = c % B;
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const ni = i + a, nj = j + b; if (ni < 0 || nj < 0 || ni >= A || nj >= B || L.get(ni, nj) !== FLOOR || d[ni * B + nj] >= 0) continue;
        if (a && b && (L.get(i + a, j) !== FLOOR || L.get(i, j + b) !== FLOOR)) continue;
        d[ni * B + nj] = d[c] + 1; q.push(ni * B + nj);
      }
    }
  };
  WP.steer = function (e, a) {
    const L = this.lay, P = this.player, toP = Math.abs(G.angDiff(a, G.ang(e, P))) < 1.3;
    if (toP && this.flow) {
      const p = L.uv(e.x, e.y), i = Math.floor(p.u), j = Math.floor(p.v), B = L.B, cur = i >= 0 && j >= 0 && i < L.A && j < B ? this.flow[i * B + j] : -1;
      let best = null, bd = cur < 0 ? 1e9 : cur;
      for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const ni = i + x, nj = j + y; if (ni < 0 || nj < 0 || ni >= L.A || nj >= B) continue; const v = this.flow[ni * B + nj];
        if (v >= 0 && v < bd) { bd = v; best = L.center(ni, nj); }
      }
      if (best) return Math.atan2(best.y - e.y, best.x - e.x);
    }
    for (const da of [0.7, -0.7, 1.4, -1.4, 2.1, -2.1]) { const b = a + da * (e.strafe || 1), ahead = e.r + 30; if (this.walkable(e.x + Math.cos(b) * ahead, e.y + Math.sin(b) * ahead, e.r * 0.5)) return b; }
    return a;
  };
  const EP = G.Enemy.prototype, omt = EP.moveTo;
  // 두 점 사이가 바닥으로 이어져 있는지 (낭떠러지·돌덩이·기둥 확인)
  WP.los = function (a, b) {
    const d = Math.hypot(b.x - a.x, b.y - a.y), n = Math.ceil(d / 36);
    for (let k = 1; k < n; k++) { const x = G.lerp(a.x, b.x, k / n), y = G.lerp(a.y, b.y, k / n); if (!this.floorAt(x, y) || this.inPillar(x, y, 6)) return false; }
    return true;
  };
  EP.moveTo = function (a, sp, dt) {
    const W = G.game.world;
    if (W && W.lay && !this.isBoss && sp < 600) {
      const P = W.player, toP = Math.abs(G.angDiff(a, Math.atan2(P.y - this.y, P.x - this.x))) < 0.6;
      if (toP) { if (this._losT === undefined || W.time - this._losT > 0.25 || W.time < this._losT) { this._losT = W.time; this._los = W.los(this, P); } if (!this._los) a = W.steer(this, a); }
      else { const ahead = this.r + 26; if (!W.walkable(this.x + Math.cos(a) * ahead, this.y + Math.sin(a) * ahead, this.r * 0.5)) a = W.steer(this, a); }
    }
    return omt.call(this, a, sp, dt);
  };
  const oupd = WP.update;
  WP.update = function (dt) {
    if (this.lay && (!this._flowT || this.time - this._flowT > 0.3)) { this._flowT = this.time; this.updateFlow(); }
    return oupd.call(this, dt);
  };
  // 떨어뜨린 물건은 바닥 위로
  for (const fn of ['dropItem', 'giveRelic']) { const o = WP[fn]; WP[fn] = function (...a) { const r = o.apply(this, a), p = this.pickups[this.pickups.length - 1]; if (p) this.snapIn(p, 26); return r; }; }
  const onr = WP.nextReward; WP.nextReward = function () { const n = this.pickups.length, r = onr.call(this); for (const p of this.pickups.slice(n)) this.snapIn(p, 40); return r; };

  // ═════ 열쇠 · 비밀의 방
  G.SECRET_CHANCE = 0.3;
  G.REWARD_ICON.secret = ['key', '#ffd34d', '비밀의 방'];
  WP.dropKey = function (x, y) { const p = { kind: 'key', x, y, t: 0 }; this.pickups.push(p); this.snapIn(p, 26); G.sfx('loot'); G.fx.pillar(p.x, p.y, '#ffd34d', 0.7, 40, 420); };
  const oup = WP.updatePickups;
  WP.updatePickups = function (dt) {
    const P = this.player, b = this.run.build;
    for (const p of this.pickups) if (p.kind === 'key' && p.t > 0.4 && Math.hypot(P.x - p.x, P.y - p.y) < 36) {
      p.got = true; b.keys = (b.keys || 0) + 1; G.sfx('pick'); G.fx.burstRays(P.x, P.y, 30, '#ffd34d', 12, 160, 0.5);
      G.fx.text(P.x, P.y - 80, '열쇠 +1', '#ffd34d', 22, true, { icon: 'key' });
    }
    return oup.call(this, dt);
  };
  const okl = WP.kill;
  WP.kill = function (e) {
    const was = !e.dead; okl.call(this, e);
    if (!was || e.dummy) return;
    if (e.elite && !e.isBoss && G.chance(0.2)) this.dropKey(e.x, e.y);
  };
  const obd = WP.onBossDead;
  WP.onBossDead = function (b) { const r = obd.call(this, b); if (b && b.def && b.def.mini && !b.keyDropped) { b.keyDropped = true; this.dropKey(b.x - 40, b.y + 30); } return r; };
  const ohp = WP.hitProps;
  if (ohp) WP.hitProps = function (f) { const R = this.room, before = R ? R.decor.filter(p => !p.broken) : []; const r = ohp.call(this, f); if (R) for (const p of before) if (p.broken && G.chance(0.03)) this.dropKey(p.x, p.y); return r; };
  // 잠긴 문 열기 (상호작용)
  const oun = WP.updateNear;
  WP.updateNear = function (c) {
    const P = this.player, b = this.run.build, lock = this.doors.find(d => d.locked && Math.hypot(P.x - d.x, P.y - d.y) < 130);
    if (lock && !this.enemies.some(e => e.alive && !e.dummy)) {
      const ks = b.keys || 0;
      this.near = 'lock'; this.nearLabel = ks ? `열쇠로 비밀의 문 열기 (열쇠 ${ks})` : '잠겨 있다 — 열쇠가 필요합니다'; this.nearShort = ks ? '열기' : '잠김'; this.nearIcon = 'key'; this.interactObj = lock;
      if (c && c.interact) {
        if (!ks) { G.sfx('deny'); G.fx.text(P.x, P.y - 70, '열쇠가 없다', '#ddd', 16); }
        else { b.keys--; lock.locked = false; lock.open = true; lock.openT = 0; G.sfx('gate'); G.fx.shake(5); G.fx.burstRays(lock.x, lock.y, 40, '#ffd34d', 16, 240, 0.7); G.ui.toast('비밀의 문이 열렸다'); }
      }
      return;
    }
    return oun.call(this, c);
  };
  const oent = G.game.enterRoom;
  G.game.enterRoom = function (reward) {
    if (reward === 'secret') { const W = this.world; G.sfx('door'); this.run.stats.secrets = (this.run.stats.secrets || 0) + 1; return this.enter(W.stage, W.roomIdx, 'secret'); }
    return oent.call(this, reward);
  };
  // 비밀의 방 차리기
  const oie = G.isEventReward; G.isEventReward = k => k === 'secret' || oie(k);
  const ose = WP.setupSpecial;
  WP.setupSpecial = function () {
    ose.call(this);
    if (this.eventKind !== 'secret') return;
    const cx = this.w / 2, cy = this.h / 2, b = this.run.build;
    this.secretRoom = { opened: 0 };
    const T3 = [['wood', 0, '#a8743f'], ['silver', 0, '#c9d3dc'], ['gold', 0, '#ffcf3f']];
    this.chests = T3.map(([tier, cost, col], i) => ({ x: cx + (i - 1) * 190, y: cy - 60 + Math.abs(i - 1) * 50, tier, cost, col, state: 'closed', openT: 0, free: true }));
    this.props3.push({ kind: 'dais', x: cx, y: cy - 40, r: 150, col: '#ffd34d' });
    this.later(0.6, () => { G.ui.toast('<b>비밀의 방</b> — 보물 상자를 모두 열 수 있습니다'); for (let i = 0; i < 14; i++) this.dropGold(cx + G.rand(-200, 200), cy + G.rand(-60, 120), 2 + this.tier); });
  };
  const ooc = WP.openChest;
  WP.openChest = function (ch) {
    if (!ch.free) return ooc.call(this, ch);
    const b = this.run.build; ch.state = 'open'; ch.openT = 0;
    G.fx.burstRays(ch.x, ch.y, 30, ch.col, 14, 200, 0.6); G.fx.pillar(ch.x, ch.y, ch.col, 0.7, 60, 500); G.sfx('loot'); G.fx.shake(4);
    const rar = { wood: 'rare', silver: G.chance(0.5) ? 'rare' : 'epic', gold: G.chance(0.6) ? 'epic' : 'legend' }[ch.tier];
    this.later(0.35, () => {
      this.dropItem(ch.x, ch.y + 70, G.makeItem({ tier: this.tier + 1, cls: b.cls, rar }));
      for (let i = 0; i < 5; i++) this.dropGold(ch.x, ch.y + 30, 3 + this.tier);
      if (ch.tier === 'gold') this.giveRelic(G.randomRelic(), ch.x + 60, ch.y + 80);
      if (ch.tier === 'wood' && G.chance(0.5)) this.dropKey(ch.x - 50, ch.y + 60);
    });
  };
  // 상점에서 열쇠
  const ors = G.rollShop;
  G.rollShop = function (b, tier) { const list = ors(b, tier); if (G.chance(0.45)) list.push({ kind: 'key', icon: '🗝️', name: '오래된 열쇠', desc: '비밀의 문을 여는 열쇠', price: 40 + tier * 4 }); return list; };
})();
// 열쇠 그리기
(() => {
  const odp = G.drawPickup;
  G.drawPickup = (ctx, p, t) => {
    if (p.kind !== 'key') return odp(ctx, p, t);
    const bob = Math.sin(t * 3 + p.x * 0.05) * 4;
    G.shadow(ctx, p.x, p.y, 10, 0.35); G.glow(ctx, p.x, p.y - 28 + bob, 36, '#ffd34d', 0.55); G.drawIcon(ctx, 'key', p.x, p.y - 28 + bob, 30);
  };
})();
