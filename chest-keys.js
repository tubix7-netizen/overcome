import {CAMPAIGN,CHURCH_IDS} from './campaign.js';
import {claimFieldGear,ensureGear,rollFieldGear} from './equipment.js';
import {roomRandom} from './pilgrimage-economy.js';
import {grantPotion} from './potions.js';
import {claimRelicChest,drawRelic,hasRelicChest,relics,stockRelicChest} from './treasures.js';

export const chestKeyNames={david:'다윗의 열쇠',shining:'다윗의 빛나는 열쇠'};

const starterKeys=3;
const keyRates={
  normal:{david:1,shining:0},elite:{david:2,shining:1},mid:{david:2,shining:1},
  boss:{david:3,shining:3},antipasTrial:{david:2,shining:0},blessing:{david:0,shining:1}
};
const chestTiers={
  1:{name:'봉인 상자',key:'david',cost:1,gold:35,dust:0,potions:{heal:0,ward:0},
    package:['희귀 장비 1개','미보유 유물 또는 40골드','35골드']},
  2:{name:'은빛 상자',key:'david',cost:2,gold:65,dust:1,potions:{heal:0,ward:0},
    package:['영웅 장비 1개','미보유 유물 또는 40골드','65골드 · 정금 1개']},
  3:{name:'보물 상자',key:'david',cost:3,gold:100,dust:3,potions:{heal:0,ward:0},
    package:['영웅 이상 고유 장비 1개','미보유 유물 또는 40골드','100골드 · 정금 3개']},
  4:{name:'금상자',key:'shining',cost:10,gold:180,dust:6,potions:{heal:1,ward:1},
    package:['상급 전설 고유 장비 · 영웅 고유 장비','미보유 유물 또는 40골드','180골드 · 정금 6개','기름병·포도주 부대 각 1개']}
};

const record=value=>!!value&&typeof value==='object'&&!Array.isArray(value);
const count=(n,max=Number.MAX_SAFE_INTEGER)=>Number.isFinite(n)?Math.min(max,Math.max(0,Math.floor(n))):0;
const normalRoomCount=map=>map.rooms.filter(room=>room.kind==='normal'&&room.cleared).length;

export function keyWallet(state){
  const keys=state?.chestKeys;
  return {david:keys?count(keys.david):starterKeys,shining:count(keys?.shining)};
}

function addKeys(keys,award){
  keys.david=count(keys.david+award.david);
  keys.shining=count(keys.shining+award.shining);
}

// Normal-room awards use the most cleared in one visit per area. Rotating a
// map seed or restoring a combat checkpoint cannot create another allowance.
function credit(keys,area,kind,total=1){
  if(!Object.hasOwn(CAMPAIGN,area)||!Object.hasOwn(keyRates,kind))return null;
  const progress=keys.areas[area]??={};
  const gained=total-(progress[kind]||0);
  if(gained<=0)return null;
  progress[kind]=total;
  const rates=keyRates[kind],award={david:rates.david*gained,shining:rates.shining*gained};
  addKeys(keys,award);
  return award;
}

function restoreAreaCredit(keys,run){
  // A pre-key save already earned its past milestones. Current rooms are
  // known exactly. Past areas have only their guaranteed fights recorded.
  const cleared=[...(run.clearedChurches||[]),...(run.clearedFinals||[])];
  cleared.forEach((area,index)=>{
    credit(keys,area,'elite');
    if(index>0)credit(keys,area,'mid');
    credit(keys,area,'boss');
    if(CHURCH_IDS.includes(area))credit(keys,area,'blessing');
  });
  if(run.map){
    credit(keys,run.church,'normal',normalRoomCount(run.map));
    for(const room of run.map.rooms){
      if(room.cleared&&room.kind!=='normal')credit(keys,run.church,room.kind);
    }
  }
}

export function normalizeChestKeys(state){
  const saved=state.chestKeys,run=state.run;
  const keys=state.chestKeys={...keyWallet(state),areas:{}};
  if(saved===undefined)restoreAreaCredit(keys,run);
  if(record(saved?.areas)){
    for(const area of Object.keys(CAMPAIGN)){
      if(!Object.hasOwn(saved.areas,area)||!record(saved.areas[area]))continue;
      const progress=Object.fromEntries(Object.keys(keyRates).map(kind=>[kind,count(saved.areas[area][kind],kind==='normal'?16:1)])
        .filter(([,n])=>n>0));
      if(Object.keys(progress).length)keys.areas[area]=progress;
    }
  }
  if(run.map){
    const spent=run.map.chestKeySpend;
    if(record(spent))run.map.chestKeySpend={david:count(spent.david,run.map.rooms.length*3),shining:count(spent.shining,chestTiers[4].cost)};
    else delete run.map.chestKeySpend;
    for(const room of run.map.rooms){
      delete room.keyAward;
      if(room.kind!=='boss'||room.davidGoldChestOpened!==true)delete room.davidGoldChestOpened;
    }
  }
  return keys;
}

const editableKeys=state=>state.chestKeys??normalizeChestKeys(state);

export function grantCombatChestKeys(state,room){
  delete room.keyAward;
  const {church,map}=state.run;
  const total=room.kind==='normal'?normalRoomCount(map):1;
  const award=credit(editableKeys(state),church,room.kind,total);
  if(award)room.keyAward=award;
  return award;
}

export function grantBlessingChestKeys(state,area){
  return credit(editableKeys(state),area,'blessing');
}

export function refundChurchChestKeys(state){
  const map=state.run.map,spent=map?.chestKeySpend;
  if(!spent)return;
  addKeys(editableKeys(state),{david:count(spent.david),shining:count(spent.shining)});
  delete map.chestKeySpend;
}

export function renewChestKeyMilestones(state){
  editableKeys(state).areas={};
}

export function chestOffer(state,room,id='regular'){
  if(!room?.cleared)return null;
  let tier;
  if(id==='gold'){
    if(room.kind!=='boss'||room.davidGoldChestOpened===true)return null;
    tier=4;
  }else if(id==='regular'){
    if(room.relicChestOpened===true)return null;
    if(room.kind==='treasure'?!room.offeringAvailable:!hasRelicChest(room))return null;
    tier=['boss','treasure'].includes(room.kind)?3:['elite','mid'].includes(room.kind)?2:1;
  }else return null;
  const {name,key,cost,package:rewards}=chestTiers[tier],owned=keyWallet(state)[key];
  const preview=[...rewards];
  if(room.kind==='treasure'&&state.run.items?.includes('pearl'))preview.push('값진 진주 · 20골드 추가');
  return {id,tier,name,key,cost,owned,affordable:owned>=cost,package:preview};
}

export function roomChestOffers(state,room){
  return ['regular','gold'].map(id=>chestOffer(state,room,id)).filter(Boolean);
}

function claimChestRelic(run,chest,random){
  const carried=Array.isArray(run.items)?run.items:[];
  const stocked=[chest.relicDrop,...(Array.isArray(chest.relicChoices)?chest.relicChoices:[])];
  if(!stocked.some(id=>Object.hasOwn(relics,id)&&!carried.includes(id))){
    const replacement=drawRelic(carried,random);
    if(replacement)chest.relicDrop=replacement;
  }
  stockRelicChest(run,chest,random);
  return claimRelicChest(run,chest);
}

function chestGearRolls(tier,run,random){
  if(tier===4)return [{quality:'legend',greater:true,uniqueChance:1},{quality:'epic',uniqueChance:1}];
  if(tier===3){
    const legendChance=Math.min(.45,.26+.014*(run.tribulation||0));
    return [{quality:random()<legendChance?'legend':'epic',greater:random()<.25,uniqueChance:1}];
  }
  return [{quality:tier===2?'epic':'rare'}];
}

export function openKeyChest(state,room,id='regular'){
  const {run}=state;
  if(!['map','reward'].includes(run.phase)||!run.map?.rooms.some(q=>q===room&&q.id===run.map.current))return null;
  const offer=chestOffer(state,room,id);
  if(!offer?.affordable)return null;

  ensureGear(state);
  const random=roomRandom(room.layoutSeed??run.map.seed,'key chest '+offer.tier);
  const gear=chestGearRolls(offer.tier,run,random).map(options=>claimFieldGear(state,rollFieldGear(state,random,options)));
  const reward=chestTiers[offer.tier];
  const pearlBonus=room.kind==='treasure'&&run.items?.includes('pearl')?20:0;
  const relic=claimChestRelic(run,id==='gold'?{}:room,random);
  const gold=reward.gold+pearlBonus;
  run.gold+=gold;
  if(reward.dust)run.goldDust=count(run.goldDust)+reward.dust;
  for(const [potion,quantity] of Object.entries(reward.potions)){
    for(let i=0;i<quantity;i++)grantPotion(run,potion);
  }
  if(id==='gold')room.davidGoldChestOpened=true;
  if(id==='regular'&&room.kind==='treasure'){
    room.gearClaimed=true;
    room.offeringAvailable=false;
  }
  const keys=editableKeys(state),spent=run.map.chestKeySpend??={david:0,shining:0};
  keys[offer.key]-=offer.cost;
  spent[offer.key]+=offer.cost;
  return {offer,item:gear[0],gear,gold:gold+(relic?.gold||0),relic:relic?.id??null,dust:reward.dust,potions:{...reward.potions}};
}
