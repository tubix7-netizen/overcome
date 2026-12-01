'use strict';
// ───────── 특별한 방 · 성물(액티브 아이템) · 걸어다니는 쉼터 ─────────
(() => {
  const WP = G.World.prototype, TAU = Math.PI * 2;

  // ═════ 0. 교회 난이도: 어느 교회든 첫 번째는 쉽게, 정화할수록 강해짐 (보스 기본 체력 통일)
  for (const s of G.STAGES.slice(0, 7)) s.boss.hp = 950;

  // ═════ 1. 성물 (한 번에 하나 · 방을 정리하면 충전)
  G.RELICS = {
    trumpet: { name: '여리고의 나팔', icon: 'trumpet', charge: 2, color: '#ffd166', verse: '수 6:20', desc: '적 탄환을 모두 지우고 주변 적을 크게 밀쳐 냅니다' },
    fire: { name: '엘리야의 불', icon: 'fire', charge: 3, color: '#ff8a3a', verse: '왕상 18:38', desc: '하늘에서 불이 내려 가까운 적 6명을 태웁니다' },
    sling: { name: '다윗의 물맷돌', icon: 'target', charge: 2, color: '#d8c8a8', verse: '삼상 17:49', desc: '가장 강한 적에게 돌을 날려 큰 피해와 기절' },
    torch: { name: '기드온의 횃불', icon: 'candle', charge: 2, color: '#ffe08a', verse: '삿 7:20', desc: '항아리를 깨뜨린 빛으로 모든 적을 3초간 기절' },
    manna: { name: '만나 항아리', icon: 'jar', charge: 3, color: '#f0e0b0', verse: '출 16:33', desc: '체력 40% 회복 + 3초 무적' },
    staff: { name: '모세의 지팡이', icon: 'wand', charge: 2, color: '#6fd3ff', verse: '출 14:21', desc: '조준 방향으로 바다를 가르는 거대한 물결' },
  };
  G.randomRelic = () => G.pick(Object.keys(G.RELICS));
  WP.giveRelic = function (id, x, y) { this.pickups.push({ kind: 'relic', id, x: G.clamp(x, 60, this.w - 60), y: G.clamp(y, 60, this.h - 60), t: 0, drop: true }); G.sfx('loot'); };
  WP.useRelic = function () {
    const b = this.run.build, P = this.player, r = b.relic; if (!r || P.dead) return;
    const R = G.RELICS[r.id];
    if (r.ch < R.charge) { G.sfx('deny'); G.fx.text(P.x, P.y - 70, `충전 ${r.ch}/${R.charge}`, '#ddd', 16); return; }
    r.ch = 0; G.fx.iconPop(P.x, P.y, 100, R.icon, 46); G.fx.pillar(P.x, P.y, R.color, 0.6, 60, 500); G.buzz(30);
    const near = (n, rad) => this.enemies.filter(e => e.alive && G.dist(e, P) < rad).sort((a, c) => G.dist(a, P) - G.dist(c, P)).slice(0, n);
    if (r.id === 'trumpet') { this.clearEnemyShots(); this.circleHit(P.x, P.y, 340, 22, { kb: 560 }); for (let i = 0; i < 3; i++) this.later(i * 0.1, () => G.fx.ring(P.x, P.y, 20, 360 + i * 60, '#ffd166', 0.5, 10)); G.fx.shake(12); G.fx.punch(0.08); G.sfx('boom'); }
    if (r.id === 'fire') near(6, 700).forEach((e, i) => this.later(i * 0.12, () => { if (!e.alive) return; G.fx.pillar(e.x, e.y, '#ffb040', 0.6, 64, 800); this.circleHit(e.x, e.y, 80, 45 + this.tier * 6, { kb: 120 }); if (e.alive) e.burn = { t: 4, tick: 0.5, dps: 10 + this.tier * 3 }; this.decal('scorch', e.x, e.y, { r: 50 }); G.fx.shake(5); G.sfx('boom'); }));
    if (r.id === 'sling') { const t = this.enemies.filter(e => e.alive).sort((a, c) => c.hp - a.hp)[0]; const a = t ? G.ang(P, t) : P.aim; this.shoot({ x: P.x, y: P.y, ang: a, spd: 1000, dmg: 140 + this.tier * 20, r: 16, kind: 'orb', color: '#d8c8a8', life: 1.2, team: 'p', stun: 2, homing: 6 }); G.sfx('heavy'); }
    if (r.id === 'torch') { for (const e of this.enemies) if (e.alive) { if (e.isBoss) e.rest = (e.rest || 0) + 1.6; else e.stun = Math.max(e.stun || 0, 3); G.fx.spark(e.x, e.y, '#fff1c8', 6, 120, 0.5, 3, { z: 40, shape: 'star' }); } G.fx.flash('#fff6d0', 0.6); G.fx.burstRays(P.x, P.y, 40, '#ffe08a', 18, 520, 0.7); this.decal('shards', P.x + 20, P.y, { col: '#a8653a' }); G.sfx('break'); }
    if (r.id === 'manna') { P.heal(P.st.maxHp * 0.4); P.inv = Math.max(P.inv, 3); G.fx.spark(P.x, P.y, '#f6e8c0', 24, 140, 1, 3, { z: 20, g: -120, up: 1.6, shape: 'star' }); G.sfx('heal'); }
    if (r.id === 'staff') { for (let i = -1; i <= 1; i++) this.shoot({ x: P.x, y: P.y, ang: P.aim + i * 0.18, spd: 760, dmg: 38 + this.tier * 5, r: 46, kind: 'wave', pierce: 99, life: 0.8, team: 'p', color: 'rgba(110,200,255,0.9)' }); G.fx.shake(7); G.sfx('heavy'); }
  };
  // 방 정리 → 충전
  const orc = WP.onRoomClear;
  WP.onRoomClear = function () {
    const r = this.run.build.relic; if (r) { const R = G.RELICS[r.id]; if (r.ch < R.charge) { r.ch++; if (r.ch >= R.charge) { G.fx.text(this.player.x, this.player.y - 120, `${R.name} 준비 완료`, R.color, 18, true, { icon: R.icon }); } } }
    if (this.trial) { this.rewardQueue.push('relic'); this.rewardQueue.push('item'); G.fx.text(this.player.x, this.player.y - 140, '시험을 이겨냈다!', '#ffd166', 26, true); }
    return orc.call(this);
  };
  const oaw = WP.applyReward;
  WP.applyReward = function (k) {
    if (k === 'relic') { G.sfx('pick'); this.giveRelic(G.randomRelic(), this.w / 2, this.h * 0.5 + 30); this.later(0.5, () => this.nextReward()); return; }
    return oaw.call(this, k);
  };
  const onr = WP.nextReward;
  WP.nextReward = function () {
    if (this.rewardQueue[0] === 'relic') { this.rewardQueue.shift(); this.pickups.push({ kind: 'orb', reward: 'relic', icon: 'seal', color: '#ffb84a', x: this.w / 2, y: this.h * 0.5, t: 0 }); return; }
    return onr.call(this);
  };

  // ═════ 2. 문 선택지에 특별한 방 추가
  G.REWARD_ICON.chapel = ['pray', '#ffe9a8', '기도원'];
  G.REWARD_ICON.well = ['drop', '#7fd8ff', '생수의 우물'];
  G.REWARD_ICON.vault = ['chest', '#ffcf6a', '보물 창고'];
  G.REWARD_ICON.trial = ['swords', '#ff7a6a', '시험의 방'];
  G.REWARD_ICON.journey = ['door', '#ffe08a', '여정 떠나기'];
  WP.spawnDoors = (orig => function () {
    const next = G.ROOMS[this.roomIdx + 1];
    if (this.type === 'hub' || this.type === 'boss' || next !== 'fight' && next !== 'elite') return orig.call(this);
    orig.call(this);
    if (this.doors.length === 2 && next === 'fight' && G.chance(this.player.st.davidKey ? 1 : 0.8)) {
      const d = this.doors[G.randi(0, 1)]; d.reward = G.pick(['altar', 'chapel', 'well', 'vault', 'trial', G.chance(0.5) ? 'chapel' : 'well']);
    }
  })(WP.spawnDoors);

  // ═════ 3. 특별한 방 차리기 (World 생성 직후)
  WP.setupSpecial = function () {
    const k = this.eventKind, w = this.w, h = this.h;
    this.props3 = [];
    if (k === 'chapel') {
      this.chapel = { x: w / 2, y: h * 0.33, used: false };
      for (let r = 0; r < 3; r++) for (const s of [-1, 1]) this.props3.push({ kind: 'pew', x: w / 2 + s * 170, y: h * 0.5 + r * 90 });
      this.npc = { x: w / 2, y: h * 0.33, kind: 'priest' };
    }
    if (k === 'well') { this.well = { x: w / 2, y: h * 0.42, tosses: 0, max: 6 }; }
    if (k === 'vault') {
      const y = h * 0.42, T3 = [['wood', 0, '#a8743f'], ['silver', 30, '#c9d3dc'], ['gold', 70, '#ffcf3f']];
      this.chests = T3.map(([tier, cost, col], i) => ({ x: w / 2 + (i - 1) * 230, y, tier, cost, col, state: 'closed', openT: 0 }));
    }
  };
  const ARES = { chapel: 1, well: 1, vault: 1 };
  G.isEventReward = k => !!ARES[k];

  // ═════ 4. 상호작용 (가장 가까운 것 하나)
  WP.updateNear = function (c) {
    const P = this.player, L = [];
    if (this.merchant) L.push({ o: this.merchant, kind: 'shop', label: '상점 열기', short: '상점', icon: 'shop', act: () => this.g.openShop() });
    if (this.altar && !this.altar.used) L.push({ o: this.altar, kind: 'altar', label: '기도하기', short: '기도', icon: 'pray', act: () => this.g.openAltar() });
    if (this.chapel && !this.chapel.used) L.push({ o: this.chapel, kind: 'chapel', label: '기도원 장로와 대화', short: '기도', icon: 'pray', act: () => this.openChapel() });
    if (this.well && this.well.tosses < this.well.max) L.push({ o: this.well, kind: 'well', label: `동전 던지기 (15골드)`, short: '던지기', icon: 'coin', act: () => this.tossCoin() });
    if (this.chests) for (const ch of this.chests) if (ch.state === 'closed') L.push({ o: ch, kind: 'chest', label: ch.cost ? `상자 열기 (${ch.cost}골드)` : '상자 열기 (무료)', short: '열기', icon: 'chest', act: () => this.openChest(ch) });
    if (this.stations) for (const s of this.stations) L.push({ o: s, kind: 'station', label: s.label, short: s.short, icon: s.icon, act: s.act });
    let best = null, bd = 120;
    for (const q of L) { const d = Math.hypot(P.x - q.o.x, P.y - q.o.y); if (d < bd) { bd = d; best = q; } }
    this.near = best ? best.kind : null; this.nearLabel = best && best.label; this.nearShort = best && best.short; this.nearIcon = best && best.icon; this.interactObj = best && best.o;
    if (best && c && c.interact && !this.enemies.some(e => e.alive && !e.dummy)) best.act();
  };

  // ── 기도원
  WP.openChapel = function () {
    const g = this.g, P = this.player, b = this.run.build; g.mode = 'menu';
    const cards = Object.keys(b.cards).filter(id => b.cards[id] > 0 && G.CARD[id]);
    G.ui.show(`<div class="screen"><div class="sub">"너희 중에 병든 자가 있느냐 저는 교회의 장로들을 청할 것이요" (약 5:14)</div><h2>🙏 기도원</h2><div class="sub">장로에게 한 가지를 부탁할 수 있습니다</div>
      <div class="row">
        <button class="dcard" data-nav data-act="hands" style="--c:#ffe9a8"><div class="d-name">안수 기도</div><div class="d-sub">대가 없음</div><ul><li>${cards.length ? '가진 축복 하나가 한 단계 더 강해짐' : '새 축복 카드 1장'}</li></ul></button>
        <button class="dcard" data-nav data-act="fast" style="--c:#e5484d"><div class="d-name">금식 기도</div><div class="d-sub">최대 체력 -12 (영구)</div><ul><li>희귀 이상 축복 3장 중 1장</li><li>성물 하나 받기</li></ul></button>
        <button class="dcard" data-nav data-act="praise" style="--c:#7bd389"><div class="d-name">감사 찬양</div><div class="d-sub">대가 없음</div><ul><li>체력 100% 회복</li><li>물약 +1</li></ul></button>
      </div><button class="btn small" data-nav data-act="leave">그냥 나가기</button></div>`, {
      hands: () => { this.chapel.used = true; g.resume(); if (cards.length) { const id = G.pick(cards); b.cards[id]++; P.recalc(); const c = G.CARD[id]; G.ui.toast(`🙏 <b>${c.name}</b> 강화 (×${b.cards[id]})`); G.fx.pillar(P.x, P.y, '#ffe9a8', 0.9, 80, 600); G.sfx('levelup'); } else g.offerCards(); },
      fast: () => { this.chapel.used = true; b.fast = (b.fast || 0) + 1; P.recalc(); g.resume(); this.giveRelic(G.randomRelic(), this.chapel.x, this.chapel.y + 90); g.offerCards(null, { rare: true }); },
      praise: () => { this.chapel.used = true; g.resume(); P.heal(P.st.maxHp); b.potions = Math.min(P.st.maxPotions, b.potions + 1); G.fx.pillar(P.x, P.y, '#7CFC9A', 0.9, 80, 600); G.sfx('heal'); G.ui.toast('🙏 체력 모두 회복 · 물약 +1'); },
      leave: () => g.resume(),
    }, () => g.resume());
  };
  // ── 생수의 우물 (동전을 던지면 무언가 일어난다)
  WP.tossCoin = function () {
    const P = this.player, b = this.run.build, wl = this.well;
    if (b.gold < 15) { G.sfx('deny'); G.fx.text(P.x, P.y - 70, '골드 부족', '#ddd', 16); return; }
    if (this._tossCd > this.time) return; this._tossCd = this.time + 0.7;
    b.gold -= 15; wl.tosses++; G.sfx('coin');
    G.fx.spark(wl.x, wl.y, '#ffd84a', 6, 80, 0.5, 3, { z: 40, shape: 'star' });
    this.later(0.45, () => {
      G.fx.ring(wl.x, wl.y, 6, 70, '#9fe0ff', 0.5, 4); G.fx.spark(wl.x, wl.y, '#bfefff', 14, 140, 0.6, 3, { z: 20, g: 400, up: 2 });
      const roll = Math.random();
      if (roll < 0.3) G.fx.text(wl.x, wl.y - 90, '…동전이 물속으로 가라앉았다', '#9fc8e0', 17);
      else if (roll < 0.5) { P.heal(P.st.maxHp * 0.2); G.fx.text(wl.x, wl.y - 90, '생수가 솟아오른다! 체력 회복', '#7CFC9A', 18, true); G.sfx('heal'); }
      else if (roll < 0.68) { for (let i = 0; i < 6; i++) this.dropGold(wl.x, wl.y + 30, 5); G.fx.text(wl.x, wl.y - 90, '갑절로 돌아왔다!', '#ffd84a', 18, true); }
      else if (roll < 0.8) { b.potions = Math.min(P.st.maxPotions, b.potions + 1); G.fx.text(wl.x, wl.y - 90, '물약 +1', '#7be3a5', 18, true, { icon: 'potion' }); }
      else if (roll < 0.92) { this.g.offerCards(); }
      else { this.giveRelic(G.randomRelic(), wl.x, wl.y + 90); G.fx.text(wl.x, wl.y - 90, '우물 속에서 성물이 떠올랐다!', '#ffb84a', 20, true); G.fx.pillar(wl.x, wl.y, '#ffb84a', 0.8, 70, 600); }
      if (wl.tosses >= wl.max) G.fx.text(wl.x, wl.y - 120, '우물이 잔잔해졌다', '#cfe8ff', 16);
    });
  };
  // ── 보물 창고 (하나만 열 수 있다 · 탐심은 금물)
  WP.openChest = function (ch) {
    const b = this.run.build, P = this.player;
    if (b.gold < ch.cost) { G.sfx('deny'); G.fx.text(P.x, P.y - 70, '골드 부족', '#ddd', 16); return; }
    b.gold -= ch.cost; ch.state = 'open'; ch.openT = 0;
    for (const o of this.chests) if (o !== ch && o.state === 'closed') { o.state = 'locked'; G.fx.dust(o.x, o.y, 8, 'rgba(80,70,60,0.6)'); }
    G.fx.burstRays(ch.x, ch.y, 30, ch.col, 14, 200, 0.6); G.fx.pillar(ch.x, ch.y, ch.col, 0.7, 60, 500); G.sfx('loot'); G.fx.shake(4);
    const rar = { wood: G.chance(0.6) ? 'common' : 'rare', silver: G.chance(0.6) ? 'rare' : 'epic', gold: G.chance(0.55) ? 'epic' : 'legend' }[ch.tier];
    this.later(0.35, () => {
      this.dropItem(ch.x, ch.y + 70, G.makeItem({ tier: this.tier + (ch.tier === 'gold' ? 1 : 0), cls: b.cls, rar }));
      for (let i = 0; i < (ch.tier === 'wood' ? 6 : 3); i++) this.dropGold(ch.x, ch.y + 30, 3 + this.tier);
      if ((ch.tier === 'silver' && G.chance(0.35)) || ch.tier === 'gold') this.giveRelic(G.randomRelic(), ch.x + 60, ch.y + 80);
    });
    G.ui.toast(ch.tier === 'gold' ? '황금 상자가 열렸다! 나머지 상자는 잠겼다' : '상자가 열렸다 — 나머지 상자는 잠겼다');
  };

  // ═════ 5. 걸어다니는 순례자의 쉼터
  G.HUB_STAGE = { id: 'hub', no: 0, name: '순례자의 쉼터', verse: '', special: true, theme: { deco: 'door' }, mobs: [], boss: null, overcome: '', praise: '', rebuke: '' };
  WP.setupHub = function () {
    const w = this.w, h = this.h, g = this.g, m = G.save.data.meta;
    this.state = 'hub'; this.player.x = w / 2; this.player.y = h - 120;
    this.doors.push({ x: w / 2, y: 0, reward: 'journey', open: true, openT: 9 });
    this.props3 = [{ kind: 'lectern', x: w * 0.78, y: h * 0.38 }, { kind: 'templeAltar', x: w * 0.22, y: h * 0.38 }, { kind: 'board', x: w * 0.22, y: h * 0.74 }, { kind: 'scrollStand', x: w * 0.78, y: h * 0.74 }];
    this.npc = { x: w / 2 + 110, y: h * 0.52, kind: 'guide' };
    const tips = ['일곱 교회는 순서에 상관없이, 정화한 교회 수만큼 적이 강해진다네.', '교회는 큰 마름모 모양의 순례길이라네. M키(터치: 지도 버튼)로 앞길을 보고 ↖ ↗ 문을 고르게.', '자동 조준이 불편하면 공격 버튼 옆 조준 버튼(PC는 T)으로 끌 수 있다네.', '큰 칼은 세 번째 공격을 꾹 누르면 모을 수 있다네. 세 단계까지!', '처음엔 대시가 없다네. 강한 적이나 보스를 쓰러뜨리면 독수리 날개를 얻지.', '기술로 표식을 남기고 기본 공격으로 터뜨려 보게. 모은 공격으로 터뜨리면 더 강하지.', '각 무기에는 두 가지 기술이 있다네. 교회의 약속을 셋, 여섯 받을 때마다 자라나지.', '멀리서 쏘면 약하고, 붙어서 벨수록 강하다네. 피하면서 다가가게.', '항아리·상자·통은 부술 수 있어. 가끔 금화나 생명이 나오지.', '가시 발판과 불기둥은 적에게도 아프다네. 유인해 보게.'];
    this.stations = [
      { x: w * 0.22, y: h * 0.38, label: `성전 강화 (달란트 ${m.talents})`, short: '강화', icon: 'temple', act: () => { g.mode = 'menu'; G.ui.talents(); } },
      { x: w * 0.78, y: h * 0.38, label: '도감 보기', short: '도감', icon: 'book', act: () => { g.mode = 'menu'; G.ui.codex('bosses'); } },
      { x: w * 0.22, y: h * 0.74, label: '설정 · 저장 슬롯', short: '설정', icon: 'gear', act: () => { g.mode = 'menu'; G.ui.hubMenu(); } },
      { x: w * 0.78, y: h * 0.74, label: '프롤로그 다시 보기', short: '이야기', icon: 'scroll', act: () => G.story.play(G.STORY.prologue, () => G.ui.hub()) },
      { x: this.npc.x, y: this.npc.y, label: '늙은 순례자와 대화', short: '대화', icon: 'hand', act: () => { this._tip = ((this._tip ?? -1) + 1) % tips.length; G.ui.toast(`<b>늙은 순례자</b> "${tips[this._tip]}"`); } },
    ];
  };
  G.game.toHub = function () {
    if (this.world && G.R3.dispose) G.R3.dispose(this.world);
    G.ui.hide(); G.fx.reset(); G.touch.reset && G.touch.reset();
    const build = this.newBuild('normal'); build.hp = 9999;
    this.run = { diff: 'normal', cleared: [], classPicked: false, hub: true, stats: { kills: 0, dealt: 0, taken: 0, gold: 0, time: 0, bosses: 0 }, build };
    this.player = new G.Player(build); this.player.hp = this.player.st.maxHp;
    this.world = new G.World(this, G.HUB_STAGE, 0, 'hub'); this.mode = 'play'; this.inHub = true;
    G.music.play('title');
  };
  // 기존 메뉴형 쉼터는 '설정 · 저장 슬롯' 메뉴로
  G.ui.hubMenu = G.ui.hub;
  G.ui.hub = function () { if (G.game.inHub && G.game.world && G.game.world.type === 'hub') { G.game.resume(); G.game.world.setupHubLabels && 0; const m = G.save.data.meta; const st = G.game.world.stations; if (st) st[0].label = `성전 강화 (달란트 ${m.talents})`; } else G.game.toHub(); };
  // 쉼터에서 여정의 문으로 걸어 들어가면
  const oer = G.game.enterRoom;
  G.game.enterRoom = function (reward) {
    if (reward === 'journey') {
      const W = this.world; W.player.y = 120; W.player.vy = 300;
      const r = G.save.data.run; this.mode = 'menu';
      if (r) G.ui.show(`<div class="screen"><h2>여정의 문</h2><div class="sub">진행 중인 여정이 있습니다</div><div class="menu">
        <button class="btn primary" data-nav data-act="cont">이어하기 <small>${G.CLASSES[r.build.cls].name} · ${G.DIFFS[r.diff].name} · 정화 ${r.cleared.length}/10</small></button>
        <button class="btn" data-nav data-act="new">새 여정 (기존 여정 포기)</button><button class="btn small" data-nav data-act="back">쉼터로</button></div></div>`,
        { cont: () => { this.inHub = false; this.continueRun(); }, new: () => { if (!confirm('진행 중인 여정이 사라집니다. 새로 시작할까요?')) return; G.ui.diff(); }, back: () => this.resume() }, () => this.resume());
      else G.ui.diff();
      return;
    }
    return oer.call(this, reward);
  };
  const onr2 = G.game.newRun; G.game.newRun = function (d) { this.inHub = false; if (this.world && G.R3.dispose) G.R3.dispose(this.world); this.world = null; return onr2.call(this, d); };
  const ocr = G.game.continueRun; G.game.continueRun = function () { this.inHub = false; if (this.world && G.R3.dispose) G.R3.dispose(this.world); this.world = null; return ocr.call(this); };
  const ops = G.game.pause; G.game.pause = function () { if (this.inHub) { this.mode = 'menu'; G.ui.hubMenu(); return; } return ops.call(this); };
  G.game.autoPause = function () { if (this.mode === 'play' && G.settings.autoPause && !this.inHub) this.pause(); };
  // 금식 기도: 최대 체력 영구 감소
  const orc2 = G.Player.prototype.recalc;
  G.Player.prototype.recalc = function () { orc2.call(this); const f = this.b.fast || 0; if (f) { this.st.maxHp = Math.max(30, this.st.maxHp - 12 * f); if (this.b.hp > this.st.maxHp) this.b.hp = this.st.maxHp; } };

  // ═════ 5-1. 정예 적의 특성 (건전·아이작식 챔피언)
  G.ELITE_AFFIX = {
    swift: { name: '날랜', col: '#7fe0ff', apply: e => { e.spd *= 1.45; } },
    armored: { name: '갑옷 입은', col: '#c9d3dc', apply: e => { e.armor = 0.4; } },
    split: { name: '분열하는', col: '#9a7aff', apply: e => { e.split = 1; } },
    thorn: { name: '가시 돋친', col: '#ff8a5a', apply: e => { e.thorn = 1; } },
  };
  const osm = WP.spawnMob;
  WP.spawnMob = function (look, x, y, fe) {
    const e = osm.call(this, look, x, y, fe);
    if (e.elite && !e.isBoss) { const k = G.pick(Object.keys(G.ELITE_AFFIX)), A = G.ELITE_AFFIX[k]; e.affix = k; A.apply(e); e.name = `${A.name} ${e.name}`; }
    return e;
  };
  const oeh = G.Enemy.prototype.hurt;
  G.Enemy.prototype.hurt = function (d, W, o = {}) {
    if (this.armor) { d *= 1 - this.armor; if (Math.random() < 0.3) G.fx.spark(this.x, this.y, '#e8eef4', 3, 160, 0.25, 2, { z: 30 }); }
    if (this.thorn && this.alive && Math.random() < 0.3 && (!this._thT || W.time - this._thT > 0.6)) { this._thT = W.time; const a = G.ang(this, W.player); for (let i = -1; i <= 1; i++) W.ebullet(this, a + i * 0.35, 240, this.dmg * 0.6, { color: '#ff8a5a' }); }
    return oeh.call(this, d, W, o);
  };
  const okl = WP.kill;
  WP.kill = function (e) {
    const sp = e.split && !e.dead;
    okl.call(this, e);
    if (sp) for (let i = 0; i < 3; i++) { const m = this.spawnMob({ t: 'swarm', name: '분열체', c: e.look.c, a: e.look.a, hat: 'antenna' }, e.x + G.rand(-30, 30), e.y + G.rand(-20, 20)); m.spawn = 0.15; }
  };
  // 상태 색조 (3D에서도 보이도록 매 프레임 계산)
  const oue = WP.updateEnv;
  WP.updateEnv = function (dt) {
    oue.call(this, dt);
    for (const e of this.enemies) e.tint = e.burn ? ['#ff6a1a', 0.2 + Math.sin(this.time * 18) * 0.08] : e.poison ? ['#4ad070', 0.25] : e.slowT > 0 ? ['#8a6aff', 0.22] : e.stun > 0.3 ? ['#fff1c8', 0.18] : e.affix ? [G.ELITE_AFFIX[e.affix].col, 0.14 + Math.sin(this.time * 4) * 0.05] : null;
  };
  // ═════ 6-0. 2D 대체 화면용 표시 (WebGL이 없을 때)
  const oeg = WP.drawEnvGround;
  WP.drawEnvGround = function (ctx, t, L) {
    oeg.call(this, ctx, t, L);
    if (G.R3.ok && !G.no3D) return;
    const objs = [].concat(this.stations || [], this.chests || [], this.well ? [this.well] : [], this.chapel ? [this.chapel] : []);
    for (const o of objs) { G.softDisc(ctx, o.x, o.y, 50, '#ffe08a', 0.25); G.drawIcon(ctx, o.icon || (o.tier ? 'chest' : o.tosses !== undefined ? 'drop' : 'pray'), o.x, o.y - 20, 44); }
  };
  // ═════ 6. 성물 줍기
  const oup = WP.updatePickups;
  WP.updatePickups = function (dt) {
    const P = this.player, b = this.run.build;
    for (const p of this.pickups) if (p.kind === 'relic' && p.t > 0.6 && Math.hypot(P.x - p.x, P.y - p.y) < 36) {
      p.got = true; const old = b.relic; b.relic = { id: p.id, ch: G.RELICS[p.id].charge };
      if (old) this.pickups.push({ kind: 'relic', id: old.id, x: p.x + 50, y: p.y + 30, t: 0 });
      const R = G.RELICS[p.id]; G.sfx('levelup'); G.fx.burstRays(P.x, P.y, 50, R.color, 14, 220, 0.6); G.fx.pillar(P.x, P.y, R.color, 0.8, 70, 600);
      G.ui.toast(`<b style="color:${R.color}">${R.name}</b> 획득 — ${R.desc} (${G.input.usingTouch ? '성물 버튼' : G.input.usingPad ? 'Y' : 'F'})`);
    }
    return oup.call(this, dt);
  };
})();
