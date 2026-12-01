'use strict';
// ───────── v1.0 ① 중간 보스 스테이지(사데·빌라델비아·라오디게아) · 새 적 4종 · 중간 보스 방 · 원소 탄환 ─────────
(() => {
  const WP = G.World.prototype, EP = G.Enemy.prototype, ST = G.STAGE;
  const E = (t, name, c, a, hat) => ({ t, name, c, a, hat });

  // ═════ 1. 새 적 (건전·아이작식 행동)
  Object.assign(G.MOBS, {
    thief: { hp: 28, spd: 150, dmg: 15, r: 16, ai: 'thief', gold: 3, xp: 4 },     // 밤도둑: 어둠에 숨었다가 등 뒤에서 찌름 (계 3:3)
    shield: { hp: 78, spd: 78, dmg: 15, r: 22, ai: 'shield', gold: 4, xp: 6 },    // 방패병: 앞쪽 공격을 막음 → 옆·뒤를 노려야 함
    healer: { hp: 34, spd: 85, dmg: 8, r: 17, ai: 'healer', gold: 4, xp: 5 },     // 제사장: 다친 동료를 치유 → 먼저 처치
    warm: { hp: 36, spd: 85, dmg: 11, r: 17, ai: 'warm', gold: 4, xp: 5 },        // 미지근한 자: 불(화상) · 얼음(둔화)을 번갈아 (계 3:15)
  });
  ST.sardis.mobs.push(E('thief', '밤도둑', '#6a6a5c', '#2a2a24', 'hood'));
  ST.smyrna.mobs.push(E('shield', '옥문 파수병', '#8d99ae', '#2b2d42', 'helm'));
  ST.philadelphia.mobs.push(E('shield', '회당 문지기', '#9fb4c7', '#1d3557', 'helm'));
  ST.laodicea.mobs.push(E('warm', '미지근한 자', '#9fd8e6', '#e76f51', 'hood'));
  ST.pergamum.mobs.push(E('healer', '우상의 제사장', '#e0a458', '#7f4f24', 'mitre'));
  ST.thyatira.mobs.push(E('healer', '이세벨의 여사제', '#e0aaff', '#5a189a', 'mitre'));
  ST.babylon.mobs.push(E('healer', '바벨론의 복술가', '#e09f3e', '#540b0e', 'mitre'));
  ST.heaven.mobs.push(E('thief', '어둠의 영', '#3a3a5a', '#14163a', 'hood'));
  ST.inner.mobs.push(E('warm', '미지근한 마음', '#b8a1ff', '#e76f51', 'hood'));

  const AI = {
    thief(dt, W, P, d, a, sp) {
      if (this.state === 'move') {
        this.fade = Math.min(1, (this.fade || 0) + dt * 1.2);
        this.moveTo(d > 220 ? a : a + this.strafe * 1.2, sp * (d > 220 ? 1 : 0.7), dt);
        if (this.t <= 0 && d < 400 && this.fade > 0.8) { this.state = 'blink'; this.windup = 0.3; G.fx.spark(this.x, this.y, '#2a2a24', 10, 160, 0.4, 5, { z: 30, glow: false }); }
      } else if (this.state === 'blink' && this.windup <= 0) {
        const back = P.aim + Math.PI + G.rand(-0.5, 0.5);
        this.x = G.clamp(P.x + Math.cos(back) * 84, 40, W.w - 40); this.y = G.clamp(P.y + Math.sin(back) * 70, 40, W.h - 40);
        W.collide(this); this.fade = 0; this.face = this.atkAng = G.ang(this, P);
        this.state = 'stab'; this.windup = 0.45;
        W.telegraph({ shape: 'cone', x: this.x, y: this.y, ang: this.atkAng, len: this.r + 70, arc: 1.4, dur: 0.45, owner: this, follow: this });
        G.fx.spark(this.x, this.y, '#cfd8a0', 8, 140, 0.4, 3, { z: 30 }); G.fx.text(this.x, this.y - 60, '도둑같이!', '#d9ed92', 15);
      } else if (this.state === 'stab') {
        this.face = this.atkAng;
        if (this.windup <= 0) {
          W.hitPlayerCone(this.x, this.y, this.atkAng, this.r + 70, 1.4, this.dmg, this);
          G.fx.slash(this.x, this.y, this.atkAng, this.r + 60, 1.4, '#e8f0c0', 0.15, 0.4); this.strikeT = 0.2; G.sfx('slash');
          this.state = 'move'; this.t = G.rand(2.0, 2.8); this.stun = 0.45;
        }
      }
    },
    shield(dt, W, P, d, a, sp) {
      if (this.state !== 'bash') { const tr = 1.7 * dt; this.face += G.clamp(G.angDiff(this.face, a), -tr, tr); }
      if (this.state === 'move') {
        if (d > 110) this.moveTo(this.face, sp, dt);
        if (this.t <= 0 && d < 230 && Math.abs(G.angDiff(this.face, a)) < 0.5) {
          this.state = 'windup'; this.atkAng = this.face; this.windup = 0.6;
          W.telegraph({ shape: 'line', x: this.x, y: this.y, ang: this.atkAng, len: 230, w: this.r * 2.4, dur: 0.6, owner: this, follow: this });
        }
      } else if (this.state === 'windup' && this.windup <= 0) { this.state = 'bash'; this.dashT = 0.28; this.hitP = false; G.sfx('dash'); }
      else if (this.state === 'bash') {
        this.dashT -= dt; this.moveTo(this.atkAng, 720, dt);
        if (!this.hitP && d < this.r + P.r + 10) { this.hitP = true; P.hurt(this.dmg, W, this.x, this.y); G.fx.ring(this.x, this.y, 10, 60, '#e8eef4', 0.25, 5); }
        if (this.dashT <= 0) { this.state = 'move'; this.stun = 1.0; this.t = G.rand(1.6, 2.4); G.fx.dustRing(this.x, this.y, 22, 6); G.fx.text(this.x, this.y - 64, '빈틈!', '#ffe08a', 14); }
        W.hitPropsCircle(this.x, this.y, this.r);
      }
    },
    healer(dt, W, P, d, a, sp) {
      if (this.state === 'move') {
        this.moveTo(d < 300 ? a + Math.PI : d > 460 ? a : a + this.strafe * Math.PI / 2, sp * 0.8, dt); this.face = a;
        if (G.chance(dt * 0.3)) this.strafe *= -1;
        if (this.t <= 0) {
          const hurt = W.enemies.filter(o => o !== this && o.alive && !o.dummy && o.hp < o.maxHp * 0.85 && G.dist(o, this) < 440).sort((p, q) => p.hp / p.maxHp - q.hp / q.maxHp)[0];
          if (hurt) { this.state = 'heal'; this.healT = hurt; this.windup = 0.7; G.fx.ring(hurt.x, hurt.y, 8, hurt.r * 2.2, '#7CFC9A', 0.7, 4); }
          else if (d < 650) { this.state = 'cast'; this.windup = 0.55; }
          else this.t = 0.6;
        }
      } else if (this.state === 'heal') {
        if (this.healT) this.face = G.ang(this, this.healT);
        if (this.windup <= 0) {
          const h = this.healT;
          if (h && h.alive) {
            const v = h.maxHp * (h.isBoss ? 0.04 : 0.3); h.hp = Math.min(h.maxHp, h.hp + v);
            G.fx.pillar(h.x, h.y, '#7CFC9A', 0.5, 40, 300); G.fx.text(h.x, h.y - 70, '+' + Math.round(v), '#7CFC9A', 16);
            W.bolts.push({ x1: this.x, y1: this.y - this.r, x2: h.x, y2: h.y - h.r, t: 0.25, col: '#9dffb0' }); G.sfx('heal');
          }
          this.state = 'move'; this.t = G.rand(3.0, 3.8);
        }
      } else if (this.state === 'cast' && this.windup <= 0) {
        for (let i = -1; i <= 1; i++) W.ebullet(this, a + i * 0.22, 210, this.dmg, { homing: 0.8, life: 3 });
        G.sfx('magic'); this.state = 'move'; this.t = G.rand(2.2, 3.0);
      }
    },
    warm(dt, W, P, d, a, sp) {
      if (this.state === 'move') {
        this.moveTo(d < 260 ? a + Math.PI : d > 430 ? a : a + this.strafe * Math.PI / 2, sp * 0.8, dt); this.face = a;
        if (this.t <= 0 && d < 700) { this.hot = !this.hot; this.state = 'windup'; this.windup = 0.6; G.fx.ring(this.x, this.y, 6, 46, this.hot ? '#ff8a3a' : '#8fd8ff', 0.6, 4); }
      } else if (this.state === 'windup' && this.windup <= 0) {
        const hot = this.hot, n = this.elite ? 7 : 5;
        for (let i = 0; i < n; i++) W.ebullet(this, a + (i - (n - 1) / 2) * 0.2, hot ? 260 : 200, this.dmg, { fx: hot ? 'fire' : 'ice', color: hot ? '#ff8a3a' : '#8fd8ff', r: 9 });
        G.sfx('magic'); this.state = 'move'; this.t = G.rand(2.0, 2.6); this.strafe *= -1;
      }
    },
    dummy(dt, W) { this.kx = this.ky = 0; this.x = this.hx; this.y = this.hy; this.face = Math.PI / 2; if (this.hp < this.maxHp * 0.4) this.hp = this.maxHp; },
  };
  const oupd = EP.update;
  EP.update = function (dt, W) {
    const fn = AI[this.ai]; if (!fn || this.isBoss) return oupd.call(this, dt, W);
    this.statusTick(dt, W); if (this.dead) return;
    if (this.spawn > 0) { this.spawn -= dt; return; }
    this.x += this.kx * dt; this.y += this.ky * dt; const kd = Math.pow(0.002, dt); this.kx *= kd; this.ky *= kd;
    this.moving = false;
    if (this.stun > 0) { this.stun -= dt; if (this.ai === 'thief') this.fade = Math.max(0, (this.fade || 0) - dt * 3); W.collide(this); return; }
    const P = W.player, d = G.dist(this, P), a = G.ang(this, P), sp = this.spd * (this.slowT > 0 ? 0.5 : 1);
    this.t -= dt; if (this.windup > 0) this.windup -= dt;
    fn.call(this, dt, W, P, d, a, sp);
    W.collide(this);
  };
  // 방패: 정면 공격은 막힘 (빈틈일 때·옆·뒤는 그대로)
  const odd = WP.dealDamage;
  WP.dealDamage = function (e, base, o = {}) {
    if (e && e.ai === 'shield' && e.alive && !(e.stun > 0)) {
      const ang = o.ang ?? G.ang(this.player, e);
      if (Math.abs(G.angDiff(e.face, ang + Math.PI)) < 1.05) {
        base *= 0.12; o = { ...o, kb: (o.kb || 0) * 0.15, noCrit: true };
        if (!e._blkT || this.time - e._blkT > 0.35) { e._blkT = this.time; G.fx.spark(e.x + Math.cos(e.face) * 22, e.y + Math.sin(e.face) * 16, '#f0f4ff', 7, 240, 0.3, 3, { z: 32, shape: 'star' }); G.fx.text(e.x, e.y - 72, '막힘 — 옆이나 뒤를 노리세요', '#c9d3dc', 13); G.sfx('ui'); }
      }
    }
    if (e && e.ai === 'thief') e.fade = 0;
    return odd.call(this, e, base, o);
  };

  // ═════ 2. 원소 탄환 (불 = 화상, 얼음 = 둔화)
  const oeb = WP.ebullet;
  WP.ebullet = function (from, ang, spd, dmg, o) {
    if (from && from.def && from.def.bfx && !(o && o.fx)) o = Object.assign({}, o, { fx: from.def.bfx, color: (o && o.color) || (from.def.bfx === 'ice' ? '#8fd8ff' : '#ff8a3a') });
    return oeb.call(this, from, ang, spd, dmg, o);
  };
  WP.bulletFx = function (b) {
    const P = this.player;
    if (b.fx === 'fire') { if (!P.burnP) G.fx.text(P.x, P.y - 84, '화상!', '#ff9f43', 15); P.burnP = { t: 2.5, tick: 0.5, dps: 4 + this.tier * 1.2 }; }
    if (b.fx === 'ice') { if (!(P.chillT > 0)) G.fx.text(P.x, P.y - 84, '얼어붙음!', '#9fe0ff', 15); P.chillT = 1.3; G.fx.spark(P.x, P.y, '#cfefff', 10, 120, 0.5, 3, { z: 30 }); }
  };
  const opu = G.Player.prototype.update;
  G.Player.prototype.update = function (dt, W, c) {
    const B = this.burnP;
    if (B) { B.t -= dt; B.tick -= dt; if (B.tick <= 0) { B.tick = 0.5; if (this.hp > 1) { const v = Math.min(this.hp - 1, Math.round(B.dps * 0.5)); this.hp -= v; W.run.stats.taken += v; G.fx.text(this.x + G.rand(-12, 12), this.y - 58, '-' + v, '#ff9f43', 15); } G.fx.spark(this.x, this.y, '#ff8a3a', 4, 90, 0.45, 3, { z: 30, g: -120 }); } if (B.t <= 0) this.burnP = null; }
    if (this.chillT > 0) { this.chillT -= dt; this.slowT = Math.max(this.slowT, 0.05); if (G.chance(dt * 8)) G.fx.spark(this.x + G.rand(-12, 12), this.y, '#dff6ff', 1, 40, 0.5, 2.5, { z: G.rand(10, 50), g: 40 }); }
    return opu.call(this, dt, W, c);
  };

  // ═════ 3. 중간 보스 (보스보다 작고 약함 · 둘씩 나오기도 함)
  const M = (name, title, verse, shape, c, a, hat, hp, r, spd, patterns, minion, quote, x = {}) => Object.assign({ name, title, verse, shape, c, a, hat, hp, r, spd, patterns, minion, quote, mini: true }, x);
  G.MINIS = {
    // 사데 — 깨어 있으라
    sardisWatch: M('잠든 파수꾼장', '일깨어라', '계 3:2', 'prophet', '#5a5a4e', '#d9ed92', 'hood', 520, 40, 130, ['thief', 'slam', 'aimed'], 3, '…졸고 있었을 뿐이다. 도둑처럼 가 주마.'),
    sardisDead: M('죽은 행위의 거상', '살았다 하는 이름', '계 3:1', 'golem', '#9a9a88', '#d9ed92', 'none', 540, 46, 95, ['slam', 'ring', 'summon'], 0, '나는 살아 있다… 모두 그렇게 말하지.'),
    sardisSoil: M('더럽혀진 옷', '옷을 더럽힌 자들', '계 3:4', 'robe', '#6a6458', '#c8b88a', 'mitre', 460, 38, 120, ['spiral', 'aimed', 'rain'], 2, ''),
    // 빌라델비아 — 시험의 때
    philaCrown: M('면류관을 노리는 자', '네 면류관을 빼앗지 못하게', '계 3:11', 'prophet', '#34495e', '#ffe066', 'hood', 520, 40, 140, ['charge', 'thief', 'aimed'], 3, '네가 가진 것… 내가 가져가마!', { steal: true }),
    philaGate: M('닫힌 문의 문지기', '열린 문을 닫으려는 자', '계 3:8', 'robe', '#2c3e50', '#ffe066', 'mitre', 480, 40, 105, ['lines', 'cage', 'summon'], 3, '그 열린 문, 내가 닫아 주마!'),
    philaLiar: M('사단의 회 · 거짓말하는 자', '유대인이라 하나 아니요', '계 3:9', 'prophet', '#4a3e6a', '#ffd166', 'mitre', 460, 38, 120, ['spiral', 'aimed', 'ring'], 0, ''),
    // 라오디게아 — 미지근한 부요
    laoGold: M('황금 우상', '나는 부자라 부족한 것이 없다', '계 3:17', 'golem', '#e9c46a', '#fff3b0', 'crown', 560, 46, 95, ['gold', 'slam', 'ring'], 1, '금이 있는데 무엇이 더 필요하지?'),
    laoCold: M('차지도 않은 자', '네가 차든지', '계 3:15', 'prophet', '#3a6a8a', '#bfefff', 'hood', 470, 38, 120, ['ring', 'spiral', 'aimed'], 3, '차든지 뜨겁든지… 귀찮구나.', { bfx: 'ice' }),
    laoHot: M('뜨겁지도 않은 자', '뜨겁든지 하기를', '계 3:15', 'prophet', '#8a3a2a', '#ffb070', 'hood', 470, 38, 125, ['aimed', 'charge', 'spiral'], 2, '', { bfx: 'fire' }),
    // 다른 지역의 중간 보스 (문 표식 '강한 적')
    ephMini: M('거짓 사도의 우두머리', '자칭 사도라 하되', '계 2:2', 'prophet', '#6b3fa0', '#f5d76e', 'hood', 420, 38, 120, ['aimed', 'charge', 'summon'], 0, '우리도 사도다!'),
    smyMini: M('옥의 간수장', '열흘 동안 환난을', '계 2:10', 'horned', '#6c757d', '#9ad0ff', 'horns', 440, 40, 120, ['cage', 'slam', 'aimed'], 0, '열쇠는 내게 있다.'),
    perMini: M('우상 제물의 장수', '우상의 제물을 먹게 하고', '계 2:14', 'king', '#c97b63', '#ffd166', 'crown', 440, 40, 115, ['gold', 'charge', 'slam'], 1, '싸게 주지, 먹고 즐겨!'),
    thyMini: M('이세벨의 시녀장', '사탄의 깊은 것', '계 2:24', 'robe', '#9d4edd', '#ffd60a', 'crown', 430, 38, 120, ['charm', 'spiral', 'aimed'], 2, '마님의 말씀을 들어라~'),
    innMini: M('교만', '자기를 높이는 자', '잠 16:18', 'king', '#9b5de5', '#e0c8ff', 'crown', 520, 40, 125, ['charge', 'slam', 'ring'], 3, '나는 누구보다 낫다.'),
    babMini: M('바벨론 상인의 우두머리', '땅의 상인들', '계 18:11', 'king', '#e09f3e', '#ffd700', 'crown', 560, 42, 120, ['gold', 'aimed', 'summon'], 0, '사람의 영혼까지 팔지!'),
    heaMini: M('타락한 천사장', '자기 처소를 떠난 천사', '유 1:6', 'prophet', '#495057', '#ffe9a8', 'mitre', 600, 42, 125, ['lines', 'spiral', 'rain'], 0, '하늘의 자리를 되찾으리라.'),
  };
  G.MINI_ROOM = { ephesus: 'ephMini', smyrna: 'smyMini', pergamum: 'perMini', thyatira: 'thyMini', sardis: 'sardisWatch', philadelphia: 'philaCrown', laodicea: 'laoGold', inner: 'innMini', babylon: 'babMini', heaven: 'heaMini' };

  // ═════ 4. 사데 · 빌라델비아 · 라오디게아 = 보스 없는 '중간 보스 스테이지' (3파도)
  //   1파도: 강한 정예들 → 2파도: 중간 보스 + 정예 → 3파도: 중간 보스 둘
  const GAUNT = {
    sardis: { sub: '깨어 있으라 — 중간 보스 스테이지', waves: [
      { label: '강한 적들 — 이름만 산 자들', elites: [[0, 2], [1, 1], [3, 2]], mobs: [[2, 2]] },
      { label: '중간 보스', minis: ['sardisWatch'], elites: [[3, 2]] },
      { label: '마지막 중간 보스', minis: ['sardisDead', 'sardisSoil'] }] },
    philadelphia: { sub: '시험의 때 — 중간 보스 스테이지', waves: [
      { label: '강한 적들 — 시험하는 무리', elites: [[3, 2], [0, 2], [1, 1]] },
      { label: '중간 보스', minis: ['philaCrown'], elites: [[3, 1], [2, 1]] },
      { label: '마지막 중간 보스', minis: ['philaGate', 'philaLiar'] }] },
    laodicea: { sub: '미지근한 부요 — 중간 보스 스테이지', waves: [
      { label: '강한 적들 — 부요하다 하는 자들', elites: [[0, 2], [3, 2], [2, 1]], mobs: [[1, 3]] },
      { label: '중간 보스', minis: ['laoGold'], elites: [[3, 1]] },
      { label: '마지막 중간 보스', minis: ['laoCold', 'laoHot'] }] },
  };
  for (const [id, g] of Object.entries(GAUNT)) {
    const s = ST[id]; s.gauntlet = g.waves; s.gauntSub = g.sub;
    s.bosses = g.waves.flatMap(w => (w.minis || []).map(m => G.MINIS[m]));
    s.boss = G.MINIS[g.waves[g.waves.length - 1].minis[0]];
  }
  WP.spawnBosses = (orig => function () {
    const st = this.stage;
    if (!st.gauntlet) return orig.call(this);
    this.gaunt = { i: 0, list: st.gauntlet, delay: 0, started: false, speaker: G.MINIS[st.gauntlet[1].minis[0]] };
    this.bosses = []; this.boss = null;
  })(WP.spawnBosses);
  WP.gauntWave = function () {
    const Gt = this.gaunt, wv = Gt.list[Gt.i++], st = this.stage;
    Gt.bannerT = this.time; Gt.label = wv.label; Gt.final = Gt.i === Gt.list.length; Gt.names = null;
    const at = (n) => this.spawnPoint(300);
    for (const [mi, n] of wv.elites || []) for (let k = 0; k < n; k++) { const p = at(); const e = this.spawnMob(st.mobs[mi], p.x, p.y, st.mobs[mi].t !== 'swarm'); G.fx.pillar(p.x, p.y, '#ffcf3f', 0.5, 40, 300); }
    for (const [mi, n] of wv.mobs || []) for (let k = 0; k < n; k++) { const p = at(), look = st.mobs[mi]; if (look.t === 'swarm') for (let q = 0; q < 3; q++) this.spawnMob(look, p.x + G.rand(-40, 40), p.y + G.rand(-30, 30)); else this.spawnMob(look, p.x, p.y); }
    if (wv.minis) {
      const defs = wv.minis.map(id => G.MINIS[id]), n = defs.length;
      const list = defs.map((d, i) => { const b = new G.Boss(st, this.w / 2 + (i - (n - 1) / 2) * 320, this.h * 0.3 + (i % 2) * 60, this.bossMult(), this, d); b.rest = 1.8 + i * 0.8; return b; });
      this.bosses = list; this.boss = list[0]; this.enemies.push(...list);
      for (const b of list) { G.fx.pillar(b.x, b.y, b.def.a, 1.0, 90, 700); G.fx.ring(b.x, b.y, 10, 220, b.def.a, 0.6, 10); this.decal('rune', b.x, b.y, { r: 90, col: b.def.a }); G.fx.burstRays(b.x, b.y, 40, b.def.a, 12, 240, 0.6); }
      G.fx.shake(12); G.sfx('boss'); G.fx.flash('#ffffff', 0.25); this.hitstop = 0.12;
      Gt.names = defs.map(d => d.name); Gt.title = n === 1 ? `${defs[0].title} (${defs[0].verse})` : defs.map(d => d.verse).join(' · ');
      const q = defs.find(d => d.quote); if (q) this.say(q.name, q.quote, q.a);
    } else { G.sfx('summon'); G.fx.shake(6); }
  };
  const owu = WP.update;
  WP.update = function (dt) {
    owu.call(this, dt);
    const Gt = this.gaunt;
    if (!Gt || this.state !== 'fight' || this.g.world !== this) return;
    if (!Gt.started) { Gt.started = true; this.gauntWave(); return; }
    if (Gt.i < Gt.list.length && !this.enemies.some(e => !e.dead)) { Gt.delay += dt; if (Gt.delay > 1.3) { Gt.delay = 0; this.gauntWave(); } }
  };
  WP.miniDown = function (b) {
    G.fx.flash('#ffffff', 0.25); G.fx.shake(11); this.hitstop = 0.2; this.slowmo = 0.7; G.sfx('boss'); G.fx.punch(0.06);
    G.fx.spark(b.x, b.y, b.def.a, 30, 420, 0.8, 5, { z: 50 }); G.fx.ring(b.x, b.y, 10, 260, b.def.a, 0.6, 10); G.fx.burstRays(b.x, b.y, 50, b.def.a, 12, 260, 0.6);
    this.decal('scorch', b.x, b.y, { r: b.r * 1.8 }); G.fx.text(b.x, b.y - 100, `${b.def.name} 쓰러짐!`, '#fff1a8', 26, true);
    for (let i = 0; i < 6; i++) this.dropGold(b.x, b.y, 2 + this.tier);
    if (b.stolen) { for (let i = 0; i < 8; i++) this.dropGold(b.x, b.y, Math.ceil(b.stolen * 1.5 / 8)); G.fx.text(b.x, b.y - 130, '빼앗긴 골드를 되찾았다!', '#ffd34d', 18, true); }
    if (G.chance(0.6)) this.pickups.push({ kind: 'heart', x: b.x, y: b.y, t: 0 });
    G.fx.corpse(b); this.g.addXp(15 + this.tier * 2); this.run.stats.minis = (this.run.stats.minis || 0) + 1;
  };
  const obd = WP.onBossDead;
  WP.onBossDead = function (b) {
    const others = this.enemies.filter(e => e !== b && !e.dead && e.isBoss);
    if (this.gaunt) {
      if (this.gaunt.i < this.gaunt.list.length || others.length) { this.miniDown(b); this.boss = others[0] || null; return; }
      if (b.stolen) for (let i = 0; i < 8; i++) this.dropGold(b.x, b.y, Math.ceil(b.stolen * 1.5 / 8));
      this.bosses = [b];
      return obd.call(this, b);
    }
    if (this.miniRoom) { this.miniDown(b); this.boss = others[0] || null; return; }
    return obd.call(this, b);
  };
  // 면류관을 노리는 자: 맞을 때마다 골드를 빼앗김 (쓰러뜨리면 1.5배로 되찾음)
  const oph = G.Player.prototype.hurt;
  G.Player.prototype.hurt = function (dmg, W, sx, sy) {
    const before = this.hp, r = oph.call(this, dmg, W, sx, sy);
    if (W && this.hp < before && !this.dead) {
      const th = (W.bosses || []).find(b => !b.dead && b.def && b.def.steal);
      const b = W.run.build;
      if (th && b.gold > 0) { const v = Math.min(b.gold, Math.max(3, Math.round(b.gold * 0.08))); b.gold -= v; th.stolen = (th.stolen || 0) + v; G.fx.text(this.x, this.y - 96, `-${v} 골드 빼앗김!`, '#ffd34d', 16, true); for (let i = 0; i < 5; i++) G.fx.spark(this.x, this.y, '#ffd34d', 1, 260, 0.6, 3, { z: 40, shape: 'star' }); }
    }
    return r;
  };

  // ═════ 5. 중간 보스 방 (문 표식 '강한 적' · 하데스식) — 보상: 좋은 장비 + 골드 (+성물 기회)
  G.REWARD_ICON.mini = ['skull', '#ff7a5a', '강한 적'];
  const osf = WP.setupFight;
  WP.setupFight = function (elite) {
    osf.call(this, elite);
    if (this.reward === 'mini' && this.type === 'fight') {
      this.miniRoom = true; this.reward = 'item'; this.rewardQueue.push('gold'); if (G.chance(0.5)) this.rewardQueue.push('relic');
      this.waves = [this.waves[0], Math.max(2, Math.round(this.waves[0] * 0.5))];
    }
  };
  const osw = WP.spawnWave;
  WP.spawnWave = function () {
    const last = this.miniRoom && this.waveIdx === this.waves.length - 1;
    osw.call(this);
    if (last) {
      const d = G.MINIS[G.MINI_ROOM[this.stage.id] || 'ephMini'], b = new G.Boss(this.stage, this.w / 2, this.h * 0.3, this.bossMult(), this, d); b.rest = 1.6;
      this.enemies.push(b); this.bosses = [b]; this.boss = b;
      G.fx.pillar(b.x, b.y, d.a, 1.0, 90, 700); G.fx.ring(b.x, b.y, 10, 220, d.a, 0.6, 10); this.decal('rune', b.x, b.y, { r: 90, col: d.a }); G.fx.shake(10); G.sfx('boss');
      this.miniBanner = { t: this.time, d }; if (d.quote) this.say(d.name, d.quote, d.a);
    }
  };
  // 마지막 파도 대기 조건: 중간 보스 방은 남은 적이 없어야 다음 파도
  // (원래 규칙: 1마리 이하 남으면 다음 파도 → 중간 보스가 너무 일찍 나오지 않게)

  // 보스 분노 대사: 중간 보스는 교회 대사를 쓰지 않음
  // (enemy.js에서 def.mini면 생략)

  // ═════ 6. 모델: 새 적의 생김새
  if (G.M3 && G.M3.mobSpec) {
    const M3 = G.M3, oms = M3.mobSpec;
    M3.mobSpec = (L) => {
      const S = oms(L);
      if (L.t === 'thief') { S.weapon = 'dagger'; S.body = 'robe'; S.P.cloak = '#2a2a24'; S.P.eye = '#d9ed92'; S.cape = true; }
      if (L.t === 'shield') { S.weapon = 'spear'; S.body = 'plate'; S.bulk = 1.25; }
      if (L.t === 'healer') { S.weapon = 'staffOrb'; S.weaponAim = 'staff'; S.glowC = '#9dffb0'; S.body = 'robe'; S.P.eye = '#9dffb0'; }
      if (L.t === 'warm') { S.weapon = 'staffOrb'; S.weaponAim = 'staff'; S.glowC = '#ffb070'; S.body = 'robe'; }
      return S;
    };
    const omb = M3.mob;
    M3.mob = (e) => {
      if (e.ai === 'dummy') return M3.dummy(e);
      const R = omb(e);
      if (e.look && e.look.t === 'shield' && R.arms) {
        const T = THREE, P = M3.P, GEO = M3.GEO, h = R.joint(R.arms[0].hand, 0, -2, 0);
        R.mesh([P(GEO.box(3, 36, 28), '#5a6470', [5, -4, 0]), P(GEO.box(3.6, 30, 22), G.shade(e.look.c, -0.1), [5.6, -4, 0]), P(GEO.cyl(4, 4, 2, 10), '#d8c080', [7.4, -4, 0], [0, 0, Math.PI / 2])], h, 0.5);
      }
      return R;
    };
    // 훈련용 허수아비
    M3.dummy = (e) => {
      const R = new M3.Rig(), P = M3.P, GEO = M3.GEO, root = R.root, body = R.joint(root);
      R.mesh([P(GEO.cyl(3, 3.4, 80, 8), '#6a4a2c', [0, 40, 0]), P(GEO.box(64, 5, 5), '#6a4a2c', [0, 58, 0]), P(GEO.cyl(13, 16, 34, 10), '#c9a86a', [0, 46, 0]), P(GEO.sph(11, 12, 10), '#d8bc80', [0, 74, 0]),
        P(GEO.tor(14, 1.6, Math.PI * 2, 5, 14), '#8a3a2a', [0, 40, 0], [Math.PI / 2, 0, 0]), P(GEO.tor(14.5, 1.6, Math.PI * 2, 5, 14), '#8a3a2a', [0, 54, 0], [Math.PI / 2, 0, 0]), P(GEO.box(2, 6, 6), '#2a1a10', [10, 76, -4]), P(GEO.box(2, 6, 6), '#2a1a10', [10, 76, 4]),
        P(GEO.cyl(8, 2, 14, 8), '#c9a86a', [0, 58, -34], [Math.PI / 2, 0, 0]), P(GEO.cyl(8, 2, 14, 8), '#c9a86a', [0, 58, 34], [-Math.PI / 2, 0, 0]), P(GEO.cyl(20, 22, 5, 14), '#5a4a3a', [0, 2.5, 0])], body, 0.7);
      R.height = 90;
      R.update = o => { const k = o.flash > 0 ? 1 : 0; body.rotation.x = Math.sin((o.t || 0) * 28) * 0.06 * (e.wob || 0); e.wob = Math.max(0, (e.wob || 0) - 0.04) + k * 0.5; R.look(o); };
      return R;
    };
  }
})();
