'use strict';
// ───────── v2 마지막 장: 바벨론 · 영계 · 두 가지 엔딩 ─────────
// 두아디라: 여자 이세벨 (계 2:20)
// 바벨론: ① 큰 음녀(강한 중간 보스) → ② 열 뿔 = 열 왕 (계 17:12) → ③ 여덟째 왕 (계 17:11)
// 영계: ① 범죄한 네 천사 → ② 큰 붉은 용 → (모습이 바뀜) 옛 뱀 → (진리 난이도만) 죄의 근원
// 엔딩: 옛 뱀까지 = 용은 결박되었으나 곡과 마곡이 남고, 아직 죄가 남았다
//       진리에서 죄의 근원까지 = 새 하늘과 새 땅 (진 엔딩)
(() => {
  const ST = G.STAGE, WP = G.World.prototype, EP = G.Enemy.prototype, BP = G.Boss.prototype, PAT = G.PATTERNS, TAU = Math.PI * 2;
  const MB = (id, name, title, verse, shape, c, a, hat, hp, r, spd, patterns, minion, quote, x = {}) => (G.MINIS[id] = Object.assign({ id, name, title, verse, shape, c, a, hat, hp, r, spd, patterns, minion, quote, mini: true }, x));

  // ═════ 두아디라
  Object.assign(ST.thyatira.boss, { name: '여자 이세벨', title: '자칭 선지자라 하는 여자 (계 2:20)' });
  ST.thyatira.bossTitle = '여자 이세벨';

  // ═════ 바벨론
  const whore = MB('babWhore', '큰 음녀', '많은 물 위에 앉은 자 (계 17:1)', '계 17:1', 'queen', '#a4243b', '#ffd700', 'crown', 1500, 58, 125, ['spiral', 'gold', 'charm', 'rain', 'summon', 'aimed'], 0, '나는 여왕으로 앉은 자, 결코 애통하지 않으리라!');
  const horns = Array.from({ length: 10 }, (_, i) => MB('babHorn' + i, `열 뿔 · ${['첫째', '둘째', '셋째', '넷째', '다섯째', '여섯째', '일곱째', '여덟째', '아홉째', '열째'][i]} 왕`, '한동안 짐승과 함께 권세를 받는 열 왕 (계 17:12)', '계 17:12', 'king', G.mix('#8a1a2a', '#ffd700', i / 18), '#ffd700', 'crown', 170, 30, 135, i % 2 ? ['aimed', 'charge'] : ['charge', 'ring'], 0, i ? '' : '우리가 한뜻이 되어 우리의 능력과 권세를 짐승에게 주리라!'));
  const eighth = MB('babEighth', '여덟째 왕', '전에 있었다가 지금 없어진 짐승 (계 17:11)', '계 17:11', 'horned', '#5a0a1a', '#ff5a3a', 'horns', 1800, 60, 130, ['charge', 'slam', 'lines', 'ring', 'summon', 'venom'], 2, '나는 일곱 중에 속한 자요, 여덟째 왕이라.');
  Object.assign(ST.babylon, {
    finalStage: true, bossTitle: '큰 성 바벨론', gauntSub: '큰 성 바벨론 — 보스 스테이지',
    gauntlet: [
      { label: '큰 음녀', minis: ['babWhore'] },
      { label: '열 뿔 — 열 왕', minis: horns.map(h => h.id) },
      { label: '여덟째 왕', minis: ['babEighth'] },
    ],
  });
  ST.babylon.bosses = [whore, ...horns, eighth]; ST.babylon.boss = eighth;

  // ═════ 영계
  const angels = ['첫째', '둘째', '셋째', '넷째'].map((n, i) => MB('heaAngel' + i, `범죄한 천사 · ${n}`, '큰 강 유브라데에 결박되었던 네 천사 (계 9:14)', '벧후 2:4', 'horned', ['#3a3a5a', '#4a2a3a', '#2a3a4a', '#3a2a4a'][i], ['#c8d0ff', '#ff9a8a', '#9ad0ff', '#d0a8ff'][i], 'horns', 520, 44, 125, [['lines', 'aimed', 'ring'], ['charge', 'slam', 'aimed'], ['rain', 'spiral', 'aimed'], ['cage', 'ring', 'summon']][i], 0, i ? '' : '그 년 월 일 시에 이르러… 이제 우리가 풀려났다!'));
  const dragon = MB('heaDragon', '큰 붉은 용', '일곱 머리와 열 뿔 (계 12:3)', '계 12:3', 'dragon', '#d62828', '#ffd166', 'horns', 1700, 64, 115, ['spiral', 'rain', 'charge', 'ring', 'summon', 'lines'], 1, '하늘에서 쫓겨났으나… 아직 끝나지 않았다!', { next: 'serpent' });
  G.FINAL_FORMS = {
    serpent: { id: 'serpent', name: '옛 뱀', title: '마귀요 사탄이라 하는 자 (계 20:2)', verse: '계 20:2', shape: 'dragon', c: '#2a5a3a', a: '#b8ff6a', hat: 'horns', hp: 1500, r: 62, spd: 140, patterns: ['coil', 'venom', 'deceive', 'charge', 'aimed'], minion: 1, mini: true,
      line: ['옛 뱀', '나는 처음부터 꾀는 자였다… 너도 넘어지리라!'], next: W => W.run.diff === 'truth' ? 'root' : null },
    root: { id: 'root', name: '죄의 근원', title: '불법의 비밀 (살후 2:7)', verse: '살후 2:7', shape: 'shadow', c: '#1a0a24', a: '#c070ff', hat: 'none', hp: 1700, r: 46, spd: 150, patterns: ['abyss', 'sinrain', 'eclipse', 'mirror', 'venom'], minion: 2, mini: true,
      line: ['죄의 근원', '용이 결박되어도 나는 남는다. 네 안에도… 처음부터.'] },
  };
  Object.assign(ST.heaven, {
    finalStage: true, bossTitle: '하늘의 전쟁', gauntSub: '영계 — 마지막 보스 스테이지',
    gauntlet: [
      { label: '범죄한 네 천사', minis: angels.map(a => a.id) },
      { label: '큰 붉은 용', minis: ['heaDragon'] },
    ],
  });
  ST.heaven.bosses = [...angels, dragon]; ST.heaven.boss = dragon;
  Object.assign(G.BOSS_TALK.babylon, { defeat: '나는… 멸망으로 들어가는구나… (계 17:11)' });
  Object.assign(G.BOSS_TALK.heaven, { intro: [{ who: 'boss', text: '우리는 큰 강 유브라데에 결박되었던 자들… 이제 풀려났다! (계 9:14)' }, { who: 'hero', text: '어린 양의 피와 증언하는 말씀으로 이긴다. (계 12:11)' }, { who: 'voice', text: '나는 알파와 오메가요, 처음과 마지막이라. (계 22:13)' }] });

  // 보스 스테이지 첫 대사는 첫 파도의 보스가
  const osb = WP.spawnBosses;
  WP.spawnBosses = function () { const r = osb.call(this); if (this.gaunt && (this.stage.id === 'babylon' || this.stage.id === 'heaven')) this.gaunt.speaker = G.MINIS[this.stage.gauntlet[0].minis[0]]; return r; };
  // 보스가 여럿이면 둥글게 둘러 세움
  const ogw = WP.gauntWave;
  WP.gauntWave = function () {
    const r = ogw.call(this), L = this.bosses || [];
    if (L.length > 3) { const cx = this.lay ? this.lay.cx : this.w / 2, cy = this.lay ? this.lay.cy : this.h / 2, P = this.player, a0 = Math.atan2(cy - P.y, cx - P.x); L.forEach((b, i) => { const a = a0 + (i / L.length - 0.5) * Math.PI * 1.3, d = L.length > 6 ? 330 : 260; b.x = cx + Math.cos(a) * d; b.y = cy + Math.sin(a) * d * 0.8; if (this.snapIn) this.snapIn(b, b.r); b.rest = 1.6 + i * 0.35; }); }
    return r;
  };

  // ═════ 모습이 바뀌는 보스 (큰 붉은 용 → 옛 뱀 → 죄의 근원)
  const ohurt = EP.hurt;
  EP.hurt = function (d, W, o = {}) {
    if (this.isBoss && this.morph) return; // 변하는 동안 무적
    if (this.isBoss && this.def && this.def.next && !this.dead && this.hp - d <= 0) {
      const nx = typeof this.def.next === 'function' ? this.def.next(W) : this.def.next;
      if (nx && G.FINAL_FORMS[nx]) { this.hp = 1; this.flash = 0.1; return this.beginMorph(W, G.FINAL_FORMS[nx]); }
    }
    return ohurt.call(this, d, W, o);
  };
  BP.beginMorph = function (W, nd) {
    this.morph = { t: 0, dur: 2.6, nd }; this.gen = null; this.dashing = null; this.jump = null; this.windup = 0; W.clearEnemyShots(); W.tele = W.tele.filter(t => t.friendly);
    G.fx.flash('#ffffff', 0.5); G.fx.shake(16); G.sfx('boss'); W.hitstop = 0.3; W.slowmo = 1.2; G.fx.punch(0.1);
    G.fx.text(this.x, this.y - this.r * 3, `${this.def.name}…`, this.def.a, 30, true);
  };
  const oup = BP.update;
  BP.update = function (dt, W) {
    const M = this.morph;
    if (!M) return oup.call(this, dt, W);
    this.statusTick(dt, W); M.t += dt; this.anim += dt; this.z = Math.sin(Math.min(1, M.t / M.dur) * Math.PI) * 60;
    if (G.chance(dt * 30)) G.fx.spark(this.x + G.rand(-this.r, this.r), this.y, M.nd.a, 2, 200, 0.7, 4, { z: G.rand(10, 120), g: -120 });
    if (M.t > M.dur * 0.5 && !M.mid) { M.mid = true; G.fx.flash(M.nd.a, 0.35); G.fx.burstRays(this.x, this.y, 60, M.nd.a, 18, 360, 0.8); G.fx.pillar(this.x, this.y, M.nd.a, 1.2, 160, 900); G.sfx('boom'); G.fx.shake(14); }
    if (M.t >= M.dur) {
      const nd = M.nd, mul = this.maxHp / (this.def.hp || 1), smul = this.spd / Math.max(1, this.def.spd || nd.spd); this.morph = null; this.z = 0;
      this.def = nd; this.r = nd.r; this.spd = nd.spd * smul; this.maxHp = Math.round(nd.hp * mul); this.hp = this.maxHp; this.hpLag = 1;
      this.phase2 = false; this._p2 = false; this.queue = []; this.rest = 1.2; this.name = nd.name;
      const X = W.r3; if (X && X.rigs) { const rr = X.rigs.get(this); if (rr) { X.S.remove(rr.root); rr.dispose(); X.rigs.delete(this); } }
      W.say(nd.line[0], nd.line[1], nd.a); W.rageT = W.time;
      if (W.gaunt) { W.gaunt.bannerT = W.time; W.gaunt.names = [nd.name]; W.gaunt.title = nd.title; W.gaunt.label = nd.name; }
      G.save.codex('bosses', 'form_' + nd.id); G.fx.ring(this.x, this.y, 20, 360, nd.a, 0.7, 12); G.sfx('boss');
    }
  };
  // 죄의 근원을 이겨야 진 엔딩
  const obd = WP.onBossDead;
  WP.onBossDead = function (b) {
    if (b && b.def && b.def.id === 'root') { this.run.trueEnd = true; if (G.save.data) G.save.data.meta.trueEnd = 1; }
    return obd.call(this, b);
  };

  // ═════ 새 패턴
  const pw = b => (b.phase2 ? 1.3 : 1) * (b.extra ? 1.15 : 1);
  const pool = (W, b, x, y, col, dur = 3) => {
    W.task({ dur, every: 0.35, frame: () => { if (G.chance(0.4)) G.fx.spark(x + G.rand(-60, 60), y + G.rand(-40, 40), col, 1, 30, 0.6, 3, { z: 4, g: -60 }); }, tick: (W2) => { const P = W2.player; if (Math.hypot(P.x - x, P.y - y) < 72) P.hurt(b.dmg * 0.35, W2, x, y); } });
    W.decal('scorch', x, y, { r: 56 });
  };
  // 옛 뱀: 똬리 — 두 겹 나선 후 몸통 박치기
  PAT.coil = function* (b, W, P) {
    b.windup = 0.5; yield 0.5; b.windup = 0;
    const n = Math.round(22 * pw(b));
    for (let k = 0; k < n; k++) { const a = k * 0.45; W.ebullet(b, a, 230, b.dmg * 0.7, { color: '#b8ff6a' }); W.ebullet(b, Math.PI - a, 230, b.dmg * 0.7, { color: '#6affb0' }); if (k % 4 === 0) G.sfx('magic'); yield 0.065; }
    const a = G.ang(b, P); W.telegraph({ shape: 'line', x: b.x, y: b.y, ang: a, len: 560, w: b.r * 1.6, dur: 0.65, owner: b });
    b.windup = 0.65; yield 0.65; b.windup = 0; b.dashing = { a, t: 0.5, sp: 1050 }; yield 0.55;
  };
  // 독: 발밑에 독 웅덩이
  PAT.venom = function* (b, W, P) {
    b.windup = 0.4; yield 0.4; b.windup = 0;
    const n = Math.round(4 * pw(b)), col = b.def.id === 'root' ? '#c070ff' : '#9aff6a';
    for (let i = 0; i < n; i++) {
      const x = P.x + G.rand(-150, 150), y = P.y + G.rand(-110, 110);
      W.telegraph({ shape: 'circle', x, y, r: 78, dur: 0.85, onDone: () => { W.hitPlayerCircle(x, y, 78, b.dmg, { x, y }); G.fx.spark(x, y, col, 14, 240, 0.5, 4, { z: 10 }); G.fx.ring(x, y, 10, 78, col, 0.3, 6); pool(W, b, x, y, col); G.sfx('fire'); } });
      yield 0.14;
    }
    yield 0.9;
  };
  // 꾐: 사라졌다가 다른 곳에서 나타나며 거짓 선지자들을 부름 (계 12:9 온 천하를 꾀는 자)
  PAT.deceive = function* (b, W, P) {
    b.windup = 0.4; yield 0.4; b.windup = 0;
    G.fx.dust(b.x, b.y, 18); G.fx.spark(b.x, b.y, b.def.a, 20, 260, 0.6, 4, { z: 40 }); b.fade = 0.9; yield 0.4;
    const p = W.randPoint ? W.randPoint(60, (x, y) => Math.hypot(x - P.x, y - P.y) > 300) : { x: W.w / 2, y: W.h / 3 }; b.x = p.x; b.y = p.y; b.fade = 0;
    G.fx.pillar(b.x, b.y, b.def.a, 0.7, 90, 700); G.sfx('summon');
    for (let i = 0; i < (b.phase2 ? 3 : 2); i++) { const q = W.spawnPoint ? W.spawnPoint(220) : { x: b.x, y: b.y }; W.spawnMob(G.pick(W.stage.mobs), q.x, q.y); }
    const m = Math.round(12 * pw(b)); for (let i = 0; i < m; i++) W.ebullet(b, i * TAU / m, 260, b.dmg * 0.7, { color: b.def.a });
    yield 0.6;
  };
  // 죄의 근원: 끌어당기는 무저갱
  PAT.abyss = function* (b, W, P) {
    b.windup = 0.6; W.telegraph({ shape: 'circle', x: b.x, y: b.y, r: 140, dur: 0.6, owner: b, follow: b }); yield 0.6; b.windup = 0;
    W.pull = { x: b.x, y: b.y, f: 150 * pw(b) }; G.sfx('wind');
    for (let w = 0; w < 4; w++) { const n = Math.round(14 * pw(b)); for (let i = 0; i < n; i++) W.ebullet(b, i * TAU / n + w * 0.22, 210, b.dmg * 0.7, { color: '#c070ff' }); G.fx.ring(b.x, b.y, 200, 20, '#c070ff', 0.5, 6); yield 0.45; }
    W.hitPlayerCircle(b.x, b.y, 130, b.dmg * 1.3, b); G.fx.ring(b.x, b.y, 10, 130, '#e0b0ff', 0.4, 10); G.fx.shake(8);
    W.pull = null; yield 0.5;
  };
  // 죄의 비: 넓게 쏟아지는 어둠
  PAT.sinrain = function* (b, W, P) {
    b.windup = 0.5; yield 0.5; b.windup = 0;
    const n = Math.round(12 * pw(b));
    for (let i = 0; i < n; i++) {
      const p = i % 3 === 0 ? { x: P.x, y: P.y } : (W.randPoint ? W.randPoint(40) : { x: G.rand(100, W.w - 100), y: G.rand(100, W.h - 100) });
      W.telegraph({ shape: 'circle', x: p.x, y: p.y, r: 64, dur: 0.8, color: 'rgba(170,80,255,', onDone: () => { W.hitPlayerCircle(p.x, p.y, 64, b.dmg * 0.9, p); G.fx.pillar(p.x, p.y, '#a050ff', 0.35, 40, 700); G.fx.spark(p.x, p.y, '#d0a0ff', 8, 200, 0.4, 3, { z: 10 }); } });
      yield 0.09;
    }
    yield 1.0;
  };
  // 일식: 십자 광선이 돌아감
  PAT.eclipse = function* (b, W, P) {
    let a = G.ang(b, P);
    for (let k = 0; k < (b.phase2 ? 4 : 3); k++) {
      for (const d of [0, Math.PI / 2]) W.telegraph({ shape: 'line', x: b.x, y: b.y, ang: a + d, len: 900, w: 54, dur: 0.7, both: true, owner: b, color: 'rgba(170,80,255,' });
      b.windup = 0.7; yield 0.7; b.windup = 0;
      for (const d of [0, Math.PI / 2]) { W.hitPlayerLine(b.x, b.y, a + d, 900, 54, b.dmg, true); W.beam(b.x, b.y, a + d, 900, 46, '#b070ff', true); }
      G.fx.shake(6); G.sfx('beam'); a += Math.PI / 4 * (k % 2 ? -1 : 1); yield 0.35;
    }
  };

  // ═════ 엔딩 두 가지
  const S = G.STORY, N = text => ({ who: 'narr', text }), V = text => ({ who: 'voice', text });
  S.endingTrue = [{ paint: 'abyss', music: 'victory', lines: [N('죄의 근원이 무너지자, 사망과 음부도 불못에 던져졌다. (계 20:14)'), N('이것은 둘째 사망, 곧 불못이라. 그러나 이기는 자는 둘째 사망의 해를 받지 아니하리라. (계 2:11)')] }].concat(S.ending.slice(1));
  S.endingBound = [
    { paint: 'abyss', music: 'victory', lines: [
      N('큰 용, 곧 옛 뱀이 붙잡혀 무저갱에 결박되었다. (계 20:2-3)'),
      N('그러나 말씀은 말한다 — 그 후에는 반드시 잠깐 놓이리라. (계 20:3)')] },
    { paint: 'seals', lines: [
      N('땅의 사방 백성, 곡과 마곡이 아직 남아 있었다. 그 수가 바다의 모래 같았다. (계 20:8)'),
      N('그리고 그 성도의 마음 깊은 곳에도, 아직 죄가 남아 있었다.'),
      V('이기는 자는 이것들을 상속으로 받으리라. (계 21:7)'),
      N('싸움은 아직 끝나지 않았다 — 진리의 길에서 죄의 근원까지 이기라.')] },
  ];
  const ofin = G.game.finish;
  G.game.finish = function (win) {
    const keep = S.ending;
    if (win) S.ending = this.run && this.run.trueEnd ? S.endingTrue : S.endingBound;
    try { return ofin.call(this, win); } finally { S.ending = keep; }
  };
  const ores = G.ui.result;
  G.ui.result = function (win, reward) {
    const r = ores.call(this, win, reward), run = G.game.run;
    if (win && run && !run.trueEnd) {
      const h = document.querySelector('#ui h2.win'), p = document.querySelector('#ui p.end');
      if (h) h.textContent = '용은 결박되었으나';
      if (p) p.innerHTML = '곡과 마곡이 남아 있고, 아직 죄가 남아 있습니다. (계 20:7-8)<br><b>진리</b> 난이도에서 옛 뱀 너머의 <b>죄의 근원</b>을 이기면 진짜 결말을 볼 수 있습니다.';
    }
    return r;
  };
})();
