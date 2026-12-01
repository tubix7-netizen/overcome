'use strict';
// ───────── 공용 유틸 / 입력 / 사운드 / 저장 ─────────
const G = window.G = {};
G.W = 1280; G.H = 720; G.TAU = Math.PI * 2;
G.rand = (a = 0, b = 1) => a + Math.random() * (b - a);
G.randi = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
G.pick = a => a[Math.floor(Math.random() * a.length)];
G.chance = p => Math.random() < p;
G.clamp = (v, a, b) => v < a ? a : v > b ? b : v;
G.lerp = (a, b, t) => a + (b - a) * t;
G.dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
G.ang = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
G.angDiff = (a, b) => { let d = (b - a) % G.TAU; if (d > Math.PI) d -= G.TAU; if (d < -Math.PI) d += G.TAU; return d; };
G.shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
G.wpick = (arr, w) => { let t = 0; for (const x of arr) t += w(x); let r = Math.random() * t; for (const x of arr) { r -= w(x); if (r <= 0) return x; } return arr[arr.length - 1]; };
G.uid = () => Math.random().toString(36).slice(2, 10);
G.outBack = t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
G.outCubic = t => 1 - Math.pow(1 - t, 3);
G.esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ───────── 입력: 키보드(e.code 사용 → 한글 IME에서도 동작) + 마우스 + 게임패드 ─────────
const I = G.input = { keys: {}, pressed: {}, mx: 640, my: 360, ldown: false, rdown: false, lclick: false, rclick: false, wheel: 0, usingPad: false, pad: null, padPrev: [], padPressed: [] };
addEventListener('keydown', e => {
  const c = e.code;
  if (!I.keys[c]) I.pressed[c] = true;
  I.keys[c] = true; I.usingPad = false; I.usingTouch = false;
  if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(c)) e.preventDefault();
  G.audio.unlock();
});
addEventListener('keyup', e => { I.keys[e.code] = false; });
addEventListener('blur', () => { I.keys = {}; I.ldown = I.rdown = false; });
addEventListener('mousemove', e => {
  if (!G.canvas) return;
  const p = G.toCanvas(e.clientX, e.clientY);
  I.mx = p.x; I.my = p.y; I.usingPad = false;
  if (!(e.sourceCapabilities && e.sourceCapabilities.firesTouchEvents)) I.usingTouch = false;
});
addEventListener('blur', () => { if (G.game && G.game.autoPause) G.game.autoPause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && G.game && G.game.autoPause) G.game.autoPause(); });
addEventListener('mousedown', e => {
  G.audio.unlock();
  if (e.target !== G.canvas) return;
  if (e.button === 0) { I.ldown = true; I.lclick = true; }
  if (e.button === 2) { I.rdown = true; I.rclick = true; }
});
addEventListener('mouseup', e => { if (e.button === 0) I.ldown = false; if (e.button === 2) I.rdown = false; });
addEventListener('wheel', e => { if (e.target === G.canvas) I.wheel += Math.sign(e.deltaY); }, { passive: true });
addEventListener('contextmenu', e => e.preventDefault());

I.down = c => !!I.keys[c];
I.hit = c => !!I.pressed[c];
I.pbtn = i => !!(I.pad && I.pad.buttons[i] && (I.pad.buttons[i].pressed || I.pad.buttons[i].value > 0.4));
I.phit = i => !!I.padPressed[i];
I.poll = () => {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  I.pad = null;
  for (const p of pads) if (p && p.connected) { I.pad = p; break; }
  I.padPressed = [];
  if (!I.pad) return;
  I.pad.buttons.forEach((b, i) => {
    const v = b.pressed || b.value > 0.4;
    if (v && !I.padPrev[i]) { I.padPressed[i] = true; I.usingPad = true; G.audio.unlock(); }
    I.padPrev[i] = v;
  });
  if (I.pad.axes.some(v => Math.abs(v) > 0.4)) I.usingPad = true;
};
I.stick = n => {
  if (!I.pad) return { x: 0, y: 0, m: 0 };
  const x = I.pad.axes[n * 2] || 0, y = I.pad.axes[n * 2 + 1] || 0, m = Math.hypot(x, y), dz = 0.22;
  if (m < dz) return { x: 0, y: 0, m: 0 };
  const mm = Math.min(1, (m - dz) / 0.7);
  return { x: x / m * mm, y: y / m * mm, m: mm };
};
I.endFrame = () => { I.pressed = {}; I.lclick = I.rclick = false; I.wheel = 0; if (G.touch) G.touch.endFrame(); };
I.stickAim = () => I.usingPad || I.usingTouch;

// 통합 조작 (패드 표준 매핑: A대시 B물약 X상호작용 Y타겟전환 LB조준 RB/LT특수기 RT공격 Back인벤 Start일시정지)
G.ctl = () => {
  const m = { x: 0, y: 0 };
  if (I.down('KeyW') || I.down('ArrowUp')) m.y -= 1;
  if (I.down('KeyS') || I.down('ArrowDown')) m.y += 1;
  if (I.down('KeyA') || I.down('ArrowLeft')) m.x -= 1;
  if (I.down('KeyD') || I.down('ArrowRight')) m.x += 1;
  const ls = I.stick(0);
  if (ls.m) { m.x = ls.x; m.y = ls.y; }
  const T = G.touch && G.touch.active ? G.touch : null;
  if (T && T.L) { m.x = T.L.x; m.y = T.L.y; }
  const len = Math.hypot(m.x, m.y); if (len > 1) { m.x /= len; m.y /= len; }
  let rs = I.stick(1);
  if (T) return {
    move: m, rstick: { x: 0, y: 0, m: 0 }, attack: T.held('attack'), skill: T.hit('skillUp'), aimVec: T.releasedAim || T.skillAim, dash: T.hit('dash'), interact: T.hit('interact'),
    potion: T.hit('potion'), relic: T.hit('relic'), lock: false, cycle: false, inv: T.hit('inv'), pause: T.hit('pause') || I.hit('Escape'),
  };
  return {
    move: m, rstick: rs,
    attack: I.ldown || I.down('KeyJ') || I.pbtn(7) || rs.m > 0.45,
    skill: I.rdown || I.down('KeyK') || I.pbtn(5) || I.pbtn(6),
    dash: I.hit('Space') || I.hit('ShiftLeft') || I.hit('ShiftRight') || I.phit(0),
    interact: I.hit('KeyE') || I.phit(2),
    potion: I.hit('KeyQ') || I.phit(1),
    lock: I.hit('Tab') || I.hit('KeyT') || I.phit(4) || I.phit(11),
    cycle: I.hit('KeyR') || I.wheel !== 0,
    relic: I.hit('KeyF') || I.phit(3),
    inv: I.hit('KeyI') || I.hit('KeyB') || I.phit(8),
    pause: I.hit('Escape') || I.hit('KeyP') || I.phit(9),
  };
};

// ───────── 사운드 (WebAudio 합성, 외부 파일 없음) ─────────
G.audio = {
  ctx: null, on: true, last: {},
  unlock() {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
        this.ctx = new AC(); this.master = this.ctx.createGain(); this.master.connect(this.ctx.destination);
        this.sfxBus = this.ctx.createGain(); this.sfxBus.connect(this.master);
        this.musicBus = this.ctx.createGain(); this.musicBus.connect(this.master);
        this.applyVolume();
        if (G.music && G.music.name) G.music.start();
      }
      if (this.ctx.state === 'suspended') this.ctx.resume();
    } catch (e) { }
  },
  applyVolume() {
    if (!this.ctx) return;
    const S = G.settings || {}, t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(S.mute ? 0 : 0.9, t, 0.05);
    this.sfxBus.gain.setTargetAtTime(0.34 * (S.sfx ?? 0.8), t, 0.05);
    this.musicBus.gain.setTargetAtTime(0.55 * (S.bgm ?? 0.6), t, 0.05);
  },
  noiseBuf() {
    if (!this.nbuf) {
      const c = this.ctx; this.nbuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
      const ch = this.nbuf.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
    }
    return this.nbuf;
  },
  tone(f, d, type = 'square', v = 0.2, slide = 0, delay = 0) {
    const c = this.ctx, t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
    o.connect(g); g.connect(this.sfxBus); o.start(t); o.stop(t + d + 0.03);
  },
  noise(d, v = 0.2, freq = 1800, delay = 0) {
    const c = this.ctx, t = c.currentTime + delay;
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noiseBuf(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.8;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
    s.connect(f); f.connect(g); g.connect(this.sfxBus); s.start(t, Math.random() * 0.5); s.stop(t + d + 0.03);
  }
};
const SFX = {
  slash: A => { A.noise(0.09, 0.22, 3200); A.tone(720, 0.07, 'triangle', 0.07, -420); },
  heavy: A => { A.noise(0.2, 0.3, 900); A.tone(170, 0.16, 'sawtooth', 0.11, -90); },
  shoot: A => { A.tone(950, 0.08, 'triangle', 0.08, 500); A.noise(0.05, 0.08, 4000); },
  magic: A => { A.tone(500, 0.16, 'sine', 0.1, 600); A.tone(760, 0.16, 'sine', 0.05, 420, 0.03); },
  summon: A => { A.tone(300, 0.3, 'sine', 0.1, 500); A.tone(450, 0.3, 'triangle', 0.05, 300, 0.05); },
  hit: A => { A.noise(0.06, 0.18, 1500); A.tone(230, 0.05, 'square', 0.05, -80); },
  crit: A => { A.noise(0.09, 0.26, 2400); A.tone(1250, 0.08, 'square', 0.06, -650); },
  hurt: A => { A.tone(320, 0.2, 'sawtooth', 0.15, -230); A.noise(0.15, 0.2, 600); },
  dash: A => { A.noise(0.15, 0.16, 1300); A.tone(400, 0.1, 'sine', 0.04, 300); },
  coin: A => { A.tone(1320, 0.05, 'square', 0.05); A.tone(1760, 0.09, 'square', 0.04, 0, 0.05); },
  pick: A => { A.tone(660, 0.1, 'triangle', 0.1); A.tone(990, 0.14, 'triangle', 0.09, 0, 0.08); },
  loot: A => { [784, 988, 1175, 1568].forEach((f, i) => A.tone(f, 0.25, 'sine', 0.07, 0, i * 0.07)); },
  card: A => { [523, 659, 784, 1046].forEach((f, i) => A.tone(f, 0.2, 'triangle', 0.08, 0, i * 0.06)); },
  levelup: A => { [392, 523, 659, 784, 1046].forEach((f, i) => A.tone(f, 0.22, 'square', 0.05, 0, i * 0.07)); },
  boom: A => { A.noise(0.45, 0.35, 380); A.tone(90, 0.4, 'sine', 0.25, -50); },
  die: A => { A.tone(420, 0.14, 'square', 0.06, -300); A.noise(0.12, 0.12, 1800); },
  boss: A => { A.tone(70, 1.1, 'sawtooth', 0.18, 40); A.noise(0.9, 0.2, 300); },
  door: A => { A.tone(220, 0.3, 'triangle', 0.1, 220); A.tone(330, 0.35, 'triangle', 0.07, 330, 0.1); },
  ui: A => { A.tone(880, 0.05, 'triangle', 0.06); },
  tele: A => { A.tone(260, 0.12, 'sine', 0.04, 120); },
  lock: A => { A.tone(1000, 0.06, 'square', 0.04); A.tone(1400, 0.06, 'square', 0.04, 0, 0.05); },
  heal: A => { A.tone(600, 0.2, 'sine', 0.08, 400); A.tone(900, 0.25, 'sine', 0.06, 300, 0.08); },
  buy: A => { A.tone(1046, 0.08, 'square', 0.05); A.tone(1318, 0.08, 'square', 0.05, 0, 0.06); A.tone(1568, 0.14, 'square', 0.05, 0, 0.12); },
  deny: A => { A.tone(200, 0.15, 'square', 0.07, -60); },
  break: A => { A.noise(0.12, 0.26, 2600); A.noise(0.18, 0.18, 700, 0.02); A.tone(140, 0.12, 'triangle', 0.08, -60); },
  spike: A => { A.noise(0.07, 0.16, 5200); A.tone(1500, 0.08, 'square', 0.03, -900); },
  fire: A => { A.noise(0.5, 0.2, 500); A.noise(0.35, 0.1, 1400, 0.05); },
  gate: A => { A.noise(0.6, 0.16, 220); A.tone(90, 0.5, 'sawtooth', 0.06, 30); A.tone(660, 0.3, 'triangle', 0.04, 220, 0.25); },
};
G.sfx = n => {
  const A = G.audio; if (!A.ctx || !SFX[n] || (G.settings && G.settings.mute)) return;
  const now = performance.now(); if (A.last[n] && now - A.last[n] < 40) return; A.last[n] = now;
  try { SFX[n](A); } catch (e) { }
};

// ───────── 저장 (localStorage, 실패해도 게임은 동작) ─────────
G.store = {
  get(k, d) { try { const v = localStorage.getItem('wao_' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('wao_' + k, JSON.stringify(v)); } catch (e) { } },
  del(k) { try { localStorage.removeItem('wao_' + k); } catch (e) { } },
};

// ───────── 모바일 · 앱 환경 보호 ─────────
G.isTouch = (window.matchMedia && matchMedia('(pointer: coarse)').matches) || navigator.maxTouchPoints > 0;
G.rotated = false; // 세로로 들고 있을 때 화면을 90° 돌려 가로로 고정 표시
// 화면 좌표 → 게임 캔버스 좌표 (회전 상태 반영)
G.toCanvas = (cx, cy) => {
  const r = G.canvas.getBoundingClientRect();
  if (G.rotated) return { x: (cy - r.top) / r.height * G.W, y: (r.right - cx) / r.width * G.H };
  return { x: (cx - r.left) / r.width * G.W, y: (cy - r.top) / r.height * G.H };
};
// 확대(핀치·더블탭·Ctrl+휠·Ctrl+=), 글자 선택, 길게 누르기 메뉴, 끌기, 당겨서 새로고침 차단
(() => {
  const stop = e => { if (e.cancelable) e.preventDefault(); };
  const scrollable = el => el && el.closest && el.closest('.cx-grid, .chips, .scroll-y, .screen, .inv-col, .map-side');
  ['gesturestart', 'gesturechange', 'gestureend', 'selectstart', 'dragstart', 'dblclick'].forEach(t => document.addEventListener(t, stop, { passive: false }));
  document.addEventListener('touchmove', e => { if (e.target === G.canvas) return; if (e.touches.length > 1 || !scrollable(e.target)) stop(e); }, { passive: false });
  document.addEventListener('touchstart', e => { if (e.target !== G.canvas && e.touches.length > 1) stop(e); }, { passive: false });
  addEventListener('wheel', e => { if (e.ctrlKey || e.metaKey) stop(e); }, { passive: false });
  addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && ['Equal', 'Minus', 'NumpadAdd', 'NumpadSubtract', 'Digit0', 'Numpad0'].includes(e.code)) stop(e); });
})();
// 전체 화면 + 가로 방향 잠금 (지원하는 기기: 안드로이드 크롬 등)
G.goFullscreen = async () => {
  try {
    const el = document.documentElement;
    if (!document.fullscreenElement && !document.webkitFullscreenElement) {
      if (el.requestFullscreen) await el.requestFullscreen({ navigationUI: 'hide' });
      else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
    }
  } catch (e) { }
  try { if (screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape'); } catch (e) { }
};
G.exitFullscreen = () => { try { if (document.fullscreenElement) document.exitFullscreen(); else if (document.webkitFullscreenElement) document.webkitExitFullscreen(); } catch (e) { } };
G.isFullscreen = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
// 플레이 중 화면 꺼짐 방지
G.wake = {
  lock: null,
  async on() { try { if ('wakeLock' in navigator && !this.lock) { this.lock = await navigator.wakeLock.request('screen'); this.lock.addEventListener('release', () => { this.lock = null; }); } } catch (e) { } },
  off() { try { if (this.lock) this.lock.release(); } catch (e) { } this.lock = null; },
};
document.addEventListener('visibilitychange', () => { if (!document.hidden && G.game && G.game.world) G.wake.on(); });
// 진동 (설정에서 끌 수 있음)
G.buzz = p => { try { if (G.settings && G.settings.vibrate && navigator.vibrate) navigator.vibrate(p); } catch (e) { } };

// 글자 크기 배율 (설정 → HUD·메뉴 모두 반영)
G.ts = () => (G.settings && G.settings.textSize) || 1.35;
G.applyTextSize = () => { document.documentElement.style.setProperty('--ts', G.ts()); };
