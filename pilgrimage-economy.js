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
