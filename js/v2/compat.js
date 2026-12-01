'use strict';
// ───────── v2 정리: 예전 체계(축복 카드 · 성물 · 열쇠)를 새 체계에 맞춤 ─────────
(() => {
  // 도감: 새 항목 (기술 · 영혼 · 융합 · 소환수)
  const ocx = G.save.codex.bind(G.save);
  G.save.codex = function (kind, id) { if (!this.data) return; const c = this.data.meta.codex; if (!c[kind]) c[kind] = {}; return ocx(kind, id); };
  // Weapon techniques belong to the equipped class. Church promises determine their rank.
  const kits = {
    base: ['thunder', 'wind'], red: ['fire', 'rock'], white: ['water', 'trumpet'],
    black: ['thunder', 'light'], pale: ['wind', 'fire'],
  };
  G.weaponTechniques = kits;
  const synchronize = b => {
    const count = (b.promises || []).filter(id => G.STAGES.slice(0, 7).some(stage =>
      (stage.promises || [stage.promise]).includes(id))).length;
    const rank = 1 + Number(count >= 3) + Number(count >= 6);
    const ids = kits[b.cls] || kits.base;
    b.skills = ids.map(id => ({ id, lv: rank }));
  };
  const newBuild = G.game.newBuild;
  G.game.newBuild = function (diff) {
    const b = newBuild.call(this, diff);
    b.dash = false;
    synchronize(b);
    return b;
  };
  const resume = G.game.continueRun;
  G.game.continueRun = function () {
    const r = G.save.data && G.save.data.run;
    if (r && r.build) {
      delete r.build.chalice;
      delete r.build.scrollsBought;
      if (r.build.dash === undefined) r.build.dash = true;
      synchronize(r.build);
    }
    return resume.call(this);
  };
  const grantPromise = G.game.grantPromise;
  G.game.grantPromise = function (id, next) {
    const build = this.run.build, previous = build.skills[0].lv;
    return grantPromise.call(this, id, () => {
      const rank = build.skills[0].lv;
      if (rank > previous) {
        const names = build.skills.map(skill => G.SKILLS[skill.id].name).join(' · ');
        G.ui.toast(`교회의 약속으로 무기 기술이 성장했습니다<br><b>${names} ${G.ROMAN[rank]}</b>`);
      }
      if (next) next();
    });
  };
  // 레벨이 오를수록 더 강해짐 (축복 카드 대신 성장)
  const PP = G.Player.prototype, orc = PP.recalc;
  PP.recalc = function () {
    synchronize(this.b); orc.call(this); const b = this.b, s = this.st, up = b.up || {};
    s.atk *= 1 + (b.level - 1) * 0.03;
    s.maxHp = Math.round(s.maxHp + (b.level - 1) * 2);
    s.skillDmg *= 1 + 0.06 * (up.luck || 0);
    s.skillCd *= 1 - 0.05 * Math.min(3, up.reroll || 0);
    if (!b.dash) s.dashCharges = Math.max(1, s.dashCharges);
    if (b.hp > s.maxHp) b.hp = s.maxHp;
  };
  // 성전 강화 이름 바꾸기 (카드 관련 → 새 체계)
  const TL = G.TALENT;
  Object.assign(TL.reroll, { icon: '⚔️', name: '무기 단련', desc: '무기 기술 재사용 시간 5% 단축', max: 3, cost: [5, 9, 14] });
  Object.assign(TL.luck, { name: '은혜 위에 은혜', desc: '무기 기술 피해 +6%' });
  Object.assign(TL.dash, { desc: '독수리 날개를 얻으면 대시 2회 연속' });
  // 방을 정리하면 숨 고르기 (최대 체력 6% 회복)
  const WP = G.World.prototype, orc2 = WP.onRoomClear;
  WP.onRoomClear = function () { const P = this.player; if (P && !P.dead && this.type !== 'hub') P.heal(P.st.maxHp * 0.06); return orc2.call(this); };
  // 카드 다시 뽑기 등 예전 기능 막기
  G.rollCards = () => [];
})();
