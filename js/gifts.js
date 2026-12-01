'use strict';
// ───────── v1.1: 은사 계열 · 공명 · 새 축복 · 연합 · 계열 문 · 카드 덜 퍼주기 ─────────
(() => {
  const WP = G.World.prototype, PP = G.Player.prototype;
  // ═════ 1. 여섯 계열
  G.FAMS = {
    fire: { name: '불', col: '#ff8a3a', icon: 'fire', verse: '행 2:3' },
    storm: { name: '번개', col: '#8fc8ff', icon: 'bolt', verse: '계 4:5' },
    water: { name: '생수', col: '#5fd0ff', icon: 'drop', verse: '요 7:38' },
    rock: { name: '반석', col: '#d8bf8a', icon: 'shield', verse: '시 18:2' },
    wind: { name: '바람', col: '#9ff0cf', icon: 'wind', verse: '요 3:8' },
    glory: { name: '영광', col: '#ffd34d', icon: 'star', verse: '출 40:34' },
  };
  const FAM_OF = {
    might: 'glory', swift: 'wind', vigor: 'rock', haste: 'storm', crit: 'storm', wind: 'wind', focus: 'wind', loaves: 'water', spring: 'water', armor: 'rock',
    fire: 'fire', thunder: 'storm', wings: 'rock', vine: 'water', rush: 'wind', thorns: 'rock', righthand: 'glory', trumpet: 'glory', lamps: 'fire', lion: 'glory',
    eyesalve: 'storm', davidkey: 'glory', escape: 'wind', harvest: 'storm', refiner: 'fire', pillarfire: 'fire', jericho: 'glory', elijah: 'fire', sling: 'rock', samson: 'glory', gideon: 'fire', swine: 'wind', esther: 'rock', mannafall: 'water', tongues: 'fire', redsea: 'water', ravens: 'water',
  };
  // ═════ 2. 새 축복 18장
  const C = (id, fam, rar, icon, name, desc, mod, max = 3, verse = '') => ({ id, cls: 'all', fam, rar, icon, name, desc, mod, max, verse });
  const NEW = [
    C('coal', 'fire', 'c', '🔥', '제단의 숯불', '모든 공격에 약한 화상 · 화상 피해 +20%', (s, n) => s.burn += 0.2 * n, 3, '사 6:6'),
    C('furnace', 'fire', 'r', '🔥', '풀무불', '화상 입은 적이 받는 모든 피해 +25%', (s, n) => s.furnace += 0.25 * n, 2, '단 3:19'),
    C('chariot', 'fire', 'e', '🐎', '불말과 불병거', '대시가 불꽃 돌진이 되어 지나간 적에게 화상과 피해', (s, n) => { s.dashDmg += n; s.dashBurn = 1; }, 2, '왕하 2:11'),
    C('fallen', 'storm', 'r', '🌩️', '번개같이 떨어지는', '치명타 때 번개가 가까운 적 2명에게 튐', (s, n) => s.critBolt += n, 2, '눅 10:18'),
    C('sevenspirit', 'storm', 'e', '⚡', '하나님의 일곱 영', '공격속도 +15% · 연쇄 번개 확률 +15%', (s, n) => { s.atkSpd *= 1 + 0.15 * n; s.chain += 0.15 * n; }, 2, '계 4:5'),
    C('watch', 'storm', 'c', '🎯', '깨어 있으라', '치명타 확률 +5% · 공격속도 +6%', (s, n) => { s.crit += 0.05 * n; s.atkSpd *= 1 + 0.06 * n; }, 3, '마 24:42'),
    C('siloam', 'water', 'c', '💧', '실로암 못', '모든 회복량 +25% · 물약 최대 +1', (s, n) => { s.healMul += 0.25 * n; s.maxPotions += n; }, 2, '요 9:7'),
    C('baptism', 'water', 'r', '🕊️', '물에서 올라오실 때', '방에 들어서면 3초 동안 무적', (s, n) => s.baptism += n, 1, '마 3:16'),
    C('jordan', 'water', 'e', '🌊', '요단강이 멈추고', '체력이 거의 가득할 때 공격력 +25% · 싸우는 동안 초당 체력 1 회복', (s, n) => s.jordan += n, 2, '수 3:16'),
    C('nissi', 'rock', 'r', '🚩', '여호와 닛시', '보호막이 남아 있는 동안 공격력 +20%', (s, n) => s.nissi += 0.2 * n, 2, '출 17:15'),
    C('corner', 'rock', 'c', '🧱', '모퉁잇돌', '최대 체력 +30', (s, n) => s.maxHp += 30 * n, 3, '시 118:22'),
    C('firewall', 'rock', 'e', '🔥', '불 성곽', '맞으면 주변에 불의 고리가 터짐 (2초마다)', (s, n) => s.firewall += n, 2, '슥 2:5'),
    C('eagle', 'wind', 'r', '🦅', '독수리 날개 치며', '대시 후 1.2초 동안 피해 +30%', (s, n) => s.eagle += 0.3 * n, 2, '사 40:31'),
    C('whirl', 'wind', 'e', '🌪️', '회오리바람', '대시가 끝나는 곳에 회오리가 적을 빨아들임', (s, n) => s.whirl += n, 2, '왕하 2:1'),
    C('feet', 'wind', 'c', '👣', '아름다운 발', '이동속도 +8% · 대시 쿨타임 -10%', (s, n) => { s.moveSpd *= 1 + 0.08 * n; s.dashCd *= Math.pow(0.9, n); }, 3, '롬 10:15'),
    C('shekinah', 'glory', 'e', '✨', '영광의 구름', '특수기 피해 +40% · 특수기를 쓰면 0.6초 무적', (s, n) => { s.skillDmg *= 1 + 0.4 * n; s.shekinah = 1; }, 2, '출 40:34'),
    C('transfig', 'glory', 'r', '🌟', '변화산의 빛', '레벨 1마다 공격력 +1.5%', (s, n) => s.transfig += 0.015 * n, 2, '마 17:2'),
    C('hosanna', 'glory', 'c', '🌿', '호산나', '정예를 쓰러뜨리면 50% 확률로 다시 뽑기 +1 · 골드 +10%', (s, n) => { s.hosanna += 0.5 * n; s.goldMul += 0.1 * n; }, 2, '요 12:13'),
  ];
  // 연합 (서로 다른 계열 두 장이 모이면)
  const D = (id, icon, name, desc, mod, req, verse = '') => ({ id, cls: 'all', fam: 'duo', rar: 'd', icon, name, desc, mod, max: 1, verse, req });
  const DUO = [
    D('steam', '♨️', '불과 물 · 증기', '불붙은 적을 쓰러뜨리면 체력 3 회복 · 화상 피해 +30%', s => { s.steam = 1; s.burn *= 1.3; }, ['fire', 'spring'], '사 43:2'),
    D('tempest', '⛈️', '번개와 바람 · 폭풍', '대시하면 주변 적 셋에게 번개', s => s.tempest = 1, ['thunder', 'wind'], '시 18:14'),
    D('zion', '🏔️', '반석과 영광 · 시온', '보호막이 깨질 때 충격파 · 공격력 +10%', s => { s.zion = 1; s.atk *= 1.1; }, ['armor', 'might'], '시 48:2'),
    D('horeb', '🪨', '반석과 생수 · 호렙', '방 정리 시 체력 12% 회복 · 보호막 +1', s => { s.roomHealPct += 0.12; s.roomShield += 1; }, ['vigor', 'spring'], '출 17:6'),
    D('pentecost', '🔥', '바람과 불 · 오순절', '대시 불길이 두 배로 커지고 불의 혀 확률 +15%', s => { s.fireTrail += 2; s.tongues += 0.15; }, ['pillarfire', 'wind'], '행 2:2-3'),
    D('sinai', '⛰️', '영광과 번개 · 시내산', '여리고 충격파에 번개가 함께 떨어짐 · 치명타 +8%', s => { s.sinai = 1; s.crit += 0.08; }, ['jericho', 'thunder'], '출 19:16'),
  ];
  const li = G.CARDS.findIndex(c => c.id === 'legacy');
  G.CARDS.splice(li, 0, ...NEW, ...DUO); for (const c of NEW.concat(DUO)) G.CARD[c.id] = c;
  for (const c of G.CARDS) if (!c.fam) c.fam = FAM_OF[c.id] || (c.rar === 'd' ? 'duo' : c.cls === 'all' ? 'glory' : 'class');
  const obs = G.baseStats;
  G.baseStats = () => Object.assign(obs(), { furnace: 0, dashBurn: 0, critBolt: 0, baptism: 0, jordan: 0, nissi: 0, firewall: 0, eagle: 0, whirl: 0, shekinah: 0, transfig: 0, hosanna: 0, steam: 0, tempest: 0, zion: 0, sinai: 0, res: {} });

  // ═════ 3. 공명: 같은 계열을 3장 · 6장 모으면
  G.RESO = {
    fire: [['모든 공격에 약한 화상', s => s.burn += 0.15], ['불붙은 적이 쓰러지면 폭발', s => s.fireBurst = 1]],
    storm: [['연쇄 번개 확률 +15%', s => s.chain += 0.15], ['치명타 확률 +12% · 번개 피해 +50%', s => { s.crit += 0.12; s.chainMul *= 1.5; }]],
    water: [['모든 회복량 +30%', s => s.healMul += 0.3], ['방 정리 시 체력 12% 회복', s => s.roomHealPct += 0.12]],
    rock: [['받는 피해 -10%', s => s.dmgTaken *= 0.9], ['방마다 보호막 +2', s => s.roomShield += 2]],
    wind: [['대시 쿨타임 -20%', s => s.dashCd *= 0.8], ['대시 +1회 · 대시가 적을 벰', s => { s.dashCharges += 1; s.dashDmg += 1; }]],
    glory: [['공격력 +12%', s => s.atk *= 1.12], ['치명타 피해 +40% · 처치 시 공격력 버프', s => { s.critDmg += 0.4; s.mightRush = 1; }]],
  };
  G.famCount = b => { const n = {}; for (const [id, k] of Object.entries(b.cards || {})) { const c = G.CARD[id]; if (c && G.FAMS[c.fam] && k) n[c.fam] = (n[c.fam] || 0) + k; } return n; };
  const orc = PP.recalc;
  PP.recalc = function () {
    orc.call(this);
    const b = this.b, s = this.st; if (!b || !b.cards) return;
    const n = G.famCount(b); b.reso = b.reso || {};
    for (const [f, k] of Object.entries(n)) {
      const R = G.RESO[f]; s.res[f] = k;
      if (k >= 3) R[0][1](s); if (k >= 6) R[1][1](s);
      const lv = k >= 6 ? 2 : k >= 3 ? 1 : 0;
      if (lv > (b.reso[f] || 0)) { b.reso[f] = lv; const F = G.FAMS[f]; setTimeout(() => G.ui.toast(`<b style="color:${F.col}">${F.name}의 공명 ${lv === 2 ? 'Ⅱ' : 'Ⅰ'}</b> — ${R[lv - 1][0]}`), 400); }
    }
    if (s.transfig) s.atk *= 1 + s.transfig * (b.level || 1);
  };

  // ═════ 4. 효과 연결
  const odd = WP.dealDamage;
  WP.dealDamage = function (e, base, o = {}) {
    const P = this.player, s = P.st;
    if (e && !e.dummy) {
      if (s.furnace && e.burn) base *= 1 + s.furnace;
      if (s.jordan && P.hp >= s.maxHp * 0.9) base *= 1.25;
      if (s.nissi && P.shield > 0) base *= 1 + s.nissi;
      if (s.eagle && P.eagleT > 0) base *= 1 + s.eagle;
    }
    const d = odd.call(this, e, base, o);
    if (d && e && !e.dummy && this.lastCrit && s.critBolt && o.proc !== false) {
      const near = this.enemies.filter(q => q !== e && q.alive && G.dist(q, e) < 260).slice(0, 2 * s.critBolt);
      for (const q of near) { this.bolts.push({ x1: e.x, y1: e.y - 20, x2: q.x, y2: q.y - 20, t: 0.2, col: '#bfe0ff' }); this.rawDamage(q, d * 0.4, '#9ad0ff'); }
    }
    return d;
  };
  const okl = WP.kill;
  WP.kill = function (e) {
    const was = !e.dead, burning = !!e.burn; okl.call(this, e);
    if (!was || e.dummy) return;
    const P = this.player, s = P.st;
    if (s.steam && burning) P.heal(3, true);
    if (s.hosanna && e.elite && G.chance(s.hosanna)) { this.run.build.rerolls++; G.fx.text(P.x, P.y - 70, '다시 뽑기 +1', '#9ff0cf', 16); }
  };
  const oup = PP.update;
  PP.update = function (dt, W, c) {
    const was = this.dashT > 0, r = oup.call(this, dt, W, c), now = this.dashT > 0, s = this.st;
    if (this.eagleT > 0) this.eagleT -= dt;
    if (this.wallCd > 0) this.wallCd -= dt;
    if (!W) return r;
    if (now && s.dashBurn) for (const e of W.enemies) if (e.alive && G.dist(e, this) < e.r + 46) e.burn = { t: 3, tick: 0.5, dps: 8 + W.tier * 3 };
    if (!was && now && s.tempest) { const near = W.enemies.filter(e => e.alive && G.dist(e, this) < 360).slice(0, 3); for (const e of near) { W.bolts.push({ x1: this.x, y1: this.y - 30, x2: e.x, y2: e.y - 20, t: 0.2, col: '#bfe0ff' }); W.rawDamage(e, (14 + W.tier * 4) * s.atk, '#9ad0ff'); } }
    if (was && !now) {
      if (s.eagle) this.eagleT = 1.2;
      if (s.whirl) { const x = this.x, y = this.y; G.fx.ring(x, y, 180, 20, '#9ff0cf', 0.5, 6); for (const e of W.enemies) if (e.alive && !e.isBoss && G.dist(e, this) < 200) { const a = Math.atan2(y - e.y, x - e.x); e.kx += Math.cos(a) * 260; e.ky += Math.sin(a) * 260; } W.later(0.35, () => W.circleHit(x, y, 90, 18 + W.tier * 4, { proc: false })); }
    }
    if (s.jordan && W.state === 'fight' && !this.dead) { this.jAcc = (this.jAcc || 0) + dt; if (this.jAcc >= 1) { this.jAcc -= 1; this.heal(1, true); } }
    return r;
  };
  const osk = PP.skill;
  PP.skill = function (W) { const cd0 = this.skillCd, r = osk.call(this, W); if (this.skillCd > cd0 && this.st.shekinah) this.inv = Math.max(this.inv, 0.6); return r; };
  const ohu = PP.hurt;
  PP.hurt = function (dmg, W, sx, sy) {
    const sh0 = this.shield, hp0 = this.hp, r = ohu.call(this, dmg, W, sx, sy), s = this.st;
    if (W && (this.hp < hp0 || this.shield < sh0)) {
      if (s.firewall && !(this.wallCd > 0)) { this.wallCd = 2; G.fx.ring(this.x, this.y, 10, 130, '#ff8a3a', 0.4, 8); W.circleHit(this.x, this.y, 130, 20 + W.tier * 5, { kb: 260, proc: false }); for (const e of W.enemies) if (e.alive && G.dist(e, this) < 140) e.burn = { t: 3, tick: 0.5, dps: 6 + W.tier * 2 }; }
      if (s.zion && this.shield < sh0) { G.fx.ring(this.x, this.y, 10, 150, '#ffe9a0', 0.4, 8); W.circleHit(this.x, this.y, 150, 24 + W.tier * 5, { kb: 300, proc: false }); }
    }
    return r;
  };
  const oent = G.game.enter;
  G.game.enter = function (stage, idx, reward) {
    const fam = this.run && this.run.cardFam; if (this.run) this.run.cardFam = null;
    const r = oent.call(this, stage, idx, reward), W = this.world;
    if (W) { W.cardFam = fam || null; const s = this.player && this.player.st; if (s && s.baptism && W.type !== 'hub') this.player.inv = Math.max(this.player.inv, 3); }
    return r;
  };
  // 여리고 + 시내산: 충격파에 번개
  const oatk = PP.attack;
  PP.attack = function (W) { const n0 = this.atkN || 0, r = oatk.call(this, W); if (this.st.sinai && this.st.jericho && (this.atkN || 0) % 7 === 0 && this.atkN !== n0) { for (const e of W.enemies.filter(q => q.alive && G.dist(q, this) < 260).slice(0, 4)) { W.bolts.push({ x1: e.x, y1: e.y - 200, x2: e.x, y2: e.y - 10, t: 0.25, col: '#fff1c8' }); W.rawDamage(e, (20 + W.tier * 5) * this.st.atk, '#fff1a8'); } } return r; };

  // ═════ 5. 계열 문: '축복 카드' 문에 계열이 붙어, 그 계열 위주로 나옴
  G.pickFam = b => { const n = G.famCount(b), have = Object.keys(n); return have.length && G.chance(0.55) ? G.pick(have) : G.pick(Object.keys(G.FAMS)); };
  const ochk = WP.checkDoors;
  WP.checkDoors = function () { const P = this.player; for (const d of this.doors) if (d.open && Math.hypot(P.x - d.x, P.y - d.y) < P.r + (d.key === 'top' ? 34 : 26)) { this.run.cardFam = d.reward === 'card' ? d.fam || null : null; break; } return ochk.call(this); };
  const olay = WP.layDoors;
  WP.layDoors = function () { const r = olay.call(this); for (const d of this.doors) if (d.reward === 'card' && !d.fam) d.fam = G.pickFam(this.run.build); return r; };
  const oar = WP.applyReward;
  WP.applyReward = function (k) { if (k === 'card' && this.cardFam) this.g._fam = this.cardFam; if (k === 'key') { this.dropKey(this.player.x, this.player.y - 50); this.later(0.5, () => this.nextReward()); return; } return oar.call(this, k); };
  const onr = WP.nextReward;
  WP.nextReward = function () { if (this.rewardQueue[0] === 'key') { this.rewardQueue.shift(); this.dropKey(this.w / 2, this.h / 2); this.later(0.5, () => this.nextReward()); return; } return onr.call(this); };
  G.REWARD_ICON.key = ['key', '#ffd34d', '열쇠'];
  const ooc = G.game.offerCards;
  G.game.offerCards = function (cb, opt) { if (this._fam) { opt = Object.assign({}, opt, { fam: this._fam }); this._fam = null; } return ooc.call(this, cb, opt); };
  const orl = G.rollCards;
  G.rollCards = (build, n = 3, tier = 0, opt = {}) => {
    if (!opt.fam) return orl(build, n, tier, opt);
    const luck = (build.up && build.up.luck) || 0;
    let pool = G.CARDS.filter(c => (c.cls === 'all' || c.cls === build.cls) && (build.cards[c.id] || 0) < c.max && (!c.req || c.req.every(r => build.cards[r])));
    if (opt.rare) pool = pool.filter(c => c.rar !== 'c');
    const w = c => ({ c: 60, r: 26 + tier * 2.5 + luck * 5, e: 7 + tier * 2 + luck * 3, d: 40 }[c.rar]) * (c.fam === opt.fam ? 6 : c.fam === 'duo' ? 2 : c.cls !== 'all' ? 1.2 : 0.12) * ((build.cards[c.id] || 0) ? 1.25 : 1);
    const out = []; while (out.length < n && pool.length) { const c = G.wpick(pool, w); out.push(c); pool.splice(pool.indexOf(c), 1); }
    return out;
  };

  // ═════ 6. 카드 화면: 계열 표시 · 공명 진행
  const och = G.ui.cardHTML;
  G.ui.cardHTML = function (c, i, b) {
    let h = och.call(this, c, i, b); const F = G.FAMS[c.fam];
    if (F) { const k = G.famCount(b)[c.fam] || 0, nx = k < 3 ? 3 : k < 6 ? 6 : 0; h = h.replace('<div class="c-icon">', `<div class="c-fam" style="--fc:${F.col}">${F.name} 계열 · ${nx ? `공명까지 ${nx - k}` : '공명 완성'}</div><div class="c-icon">`); }
    else if (c.fam === 'duo') h = h.replace('<div class="c-icon">', `<div class="c-fam" style="--fc:#3ee0c0">연합 · ${c.req.map(r => G.CARD[r].name).join(' + ')}</div><div class="c-icon">`);
    return h;
  };
  const ocards = G.ui.cards;
  G.ui.cards = function (list, onPick) {
    const r = ocards.call(this, list, onPick), b = G.game.run && G.game.run.build; if (!b) return r;
    const n = G.famCount(b), sub = document.querySelector('#ui .screen .sub');
    if (sub) sub.innerHTML = Object.keys(G.FAMS).map(f => `<span class="famchip ${n[f] >= 3 ? 'on' : ''}" style="--fc:${G.FAMS[f].col}">${G.FAMS[f].name} ${n[f] || 0}</span>`).join('') + '<span class="famhint">같은 계열 3장 · 6장이면 공명</span>';
    return r;
  };
})();
