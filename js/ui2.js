'use strict';
// ───────── 추가 화면: 저장 슬롯 · 쉼터 · 성전 강화 · 도감 · 설정 · 기도의 제단 · 결과 ─────────
Object.assign(G.ui, {
  title() {
    G.music.play('title');
    this.show(`<div class="screen title">
      <div class="logo"><div class="logo-sub">요한계시록 · 핵앤슬래시 로그라이크</div><h1>We Are Overcome</h1><div class="logo-kr">이기는 자</div></div>
      <div class="menu">
        <button class="btn primary" data-nav data-act="start">시작하기</button>
        <button class="btn" data-nav data-act="settings">⚙️ 설정</button>
        <button class="btn" data-nav data-act="howto">조작법 · 게임 방법</button>
      </div>
      <div class="foot">저장 슬롯 3칸 · 자동 저장 · 키보드/마우스 · 게임패드 · 터치 지원</div></div>`, {
      start: () => { if (G.isTouch) G.goFullscreen(); this.slots(); }, settings: () => this.settings(() => this.title()), howto: () => this.howto(() => this.title()),
    });
  },
  slotCard(i) {
    const d = G.save.peek(i);
    if (!d) return `<div class="slot-card empty"><div class="sc-no">슬롯 ${i}</div><div class="sc-empty">✨<br>비어 있음</div><button class="btn primary" data-nav data-act="open" data-i="${i}">새로 시작</button></div>`;
    const m = d.meta, r = d.run;
    const badges = ['normal', 'hard', 'truth'].map(k => `<span class="badge ${m.clears && m.clears[k] ? 'on' : ''}" style="--c:${G.DIFFS[k].color}">${G.DIFFS[k].name}${m.clears && m.clears[k] ? ' ✓' : ''}</span>`).join('');
    let run = '<div class="sc-run muted">진행 중인 여정 없음</div>';
    if (r) {
      const C = G.CLASSES[r.build.cls], where = r.at ? `${G.STAGE[r.at.stage].name} · 방 ${r.at.room + 1}/${G.ROOMS.length}` : '일곱 교회 지도';
      run = `<div class="sc-run"><b>진행 중인 여정</b><br>${C.icon} ${C.name} Lv.${r.build.level} · ${G.DIFFS[r.diff].name}<br>정화 ${r.cleared.length}/10 · ${where}<br><small>${G.fmtTime(r.stats.time)} 플레이</small></div>`;
    }
    return `<div class="slot-card"><div class="sc-no">슬롯 ${i}</div>
      <div class="sc-meta">🪙 달란트 <b>${m.talents}</b> · 여정 ${m.runs}회 · 승리 ${m.wins}회</div><div class="badges">${badges}</div>${run}
      <div class="sc-date">마지막 저장 ${G.fmtDate(d.updated)}</div>
      <div class="row"><button class="btn primary small" data-nav data-act="open" data-i="${i}">선택</button><button class="btn small danger" data-nav data-act="del" data-i="${i}">삭제</button></div></div>`;
  },
  slots() {
    G.music.play('title');
    this.show(`<div class="screen"><h2>저장 슬롯</h2><div class="sub">슬롯마다 여정 · 성전 강화 · 도감이 따로 저장됩니다 (방에 들어갈 때마다 자동 저장)</div>
      <div class="row">${[1, 2, 3].map(i => this.slotCard(i)).join('')}</div>
      <div class="row"><button class="btn small" data-nav data-act="exp">💾 백업 파일로 내보내기</button><button class="btn small" data-nav data-act="imp">📂 백업 불러오기</button><button class="btn small" data-nav data-act="back">뒤로</button></div></div>`, {
      open: a => { G.save.open(+a.dataset.i); this.hub(); },
      del: a => { if (confirm(`슬롯 ${a.dataset.i}의 모든 데이터(여정·강화·도감)를 삭제할까요? 되돌릴 수 없습니다.`)) { G.save.del(+a.dataset.i); this.slots(); } },
      exp: () => { G.save.download(); this.toast('💾 백업 파일을 내려받았습니다'); },
      imp: () => G.save.pickFile((err, n) => { if (err) this.toast('불러오기 실패: ' + G.esc(err.message)); else { this.toast(`📂 슬롯 ${n}개를 불러왔습니다`); this.slots(); } }),
      back: () => this.title(),
    }, () => this.title());
  },
  hub() {
    G.music.play('title');
    const d = G.save.data, m = d.meta, r = d.run;
    const best = ['normal', 'hard', 'truth'].filter(k => m.best[k]).map(k => `${G.DIFFS[k].name} ${G.fmtTime(m.best[k])}`).join(' · ') || '기록 없음';
    this.show(`<div class="screen hub"><div class="sub">슬롯 ${G.save.slot}</div><h2>순례자의 쉼터</h2>
      <div class="hub-stats"><div><span>달란트</span><b>🪙 ${m.talents}</b></div><div><span>여정</span><b>${m.runs}회</b></div><div><span>승리</span><b>${m.wins}회</b></div>
        <div><span>총 처치</span><b>${m.kills}</b></div><div><span>도감</span><b>${this.codexProgress()}%</b></div><div><span>총 플레이</span><b>${G.fmtTime(m.playTime)}</b></div></div>
      <div class="sub">최고 클리어 기록: ${best}</div>
      <div class="menu">
        ${r ? `<button class="btn primary" data-nav data-act="cont">이어하기 <small>${G.CLASSES[r.build.cls].name} · ${G.DIFFS[r.diff].name} · 정화 ${r.cleared.length}/10</small></button>` : ''}
        <button class="btn ${r ? '' : 'primary'}" data-nav data-act="new">새 여정</button>
        <button class="btn" data-nav data-act="talent">🏛️ 성전 강화 <small>달란트로 영구 강화</small></button>
        <button class="btn" data-nav data-act="codex">📖 도감</button>
        <button class="btn small" data-nav data-act="prologue">📜 프롤로그 다시 보기</button>
        <button class="btn small" data-nav data-act="settings">⚙️ 설정</button>
        <button class="btn small" data-nav data-act="back">슬롯 선택으로</button>
      </div></div>`, {
      cont: () => G.game.continueRun(),
      new: () => { if (r && !confirm('진행 중인 여정이 사라집니다. 새로 시작할까요?')) return; this.diff(); },
      prologue: () => G.story.play(G.STORY.prologue, () => this.hub()), talent: () => this.talents(), codex: () => this.codex('bosses'), settings: () => this.settings(() => this.hub()), back: () => this.slots(),
    }, () => this.slots());
  },
  diff() {
    const cards = Object.values(G.DIFFS).map(d => `<button class="dcard" data-nav data-act="go" data-d="${d.id}" style="--c:${d.color}">
      <div class="d-name">${d.name}</div><div class="d-sub">${d.sub}</div><ul>${d.lines.map(l => `<li>${l}</li>`).join('')}</ul></button>`).join('');
    const up = G.save.meta.up, ups = G.TALENTS.filter(t => up[t.id]).map(t => `${t.icon}${up[t.id]}`).join(' ');
    this.show(`<div class="screen"><h2>난이도 선택</h2><div class="sub">${ups ? `성전 강화 적용: ${ups}` : '성전 강화는 쉼터에서 할 수 있습니다'}</div>
      <div class="row">${cards}</div><button class="btn small" data-nav data-act="back">뒤로</button></div>`,
      { go: a => G.game.newRun(a.dataset.d), back: () => this.hub() }, () => this.hub());
  },
  talents() {
    const m = G.save.data.meta;
    const rows = G.TALENTS.map(t => {
      const lv = m.up[t.id] || 0, max = lv >= t.max, cost = max ? 0 : t.cost[lv];
      return `<div class="tal ${lv ? 'has' : ''}"><div class="t-icon">${t.icon}</div><div class="t-body"><b>${t.name}</b> <small>${t.verse}</small><br>${t.desc} <span class="t-lv">${'●'.repeat(lv)}${'○'.repeat(t.max - lv)}</span></div>
        <button class="btn small ${max ? '' : 'primary'}" data-nav data-act="buy" data-id="${t.id}" ${max || m.talents < cost ? 'disabled' : ''}>${max ? '완료' : `🪙 ${cost}`}</button></div>`;
    }).join('');
    this.show(`<div class="screen"><h2>🏛️ 성전 강화</h2><div class="sub">"잘하였도다 착하고 충성된 종아" (마 25:21) — 여정에서 얻은 달란트로 영구 강화 · 보유 🪙 <b>${m.talents}</b></div>
      <div class="tal-grid">${rows}</div><div class="row"><button class="btn small" data-nav data-act="reset">초기화 (전액 환급)</button><button class="btn primary" data-nav data-act="back">돌아가기</button></div></div>`, {
      buy: a => { const t = G.TALENT[a.dataset.id], lv = m.up[t.id] || 0; if (lv >= t.max || m.talents < t.cost[lv]) return; m.talents -= t.cost[lv]; m.up[t.id] = lv + 1; G.sfx('buy'); G.save.write(); this.talents(); },
      reset: () => { let refund = 0; for (const t of G.TALENTS) for (let i = 0; i < (m.up[t.id] || 0); i++) refund += t.cost[i]; m.talents += refund; m.up = {}; G.save.write(); this.toast(`🪙 ${refund} 달란트를 돌려받았습니다`); this.talents(); },
      back: () => this.hub(),
    }, () => this.hub());
  },
  codexProgress() {
    const c = G.save.meta.codex;
    const tot = G.STAGES.length + new Set(Object.values(G.weaponTechniques).flat()).size + 10 + Object.keys(G.PROMISES).length + 6;
    const got = Object.keys(c.bosses).length + Array.from(new Set(Object.values(G.weaponTechniques).flat())).filter(k => c.skills?.[k]).length + ['lion','ox','eagle','knight','serpents','phoenix','locusts','seraph','firewisp','wisp'].filter(k => c.summons?.[k]).length + Object.keys(c.promises).length + Object.keys(c.sets).length;
    return Math.round(got / tot * 100);
  },
  codex(tab) {
    const c = G.save.meta.codex, tabs = [['bosses', '보스'], ['skills', '기술'], ['summons', '소환수'], ['promises', '약속'], ['sets', '전신갑주'], ['mobs', '적'], ['letters', '편지']];
    const unk = (sub = '') => `<div class="cx unknown"><span class="ci">❔</span><b>???</b><small>${sub}</small></div>`;
    let body = '';
    if (tab === 'bosses') body = G.STAGES.map(s => { const n = c.bosses[s.id], b = s.boss; return n ? `<div class="cx"><b>${s.no}. ${b.name}</b><small>${b.title} · ${b.verse}</small><p>"${b.quote}"</p><small>${s.name} · 처치 ${n}회</small></div>` : unk(`${s.no}. ${s.name}에서 기다리는 자`); }).join('');
    if (tab === 'cards') body = G.CARDS.filter(x => x.cls !== 'none').map(x => c.cards[x.id] ? `<div class="cx" style="--rc:${G.RARITY[x.rar].color}"><span class="ci">${x.icon}</span><b>${x.name}</b><small>${x.cls === 'all' ? '공용' : G.CLASSES[x.cls].name} · ${G.RARITY[x.rar].name}${x.req ? ` · ${x.req.map(r => G.CARD[r].name).join(' + ')}` : ''}</small><p>${x.desc}</p><small>${x.verse}</small></div>` : unk(`${G.RARITY[x.rar].name}${x.req ? ' · 연합 카드' : ''}`)).join('');
    if (tab === 'skills') body = [...new Set(Object.values(G.weaponTechniques).flat())].map(id => { const S = G.SKILLS[id]; return (c.skills || {})[id] ? `<div class="cx wide" style="--rc:#e6d2a6"><span class="ci">${G.iconImg(S.icon)}</span><b>${S.name}</b><small>${S.verse} · 쿨타임 ${S.cd}초${S.hold ? ' · 꾹 눌러 모으기' : ''}</small><p>${S.desc}<br>${['base', 'red', 'white', 'black', 'pale'].map(k => G.skillDesc(id, k)).join('<br>')}</p></div>` : unk('무기 기술'); }).join('');
    if (tab === 'summons') {
      body = ['lion','ox','eagle','knight','serpents','phoenix','locusts','seraph','firewisp','wisp'].map(kind => {
        const entry = G.CREATURES[kind];
        return (c.summons || {})[kind] ? `<div class="cx" style="--rc:${entry.col}"><b>${entry.name}</b><p>${entry.desc || '무기 기술로 소환된 동료'}</p></div>` : unk('완드 마무리 · 소환 기술');
      }).join('');
    }
    if (tab === 'promises') body = Object.entries(G.PROMISES).map(([id, p]) => c.promises[id] ? `<div class="cx" style="--rc:#fff1a8"><span class="ci">${p.icon}</span><b>${p.name}</b><small>${p.verse}</small><p>${p.desc}</p></div>` : unk()).join('');
    if (tab === 'sets') body = Object.entries(G.SET_ITEMS).map(([slot, it]) => c.sets[slot] ? `<div class="cx" style="--rc:#3ee07a"><span class="ci">${it.icon}</span><b>${it.name}</b><small>${G.SLOT[slot].name}</small><p>${it.aff.map(a => G.affixText(a)).join('<br>')}</p></div>` : unk(G.SLOT[slot].name)).join('')
      + `<div class="cx wide"><b>세트 효과 (엡 6:13-17)</b><p>${G.SET_BONUS.map(x => `(${x.n}) ${x.desc}`).join('<br>')}</p></div>`;
    if (tab === 'letters') body = G.STAGES.map(s => c.bosses[s.id] ? `<div class="cx wide" style="--rc:#e6c25a"><b>${s.no}. ${s.name}${s.special ? '' : ' 교회'}</b><small>${s.verse}</small><p>칭찬: ${s.praise}<br>책망: ${s.rebuke}<br>${s.special ? '말씀' : '이기는 그에게는'}: ${s.overcome}</p><p><small>"${G.BOSS_TALK[s.id].defeat}" — ${s.boss.name}</small></p></div>` : unk(`${s.no}. ${s.name} — 보스를 이기면 열립니다`)).join('');
    if (tab === 'mobs') body = G.STAGES.map(s => `<div class="cx wide"><b>${s.name}</b><p>${s.mobs.map(mb => c.mobs[mb.name] ? `${mb.name} <small>(${c.mobs[mb.name]})</small>` : '???').join(' · ')}</p></div>`).join('');
    this.show(`<div class="screen codex"><h2>📖 도감 <small>${this.codexProgress()}%</small></h2>
      <div class="row">${tabs.map(([k, n]) => `<button class="btn small ${k === tab ? 'primary' : ''}" data-nav data-act="tab" data-t="${k}">${n}</button>`).join('')}</div>
      <div class="cx-grid">${body}</div><button class="btn primary" data-nav data-act="back">돌아가기</button></div>`,
      { tab: a => this.codex(a.dataset.t), back: () => this.hub() }, () => this.hub());
  },
  settings(back) {
    const S = G.settings, pct = v => Math.round(v * 100) + '%';
    const vol = (k, name) => `<div class="set-row"><span>${name}</span><div class="ctrl"><button class="btn small" data-nav data-act="dn" data-k="${k}">−</button><b>${pct(S[k])}</b><button class="btn small" data-nav data-act="up" data-k="${k}">+</button></div></div>`;
    const cyc = (k, name, opts) => `<div class="set-row"><span>${name}</span><div class="ctrl">${opts.map(([v, l]) => `<button class="btn small ${S[k] === v ? 'primary' : ''}" data-nav data-act="set" data-k="${k}" data-v="${v}">${l}</button>`).join('')}</div></div>`;
    const tog = (k, name, desc = '') => `<div class="set-row"><span>${name}${desc ? `<small>${desc}</small>` : ''}</span><button class="btn small ${S[k] ? 'primary' : ''}" data-nav data-act="tog" data-k="${k}">${S[k] ? '켬' : '끔'}</button></div>`;
    this.show(`<div class="screen"><h2>⚙️ 설정</h2><div class="set-box">
      ${vol('bgm', '🎵 배경음악')}${vol('sfx', '🔊 효과음')}${tog('mute', '🔇 전체 음소거')}${cyc('textSize', '🔠 글자 크기', [[1, '작게'], [1.15, '보통'], [1.35, '크게'], [1.55, '아주 크게']])}${cyc('zoom', '🔍 화면 확대', [[1, '멀리'], [1.15, '보통'], [1.3, '크게'], [1.4, '아주 크게'], [1.55, '최대']])}${tog('story', '📜 스토리 연출', '프롤로그 · 편지 · 보스 대화 · 엔딩')}
      ${tog('shake', '화면 흔들림')}${tog('dmgNum', '피해 숫자 표시')}${tog('assist', '보조 조준', '패드·터치에서 근처 적에게 살짝 맞춰 줍니다')}${tog('autoPause', '자동 일시정지', '창을 벗어나면 게임이 멈춥니다')}${tog('vibrate', '진동', '휴대폰에서 피격·보스 처치 시 진동')}
      </div><div class="row"><button class="btn small" data-nav data-act="fs">${G.isFullscreen() ? '전체 화면 끄기' : '📱 전체 화면 + 가로 고정'}</button><button class="btn primary" data-nav data-act="back">확인</button></div></div>`, {
      fs: async () => { if (G.isFullscreen()) G.exitFullscreen(); else await G.goFullscreen(); setTimeout(() => this.settings(back), 350); },
      up: a => { const k = a.dataset.k; S[k] = Math.min(1, Math.round((S[k] + 0.1) * 10) / 10); G.saveSettings(); G.sfx('ui'); this.settings(back); },
      dn: a => { const k = a.dataset.k; S[k] = Math.max(0, Math.round((S[k] - 0.1) * 10) / 10); G.saveSettings(); G.sfx('ui'); this.settings(back); },
      tog: a => { S[a.dataset.k] = !S[a.dataset.k]; G.saveSettings(); this.settings(back); },
      set: a => { S[a.dataset.k] = +a.dataset.v; G.saveSettings(); this.settings(back); },
      back,
    }, back);
  },
  altar(done) {
    const P = G.game.player, b = G.game.run.build, hpCost = Math.round(P.st.maxHp * 0.25), goldCost = 60;
    this.show(`<div class="screen"><div class="sub">향연이 성도들의 기도와 함께 올라가더라 (계 8:4)</div><h2>🕯️ 기도의 제단</h2><div class="sub">하나만 고를 수 있습니다</div>
      <div class="row">
        <button class="dcard" data-nav data-act="blood" style="--c:#e5484d" ${P.hp > hpCost ? '' : 'disabled'}><div class="d-name">헌신</div><div class="d-sub">체력 ${hpCost} 바치기</div><ul><li>희귀 이상 축복 카드 3장 중 1장</li></ul></button>
        <button class="dcard" data-nav data-act="gold" style="--c:#ffd34d" ${b.gold >= goldCost ? '' : 'disabled'}><div class="d-name">헌금</div><div class="d-sub">골드 ${goldCost} 바치기</div><ul><li>영웅 이상 장비 1개</li></ul></button>
        <button class="dcard" data-nav data-act="pray" style="--c:#7bd389"><div class="d-name">감사 기도</div><div class="d-sub">대가 없음</div><ul><li>체력 30% 회복</li><li>카드 다시 뽑기 +1</li></ul></button>
      </div><button class="btn small" data-nav data-act="leave">그냥 지나가기</button></div>`, {
      blood: () => { P.hp -= hpCost; done('blood'); }, gold: () => { b.gold -= goldCost; done('gold'); }, pray: () => done('pray'), leave: () => done(null),
    }, () => done(null));
  },
  pause() {
    this.show(`<div class="screen"><h2>일시정지</h2><div class="menu">
      <button class="btn primary" data-nav data-act="resume">계속하기</button><button class="btn" data-nav data-act="inv">🎒 인벤토리</button>
      <button class="btn" data-nav data-act="settings">⚙️ 설정</button><button class="btn" data-nav data-act="howto">조작법</button>
      <button class="btn" data-nav data-act="savequit">💾 저장 후 쉼터로 <small>다음에 이 방의 처음부터 이어집니다</small></button>
      <button class="btn danger" data-nav data-act="quit">여정 포기 <small>지금까지의 달란트만 받고 종료</small></button></div></div>`, {
      resume: () => G.game.resume(), inv: () => this.inventory(() => this.pause()), settings: () => this.settings(() => this.pause()), howto: () => this.howto(() => this.pause()),
      savequit: () => G.game.saveQuit(), quit: () => { if (confirm('이번 여정을 포기할까요?')) G.game.finish(false); },
    }, () => G.game.resume());
  },
  result(win, reward) {
    const r = G.game.run, s = r.stats, b = r.build, C = G.CLASSES[b.cls];
    const body = win
      ? `<div class="sub">계 21:1-4</div><h2 class="win">새 하늘과 새 땅</h2><p class="end">용은 결박되고, 모든 눈물이 씻겨졌습니다.<br>다시는 사망도, 애통도, 아픈 것도 없으리라.<br><b>당신은 이기는 자입니다.</b></p>`
      : `<h2 class="lose">여정이 끝났습니다</h2><p class="end">"죽도록 충성하라" — 다시 일어나 길을 떠나세요.</p>`;
    const cards = (b.skills || []).filter(Boolean).map(q => { const S = G.SKILLS[q.id]; return `<span class="chip" style="--rc:#e6d2a6" title="${G.esc(G.skillDesc(q.id, b.cls))}">${G.iconImg(S.icon)} ${S.name} ${G.ROMAN[q.lv]}</span>`; }).join('');
    const proms = b.promises.map(id => `<span class="chip" style="--rc:#fff1a8">${G.PROMISES[id].icon} ${G.PROMISES[id].name}</span>`).join('');
    this.show(`<div class="screen result">${body}<div class="stats wide">
      <div><span>난이도</span><b>${G.DIFFS[r.diff].name}</b></div><div><span>직업</span><b>${C.icon} ${C.name}</b></div><div><span>정화</span><b>${r.cleared.length}/10</b></div>
      <div><span>처치</span><b>${s.kills}</b></div><div><span>레벨</span><b>${b.level}</b></div><div><span>시간</span><b>${G.fmtTime(s.time)}</b></div></div>
      <div class="reward">🪙 달란트 <b>+${reward}</b> <small>쉼터의 성전 강화에 쓸 수 있습니다</small></div>
      <div class="chips build">${proms}${cards}</div>
      <div class="row"><button class="btn primary" data-nav data-act="again">같은 난이도로 다시</button><button class="btn" data-nav data-act="talent">🏛️ 성전 강화</button><button class="btn" data-nav data-act="hub">쉼터로</button></div></div>`,
      { again: () => G.game.newRun(r.diff), talent: () => this.talents(), hub: () => this.hub() });
  },
});
