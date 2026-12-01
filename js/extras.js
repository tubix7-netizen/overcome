'use strict';
// ───────── v1.0 ② 새 특별한 방 · 완벽한 회피 · 연속 처치 · 방 도전 · 쉼터 허수아비 · 아이템 설명 · 새 카드 ─────────
(() => {
  const WP = G.World.prototype, PP = G.Player.prototype, EP = G.Enemy.prototype;
  const SANS = "'Noto Sans KR', 'Apple SD Gothic Neo', sans-serif", SERIF = "'Nanum Myeongjo', 'AppleMyungjo', serif";
  const ts = () => Math.min(1.35, G.ts());

  // ═════ 0. 새 축복 카드 (옛 약속 안약·다윗의 열쇠는 카드로 옮김)
  const C = (id, cls, rar, icon, name, desc, mod, max = 5, verse = '') => ({ id, cls, rar, icon, name, desc, mod, max, verse });
  G.CARDS.splice(G.CARDS.length - 1, 0,
    C('eyesalve', 'all', 'r', '👁️', '안약', '치명타 확률 +6%, 치명타 피해 +25%', (s, n) => { s.crit += 0.06 * n; s.critDmg += 0.25 * n; }, 2, '계 3:18'),
    C('davidkey', 'all', 'e', '🔒', '다윗의 열쇠', '상점 -30% · 보물 창고 상자 2개 · 문에 특별한 방이 꼭 나옴', s => { s.shopDiscount += 0.3; s.davidKey = 1; }, 1, '계 3:7'),
    C('escape', 'all', 'r', '🏃', '피할 길', '완벽한 회피 시 주변에 충격파, 회피 후 강화 +20%', (s, n) => { s.escape += n; }, 2, '고전 10:13'),
    C('harvest', 'all', 'r', '🌾', '추수할 일꾼', '5연속 처치마다 주변 적에게 번개 · 연속 처치 골드 2배', (s, n) => { s.harvest += n; }, 2, '마 9:37'),
    C('refiner', 'all', 'c', '🪙', '불로 연단한 금', '골드 획득 +15%, 상점 가격 -5%', (s, n) => { s.goldMul += 0.15 * n; s.shopDiscount += 0.05 * n; }, 3, '계 3:18'),
  );
  G.CARD = Object.fromEntries(G.CARDS.map(c => [c.id, c]));
  const obs = G.baseStats; G.baseStats = () => Object.assign(obs(), { escape: 0, harvest: 0 });

  // ═════ 1. 완벽한 회피 (대시로 공격을 아슬아슬하게 피하면 슬로모션 + 2초 강화)
  PP.perfectDodge = function (W, sx, sy) {
    if (this.pdT > 0 || this.dead || !W) return;
    const s = this.st; this.pdT = 0.45; this.pdBuff = 2.2;
    W.slowmo = Math.max(W.slowmo, 0.55); W.pdFlash = W.time; W.run.stats.dodges = (W.run.stats.dodges || 0) + 1;
    if (this.dashStock < 1 && this.dashCd > 0.15) this.dashCd = 0.15;
    G.fx.text(this.x, this.y - 92, '완벽한 회피!', '#8ff0ff', 22, true); G.fx.ring(this.x, this.y, 8, 90, '#8ff0ff', 0.4, 6); G.fx.spark(this.x, this.y, '#cff8ff', 12, 220, 0.5, 3, { z: 30, shape: 'star' }); G.sfx('lock');
    if (s.escape) { W.circleHit(this.x, this.y, 130, 18 * s.escape, { kb: 260, proc: false }); G.fx.ring(this.x, this.y, 10, 130, '#bff6ff', 0.4, 8); }
    if (!G.save.data.meta.tipDodge) { G.save.data.meta.tipDodge = 1; G.ui.toast('<b>완벽한 회피</b> — 공격이 닿기 직전에 대시하면 잠시 느려지고 2초 동안 더 강해집니다'); }
  };
  const ohurt = PP.hurt;
  PP.hurt = function (dmg, W, sx, sy) { if (this.dashT > 0 && !this.dead && W && W.state !== 'intro') this.perfectDodge(W, sx, sy); return ohurt.call(this, dmg, W, sx, sy); };
  const oupd = PP.update;
  PP.update = function (dt, W, c) { if (this.pdT > 0) this.pdT -= dt; if (this.pdBuff > 0) this.pdBuff -= dt; return oupd.call(this, dt, W, c); };
  const odd = WP.dealDamage;
  WP.dealDamage = function (e, base, o) { const P = this.player; if (P.pdBuff > 0 && e && !e.dummy) base *= 1.3 + 0.2 * (P.st.escape || 0); if (e && e.dummy) e.lastHitT = this.time; return odd.call(this, e, base, o); };

  // ═════ 2. 연속 처치 (1.7초 안에 이어서 처치)
  const okill = WP.kill;
  WP.kill = function (e) {
    const fresh = !e.dead;
    okill.call(this, e);
    if (!fresh || e.isBoss || e.dummy) return;
    const now = this.time, P = this.player, s = P.st;
    this.combo = now - (this.comboT ?? -9) < 1.7 ? (this.combo || 0) + 1 : 1; this.comboT = now;
    this.run.stats.combo = Math.max(this.run.stats.combo || 0, this.combo);
    if (this.combo >= 3) G.fx.text(P.x, P.y - 118, `${this.combo} 연속 처치!`, this.combo >= 10 ? '#ff9a3a' : this.combo >= 5 ? '#ffd34d' : '#fff1c8', Math.min(30, 16 + this.combo), true);
    if (this.combo % 5 === 0) {
      const n = (2 + Math.floor(this.combo / 5)) * (s.harvest ? 2 : 1);
      for (let i = 0; i < n; i++) this.dropGold(e.x, e.y, 2 + Math.floor(this.tier / 2));
      if (s.harvest) { const L = this.enemies.filter(q => q.alive && G.dist(q, P) < 420).slice(0, 4 + s.harvest * 2); for (const q of L) { this.bolts.push({ x1: P.x, y1: P.y - 40, x2: q.x, y2: q.y - q.r, t: 0.25, col: '#ffe08a' }); this.rawDamage(q, 20 + this.tier * 4, '#ffe08a'); } G.fx.ring(P.x, P.y, 10, 160, '#ffe08a', 0.4, 6); }
      G.sfx('coin');
    }
  };

  // ═════ 3. 방 도전 과제 (건전·아이작식) — 피해 없이 / 시간 안에
  const osf = WP.setupFight;
  WP.setupFight = function (elite) {
    osf.call(this, elite);
    if (this.type === 'fight' && !this.trial && !this.miniRoom && this.roomIdx > 0 && G.chance(0.28)) {
      const kind = G.pick(['nohit', 'timed']);
      this.challenge = { kind, ok: true, limit: Math.round(14 + this.waves.length * 10 + this.tier), t0: null };
    }
  };
  const ocl = WP.onRoomClear;
  WP.onRoomClear = function () {
    const ch = this.challenge;
    if (ch && ch.ok && !ch.done) {
      ch.done = true; this.rewardQueue.push(G.chance(0.5) ? 'item' : 'gold'); this.run.stats.challenges = (this.run.stats.challenges || 0) + 1;
      G.fx.text(this.player.x, this.player.y - 140, '도전 성공! 보상이 하나 더', '#7CFC9A', 24, true); G.fx.pillar(this.player.x, this.player.y, '#7CFC9A', 0.8, 70, 500);
    }
    return ocl.call(this);
  };
  const owu = WP.update;
  WP.update = function (dt) {
    const ch = this.challenge;
    if (ch && ch.ok && this.state === 'fight') {
      if (ch.t0 === null && this.enemies.length) ch.t0 = this.time;
      if (ch.kind === 'timed' && ch.t0 !== null && this.time - ch.t0 > ch.limit) this.failChallenge();
    }
    return owu.call(this, dt);
  };
  WP.failChallenge = function () { const ch = this.challenge; if (!ch || !ch.ok) return; ch.ok = false; ch.failT = this.time; G.fx.text(this.player.x, this.player.y - 130, '도전 실패…', '#ff8a7a', 20, true); G.sfx('deny'); };
  const oph = PP.hurt;
  PP.hurt = function (dmg, W, sx, sy) { const h0 = this.hp, r = oph.call(this, dmg, W, sx, sy); if (W && W.challenge && W.challenge.kind === 'nohit' && this.hp < h0) W.failChallenge(); return r; };

  // ═════ 4. 예수님의 보좌 · 권세: 특수기마다 보좌의 빛
  const osk = PP.skill;
  PP.skill = function (W) {
    osk.call(this, W);
    if (this.st.throneSkill) { const x = this.x, y = this.y; W.later(0.18, () => { W.circleHit(x, y, 175, 34 * this.st.skillDmg, { kb: 220, proc: false }); G.fx.pillar(x, y, '#fff1a8', 1.0, 90, 700); G.fx.ring(x, y, 10, 175, '#ffe08a', 0.5, 10); G.fx.burstRays(x, y, 40, '#ffe9a8', 14, 220, 0.5); G.fx.iconPop(x, y, 110, 'throne', 40, 0.7); G.fx.shake(7); }); }
  };

  // ═════ 5. 새 특별한 방: 광야의 시험 · 로뎀나무 아래 · 브살렐의 공방
  Object.assign(G.REWARD_ICON, { wild: ['mountain', '#c9a0ff', '광야의 시험'], juniper: ['tree', '#9fe08a', '로뎀나무 아래'], forge: ['hammer', '#ffb070', '브살렐의 공방'] });
  const NEWEV = { wild: 1, juniper: 1, forge: 1 };
  const oie = G.isEventReward; G.isEventReward = k => !!NEWEV[k] || oie(k);
  const SPECIAL = new Set(['altar', 'chapel', 'well', 'vault', 'trial']);
  const osd = WP.spawnDoors;
  WP.spawnDoors = function () {
    osd.call(this);
    if (this.type === 'hub' || this.type === 'boss' || this.doors.length !== 2 || G.ROOMS[this.roomIdx + 1] !== 'fight') return;
    const sp = this.doors.find(d => SPECIAL.has(d.reward));
    if (sp && G.chance(0.45)) sp.reward = G.pick(['wild', 'juniper', 'forge', 'mini', 'mini']);
    else if (!sp && G.chance(0.35)) this.doors[G.randi(0, 1)].reward = 'mini';
  };
  const NPC = {
    tempter: { P: { skin: '#b8a090', hair: '#1a1018', cloak: '#1e1424', cloak2: '#0a060c', trim: '#8a2a3a', tunic: '#2a1a2e', tunic2: '#140a16', leather: '#2a1a1a', pants: '#1a1018', boots: '#0a0608', cloth: '#2a1a2e', accent: '#ff3a4a', eye: '#ff3a4a' }, head: 'mHood', body: 'robe', cape: true, weapon: 'staffOrb', weaponAim: 'staff', glowC: '#ff3a4a' },
    angel: { P: { skin: '#f0d8c0', hair: '#f4e8c8', cloak: '#f4f0e4', cloak2: '#c8c0ac', trim: '#e8c860', tunic: '#fbf8f0', tunic2: '#ddd6c4', leather: '#c8a860', pants: '#e8e2d4', boots: '#b8a888', cloth: '#fbf8f0', accent: '#ffe9a8', eye: '#ffe9a8' }, head: 'mHalo', body: 'robe', wings: true, wingC: '#f4f0e8', weapon: null },
    smith: { P: { skin: '#c89070', hair: '#3a2a20', cloak: '#6a4a30', cloak2: '#3a2818', trim: '#c9a24e', tunic: '#8a6a4a', tunic2: '#5a4430', leather: '#3a2418', pants: '#4a3a2c', boots: '#2a1a12', cloth: '#7a5a3a', accent: '#ffb070', eye: '#2a1a10' }, head: 'mBald', body: 'rags', weapon: 'maul', bulk: 1.3 },
  };
  const ose = WP.setupSpecial;
  WP.setupSpecial = function () {
    ose.call(this);
    const k = this.eventKind, w = this.w, h = this.h, g = this.g, P = this.player, b = this.run.build;
    if (k === 'wild') {
      this.wild = { done: false };
      const OFF = [
        { icon: 'bread', short: '떡', col: '#e8c890', name: '돌들로 떡이 되게 하라', verse: '마 4:3', gain: '이번 여정 동안 공격력 +25% · 체력 전부 회복', fn: () => { b.wildAtk = (b.wildAtk || 0) + 1; P.recalc(); P.heal(P.st.maxHp, true); } },
        { icon: 'temple', short: '성전', col: '#c9a0ff', name: '성전 꼭대기에서 뛰어내리라', verse: '마 4:6', gain: '전설 장비 1개 + 희귀 장비 1개', fn: () => { this.dropItem(w / 2, h * 0.62, G.makeItem({ tier: this.tier + 1, cls: b.cls, rar: 'legend' })); this.giveRelic(G.randomRelic(), w / 2 + 70, h * 0.62); } },
        { icon: 'crown', short: '영광', col: '#ffd34d', name: '천하만국과 그 영광', verse: '마 4:8-9', gain: '골드 +220', fn: () => { for (let i = 0; i < 22; i++) this.dropGold(w / 2, h * 0.55, 10); } },
      ];
      this.props3.push({ kind: 'boulder', x: 210, y: h * 0.7 }, { kind: 'boulder', x: w - 220, y: h * 0.74 }, { kind: 'boulder', x: 330, y: h * 0.3 }, { kind: 'boulder', x: w - 330, y: h * 0.32 });
      this.npc = { x: w / 2, y: h * 0.28, kind: 'tempter', spec: NPC.tempter };
      const peds = OFF.map((o, i) => { const q = { kind: 'pedestal', x: w / 2 + (i - 1) * 250, y: h * 0.52, col: o.col }; this.props3.push(q); return q; });
      const close = (msg) => { this.wild.done = true; this.stations = []; for (const q of peds) q.gone = true; if (msg) G.ui.toast(msg); };
      this.stations = OFF.map((o, i) => ({ x: peds[i].x, y: peds[i].y, mz: 110, label: `${o.name} (${o.verse})`, short: o.short, icon: o.icon, act: () => {
        g.mode = 'menu';
        G.ui.show(`<div class="screen"><div class="sub">시험하는 자가 속삭인다 — "${o.name}" (${o.verse})</div><h2>광야의 시험</h2><div class="row">
          <div class="dcard" style="--c:${o.col}"><div class="d-name">받는다</div><div class="d-sub">대가: 최대 체력 -20 (이번 여정)</div><ul><li>${o.gain}</li><li>다른 제안은 사라집니다</li></ul></div></div>
          <div class="menu"><button class="btn primary" data-nav data-act="take">유혹을 받아들인다</button><button class="btn" data-nav data-act="no">물러선다</button></div></div>`, {
          take: () => { g.resume(); b.tempt = (b.tempt || 0) + 1; o.fn(); P.recalc(); G.fx.pillar(peds[i].x, peds[i].y, '#ff3a4a', 0.9, 70, 600); G.fx.spark(peds[i].x, peds[i].y, '#ff5a6a', 24, 260, 0.7, 4, { z: 60 }); G.fx.flash('#400010', 0.3); G.sfx('boss'); this.say('시험하는 자', '좋아… 아주 좋아.', '#ff3a4a'); close(); },
          no: () => g.resume(),
        }, () => g.resume());
      } }));
      this.stations.push({ x: this.npc.x, y: this.npc.y, label: '시험하는 자에게 말씀으로 맞서기', short: '말씀', icon: 'book', act: () => {
        g.mode = 'menu';
        G.ui.show(`<div class="screen"><div class="sub">"기록되었으되 사람이 떡으로만 살 것이 아니요 하나님의 입으로부터 나오는 모든 말씀으로 살 것이라" (마 4:4)</div><h2>말씀으로 물리치기</h2><div class="row">
          <div class="dcard" style="--c:#ffe9a8"><div class="d-name">사탄아 물러가라</div><div class="d-sub">모든 제안을 거절합니다</div><ul><li>체력 전부 회복</li><li>은혜 하나 선택</li><li>"천사들이 나아와서 수종드니라" (마 4:11)</li></ul></div></div>
          <div class="menu"><button class="btn primary" data-nav data-act="ok">말씀으로 맞선다</button><button class="btn" data-nav data-act="no">조금 더 생각한다</button></div></div>`, {
          ok: () => { g.resume(); this.npc.gone = true; G.fx.spark(this.npc.x, this.npc.y, '#1a0a1a', 30, 300, 0.8, 7, { z: 60, glow: false }); G.fx.pillar(P.x, P.y, '#fff1c8', 1.2, 90, 800); G.fx.flash('#fff6d8', 0.4); G.sfx('levelup'); P.heal(P.st.maxHp); close('마귀는 떠나고 천사들이 나아와서 수종드니라 (마 4:11)'); this.later(0.6, () => g.offerCards(null, { rare: true })); },
          no: () => g.resume(),
        }, () => g.resume());
      } });
    }
    if (k === 'juniper') {
      this.juniper = { used: false };
      this.props3.push({ kind: 'broomTree', x: w / 2 - 40, y: h * 0.3 }, { kind: 'campfire', x: w / 2, y: h * 0.5 });
      this.npc = { x: w / 2 + 150, y: h * 0.4, kind: 'angel', spec: NPC.angel };
      this.stations = [{ x: w / 2, y: h * 0.5, label: '로뎀나무 아래에서 쉬기', short: '쉬기', icon: 'tree', act: () => {
        g.mode = 'menu';
        G.ui.show(`<div class="screen"><div class="sub">"천사가 그를 어루만지며 일어나서 먹으라 하는지라" (왕상 19:5)</div><h2>로뎀나무 아래</h2><div class="sub">지친 엘리야처럼 쉬어 가세요 — 하나만 고를 수 있습니다</div><div class="row">
          <button class="dcard" data-nav data-act="sleep" style="--c:#9fc8ff"><div class="d-name">잠들기</div><div class="d-sub">왕상 19:5</div><ul><li>체력 100% 회복</li><li>물약 +1</li></ul></button>
          <button class="dcard" data-nav data-act="bread" style="--c:#e8c890"><div class="d-name">천사가 차려 준 떡과 물</div><div class="d-sub">왕상 19:8</div><ul><li>최대 체력 +15 (이번 여정)</li><li>체력 40% 회복</li></ul></button>
          <button class="dcard" data-nav data-act="voice" style="--c:#ffe9a8"><div class="d-name">세미한 소리</div><div class="d-sub">왕상 19:12</div><ul><li>은혜 하나 선택</li></ul></button>
        </div><button class="btn small" data-nav data-act="leave">그냥 나가기</button></div>`, {
          sleep: () => { this.juniper.used = true; this.stations = []; g.resume(); P.heal(P.st.maxHp); b.potions = Math.min(P.st.maxPotions, b.potions + 1); G.fx.pillar(P.x, P.y, '#9fc8ff', 0.9, 80, 600); G.sfx('heal'); G.ui.toast('깊이 잠들었다 — 체력 모두 회복 · 물약 +1'); },
          bread: () => { this.juniper.used = true; this.stations = []; g.resume(); b.juniperHp = (b.juniperHp || 0) + 1; P.recalc(); P.heal(P.st.maxHp * 0.4); G.fx.pillar(P.x, P.y, '#e8c890', 0.9, 80, 600); G.sfx('levelup'); G.ui.toast('그 음식의 힘으로 사십 주야를 가니라 — 최대 체력 +15'); },
          voice: () => { this.juniper.used = true; this.stations = []; g.resume(); G.fx.pillar(P.x, P.y, '#ffe9a8', 0.9, 80, 600); g.offerCards(null, { rare: true }); },
          leave: () => g.resume(),
        }, () => g.resume());
      } }];
    }
    if (k === 'forge') {
      this.forge = { used: false };
      this.props3.push({ kind: 'forge', x: w / 2 - 120, y: h * 0.32 }, { kind: 'anvil', x: w / 2 + 30, y: h * 0.48 });
      this.npc = { x: w / 2 + 150, y: h * 0.42, kind: 'smith', spec: NPC.smith };
      this.stations = [{ x: w / 2 + 30, y: h * 0.48, label: '브살렐에게 장비 맡기기', short: '강화', icon: 'hammer', act: () => this.openForge() }];
    }
  };
  // 광야·로뎀나무 영구치(이번 여정)
  const orc = PP.recalc;
  PP.recalc = function () {
    orc.call(this); const b = this.b, s = this.st;
    if (b.wildAtk) s.atk *= 1 + 0.25 * b.wildAtk;
    if (b.juniperHp) s.maxHp += 15 * b.juniperHp;
    if (b.tempt) s.maxHp = Math.max(30, s.maxHp - 20 * b.tempt);
    s.maxHp = Math.round(s.maxHp); if (b.hp > s.maxHp) b.hp = s.maxHp;
  };
  // 브살렐의 공방: 장비 하나를 한 단계 강화 (출 31:2-5)
  const NEXT = { common: 'rare', rare: 'epic', epic: 'legend' };
  const PRE = { rare: ['단단한', '빛나는', '정결한'], epic: ['거룩한', '불타는', '영광의'], legend: ['보좌의', '천상의', '영원한'] };
  G.upgradeItem = it => {
    for (const a of it.aff) if (a.k !== 'faith' && G.AFFIX[a.k]) a.v = G.AFFIX[a.k].pct ? a.v * 1.2 : Math.round(a.v * 1.2);
    const nr = !it.set && NEXT[it.rar];
    if (nr) {
      it.rar = nr; const pool = Object.keys(G.AFFIX).filter(k => k !== 'faith' && !it.aff.some(a => a.k === k));
      if (pool.length) { const k = G.pick(pool), d = G.AFFIX[k]; let v = G.rand(d.min, d.max) * G.IRAR[nr].mul; if (!d.pct) v = Math.round(v); it.aff.push({ k, v }); }
      it.name = it.name.replace(/^\S+/, G.pick(PRE[nr]));
    }
    it.forged = (it.forged || 0) + 1; it.name = it.name.replace(/ \+\d+$/, '') + ` +${it.forged}`;
    return it;
  };
  WP.openForge = function () {
    const g = this.g, P = this.player, b = this.run.build; g.mode = 'menu';
    const eq = G.SLOTS.map(s => b.equip[s.id]).filter(Boolean);
    const btn = it => `<button class="dcard" data-nav data-act="up" data-uid="${it.uid}" style="--c:${G.IRAR[it.rar].color}"><div class="d-name">${it.icon} ${it.name}</div><div class="d-sub">${G.IRAR[it.rar].name} ${G.SLOT[it.slot].name}${!it.set && NEXT[it.rar] ? ` → ${G.IRAR[NEXT[it.rar]].name}` : ''}</div><ul>${it.aff.map(a => `<li>${G.affixText(a)}</li>`).join('')}<li style="color:#ffd080">모든 옵션 +20%${!it.set && NEXT[it.rar] ? ' · 새 옵션 +1' : ''}</li></ul></button>`;
    G.ui.show(`<div class="screen"><div class="sub">"하나님의 영을 그에게 충만하게 하여 지혜와 총명과 지식과 여러 가지 재주로" (출 31:3)</div><h2>브살렐의 공방</h2><div class="sub">${eq.length ? '착용한 장비 하나를 맡기면 한 단계 더 좋게 만들어 줍니다 (한 번)' : '착용한 장비가 없군요 — 대신 새 장비를 만들어 드리지요'}</div>
      <div class="row">${eq.length ? eq.map(btn).join('') : '<button class="dcard" data-nav data-act="make" style="--c:#b06cff"><div class="d-name">새 장비 만들기</div><ul><li>영웅 등급 장비 1개</li></ul></button>'}</div><button class="btn small" data-nav data-act="leave">나중에</button></div>`, {
      up: a => { const it = eq.find(x => String(x.uid) === a.dataset.uid); if (!it) return; G.upgradeItem(it); P.recalc(); this.forge.used = true; this.stations = []; g.resume(); G.fx.spark(this.w / 2 + 30, this.h * 0.48, '#ffb070', 30, 320, 0.7, 4, { z: 50, shape: 'star' }); G.fx.shake(6); G.sfx('heavy'); G.ui.toast(`<b style="color:${G.IRAR[it.rar].color}">${it.name}</b> — 브살렐이 정성껏 두드려 주었습니다`); },
      make: () => { this.forge.used = true; this.stations = []; g.resume(); this.dropItem(this.w / 2 + 30, this.h * 0.6, G.makeItem({ tier: this.tier + 1, cls: b.cls, rar: 'epic' })); G.sfx('heavy'); },
      leave: () => g.resume(),
    }, () => g.resume());
  };

  // ═════ 6. 쉼터의 훈련용 허수아비 (초당 피해 측정)
  const osh = WP.setupHub;
  WP.setupHub = function () {
    osh.call(this);
    const x = this.w / 2 - 110, y = this.h * 0.66;
    const d = new G.Enemy({ hp: 99999, spd: 0, dmg: 0, r: 22, ai: 'dummy', gold: 0, xp: 0 }, { t: 'dummy', name: '훈련용 허수아비', c: '#c9a86a', a: '#7a5a3a', hat: 'none' }, x, y, { hp: 1, dmg: 0, spd: 0, elite: false });
    Object.assign(d, { spawn: 0, dummy: true, hx: x, hy: y, face: Math.PI / 2 });
    this.enemies.push(d); this.dpsLog = [];
  };
  const oeh = EP.hurt;
  EP.hurt = function (d, W, o = {}) {
    if (this.dummy) { if (W.dpsLog) W.dpsLog.push([W.time, d]); this.hp = Math.max(1, this.hp - d); this.flash = 0.1; this.squash = 0.18; return; }
    return oeh.call(this, d, W, o);
  };

  // ═════ 7. 이야기 화자: 중간 보스 스테이지 시작 대사는 첫 중간 보스가
  const ospk = G.story.speaker;
  G.story.speaker = function (l) { const W = G.game.world; if (l.who === 'boss' && W && W.gaunt && !W.boss && W.gaunt.speaker) { const d = W.gaunt.speaker; return { name: d.name, color: d.a }; } return ospk.call(this, l); };

  // ═════ 8. 화면 위 표시 (중간 보스 배너 · 진행도 · 연속 처치 · 도전 · 허수아비 · 아이템 설명)
  const text = (ctx, s, x, y, size, color = '#f6ead0', align = 'center', font = SANS, weight = 800) => {
    ctx.font = `${weight} ${Math.round(size * ts())}px ${font}`; ctx.textAlign = align; ctx.textBaseline = 'middle';
    ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(0,0,0,0.78)'; ctx.strokeText(s, x, y); ctx.fillStyle = color; ctx.fillText(s, x, y);
  };
  const band = (ctx, a, y, h, col) => { const lg = ctx.createLinearGradient(G.W / 2 - 420, 0, G.W / 2 + 420, 0); lg.addColorStop(0, G.rgba(col, 0)); lg.addColorStop(0.5, G.rgba(col, 0.55 * a)); lg.addColorStop(1, G.rgba(col, 0)); ctx.fillStyle = lg; ctx.fillRect(G.W / 2 - 420, y - h / 2, 840, h); };
  const fadeK = (k, dur) => k < 0.25 ? k / 0.25 : k > dur - 0.5 ? Math.max(0, (dur - k) / 0.5) : 1;
  const banner = (ctx, a, top, main, sub, col) => {
    if (a <= 0) return; const s = ts(); ctx.save(); ctx.globalAlpha = a;
    const Y = G.H * 0.36; band(ctx, 1, Y, 120 * s, '#140a10');
    ctx.fillStyle = G.rgba(col, 0.8); ctx.fillRect(G.W / 2 - 200 * s, Y - 50 * s, 400 * s, 1.5); ctx.fillRect(G.W / 2 - 200 * s, Y + 50 * s, 400 * s, 1.5);
    text(ctx, top, G.W / 2, Y - 32 * s, 15, col, 'center', SANS, 800); text(ctx, main, G.W / 2, Y + 2 * s, 34, '#fff3d6', 'center', SERIF, 800); if (sub) text(ctx, sub, G.W / 2, Y + 33 * s, 14, '#e8dcc0', 'center', SANS, 700);
    ctx.restore();
  };
  const wrap = (ctx, str, maxW) => { const out = []; let line = ''; for (const ch of String(str).split(' ')) { const t2 = line ? line + ' ' + ch : ch; if (ctx.measureText(t2).width > maxW && line) { out.push(line); line = ch; } else line = t2; } if (line) out.push(line); return out; };
  function tooltip(ctx, W) {
    const P = W.player, b = W.run.build; let best = null, bd = 130;
    for (const p of W.pickups) if ((p.kind === 'item' || p.kind === 'relic') && p.t > 0.3) { const d = Math.hypot(P.x - p.x, P.y - p.y); if (d < bd) { bd = d; best = p; } }
    if (!best) return;
    const s = ts(), sp = W.toScreen(best.x, best.y), lines = []; let title, col, sub;
    if (best.kind === 'item') {
      const it = best.item, R = G.IRAR[it.rar], eq = b.equip[it.slot]; title = it.name; col = R.color; sub = `${R.name} ${G.SLOT[it.slot].name}`;
      for (const a of it.aff) lines.push(['· ' + G.affixText(a), '#e8e0cc']);
      const dif = G.itemScore(it) - G.itemScore(eq);
      lines.push(!eq ? ['이 부위는 비어 있습니다 — 주워서 장착하세요', '#9dffb0'] : dif > 0.5 ? [`착용 중(${eq.name})보다 좋음 ▲`, '#9dffb0'] : dif < -0.5 ? [`착용 중(${eq.name})보다 약함 ▼`, '#ff9a8a'] : ['착용 중인 장비와 비슷함', '#d8d0c0']);
    } else {
      const R = G.RELICS[best.id]; if (!R) return; title = R.name; col = R.color; sub = `성물 · 방 ${R.charge}개 정리마다 사용 (${R.verse})`;
      lines.push([R.desc, '#e8e0cc']); if (b.relic) lines.push([`줍으면 지금 성물(${G.RELICS[b.relic.id].name})은 바닥에 놓입니다`, '#ffd080']);
    }
    ctx.save(); ctx.font = `700 ${Math.round(12 * s)}px ${SANS}`;
    const maxW = 250 * s, rows = []; for (const [t2, c] of lines) for (const l of wrap(ctx, t2, maxW)) rows.push([l, c]);
    const w = maxW + 24 * s, h = (52 + rows.length * 17) * s, x = G.clamp(sp.x - w / 2, 8, G.W - w - 8), y = G.clamp(sp.y - h - 70 * s, 8, G.H - h - 8);
    G.rrect(ctx, x, y, w, h, 10 * s); ctx.fillStyle = 'rgba(12,8,14,0.92)'; ctx.fill(); ctx.strokeStyle = G.rgba(col, 0.85); ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = G.rgba(col, 0.9); ctx.fillRect(x + 10 * s, y + 3, w - 20 * s, 2);
    text(ctx, title, x + 12 * s, y + 18 * s, 15, col, 'left', SANS, 900); text(ctx, sub, x + 12 * s, y + 37 * s, 11, '#bfb4a0', 'left', SANS, 700);
    rows.forEach(([l, c], i) => text(ctx, l, x + 12 * s, y + (56 + i * 17) * s, 12, c, 'left', SANS, 700));
    ctx.restore();
  }
  const ohud = G.drawHUD;
  G.drawHUD = (ctx, W, g) => {
    ohud(ctx, W, g);
    if (!W || g.mode !== 'play' && g.mode !== 'dying') return;
    const st = W.stage, s = ts(), t = W.time;
    ctx.save();
    // 중간 보스 스테이지
    const Gt = W.gaunt;
    if (Gt) {
      if (W.state === 'intro') { const k = 2.6 - W.introT; banner(ctx, W.introT > 50 ? 0 : fadeK(Math.max(0, k), 2.6), `${st.name} 교회 · ${st.verse}`, st.bossTitle, st.gauntSub, '#f6c86b'); }
      else if (Gt.bannerT !== undefined && t - Gt.bannerT < 2.6) { const k = t - Gt.bannerT; banner(ctx, fadeK(k, 2.6), Gt.names ? (st.finalStage ? (Gt.final ? '최종 보스' : '보스') : Gt.final ? '마지막 중간 보스' : '중간 보스') : `제 ${Gt.i} 파도`, Gt.names ? Gt.names.join(' · ') : Gt.label, Gt.names ? Gt.title : '정예 적들이 몰려옵니다', Gt.names ? '#ff8a6a' : '#ffcf3f'); }
      if (W.state === 'fight' && Gt.started) {
        const lbl = `${st.finalStage ? '보스 스테이지' : '중간 보스 스테이지'}  ${Math.min(Gt.i, Gt.list.length)} / ${Gt.list.length}`; ctx.font = `800 ${Math.round(13 * s)}px ${SANS}`; const tw = ctx.measureText(lbl).width + 28 * s;
        const x = G.W - 16 * s - tw / 2, y = 58 * s; G.rrect(ctx, x - tw / 2, y - 12 * s, tw, 24 * s, 12 * s); ctx.fillStyle = 'rgba(20,8,10,0.75)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,138,106,0.6)'; ctx.lineWidth = 1.2; ctx.stroke();
        text(ctx, lbl, x, y, 13, '#ffd8c8');
      }
    }
    if (W.miniBanner && t - W.miniBanner.t < 2.6) { const d = W.miniBanner.d; banner(ctx, fadeK(t - W.miniBanner.t, 2.6), '중간 보스', d.name, `${d.title} (${d.verse})`, '#ff8a6a'); }
    // 방 도전
    const ch = W.challenge;
    if (ch && !ch.done && W.type === 'fight' && (ch.ok || t - ch.failT < 2)) {
      const left = ch.kind === 'timed' && ch.t0 !== null ? Math.max(0, ch.limit - (t - ch.t0)) : null;
      const lbl = ch.ok ? (ch.kind === 'nohit' ? '도전 · 피해 없이 정화하기' : `도전 · ${Math.ceil(left ?? ch.limit)}초 안에 정화하기`) : '도전 실패';
      ctx.font = `800 ${Math.round(13 * s)}px ${SANS}`; const tw = ctx.measureText(lbl).width + 40 * s, y = 64 * s, x = G.W / 2 - tw / 2;
      G.rrect(ctx, x, y - 12 * s, tw, 24 * s, 12 * s); ctx.fillStyle = ch.ok ? 'rgba(8,24,14,0.75)' : 'rgba(30,8,8,0.75)'; ctx.fill(); ctx.strokeStyle = ch.ok ? 'rgba(124,252,154,0.6)' : 'rgba(255,120,100,0.6)'; ctx.lineWidth = 1.2; ctx.stroke();
      G.drawIcon(ctx, ch.kind === 'nohit' ? 'shield' : 'hourglass', x + 14 * s, y, 16 * s, { shadow: false });
      text(ctx, lbl, G.W / 2 + 8 * s, y, 13, ch.ok ? (left !== null && left < 5 ? '#ffd34d' : '#c8ffd4') : '#ff9a8a');
    }
    // 연속 처치
    if (W.combo >= 2 && t - W.comboT < 1.7) {
      const k = 1 - (t - W.comboT) / 1.7, x = G.W - 70 * s, y = G.H * 0.42;
      ctx.globalAlpha = Math.min(1, k * 3); text(ctx, `${W.combo}`, x, y, 40, W.combo >= 10 ? '#ff9a3a' : W.combo >= 5 ? '#ffd34d' : '#fff1c8', 'center', SERIF, 800); text(ctx, '연속 처치', x, y + 28 * s, 12, '#e8dcc0');
      ctx.fillStyle = 'rgba(255,220,140,0.8)'; ctx.fillRect(x - 30 * s, y + 42 * s, 60 * s * k, 3); ctx.globalAlpha = 1;
    }
    // 완벽한 회피 화면 가장자리
    if (W.pdFlash !== undefined && t - W.pdFlash < 0.5) { const a = 1 - (t - W.pdFlash) / 0.5; const gr = ctx.createRadialGradient(G.W / 2, G.H / 2, G.H * 0.3, G.W / 2, G.H / 2, G.H); gr.addColorStop(0, 'rgba(120,230,255,0)'); gr.addColorStop(1, `rgba(120,230,255,${0.35 * a})`); ctx.fillStyle = gr; ctx.fillRect(0, 0, G.W, G.H); }
    // 쉼터 허수아비: 초당 피해
    const dm = W.type === 'hub' && W.enemies.find(e => e.dummy);
    if (dm && (Math.hypot(W.player.x - dm.x, W.player.y - dm.y) < 320 || (W.dpsLog && W.dpsLog.length))) {
      W.dpsLog = (W.dpsLog || []).filter(q => t - q[0] < 4);
      const sum = W.dpsLog.reduce((a, q) => a + q[1], 0), span = W.dpsLog.length ? Math.max(1, Math.min(4, t - W.dpsLog[0][0])) : 1, dps = W.dpsLog.length ? sum / span : 0;
      const sp = W.toScreen(dm.x, dm.y); text(ctx, '훈련용 허수아비', sp.x, sp.y - 120 * s, 12, '#e8d8b0'); text(ctx, dps ? `초당 피해 ${Math.round(dps)}` : '때려서 초당 피해를 재 보세요', sp.x, sp.y - 102 * s, dps ? 16 : 12, dps ? '#ffd34d' : '#cfc4ac');
    }
    // 아이템 · 성물 설명
    if (W.state !== 'intro') tooltip(ctx, W);
    ctx.restore();
  };

  // ═════ 10. 새 성물 3종 · 상점에서 성물 판매 · 정예 특성 2종
  Object.assign(G.RELICS, {
    jawbone: { name: '삼손의 나귀 턱뼈', icon: 'fist', charge: 2, color: '#e8d8b0', verse: '삿 15:15', desc: '주변을 크게 휩쓸어 큰 피해를 주고 멀리 밀쳐 냅니다' },
    ark: { name: '노아의 방주', icon: 'wave', charge: 3, color: '#9fd0ff', verse: '창 7:1', desc: '4초 동안 무적 · 적 탄환을 모두 지우고 체력 15% 회복' },
    budrod: { name: '아론의 싹 난 지팡이', icon: 'olive', charge: 2, color: '#9fe08a', verse: '민 17:8', desc: '6초 동안 꽃이 피는 땅 — 안의 적은 느려지며 피해, 나는 조금씩 회복' },
  });
  const RELIC_EMOJI = { trumpet: '🎺', fire: '🔥', sling: '🎯', torch: '🕯️', manna: '🫙', staff: '🪄', jawbone: '💪', ark: '🌊', budrod: '🫒' };
  const NEWR = { jawbone: 1, ark: 1, budrod: 1 };
  const our = WP.useRelic;
  WP.useRelic = function () {
    const b = this.run.build, P = this.player, r = b.relic;
    if (!r || P.dead || !NEWR[r.id]) return our.call(this);
    const R = G.RELICS[r.id];
    if (r.ch < R.charge) { G.sfx('deny'); G.fx.text(P.x, P.y - 70, `충전 ${r.ch}/${R.charge}`, '#ddd', 16); return; }
    r.ch = 0; G.fx.iconPop(P.x, P.y, 100, R.icon, 46); G.fx.pillar(P.x, P.y, R.color, 0.6, 60, 500); G.buzz(30);
    if (r.id === 'jawbone') { this.circleHit(P.x, P.y, 210, 60 + this.tier * 8, { kb: 520, hitstop: 0.08 }); G.fx.slash(P.x, P.y, P.aim, 210, G.TAU, '#f0e0b8', 0.35, 0.5, P, { heavy: true }); G.fx.ring(P.x, P.y, 20, 210, '#f0e0b8', 0.45, 10); G.fx.dustRing(P.x, P.y, 120, 18); this.decal('crack', P.x, P.y, { r: 110 }); this.hitPropsCircle(P.x, P.y, 210); G.fx.shake(12); G.fx.punch(0.06); G.sfx('heavy'); }
    if (r.id === 'ark') { P.inv = Math.max(P.inv, 4); P.arkT = 4; this.clearEnemyShots(); P.heal(P.st.maxHp * 0.15); G.fx.ring(P.x, P.y, 10, 120, '#9fd0ff', 0.6, 8); G.fx.spark(P.x, P.y, '#cfe8ff', 20, 200, 0.7, 3, { z: 30 }); G.sfx('heal'); }
    if (r.id === 'budrod') { this.zones.push({ x: P.x, y: P.y, r: 170, t: 0, dur: 6, tick: 0, every: 0.4, dmg: 8 + this.tier, slow: true, kind: 'bloom', icon: 'olive', color: '#9fe08a' }); this.decal('rune', P.x, P.y, { r: 150, col: '#9fe08a' }); for (let i = 0; i < 16; i++) G.fx.spark(P.x + G.rand(-150, 150), P.y + G.rand(-110, 110), G.pick(['#ffd6f0', '#fff1c8', '#9fe08a']), 1, 40, 1.2, 4, { z: 6, g: -30, shape: 'star' }); G.sfx('magic'); }
  };
  const opu2 = PP.update;
  PP.update = function (dt, W, c) {
    if (W && W.zones.length) for (const z of W.zones) if (z.kind === 'bloom' && Math.hypot(this.x - z.x, this.y - z.y) < z.r) { this.budAcc = (this.budAcc || 0) + dt * 2.5; if (this.budAcc >= 1) { this.heal(Math.floor(this.budAcc), true); this.budAcc %= 1; } }
    if (this.arkT > 0) { this.arkT -= dt; if (G.chance(dt * 10)) G.fx.spark(this.x + G.rand(-26, 26), this.y, '#bfe4ff', 1, 30, 0.6, 3, { z: G.rand(10, 70), g: -40 }); }
    return opu2.call(this, dt, W, c);
  };
  const ors = G.rollShop;
  G.rollShop = (build, tier) => {
    const list = ors(build, tier);
    if (G.chance(0.5)) { const id = G.randomRelic(), R = G.RELICS[id]; list.splice(4, 0, { kind: 'relic', id, name: R.name, icon: RELIC_EMOJI[id] || '🪄', price: 80 + tier * 6, desc: `[성물 · 충전 ${R.charge}] ${R.desc} (${R.verse})` }); }
    return list;
  };
  Object.assign(G.ELITE_AFFIX, {
    fiery: { name: '불타는', col: '#ff7a3a', apply: e => { e.fiery = 1; } },
    warded: { name: '방어막 두른', col: '#8fd0ff', apply: e => { e.ward = e.maxHp * 0.4; } },
  });
  const oeh2 = EP.hurt;
  EP.hurt = function (d, W, o = {}) {
    if (this.ward > 0 && this.alive) {
      const ab = Math.min(this.ward, d); this.ward -= ab; d -= ab;
      G.fx.spark(this.x, this.y, '#bfe4ff', 3, 160, 0.3, 2.5, { z: 30 });
      if (this.ward <= 0) { G.fx.text(this.x, this.y - 70, '방어막 깨짐!', '#8fd0ff', 15); G.fx.ring(this.x, this.y, 8, this.r * 2.4, '#8fd0ff', 0.35, 5); G.sfx('ui'); }
      if (d <= 0) { this.flash = 0.06; return; }
    }
    return oeh2.call(this, d, W, o);
  };
  const okill2 = WP.kill;
  WP.kill = function (e) {
    const fire = e.fiery && !e.dead;
    okill2.call(this, e);
    if (fire) { for (let i = 0; i < 8; i++) this.ebulletAt(e.x, e.y, i * G.TAU / 8, 210, e.dmg * 0.6, { fx: 'fire', color: '#ff8a3a', r: 9 }); G.fx.ring(e.x, e.y, 8, 70, '#ff8a3a', 0.35, 6); }
  };

  // ═════ 9. 새 방 안내 문구 · 결과 화면 기록
  const ores = G.ui.result;
  G.ui.result = function (win, reward) {
    ores.call(this, win, reward);
    const r = G.game.run, s = r && r.stats; if (!s) return;
    const box = document.querySelector('#ui .stats.wide'); if (!box) return;
    box.insertAdjacentHTML('afterend', `<div class="stats wide extra"><div><span>가한 피해</span><b>${Math.round(s.dealt).toLocaleString()}</b></div><div><span>받은 피해</span><b>${Math.round(s.taken).toLocaleString()}</b></div><div><span>최고 연속 처치</span><b>${s.combo || 0}</b></div><div><span>완벽한 회피</span><b>${s.dodges || 0}</b></div><div><span>중간 보스</span><b>${s.minis || 0}</b></div><div><span>도전 성공</span><b>${s.challenges || 0}</b></div></div>`);
  };
})();
