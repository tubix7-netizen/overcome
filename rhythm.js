// Use battle time: menus and hit stop must not drain a player's chain.
// A sweep can cross several actors over many frames. Count it once.
const windowSeconds=1.65;
export function createRhythm(){
  let count=0,last=-Infinity,sweep;
  return {
    reset(){count=0;last=-Infinity;sweep=undefined},
    hit(h,now){
      if(h.who!=='enemy'||h.tick||h.passive||!(h.damage>0)||
        !['weapon','skill','deflect'].includes(h.kind))return;
      if(h.sweepId!==undefined){
        if(sweep===h.sweepId)return;
        sweep=h.sweepId;
      }
      if(now-last<.075)return;
      count=now-last<windowSeconds?count+1:1;
      last=now;
    },
    count(now){return now-last<windowSeconds?count:0},
    remaining(now){return Math.max(0,1-(now-last)/windowSeconds)}
  };
}

export function attackPrompt(h){
  if(h.attackMode==='rapid')return h.autoChaining?'연타 중 · '+h.nextStrike+'타':'길게 · 평타 연속';
  if(h.attackMode==='draw'&&!h.charging)return '길게 · 바로 모으기';
  if(h.chargeStrike===4){
    if(h.charging)return h.charge?'4타 +'+h.charge*10+'% · 놓기':h.chargePrimed?'4타 · 쾌속 충전':'4타 · 강화 중';
    if(h.nextStrike===4)return h.autoChaining?'4타 · 모으기':'4타 · 길게 강화';
    return h.autoChaining?h.nextStrike+'타 · 연계 중':'길게 · 4타 모으기';
  }
  if(h.charging)return h.charge===3?'최대 · 놓기':h.charge?h.charge+'단계 · 놓기':h.chargePrimed?'쾌속 충전':'모으는 중';
  if(h.chargePrimed)return h.autoChaining?'연계 → 쾌속 충전':'길게 · 쾌속 충전';
  if(h.autoChaining)return '연계 중 · '+h.nextStrike+'타';
  return !h.chargeStrike||h.nextStrike===h.chargeStrike?'길게 · 모아치기':'길게 · 자동 연계';
}
