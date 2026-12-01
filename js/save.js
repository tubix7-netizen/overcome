'use strict';
// ───────── 저장 슬롯 3칸 · 메타 진행(달란트) · 도감 · 설정 · 백업 ─────────
G.SLOT_N = 3;
G.settings = Object.assign({ bgm: 0.6, sfx: 0.8, mute: false, shake: true, dmgNum: true, assist: true, autoPause: true, touch: 'auto', vibrate: true, story: true, textSize: G.isTouch ? 1.55 : 1.35, zoom: G.isTouch ? 1.4 : 1.15 }, G.store.get('settings', {}));
G.saveSettings = () => { G.store.set('settings', G.settings); G.audio.applyVolume(); G.applyTextSize(); };

// 성전 강화 (달란트 비유, 마 25:14-30) — 슬롯마다 영구 저장
G.TALENTS = [
  { id: 'hp', icon: '❤️', name: '강건한 몸', desc: '최대 체력 +10', max: 5, cost: [4, 7, 10, 14, 18], verse: '사 40:29' },
  { id: 'atk', icon: '⚔️', name: '연단된 손', desc: '공격력 +5%', max: 5, cost: [5, 8, 12, 16, 20], verse: '시 144:1' },
  { id: 'potion', icon: '🫙', name: '기름을 준비한 자', desc: '시작 물약 +1', max: 2, cost: [6, 12], verse: '마 25:4' },
  { id: 'gold', icon: '🪙', name: '착한 청지기', desc: '시작 골드 +40', max: 3, cost: [4, 8, 12], verse: '마 25:21' },
  { id: 'reroll', icon: '🎲', name: '제비뽑기', desc: '카드 다시 뽑기 +1', max: 3, cost: [5, 9, 14], verse: '잠 16:33' },
  { id: 'luck', icon: '🍀', name: '은혜 위에 은혜', desc: '희귀·전설 카드 확률 증가', max: 3, cost: [8, 14, 20], verse: '요 1:16' },
  { id: 'wisdom', icon: '📖', name: '지혜를 얻으라', desc: '경험치 +15%', max: 3, cost: [5, 9, 13], verse: '잠 4:7' },
  { id: 'dash', icon: '💨', name: '두 번째 숨', desc: '대시 2회 연속 사용', max: 1, cost: [22], verse: '사 40:31' },
  { id: 'hope', icon: '🌅', name: '부활의 소망', desc: '여정마다 부활 1회', max: 1, cost: [35], verse: '고전 15:55' },
];
G.TALENT = Object.fromEntries(G.TALENTS.map(t => [t.id, t]));

const newMeta = () => ({ talents: 0, earned: 0, up: {}, runs: 0, wins: 0, clears: {}, best: {}, kills: 0, playTime: 0,
  codex: { bosses: {}, cards: {}, promises: {}, sets: {}, mobs: {} } });

G.save = {
  slot: 0, data: null, newMeta,
  key: i => 'slot' + i,
  peek(i) { return G.store.get('slot' + i, null); },
  open(i) {
    this.slot = i;
    this.data = this.peek(i) || { created: Date.now(), updated: Date.now(), run: null, meta: newMeta() };
    const m = this.data.meta, d = newMeta();
    for (const k in d) if (m[k] === undefined) m[k] = d[k];
    for (const k in d.codex) if (!m.codex[k]) m.codex[k] = {};
    this.write(); return this.data;
  },
  write() { if (!this.slot || !this.data) return; this.data.updated = Date.now(); G.store.set(this.key(this.slot), this.data); },
  del(i) { G.store.del(this.key(i)); if (this.slot === i) { this.slot = 0; this.data = null; } },
  get meta() { return this.data ? this.data.meta : newMeta(); },
  codex(kind, id) { if (!this.data) return; const c = this.data.meta.codex[kind]; c[id] = (c[id] || 0) + 1; },
  exportText() {
    const slots = {}; for (let i = 1; i <= G.SLOT_N; i++) slots[i] = this.peek(i);
    return JSON.stringify({ game: 'WeAreOvercome', v: 1, at: Date.now(), slots, settings: G.settings });
  },
  importText(text) {
    const j = JSON.parse(text);
    if (j.game !== 'WeAreOvercome' || !j.slots) throw new Error('올바른 백업 파일이 아닙니다');
    let n = 0; for (let i = 1; i <= G.SLOT_N; i++) if (j.slots[i]) { G.store.set(this.key(i), j.slots[i]); n++; }
    if (j.settings) { Object.assign(G.settings, j.settings); G.saveSettings(); }
    return n;
  },
  download() {
    const blob = new Blob([this.exportText()], { type: 'application/json' }), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `WeAreOvercome_백업_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  },
  pickFile(done) {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
    inp.onchange = () => { const f = inp.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { try { done(null, this.importText(r.result)); } catch (e) { done(e); } }; r.readAsText(f); };
    inp.click();
  },
};

// 여정이 끝날 때 받는 달란트
G.talentReward = (run, win) => {
  const s = run.stats, base = Math.floor(s.kills / 25) + run.cleared.length * 4 + (s.bosses || 0) * 2 + (win ? 15 : 0);
  return Math.max(1, Math.round(base * ({ normal: 1, hard: 1.3, truth: 1.7 }[run.diff] || 1)));
};
G.fmtTime = sec => { const m = Math.floor(sec / 60), s = Math.floor(sec % 60); return m >= 60 ? `${Math.floor(m / 60)}시간 ${m % 60}분` : `${m}분 ${s}초`; };
G.fmtDate = ts => { const d = new Date(ts); return `${d.getMonth() + 1}월 ${d.getDate()}일 ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
