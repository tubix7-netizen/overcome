'use strict';
// ───────── v1.1: 깔끔하고 차분하면서 화려한 순례자의 쉼터 ─────────
(() => {
  const WP = G.World.prototype, TAU = Math.PI * 2;
  G.ROOM_THEMES.sanctuary = { fA: '#c9bfae', fB: '#b6ab98', grout: '#4a4036', wA: '#3a4258', wB: '#232a3a', trim: '#e2c47e', fire: '#ffd9a0', moss: null, amb: 'rgba(4,6,12,0.5)', grade: '#3a4466', tile: 'marble', deco: [] };
  Object.assign(G.HUB_STAGE, { theme: { deco: 'sanctuary' }, verse: '마 11:28', overcome: '수고하고 무거운 짐 진 자들아 다 내게로 오라' });
  WP.setupHub = function () {
    const g = this.g, m = G.save.data.meta, cx = this.w / 2, cy = this.h / 2;
    this.state = 'hub';
    const sl = this.lay.slots.top; this.doors.push({ x: sl.x, y: sl.y, key: sl.key, rot: sl.rot, nx: sl.nx, ny: sl.ny, reward: 'journey', open: true, openT: 9 });
    const L = cx - 330, R = cx + 330, T = cy - 230, B = cy + 230;
    this.props3 = [
      { kind: 'menorah', x: cx - 150, y: cy - 500 }, { kind: 'menorah', x: cx + 150, y: cy - 500 },
      { kind: 'dais', x: L, y: T }, { kind: 'dais', x: R, y: T }, { kind: 'dais', x: L, y: B }, { kind: 'dais', x: R, y: B },
      { kind: 'templeAltar', x: L, y: T }, { kind: 'lectern', x: R, y: T }, { kind: 'scrollStand', x: L, y: B }, { kind: 'desk', x: R, y: B },
    ];
    for (const x of [cx - 150, cx + 150]) this.pillars.push({ x, y: cy - 500, r: 24, h: 0, hidden: true });
    this.npc = { x: cx + 150, y: cy - 340, kind: 'guide' };
    this.hubDecor = [[-560, -60], [560, -60]].map(([x, y]) => ({ kind: 'brazier', x: cx + x, y: cy + y })).concat([{ kind: 'plant', x: cx - 470, y: cy }, { kind: 'plant', x: cx + 470, y: cy }, { kind: 'candles', x: cx - 90, y: cy - 590 }, { kind: 'candles', x: cx + 90, y: cy - 590 }]);
    const tips = ['일곱 교회는 순서에 상관없이, 정화한 교회 수만큼 적이 강해진다네.', '문 위의 표식을 보게. 기도원·우물·보물 창고 같은 특별한 방도 있지.', '성물은 방을 정리할 때마다 충전된다네.', '공격이 닿기 직전에 대시하면 시간이 느려진다네. 완벽한 회피지.', '가시 발판과 불기둥은 적에게도 아프다네. 유인해 보게.'];
    this.stations = [
      { x: L, y: T, label: `성전 강화 (달란트 ${m.talents})`, short: '강화', icon: 'temple', act: () => { g.mode = 'menu'; G.ui.talents(); } },
      { x: R, y: T, label: '도감 보기', short: '도감', icon: 'book', act: () => { g.mode = 'menu'; G.ui.codex('bosses'); } },
      { x: L, y: B, label: '프롤로그 다시 보기', short: '이야기', icon: 'scroll', act: () => G.story.play(G.STORY.prologue, () => G.ui.hub()) },
      { x: R, y: B, label: '설정', short: '설정', icon: 'gear', act: () => { g.mode = 'menu'; G.ui.settings(() => g.resume()); } },
      { x: this.npc.x, y: this.npc.y, label: '늙은 순례자와 대화', short: '대화', icon: 'hand', act: () => { this._tip = ((this._tip ?? -1) + 1) % tips.length; G.ui.toast(`<b>늙은 순례자</b> "${tips[this._tip]}"`); } },
    ];
    // 훈련용 허수아비 (왼쪽 아래 훈련 자리)
    const dx = cx - 190, dy = cy + 400;
    const d = new G.Enemy({ hp: 99999, spd: 0, dmg: 0, r: 22, ai: 'dummy', gold: 0, xp: 0 }, { t: 'dummy', name: '훈련용 허수아비', c: '#c9a86a', a: '#7a5a3a', hat: 'none' }, dx, dy, { hp: 1, dmg: 0, spd: 0, elite: false });
    Object.assign(d, { spawn: 0, dummy: true, hx: dx, hy: dy, face: Math.PI / 2 }); this.enemies.push(d); this.dpsLog = [];
    // 바닥: 중앙 통로 양탄자 · 일곱 금촛대 상감 · 훈련 자리
    this.paintFloor = (c, th, r, medallion) => {
      const rw = 150, y0 = cy - 640, bot = this.h;
      c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(cx - rw / 2 - 5, y0, rw + 10, bot - y0);
      const rg = c.createLinearGradient(cx - rw / 2, 0, cx + rw / 2, 0); rg.addColorStop(0, '#18203a'); rg.addColorStop(0.5, '#243058'); rg.addColorStop(1, '#18203a');
      c.fillStyle = rg; c.fillRect(cx - rw / 2, y0, rw, bot - y0);
      c.strokeStyle = th.trim; c.globalAlpha = 0.85; c.lineWidth = 3; c.strokeRect(cx - rw / 2 + 9, y0 + 8, rw - 18, bot - y0);
      c.lineWidth = 1; c.strokeRect(cx - rw / 2 + 16, y0 + 15, rw - 32, bot - y0); c.globalAlpha = 0.4;
      for (let y = y0 + 40; y < bot - 10; y += 44) { c.beginPath(); c.moveTo(cx, y - 9); c.lineTo(cx + 9, y); c.lineTo(cx, y + 9); c.lineTo(cx - 9, y); c.closePath(); c.stroke(); }
      c.globalAlpha = 1;
      const my = cy, Rm = 165, gr = c.createRadialGradient(cx, my, 0, cx, my, Rm + 16);
      gr.addColorStop(0, G.shade(th.fB, -0.05)); gr.addColorStop(1, G.shade(th.fB, -0.32)); c.fillStyle = gr; c.beginPath(); c.arc(cx, my, Rm + 16, 0, TAU); c.fill();
      c.strokeStyle = th.trim; c.lineWidth = 2; c.beginPath(); c.arc(cx, my, Rm + 16, 0, TAU); c.stroke();
      medallion(c, cx, my, Rm, th, 0.95);
      c.fillStyle = 'rgba(120,100,70,0.35)'; c.fillRect(dx - 60, dy - 50, 120, 100); c.strokeStyle = G.rgba(th.trim, 0.5); c.lineWidth = 1.5; c.strokeRect(dx - 54, dy - 44, 108, 88);
    };
  };
})();
