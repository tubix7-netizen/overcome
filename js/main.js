'use strict';
// ───────── 게임 흐름 / 메인 루프 ─────────
// 그래픽 품질: 휴대폰은 자동으로 절전 (발열·끊김 줄이기)
G.GFX = {
  low: { id: 'low', shadows: false, smap: 512, lights: 3, scale: 0.6, dpr: 1, fps: 30, floorQ: 0.6, decal: 0.8 },
  mid: { id: 'mid', shadows: true, smap: 1024, lights: 5, scale: 0.8, dpr: 1.5, fps: 60, floorQ: 0.8, decal: 0.3 },
  high: { id: 'high', shadows: true, smap: 2048, lights: 7, scale: 1, dpr: 2, fps: 60, floorQ: 1, decal: 0.12 },
};
G.gfx = () => { const s = G.settings.gfx || 'auto'; return G.GFX[s === 'auto' ? (G.isTouch ? 'low' : 'high') : s] || G.GFX.high; };
G.noCtl = { move: { x: 0, y: 0 }, rstick: { x: 0, y: 0, m: 0 } };
G.game = {
  run: null, player: null, world: null, mode: 'title', last: 0, deathT: 0, snap: null,
  init() {
    const cv = G.canvas = document.getElementById('game'); this.ctx = cv.getContext('2d');
    const root = document.documentElement, safe = document.getElementById('safe');
    let lastKey = '';
    const resize = force => {
      const cs = safe ? getComputedStyle(safe) : null, px = k => cs ? parseFloat(cs[k]) || 0 : 0;
      const sl = px('paddingLeft'), sr = px('paddingRight'), st = px('paddingTop'), sb = px('paddingBottom');
      const aw = innerWidth - sl - sr, ah = innerHeight - st - sb, Q = G.gfx(), dpr = Math.min(Q.dpr, devicePixelRatio || 1);
      const key = `${Math.round(aw / 4)}|${Math.round(ah / 4)}|${dpr}|${Q.id}`; if (key === lastKey && force !== true) return; lastKey = key; // 주소창 출렁임에 캔버스를 다시 만들지 않음
      const rot = G.isTouch && ah > aw * 1.05; // 세로로 들고 있으면 게임을 90° 돌려 가로 고정
      if (rot && !G.rotated && G.ui && G.ui.toast) setTimeout(() => G.ui.toast('📱 휴대폰을 <b>가로로</b> 돌려서 플레이하세요'), 300);
      G.rotated = rot;
      const s = rot ? Math.min(ah / G.W, aw / G.H) : Math.min(aw / G.W, ah / G.H);
      root.style.setProperty('--s', s); root.style.setProperty('--rot', rot ? '90deg' : '0deg');
      root.style.setProperty('--cx', `${sl + aw / 2}px`); root.style.setProperty('--cy', `${st + ah / 2}px`);
      cv.width = Math.round(G.W * s * dpr); cv.height = Math.round(G.H * s * dpr);
      if (G.R3.ok) { const q = G.isTouch ? Q.scale : Math.min(1, 1.5 / dpr) * Math.max(Q.scale, 0.8); G.R3.resize(Math.round(cv.width * q), Math.round(cv.height * q)); }
    };
    this.resize = () => resize(true);
    G.R3.init && G.R3.init();
    const resize0 = resize;
    addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 250)); resize();
    if (screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener('change', () => setTimeout(resize, 250));
    G.touch.init(cv);
    G.store.del('run'); G.store.del('records'); // v0.1 임시 저장 키 정리
    G.applyTextSize(); G.ui.init(); G.ui.title();
    this.stars = Array.from({ length: 160 }, () => ({ x: G.rand(0, G.W), y: G.rand(0, G.H), r: G.rand(0.5, 2), s: G.rand(0.2, 1) }));
    requestAnimationFrame(t => this.loop(t));
  },
  newBuild(diff) {
    const up = { ...G.save.meta.up }, D = G.DIFFS[diff];
    return { cls: 'base', cards: {}, promises: [], equip: { weapon: null, helm: null, armor: null, belt: null, boots: null, shield: null }, bag: [], level: 1, xp: 0,
      gold: 30 + 40 * (up.gold || 0), potions: (D.startPotions || 1) + (up.potion || 0), hp: 9999, rerolls: 1 + (up.reroll || 0), reviveUsed: 0, up };
  },
  newRun(diff) {
    this.run = { diff, cleared: [], classPicked: false, at: null, stats: { kills: 0, dealt: 0, taken: 0, gold: 0, time: 0, bosses: 0 }, build: this.newBuild(diff) };
    this.player = new G.Player(this.run.build); this.player.hp = this.player.st.maxHp;
    G.ui.mapSel = null;
    if (G.settings.story && !G.save.meta.seenPrologue) G.story.play(G.STORY.prologue, () => { G.save.meta.seenPrologue = true; G.save.write(); this.toMap(); });
    else this.toMap();
  },
  continueRun() {
    const r = G.save.data && G.save.data.run; if (!r) return G.ui.hub();
    this.run = r; this.player = new G.Player(r.build); G.ui.mapSel = null;
    if (r.at && G.STAGE[r.at.stage]) this.enter(G.STAGE[r.at.stage], r.at.room, r.at.reward); else this.toMap();
  },
  save() { if (!this.run || !G.save.data) return; G.save.data.run = this.run; G.save.write(); },
  toMap() {
    if (this.world && G.R3.dispose) G.R3.dispose(this.world); this.world = null; this.mode = 'map'; this.run.at = null; G.fx.reset(); this.save(); G.music.play('map');
    if (this.run.cleared.length >= 2 && this.run.build.cls === 'base' && !this.run.classPicked) return G.settings.story ? G.story.play(G.STORY.seals, () => G.ui.classPick(id => this.pickClass(id))) : G.ui.classPick(id => this.pickClass(id));
    G.ui.map();
  },
  pickClass(id) {
    const b = this.run.build, ratio = this.player.hp / this.player.st.maxHp;
    let legacy = 0;
    for (const c of G.CARDS) if (c.cls === 'base' && b.cards[c.id]) { legacy += b.cards[c.id]; delete b.cards[c.id]; }
    if (legacy) b.cards.legacy = (b.cards.legacy || 0) + legacy;
    b.cls = id; this.run.classPicked = true; this.player.recalc(); this.player.hp = Math.round(this.player.st.maxHp * ratio);
    for (const it of b.bag.concat(Object.values(b.equip))) if (it && it.slot === 'weapon' && !it.set) it.name = it.name.replace(/(검|활|큰 칼|저울|완드)$/, { white: '활', red: '큰 칼', black: '저울', pale: '완드' }[id]);
    G.sfx('levelup'); G.ui.toast(`${G.CLASSES[id].icon} <b>${G.CLASSES[id].name}</b>(으)로 전직했습니다!`);
    this.save(); G.ui.map();
  },
  startStage(id) { const st = G.STAGE[id]; this.enter(st, 0, 'card'); if (G.settings.story) G.story.letter(st); },
  // 방 입장 = 자동 저장 지점 (중간에 나가면 이 방의 처음부터 이어짐)
  enter(stage, idx, reward) {
    G.fx.reset(); if (this.world && G.R3.dispose) G.R3.dispose(this.world);
    this.run.at = { stage: stage.id, room: idx, reward };
    this.save(); this.snap = JSON.stringify(this.run);
    this.world = new G.World(this, stage, idx, reward); this.mode = 'play'; G.ui.hide(); G.input.ldown = G.input.rdown = false; G.touch.reset();
    const W = this.world;
    G.music.play(W.type === 'boss' ? (stage.final ? 'final' : 'boss') : W.type === 'shop' || W.type === 'event' ? 'shop' : stage.theme.deco);
    G.wake.on();
    const talk = G.BOSS_TALK[stage.id];
    if (W.type === 'boss' && talk && G.settings.story) { W.introT = 99; G.story.play([{ lines: talk.intro }], () => { W.introT = 1.6; }); }
  },
  enterRoom(reward) {
    const W = this.world; G.sfx('door');
    if (reward === 'exit') return this.stageClear();
    this.enter(W.stage, W.roomIdx + 1, reward);
  },
  stageClear() {
    const st = this.world.stage, P = this.player, D = G.DIFFS[this.run.diff];
    this.run.cleared.push(st.id);
    if (st.final) return this.finish(true);
    if (D.heal) P.heal(P.st.maxHp * D.heal, true);
    G.ui.toast(`✨ <b>${st.name}</b> 정화 완료${D.heal ? ` · 체력 ${Math.round(D.heal * 100)}% 회복` : ''}`);
    this.toMap();
  },
  offerCards(cb, opt) {
    this.mode = 'menu';
    G.ui.cards(G.rollCards(this.run.build, 3, this.run.cleared.length, opt), card => {
      if (card) {
        const b = this.run.build; b.cards[card.id] = (b.cards[card.id] || 0) + 1; G.save.codex('cards', card.id);
        const before = this.player.st.maxHp; this.player.recalc();
        if (this.player.st.maxHp > before) this.player.heal(this.player.st.maxHp - before, true);
        G.sfx('pick'); G.ui.toast(`${card.icon} <b>${card.name}</b> — ${card.desc}`);
      }
      this.resume(); if (cb) cb();
    });
  },
  grantPromise(id, cb) {
    this.mode = 'menu';
    G.ui.promise(id, () => {
      const b = this.run.build; if (!b.promises.includes(id)) b.promises.push(id); G.save.codex('promises', id);
      const before = this.player.st.maxHp; this.player.recalc();
      if (this.player.st.maxHp > before) this.player.heal(this.player.st.maxHp - before, true);
      if (id === 'newman') this.player.hp = this.player.st.maxHp;
      this.resume(); if (cb) cb();
    });
  },
  openAltar() {
    const W = this.world; if (!W || !W.altar || W.altar.used) return;
    this.mode = 'menu';
    G.ui.altar(choice => {
      const P = this.player, b = this.run.build;
      if (choice) W.altar.used = true;
      this.resume();
      if (choice === 'blood') { G.fx.flash('#ff2030', 0.25); G.sfx('hurt'); this.offerCards(null, { rare: true }); }
      else if (choice === 'gold') { G.sfx('coin'); W.dropItem(W.altar.x, W.altar.y + 80, G.makeItem({ tier: W.tier + 1, cls: b.cls, rar: G.chance(0.3) ? 'legend' : 'epic' })); }
      else if (choice === 'pray') { P.heal(P.st.maxHp * 0.3); b.rerolls++; G.sfx('heal'); G.ui.toast('🙏 체력 30% 회복 · 다시 뽑기 +1'); }
    });
  },
  openShop() { if (this.mode !== 'play' && this.mode !== 'menu') return; this.mode = 'menu'; G.ui.shop(this.world); },
  openInventory() { this.mode = 'menu'; G.ui.inventory(() => this.resume()); },
  pause() { this.mode = 'menu'; G.ui.pause(); },
  autoPause() { if (this.mode === 'play' && G.settings.autoPause) this.pause(); },
  resume() { G.ui.hide(); if (this.world) this.mode = 'play'; G.input.ldown = G.input.rdown = false; G.touch.reset(); },
  saveQuit() {
    if (this.snap && G.save.data) { G.save.data.run = JSON.parse(this.snap); G.save.write(); }
    this.world = null; this.mode = 'hub'; G.wake.off(); G.ui.hub();
  },
  xpNeed() { return 20 + this.run.build.level * 16; },
  addXp(n) {
    const b = this.run.build, P = this.player;
    b.xp += n * (1 + 0.15 * ((b.up && b.up.wisdom) || 0));
    while (b.xp >= this.xpNeed()) {
      b.xp -= this.xpNeed(); b.level++; P.recalc(); P.heal(12, true);
      G.sfx('levelup'); G.fx.text(P.x, P.y - 95, `레벨 업! Lv.${b.level}`, '#ffd166', 26, true); G.fx.ring(P.x, P.y, 10, 90, '#ffd166', 0.5, 6);
      G.fx.pillar(P.x, P.y, '#ffe08a', 0.9, 70, 600); G.fx.spark(P.x, P.y, '#ffe08a', 20, 160, 1, 3, { z: 10, g: -160, up: 1.8, shape: 'star' });
    }
  },
  toast(html) { G.ui.toast(html); },
  finish(win) {
    if (this.mode === 'result') return;
    this.mode = 'result';
    const r = this.run, reward = G.talentReward(r, win), m = G.save.data.meta;
    m.runs++; m.kills += r.stats.kills; m.playTime += r.stats.time; m.talents += reward; m.earned += reward;
    if (win) { m.wins++; m.clears[r.diff] = true; if (!m.best[r.diff] || r.stats.time < m.best[r.diff]) m.best[r.diff] = r.stats.time; }
    G.save.data.run = null; G.save.write(); this.snap = null; this.world = null; G.wake.off(); G.buzz(win ? [80, 60, 160] : 200);
    if (win && G.settings.story) G.story.play(G.STORY.ending, () => G.ui.result(win, reward));
    else { G.music.play(win ? 'victory' : 'defeat'); G.ui.result(win, reward); }
  },

  loop(ts) {
    requestAnimationFrame(t => this.loop(t));
    const Q = G.gfx();
    if (Q.fps < 60 && ts - (this._lt || 0) < 1000 / (Q.fps + 2)) return; // 절전: 30프레임
    this._lt = ts;
    if (document.hidden) return;
    try { this.frame(ts); } catch (e) { G._lastErr = String(e.stack).slice(0, 600); if (!this._errT || ts - this._errT > 3000) { this._errT = ts; console.error(e); } G.input.endFrame(); }
  },
  frame(ts) {
    const dt = Math.min(0.033, (ts - (this.last || ts)) / 1000); this.last = ts;
    G.input.poll();
    const c = G.ctl();
    if (this.mode === 'play') {
      if (c.pause) this.pause();
      else if (c.inv) this.openInventory();
      else {
        this.world.ctl = c; this.world.update(dt); this.run.stats.time += dt;
        if (this.player.dead && this.mode === 'play') { this.mode = 'dying'; this.deathT = 1.6; G.fx.flash('#000', 0.4); G.sfx('hurt'); }
      }
    } else if (this.mode === 'dying') {
      this.world.ctl = G.noCtl; this.world.update(dt * 0.35); this.deathT -= dt;
      if (this.deathT <= 0) this.finish(false);
    } else if (this.mode === 'story') { G.story.update(dt);
    } else if (G.ui.open) {
      if (this.mode === 'menu' && c.inv && G.ui.back) G.ui.back(); else G.ui.navUpdate(dt);
    }
    if (!(this.mode === 'menu' && this.world && (this._mf = (this._mf || 0) + 1) % 4)) this.draw(dt);
    G.input.endFrame();
  },
  draw(dt) {
    const ctx = this.ctx, k = G.canvas.width / G.W;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    if (this.mode === 'story' && G.story.a) return G.story.draw(ctx);
    if (this.world) {
      this.world.draw(ctx); G.drawHUD(ctx, this.world, this);
      if (this.mode === 'dying') { ctx.fillStyle = `rgba(10,0,10,${0.6 * (1 - this.deathT / 1.6)})`; ctx.fillRect(0, 0, G.W, G.H); }
    } else { if (G.R3.show) G.R3.show(false); this.drawBackdrop(ctx); }
  },
  // 메뉴 배경: 밤하늘 · 일곱 금촛대의 빛 · 바다와 절벽
  drawBackdrop(ctx) {
    const t = performance.now() / 1000, W = G.W, H = G.H;
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#07050f'); g.addColorStop(0.55, '#1a1026'); g.addColorStop(1, '#2a1424');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    for (const s of this.stars) { ctx.globalAlpha = 0.35 + Math.sin(t * s.s * 3 + s.x) * 0.3; ctx.fillStyle = '#fff6dd'; ctx.beginPath(); ctx.arc(s.x, s.y * 0.75, s.r * 0.8, 0, G.TAU); ctx.fill(); }
    ctx.globalAlpha = 1;
    G.glow(ctx, W / 2, H * 0.28, 520, '#ffb85a', 0.2);
    for (let i = 0; i < 7; i++) { // 일곱 금촛대 (계 1:12)
      const a = Math.PI + (i + 0.5) * Math.PI / 7, x = W / 2 + Math.cos(a) * 420, y = H * 0.52 + Math.sin(a) * 260;
      G.glow(ctx, x, y, 60, '#ffcf6a', 0.35 + Math.sin(t * 2 + i) * 0.08);
      ctx.fillStyle = 'rgba(255,214,130,0.55)'; ctx.fillRect(x - 1.5, y + 4, 3, 22); ctx.fillRect(x - 8, y + 24, 16, 3);
      G.flame(ctx, x, y + 4, 0.45, t, '#ffbe5a', i);
    }
    // 바다 · 절벽
    const sea = ctx.createLinearGradient(0, H * 0.72, 0, H); sea.addColorStop(0, '#1c1430'); sea.addColorStop(1, '#0a0812');
    ctx.fillStyle = sea; ctx.fillRect(0, H * 0.72, W, H * 0.28);
    ctx.strokeStyle = 'rgba(255,200,120,0.12)'; ctx.lineWidth = 1.5;
    for (let i = 0; i < 9; i++) { const y = H * 0.75 + i * 18, o = Math.sin(t * 0.6 + i) * 30; ctx.beginPath(); ctx.moveTo(W / 2 - 300 + o - i * 20, y); ctx.lineTo(W / 2 + 300 + o + i * 20, y); ctx.stroke(); }
    ctx.fillStyle = '#0a0610'; ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(0, H * 0.78); ctx.quadraticCurveTo(110, H * 0.74, 210, H * 0.8); ctx.lineTo(330, H * 0.82); ctx.quadraticCurveTo(380, H * 0.9, 420, H); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(W, H); ctx.lineTo(W, H * 0.8); ctx.quadraticCurveTo(W - 140, H * 0.78, W - 240, H * 0.86); ctx.lineTo(W - 330, H); ctx.closePath(); ctx.fill();
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 40; i++) { const k = (t * 0.05 + i / 40) % 1, x = (i * 97) % W + Math.sin(t + i) * 20, y = H - k * H; ctx.globalAlpha = (1 - k) * 0.5; ctx.fillStyle = '#ffb860'; ctx.beginPath(); ctx.arc(x, y, 1.4, 0, G.TAU); ctx.fill(); }
    ctx.restore();
    const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.6)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  },
};
addEventListener('load', () => { (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => G.game.init()); });
