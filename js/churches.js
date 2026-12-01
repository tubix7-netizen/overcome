'use strict';
// ───────── 교회별 보스 · 약속(보상) · 다시 도전 시 강화 ─────────
// 약속이 둘인 교회는 하나를 고르고, 다음 여정에서 같은 교회를 다시 정화하면 보스가 강해지고 나머지도 얻을 수 있습니다.
(() => {
  const ST = G.STAGE;
  // ── 약속(보스 보상) 재정의 · 추가
  Object.assign(G.PROMISES, {
    tree: { name: '생명나무 과실', icon: '🌳', verse: '계 2:7', desc: '최대 체력 +40, 받는 피해 -5%, 방 정리 시 체력 10% 회복', mod: s => { s.maxHp += 40; s.roomHealPct += 0.1; s.dmgTaken *= 0.95; } },
    crown: { name: '생명의 면류관', icon: '👑', verse: '계 2:10', desc: '[방어] 받는 피해 -12%, 쓰러질 때 1회 부활 (체력 60%)', mod: s => { s.revive += 1; s.dmgTaken *= 0.88; } },
    seconddeath: { name: '둘째 사망의 해를 받지 않음', icon: '🛡️', verse: '계 2:11', desc: '[마법 방어] 탄환·마법 피해 -35%', mod: s => { s.magicDef = (s.magicDef || 0) + 0.35; } },
    manna: { name: '감추었던 만나', icon: '🍞', verse: '계 2:17', desc: '[공격] 공격력 +20%, 방마다 보호막 +1', mod: s => { s.atk *= 1.2; s.roomShield += 1; } },
    whitestone: { name: '흰 돌', icon: '🪨', verse: '계 2:17', desc: '[활 진화] 궁수: 화살 +1, 관통 +2, 폭발 화살 / 다른 직업: 치명타 +8%', evo: 'white', mod: (s, b) => { if (b && b.cls === 'white') { s.multishot += 1; s.pierce += 2; s.explodeShot += 0.6; } else s.crit += 0.08; } },
    ironrod: { name: '철장', icon: '⚔️', verse: '계 2:27', desc: '[큰 칼 진화] 전사: 마지막 타격마다 검기 2개, 범위 +20%, 여진 +1 / 다른 직업: 공격력 +10%', evo: 'red', mod: (s, b) => { if (b && b.cls === 'red') { s.swordWave += 2; s.meleeRange *= 1.2; s.aftershock += 1; } else s.atk *= 1.1; } },
    star: { name: '새벽별', icon: '🌟', verse: '계 2:28', desc: '[저울 진화] 마법사: 심판 장판 +40%·+1초, 마법구 분열 / 다른 직업: 공격력 +10%, 치명타 +10%', evo: 'black', mod: (s, b) => { if (b && b.cls === 'black') { s.zoneMul *= 1.4; s.zoneDur += 1; s.splitShot += 1; } else { s.atk *= 1.1; s.crit += 0.1; } } },
  });
  G.EMOJI_ICON['🪨'] = 'mountain';
  // 진화 아이템이 직업을 알 수 있도록
  const orc = G.Player.prototype.recalc;
  G.Player.prototype.recalc = function () {
    const b = this.b, saved = b.promises; b.promises = saved.filter(id => !G.PROMISES[id] || !G.PROMISES[id].evo);
    orc.call(this);
    b.promises = saved;
    for (const id of saved) { const p = G.PROMISES[id]; if (p && p.evo) p.mod(this.st, b); }
    this.st.maxHp = Math.round(this.st.maxHp);
  };

  // ── 1. 에베소: 사단 니골라당 · 보스 니골라 · 부하 '거짓 목자'
  Object.assign(ST.ephesus, { promises: ['tree'], bossTitle: '사단 니골라당' });
  ST.ephesus.mobs[0].name = '거짓 목자'; ST.ephesus.mobs[1].name = '거짓 목자 · 활잡이';
  Object.assign(ST.ephesus.boss, { name: '니골라', title: '사단 니골라당의 우두머리', quote: '행위 따윈 상관없다! 마음대로 누려라!' });
  // ── 2. 서머나: 사단의 회 · 자칭 유대인 셋 (중간 보스 여럿)
  Object.assign(ST.smyrna, {
    promises: ['crown', 'seconddeath'], bossTitle: '사단의 회',
    bosses: [
      { name: '자칭 유대인 · 서기관', title: '사단의 회', verse: '계 2:9', shape: 'prophet', c: '#4a3e6a', a: '#ffb703', hat: 'mitre', hp: 400, r: 40, spd: 120, patterns: ['cage', 'aimed', 'ring'], minion: 0, quote: '우리는 유대인이라… 그러나 아니로다' },
      { name: '자칭 유대인 · 바리새인', title: '사단의 회', verse: '계 2:9', shape: 'prophet', c: '#7a2c3a', a: '#ff8a5a', hat: 'hood', hp: 400, r: 40, spd: 130, patterns: ['slam', 'charge', 'aimed'], minion: 0, quote: '' },
      { name: '자칭 유대인 · 회당장', title: '사단의 회', verse: '계 2:9', shape: 'robe', c: '#2c4a6a', a: '#9ad0ff', hat: 'mitre', hp: 420, r: 42, spd: 115, patterns: ['spiral', 'ring', 'summon'], minion: 2, quote: '' },
    ],
  });
  ST.smyrna.boss = ST.smyrna.bosses[0];
  // ── 3. 버가모: 발람과 발락
  Object.assign(ST.pergamum, {
    promises: ['manna', 'whitestone'], bossTitle: '발람과 발락',
    bosses: [
      { name: '발람', title: '거짓 선지자', verse: '계 2:14', shape: 'prophet', c: '#a0522d', a: '#ffd166', hat: 'hood', hp: 560, r: 44, spd: 105, patterns: ['spiral', 'aimed', 'rain'], minion: 2, quote: '걸림돌 하나면 충분하지...' },
      { name: '발락', title: '모압 왕', verse: '민 22:6', shape: 'king', c: '#6a2a4a', a: '#ffcf3f', hat: 'crown', hp: 600, r: 46, spd: 118, patterns: ['charge', 'slam', 'gold', 'summon'], minion: 0, quote: '저 백성을 저주하라!' },
    ],
  });
  ST.pergamum.boss = ST.pergamum.bosses[0];
  // ── 4. 두아디라: 왕비 이세벨
  Object.assign(ST.thyatira, { promises: ['ironrod', 'star'], bossTitle: '왕비 이세벨' });
  Object.assign(ST.thyatira.boss, { name: '왕비 이세벨', title: '종들을 꾀는 자', shape: 'queen' });
  for (const s of G.STAGES) if (!s.promises && s.promise) s.promises = [s.promise];

  // ═════ 5~10단계 (계 3장 · 엡 4장 · 계 17~18장 · 계 12·20장)
  Object.assign(G.PROMISES, {
    robe: { name: '흰 옷', icon: '🥼', verse: '계 3:5', desc: '[방어] 받는 피해 -20%, 피격 후 무적 시간 +50%', mod: s => { s.dmgTaken *= 0.8; s.iframe *= 1.5; } },
    lifebook: { name: '생명책 녹명', icon: '📖', verse: '계 3:5', evo: 'pale', desc: '[완드 진화] 소환술사: 완드 탄 3갈래 · 소환수 최대 +2 · 소환수 피해 +40% · 영이 더 오래 머묾 · 쓰러진 적의 25%가 영으로 일어남 / 다른 직업: 방마다 한 번, 쓰러질 피해를 체력 1로 버팀', mod: (s, b) => { if (b && b.cls === 'pale') { s.wandSplit = 2; s.maxSummons += 2; s.summonDmg *= 1.4; s.killSummon += 0.25; s.lifebook = 1; } else s.lastStand = 1; } },
    pillar: { name: '하나님 성전의 기둥', icon: '🏛️', verse: '계 3:12', desc: '[능력치] 최대 체력 +40 · 받는 피해 -10% · 넉백 면역 · 방마다 보호막 +1', mod: s => { s.maxHp += 40; s.dmgTaken *= 0.9; s.noKnock = 1; s.roomShield += 1; } },
    newname: { name: '세 이름의 기록', icon: '📜', verse: '계 3:12', desc: '[능력치] 하나님의 이름 — 공격력 +15% / 거룩한 성 새 예루살렘의 이름 — 최대 체력 +25, 받는 피해 -6% / 예수님의 새 이름 — 치명타 +8%, 특수기·대시 쿨타임 -12%', mod: s => { s.atk *= 1.15; s.maxHp += 25; s.dmgTaken *= 0.94; s.crit += 0.08; s.skillCd *= 0.88; s.dashCd *= 0.88; } },
    davidkey: { name: '다윗의 열쇠', icon: '🔒', verse: '계 3:7', desc: '[열린 문] 상점 -30%, 보물 창고 상자 2개, 문에 특별한 방이 꼭 나옴', mod: s => { s.shopDiscount += 0.3; s.davidKey = 1; } },
    throne: { name: '예수님의 보좌 · 다스림', icon: '🪑', verse: '계 3:21', desc: '[능력치] 공격력 +12% · 공격속도 +12% · 최대 체력 +12% · 이동속도 +6% · 모든 쿨타임 -10%', mod: s => { s.atk *= 1.12; s.atkSpd *= 1.12; s.moveSpd *= 1.06; s.maxHp *= 1.12; s.skillCd *= 0.9; s.dashCd *= 0.9; } },
    throneSkill: { name: '예수님의 보좌 · 권세', icon: '👑', verse: '계 3:21', desc: '[스킬 강화] 특수기 피해 +60% · 특수기 쿨타임 -30% · 특수기를 쓸 때마다 보좌의 빛이 내리쳐 주변 적에게 큰 피해', mod: s => { s.skillDmg *= 1.6; s.skillCd *= 0.7; s.throneSkill = 1; } },
    eyesalve: { name: '안약', icon: '🔍', verse: '계 3:18', desc: '[보는 눈] 치명타 확률 +12%, 치명타 피해 +40%', mod: s => { s.crit += 0.12; s.critDmg += 0.4; } },
    newman: { name: '새 사람', icon: '🕊️', verse: '엡 4:24', desc: '공격력 +12%, 받는 피해 -10%, 체력 완전 회복', mod: s => { s.atk *= 1.12; s.dmgTaken *= 0.9; } },
    spiritfruit: { name: '성령의 열매', icon: '🍇', verse: '갈 5:22', desc: '[회복] 흡혈 +2%, 방 정리 시 체력 8% 회복, 받는 피해 -5%', mod: s => { s.lifesteal += 0.02; s.roomHealPct += 0.08; s.dmgTaken *= 0.95; } },
    exodus: { name: '바벨론에서 나오라', icon: '🏃', verse: '계 18:4', desc: '이동속도 +10%, 최대 체력 +30, 골드 +30%', mod: s => { s.moveSpd *= 1.1; s.maxHp += 30; s.goldMul += 0.3; } },
    godseal: { name: '하나님의 인', icon: '💠', verse: '계 7:3', desc: '[보호] 받는 피해 -10%, 끌어당김·유혹 면역, 방마다 보호막 +1', mod: s => { s.dmgTaken *= 0.9; s.noPull = 1; s.roomShield += 1; } },
  });
  G.EMOJI_ICON['💠'] = 'seal';
  // 5. 사데: 살았으나 죽은 자들 · 이름뿐인 거상 + 잠든 파수꾼 둘
  Object.assign(ST.sardis, {
    promises: ['robe', 'lifebook'], bossTitle: '깨어 있으라',
    bosses: [
      { name: '이름뿐인 거상', title: '살았다 하는 이름', verse: '계 3:1', shape: 'golem', c: '#9a9a88', a: '#d9ed92', hat: 'none', hp: 700, r: 54, spd: 95, patterns: ['slam', 'thief', 'ring', 'summon'], minion: 0, quote: '나는 살아 있다... 모두 그렇게 말하지.' },
      { name: '잠든 파수꾼 · 첫째', title: '일깨어라 (계 3:2)', verse: '계 3:3', shape: 'prophet', c: '#5a5a4e', a: '#d9ed92', hat: 'hood', hp: 260, r: 38, spd: 135, patterns: ['thief', 'aimed'], minion: 1, quote: '' },
      { name: '잠든 파수꾼 · 둘째', title: '일깨어라 (계 3:2)', verse: '계 3:3', shape: 'prophet', c: '#4a4e44', a: '#c8dc80', hat: 'hood', hp: 260, r: 38, spd: 135, patterns: ['thief', 'charge'], minion: 1, quote: '' },
    ],
  });
  ST.sardis.boss = ST.sardis.bosses[0];
  // 6. 빌라델비아: 시험의 때 · 닫힌 문의 문지기
  Object.assign(ST.philadelphia, { promises: ['pillar', 'newname'], bossTitle: '시험의 때' });
  Object.assign(ST.philadelphia.boss, { name: '닫힌 문의 문지기', title: '열린 문을 닫으려는 자', verse: '계 3:8', quote: '그 열린 문, 내가 닫아 주마!', patterns: ['lines', 'aimed', 'summon', 'spiral', 'cage'] });
  ST.philadelphia.mobs[0].name = '시험의 때 · 활잡이'; ST.philadelphia.mobs[2].name = '시험하는 짐승';
  // 7. 라오디게아: 미지근한 부요 · 황금 우상
  Object.assign(ST.laodicea, { promises: ['throne', 'throneSkill'], bossTitle: '미지근한 부요' });
  Object.assign(ST.laodicea.boss, { name: '황금 우상', title: '나는 부자라 부족한 것이 없다', patterns: ['gold', 'slam', 'ring', 'charge', 'aimed'] });
  // 8. 나의 내면: 옛 사람
  Object.assign(ST.inner, { promises: ['newman', 'spiritfruit'], bossTitle: '옛 사람을 벗으라' });
  // 9. 바벨론: 큰 음녀와 붉은 빛 짐승 (계 17:3)
  Object.assign(ST.babylon, {
    promises: ['exodus', 'godseal'], bossTitle: '큰 성 바벨론',
    bosses: [
      Object.assign({}, ST.babylon.boss, { name: '큰 음녀 바벨론', title: '나는 여왕으로 앉은 자', hp: 1150 }),
      { name: '붉은 빛 짐승', title: '일곱 머리 열 뿔 (계 17:3)', verse: '계 17:3', shape: 'horned', c: '#8a1a2a', a: '#ffd700', hat: 'horns', hp: 950, r: 50, spd: 130, patterns: ['charge', 'slam', 'ring'], minion: 3, quote: '' },
    ],
  });
  ST.babylon.boss = ST.babylon.bosses[0];
  // 10. 영계: 하늘의 전쟁
  Object.assign(ST.heaven, { bossTitle: '하늘의 전쟁' });
  Object.assign(ST.heaven.boss, { name: '큰 붉은 용', title: '옛 뱀 · 마귀 · 사탄 (계 12:9)' });
  for (const s of G.STAGES) if (s.promise && s.promises) s.promise = s.promises[0];

  // ── 새 약속의 효과
  // 생명책: 방마다 한 번 버팀
  const oh = G.Player.prototype.hurt;
  G.Player.prototype.hurt = function (dmg, W, sx, sy) {
    if (this.st.lastStand && !this.lsUsed && this.inv <= 0 && !(this.dashT > 0) && !this.leap && !this.dead && this.shield <= 0) {
      const d = Math.max(1, Math.round(dmg * this.st.dmgTaken));
      if (this.hp - d <= 0) { this.lsUsed = true; this.hp = 1; this.inv = 2; G.fx.text(this.x, this.y - 90, '생명책!', '#ffe9a8', 26, true, { icon: 'book' }); G.fx.pillar(this.x, this.y, '#ffe9a8', 0.9, 80, 600); G.fx.flash('#fff6d0', 0.4); G.sfx('levelup'); return true; }
    }
    return oh.call(this, dmg, W, sx, sy);
  };
  const oen = G.game.enter; G.game.enter = function (...a) { const r = oen.apply(this, a); if (this.player) this.player.lsUsed = false; return r; };
  // 다윗의 열쇠: 상자 하나 더
  const ooc = G.World.prototype.openChest;
  G.World.prototype.openChest = function (ch) {
    const key = this.player.st.davidKey && !this._keyUsed, before = ch.state;
    ooc.call(this, ch);
    if (key && before === 'closed' && ch.state === 'open') { this._keyUsed = true; for (const o of this.chests) if (o.state === 'locked') o.state = 'closed'; G.ui.toast('🔒 다윗의 열쇠 — 상자를 하나 더 열 수 있습니다'); }
  };

  // ── 다시 도전하면 강해짐
  G.stageClears = id => ((G.save.data && G.save.data.meta.stageClears) || {})[id] || 0;
  const obm = G.World.prototype.bossMult;
  G.World.prototype.bossMult = function () { const m = obm.call(this), n = Math.min(3, G.stageClears(this.stage.id)); m.hp *= 1 + 0.3 * n; m.dmg *= 1 + 0.15 * n; return m; };

  // ── 여러 보스 (중간 보스 다수)
  G.World.prototype.spawnBosses = function () {
    const st = this.stage, defs = st.bosses || [st.boss], n = defs.length;
    this.bosses = defs.map((d, i) => { const b = new G.Boss(st, this.w / 2 + (i - (n - 1) / 2) * 280, this.h * 0.32 + (i % 2) * 70, this.bossMult(), this, d); if (i) b.rest += i * 0.8; return b; });
    this.boss = this.bosses[0]; this.enemies.push(...this.bosses);
  };
  const obd = G.World.prototype.onBossDead;
  G.World.prototype.onBossDead = function (b) {
    const alive = (this.bosses || []).filter(x => x !== b && !x.dead);
    if (alive.length) {
      this.boss = alive[0];
      G.fx.flash('#ffffff', 0.25); G.fx.shake(10); this.hitstop = 0.18; G.sfx('boss');
      G.fx.spark(b.x, b.y, b.def.a, 30, 420, 0.8, 5, { z: 50 }); G.fx.ring(b.x, b.y, 10, 260, b.def.a, 0.6, 10); G.fx.burstRays(b.x, b.y, 50, b.def.a, 12, 260, 0.6);
      this.decal('scorch', b.x, b.y, { r: b.r * 1.8 }); G.fx.text(b.x, b.y - 100, `${b.def.name} 쓰러짐!`, '#fff1a8', 26, true);
      for (let i = 0; i < 6; i++) this.dropGold(b.x, b.y, 2 + this.tier);
      G.fx.corpse(b);
      return;
    }
    return obd.call(this, b);
  };
  // ── 약속: 둘 중 하나 고르기 (전에 받은 것은 표시)
  const ogp = G.game.grantPromise;
  G.game.grantPromise = function (id, cb) {
    const st = this.world ? this.world.stage : null, list = st && st.promises && st.promises.length > 1 ? st.promises : null;
    const meta = G.save.data.meta; meta.stageClears = meta.stageClears || {}; meta.promiseGot = meta.promiseGot || {};
    if (st) meta.stageClears[st.id] = (meta.stageClears[st.id] || 0) + 1;
    if (!list) return ogp.call(this, id, cb);
    this.mode = 'menu';
    const cards = list.map((pid, i) => { const p = G.PROMISES[pid], got = meta.promiseGot[pid]; return `<button class="card rar-e" data-nav data-act="pick" data-id="${pid}"><div class="c-key">${i + 1}</div><div class="c-rar">${got ? '전에 받은 약속' : '새 약속'} · ${p.verse}</div><div class="c-icon">${p.icon}</div><div class="c-name">${p.name}</div><div class="c-desc">${p.desc}</div></button>`; }).join('');
    G.ui.show(`<div class="screen"><div class="sub">이기는 그에게는</div><h2>${st.name} 교회의 약속</h2><div class="sub">하나를 고르세요 — 다음 여정에서 이 교회를 다시 정화하면 ${st.gauntlet ? '중간 보스들이' : '보스가'} 더 강해지고, 나머지 약속도 받을 수 있습니다</div><div class="row">${cards}</div></div>`, {
      pick: a => { const pid = a.dataset.id, b = this.run.build; if (!b.promises.includes(pid)) b.promises.push(pid); meta.promiseGot[pid] = 1; G.save.codex('promises', pid); const before = this.player.st.maxHp; this.player.recalc(); if (this.player.st.maxHp > before) this.player.heal(this.player.st.maxHp - before, true); G.sfx('levelup'); G.ui.toast(`${G.PROMISES[pid].icon} <b>${G.PROMISES[pid].name}</b>`); G.save.write(); this.resume(); if (cb) cb(); },
      digit: i => { const el = document.querySelectorAll('#ui .card')[i]; if (el) el.click(); },
    });
  };
})();
