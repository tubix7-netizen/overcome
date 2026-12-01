'use strict';
// ───────── v1.1: 깊이 — 후반 난이도 · 섞인 적 · 낭떠러지 추락 · 징조의 방 · 새 축복 · 각성 · 고유 장비 ─────────
(() => {
  const WP = G.World.prototype, EP = G.Enemy.prototype, PP = G.Player.prototype, TAU = Math.PI * 2;

  // ═════ 1. 후반으로 갈수록 확실히 어렵게
  const omu = WP.mult;
  WP.mult = function () {
    const m = omu.call(this), t = this.tier, late = Math.max(0, t - 3);
    m.hp *= (1 + 0.13 * late + 0.02 * t) * (1 + 0.04 * this.roomIdx); m.dmg *= (1 + 0.07 * late) * (1 + 0.02 * this.roomIdx);
    if (!m.elite && G.chance(0.025 * Math.max(0, t - 2))) m.elite = true;
    if (this.omen === 'frenzy') { m.spd *= 1.25; m.dmg *= 1.15; }
    return m;
  };
  const obm = WP.bossMult;
  WP.bossMult = function () { const m = obm.call(this), late = Math.max(0, this.tier - 3); m.hp *= 1 + 0.08 * late; m.dmg *= 1 + 0.05 * late; return m; };
  // 섞인 적: 정화한 교회의 적들이 다시 나타남
  WP.mobPool = function () {
    const base = this.stage.mobs; if (this.tier < 2 || this.type === 'hub') return base;
    if (!this._pool) {
      const vets = []; for (const id of this.run.cleared) { const st = G.STAGE[id]; if (st && st !== this.stage) for (const m of st.mobs) if (m.t !== 'swarm') vets.push(m); }
      this._pool = base.concat(G.shuffle(vets).slice(0, Math.min(3, 1 + Math.floor(this.tier / 3))));
    }
    return this._pool;
  };
  // 정예: 후반엔 특성 두 개
  const osm = WP.spawnMob;
  WP.spawnMob = function (look, x, y, fe) {
    const e = osm.call(this, look, x, y, fe);
    if (e.elite && !e.isBoss && e.affix && this.tier >= 5 && G.chance(0.5)) {
      const k = G.pick(Object.keys(G.ELITE_AFFIX).filter(q => q !== e.affix)), A = G.ELITE_AFFIX[k]; A.apply(e); e.affix2 = k; e.name = `${A.name} ${e.name}`;
    }
    return e;
  };
  // 후반 행동: 근접 적 돌진 · 원거리 적 연사
  const oeu = EP.update;
  EP.update = function (dt, W) {
    if (this.fallT) { // 낭떠러지로 추락
      this.fallT += dt; this.z = -this.fallT * this.fallT * 1100; this.x += this.kx * dt * 0.4; this.y += this.ky * dt * 0.4; this.anim += dt * 3;
      if (this.fallT > 0.75 && !this.dead) { this.dead = false; this.hp = 0; W.kill(this); G.fx.corpses = G.fx.corpses.filter(c => c.e !== this); }
      return;
    }
    if (W.tier >= 3 && !this.isBoss && !this.dummy && this.alive && this.state === 'move') {
      if (this.ai === 'melee' || this.ai === 'tank') {
        this.lungeCd = (this.lungeCd ?? G.rand(1, 3)) - dt; const P = W.player, d = G.dist(this, P);
        if (this.lungeCd <= 0 && d > 110 && d < 300 && !W.player.dead) { this.lungeCd = G.rand(2.6, 4.2) - W.tier * 0.1; const a = G.ang(this, P), f = this.ai === 'tank' ? 380 : 560; this.kx += Math.cos(a) * f; this.ky += Math.sin(a) * f; this.lungeT = 0.35; G.fx.dust(this.x, this.y, 5); }
      }
    }
    if (this.lungeT > 0) this.lungeT -= dt;
    return oeu.call(this, dt, W);
  };
  const oeb = WP.ebullet;
  WP.ebullet = function (from, ang, spd, dmg, o) {
    const r = oeb.call(this, from, ang, spd, dmg, o);
    if (from && from.ai === 'ranged' && !from.isBoss && this.tier >= 3 && !(o && o.burst)) for (let i = 1; i <= (this.tier >= 6 ? 2 : 1); i++) this.later(0.13 * i, () => { if (from.alive) oeb.call(this, from, ang + G.rand(-0.08, 0.08), spd, dmg, Object.assign({}, o, { burst: 1 })); });
    return r;
  };

  // ═════ 2. 낭떠러지로 밀어 떨어뜨리기 (보스 제외)
  const oco = WP.collide;
  WP.collide = function (o) {
    if (o.fallT) return;
    const kv = Math.hypot(o.kx || 0, o.ky || 0);
    if (this.lay && o instanceof G.Enemy && !o.isBoss && !o.dummy && o.alive && !(o.lungeT > 0) && kv > 120 && this.lay.at(o.x + o.kx / kv * (o.r + 6), o.y + o.ky / kv * (o.r + 6)) === G.CELL.VOID) {
      o.fallT = 0.001; o.stun = 9; G.sfx('dash'); G.fx.dust(o.x, o.y, 8);
      G.fx.text(o.x, o.y - 60, '추락!', '#ffd34d', 20, true);
      const s = this.player.st; if (s.swine) for (let i = 0; i < 2 + s.swine * 2; i++) this.dropGold(this.player.x, this.player.y, 2 + this.tier);
      this.run.stats.falls = (this.run.stats.falls || 0) + 1;
      return;
    }
    return oco.call(this, o);
  };

  // ═════ 3. 징조의 방 (전투 방에 무작위 변수)
  G.OMENS = {
    firerain: { name: '불과 유황이 비 오듯', verse: '창 19:24', desc: '하늘에서 불이 떨어집니다 — 적도 맞습니다', col: '#ff8a3a', icon: 'fire' },
    frenzy: { name: '미쳐 날뛰는 무리', verse: '막 5:13', desc: '적이 빠르고 사납지만 금화를 더 줍니다', col: '#ff5a6a', icon: 'skull' },
    quake: { name: '큰 지진', verse: '계 6:12', desc: '땅이 흔들려 모두가 밀려납니다 — 적을 낭떠러지로!', col: '#c9a26a', icon: 'mountain' },
    locust: { name: '무저갱의 황충', verse: '계 9:3', desc: '황충 떼가 한 번 더 몰려옵니다 — 대신 보상 하나 더', col: '#b8c860', icon: 'wind' },
    grace: { name: '은혜의 단비', verse: '신 32:2', desc: '싸우는 동안 체력이 천천히 차오릅니다', col: '#7fd8ff', icon: 'drop' },
  };
  const osf = WP.setupFight;
  WP.setupFight = function (elite) {
    osf.call(this, elite);
    if (this.trial || this.miniRoom || this.roomIdx === 0 && this.tier === 0) return;
    if (G.chance(0.28 + this.tier * 0.03)) {
      this.omen = G.pick(Object.keys(G.OMENS).filter(k => k !== 'firerain' || this.tier >= 1));
      if (this.omen === 'locust') this.waves.push(Math.round(5 + this.tier * 0.6));
    }
  };
  const ospw = WP.spawnWave;
  WP.spawnWave = function () {
    const first = this.waveIdx === 0, lastLocust = this.omen === 'locust' && this.waveIdx === this.waves.length - 1, n0 = this.enemies.length;
    if (lastLocust) { const n = this.waves[this.waveIdx++]; for (let i = 0; i < n; i++) { const p = this.spawnPoint(); for (let k = 0; k < 3; k++) this.spawnMob({ t: 'swarm', name: '황충', c: '#b8c860', a: '#5a6a20', hat: 'antenna' }, p.x + G.rand(-40, 40), p.y + G.rand(-30, 30)); } G.ui.toast('<b style="color:#b8c860">황충 떼</b>가 몰려온다!'); return; }
    const r = ospw.call(this);
    const s = this.player.st;
    if (first && s.gideon) { for (const e of this.enemies.slice(n0)) e.stun = 0.7 + 1.1 + 0.8 * (s.gideon - 1); G.fx.flash('#ffd27a', 0.2); G.ui.toast('🔥 기드온의 횃불 — 적들이 혼란에 빠졌다'); }
    if (first && this.omen) { const O = G.OMENS[this.omen]; G.ui.toast(`<b style="color:${O.col}">징조 · ${O.name}</b> — ${O.desc}`); }
    return r;
  };
  const oupd = WP.update;
  WP.update = function (dt) {
    const r = oupd.call(this, dt);
    if (this.omen && this.state === 'fight' && this.waveIdx > 0) {
      const P = this.player;
      this.omenT = (this.omenT || 0) + dt;
      if (this.omen === 'firerain' && this.omenT > 2.3) {
        this.omenT = 0;
        for (let i = 0; i < 2 + Math.floor(this.tier / 3); i++) {
          const p = i === 0 ? { x: P.x + G.rand(-60, 60), y: P.y + G.rand(-60, 60) } : this.randPoint(30); const R0 = 72;
          this.telegraph({ shape: 'circle', x: p.x, y: p.y, r: R0, dur: 1.1, onDone: () => { G.fx.pillar(p.x, p.y, '#ff8a3a', 0.8, 70, 700); G.fx.ring(p.x, p.y, 10, R0, '#ffb060', 0.35, 8); G.sfx('boom'); G.fx.shake(3); this.hitPlayerCircle(p.x, p.y, R0, 8 + this.tier * 2.5); for (const e of this.enemies) if (e.alive && !e.isBoss && Math.hypot(e.x - p.x, e.y - p.y) < R0 + e.r) this.rawDamage(e, 25 + this.tier * 6, '#ff9a4a'); this.decal('scorch', p.x, p.y, { r: R0 * 0.8 }); } });
        }
      }
      if (this.omen === 'quake' && this.omenT > 6.5) {
        this.omenT = 0; G.fx.shake(14); G.sfx('heavy'); G.buzz && G.buzz(80);
        for (const e of this.enemies) if (e.alive && !e.isBoss) { const a = G.rand(0, TAU); e.kx += Math.cos(a) * 300; e.ky += Math.sin(a) * 300; e.stun = Math.max(e.stun, 0.5); }
        const a = G.rand(0, TAU); P.vx += Math.cos(a) * 260; P.vy += Math.sin(a) * 260; G.fx.dustRing(P.x, P.y, 60, 16);
      }
      if (this.omen === 'grace' && !P.dead) { this.graceAcc = (this.graceAcc || 0) + dt * 1.6; if (this.graceAcc >= 1) { P.heal(1, true); this.graceAcc -= 1; } }
    }
    return r;
  };
  const orc = WP.onRoomClear;
  WP.onRoomClear = function () {
    const r = orc.call(this);
    if (this.omen === 'frenzy') this.rewardQueue.push('gold');
    if (this.omen === 'locust') this.rewardQueue.push(G.pick(['card', 'item', 'gold']));
    if (this.omen && this.lay && G.chance(0.25)) this.dropKey(this.player.x + 40, this.player.y - 30);
    return r;
  };
  // 징조 표시 (화면 위)
  const ohud = G.drawHUD;
  G.drawHUD = (ctx, W, g) => {
    ohud(ctx, W, g);
    if (!W.omen || W.type === 'hub' || W.state === 'intro') return;
    const O = G.OMENS[W.omen], s = Math.min(1.35, G.ts()), y = 92 * s + (W.challenge ? 30 : 0);
    ctx.save(); ctx.font = `800 ${Math.round(12 * s)}px 'Noto Sans KR', sans-serif`; const tw = ctx.measureText(`징조 · ${O.name}`).width + 44;
    G.rrect(ctx, G.W / 2 - tw / 2, y - 13 * s, tw, 26 * s, 13 * s); ctx.fillStyle = 'rgba(8,6,12,0.7)'; ctx.fill(); ctx.strokeStyle = G.rgba(O.col, 0.6); ctx.lineWidth = 1; ctx.stroke();
    G.drawIcon(ctx, O.icon, G.W / 2 - tw / 2 + 16, y, 16); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = O.col; ctx.fillText(`징조 · ${O.name}`, G.W / 2 + 8, y + 1); ctx.restore();
  };

  // ═════ 4. 새 축복 카드 (참신한 효과)
  const C = (id, cls, rar, icon, name, desc, mod, max = 3, verse = '') => ({ id, cls, rar, icon, name, desc, mod, max, verse });
  const NEW = [
    C('pillarfire', 'all', 'r', '🔥', '불기둥', '대시한 자리에 불길이 남아 적을 태움', (s, n) => s.fireTrail += n, 3, '출 13:21'),
    C('jericho', 'all', 'e', '📯', '여리고의 함성', '7번째 공격마다 거대한 충격파', (s, n) => s.jericho += n, 2, '수 6:20'),
    C('elijah', 'all', 'r', '☄️', '엘리야의 불', '치명타 시 18% 확률로 하늘에서 불이 떨어짐', (s, n) => s.elijah += 0.18 * n, 3, '왕상 18:38'),
    C('sling', 'all', 'r', '🪨', '다윗의 물맷돌', '정예·보스에게 주는 피해 +20%', (s, n) => s.giantSlayer += 0.2 * n, 3, '삼상 17:49'),
    C('samson', 'all', 'e', '💪', '삼손의 마지막 힘', '잃은 체력 1%마다 피해 +0.6%', (s, n) => s.samson += 0.6 * n, 2, '삿 16:28'),
    C('gideon', 'all', 'r', '🔥', '기드온의 횃불', '방에 들어서면 첫 적들이 잠시 혼란(기절)', (s, n) => s.gideon += n, 2, '삿 7:20'),
    C('swine', 'all', 'r', '🐖', '돼지 떼', '넉백 +60% · 적이 낭떠러지에 떨어지면 금화', (s, n) => { s.knock *= 1 + 0.6 * n; s.swine += n; }, 2, '막 5:13'),
    C('esther', 'all', 'r', '👑', '죽으면 죽으리라', '체력 35% 이하일 때 받는 피해 -35%', (s, n) => s.esther += n, 1, '에 4:16'),
    C('mannafall', 'all', 'c', '🍞', '하늘의 만나', '적 처치 시 7% 확률로 회복의 떡', (s, n) => s.mannaDrop += 0.07 * n, 3, '출 16:4'),
    C('tongues', 'all', 'e', '🔥', '불의 혀', '공격이 15% 확률로 주변 적 3명에게 불을 옮김', (s, n) => s.tongues += 0.15 * n, 2, '행 2:3'),
    C('redsea', 'all', 'e', '🌊', '홍해를 가르라', '특수기를 쓰면 좌우로 갈라지는 물결이 적을 휩쓸어 밀어냄', (s, n) => s.redsea += n, 2, '출 14:21'),
    C('ravens', 'all', 'c', '🐦', '까마귀가 날라 온 떡', '방에 들어설 때 체력 6 회복 · 골드 +10%', (s, n) => { s.ravens += n; s.goldMul += 0.1 * n; }, 3, '왕상 17:6'),
  ];
  const li = G.CARDS.findIndex(c => c.id === 'legacy');
  G.CARDS.splice(li, 0, ...NEW); for (const c of NEW) G.CARD[c.id] = c;
  const obs = G.baseStats;
  G.baseStats = () => Object.assign(obs(), { fireTrail: 0, jericho: 0, elijah: 0, giantSlayer: 0, samson: 0, gideon: 0, knock: 1, swine: 0, esther: 0, mannaDrop: 0, tongues: 0, redsea: 0, ravens: 0, uq: {} });

  // ═════ 5. 각성: 같은 축복을 3장(최대 2장인 카드는 2장) 모으면 새 힘이 깨어남
  G.AWAKE = {
    might: ['처치하면 2초간 공격력 +25%', s => s.mightRush = 1],
    swift: ['대시 횟수 +1', s => s.dashCharges += 1],
    vigor: ['방마다 보호막 +1', s => s.roomShield += 1],
    haste: ['5번째 공격마다 번개 일격', s => s.hasteBolt = 1],
    crit: ['치명타 피해 +50%', s => s.critDmg += 0.5],
    wind: ['대시가 지나간 적에게 피해', s => s.dashDmg += 1],
    focus: ['특수기를 쓰면 체력 6% 회복', s => s.focusHeal = 1],
    loaves: ['상점 가격 -15%', s => s.shopDiscount += 0.15],
    spring: ['방 정리 회복량 2배', s => { s.roomHeal *= 2; }],
    armor: ['넉백 면역 · 받는 피해 -6%', s => { s.noKnock = 1; s.dmgTaken *= 0.94; }],
    fire: ['불붙은 적이 쓰러지면 폭발', s => s.fireBurst = 1],
    thunder: ['번개 피해 +50%', s => s.chainMul *= 1.5],
    wings: ['피격 후 무적 시간 +40%', s => s.iframe *= 1.4],
    vine: ['흡혈 +2%', s => s.lifesteal += 0.02],
    rush: ['대시가 끝나는 곳에서 폭발', s => s.dashBlast = 1],
    thorns: ['가시 피해 한 번 더', s => s.thorns += 1],
    righthand: ['치명타 확률 +10%', s => s.crit += 0.1],
    trumpet: ['나팔이 더 자주 울림', s => s.trumpetFast = 1],
    lamps: ['도는 불꽃 +2', s => s.orbit += 2],
    lion: ['공격력 +10% · 흡혈 +2%', s => { s.atk *= 1.1; s.lifesteal += 0.02; }],
    pillarfire: ['불길이 더 넓고 오래 타오름', s => s.fireTrail += 1.5],
    elijah: ['불이 두 번 떨어짐', s => s.elijahTwin = 1],
    sling: ['정예·보스의 첫 타격에 기절 0.8초', s => s.slingStun = 1],
    mannafall: ['떡이 체력을 두 배로 채움', s => s.mannaBig = 1],
    ravens: ['방에 들어설 때 물약 충전 확률 20%', s => s.ravenPotion = 1],
  };
  G.awakeAt = c => c.max >= 3 ? 3 : c.max === 2 ? 2 : 99;
  G.awakeDesc = c => (G.AWAKE[c.id] || ['효과가 한 번 더 겹침'])[0];
  const orc2 = PP.recalc;
  PP.recalc = function () {
    orc2.call(this);
    const b = this.b, s = this.st; if (!b || !b.cards) return;
    b.awk = b.awk || {};
    for (const [id, n] of Object.entries(b.cards)) {
      const c = G.CARD[id]; if (!c || !n || n < G.awakeAt(c)) continue;
      const A = G.AWAKE[id]; if (A) A[1](s); else c.mod(s, 1);
      if (!b.awk[id]) { b.awk[id] = 1; const P = this; setTimeout(() => { G.ui.toast(`✨ <b style="color:#ffd34d">각성!</b> ${c.icon} <b>${c.name}</b> — ${G.awakeDesc(c)}`); const W = G.game.world; if (W) { G.fx.pillar(P.x, P.y, '#ffd34d', 1.1, 90, 800); G.fx.burstRays(P.x, P.y, 60, '#ffe9a0', 18, 280, 0.8); G.sfx('levelup'); } }, 60); }
    }
    s.awakened = Object.keys(b.awk).length;
  };

  // ═════ 6. 고유 장비 (특별한 효과가 붙은 장비)
  G.IRAR.unique = { name: '고유', color: '#ff6fb0', n: 2, mul: 1.6, value: 130, w: 0 };
  G.UNIQUES = [
    { id: 'goliath', slot: 'weapon', name: '골리앗의 칼', icon: '🗡️', main: 'atk', desc: '적을 쓰러뜨리면 그 자리에서 충격파' },
    { id: 'seraphcoal', slot: 'weapon', name: '스랍의 숯불', icon: '🔥', main: 'atk', desc: '공격이 12% 확률로 불꽃 폭발' },
    { id: 'samsonband', slot: 'helm', name: '나실인의 머리띠', icon: '⛑️', main: 'hp', desc: '잃은 체력 1%마다 피해 +0.8%' },
    { id: 'urim', slot: 'helm', name: '우림과 둠밈의 관', icon: '👁️', main: 'crit', desc: '치명타 확률 +10% · 치명타 때 금화' },
    { id: 'joseph', slot: 'armor', name: '요셉의 채색옷', icon: '🦺', main: 'dr', desc: '피격 25% 확률로 무효' },
    { id: 'mantle', slot: 'armor', name: '엘리야의 겉옷', icon: '🧥', main: 'dr', desc: '대시한 자리에 불길' },
    { id: 'davidbelt', slot: 'belt', name: '목동의 물매 주머니', icon: '🎗️', main: 'crit', desc: '정예·보스에게 피해 +30%' },
    { id: 'aaron', slot: 'belt', name: '아론의 띠', icon: '🎗️', main: 'cdr', desc: '특수기를 쓰면 보호막 +1 (방마다 2번)' },
    { id: 'elisha', slot: 'boots', name: '엘리사의 신', icon: '👢', main: 'spd', desc: '대시 횟수 +1' },
    { id: 'bronze', slot: 'shield', name: '놋뱀 방패', icon: '🛡️', main: 'dr', desc: '피격 시 주변 적 기절 · 불·얼음 면역' },
  ];
  G.UNIQUE = Object.fromEntries(G.UNIQUES.map(u => [u.id, u]));
  G.makeUnique = (tier = 0, slot) => {
    const U = G.pick(G.UNIQUES.filter(u => !slot || u.slot === slot)) || G.pick(G.UNIQUES), mul = 1.6 * (1 + tier * 0.08);
    const roll = k => { const d = G.AFFIX[k]; let v = G.rand(d.min, d.max) * mul; if (!d.pct) v = Math.round(v); return { k, v }; };
    const aff = [roll(U.main)], pool = G.shuffle(Object.keys(G.AFFIX).filter(k => k !== U.main && k !== 'faith')).slice(0, 2); for (const k of pool) aff.push(roll(k));
    if (U.id === 'urim') aff.push({ k: 'crit', v: 0.1 });
    return { uid: G.uid(), slot: U.slot, rar: 'unique', uniq: U.id, name: U.name, icon: U.icon, aff, tier };
  };
  const omi = G.makeItem;
  G.makeItem = (opt = {}) => {
    const it = omi(opt);
    if (!opt.noUnique && (it.rar === 'legend' && G.chance(0.35) || it.rar === 'epic' && G.chance(0.05 + (opt.tier || 0) * 0.01))) return G.makeUnique(opt.tier || 0, opt.slot);
    return it;
  };
  const oae = G.applyEquip;
  G.applyEquip = (s, build) => {
    oae(s, build); s.uq = s.uq || {};
    for (const it of Object.values(build.equip)) if (it && it.uniq) s.uq[it.uniq] = 1;
    if (s.uq.elisha) s.dashCharges += 1;
    if (s.uq.mantle) s.fireTrail += 1;
  };
  // 장비 설명에 고유 효과 한 줄
  const oih = G.ui.itemHTML;
  G.ui.itemHTML = function (it, cmp) {
    let h = oih.call(this, it, cmp);
    if (it.uniq && G.UNIQUE[it.uniq]) h = h.replace('</ul>', `<li class="uq">★ ${G.UNIQUE[it.uniq].desc}</li></ul>`);
    return h;
  };

  // ═════ 7. 효과 연결 (처치 · 공격 · 치명타 · 대시 · 특수기 · 피격 · 방 입장)
  const okl = WP.kill;
  WP.kill = function (e) {
    const was = !e.dead; okl.call(this, e);
    if (!was || e.dummy) return;
    const P = this.player, s = P.st, T = this.tier;
    if (s.mightRush) P.mightT = 2;
    if (s.fireBurst && e.burn) { G.fx.pillar(e.x, e.y, '#ff8a3a', 0.6, 60, 500); G.fx.ring(e.x, e.y, 10, 110, '#ffb060', 0.3, 6); this.circleHit(e.x, e.y, 110, 22 + T * 5, { kb: 160, proc: false }); }
    if (s.uq.goliath) { G.fx.ring(e.x, e.y, 10, 120, '#e8d8b0', 0.3, 6); this.circleHit(e.x, e.y, 120, 18 + T * 4, { kb: 220, proc: false }); }
    if (s.mannaDrop && G.chance(s.mannaDrop)) this.pickups.push({ kind: 'heart', x: e.x, y: e.y, t: 0, big: s.mannaBig });
  };
  const oatk = PP.attack;
  PP.attack = function (W) {
    const r = oatk.call(this, W), s = this.st; this.atkN = (this.atkN || 0) + 1;
    if (s.hasteBolt && this.atkN % 5 === 0) { const t = W.nearestEnemy ? W.nearestEnemy(this, 420) : null; if (t) { W.bolts.push({ x1: this.x, y1: this.y - 40, x2: t.x, y2: t.y - t.r, t: 0.2, col: '#bfe0ff' }); W.rawDamage(t, (18 + W.tier * 5) * s.atk, '#9ad0ff'); G.sfx('magic'); } }
    if (s.jericho && this.atkN % 7 === 0) { const R0 = 150 + 40 * s.jericho; G.fx.ring(this.x, this.y, 20, R0, '#ffe9a0', 0.45, 10); G.fx.shake(6); G.sfx('boom'); W.circleHit(this.x, this.y, R0, 30 + W.tier * 7, { kb: 340 }); }
    return r;
  };
  const odd = WP.dealDamage;
  WP.dealDamage = function (e, base, o = {}) {
    const P = this.player, s = P.st;
    if (e && !e.dummy) {
      const big = e.elite || e.isBoss, miss = 1 - Math.max(0, P.hp / s.maxHp);
      if (big) base *= 1 + s.giantSlayer + (s.uq.davidbelt ? 0.3 : 0);
      if (s.samson) base *= 1 + s.samson * miss; if (s.uq.samsonband) base *= 1 + 0.8 * miss;
      if (P.mightT > 0) base *= 1.25;
      if (o.kb && s.knock !== 1) o = Object.assign({}, o, { kb: o.kb * s.knock });
      if (s.slingStun && big && !e._slung && !e.isBoss) { e._slung = 1; e.stun = Math.max(e.stun || 0, 0.8); }
    }
    const d = odd.call(this, e, base, o);
    if (!d || !e || e.dummy) return d;
    if (this.lastCrit) {
      if (s.elijah && G.chance(s.elijah)) for (let k = 0; k < (s.elijahTwin ? 2 : 1); k++) this.later(0.25 + k * 0.3, () => { const x = e.x, y = e.y; G.fx.pillar(x, y, '#ffb040', 0.7, 70, 800); G.fx.ring(x, y, 10, 90, '#ffd080', 0.3, 6); G.sfx('boom'); this.circleHit(x, y, 90, base * 1.4, { kb: 120, proc: false }); });
      if (s.uq.urim && G.chance(0.3)) this.dropGold(e.x, e.y, 1);
    }
    if (o.proc !== false) {
      if (s.tongues && G.chance(s.tongues)) { const near = this.enemies.filter(q => q !== e && q.alive && G.dist(q, e) < 240).slice(0, 3); for (const q of near) { q.burn = { t: 3, tick: 0.5, dps: 6 + this.tier * 2 }; this.bolts.push({ x1: e.x, y1: e.y - 20, x2: q.x, y2: q.y - 20, t: 0.2, col: '#ff8a3a' }); } }
      if (s.uq.seraphcoal && G.chance(0.12)) { G.fx.spark(e.x, e.y, '#ff8a3a', 10, 200, 0.5, 4, { z: 20 }); this.circleHit(e.x, e.y, 80, base * 0.6, { proc: false }); }
    }
    return d;
  };
  const oup = PP.update;
  PP.update = function (dt, W, c) {
    const was = this.dashT > 0, r = oup.call(this, dt, W, c), now = this.dashT > 0, s = this.st;
    if (this.mightT > 0) this.mightT -= dt;
    if (W && !was && now && s.fireTrail) this._trailP = { x: this.x, y: this.y };
    if (W && now && s.fireTrail && this._trailP && Math.hypot(this.x - this._trailP.x, this.y - this._trailP.y) > 46) { this._trailP = { x: this.x, y: this.y }; W.zones.push({ x: this.x, y: this.y, r: 34 + s.fireTrail * 6, dmg: 6 + W.tier * 2 + s.fireTrail * 2, every: 0.35, tick: 0, t: 0, dur: 1.6 + s.fireTrail * 0.4, color: '#ff7a2a', icon: false }); }
    if (W && was && !now && s.dashBlast) { G.fx.ring(this.x, this.y, 10, 100, '#bfe9ff', 0.3, 6); W.circleHit(this.x, this.y, 100, 16 + W.tier * 4, { kb: 240, proc: false }); }
    return r;
  };
  const osk = PP.skill;
  PP.skill = function (W) {
    const cd0 = this.skillCd, r = osk.call(this, W), s = this.st;
    if (!(this.skillCd > cd0)) return r; // 실제로 쓴 경우만
    if (s.focusHeal) this.heal(s.maxHp * 0.06, true);
    if (s.uq.aaron && (W.aaronN || 0) < 2) { W.aaronN = (W.aaronN || 0) + 1; this.shield = (this.shield || 0) + 1; }
    if (s.redsea) {
      const a = this.aim;
      for (const side of [-1, 1]) {
        const ang = a + side * Math.PI / 2, len = 360 + 60 * s.redsea;
        W.beam(this.x, this.y, ang, len, 70, '#6fc8ff');
        for (const e of W.enemies) { if (!e.alive) continue; const dx = e.x - this.x, dy = e.y - this.y, along = dx * Math.cos(ang) + dy * Math.sin(ang), perp = Math.abs(-dx * Math.sin(ang) + dy * Math.cos(ang)); if (along > 0 && along < len && perp < 46 + e.r) W.dealDamage(e, 26 + W.tier * 6, { kb: 520, ang, proc: false }); }
      }
      G.sfx('magic'); G.fx.shake(5);
    }
    return r;
  };
  const ohu = PP.hurt;
  PP.hurt = function (dmg, W, sx, sy) {
    const s = this.st;
    if (this.inv <= 0 && this.dashT <= 0 && !this.dead) {
      if (s.uq.joseph && G.chance(0.25)) { this.inv = 0.4; G.fx.text(this.x, this.y - 70, '무효', '#ffe9a8', 18, true); G.fx.ring(this.x, this.y, 10, 60, '#ffe9a8', 0.3, 5); return; }
      if (s.esther && this.hp < s.maxHp * 0.35) dmg *= 0.65;
      if (s.uq.bronze && W) for (const e of W.enemies) if (e.alive && !e.isBoss && G.dist(e, this) < 150) e.stun = Math.max(e.stun || 0, 0.8);
    }
    return ohu.call(this, dmg, W, sx, sy);
  };
  // 놋뱀 방패: 화상·얼음 면역
  const obf = WP.bulletFx;
  if (obf) WP.bulletFx = function (b) { if (this.player.st.uq.bronze) return; return obf.call(this, b); };
  // 방 입장: 까마귀 떡
  const ost = G.game.enter;
  G.game.enter = function (stage, idx, reward) {
    const r = ost.call(this, stage, idx, reward), P = this.player, s = P && P.st;
    if (s && s.ravens && this.world && this.world.type !== 'hub') { P.heal(6 * s.ravens, true); if (s.ravenPotion && G.chance(0.2) && this.run.build.potions < s.maxPotions) { this.run.build.potions++; G.ui.toast('🐦 까마귀가 물약을 물어 왔다'); } }
    return r;
  };
  // 만나 떡: 크게 회복
  const oupk = WP.updatePickups;
  WP.updatePickups = function (dt) { const P = this.player; for (const p of this.pickups) if (p.kind === 'heart' && p.big && !p.got && Math.hypot(P.x - p.x, P.y - p.y) < 30) P.heal(10, true); return oupk.call(this, dt); };

  // ═════ 9. 카드 화면: 별 단계 · 각성 안내
  G.ui.cardHTML = function (c, i, b) {
    const n = b.cards[c.id] || 0, own = c.cls === 'all' ? '공용' : G.CLASSES[c.cls].name, at = G.awakeAt(c);
    const stars = at < 99 ? Array.from({ length: at }, (_, k) => `<i class="${k < n ? 'on' : k === n ? 'next' : ''}">◆</i>`).join('') : '';
    const awk = at < 99 ? `<div class="c-awk ${n + 1 >= at ? 'now' : ''}">${n + 1 >= at ? '이번에 각성!' : `각성 ${at}장`} · ${G.awakeDesc(c)}</div>` : '';
    return `<button class="card rar-${c.rar} ${n + 1 >= at && at < 99 ? 'awaken' : ''}" data-nav data-act="pick" data-i="${i}"><div class="c-key">${i + 1}</div>
      <div class="c-rar">${G.RARITY[c.rar].name} · ${own}</div><div class="c-icon">${c.icon}</div><div class="c-name">${c.name}</div>
      <div class="c-lv">${n ? `${n} → ${n + 1}단계` : '새 축복'} <span class="c-stars">${stars}</span></div><div class="c-desc">${c.desc}</div>${awk}<div class="c-verse">${c.verse}</div></button>`;
  };
})();
