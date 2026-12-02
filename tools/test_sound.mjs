import assert from 'node:assert/strict';

const voices = [], requests = [];
let context, inFlight = 0, maxInFlight = 0;
const parameter = () => ({
  value: 0, cancelScheduledValues() {}, cancelAndHoldAtTime() {}, setValueAtTime() {},
  exponentialRampToValueAtTime() {}, setTargetAtTime() {}
});
const node = () => ({
  gain: parameter(), frequency: parameter(), Q: parameter(), pan: parameter(),
  playbackRate: parameter(), threshold: parameter(), knee: parameter(), ratio: parameter(),
  attack: parameter(), release: parameter(), connect(target) { this.target = target }, disconnect() {},
  setPeriodicWave() {}, start(at) { voices.push({ at, node: this }) }, stop(at = 0) { this.end = at }
});

globalThis.document = new EventTarget();
document.hidden = false;
globalThis.AudioContext = class {
  constructor() { context = this }
  currentTime = 0;
  sampleRate = 8000;
  state = 'running';
  destination = node();
  createGain = node;
  createDynamicsCompressor = node;
  createConvolver = node;
  createOscillator = node;
  createBufferSource = node;
  createStereoPanner = node;
  createBiquadFilter = node;
  createPeriodicWave() { return {} }
  createBuffer(_channels, length, rate) {
    const data = new Float32Array(length);
    return { duration: length / rate, getChannelData: () => data };
  }
  async decodeAudioData() { return { duration: .13, recorded: true } }
};
globalThis.fetch = async url => {
  const name = new URL(url).pathname.split('/').at(-1);
  requests.push(name);
  maxInFlight = Math.max(maxInFlight, ++inFlight);
  await new Promise(resolve => setImmediate(resolve));
  inFlight--;
  if (name === 'swing3.m4a') return { ok: false, status: 404 };
  return { ok: true, arrayBuffer: async () => new ArrayBuffer(1) };
};

const { unlockSound, sound, combatFeedback, scoreScene, audioStep, enableMusic, enableSound } = await import('../sound.js');
async function flushRequests() {
  for (let k = 0; k < 15; k++) await new Promise(resolve => setImmediate(resolve));
}
function advance(dt) {
  context.currentTime += dt;
  for (const entry of voices) if (entry.node.end <= context.currentTime) entry.node.onended?.();
}
function score(track, region, intensity) {
  const start = voices.length;
  for (let k = 0; k < 250; k++) {
    scoreScene(track, { region, intensity });
    audioStep();
    advance(.04);
  }
  return voices.slice(start);
}

unlockSound();
await flushRequests();
assert.equal(maxInFlight, 3);
assert(requests.includes('dash.m4a'));
for (let k = 0; k < 4; k++) {
  combatFeedback({ kind: 'swing', weapon: 'bow', pan: -.4 });
  advance(.2);
}
await flushRequests();
assert.equal(requests.filter(name => name === 'swing3.m4a').length, 1);
assert(voices.some(entry => entry.node.buffer?.recorded));
assert(voices.some(entry => entry.node.target?.target?.pan?.value === -.4));

const merchant = score('market', 'ephesus', 0);
const camp = score('camp', 'smyrna', 0);
const battle = score('boss', 'spirit', .95);
assert(merchant.length > 10 && camp.length > 10);
assert(battle.length > merchant.length && battle.length > camp.length);
assert.notEqual(merchant.length, camp.length);

enableMusic(false);
const before = voices.length;
for (const cue of ['buy', 'sell', 'campStart', 'campHit', 'campFinish', 'rareEvent', 'bossClear']) {
  const count = voices.length;
  sound(cue);
  assert(voices.length > count, cue);
  advance(.6);
}
assert(voices.length > before);
document.hidden = true;
document.dispatchEvent(new Event('visibilitychange'));
const muted = voices.length;
sound('campHit');
audioStep();
assert.equal(voices.length, muted);
document.hidden = false;
document.dispatchEvent(new Event('visibilitychange'));
enableSound(false);
enableMusic(true);
audioStep();
assert(voices.length > muted);
console.log('Audio queue, missing samples, stereo panning, regional scores, interactions, and visibility passed.');
