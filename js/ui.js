'use strict';
// ───────── DOM 화면: 타이틀, 난이도, 지도, 카드, 전직, 약속, 상점, 인벤토리, 일시정지, 결과 ─────────
const $ui = () => document.getElementById('ui');
G.ui = {
  open: false, handlers: {}, back: null, focus: 0, navCd: 0,
  show(html, handlers = {}, back = null) {
    const el = $ui(); el.innerHTML = G.iconize(html); el.className = 'on'; this.open = true; this.handlers = handlers; this.back = back; this.focus = 0;
    const first = el.querySelector('[data-nav].primary') || el.querySelector('[data-nav]');
    if (first) { this.focus = this.navs().indexOf(first); this.markFocus(); }
  },
  hide() { const el = $ui(); el.innerHTML = ''; el.className = ''; this.open = false; this.handlers = {}; this.back = null; },
  navs() { return [...$ui().querySelectorAll('[data-nav]')].filter(e => !e.disabled); },
  markFocus() { const n = this.navs(); n.forEach((e, i) => e.classList.toggle('focus', i === this.focus && G.input.usingPad || i === this.focus && this.kbNav)); },
  // 패드/방향키 메뉴 이동
  navUpdate(dt) {
    if (!this.open) return;
    const I = G.input; this.navCd -= dt;
    let dir = 0;
    if (I.hit('ArrowRight') || I.hit('ArrowDown') || I.phit(15) || I.phit(13)) dir = 1;
    if (I.hit('ArrowLeft') || I.hit('ArrowUp') || I.phit(14) || I.phit(12)) dir = -1;
    const ls = I.stick(0);
    if (!dir && ls.m > 0.6 && this.navCd <= 0) { dir = (Math.abs(ls.x) > Math.abs(ls.y) ? ls.x : ls.y) > 0 ? 1 : -1; this.navCd = 0.22; }
    if (ls.m < 0.3) this.navCd = 0;
    const n = this.navs();
    if (dir && n.length) { this.kbNav = !I.usingPad; this.focus = (this.focus + dir + n.length) % n.length; this.markFocus(); n[this.focus].scrollIntoView({ block: 'nearest' }); G.sfx('ui'); }
    if ((I.phit(0) || I.hit('Enter')) && n[this.focus]) { n[this.focus].click(); }
    if ((I.phit(1) || I.hit('Escape')) && this.back) { G.sfx('ui'); this.back(); }
    for (let i = 1; i <= 4; i++) if (I.hit('Digit' + i) && this.handlers.digit) this.handlers.digit(i - 1);
  },
  init() {
    $ui().addEventListener('click', e => {
      const a = e.target.closest('[data-act]'); if (!a || a.disabled) return;
      G.audio.unlock(); G.sfx('ui');
      const h = this.handlers[a.dataset.act]; if (h) h(a, e);
    });
    $ui().addEventListener('mouseover', e => { const a = e.target.closest('[data-nav]'); if (a) { const i = this.navs().indexOf(a); if (i >= 0) this.focus = i; } });
  },
  toast(html) {
    const box = document.getElementById('toast'), d = document.createElement('div');
    d.className = 'toast'; d.innerHTML = G.iconize(html); box.appendChild(d);
    setTimeout(() => d.classList.add('out'), 2300); setTimeout(() => d.remove(), 2900);
    while (box.children.length > 2) box.firstChild.remove();
  },

  title() {
    const save = G.store.get('run'), rec = G.store.get('records', {});
    const cont = save ? `<button class="btn" data-nav data-act="cont">이어하기 <small>${G.DIFFS[save.run.diff].name} · 정화 ${save.run.cleared.length}/10</small></button>` : '';
    const clears = ['normal', 'hard', 'truth'].map(d => rec[d] ? `<span style="color:${G.DIFFS[d].color}">${G.DIFFS[d].name} 클리어 ✓</span>` : '').filter(Boolean).join(' · ');
    this.show(`<div class="screen title">
      <div class="logo"><div class="logo-sub">요한계시록 · 핵앤슬래시 로그라이크</div><h1>We Are Overcome</h1><div class="logo-kr">이기는 자</div></div>
      <div class="menu">
        <button class="btn primary" data-nav data-act="new">새 여정</button>${cont}
        <button class="btn" data-nav data-act="howto">조작법 · 게임 방법</button>
        <button class="btn" data-nav data-act="sound">소리: ${G.audio.on ? '켬' : '끔'}</button>
      </div>
      <div class="foot">${clears || '일곱 교회를 지나 바벨론을 넘어, 영계의 마지막 싸움까지'}</div></div>`, {
      new: () => this.diff(), cont: () => G.game.continueRun(), howto: () => this.howto(() => this.title()),
      sound: () => { G.audio.on = !G.audio.on; this.title(); },
    });
  },
  diff() {
    const cards = Object.values(G.DIFFS).map(d => `<button class="dcard" data-nav data-act="go" data-d="${d.id}" style="--c:${d.color}">
      <div class="d-name">${d.name}</div><div class="d-sub">${d.sub}</div><ul>${d.lines.map(l => `<li>${l}</li>`).join('')}</ul></button>`).join('');
    this.show(`<div class="screen"><h2>난이도 선택</h2><div class="sub">언제든 새 여정에서 바꿀 수 있습니다</div>
      <div class="row">${cards}</div><button class="btn small" data-nav data-act="back">뒤로</button></div>`,
      { go: a => G.game.newRun(a.dataset.d), back: () => this.title() }, () => this.title());
  },
  howto(back) {
    this.show(`<div class="screen howto"><h2>조작법 · 게임 방법</h2>
      <div class="cols"><div class="box"><h3>⌨️ 키보드 · 마우스</h3><table>
        <tr><td>WASD / 방향키</td><td>이동</td></tr><tr><td>마우스</td><td>공격 방향 조준</td></tr>
        <tr><td>좌클릭 (꾹)</td><td>기본 공격</td></tr><tr><td>우클릭</td><td>특수기</td></tr>
        <tr><td>Space / Shift</td><td>대시 (무적)</td></tr><tr><td>Tab</td><td>자동 조준 켜기/끄기 (보스 우선)</td></tr>
        <tr><td>R / 휠</td><td>조준 대상 바꾸기</td></tr><tr><td>Q</td><td>회복 물약</td></tr><tr><td>F</td><td>성물 사용 (방을 정리하면 충전)</td></tr>
        <tr><td>E</td><td>상호작용 (상점)</td></tr><tr><td>I</td><td>인벤토리 · 장비</td></tr><tr><td>Esc</td><td>일시정지</td></tr></table></div>
      <div class="box"><h3>🎮 게임패드 (트윈스틱)</h3><table>
        <tr><td>왼쪽 스틱</td><td>이동</td></tr><tr><td>오른쪽 스틱</td><td>방향 지정 + 자동 공격</td></tr>
        <tr><td>RT</td><td>기본 공격</td></tr><tr><td>RB / LT</td><td>특수기</td></tr><tr><td>A</td><td>대시</td></tr>
        <tr><td>LB / R3</td><td>자동 조준 켜기/끄기</td></tr><tr><td>Y</td><td>조준 대상 바꾸기</td></tr>
        <tr><td>B</td><td>물약</td></tr><tr><td>Y</td><td>성물 사용</td></tr><tr><td>X</td><td>상호작용</td></tr><tr><td>Back / Start</td><td>인벤토리 / 일시정지</td></tr></table>
        <p class="tip">패드는 스틱 방향 근처의 적에게 살짝 자동으로 맞춰 줍니다 (보조 조준).</p>
        <p class="tip">📱 <b>터치</b>: 왼쪽 아무 곳이나 누르면 이동 조이스틱 · 오른쪽 <b>큰 공격 버튼</b>을 꾹 누르면 가까운 적을 자동 조준해 연속 공격 (오른쪽 빈 곳을 눌러도 공격) · <b>특수기</b>는 누르면 자동 조준, 끌면 원하는 방향 · 대시 · 물약 · 상인/제단 앞에서는 공격 버튼이 <b>상호작용</b>으로 바뀝니다</p></div>
      <div class="box"><h3>📜 진행</h3><ul>
        <li>일곱 교회(1~7)를 <b>원하는 순서</b>로 정화합니다. 교회마다 보스를 이기면 <b>이기는 자의 약속</b>을 받습니다.</li>
        <li>교회 하나 = 방 7개: 전투 → 전투 → 전투 → 상점 → 전투 → 정예 → 보스 (사데·빌라델비아·라오디게아는 보스 대신 <b>중간 보스 스테이지</b>: 3파도)</li>
        <li>방을 정리하면 <b>축복 카드 3장 중 1장</b>. 문 위 아이콘으로 다음 방 보상을 고르세요.</li>
        
        <li>적과 보스가 <b>장비</b>를 떨어뜨립니다. 하나님의 전신갑주 세트 6부위를 모아 보세요.</li>
        <li>🕯️ 특별한 방: 기도의 제단 · 기도원(장로에게 안수·금식·찬양) · 생수의 우물(동전 던지기) · 보물 창고(상자 하나만!) · 시험의 방(끝까지 버티면 성물)</li><li>🎺 성물(액티브 아이템): 한 번에 하나, 방을 정리하면 충전, F(패드 Y · 터치 성물 버튼)로 사용</li><li>항아리·상자·통·촛대는 부술 수 있고, 가시 발판·불기둥 함정은 적에게도 피해를 줍니다</li>
        <li>💨 <b>완벽한 회피</b>: 공격이 닿기 직전에 대시하면 시간이 느려지고 2초 동안 공격력이 오릅니다. 적을 빠르게 이어서 쓰러뜨리면 <b>연속 처치</b> 보너스 골드.</li>
        <li>⛰️ 새 방: 광야의 시험(유혹을 받거나 말씀으로 물리치기) · 로뎀나무 아래(쉼) · 브살렐의 공방(장비 강화) · 강한 적(중간 보스). 가끔 방에 <b>도전 과제</b>가 붙습니다.</li>
        <li>⛈️ 연합 카드: 특정 카드 두 장을 모으면 강력한 조합 카드가 등장합니다. 같은 축복을 3장(최대 2장인 카드는 2장) 모으면 <b>각성</b>해 새 힘이 깨어납니다.</li><li>🌀 방 구조는 매번 무작위입니다. 적을 <b>낭떠러지로 밀어</b> 떨어뜨릴 수 있고, 가끔 <b>징조</b>가 붙은 방이 나옵니다. <b>열쇠</b>로 비밀의 문을 열면 보물 방이 있습니다.</li>
        <li>일곱 교회를 모두 정화하면 그 너머의 길이 하나씩 열립니다. 쓰러지면 여정은 처음부터지만, 얻은 <b>달란트</b>로 쉼터에서 영구 강화할 수 있습니다.</li></ul></div></div>
      <button class="btn primary" data-nav data-act="back">확인</button></div>`, { back }, back);
  },

  map() {
    const run = G.game.run, b = run.build, P = G.game.player, C = G.CLASSES[b.cls];
    const px = s => 40 + s.pos[0] * 0.67, py = s => 90 + s.pos[1] * 0.8;
    const order = ['ephesus', 'smyrna', 'pergamum', 'thyatira', 'sardis', 'philadelphia', 'laodicea', 'inner', 'babylon', 'heaven'].map(id => G.STAGE[id]);
    const ch7 = order.slice(0, 7), mcx = ch7.reduce((a, s) => a + px(s), 0) / 7, mcy = ch7.reduce((a, s) => a + py(s), 0) / 7;
    const path = ch7.map(s => `M${mcx},${mcy} L${px(s)},${py(s)}`).join(' ') + ` M${mcx},${mcy} ` + order.slice(7).map(s => `L${px(s)},${py(s)}`).join(' '); // 순서 없이: 가운데에서 일곱 교회로
    const nodes = G.STAGES.map(s => {
      const done = run.cleared.includes(s.id), open = G.stageUnlocked(run, s);
      return `<button class="node ${done ? 'done' : open ? 'open' : 'lock'} ${s.special ? 'special' : ''}" data-nav data-act="sel" data-id="${s.id}" style="left:${px(s)}px;top:${py(s)}px">
        <span class="n-no">${done ? '✓' : !open ? '🔒' : s.idx < 7 ? '🕯️' : '✦'}</span><span class="n-name">${s.name}</span></button>`;
    }).join('');
    const sel = this.mapSel && G.stageUnlocked(run, G.STAGE[this.mapSel]) ? this.mapSel : (G.pick(G.STAGES.filter(s => G.stageUnlocked(run, s))) || {}).id;
    this.mapSel = sel;
    this.show(`<div class="screen map">
      <div class="map-head"><b>${G.DIFFS[run.diff].name}</b> · 정화 ${run.cleared.length}/10 · ${run.cleared.length < 2 && b.cls === 'base' ? `교회 2곳 정화 시 전직` : `${C.icon} ${C.name}`}</div>
      <svg class="route" width="920" height="720"><path d="${path}"/></svg>${nodes}
      <div class="map-side" id="mapSide"></div>
      <div class="map-bottom">
        <span>❤️ ${Math.ceil(P.hp)}/${P.st.maxHp}</span><span>🪙 ${b.gold}</span><span>🧪 ${b.potions}</span><span>Lv.${b.level}</span>
        <button class="btn small" data-nav data-act="inv">🎒 인벤토리</button><button class="btn small" data-nav data-act="title">💾 저장 후 쉼터로</button>
      </div></div>`, {
      sel: a => { this.mapSel = a.dataset.id; this.mapSide(); }, enter: a => G.game.startStage(a.dataset.id),
      inv: () => this.inventory(() => this.map()), title: () => { G.game.save(); G.game.mode = 'hub'; this.hub(); },
    }, null);
    this.mapSide();
  },
  mapSide() {
    const run = G.game.run, s = G.STAGE[this.mapSel], box = document.getElementById('mapSide'); if (!box) return;
    if (!s) { box.innerHTML = '<p>모든 길을 지났습니다.</p>'; return; }
    const pr = s.promise ? G.PROMISES[s.promise] : null, open = G.stageUnlocked(run, s);
    box.innerHTML = G.iconize(`<div class="s-no">${s.verse}</div><h3>${s.name}${s.special ? '' : ' 교회'}</h3>
      <p><b class="g">칭찬</b> ${s.praise}</p><p><b class="r">책망</b> ${s.rebuke}</p>
      <div class="boss">💀 <b>${s.gauntlet ? '중간 보스 스테이지 · ' : ''}${s.bossTitle || s.boss.name}</b><br><small>${s.bosses ? s.bosses.map(q => q.name).join(' · ') : `${s.boss.name} — ${s.boss.title}`}</small></div>
      ${s.promises && s.promises.length ? s.promises.map(id => { const q = G.PROMISES[id]; return `<div class="promise">${q.icon} <b>${q.name}</b> <small>${q.verse}</small><br><small>${q.desc}</small></div>`; }).join('') + (s.promises.length > 1 ? '<p><small>약속 중 하나를 고릅니다 · 다시 정화하면 보스가 강해지고 나머지도 받을 수 있습니다</small></p>' : '') : '<div class="promise">✨ 새 하늘과 새 땅</div>'}
      ${G.stageClears(s.id) ? `<p><small>이 교회 정화 ${G.stageClears(s.id)}회 · 보스 강화 +${Math.min(3, G.stageClears(s.id)) * 30}%</small></p>` : ''}
      <p><small>적의 세기는 지금까지 정화한 교회 수(${run.cleared.length})에 따라 정해집니다</small></p>
      <button class="btn primary" data-nav data-act="enter" data-id="${s.id}" ${open ? '' : 'disabled'}>${open ? '입장하기' : '잠김'}</button>`);
    document.querySelectorAll('.node').forEach(n => n.classList.toggle('sel', n.dataset.id === s.id));
  },

  cardHTML(c, i, b) {
    const n = b.cards[c.id] || 0, own = c.cls === 'all' ? '공용' : G.CLASSES[c.cls].name;
    return `<button class="card rar-${c.rar}" data-nav data-act="pick" data-i="${i}"><div class="c-key">${i + 1}</div>
      <div class="c-rar">${G.RARITY[c.rar].name} · ${own}</div><div class="c-icon">${c.icon}</div><div class="c-name">${c.name}</div>
      <div class="c-lv">${n ? `중첩 ${n} → ${n + 1}` : 'NEW'}</div><div class="c-desc">${c.desc}</div><div class="c-verse">${c.verse}</div></button>`;
  },
  cards(list, onPick) {
    const b = G.game.run.build;
    const render = () => this.show(`<div class="screen"><h2>축복을 선택하세요</h2><div class="sub">세 가지 은혜 중 하나 · 숫자키 1~3</div>
      <div class="row">${list.map((c, i) => this.cardHTML(c, i, b)).join('')}</div>
      ${b.rerolls > 0 ? `<button class="btn small" data-nav data-act="reroll">🎲 다시 뽑기 (${b.rerolls})</button>` : ''}</div>`, {
      pick: a => onPick(list[+a.dataset.i]), digit: i => list[i] && onPick(list[i]),
      reroll: () => { b.rerolls--; list = G.rollCards(b, 3, G.game.run.cleared.length); G.sfx('card'); render(); },
    });
    if (!list.length) return onPick(null);
    G.sfx('card'); render();
  },
  classPick(onPick) {
    const ids = ['white', 'red', 'black', 'pale'], horse = { white: '#f5f5f5', red: '#e5484d', black: '#2b2b2b', pale: '#b9d6a6' };
    const seal = ['첫째', '둘째', '셋째', '넷째'];
    const tint = { white: 'grayscale(1) brightness(2.3)', red: 'sepia(1) saturate(6) hue-rotate(-25deg)', black: 'grayscale(1) brightness(0.35)', pale: 'grayscale(0.5) sepia(0.7) hue-rotate(45deg) brightness(1.35)' };
    this.show(`<div class="screen"><h2>말씀을 따라 무기를 고르세요</h2><div class="sub">교회 두 곳을 정화했습니다 — 계 6장 네 말의 모습을 따라, 이제부터 들고 싸울 무기를 고르세요 (계 6:1-8)</div>
      <div class="row">${ids.map((id, i) => { const C = G.CLASSES[id]; return `<button class="ccard" data-nav data-act="pick" data-id="${id}" style="--h:${horse[id]};--a:${C.accent}">
        <div class="c-seal">${seal[i]} 인 · ${C.verse}</div><div class="c-horse"><span style="display:inline-block;filter:${tint[id]}">🐎</span></div><div class="c-icon">${C.icon}</div>
        <div class="c-name">${C.name}</div><div class="c-role">무기: ${C.weapon}</div><div class="c-desc">${C.desc}</div>
        <div class="c-skill">공격: ${C.atkName}<br>특수기: ${C.skillName}</div><div class="c-verse">"${C.motto}"</div></button>`; }).join('')}</div>
      <div class="sub">※ 순례자 검술 카드는 '검의 기억'(공격력 +6%)으로 바뀝니다</div></div>`, { pick: a => onPick(a.dataset.id) });
  },
  promise(id, done) {
    const p = G.PROMISES[id];
    this.show(`<div class="screen promise-screen"><div class="sub">이기는 그에게는</div><div class="p-icon">${p.icon}</div>
      <h2>${p.name}</h2><div class="c-verse">${p.verse}</div><p class="p-desc">${p.desc}</p>
      <button class="btn primary" data-nav data-act="ok">받기</button></div>`, { ok: done });
    G.sfx('levelup');
  },

  itemHTML(it, cmp) {
    const R = G.IRAR[it.rar], S = G.SLOT[it.slot];
    const lines = it.aff.map(a => `<li>${G.affixText(a)}</li>`).join('');
    let diff = '';
    if (cmp !== undefined) {
      const d = G.itemScore(it) - G.itemScore(cmp);
      diff = cmp ? `<div class="cmp ${d >= 0 ? 'up' : 'down'}">현재 장착 대비 ${d >= 0 ? '▲' : '▼'} ${Math.abs(d).toFixed(0)}</div>` : '<div class="cmp up">빈 슬롯</div>';
    }
    return `<div class="item-tip" style="--rc:${R.color}"><div class="i-name">${it.icon} ${G.esc(it.name)}</div>
      <div class="i-meta">${R.name} ${S.name}${it.set ? ' · 하나님의 전신갑주' : ''}</div><ul>${lines}</ul>${diff}</div>`;
  },
  shop(W) {
    const b = G.game.run.build, P = G.game.player;
    const price = it => Math.max(1, Math.round(it.price * W.diff.price * (1 - P.st.shopDiscount)));
    const rr = 20 + W.shopRerolls * 15;
    const items = W.shopItems.map((it, i) => {
      const sold = it.sold, p = price(it), full = (it.kind === 'potion' && b.potions >= P.st.maxPotions) || (it.kind === 'equip' && b.bag.length >= G.BAG_MAX), can = !sold && !full && b.gold >= p;
      const body = it.kind === 'equip' ? this.itemHTML(it.item, b.equip[it.item.slot]) : `<div class="s-name">${it.icon} ${it.name}</div><div class="s-desc">${it.desc}</div>`;
      return `<div class="sitem ${sold ? 'sold' : ''}">${body}<button class="btn small" data-nav data-act="buy" data-i="${i}" ${can ? '' : 'disabled'}>${sold ? '판매 완료' : full ? '가득 참' : `🪙 ${p}`}</button></div>`;
    }).join('');
    const close = () => G.game.resume();
    this.show(`<div class="screen shop"><h2>🛒 순례자의 상점</h2><div class="sub">"${G.esc(G.pick(G.MERCHANT_LINES))}" · 보유 🪙 <b>${b.gold}</b>${P.st.shopDiscount ? ` · 할인 ${Math.round(P.st.shopDiscount * 100)}%` : ''}</div>
      <div class="shop-grid">${items}</div>
      <div class="row"><button class="btn small" data-nav data-act="reroll" ${b.gold >= rr ? '' : 'disabled'}>🔄 품목 바꾸기 🪙${rr}</button>
      <button class="btn small" data-nav data-act="inv">🎒 인벤토리 (판매)</button><button class="btn primary" data-nav data-act="close">나가기</button></div></div>`, {
      buy: a => {
        const it = W.shopItems[+a.dataset.i], p = price(it); if (it.sold || b.gold < p) return;
        if (it.kind === 'potion' && b.potions >= P.st.maxPotions) { G.sfx('deny'); return this.toast('물약을 더 들 수 없습니다'); }
        if (it.kind === 'equip' && b.bag.length >= G.BAG_MAX) { G.sfx('deny'); return this.toast('가방이 가득 찼습니다'); }
        b.gold -= p; G.sfx('buy');
        if (it.kind === 'potion') b.potions++;
        else if (it.kind === 'bread') { P.heal(40); it.sold = true; }
        else if (it.kind === 'reroll') { b.rerolls++; it.sold = true; }
        else if (it.kind === 'equip') { b.bag.push(it.item); it.sold = true; this.toast(`구매: ${G.esc(it.item.name)} — 인벤토리에서 장착하세요`); }
        else if (it.kind === 'key') { b.keys = (b.keys || 0) + 1; it.sold = true; this.toast('🗝️ 오래된 열쇠를 샀습니다 — 비밀의 문을 열 수 있습니다'); }
        else if (it.kind === 'relic') { it.sold = true; W.giveRelic(it.id, W.merchant.x, W.merchant.y + 100); this.toast(`구매: ${it.name} — 상인 앞에 놓였습니다`); }
        this.shop(W);
      },
      reroll: () => { if (b.gold < rr) return; b.gold -= rr; W.shopRerolls++; W.shopItems = G.rollShop(b, W.tier); G.sfx('card'); this.shop(W); },
      inv: () => this.inventory(() => this.shop(W)), close,
    }, close);
  },

  inventory(back) {
    const b = G.game.run.build, P = G.game.player, s = P.st;
    const sel = this.invSel;
    const slotHTML = G.SLOTS.map(S => { const it = b.equip[S.id]; return `<button class="slot ${it ? 'has' : ''} ${sel && sel.where === 'eq' && sel.slot === S.id ? 'sel' : ''}" data-nav data-act="eq" data-s="${S.id}" style="--rc:${it ? G.IRAR[it.rar].color : 'rgba(255,255,255,0.15)'}">
      <span class="sl-icon">${it ? it.icon : S.icon}</span><span class="sl-name">${it ? G.esc(it.name) : S.name}</span></button>`; }).join('');
    const bag = []; for (let i = 0; i < G.BAG_MAX; i++) { const it = b.bag[i]; bag.push(`<button class="bcell ${it ? '' : 'empty'} ${sel && sel.where === 'bag' && sel.i === i ? 'sel' : ''}" ${it ? 'data-nav' : 'disabled'} data-act="bag" data-i="${i}" style="--rc:${it ? G.IRAR[it.rar].color : 'transparent'}">${it ? it.icon : ''}</button>`); }
    let detail = '<p class="muted">아이템을 선택하세요</p>';
    const cur = sel ? (sel.where === 'eq' ? b.equip[sel.slot] : b.bag[sel.i]) : null;
    if (cur) {
      const isEq = sel.where === 'eq';
      detail = this.itemHTML(cur, isEq ? undefined : b.equip[cur.slot]) + `<div class="row">
        ${isEq ? `<button class="btn small" data-nav data-act="unequip">해제</button>` : `<button class="btn small primary" data-nav data-act="equip">장착</button>`}
        <button class="btn small" data-nav data-act="sell">판매 🪙${G.sellValue(cur)}</button></div>`;
    }
    const st = [['공격력', `${Math.round(s.atk * 100)}%`], ['최대 체력', s.maxHp], ['치명타', `${Math.round(s.crit * 100)}% / ×${s.critDmg.toFixed(2)}`], ['공격속도', `${Math.round(s.atkSpd * 100)}%`],
      ['이동속도', Math.round(s.moveSpd)], ['받는 피해', `${Math.round(s.dmgTaken * 100)}%`], ['쿨타임', `${Math.round(s.skillCd * 100)}%`], ['흡혈', `${(s.lifesteal * 100).toFixed(1)}%`]];
    const cards = (b.skills || []).filter(Boolean).map(q => { const S = G.SKILLS[q.id]; return `<span class="chip" style="--rc:#e6d2a6" title="${G.esc(G.skillDesc(q.id, b.cls))}">${G.iconImg(S.icon)} ${S.name} ${G.ROMAN[q.lv]}</span>`; }).join('') || '<span class="muted">무기 기술 준비 중</span>';
    const proms = b.promises.map(id => { const p = G.PROMISES[id]; return `<span class="chip" style="--rc:#fff1a8" title="${p.desc}">${p.icon} ${p.name}</span>`; }).join('');
    const setLines = G.SET_BONUS.map(x => `<li class="${s.setN >= x.n ? 'on' : ''}">(${x.n}) ${x.desc}</li>`).join('');
    const refresh = () => { P.recalc(); this.inventory(back); };
    this.show(`<div class="screen inv"><h2>🎒 인벤토리 · 장비</h2>
      <div class="inv-cols"><div class="inv-col"><h3>장착</h3><div class="paperdoll">${slotHTML}</div>
        <div class="setbox"><b>하나님의 전신갑주 ${s.setN}/6</b> <small>(엡 6:13-17)</small><ul>${setLines}</ul></div></div>
      <div class="inv-col"><h3>가방 ${b.bag.length}/${G.BAG_MAX}</h3><div class="bag">${bag.join('')}</div>
        <h3>능력치</h3><div class="stats">${st.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('')}</div></div>
      <div class="inv-col"><h3>선택한 아이템</h3><div class="detail">${detail}</div><h3>약속 · 기술</h3><div class="chips">${proms}${cards}</div></div></div>
      <button class="btn primary" data-nav data-act="close">닫기 (I / Esc)</button></div>`, {
      eq: a => { this.invSel = { where: 'eq', slot: a.dataset.s }; this.inventory(back); },
      bag: a => { this.invSel = { where: 'bag', i: +a.dataset.i }; this.inventory(back); },
      equip: () => { const it = b.bag[sel.i]; b.bag.splice(sel.i, 1); const old = b.equip[it.slot]; b.equip[it.slot] = it; if (old) b.bag.push(old); this.invSel = { where: 'eq', slot: it.slot }; G.sfx('pick'); refresh(); },
      unequip: () => { if (b.bag.length >= G.BAG_MAX) return this.toast('가방이 가득 찼습니다'); b.bag.push(b.equip[sel.slot]); b.equip[sel.slot] = null; this.invSel = null; refresh(); },
      sell: () => { b.gold += G.sellValue(cur); if (sel.where === 'eq') b.equip[sel.slot] = null; else b.bag.splice(sel.i, 1); this.invSel = null; G.sfx('coin'); refresh(); },
      close: () => { this.invSel = null; back(); },
    }, () => { this.invSel = null; back(); });
  },

  pause() {
    this.show(`<div class="screen"><h2>일시정지</h2><div class="menu">
      <button class="btn primary" data-nav data-act="resume">계속하기</button><button class="btn" data-nav data-act="inv">🎒 인벤토리</button>
      <button class="btn" data-nav data-act="howto">조작법</button><button class="btn" data-nav data-act="sound">소리: ${G.audio.on ? '켬' : '끔'}</button>
      <button class="btn danger" data-nav data-act="quit">여정 포기 (메인으로)</button></div></div>`, {
      resume: () => G.game.resume(), inv: () => this.inventory(() => this.pause()), howto: () => this.howto(() => this.pause()),
      sound: () => { G.audio.on = !G.audio.on; this.pause(); }, quit: () => { if (confirm('이번 여정을 포기할까요? 진행 상황이 사라집니다.')) G.game.quit(); },
    }, () => G.game.resume());
  },
  result(win) {
    const r = G.game.run, s = r.stats, m = Math.floor(s.time / 60), sec = Math.floor(s.time % 60);
    const body = win
      ? `<div class="sub">계 21:1-4</div><h2 class="win">새 하늘과 새 땅</h2><p class="end">용은 무저갱에 결박되고, 모든 눈물이 씻겨졌습니다.<br>다시는 사망도, 애통도, 아픈 것도 없으리라.<br><b>당신은 이기는 자입니다.</b></p>`
      : `<h2 class="lose">쓰러졌습니다</h2><p class="end">"죽도록 충성하라" — 다시 일어나 길을 떠나세요.</p>`;
    this.show(`<div class="screen result">${body}<div class="stats wide">
      <div><span>난이도</span><b>${G.DIFFS[r.diff].name}</b></div><div><span>정화</span><b>${r.cleared.length}/10</b></div>
      <div><span>처치</span><b>${s.kills}</b></div><div><span>골드</span><b>${s.gold}</b></div><div><span>레벨</span><b>${r.build.level}</b></div><div><span>시간</span><b>${m}분 ${sec}초</b></div></div>
      <div class="menu"><button class="btn primary" data-nav data-act="again">같은 난이도로 다시</button><button class="btn" data-nav data-act="title">메인으로</button></div></div>`,
      { again: () => G.game.newRun(r.diff), title: () => this.title() });
  },
};
