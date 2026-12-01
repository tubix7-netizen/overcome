'use strict';
// ───────── v2 효과음: 겹겹이 합성한 타격음 · 휘두름 · 모으기 · 영혼 · 기술 ─────────
// 음원 파일 없이 WebAudio로 실시간 합성. 압축기 + 짧은 잔향으로 '쫀득한' 타격감.
// 타격음은 무게(G.hitW: l 가벼움 · m 보통 · h 묵직 · x 모아치기)에 따라 다르게, 매번 음높이가 살짝 달라짐.
(() => {
  const A = G.audio;
  let bus = null;
  const init = () => {
    if (bus || !A.ctx) return bus;
    const c = A.ctx;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.knee.value = 8; comp.ratio.value = 5; comp.attack.value = 0.002; comp.release.value = 0.12;
    const dry = c.createGain(); dry.gain.value = 1;
    const rev = c.createConvolver(), len = Math.round(c.sampleRate * 0.9), ir = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
    rev.buffer = ir; const wet = c.createGain(); wet.gain.value = 0.16;
    dry.connect(comp); dry.connect(rev); rev.connect(wet); wet.connect(comp); comp.connect(A.sfxBus);
    bus = dry; return bus;
  };
  const R = (v, k = 0.06) => v * (1 + (Math.random() * 2 - 1) * k);
  // 기본 소리 조각
  const osc = (type, f0, f1, dur, vol, o = {}) => {
    const c = A.ctx, t = c.currentTime + (o.delay || 0), os = c.createOscillator(), g = c.createGain();
    os.type = type; os.frequency.setValueAtTime(f0, t); if (f1 && f1 !== f0) os.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur * (o.slide || 1));
    if (o.det) os.detune.value = o.det;
    const at = o.at || 0.003; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + at); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let node = os;
    if (o.lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; f.Q.value = o.q || 0.7; node.connect(f); node = f; }
    if (o.vib) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = o.vib; lg.gain.value = o.vibD || 8; l.connect(lg); lg.connect(os.frequency); l.start(t); l.stop(t + dur + 0.05); }
    node.connect(g); g.connect(init()); os.start(t); os.stop(t + dur + 0.05);
  };
  const noise = (dur, vol, o = {}) => {
    const c = A.ctx, t = c.currentTime + (o.delay || 0), s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = A.noiseBuf(); f.type = o.type || 'bandpass'; f.Q.value = o.q || 0.9;
    f.frequency.setValueAtTime(o.f0 || 1500, t); if (o.f1) f.frequency.exponentialRampToValueAtTime(o.f1, t + dur);
    const at = o.at || 0.002; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + at); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(init()); s.start(t, Math.random() * 0.6); s.stop(t + dur + 0.05);
  };
  const bell = (f, dur, vol, delay = 0) => { osc('sine', f, f, dur, vol, { delay }); osc('sine', f * 2.76, f * 2.76, dur * 0.5, vol * 0.35, { delay }); osc('sine', f * 5.4, f * 5.4, dur * 0.25, vol * 0.15, { delay }); };
  const whoosh = (dur, vol, f0, f1, delay = 0) => noise(dur, vol, { f0, f1, q: 1.4, at: dur * 0.35, delay });
  const thump = (f0, f1, dur, vol, delay = 0) => osc('sine', f0, f1, dur, vol, { delay, at: 0.002 });

  const HIT = {
    l: () => { thump(R(170), 70, 0.09, 0.32); noise(0.05, 0.22, { f0: R(2600), q: 1.2 }); osc('square', R(1300), 300, 0.025, 0.05); },
    m: () => { thump(R(140), 48, 0.13, 0.42); noise(0.09, 0.3, { f0: R(1500), q: 1 }); noise(0.03, 0.18, { type: 'highpass', f0: 3500 }); osc('square', R(900), 200, 0.03, 0.06); },
    h: () => { thump(R(115), 36, 0.22, 0.6); noise(0.2, 0.36, { type: 'lowpass', f0: 1100, f1: 300 }); noise(0.06, 0.3, { f0: R(2200), q: 1.4 }); osc('sawtooth', R(220), 60, 0.08, 0.08, { lp: 900 }); },
    x: () => { thump(R(100), 30, 0.38, 0.75); noise(0.42, 0.42, { type: 'lowpass', f0: 1400, f1: 180 }); noise(0.08, 0.34, { f0: 2400, q: 1.5 }); osc('triangle', 660, 640, 0.45, 0.07, { delay: 0.01 }); osc('triangle', 990, 980, 0.35, 0.05, { delay: 0.01 }); },
  };
  const NEW = {
    hit: () => (HIT[G.hitW] || HIT.m)(),
    crit: () => { (HIT[G.hitW] || HIT.m)(); bell(R(1760, 0.03), 0.35, 0.08); noise(0.06, 0.2, { type: 'highpass', f0: 5000 }); },
    swing_l: () => { whoosh(0.13, 0.22, R(2400), 700); osc('sine', R(320), 180, 0.08, 0.03); },
    swing_m: () => { whoosh(0.18, 0.28, R(1800), 450); osc('sine', R(240), 120, 0.12, 0.05); },
    swing_h: () => { whoosh(0.3, 0.34, R(1100), 220); thump(R(110), 55, 0.25, 0.12); },
    slash: () => NEW.swing_l(), heavy: () => NEW.swing_h(),
    wand_l: () => { whoosh(0.12, 0.18, R(2200), 800); osc('sine', R(660), 520, 0.15, 0.04, { vib: 9, vibD: 20 }); },
    wand_h: () => { whoosh(0.26, 0.26, R(1500), 300); osc('sine', R(520), 380, 0.3, 0.06, { vib: 7, vibD: 25 }); osc('sine', R(780), 600, 0.3, 0.035, { vib: 6, vibD: 25 }); },
    slam: () => { thump(R(95), 28, 0.55, 0.7); noise(0.6, 0.45, { type: 'lowpass', f0: 900, f1: 120 }); for (let i = 0; i < 4; i++) noise(0.04, 0.12, { f0: R(2000, 0.4), delay: 0.08 + i * 0.05 }); },
    boom: () => { thump(R(90), 30, 0.5, 0.6); noise(0.5, 0.4, { type: 'lowpass', f0: 800, f1: 140 }); },
    charge1: () => { bell(523, 0.25, 0.1); osc('triangle', 523, 1046, 0.2, 0.04); },
    charge2: () => { bell(698, 0.28, 0.11); osc('triangle', 698, 1396, 0.2, 0.05); },
    charge3: () => { bell(988, 0.4, 0.13); bell(1318, 0.4, 0.07, 0.04); noise(0.3, 0.1, { type: 'highpass', f0: 6000, at: 0.05 }); },
    bow: () => { osc('triangle', R(260), 190, 0.14, 0.18); noise(0.03, 0.2, { type: 'highpass', f0: 3000 }); whoosh(0.12, 0.12, 3500, 1500, 0.01); },
    bow_big: () => { osc('triangle', R(180), 120, 0.22, 0.24); noise(0.05, 0.25, { type: 'highpass', f0: 2500 }); whoosh(0.25, 0.2, 2800, 700, 0.01); thump(150, 70, 0.12, 0.15); },
    shoot: () => NEW.bow(),
    orb: () => { osc('sine', R(520), 880, 0.16, 0.12); osc('sine', R(780), 1300, 0.12, 0.05, { delay: 0.02 }); noise(0.08, 0.06, { type: 'highpass', f0: 5000 }); },
    orb_s: () => { osc('sine', R(700), 1100, 0.09, 0.05); },
    magic: () => { bell(R(660), 0.4, 0.09); osc('sine', 440, 880, 0.3, 0.05, { vib: 8, vibD: 15 }); },
    magic_boom: () => { thump(R(160), 50, 0.25, 0.4); noise(0.3, 0.26, { f0: 1800, f1: 400, q: 0.8 }); bell(R(880), 0.3, 0.05); },
    beam: () => { osc('sawtooth', R(180), 160, 0.6, 0.06, { lp: 1600, vib: 30, vibD: 12 }); osc('sine', 720, 700, 0.6, 0.05); },
    zap: () => { noise(0.18, 0.28, { type: 'highpass', f0: R(2500), q: 0.5 }); osc('sawtooth', R(1400), 200, 0.08, 0.06); osc('square', R(90), 60, 0.12, 0.08, { lp: 600 }); },
    fire: () => { noise(0.5, 0.3, { type: 'lowpass', f0: 700, f1: 1800, at: 0.05 }); noise(0.35, 0.12, { f0: 2400, delay: 0.05 }); },
    water: () => { for (let i = 0; i < 6; i++) osc('sine', R(500 + i * 120, 0.3), R(900 + i * 140, 0.3), 0.07, 0.06, { delay: i * 0.04 }); whoosh(0.3, 0.12, 900, 2400); },
    wind: () => { whoosh(0.7, 0.24, 400, 2200); whoosh(0.6, 0.14, 2600, 600, 0.15); },
    horn: () => { for (const f of [220, 277, 330]) osc('sawtooth', f, f * 1.01, 0.75, 0.07, { lp: 1400, at: 0.06, vib: 5, vibD: 3 }); thump(80, 40, 0.5, 0.3, 0.05); },
    holy: () => { for (const [f, d] of [[880, 0], [1108, 0.05], [1318, 0.1], [1760, 0.15]]) bell(f, 0.7, 0.06, d); noise(0.5, 0.06, { type: 'highpass', f0: 7000, at: 0.1 }); },
    holy_s: () => bell(R(1318), 0.2, 0.04),
    soul1: () => bell(784, 0.35, 0.08), soul2: () => bell(988, 0.35, 0.09), soul3: () => { bell(1175, 0.5, 0.1); bell(1568, 0.5, 0.05, 0.05); },
    fusion: () => { [523, 659, 784, 1046, 1318].forEach((f, i) => bell(f, 0.6, 0.08, i * 0.045)); whoosh(0.5, 0.25, 300, 3000); thump(120, 40, 0.5, 0.45, 0.2); },
    summon: () => { whoosh(0.5, 0.2, 300, 2400); [392, 494, 587].forEach((f, i) => osc('sine', f, f * 1.5, 0.5, 0.05, { delay: i * 0.06, vib: 6, vibD: 10 })); },
    scroll: () => { noise(0.12, 0.12, { type: 'highpass', f0: 4000 }); [659, 784, 988].forEach((f, i) => bell(f, 0.4, 0.07, 0.06 + i * 0.07)); },
    unlock: () => { [523, 659, 784, 1046].forEach((f, i) => { bell(f, 0.5, 0.08, i * 0.09); osc('square', f, f, 0.12, 0.025, { delay: i * 0.09, lp: 2000 }); }); },
    bite: () => { noise(0.05, 0.2, { f0: R(1800) }); thump(R(200), 90, 0.06, 0.15); },
    peck: () => { noise(0.04, 0.18, { type: 'highpass', f0: 3000 }); osc('square', R(1600), 600, 0.03, 0.04); },
    slam_s: () => { thump(R(120), 45, 0.2, 0.3); noise(0.15, 0.15, { type: 'lowpass', f0: 800 }); },
    dash: () => { whoosh(0.2, 0.26, R(600), 2600); osc('sine', R(300), 600, 0.12, 0.04); },
    step: () => noise(0.035, 0.035, { type: 'lowpass', f0: R(380, 0.3) }),
    die: () => { osc('square', R(420), 90, 0.16, 0.06, { lp: 1600 }); noise(0.14, 0.18, { f0: R(1400) }); thump(R(130), 50, 0.15, 0.25); },
    hurt: () => { thump(R(150), 50, 0.2, 0.5); osc('sawtooth', R(330), 160, 0.18, 0.1, { lp: 1200 }); noise(0.16, 0.25, { f0: 700 }); },
  };
  const old = G.sfx, last = {};
  G.sfx = n => {
    if (!NEW[n]) return old(n);
    if (!A.ctx || (G.settings && G.settings.mute)) return;
    const now = performance.now(), gap = n === 'hit' || n === 'crit' ? 28 : n === 'step' ? 120 : 40;
    if (last[n] && now - last[n] < gap) return; last[n] = now;
    try { init(); NEW[n](); } catch (e) { }
  };
})();
