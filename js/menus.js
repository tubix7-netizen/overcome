'use strict';
// ───────── v1.1: 깔끔한 메뉴 · 슬롯별 난이도 · 숨겨진 길(???) ─────────
(() => {
  const U = G.ui, ORDER = ['normal', 'hard', 'truth'];
  G.DIFFS.truth.name = '진리';
  // 슬롯 난이도 (옛 저장은 진행 중 여정의 난이도로)
  const oopen = G.save.open.bind(G.save);
  G.save.open = function (i) { const d = oopen(i), m = d.meta; if (!m.diff) m.diff = (d.run && d.run.diff) || 'normal'; m.seen = m.seen || {}; return d; };
  G.slotDiff = () => (G.save.data && G.save.data.meta.diff) || 'normal';
  U.diff = () => G.game.newRun(G.slotDiff());
  const nextDiff = d => ORDER[ORDER.indexOf(d) + 1] || null;
  // 최종 보스를 이기면 난이도를 올릴 수 있음
  const ofin = G.game.finish;
  G.game.finish = function (win) { const r = this.run, m = G.save.data && G.save.data.meta; if (win && m && r && r.diff === m.diff && nextDiff(m.diff)) m.canRaise = nextDiff(m.diff); return ofin.call(this, win); };
  const raise = () => { const m = G.save.data.meta; if (!m.canRaise) return; m.diff = m.canRaise; m.canRaise = null; G.save.write(); U.toast(`난이도가 <b style="color:${G.DIFFS[m.diff].color}">${G.DIFFS[m.diff].name}</b>(으)로 올라갔습니다`); };

  const li = (act, label, sub = '', cls = '') => `<button class="li ${cls}" data-nav data-act="${act}"><span>${label}</span>${sub ? `<small>${sub}</small>` : ''}</button>`;
  const diffTag = d => `<span class="dtag" style="--c:${G.DIFFS[d].color}">${G.DIFFS[d].name}</span>`;

  // ── 타이틀
  // ── 바로 하기: 마지막 기록으로 곧장 (진행 중이면 이어서, 아니면 새 여정) — 웹 게임은 몇 초 안에 놀 수 있어야 함
  G.lastSlot = () => { const n = G.store.get('lastSlot', 0); if (n && G.save.peek(n)) return n; for (let i = 1; i <= G.SLOT_N; i++) if (G.save.peek(i)) return i; return 1; };
  G.quickLabel = () => { const i = G.lastSlot(), d = G.save.peek(i); return d && d.run ? `기록 ${i} 이어서` : d ? `기록 ${i} · 새 여정` : '새 기록으로 시작'; };
  G.quickStart = () => { const i = G.lastSlot(), d = G.save.open(i); G.store.set('lastSlot', i); G.ui.hide(); if (d.run) G.game.continueRun(); else G.game.newRun(G.slotDiff()); };
  const oop = G.save.open.bind(G.save);
  G.save.open = function (i) { G.store.set('lastSlot', i); return oop(i); };
  U.title = function () {
    G.music.play('title');
    this.show(`<div class="screen title v11"><div class="logo"><div class="logo-sub">WE ARE OVERCOME</div><h1>이기는 자</h1><div class="logo-kr">요한계시록 · 액션 로그라이크</div></div>
      <nav class="list">${li('quick', '바로 하기', G.quickLabel(), 'primary')}${li('start', '기록 고르기')}${li('settings', '설정')}${li('howto', '게임 방법')}</nav></div>`, {
      quick: () => { if (G.isTouch) G.goFullscreen(); G.quickStart(); },
      start: () => { if (G.isTouch) G.goFullscreen(); this.slots(); }, settings: () => this.settings(() => this.title()), howto: () => this.howto(() => this.title()),
    });
  };
  // ── 저장 슬롯
  U.slotCard = function (i) {
    const d = G.save.peek(i);
    if (!d) return `<div class="slot-card v11 empty"><div class="sc-no">기록 ${i}</div><div class="sc-empty">비어 있음</div><button class="btn primary" data-nav data-act="make" data-i="${i}">새 기록 만들기</button></div>`;
    const m = d.meta, r = d.run, dd = m.diff || (r && r.diff) || 'normal';
    const run = r ? `${G.CLASSES[r.build.cls].name} Lv.${r.build.level} · 정화 ${r.cleared.length}/10` : '진행 중인 여정 없음';
    return `<div class="slot-card v11"><div class="sc-no">기록 ${i}</div>${diffTag(dd)}
      <div class="sc-line">${run}</div><div class="sc-meta">달란트 ${m.talents} · 여정 ${m.runs} · 승리 ${m.wins}</div><div class="sc-date">${G.fmtDate(d.updated)}</div>
      <div class="sc-btns"><button class="btn primary" data-nav data-act="open" data-i="${i}">들어가기</button><button class="link danger" data-nav data-act="del" data-i="${i}">삭제</button></div></div>`;
  };
  U.slots = function () {
    G.music.play('title');
    this.show(`<div class="screen slots v11"><h2>여정의 기록</h2><div class="row">${[1, 2, 3].map(i => this.slotCard(i)).join('')}</div>
      <div class="links"><button class="link" data-nav data-act="exp">백업 내보내기</button><i>·</i><button class="link" data-nav data-act="imp">백업 불러오기</button><i>·</i><button class="link" data-nav data-act="back">뒤로</button></div></div>`, {
      open: a => { G.save.open(+a.dataset.i); this.hub(); },
      make: a => this.newSlot(+a.dataset.i),
      del: a => { if (confirm(`기록 ${a.dataset.i}의 모든 데이터(여정·강화·도감)를 삭제할까요? 되돌릴 수 없습니다.`)) { G.save.del(+a.dataset.i); this.slots(); } },
      exp: () => { G.save.download(); this.toast('백업 파일을 내려받았습니다'); },
      imp: () => G.save.pickFile((err, n) => { if (err) this.toast('불러오기 실패: ' + G.esc(err.message)); else { this.toast(`기록 ${n}개를 불러왔습니다`); this.slots(); } }),
      back: () => this.title(),
    }, () => this.title());
  };
  // ── 새 기록: 난이도 고르기 (이 기록에 고정, 최종 보스를 이기면 한 단계씩 올릴 수 있음)
  U.newSlot = function (i) {
    const cards = ORDER.map(k => { const d = G.DIFFS[k]; return `<button class="dcard v11" data-nav data-act="go" data-d="${k}" style="--c:${d.color}"><div class="d-name">${d.name}</div><div class="d-sub">${d.sub}</div><ul>${d.lines.map(l => `<li>${l}</li>`).join('')}</ul></button>`; }).join('');
    this.show(`<div class="screen v11"><div class="eyebrow">기록 ${i} · 새 여정</div><h2>난이도</h2><div class="sub">이 기록의 난이도로 정해집니다 — 최종 보스를 이기면 한 단계 올릴 수 있어요</div>
      <div class="row">${cards}</div><button class="link" data-nav data-act="back">뒤로</button></div>`, {
      go: a => { G.save.open(i); const m = G.save.data.meta; m.diff = a.dataset.d; G.save.write(); this.hub(); },
      back: () => this.slots(),
    }, () => this.slots());
  };
  // ── 쉼터 메뉴 (Esc)
  U.hubMenu = function () {
    const d = G.save.data, m = d.meta, r = d.run, dd = G.slotDiff();
    this.show(`<div class="screen v11 hubmenu"><div class="eyebrow">기록 ${G.save.slot} · ${diffTag(dd)}</div><h2>순례자의 쉼터</h2>
      <div class="statline">달란트 <b>${m.talents}</b> · 여정 <b>${m.runs}</b> · 승리 <b>${m.wins}</b> · 도감 <b>${this.codexProgress()}%</b></div>
      <nav class="list">${li('resume', '돌아가기', '', 'primary')}${r ? li('cont', '여정 이어가기', `${G.CLASSES[r.build.cls].name} · 정화 ${r.cleared.length}/10`) : ''}${m.canRaise ? li('raise', `난이도 올리기 → ${G.DIFFS[m.canRaise].name}`, '최종 보스를 이긴 기록') : ''}
        ${li('talent', '성전 강화')}${li('codex', '도감')}${li('settings', '설정')}${li('prologue', '프롤로그 다시 보기')}${li('slots', '기록 선택으로')}</nav></div>`, {
      resume: () => G.game.resume(), cont: () => { G.game.inHub = false; G.game.continueRun(); },
      raise: () => { raise(); this.hubMenu(); },
      talent: () => this.talents(), codex: () => this.codex('bosses'), settings: () => this.settings(() => this.hubMenu()),
      prologue: () => G.story.play(G.STORY.prologue, () => this.hub()), slots: () => { G.game.world = null; G.game.inHub = false; G.game.mode = 'title'; this.slots(); },
    }, () => G.game.resume());
  };
  // ── 일시정지
  U.pause = function () {
    this.show(`<div class="screen v11"><h2>일시정지</h2><nav class="list">${li('resume', '계속하기', '', 'primary')}${li('inv', '가방 · 장비')}${li('settings', '설정')}${li('howto', '게임 방법')}
      ${li('savequit', '저장하고 쉼터로', '다음에 이 방의 처음부터 이어집니다')}${li('quit', '여정 포기', '지금까지의 달란트만 받고 끝냅니다', 'danger')}</nav></div>`, {
      resume: () => G.game.resume(), inv: () => this.inventory(() => this.pause()), settings: () => this.settings(() => this.pause()), howto: () => this.howto(() => this.pause()),
      savequit: () => G.game.saveQuit(), quit: () => { if (confirm('이번 여정을 포기할까요?')) G.game.finish(false); },
    }, () => G.game.resume());
  };
  // ── 설정 (한 화면에 다 보이게 세 칸)
  U.settings = function (back) {
    const S = G.settings, pct = v => Math.round(v * 100) + '%';
    const row = (name, ctrl, desc = '') => `<div class="srow"><span>${name}${desc ? `<small>${desc}</small>` : ''}</span><div class="ctrl">${ctrl}</div></div>`;
    const vol = k => `<button class="seg" data-nav data-act="dn" data-k="${k}">−</button><b>${pct(S[k])}</b><button class="seg" data-nav data-act="up" data-k="${k}">+</button>`;
    const seg = (k, opts) => opts.map(([v, l]) => `<button class="seg ${String(S[k] ?? 'auto') === String(v) ? 'on' : ''}" data-nav data-act="set" data-k="${k}" data-v="${v}">${l}</button>`).join('');
    const tog = k => `<button class="seg wide ${S[k] ? 'on' : ''}" data-nav data-act="tog" data-k="${k}">${S[k] ? '켬' : '끔'}</button>`;
    const Q = G.gfx();
    this.show(`<div class="screen v11 settings"><h2>설정</h2><div class="set-grid">
      <section><h4>소리</h4>${row('배경음악', vol('bgm'))}${row('효과음', vol('sfx'))}${row('전체 음소거', tog('mute'))}</section>
      <section><h4>화면</h4>${row('그래픽', seg('gfx', [['auto', '자동'], ['low', '절전'], ['mid', '보통'], ['high', '높음']]), `지금: ${{ low: '절전 · 발열 적음', mid: '보통', high: '높음' }[Q.id]}`)}${row('글자 크기', seg('textSize', [[1, '작게'], [1.15, '보통'], [1.35, '크게'], [1.55, '최대']]))}${row('화면 확대', seg('zoom', [[1, '멀리'], [1.15, '보통'], [1.3, '크게'], [1.55, '최대']]))}${row('화면 흔들림', tog('shake'))}${row('피해 숫자', tog('dmgNum'))}</section>
      <section><h4>게임</h4>${row('스토리 연출', tog('story'))}${row('보조 조준', tog('assist'), '패드·터치에서 근처 적에게')}${row('자동 일시정지', tog('autoPause'))}${row('진동', tog('vibrate'))}${row('전체 화면', `<button class="seg wide" data-nav data-act="fs">${G.isFullscreen() ? '끄기' : '켜기'}</button>`)}</section>
      </div><button class="btn primary" data-nav data-act="back">확인</button></div>`, {
      fs: async () => { if (G.isFullscreen()) G.exitFullscreen(); else await G.goFullscreen(); setTimeout(() => this.settings(back), 350); },
      up: a => { const k = a.dataset.k; S[k] = Math.min(1, Math.round((S[k] + 0.1) * 10) / 10); G.saveSettings(); this.settings(back); },
      dn: a => { const k = a.dataset.k; S[k] = Math.max(0, Math.round((S[k] - 0.1) * 10) / 10); G.saveSettings(); this.settings(back); },
      tog: a => { S[a.dataset.k] = !S[a.dataset.k]; G.saveSettings(); this.settings(back); },
      set: a => {
        const k = a.dataset.k, v = a.dataset.v; S[k] = isNaN(+v) ? v : +v; G.saveSettings();
        if (k === 'gfx') { G.game.resize && G.game.resize(); const W = G.game.world; if (W && G.R3.dispose) G.R3.dispose(W); }
        this.settings(back);
      },
      back,
    }, back);
  };
  // ── 결과: 이기면 난이도 올리기
  const ores = U.result;
  U.result = function (win, reward) {
    ores.call(this, win, reward);
    const m = G.save.data && G.save.data.meta;
    if (win && m && m.canRaise) {
      const row = document.querySelector('#ui .result .row');
      if (row) { const b = document.createElement('button'); b.className = 'btn primary'; b.dataset.nav = ''; b.dataset.act = 'raise'; b.innerHTML = `난이도 올리기 → ${G.DIFFS[m.canRaise].name}`; row.prepend(b); this.handlers.raise = () => { raise(); this.hub(); }; }
    }
  };

  // ═════ 숨겨진 길: 일곱 교회 너머는 ???, 열릴 때 하나씩 드러남
  const hidden = (run, s) => s.idx >= 7 && !run.cleared.includes(s.id) && !G.stageUnlocked(run, s) && !((G.save.data && G.save.data.meta.seen) || {})[s.id];
  const withMask = (fn) => {
    const run = G.game.run, saved = [];
    if (run) for (const s of G.STAGES) if (hidden(run, s)) { saved.push([s, s.name]); s.name = '???'; }
    try { return fn(); } finally { for (const [s, n] of saved) s.name = n; }
  };
  const omap = U.map, oside = U.mapSide, ocx = U.codex;
  U.map = function () {
    const run = G.game.run, m = G.save.data && G.save.data.meta, newly = [];
    if (run && m) { m.seen = m.seen || {}; for (const s of G.STAGES) if (s.idx >= 7 && G.stageUnlocked(run, s) && !m.seen[s.id]) { m.seen[s.id] = 1; newly.push(s); } if (newly.length) G.save.write(); }
    withMask(() => omap.call(this));
    for (const s of G.STAGES) if (run && hidden(run, s)) { const n = document.querySelector(`.node[data-id="${s.id}"]`); if (n) { n.classList.add('mystery'); n.querySelector('.n-no').textContent = '?'; } }
    { const navs = this.navs(), sn = document.querySelector(`.node[data-id="${this.mapSel}"]`), k = navs.indexOf(sn); if (k >= 0) { this.focus = k; this.markFocus(); } } // 첫 교회로 유도하지 않게: 고른 교회에 초점
    for (const s of newly) { const n = document.querySelector(`.node[data-id="${s.id}"]`); if (n) n.classList.add('reveal'); setTimeout(() => this.toast(`새로운 길이 열렸습니다 — <b>${s.no}. ${s.name}</b>`), 300); this.mapSel = s.id; this.mapSide(); }
  };
  U.mapSide = function () {
    const run = G.game.run, s = G.STAGE[this.mapSel], box = document.getElementById('mapSide');
    if (run && s && box && hidden(run, s)) {
      box.innerHTML = `<div class="s-no">알 수 없는 길</div><h3>???</h3><p class="muted">${s.idx === 7 ? '일곱 교회를 모두 정화하면 이 길이 열립니다.' : '앞의 길을 지나면 열립니다.'}</p><p class="muted">무엇이 기다리는지 아직 아무도 모릅니다.</p><button class="btn primary" disabled>잠김</button>`;
      document.querySelectorAll('.node').forEach(n => n.classList.toggle('sel', n.dataset.id === s.id)); return;
    }
    return oside.call(this);
  };
  U.codex = function (tab) { const run = G.game.run || { cleared: [] }, saved = []; for (const s of G.STAGES) if (s.idx >= 7 && !((G.save.data && G.save.data.meta.seen) || {})[s.id] && !G.save.meta.codex.bosses[s.id]) { saved.push([s, s.name]); s.name = '???'; } try { return ocx.call(this, tab); } finally { for (const [s, n] of saved) s.name = n; } };
})();

// ═════ iOS 캔버스 메모리: 떠난 방의 큰 캔버스는 바로 비움 (아이콘 빈칸 · 화면 깜빡임 방지)
(() => {
  G.freeRoom = W => {
    if (!W) return;
    if (W.r3 && G.R3.dispose) G.R3.dispose(W);
    if (W.room && W.room.canvases) for (const c of W.room.canvases) if (c) { c.width = c.height = 0; }
    W.room = null;
  };
  let cur = G.game.world;
  Object.defineProperty(G.game, 'world', { configurable: true, enumerable: true, get: () => cur, set: v => { const old = cur; cur = v; if (old && old !== v) G.freeRoom(old); } });
})();
