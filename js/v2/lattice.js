'use strict';
// ───────── v2 교회 지도: 마름모 격자(4×4) 위의 방들 ─────────
// 교회 하나 = 큰 마름모. 아래 꼭짓점(입구)에서 출발해 위 꼭짓점(보스)까지 7개의 방을 지나감.
// 방을 정리하면 왼쪽 위 문(↖) · 오른쪽 위 문(↗) 중 하나로 다음 방. 지도에서 어떤 방이 기다리는지 미리 보고 길을 정함.
// 방 종류: 전투 · 강한 적 성소 · 상인 · 로뎀나무 쉼터 · 브살렐의 공방 · 보물 창고 · 보스
// (축복 카드 고르기 · 문 보상 고르기 · 열쇠 · 성물은 없어짐)
(() => {
  const WP = G.World.prototype, N = 4;
  G.NODE = {
    start: { name: '입구', icon: 'door', col: '#e8dcc0', world: 'fight', desc: '첫 전투' },
    fight: { name: '전투', icon: 'swords', col: '#ff9a7a', world: 'fight', desc: '장비 · 골드 · 경험치' },
    elite: { name: '강한 적', icon: 'skull', col: '#ff4a5a', world: 'elite', desc: '정예 · 좋은 장비' },
    mini: { name: '중간 보스', icon: 'skull', col: '#ff6a3a', world: 'fight', reward: 'mini', desc: '중간 보스 · 좋은 장비' },
    shrine: { name: '연무장', icon: 'swords', col: '#a3dbcd', world: 'elite', desc: '정예 전투 · 희귀 이상 장비' },
    shop: { name: '상인', icon: 'shop', col: '#ffd34d', world: 'shop', desc: '장비 · 물약' },
    spring: { name: '로뎀나무 쉼터', icon: 'tree', col: '#7be3a5', world: 'fight', reward: 'juniper', desc: '회복 · 최대 체력' },
    forge: { name: '브살렐의 공방', icon: 'hammer', col: '#ffb070', world: 'fight', reward: 'forge', desc: '장비 하나 강화' },
    vault: { name: '보물 창고', icon: 'chest', col: '#c08cff', world: 'fight', reward: 'vault', desc: '보물 상자' },
    boss: { name: '보스', icon: 'crown', col: '#ff5a3a', world: 'boss', desc: '이기는 자의 약속' },
  };
  for (const [k, v] of Object.entries(G.NODE)) G.REWARD_ICON['n_' + k] = [v.icon, v.col, v.name];
  G.SECRET_CHANCE = 0;

  // ── 지도 만들기
  G.makeLattice = (stage, tier) => {
    const T = Array.from({ length: N }, () => Array(N).fill('fight'));
    const band = d => { const o = []; for (let i = 0; i < N; i++) { const j = d - i; if (j >= 0 && j < N) o.push([i, j]); } return o; };
    const fill = (d, list) => { G.shuffle(list); band(d).forEach((c, k) => { T[c[0]][c[1]] = list[k]; }); };
    const late = tier >= 1;
    fill(1, ['fight', late && G.chance(0.5) ? 'elite' : 'fight']);
    fill(2, ['fight', 'shrine', G.pick(['spring', 'vault', 'fight'])]);
    fill(3, ['fight', late ? 'mini' : 'elite', 'shop', G.pick(['forge', 'vault', 'fight'])]);
    fill(4, ['fight', 'shrine', G.pick(['elite', 'forge', 'vault'])]);
    fill(5, [G.pick(['spring', 'shop']), G.pick(['fight', 'elite'])]);
    T[0][0] = 'start'; T[N - 1][N - 1] = 'boss';
    return { stage: stage.id, T, cur: [0, 0], seen: ['0,0'], done: [] };
  };
  const lat = () => G.game.run && G.game.run.lat;
  const idxOf = (i, j) => i * N + j, ijOf = k => [Math.floor(k / N), k % N];
  G.latNode = k => { const L = lat(); if (!L) return null; const [i, j] = ijOf(k); return L.T[i] && L.T[i][j]; };
  const exitsOf = (i, j) => { const e = []; if (i === N - 1 && j === N - 1) return ['top']; if (i < N - 1) e.push('nw'); if (j < N - 1) e.push('ne'); return e; };

  // 방 생성기에 문 자리 알려 주기
  const oml = G.makeLayout;
  G.makeLayout = W => { W.exits = G._exits || null; return oml(W); };

  // ── 교회 들어가기
  const gm = G.game;
  gm.startStage = function (id) {
    const st = G.STAGE[id];
    this.run.lat = G.makeLattice(st, this.run.cleared.length);
    const go = () => this.enter(st, 0, 'start');
    if (G.settings.story) { go(); G.story.letter(st); } else go();
    this.mapHintT = 1;
  };
  const oen = gm.enter;
  gm.enter = function (stage, idx, reward) {
    let L = this.run.lat;
    if (stage && (!L || L.stage !== stage.id)) { L = this.run.lat = G.makeLattice(stage, this.run.cleared.length); idx = 0; }
    G._exits = null;
    if (L && stage) {
      const [i, j] = ijOf(idx), type = L.T[i][j], M = G.NODE[type];
      G.ROOMS = Array.from({ length: N * N }, (_, k) => { const [a, b] = ijOf(k); return G.NODE[L.T[a][b]].world; });
      reward = M.reward || type; G._exits = exitsOf(i, j); L.cur = [i, j];
      if (!L.seen.includes(i + ',' + j)) L.seen.push(i + ',' + j);
    }
    const P = this.player; if (P) { P.act = null; P.chg = null; P.focus = null; P.ci = 0; P.z = 0; }
    const r = oen.call(this, stage, idx, reward);
    G._exits = null;
    const W = this.world;
    if (W && L) { W.node = L.T[ijOf(idx)[0]][ijOf(idx)[1]]; W.nodeIdx = idx; if (W.node === 'start' || W.node === 'fight' || W.node === 'elite' || W.node === 'shrine') W.reward = 'card'; if (W.node === 'start' && W.waves) W.waves = W.waves.map(n => Math.max(2, n - (W.tier ? 1 : 2))); }
    return r;
  };
  const oer = gm.enterRoom;
  gm.enterRoom = function (reward) {
    const W = this.world;
    if (typeof reward === 'number') { G.sfx('door'); return this.enter(W.stage, reward, null); }
    if (reward === 'exit' && this.run && this.run.lat) { G.sfx('door'); return this.stageClear(); }
    return oer.call(this, reward); // 쉼터의 '여정의 문' 등
  };
  const osc = gm.stageClear;
  gm.stageClear = function () { this.run.lat = null; return osc.call(this); };

  // ── 문: 정리하면 ↖ ↗ 문이 열림 (문 위 표식 = 그 방의 종류)
  const mkDoor = (s, reward, to) => ({ x: s.x, y: s.y, key: s.key, rot: s.rot, nx: s.nx, ny: s.ny, reward, to, open: true, openT: 0 });
  WP.layDoors = function () {
    this.state = (this.type === 'shop' || this.type === 'event') ? this.type : 'doors';
    const S = this.lay.slots, L = lat();
    if (this.type === 'boss' || !L) { if (S.top) this.doors.push(mkDoor(S.top, 'exit')); else if (S.nw) this.doors.push(mkDoor(S.nw, 'exit')); return; }
    const [i, j] = L.cur;
    if (S.nw && i < N - 1) this.doors.push(mkDoor(S.nw, 'n_' + L.T[i + 1][j], idxOf(i + 1, j)));
    if (S.ne && j < N - 1) this.doors.push(mkDoor(S.ne, 'n_' + L.T[i][j + 1], idxOf(i, j + 1)));
    if (S.top && !this.doors.length) { const nx = i < N - 1 ? idxOf(i + 1, j) : idxOf(i, j + 1); this.doors.push(mkDoor(S.top, 'n_' + G.latNode(nx), nx)); }
    if (!L.done.includes(i + ',' + j)) L.done.push(i + ',' + j);
    G.sfx('door');
  };
  WP.checkDoors = function () {
    const P = this.player;
    for (const d of this.doors) if (d.open && Math.hypot(P.x - d.x, P.y - d.y) < P.r + (d.key === 'top' ? 34 : 26)) { this.g.enterRoom(typeof d.to === 'number' ? d.to : d.reward); return true; }
    return false;
  };

  // ── 방 보상 (카드 대신: 방 종류에 따라)
  // 보상 구슬 없이 바로 (약속만 구슬로)
  const onr = WP.nextReward;
  WP.nextReward = function () {
    const k = this.rewardQueue[0];
    if (!k || k === 'promise') return onr.call(this);
    this.rewardQueue.shift();
    const P = this.player, b = this.run.build, at = this.snapIn ? this.snapIn({ x: G.lerp(P.x, this.w / 2, 0.4), y: G.lerp(P.y, this.h / 2, 0.4) }, 40) : { x: this.w / 2, y: this.h / 2 };
    if (k === 'card') this.roomLoot();
    else if (k === 'relic') this.giveRelic(null, at.x, at.y);
    else if (k === 'gold') { for (let i = 0; i < 10; i++) this.dropGold(at.x, at.y, Math.round(3 + this.tier * 1.5)); G.sfx('coin'); }
    else if (k === 'item') this.dropItem(at.x, at.y + 30, G.makeItem({ tier: this.tier + 1, cls: b.cls, rar: G.wpick(['rare', 'epic', 'legend'], r => ({ rare: 60, epic: 30, legend: 10 })[r]) }));
    else if (k === 'heal') for (let i = 0; i < 3; i++) this.pickups.push({ kind: 'heart', x: at.x + (i - 1) * 40, y: at.y, t: 0 });
    this.later(0.35, () => this.nextReward());
  };
  // 문 열기 (예전 '특별한 방으로 바꾸기' 없이)
  WP.spawnDoors = function () {
    if (this.lay) this.layDoors(); else return;
    for (const d of this.doors) { if (d.locked) continue; d.openT = 0; G.fx.dust(d.x + (d.nx || 0) * 14, (d.y || 0) + (d.ny ?? 1) * 14, 10); }
    if (this.doors.length) { G.sfx('gate'); G.fx.shake(4); }
  };
  WP.roomLoot = function () {
    const b = this.run.build, P = this.player, cx = this.lay ? this.lay.cx : this.w / 2, cy = this.lay ? this.lay.cy : this.h / 2;
    const elite = this.type === 'elite' || this.miniRoom, boss = this.type === 'boss';
    const sp = this.snapIn ? (p => this.snapIn(p, 40)) : (p => p);
    const at = sp({ x: G.lerp(P.x, cx, 0.5), y: G.lerp(P.y, cy, 0.5) });
    const n = boss ? 10 : elite ? 9 : 6; for (let i = 0; i < n; i++) this.dropGold(at.x, at.y, Math.round(2 + this.tier * 1.2));
    if (elite && !this.miniRoom) this.dropItem(at.x - 50, at.y + 20, G.makeItem({ tier: this.tier + 1, cls: b.cls, rar: G.wpick(['rare', 'epic', 'legend'], r => ({ rare: 55, epic: 35, legend: 10 })[r]) }));
    else if (!boss && G.chance(0.16)) this.dropItem(at.x - 50, at.y + 20, G.makeItem({ tier: this.tier, cls: b.cls }));
    if (G.chance(0.12)) this.pickups.push(sp({ kind: 'heart', x: at.x, y: at.y + 50, t: 0 }));
    G.sfx('loot'); G.fx.burstRays(at.x, at.y, 20, '#ffe08a', 12, 160, 0.5);
  };

  // ── 카드 · 성물 · 열쇠 정리
  gm.offerCards = function (done) { G.ui.gracePick(done); };
  WP.giveRelic = function (_, x, y) {
    this.dropItem(x, y, G.makeItem({ tier: this.tier + 1, cls: this.run.build.cls, rar: 'rare' }));
  };
  WP.dropKey = function () {};
  const originalShop = G.rollShop;
  G.rollShop = (build, tier) => originalShop(build, tier).filter(item => !['key', 'relic', 'reroll', 'scroll'].includes(item.kind));
  // ═════ 지도 화면 (M / 터치 지도 버튼)
  const pos = (i, j) => ({ x: (j - i) * 78, y: -(i + j) * 56 });
  G.latticeHTML = (L, big = true) => {
    const s = big ? 1 : 0.6, cur = L.cur, nexts = [];
    if (cur) { const [i, j] = cur; if (L.done.includes(i + ',' + j) || true) { if (i < N - 1) nexts.push((i + 1) + ',' + j); if (j < N - 1) nexts.push(i + ',' + (j + 1)); } }
    let lines = '', nodes = '';
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const p = pos(i, j);
      for (const [a, b] of [[i + 1, j], [i, j + 1]]) if (a < N && b < N) { const q = pos(a, b), on = L.seen.includes(i + ',' + j) && L.seen.includes(a + ',' + b); lines += `<line x1="${p.x}" y1="${p.y}" x2="${q.x}" y2="${q.y}" class="${on ? 'on' : ''}"/>`; }
      const t = L.T[i][j], M = G.NODE[t], key = i + ',' + j, isCur = cur && cur[0] === i && cur[1] === j;
      const cls = [isCur ? 'cur' : '', L.seen.includes(key) ? 'seen' : '', nexts.includes(key) ? 'next' : ''].join(' ');
      nodes += `<div class="ln ${cls}" style="left:${p.x}px;top:${p.y}px;--c:${M.col}"><div class="lnd">${G.iconImg(M.icon)}</div>${big ? `<span>${M.name}</span>` : ''}</div>`;
    }
    return `<div class="latmap" style="--s:${s}"><svg viewBox="-260 -380 520 420" width="520" height="420">${lines}</svg><div class="lnodes">${nodes}</div></div>`;
  };
  G.ui.latMap = function (onClose) {
    const g = G.game, L = g.run && g.run.lat; if (!L) return onClose && onClose();
    g.mode = 'menu'; const st = G.STAGE[L.stage];
    const legend = ['fight', 'elite', 'shrine', 'shop', 'spring', 'forge', 'vault', 'boss'].map(k => `<span class="lg" style="--c:${G.NODE[k].col}">${G.iconImg(G.NODE[k].icon)}${G.NODE[k].name}<small>${G.NODE[k].desc}</small></span>`).join('');
    this.show(`<div class="screen latscreen"><h2>${st.name}${st.special ? '' : ' 교회'} — 순례길</h2><div class="sub">아래 입구에서 위의 보스까지. 방을 정리하면 <b>↖ 왼쪽 위</b> 또는 <b>↗ 오른쪽 위</b> 문으로 갑니다</div>
      <div class="latwrap">${G.latticeHTML(L)}<div class="legend">${legend}</div></div><button class="btn primary" data-nav data-act="ok">계속 (M)</button></div>`, { ok: () => { g.resume(); if (onClose) onClose(); } }, () => { g.resume(); if (onClose) onClose(); });
  };
  // M 키 / 패드 Back 길게 대신 Select
  const ofr = gm.frame;
  gm.frame = function (ts) {
    const I = G.input;
    if (this.mode === 'play' && this.world && this.run && this.run.lat && (I.hit('KeyM') || (G.touch && G.touch.hit && G.touch.hit('map')))) { G.sfx('ui'); G.ui.latMap(); }
    else if (this.mode === 'menu' && I.hit('KeyM') && G.ui.open && document.querySelector('.latscreen')) { this.resume(); }
    return ofr.call(this, ts);
  };
})();
