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
export const campColumns=5;
export const campHeat=6;
const campSize=campColumns*3;
const campStart=campColumns;
const campGoal=2*campColumns-1;
const camps=[
  [[0,1,2],[3,6,13]],[[0,3,4],[1,8,10]],[[0,6,14],[2,3,7]],[[0,7,8],[2,4,10]],
  [[0,10,11],[1,3,4]],[[1,3,10],[11,12,13]],[[1,4,11],[2,13,14]],[[1,12,13],[3,10,11]]
];

function campTiles(seed){
  const random=roomRandom(seed,'ember crossing');
  const [rocks,branches]=camps[Math.floor(random()*camps.length)];
  const flip=random()>.5;
  return Array.from({length:campSize},(_,id)=>{
    const position=flip?campSize-campColumns*(1+Math.floor(id/campColumns))+id%campColumns:id;
    if(id===campStart)return 'ember';
    if(id===campGoal)return 'brazier';
    if(rocks.includes(position))return 'stone';
    return branches.includes(position)?'kindling':'ground';
  });
}

export function campCanMove(camp,id){
  const from=camp.path.at(-1);
  return Number.isInteger(id)&&id>=0&&id<camp.tiles.length&&!camp.ready&&camp.heat>0&&
    camp.tiles[id]!=='stone'&&!camp.path.includes(id)&&
    Math.abs(from%campColumns-id%campColumns)+Math.abs(Math.floor(from/campColumns)-Math.floor(id/campColumns))===1;
}

export function stepCamp(camp,id){
  if(!campCanMove(camp,id))return null;
  const branch=Number(camp.tiles[id]==='kindling');
  return {...camp,path:[...camp.path,id],heat:camp.heat-1+2*branch,kindling:camp.kindling+branch,ready:id===campGoal};
}

export function campProgress(room,seed=room?.layoutSeed){
  // Older journeys keep the warmth already earned with the bellows.
  const old=room?.campTending;
  const legacyHits=Number.isInteger(old?.turns)&&Number.isInteger(old?.hits)?Math.max(0,Math.min(campRounds,old.turns,old.hits)):0;
  let camp={tiles:campTiles(seed),path:[campStart],heat:campHeat,kindling:0,ready:false,legacyHits};
  const trail=Array.isArray(room?.campTrail)?room.campTrail.slice(0,campSize-1):[];
  for(const id of trail){
    const next=stepCamp(camp,id);
    if(!next)break;
    camp=next;
  }
  return camp;
}

export function campWarmth(camp){
  return Math.max(camp.legacyHits,camp.ready?camp.kindling:0);
}

export function campRecovery(maxHp,hits) {
  return Math.ceil(maxHp*(65+10*hits)/100);
}

export function campBenefits(maxHp,hits,choice) {
  return {
    heal:choice==='provision'?Math.ceil(maxHp*(55+5*hits)/100):campRecovery(maxHp,hits),
    dust:choice==='provision'&&hits>0?2+hits:0,
    ward:choice==='rest'||hits>=2
  };
}
