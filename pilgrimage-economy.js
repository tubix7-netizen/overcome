// The seed is tied to the room so reopening a menu never redraws its contents.
export function roomRandom(seed, label) {
  let value=Number.isSafeInteger(seed)?seed>>>0:0;
  for(const c of label)value=(Math.imul(value^c.charCodeAt(0),0x45d9f3b))>>>0;
  return ()=>{
    value=(value+0x6d2b79f5)>>>0;
    let mix=Math.imul(value^(value>>>15),value|1);
    mix^=mix+Math.imul(mix^(mix>>>7),mix|61);
    return ((mix^(mix>>>14))>>>0)/4294967296;
  };
}

export const campRounds=3;
export const campDuration=2150;
const campWindow=.19;

export function campProgress(room) {
  const raw=room?.campTending||{};
  const turns=Number.isInteger(raw.turns)?Math.max(0,Math.min(campRounds,raw.turns)):0;
  const hits=Number.isInteger(raw.hits)?Math.max(0,Math.min(turns,raw.hits)):0;
  // An unfinished attempt already consumed a turn. Its timestamp is not saved.
  return {turns,hits};
}

export function campTarget(seed,turn) {
  const random=roomRandom(seed,'camp '+turn);
  return .36+random()*.35;
}

export function campHit(seed,turn,elapsed) {
  const progress=elapsed/campDuration;
  return Number.isFinite(progress)&&progress>=0&&progress<=1&&
    Math.abs(progress-campTarget(seed,turn))<=campWindow/2;
}

export const campWindowHalf=campWindow/2;

export function campRecovery(maxHp,hits) {
  return Math.ceil(maxHp*(25+10*hits)/100);
}

export function campBenefits(maxHp,hits,choice) {
  return {
    heal:campRecovery(maxHp,choice==='provision'?0:hits),
    dust:choice==='provision'?hits:0,
    ward:hits===campRounds||(choice==='provision'&&hits>=2)
  };
}
