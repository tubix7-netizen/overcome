import {CAMPAIGN} from './campaign.js';
import {claimFieldGear,ensureGear,rollFieldGear} from './equipment.js';
import {grantSpoil,rollSpoil} from './spoils.js';
import {roomRandom} from './pilgrimage-economy.js';
import {grantPotion} from './potions.js';
import {claimRelicChest,drawRelic,hasRelicChest,relics,stockRelicChest} from './treasures.js';

export const chestKeyNames={david:'다윗의 열쇠',shining:'다윗의 빛나는 열쇠'};
export const chestSpawnVersion=2;

// Keep legacy balances spendable. Only newly earned ordinary keys are capped.
const starterKeys=1,davidAwardLimit=5,fullWalletGold=20;
const shiningDropRates={mid:.06,boss:.20};
const legacyGoldKeyCost=10;
const chestTiers={
  1:{name:'봉인 상자',key:'david',cost:1,gold:35,dust:0,potions:{heal:0,ward:0},
    package:['희귀 장비 1개','미보유 유물 또는 40골드','35골드']},
  2:{name:'은빛 상자',key:'david',cost:2,gold:65,dust:1,potions:{heal:0,ward:0},
    package:['영웅 장비 1개','미보유 유물 또는 40골드','65골드 · 정금 1개']},
  3:{name:'보물 상자',key:'david',cost:3,gold:100,dust:3,potions:{heal:0,ward:0},
    package:['영웅 이상 고유 장비 1개','미보유 유물 또는 40골드','100골드 · 정금 3개']},
  4:{name:'금상자',key:'shining',cost:1,gold:180,dust:6,potions:{heal:1,ward:1},
    package:['상급 전설 고유 장비 · 영웅 고유 장비','미보유 유물 또는 40골드','180골드 · 정금 6개','기름병·포도주 부대 각 1개']}
};
const supplyStock={gear:1,gold:30,dust:0,spoils:2,potions:{heal:1}};
const treasurySupplies={gear:2,gold:50,dust:0,spoils:3,potions:{heal:1,ward:1}};

const record=value=>!!value&&typeof value==='object'&&!Array.isArray(value);
const count=(n,max=Number.MAX_SAFE_INTEGER)=>Number.isFinite(n)?Math.min(max,Math.max(0,Math.floor(n))):0;

export function keyWallet(state){
  const keys=state?.chestKeys;
  return {david:keys?count(keys.david):starterKeys,shining:count(keys?.shining)};
}

export function davidKeyCount(wallet){
  const n=wallet.david;
  return n>davidAwardLimit?n+'개 보유':n+'/'+davidAwardLimit;
}

function addKeys(keys,award){
  keys.david=count(keys.david+award.david);
  keys.shining=count(keys.shining+award.shining);
}

// Commit both hits and misses the first time this guardian falls. Reloading,
// abandoning or replaying its area cannot redraw the roll, even at the limit.
function credit(keys,area,kind,shining=0){
  if(!Object.hasOwn(CAMPAIGN,area)||!Object.hasOwn(shiningDropRates,kind))return null;
  const progress=keys.areas[area]??={};
  if(progress[kind])return null;
  progress[kind]=1;
  const david=Number(kind==='boss'&&keys.david<davidAwardLimit);
  if(!david&&!shining&&kind!=='boss')return null;
  const award={david,shining};
  if(kind==='boss'&&!david)award.gold=fullWalletGold;
  addKeys(keys,award);
  return award;
}

function restoreAreaCredit(keys,run){
  // Pre-wallet saves have no record of random master keys. Credit only
  // guaranteed boss clears and mark the completed guardian rolls as spent.
  const cleared=[...(run.clearedChurches||[]),...(run.clearedFinals||[])];
  cleared.forEach((area,index)=>{
    if(index>0)credit(keys,area,'mid');
    credit(keys,area,'boss');
  });
  for(const room of run.map?.rooms||[]){
    if(room.cleared)credit(keys,run.church,room.kind);
  }
}

export function normalizeChestKeys(state){
  const saved=state.chestKeys,run=state.run;
  const keys=state.chestKeys={...keyWallet(state),areas:{}};
  if(saved===undefined)restoreAreaCredit(keys,run);
  if(record(saved?.areas)){
    for(const area of Object.keys(CAMPAIGN)){
      if(!Object.hasOwn(saved.areas,area)||!record(saved.areas[area]))continue;
      const progress=Object.fromEntries(Object.keys(shiningDropRates).map(kind=>[kind,count(saved.areas[area][kind],1)])
        .filter(([,n])=>n>0));
      if(Object.keys(progress).length)keys.areas[area]=progress;
    }
  }
  if(run.map){
    const spent=run.map.chestKeySpend;
    // An older active map can include a ten-key gold purchase alongside new one-key purchases.
    if(record(spent))run.map.chestKeySpend={david:count(spent.david,run.map.rooms.length*3),
      shining:count(spent.shining,run.map.rooms.length+legacyGoldKeyCost)};
    else delete run.map.chestKeySpend;
    // Keep a previously generated map's supply chests in place. A new
    // map receives the new rates when the pilgrim next enters a region.
    const oldChestLayout=![1,chestSpawnVersion].includes(run.map.chestSpawnVersion);
    if(oldChestLayout)run.map.chestSpawnVersion=1;
    for(const room of run.map.rooms){
      delete room.keyAward;
      if(room.kind!=='boss'||room.davidGoldChestOpened!==true)delete room.davidGoldChestOpened;
      if(room.cleared&&oldChestLayout&&(room.kind==='boss'||room.kind==='treasure'||
        hasRelicChest(room)||room.relicChestOpened===true))room.legacyChest=true;
      else if(!room.cleared||room.legacyChest!==true)delete room.legacyChest;
      if(!room.cleared||room.supplyChestOpened!==true)delete room.supplyChestOpened;
    }
  }
  return keys;
}

const editableKeys=state=>state.chestKeys??normalizeChestKeys(state);

export function grantCombatChestKeys(state,room){
  delete room.keyAward;
  const {church,map}=state.run;
  if(!Object.hasOwn(shiningDropRates,room.kind))return null;
  const chance=shiningDropRates[room.kind];
  const shining=roomRandom(room.layoutSeed??map?.seed,'shining key award '+room.id)()<chance?1:0;
  const keys=editableKeys(state),award=credit(keys,church,room.kind,shining);
  if(!award)return null;
  // Only a live clear pays overflow gold. Rebuilding old credit during
  // migration must not pay for rooms cleared in a previous release.
  if(award.gold)state.run.gold=count(state.run.gold)+award.gold;
  // Retreat undoes chest purchases but keeps boss keys. If the new key
  // filled a slot freed by a purchase, count it towards that refund once.
  const spent=map?.chestKeySpend;
  if(award.david&&spent?.david>0&&keys.david+spent.david>davidAwardLimit)spent.david--;
  room.keyAward=award;
  return award;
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

// Use a separate room roll so revisiting, loading, and opening the map share an outcome.
export function chestSpawnIn(run,room){
  if(!room)return null;
  if(room.legacyChest===true){
    if(room.kind==='treasure'||hasRelicChest(room)||room.relicChestOpened===true)return 'regular';
    if(room.kind==='boss')return 'gold';
  }
  if(room.surveyedCache&&room.kind==='normal')return 'regular';
  const roll=roomRandom(room.layoutSeed??run.map?.seed,'chest presence '+room.id)();
  if(room.kind==='treasure')return roll<.24?'regular':'supply';
  if(room.kind==='boss')return roll<.14?'gold':roll<.27?'regular':null;
  const original=run.map?.chestSpawnVersion===1;
  if(room.kind==='elite')return roll<.10?'regular':roll<(original?.36:.22)?'supply':null;
  if(room.kind==='mid')return roll<.12?'regular':roll<(original?.40:.26)?'supply':null;
  if(room.kind!=='normal')return null;
  if(room.hiddenCache)return roll<.40?'regular':'supply';
  return roll<(original?.32:.12)?'supply':null;
}

const supplyReward=room=>room.kind==='treasure'?treasurySupplies:supplyStock;
const treasuryGoldBonus=(run,room)=>room.kind==='treasure'&&run.items?.includes('pearl')?20:0;
function supplyOffer(run,room){
  if(room.supplyChestOpened===true)return null;
  const {gear,gold,potions,spoils}=supplyReward(room);
  const items=[`일반 장비 ${gear}개`,`전리품 ${spoils}점`,`${gold}골드`,'기름병 1개'];
  if(potions.ward)items.push('포도주 부대 1개');
  if(treasuryGoldBonus(run,room))items.push('값진 진주 · 20골드 추가');
  return {id:'supply',tier:0,name:'보급 상자',key:null,cost:0,affordable:true,payments:[],package:items};
}

export function chestOffer(state,room,id='regular'){
  if(!room?.cleared)return null;
  if(room.kind==='treasure'&&!room.offeringAvailable)return null;
  const legacyGold=id==='gold'&&room.legacyChest===true&&room.kind==='boss';
  if(!legacyGold&&chestSpawnIn(state.run,room)!==id)return null;
  if(id==='supply')return supplyOffer(state.run,room);
  let tier;
  if(id==='gold'){
    if(room.kind!=='boss'||room.davidGoldChestOpened===true)return null;
    tier=4;
  }else if(id==='regular'){
    if(room.relicChestOpened===true)return null;
    tier=['boss','treasure'].includes(room.kind)?3:['elite','mid'].includes(room.kind)?2:1;
  }else return null;
  const {name,key,cost,package:rewards}=chestTiers[tier],wallet=keyWallet(state);
  const payment=(currency,price)=>({key:currency,cost:price,owned:wallet[currency],affordable:wallet[currency]>=price});
  const payments=[payment(key,cost)];
  if(key==='david')payments.push(payment('shining',1));
  const preview=[...rewards];
  if(treasuryGoldBonus(state.run,room))preview.push('값진 진주 · 20골드 추가');
  return {id,tier,name,key,cost,owned:wallet[key],affordable:payments.some(option=>option.affordable),payments,package:preview};
}

export function roomChestOffers(state,room){
  return ['supply','regular','gold'].map(id=>chestOffer(state,room,id)).filter(Boolean);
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
    const legendChance=Math.min(.25,.13+.008*(run.tribulation||0));
    return [{quality:random()<legendChance?'legend':'epic',greater:random()<.25,uniqueChance:1}];
  }
  return [{quality:tier===2?'epic':'rare'}];
}

export function openKeyChest(state,room,id='regular',key){
  const {run}=state;
  if(!['map','reward'].includes(run.phase)||!run.map?.rooms.some(q=>q===room&&q.id===run.map.current))return null;
  const offer=chestOffer(state,room,id);
  if(!offer?.affordable)return null;
  const selected=key===undefined?offer.key:key;
  const payment=offer.payments.find(option=>option.key===selected);
  if(offer.payments.length?!payment?.affordable:selected!==null)return null;

  ensureGear(state);
  const random=roomRandom(room.layoutSeed??run.map.seed,'key chest '+offer.tier);
  const supply=id==='supply',reward=supply?supplyReward(room):chestTiers[offer.tier];
  const rolls=supply?Array.from({length:reward.gear},()=>({quality:'common'})):chestGearRolls(offer.tier,run,random);
  const gear=rolls.map(options=>claimFieldGear(state,rollFieldGear(state,random,options)));
  const pearlBonus=treasuryGoldBonus(run,room);
  const relic=supply?null:claimChestRelic(run,id==='gold'?{}:room,random);
  const gold=reward.gold+pearlBonus;
  run.gold+=gold;
  if(reward.dust)run.goldDust=count(run.goldDust)+reward.dust;
  const spoils=[];
  for(let i=0;i<(reward.spoils||0);i++){
    const id=rollSpoil(random,1);
    if(grantSpoil(run,id))spoils.push(id);
  }
  for(const [potion,quantity] of Object.entries(reward.potions)){
    for(let i=0;i<quantity;i++)grantPotion(run,potion);
  }
  if(id==='gold')room.davidGoldChestOpened=true;
  if(supply)room.supplyChestOpened=true;
  if(room.kind==='treasure'){
    room.gearClaimed=true;
    room.offeringAvailable=false;
  }
  if(payment){
    const keys=editableKeys(state),spent=run.map.chestKeySpend??={david:0,shining:0};
    keys[payment.key]-=payment.cost;
    spent[payment.key]+=payment.cost;
  }
  return {offer,payment:payment??null,item:gear[0],gear,gold:gold+(relic?.gold||0),relic:relic?.id??null,dust:reward.dust,spoils,potions:{...reward.potions}};
}
