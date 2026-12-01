'use strict';
// ───────── 절차 생성 BGM (음원 파일 없이 WebAudio로 실시간 연주) ─────────
// 지역마다 선법(모드)·빠르기·악기 구성이 다르고, 전투 중에는 드럼 레이어가 켜집니다.
const MODES = {
  ionian: [0, 2, 4, 5, 7, 9, 11], dorian: [0, 2, 3, 5, 7, 9, 10], phrygian: [0, 1, 3, 5, 7, 8, 10], lydian: [0, 2, 4, 6, 7, 9, 11],
  mixolydian: [0, 2, 4, 5, 7, 9, 10], aeolian: [0, 2, 3, 5, 7, 8, 10], harmonic: [0, 2, 3, 5, 7, 8, 11], phrydom: [0, 1, 4, 5, 7, 8, 10], locrian: [0, 1, 3, 5, 6, 8, 10],
};
const TH = (bpm, root, mode, prog, o = {}) => ({ bpm, root, mode, prog, pad: 0.07, bass: 0.09, bassRate: 8, arp: 0.03, arpRate: 2, lead: 0.045, leadRate: 4, drums: 0, ...o });
G.THEMES = {
  title: TH(70, 50, 'ionian', [0, 4, 5, 3], { arp: 0.025, bass: 0.06, lead: 0.05 }),
  map: TH(84, 52, 'mixolydian', [0, 6, 3, 4], { lead: 0.04 }),
  shop: TH(96, 55, 'ionian', [0, 3, 4, 0], { drums: 0.25, always: true, arpRate: 4, lead: 0.04 }),
  marble: TH(100, 50, 'dorian', [0, 3, 6, 4], { drums: 0.8 }),
  prison: TH(92, 45, 'aeolian', [0, 5, 6, 4], { drums: 0.8, arp: 0.022 }),
  altar: TH(104, 47, 'phrygian', [0, 1, 0, 6], { drums: 0.9 }),
  purple: TH(100, 48, 'harmonic', [0, 3, 4, 0], { drums: 0.8 }),
  ash: TH(86, 45, 'aeolian', [0, 2, 5, 4], { drums: 0.7, arpRate: 4, lead: 0.035 }),
  door: TH(108, 53, 'lydian', [0, 1, 4, 0], { drums: 0.8 }),
  gold: TH(96, 51, 'mixolydian', [0, 6, 0, 4], { drums: 0.8 }),
  void: TH(80, 46, 'locrian', [0, 1, 4, 3], { drums: 0.6, arp: 0.02 }),
  babylon: TH(112, 48, 'phrydom', [0, 1, 0, 6], { drums: 1 }),
  heaven: TH(116, 50, 'ionian', [0, 5, 3, 4], { drums: 1, pad: 0.09 }),
  boss: TH(138, 45, 'harmonic', [0, 5, 3, 4], { drums: 1.1, always: true, bassRate: 2, arp: 0.035, lead: 0.05, leadRate: 2 }),
  final: TH(148, 43, 'phrygian', [0, 1, 5, 4], { drums: 1.2, always: true, bassRate: 2, arp: 0.04, lead: 0.055, leadRate: 2, pad: 0.09 }),
  victory: TH(76, 55, 'ionian', [0, 3, 4, 0], { lead: 0.06, arp: 0.03, pad: 0.09 }),
  defeat: TH(58, 45, 'aeolian', [0, 5, 3, 4], { arp: 0.015, lead: 0.035, bass: 0.06 }),
};

const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hash = s => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7);

G.music = {
  name: null, th: null, out: null, step: 0, nextT: 0, timer: null, combat: false, mel: [],
  play(name) { if (this.name === name) return; this.name = name; this.start(); },
  start() {
    const A = G.audio, th = G.THEMES[this.name];
    if (!th || !A.ctx || !A.musicBus) return;
    const now = A.ctx.currentTime;
    if (this.out) { const o = this.out; o.gain.setTargetAtTime(0, now, 0.3); setTimeout(() => o.disconnect(), 2000); }
    this.out = A.ctx.createGain(); this.out.gain.value = 0; this.out.gain.setTargetAtTime(1, now + 0.05, 0.5); this.out.connect(A.musicBus);
    this.th = th; this.step = 0; this.nextT = now + 0.1; this.mel = this.melody(th, this.name);
    if (!this.timer) this.timer = setInterval(() => this.tick(), 40);
  },
  melody(th, name) {
    const r = rng(hash(name)), out = [];
    let d = 4;
    for (let s = 0; s < th.prog.length * 16; s++) {
      if (s % th.leadRate) { out.push(null); continue; }
      const bar = Math.floor(s / 16), root = th.prog[bar], beat = s % 16;
      if (beat === 0) d = root + [0, 2, 4][Math.floor(r() * 3)] + 7;
      else if (r() < 0.25) { out.push(null); continue; }
      else d += [-2, -1, -1, 1, 1, 2][Math.floor(r() * 6)];
      d = Math.max(3, Math.min(13, d)); out.push(d);
    }
    return out;
  },
  freq(deg, oct) {
    const th = this.th, m = MODES[th.mode], n = ((deg % 7) + 7) % 7;
    const midi = th.root + 12 * oct + m[n] + 12 * Math.floor(deg / 7);
    return 440 * Math.pow(2, (midi - 69) / 12);
  },
  voice(f, t, dur, type, vol, att, rel, cutoff) {
    const c = G.audio.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + att);
    g.gain.setValueAtTime(vol, t + Math.max(att, dur)); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(att, dur) + rel);
    let node = o;
    if (cutoff) { const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = cutoff; o.connect(fl); node = fl; }
    node.connect(g); g.connect(this.out); o.start(t); o.stop(t + Math.max(att, dur) + rel + 0.05);
  },
  drum(kind, t, v) {
    const A = G.audio, c = A.ctx, g = c.createGain();
    g.connect(this.out);
    if (kind === 'kick') {
      const o = c.createOscillator(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
      g.gain.setValueAtTime(0.5 * v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22); o.connect(g); o.start(t); o.stop(t + 0.25); return;
    }
    const s = c.createBufferSource(), f = c.createBiquadFilter(); s.buffer = A.noiseBuf();
    f.type = kind === 'hat' ? 'highpass' : 'bandpass'; f.frequency.value = kind === 'hat' ? 7000 : 1800;
    const d = kind === 'hat' ? 0.04 : 0.14; g.gain.setValueAtTime((kind === 'hat' ? 0.06 : 0.22) * v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
    s.connect(f); f.connect(g); s.start(t, Math.random() * 0.5); s.stop(t + d + 0.02);
  },
  tick() {
    const A = G.audio; if (!A.ctx || A.ctx.state !== 'running' || !this.th || !this.out) return;
    const spb = 60 / this.th.bpm / 4, now = A.ctx.currentTime;
    if (this.nextT < now - 0.3) this.nextT = now + 0.05;
    while (this.nextT < now + 0.2) { this.play16(this.step, this.nextT, spb); this.nextT += spb; this.step++; }
  },
  play16(s, t, spb) {
    const th = this.th, bar = Math.floor(s / 16) % th.prog.length, i = s % 16, deg = th.prog[bar], chord = [deg, deg + 2, deg + 4];
    if (i === 0 && th.pad) chord.forEach((d, k) => this.voice(this.freq(d, 0), t, spb * 15, 'triangle', th.pad * (k ? 0.6 : 1), 0.4, 0.7, 1400));
    if (th.bass && i % th.bassRate === 0) this.voice(this.freq(deg, -1), t, spb * th.bassRate * 0.8, 'triangle', th.bass, 0.01, 0.12, 700);
    if (th.arp && i % th.arpRate === 0) { const k = (i / th.arpRate) % 4; this.voice(this.freq(chord[k % 3] + (k === 3 ? 7 : 0), 1), t, spb * 0.9, 'square', th.arp, 0.005, 0.12, 2600); }
    const m = this.mel[s % this.mel.length];
    if (th.lead && m !== null && m !== undefined) this.voice(this.freq(m, 0), t, spb * th.leadRate * 0.85, 'sine', th.lead, 0.02, 0.25);
    if (th.drums && (this.combat || th.always)) {
      const v = th.drums;
      if (i === 0 || i === 8 || (v >= 1 && (i === 6 || i === 10))) this.drum('kick', t, v);
      if (i === 4 || i === 12) this.drum('snare', t, v);
      if (i % 2 === 0) this.drum('hat', t, v * (i % 4 ? 0.6 : 1));
    }
  },
};
