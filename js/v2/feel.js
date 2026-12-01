'use strict';
// ───────── v2.2 손맛: 더 묵직하고 쫀득하게 ─────────
// · 이동: 천천히 붙는 가속 + 살짝 미끄러지는 감속 (무게감), 속도 약간 낮춤
// · 타격: 무게별 히트스톱 · 화면 흔들림 · 방향 반동 · 줌 펀치 강화, 맞은 적은 잠깐 경직 + 더 멀리 밀림
// · 맞을 때 낮은 '쿵' 소리를 한 겹 더
(() => {
  const PP = G.Player.prototype, WP = G.World.prototype;
  const FEEL = G.FEEL = {
    stop: { l: 0.05, m: 0.065, h: 0.1, x: 0.15 },
    shake: { l: 0, m: 2.5, h: 7, x: 12 }, // 흔들림은 묵직한 순간에만 (조사: 남용하면 진짜 큰 타격이 묻힘)
    kick: { l: 1.5, m: 3, h: 7, x: 11 },
    punch: { l: 0, m: 0.012, h: 0.03, x: 0.055 },
    stagger: { l: 0.1, m: 0.16, h: 0.26, x: 0.36 },
    kb: { l: 1.15, m: 1.25, h: 1.35, x: 1.45 },
  };
  // 이동 속도 약간 낮춤
  const orc = PP.recalc;
  PP.recalc = function () { orc.call(this); this.st.moveSpd *= 0.93; };
  // 타격감
  const odd = WP.dealDamage;
  WP.dealDamage = function (e, base, o = {}) {
    const w = o.w, mine = w && !o.noDist && e && !e.dummy;
    if (mine && o.kb) o = Object.assign({}, o, { kb: o.kb * FEEL.kb[w] });
    const d = odd.call(this, e, base, o);
    if (!d || !mine) return d;
    const crit = this.lastCrit, ang = o.ang ?? G.ang(this.player, e);
    this.hitstop = Math.max(this.hitstop, FEEL.stop[w] * (crit ? 1.4 : 1));
    if (FEEL.shake[w]) G.fx.shake(FEEL.shake[w] * (crit ? 1.3 : 1)); G.fx.kick(ang, FEEL.kick[w]);
    if (FEEL.punch[w]) G.fx.punch(FEEL.punch[w]);
    if (e.alive && !e.isBoss) { e.stun = Math.max(e.stun || 0, FEEL.stagger[w]); e.flash = Math.max(e.flash, 0.14); }
    if (e.isBoss) e.flash = Math.max(e.flash, 0.1);
    e.jolt = Math.min(1.8, (e.jolt || 0) + (w === 'x' ? 0.9 : w === 'h' ? 0.6 : 0.3));
    G.fx.spark(e.x, e.y, crit ? '#ffe28a' : '#ffffff', w === 'l' ? 4 : 8, 360, 0.3, w === 'l' ? 3 : 4.5, { z: 30, shape: 'star' });
    if ((w === 'h' || w === 'x') && G.audio.ctx && !(G.settings && G.settings.mute)) { try { G.audio.tone(w === 'x' ? 70 : 90, 0.22, 'sine', w === 'x' ? 0.32 : 0.22, -40); } catch (er) { } }
    if (w !== 'l') G.buzz(w === 'x' ? 35 : w === 'h' ? 22 : 10);
    return d;
  };
  // 공격할 때 몸이 앞으로 실리는 무게 (내딛기 조금 더 크게)
  const osm = PP.startMove;
  PP.startMove = function (W, key, lvl) { const r = osm.call(this, W, key, lvl); if (this.act && this.weapon().range === 'melee') { this.squash = -0.22; } return r; };
})();
