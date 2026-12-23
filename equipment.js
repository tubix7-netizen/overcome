import {masteryWorth} from './mastery.js';
import {churchRank,enemyGuard,forgeStats} from './church-balance.js';
import {horseNames,pilgrimBuild,weaponLabels} from './campaign.js';
import {legends,stockRelicChest,claimRelicChest} from './treasures.js';
import {grantPotion,potionDescription,potions} from './potions.js';
import {equipmentLore,familyLore,setLore,sourceNote,supplyLore,trophyFromName,trophyLore} from './item-lore.js';
import {roomRandom} from './pilgrimage-economy.js';
import {lifeStealNote,lifeStealPerSecond,gearFamilies,preferredFamily,familyStats,familyAmount,familyValue,familyFullPieces,fullChargeSeconds,bladeReach,skillCooldownSeconds,maxGearLevel} from './gear-builds.js';
import {baseMana} from './combat-builds.js';
import {gearAppearance} from './gear-appearance.js';
import {gearPower,gearLink,grandRarities} from './gear-powers.js';
import {hasSpells} from './spellbook.js';
import {gearPattern,gearPatterns,mixBonuses,rollGearTitle,uniqueGear,uniqueGearDesign} from './unique-gear.js';
import {chooseBase,chooseSet,gearBase,gearSetOf,gearSets} from './gear-catalog.js';
import {ensureSpoils,sellSpoilStack,spoilEntries} from './spoils.js';
import {cityBlessing,cityGates,foundationBonus,gearSeats,openGates,seatCount} from './foundation.js';
// Equipment belongs to the current journey. The permanent temple progression lives in growth.js.
const slots={weapon:['무기','atk'],helm:['투구','hp'],armor:['갑옷','dr'],belt:['허리띠','crit'],boots:['신발','spd'],shield:['방패','dr']};
export const gearSlotNames=Object.fromEntries(Object.entries(slots).map(([id,[name]])=>[id,name]));
const attributes={atk:['공격력',.03,.07],hp:['최대 생명',10,24],dr:['피해 감소',.03,.06],crit:['치명타 확률',.02,.05],critDmg:['치명타 피해',.1,.22],aspd:['공격속도',.04,.09],spd:['이동속도',.03,.07],cdr:['기술 재사용 감소',.04,.09],ls:['흡혈',.005,.012],gold:['골드 획득',.08,.18],skill:['기술 피해',.08,.16],faith:['믿음의 방패',1,1]};
Object.assign(attributes,{
  frostStrike:['냉각 대상 피해',.10,.20],rushSpeed:['대시 후 2초 공격속도',.11,.25],
  finisher:['모아치기 피해',.08,.18],nova:['폭발 반경',.05,.12],
  manaCapacity:['최대 마나',5,12],manaRegen:['초당 마나 회복',.25,.65],
  poisePower:['보스 경직 누적',.035,.085],evadeSkill:['정확한 회피·반격 후 고유기 피해',.035,.09]
});
// [label, option scale, extra options, sale value, old name word]
// Legends are hard-won and hit hard; Transcendent (hard and above) and Primordial (truth) go further still.
const rarity={common:['일반',1,0,45,'청동'],rare:['희귀',1.15,1,125,'은'],epic:['영웅',1.3,2,320,'수정'],legend:['전설',2.0,4,850,'진주'],set:['세트',1.5,2,680,''],
  transcend:['초월',2.6,4,1650,''],origin:['태초',3.3,5,2800,'']};
export {grandRarities};
export const isGrand=rar=>grandRarities.includes(rar);
const setPieces=gearSets.armorOfGod.pieces;
// Merchants ask many times what they pay: gear is earned from spoils, not handed out.
const shopPrices={common:140,rare:380,epic:950,set:2000,legend:2400,transcend:4800,origin:8000};
const upgradeGrade={common:1,rare:1.5,epic:2.2,set:3,legend:3,transcend:4,origin:5};
// Weapons are the rarest slot to find.
const slotWeights={weapon:.25,helm:1,armor:1,belt:1,boots:1,shield:1};
const uniqueWeaponTitles={lampblade:'꺼지지 않는 등불',splitEdge:'갈라진 빛'};
const checkedRuns = new WeakMap();
// Which record a journey belongs to: foundation stones outlive the journey.
const recordOf = new WeakMap();
const integer=n=>Number.isFinite(Number(n))?Math.max(0,Math.floor(Number(n))):0;
const gearLevel=i=>Math.min(maxGearLevel,integer(i.level));
const choose=(a,r)=>a[Math.min(a.length-1,Math.floor(r()*a.length))];
function dropDepth(run){
  const rank=churchRank(run);
  return rank<(run.clearedChurches?.length||0)?rank:rank+(run.clearedFinals?.length||0);
}
const greaterBonus=1.5;
const buybackLimit=8;
const sealedSlots=['weapon','armor','helm'],sealedCost=320;
const runWeapon=run=>Object.hasOwn(weaponLabels,run.weapon)?run.weapon:'sword';
function tuneWeapon(item,run,design=uniqueGearDesign(item)){
  if(item.slot!=='weapon'||!design?.shape)return false;
  item.motifWeapon=runWeapon(run);
  item.name=design.name+' · '+weaponLabels[item.motifWeapon];
  return true;
}
function weaponCategory(item,run){
  if(Object.hasOwn(weaponLabels,item.motifWeapon))return item.motifWeapon;
  if(item.rar==='set'||item.trophy==='sin'||item.name===trophyLore.sin[0]||trophyFromName(item.name)==='sin'||uniqueGearDesign(item))return 'sword';
  const named=Object.keys(weaponLabels).find(weapon=>[weaponLabels[weapon],equipmentLore.weapon[weapon][0]].some(label=>
    item.name===label||item.name.endsWith(' '+label)));
  if(named)return named;
  if(item.name.endsWith(' 지팡이'))return 'wand';
  if(item.name.endsWith(' 칼'))return 'sword';
  return runWeapon(run);
}
function canEquip(run,item){
  return item.slot!=='weapon'||!Object.hasOwn(horseNames,run.weapon)||weaponCategory(item,run)===run.weapon;
}
function chooseSlot(available,r){
  const weights=available.map(slot=>slotWeights[slot]??1);
  let roll=r()*weights.reduce((a,b)=>a+b,0);
  for(let i=0;i<available.length;i++){roll-=weights[i];if(roll<0)return available[i];}
  return available.at(-1);
}
function namedGear(item,name,variant){
  const weapon=item.motifWeapon;
  return item.slot==='weapon'&&weapon!=='sword'&&Object.hasOwn(weaponLabels,weapon)?variant+' · '+weaponLabels[weapon]:name;
}
// Cumulative odds are expressed from the rarest result upward.
// A find in combat is at least rare. Named boss trophies have their own
// additional roll and pity counter in loot.js.
const gearOdds={
  field:[.0025,.015,.09,1],
  // A marked door promises a matching family. Sets have no family.
  marked:[0,.008,.055,1],
  elite:[.0003,.008,.055,1],
  mid:[.0035,.016,.09,1],
  boss:[.0025,.0030,.13,1],
  treasure:[.0006,.0008,.012,.10],
  // A 320-gold bundle is a targeted purchase. Keep set pieces possible.
  sealed:[.001,.01,.10,.42],
  vendor:[.0002,.00025,.005,.06],
  hunt:[0,.0025,.028,.18],
  // A sheaf comes often, so most of them are plain. gleaning.js sets the
  // floor of every third and sixth one.
  sheaf:[.0008,.0055,.055,.46]
};
const lootMultiplier=tribulation=>1+Math.min(1.2,.15*integer(tribulation));
export function gearQuality(source,roll,tribulation=0){
  const odds=gearOdds[source]||gearOdds.field;
  // Each tribulation tier makes rare results noticeably likelier (up to 2.2x), so harder vows pay in loot.
  const rollAtDifficulty=roll/lootMultiplier(tribulation);
  return ['set','legend','epic','rare'].find((quality,index)=>rollAtDifficulty<odds[index])||'common';
}
function itemId(run){return 'gear-'+(++run.gearSerial);}
function rollAffix(k,scale,random){
  const [,low,high]=attributes[k],roll=random(),tier=Math.min(3,1+Math.floor(roll*3));
  const round=value=>['hp','manaCapacity'].includes(k)?Math.round(value):Number(value.toFixed(4));
  return {k,tier,v:round((low+roll*(high-low))*scale),
    low:round((low+(tier-1)*(high-low)/3)*scale),high:round((low+tier*(high-low)/3)*scale)};
}
function rollFamily(weapon,random){
  const preferred=preferredFamily(weapon);
  return random()<.5?preferred:choose(Object.keys(gearFamilies).filter(id=>id!==preferred),random);
}
function makeItem(run,r,quality,familyId,availableSlots=Object.keys(slots),greater=false,wantedSet){
  const depth=dropDepth(run);
  const roll=r();const tier=quality||(roll<.52?'common':roll<.83?'rare':roll<.98?'epic':'legend');
  const mul=1+depth*.08;
  const setId=tier!=='set'?null:Object.hasOwn(gearSets,wantedSet)&&availableSlots.some(slot=>Object.hasOwn(gearSets[wantedSet].pieces,slot))?wantedSet:chooseSet(availableSlots,r);
  const slot=setId?chooseSlot(availableSlots.filter(id=>Object.hasOwn(gearSets[setId].pieces,id)),r):chooseSlot(availableSlots,r);
  const item={slot,rar:tier,id:itemId(run),name:'',level:0,aff:[]};
  if(slot==='weapon')item.motifWeapon=runWeapon(run);
  if(tier==='set'){
    item.set=setId;
    item.name=setPieceName(item);
    item.aff=Object.entries(gearSets[setId].pieces[slot][1]).map(([k,v])=>({k,v:roundAffix(k,k==='faith'?v:v*mul)}));
  }else{
    item.family=familyId||rollFamily(run.weapon,r);
    const family=gearFamilies[item.family];
    const base=chooseBase(slot,item.motifWeapon,depth,r);
    if(base)item.base=base.id;
    const keys=[slot==='weapon'?family.primary:slots[slot][1]];
    if(slot==='armor')keys.push('hp');
    for(let i=0;i<rarity[tier][2];i++){
      const pool=family.pool.filter(k=>!keys.includes(k));
      // Grand pieces outgrow their family's list and reach for any option.
      keys.push(choose(pool.length?pool:Object.keys(attributes).filter(k=>k!=='faith'&&!keys.includes(k)),r));
    }
    const scale=rarity[tier][1]*mul;
    item.aff=keys.map(k=>rollAffix(k,scale,r));
    // The base's own option sits after the rolled ones so the forge keeps raising the primary.
    if(base)for(const [k,v] of Object.entries(base.implicit))item.aff.push({k,v:roundAffix(k,v*mul),implicit:true});
    // Transcendent pieces always carry one ✦ option, Primordial pieces two.
    const marks=Math.max(greater&&tier!=='common'?1:0,tier==='transcend'?1:tier==='origin'?2:0);
    const rolled=item.aff.map((a,index)=>index).filter(index=>!item.aff[index].implicit);
    for(let n=0;n<marks&&rolled.length;n++){
      const index=rolled.splice(Math.floor(r()*rolled.length),1)[0];
      const factor=attributes[item.aff[index].k][2]*scale*greaterBonus;
      const k=item.aff[index].k;
      item.aff[index]={k,v:['hp','manaCapacity'].includes(k)?Math.round(factor):Number(factor.toFixed(4)),greater:true};
    }
    if(isGrand(tier)){
      const extracted=(run.extracted||[]).filter(id=>Object.hasOwn(legends,id));
      const powers=[...new Set([...family.legends,...extracted])];
      item.legend=choose(powers,r);
      item.name=grandName(item);
      // A Primordial piece holds a second legend power.
      if(tier==='origin'){
        const second=powers.filter(id=>id!==item.legend);
        if(second.length)item.imprint=choose(second,r);
      }
    }else item.name=rollGearTitle(item,baseName(item),run.inventory,r);
  }
  return item;
}
function gearMotif(item){
  return item.slot==='weapon'?(equipmentLore.weapon[item.motifWeapon]||equipmentLore.weapon.sword):equipmentLore[item.slot];
}
function grandName(item){
  const base=legends[item.legend][0]+' · '+(gearBase(item)?.name||slots[item.slot][0]);
  return item.rar==='transcend'?'초월한 '+base:item.rar==='origin'?'태초의 '+base:base;
}
function roundAffix(k,value){return ['hp','manaCapacity','faith'].includes(k)?Math.round(value):Number(value.toFixed(4));}
function baseName(item){return gearBase(item)?.name||gearMotif(item)[0];}
function setPieceName(item){
  const id=gearSetOf(item),set=gearSets[id],piece=set?.pieces[item.slot];
  return piece?namedGear(item,piece[0],set.name):namedGear(item,setPieces[item.slot][0],'전신갑주');
}
const retiredGearName=/솔로몬|solomon|^(?:생명나무(?:의)? 과실|생명의 면류관|둘째 사망을 이기는 복|감추었던 만나|흰 돌|질그릇.*철장|철장|새벽\s*별|흰 옷|생명책 녹명|성전의 기둥|하나님의 인|보좌에 함께 앉음)(?=$|[\s·•・])/i;
function replacementGearName(item){
  const legend=Object.hasOwn(legends,item.legend)?legends[item.legend]:null;
  if(legend&&Object.hasOwn(gearSlotNames,item.slot))return isGrand(item.rar)?grandName(item):legend[0]+' · '+gearSlotNames[item.slot];
  if(item.rar==='set'&&Object.hasOwn(setPieces,item.slot))return setPieceName(item);
  const motif=baseName(item)||'순례자의 장비',family=gearFamilies[item.family];
  return family?family.name+' · '+motif:motif;
}
export function recordGearName(item){
  const trophy=trophyFromName(item.name);
  if(trophy)return trophyLore[trophy][0];
  return retiredGearName.test(item.name)?replacementGearName(item):item.name;
}
function restoreGearLore(item,run){
  if(item.slot==='weapon')item.motifWeapon=weaponCategory(item,run);
  const unique=uniqueGearDesign(item);
  if(unique){
    if(!tuneWeapon(item,run,unique))item.name=namedGear(item,unique.name,uniqueWeaponTitles[item.unique]);
    item.family=unique.family;
    delete item.trophy;delete item.legend;
    return;
  }
  delete item.unique;
  const trophy=Object.hasOwn(trophyLore,item.trophy)?item.trophy:
    item.slot==='weapon'&&item.name===trophyLore.sin[0]?'sin':trophyFromName(item.name);
  if(trophy){
    item.trophy=trophy;item.name=namedGear(item,trophyLore[trophy][0],'요나단의 유산');
    if(item.rar==='transcend'||item.rar==='origin')item.name=(item.rar==='origin'?'태초의 ':'초월한 ')+item.name;
    return;
  }
  delete item.trophy;
  const family=gearFamilies[item.family];
  const namedSetWeapon=item.slot==='weapon'&&item.rar==='set'&&item.name===setPieces.weapon[0];
  if(namedSetWeapon||retiredGearName.test(item.name)||item.legend&&legends[item.legend]&&isGrand(item.rar)&&item.name.endsWith(' · '+gearSlotNames[item.slot]))item.name=replacementGearName(item);
  else if(family&&(item.name.startsWith(family.name+'의 '+rarity[item.rar][4]+' ')||item.name.startsWith(family.name+' · ')))item.name=family.name+' · '+baseName(item);
}
export function validGearItem(i){return i && typeof i.id==='string' && typeof i.name==='string' && Object.hasOwn(slots,i.slot) && Object.hasOwn(rarity,i.rar) && Array.isArray(i.aff) && i.aff.every(a=>a&&Object.hasOwn(attributes,a.k)&&Number.isFinite(a.v)&&a.v>=0);}
// Old ranks paid for a 20% increase to every roll. Freeze that credit when
// the next rank is bought. New ranks improve the primary and the family trait.
const forgeSteps={atk:.05,hp:4,dr:.01,crit:.01,critDmg:.04,aspd:.02,spd:.015,cdr:.012,
  ls:.002,gold:.035,skill:.025,frostStrike:.035,rushSpeed:.035,finisher:.035,nova:.025,
  manaCapacity:2,manaRegen:.16,poisePower:.018,evadeSkill:.018};
function affixValue(item,index,base=item.aff[index].v){
  const {k}=item.aff[index];
  if(k==='faith')return base;
  const level=gearLevel(item),old=Math.min(level,integer(item.temperedFrom??level));
  const primary=item.aff.findIndex(a=>a.k!=='faith');
  return base*(1+.2*old)+(index===primary?(level-old)*forgeSteps[k]:0);
}
export function wornItems(run){return run.inventory.filter(i=>run.equipment[i.slot]===i.id);}
function statSum(run,worn=wornItems(run)){
  const record=recordOf.get(run),seats=record?seatCount(worn):0;
  const sum=foundationBonus(record,seats),setCounts={},powers={};
  for(const i of worn){
    const power=gearPower(i);
    if(power)powers[i.slot]=power;
    const id=gearSetOf(i);
    if(id)setCounts[id]=(setCounts[id]||0)+1;
    i.aff.forEach((a,index)=>{sum[a.k]=(sum[a.k]||0)+affixValue(i,index)});
  }
  const set=setCounts.armorOfGod||0;
  for(const [id,count] of Object.entries(setCounts)){
    for(const bonus of gearSets[id].bonuses){
      if(count<bonus.pieces||!bonus.stats)continue;
      for(const [k,v] of Object.entries(bonus.stats))sum[k]=(sum[k]||0)+v;
    }
  }
  const families=familyStats(worn);
  const mixCount=Object.values(families.familyCounts).filter(Boolean).length;
  const [vitality,mobility]=mixBonuses;
  const mixedVitality=mixCount>=vitality.families, mixedMobility=mixCount>=mobility.families;
  const health=Math.round(((sum.hp||0)+(set>=2?25:0)+(mixedVitality?vitality.hp:0))*(set>=6?1.15:1));
  const forge=forgeStats(worn,Math.min(.68,(sum.dr||0)+(set>=4?.1:0)));
  return {...families,...forge,mixCount,powers,seats,gates:record?openGates(record,seats):null,uniquePowers:worn.filter(uniqueGearDesign).map(i=>i.unique),
    gearPatterns:worn.filter(gearPattern).map(i=>i.pattern),
    manaCapacity:Math.round((sum.manaCapacity||0)+(mixedVitality?vitality.mana:0)),
    manaRegen:Math.min(6,families.manaRegen+(sum.manaRegen||0)),
    poisePower:Math.min(.9,families.poisePower+(sum.poisePower||0)),evadeSkill:Math.min(.75,families.evadeSkill+(sum.evadeSkill||0)),
    frostStrike:sum.frostStrike||0,rushSpeed:sum.rushSpeed||0,finisher:sum.finisher||0,nova:sum.nova||0,
    legendPowers:[...new Set(worn.flatMap(i=>[i.legend,i.imprint]).filter(id=>Object.hasOwn(legends,id)))],
    attackBonus:forge.forgeAttack+Math.round(20*((sum.atk||0)+(set>=4?.1:0)+(set>=6?.15:0))),maxHpBonus:health,
    speedBonus:(sum.spd||0)+(set>=6?.08:0)+(mixedMobility?mobility.speed:0),
    critChance:Math.min(.65,sum.crit||0),critDamage:sum.critDmg||0,
    attackSpeed:(sum.aspd||0)+(set>=6?.15:0)+(mixedMobility?mobility.attackSpeed:0),cooldownReduction:Math.min(.5,sum.cdr||0),
    lifeSteal:sum.ls||0,goldBonus:sum.gold||0,skillDamage:sum.skill||0,faithShield:!!sum.faith,fullArmor:set>=6,setCount:set,setCounts};
}
function reconcileHealth(run){
  const next=statSum(run).maxHpBonus,previous=integer(run.gearHealth);
  if(Number.isFinite(run.maxHp)){run.maxHp=Math.max(1,run.maxHp+next-previous);run.hp=Math.min(run.hp,run.maxHp);}
  run.gearHealth=next;
}
export function ensureGear(state){
  const run=state.run;
  recordOf.set(run,state);
  if(!Array.isArray(run.inventory))run.inventory=[];
  if(!run.equipment||typeof run.equipment!=='object'||Array.isArray(run.equipment))run.equipment={};
  run.gearSerial=integer(run.gearSerial);run.gold=integer(run.gold);run.potions=integer(run.potions);
  ensureSpoils(run);
  const firstCheck=!checkedRuns.has(run);
  if(firstCheck){
    const inventoryIds=new Set();
    run.inventory=run.inventory.filter(item=>{
      if(!validGearItem(item)||inventoryIds.has(item.id))return false;
      inventoryIds.add(item.id);
      return true;
    });
    if(!run.gearVendors||typeof run.gearVendors!=='object'||Array.isArray(run.gearVendors))run.gearVendors={};
    for(const [key,stock] of Object.entries(run.gearVendors)){
      if(!Array.isArray(stock))delete run.gearVendors[key];
      else run.gearVendors[key]=stock.filter(validGearItem);
    }
    const rooms=run.map?.rooms||[];
    for(const room of rooms){
      if(!Array.isArray(room.merchantBuyback)){delete room.merchantBuyback;continue}
      const seen=new Set(run.inventory.map(item=>item.id));
      room.merchantBuyback=room.merchantBuyback.filter(entry=>{
        if(!validGearItem(entry?.item)||seen.has(entry.item.id)||!Number.isSafeInteger(entry.cost)||entry.cost<1)return false;
        seen.add(entry.item.id);return true;
      }).slice(0,buybackLimit);
    }
    const existing=[...run.inventory,...Object.values(run.gearVendors).flat(),...rooms.map(q=>q.lootGear).filter(validGearItem),
      ...rooms.flatMap(q=>q.merchantBuyback?.map(entry=>entry.item)||[]),
      ...rooms.flatMap(q=>Array.isArray(q.fieldLoot)?q.fieldLoot.map(drop=>drop?.gear).filter(validGearItem):[])];
    for(const i of existing){
      i.level=gearLevel(i);
      if(!Object.hasOwn(gearFamilies,i.family))delete i.family;
      const serial=Number(i.id.match(/^gear-(\d+)$/)?.[1]);
      if(Number.isSafeInteger(serial))run.gearSerial=Math.max(run.gearSerial,serial);
    }
    if(!state.legacyGearImported && state.legacySource?.run?.build){
      const b=state.legacySource.run.build;
      // The legacy converter could only clamp against the unequipped cap.
      // Reconcile the saved HP against the restored gear below.
      if(run.hp===run.maxHp&&Number.isFinite(b.hp)&&b.hp>run.maxHp)run.hp=Math.floor(b.hp);
      const byUid=new Map();
      for(const [equipped,items] of [[true,Object.values(b.equip||{})],[false,b.bag||[]]]){
        if(!Array.isArray(items))continue;
        for(const old of items){
          if(!old||!Array.isArray(old.aff))continue;
          let i=old.uid==null?null:byUid.get(String(old.uid));
          if(!i){
            i={id:itemId(run),slot:old.slot,name:old.name,rar:old.rar,aff:old.aff.map(a=>({...a})),level:gearLevel(old)};
            if(!validGearItem(i))continue;
            if(i.slot==='weapon'&&Object.hasOwn(weaponLabels,old.motifWeapon))i.motifWeapon=old.motifWeapon;
            if(Object.hasOwn(legends,old.legend))i.legend=old.legend;
            if(old.uid!=null)byUid.set(String(old.uid),i);
            run.inventory.push(i);existing.push(i);
          }
          if(equipped)run.equipment[i.slot]=i.id;
        }
      }
      // A converted in-progress church has a pre-import retreat checkpoint.
      // Import its own copy too, so retreat restores the original loadout.
      if(run.entryLoadout&&!Array.isArray(run.entryLoadout.inventory)){
        ensureGear({run:run.entryLoadout,legacySource:state.legacySource});
      }
      state.legacyGearImported=true;
    }
    for(const i of existing)if(isGrand(i.rar)&&!uniqueGearDesign(i)&&!Object.hasOwn(legends,i.legend)){
      const ids=Object.keys(legends),hash=[...i.id].reduce((h,c)=>(Math.imul(h,31)+c.charCodeAt(0))>>>0,0);
      i.legend=ids[hash%ids.length];
    }
    for(const item of existing){
      restoreGearLore(item,run);
      if(item.imprint!==undefined&&(!Object.hasOwn(legends,item.imprint)||['legend','transcend','set'].includes(item.rar)))delete item.imprint;
    }
    if(!Array.isArray(run.extracted))delete run.extracted;
    else run.extracted=run.extracted.filter(id=>Object.hasOwn(legends,id));
    run.gearReady=true;
    checkedRuns.set(run,runWeapon(run));
  }else if(checkedRuns.get(run)!==runWeapon(run)){
    // Only the lantern collection changes form. Keep the original class
    // restriction on older gear and preserve forge ranks on promotion.
    for(const item of run.inventory)tuneWeapon(item,run);
    checkedRuns.set(run,runWeapon(run));
  }
  const wornWeapon=run.equipment.weapon&&run.inventory.find(item=>item.slot==='weapon'&&item.id===run.equipment.weapon);
  if(run.equipment.weapon&&(!wornWeapon||!canEquip(run,wornWeapon))){
    delete run.equipment.weapon;
    reconcileHealth(run);
  }else if(firstCheck)reconcileHealth(run);
  return run;
}
export function gearStatsForItems(items){return statSum({},items)}
export function gearStats(state){return statSum(ensureGear(state));}
// Stones may carry life. Settle the run after the wall changes.
export function settleStones(state){reconcileHealth(ensureGear(state));}
// What the pilgrim visibly wears in the field and in the equipment preview.
export function equipmentLook(state){
  const look={};
  const run=ensureGear(state);
  for(const i of wornItems(run)){
    look[i.slot]=gearAppearance(i.slot,run.weapon,i);
  }
  return look;
}
const number=n=>String(Number(n.toFixed(2)));
const percent=n=>number(100*n)+'%';
function affixAmount(key,value){
  if(key==='hp'||key==='manaCapacity')return String(Math.round(value));
  if(key==='atk')return number(value*20);
  if(key==='manaRegen')return number(value)+'/초';
  return percent(value);
}
function affixLines(i){return i.aff.map(({k,tier,low,high,greater,implicit},index)=>{
  if(k==='faith')return '적 탄환 1발 방어 (재사용 4초)';
  const fmt=v=>affixAmount(k,affixValue(i,index,v));
  const range=tier&&Number.isFinite(low)&&Number.isFinite(high)?' 〔'+tier+'등급 '+fmt(low)+'–'+fmt(high)+'〕':'';
  return (greater?'✦ 정금 · ':implicit?'기본 · ':'')+attributes[k][0]+' +'+fmt(i.aff[index].v)+range+(k==='ls'?' · '+lifeStealNote:'');
});}
export function bonusText(bonus){
  if(bonus.text)return bonus.text;
  return Object.entries(bonus.stats).map(([k,v])=>attributes[k][0]+' +'+affixAmount(k,v)).join(' · ');
}
// One line per set: how many pieces are worn and which bonuses are open.
export function setSummaries(stats){
  return Object.entries(gearSets).filter(([id])=>stats.setCounts?.[id]).map(([id,set])=>{
    const count=stats.setCounts[id],total=Object.keys(set.pieces).length;
    return {id,name:set.name,count,total,text:set.name+' '+count+' / '+total+' · '+
      set.bonuses.map(bonus=>bonus.pieces+'부위 '+(count>=bonus.pieces?'✔ ':'')+bonusText(bonus)).join(' · ')};
  });
}
function setLine(run,item){
  const id=gearSetOf(item);
  if(!id)return '';
  const set=gearSets[id],count=wornItems(run).filter(worn=>gearSetOf(worn)===id).length;
  return '세트 · '+set.name+' ('+Object.keys(set.pieces).map(slot=>gearSlotNames[slot]).join('·')+') 착용 '+count+'/'+Object.keys(set.pieces).length+' · '+
    set.bonuses.map(bonus=>bonus.pieces+'부위 '+bonusText(bonus)).join(' · ');
}
function familyLine(item){
  const f=gearFamilies[item.family];
  return f&&f.name+' · '+f.label+' '+familyAmount(f,familyValue(f,gearLevel(item)))+
    ' (합산 한도 '+familyAmount(f,f.cap)+') · 2부위 '+f.technique+' — '+f.effect;
}
function saleValue(i){
  const exceptional=i.aff.filter(a=>a.greater===true).length;
  const premium=uniqueGearDesign(i)||Object.hasOwn(trophyLore,i.trophy) ? .15 : 0;
  return Math.round(rarity[i.rar][3]*(1+.25*gearLevel(i)+.20*exceptional+premium));
}
function shopPrice(run,i){return Math.round(shopPrices[i.rar]*(1+.15*dropDepth(run))/5)*5;}
function present(run,i){
  const lines=affixLines(i),uniquePower=uniqueGearDesign(i)?.effect,power=gearPower(i);
  const pattern=gearPattern(i),patternLine=pattern?'문양 · '+pattern.name+' — '+pattern.effect:'';
  const equippable=canEquip(run,i);
  const setId=gearSetOf(i);
  const reference=uniquePower?null:trophyLore[i.trophy]?.[1]||(setId?gearSets[setId].pieces[i.slot]?.[2]||setLore[i.slot]:legends[i.legend]?.[2]||gearBase(i)?.ref||gearMotif(i)[1]);
  const setText=setLine(run,i);
  const legendLine=legends[i.legend]?legends[i.legend][0]+' · '+legends[i.legend][1]:'';
  const details=[uniquePower,patternLine,...lines,setText,familyLine(i),legends[i.legend]?.[1],
    legends[i.imprint]&&'각인 · '+legends[i.imprint][1]].filter(Boolean).join(' · ');
  return {...i,slotName:gearSlotNames[i.slot],rarity:setId?gearSets[setId].name+' 세트':rarity[i.rar][0],affixLines:lines,greater:i.aff.some(affix=>affix.greater===true),
    setName:setId?gearSets[setId].name:'',setLine:setText,baseName:gearBase(i)?.name||'',
    source:uniquePower?'고유 장비':sourceNote(reference),uniquePower,seats:gearSeats(i),
    inscriptionSource:i.trophy?sourceNote(legends[i.legend]?.[2]):'',
    familySource:sourceNote(familyLore[i.family],true),
    imprintLine:legends[i.imprint]?'각인 · '+legends[i.imprint][0]+' — '+legends[i.imprint][1]:'',
    power,link:gearLink(i,run),legendLine,patternLine,familyLine:familyLine(i),details,description:[power?.line,details].filter(Boolean).join(' · '),
    equipped:run.equipment[i.slot]===i.id,equippable,engraved:!!i.covenant,
    equipRestriction:equippable?'':weaponLabels[weaponCategory(i,run)]+' 계열 전용',saleValue:saleValue(i)};
}
const compareLabels={openingBonus:'빈틈 모아치기·고유기 추가 피해',frostStrike:'냉각 대상 피해 보너스',rushSpeed:'대시 직후 공격속도 보너스',finisher:'모아치기 피해 보너스',nova:'폭발 반경 보너스',attackBonus:'추가 공격력',maxHpBonus:'최대 생명',manaCapacity:'최대 마나',defense:'피해 감소',speedBonus:'이동 속도 보너스',critChance:'치명타 확률',critDamage:'치명타 배율',attackSpeed:'공격 속도 보너스',lifeSteal:'흡혈',goldBonus:'골드 보너스',skillDamage:'기술 피해 보너스',faithShield:'믿음의 방패',setCount:'전신갑주 부위',seats:'기초석 자리'};
const onOff=v=>v?'활성':'없음';
function gearChanges(state,before,after){
  const run=state.run;
  const fruit=run.fruitPower||{},build=pilgrimBuild(state.pilgrim?.gender??run.pilgrimBuild);
  const changes=[];
  function row(key,label,from,to,format,up=to>from,deltaFormat=format){
    const left=format(from),right=format(to);
    if(left===right)return;
    const delta=typeof from==='number'&&typeof to==='number'
      ?(to>from?'+':'−')+deltaFormat(Math.abs(to-from)):'';
    changes.push({key,label,up,before:from,after:to,beforeText:left,afterText:right,deltaText:delta,text:label+' '+left+' → '+right});
  }
  const total=(stats,key)=>{
    const value=stats[key];
    if(key==='maxHpBonus')return Math.max(1,run.maxHp-run.gearHealth+stats[key]);
    if(key==='manaCapacity')return Math.max(1,baseMana()+build.mana+stats[key]);
    if(key==='attackBonus')return (run.attackBonus||0)+build.attack+value;
    if(key==='defense')return Math.min(.85,Math.max(0,value));
    if(key==='speedBonus')return Math.max(0,value+.06*(fruit.goodness||0));
    if(key==='critChance')return Math.min(.8,value+.05*(fruit.gentle||0));
    if(key==='critDamage')return 1.5+value;
    return value;
  };
  function effectRow(key,label,effect,before,after){
    if(before===after)return;
    row(key,label,before,after,onOff);
    const change=changes.at(-1);
    change.effect=true;
    change.text+=' · '+effect;
    return change;
  }
  for(const [id,f] of Object.entries(gearFamilies)){
    if(f.weapons&&!f.weapons.includes(run.weapon))continue;
    const key=f.stat;
    if(id==='scout'){
      const from=fullChargeSeconds(before),to=fullChargeSeconds(after);
      row(key,'3단계 모아치기 준비',from,to,n=>number(n)+'초',to<from);
    }else if(id==='watchman'){
      row(key,'기본 베기 사거리',bladeReach(run.weapon,before),bladeReach(run.weapon,after),n=>number(n)+'m');
    }else row(key,f.label,before[key],after[key],v=>familyAmount(f,v));
    const from=before.familyCounts[id],to=after.familyCounts[id];
    if(from!==to){
      const activated=(!f.techniqueWeapons||f.techniqueWeapons.includes(run.weapon))&&((from>=2)!==(to>=2));
      const fourPieceProgress=!activated&&Math.max(from,to)>=2&&Math.min(from,to)<familyFullPieces;
      row(id,f.name,from,to,n=>fourPieceProgress?n+'/'+familyFullPieces+'부위':
        n+'부위'+(activated?' ('+f.technique+' '+onOff(n>=2)+')':''),to>from,n=>n+'부위');
      if(activated){changes.at(-1).note=f.effect;changes.at(-1).text+=' · '+f.effect}
      const full=effectRow(id+'Full',f.name+' '+familyFullPieces+'부위',f.fullEffect,from>=familyFullPieces,to>=familyFullPieces);
      if(full)full.familyFull=true;
    }
  }
  const rank=churchRank(run);
  const from=enemyGuard(rank,before.forgeLevels),to=enemyGuard(rank,after.forgeLevels);
  row('enemyGuard','적의 피해 감소',from,to,n=>n+'%',to<from,n=>n+'%p');
  for(const [key,label] of Object.entries(compareLabels)){
    const fmt=key==='faithShield'?onOff:['attackBonus','maxHpBonus','manaCapacity','setCount','seats'].includes(key)?number:percent;
    row(key,label,total(before,key),total(after,key),fmt);
  }
  if(before.lifeSteal||after.lifeSteal){
    const rate=stats=>lifeStealPerSecond(total(stats,'maxHpBonus'),stats.lifeSteal);
    row('lifeStealPerSecond','초당 흡혈 한도',rate(before),rate(after),n=>number(n)+' HP');
  }
  if(before.cooldownReduction!==after.cooldownReduction){
    const cd=(stats,index)=>skillCooldownSeconds({...run,aspect:run.aspects?.[run.weapon],
      cooldownReduction:total(stats,'cooldownReduction')+.05*(fruit.love||0)},index);
    const mage=hasSpells(run);
    for(const index of mage?[0,1,2]:[0,1]){
      const from=cd(before,index),to=cd(after,index);
      row('cooldown'+index,(mage?'주문 ':'고유기 ')+(index+1)+' 재사용',from,to,n=>number(n)+'초',to<from);
    }
  }
  for(const [slot,label] of Object.entries(gearSlotNames)){
    const from=before.powers[slot],to=after.powers[slot];
    if(from?.line===to?.line)continue;
    const score=p=>p?p.rank+(p.grand?3:0):0;
    row('power-'+slot,label+' 능력',from,to,p=>p?p.name+' '+p.cooldown+'초':'없음',score(to)>score(from));
    changes.at(-1).effect=true;
    const prior=from&&gearLink(from,run),next=to&&gearLink(to,run);
    const link=next||prior;
    if(link)effectRow('gear-link-'+slot,link.label+' · '+link.name,link.effect,!!prior?.active,!!next?.active);
  }
  for(const [id,[name,effect]] of Object.entries(legends)){
    const had=before.legendPowers.includes(id),has=after.legendPowers.includes(id);
    if(had!==has)row(id,name+' · '+effect,had,has,onOff);
  }
  for(const [id,{name,effect}] of Object.entries(uniqueGear)){
    effectRow(id,name,effect,before.uniquePowers.includes(id),after.uniquePowers.includes(id));
  }
  for(const [id,{name,effect}] of Object.entries(gearPatterns)){
    effectRow('pattern-'+id,'문양 · '+name,effect,before.gearPatterns.includes(id),after.gearPatterns.includes(id));
  }
  for(const {families,label,effect} of mixBonuses){
    effectRow('mix'+families,label,effect,before.mixCount>=families,after.mixCount>=families);
  }
  for(const [side,gate] of Object.entries(cityGates)){
    effectRow('gate-'+side,gate.name+' · '+gate.title,gate.effect,!!before.gates?.[side],!!after.gates?.[side]);
  }
  effectRow('gate-city',cityBlessing.title,cityBlessing.effect,!!before.gates?.city,!!after.gates?.city);
  row('fullArmor','전신갑주 완성 · 피격 시 20% 확률로 방어',before.fullArmor,after.fullArmor,onOff);
  for(const [id,set] of Object.entries(gearSets)){
    if(id==='armorOfGod')continue;
    const from=before.setCounts?.[id]||0,to=after.setCounts?.[id]||0;
    if(from===to)continue;
    row('set-'+id,set.name+' 세트',from,to,n=>n+'/'+Object.keys(set.pieces).length+'부위',to>from,n=>n+'부위');
    for(const bonus of set.bonuses){
      effectRow('set-'+id+'-'+bonus.pieces,set.name+' '+bonus.pieces+'부위',bonusText(bonus),from>=bonus.pieces,to>=bonus.pieces);
    }
  }
  return changes;
}
export function compareGear(state,item,{remove=false}={}){
  const run=ensureGear(state),worn=wornItems(run);
  if(!remove&&!canEquip(run,item))return [];
  const next=worn.filter(i=>i.slot!==item.slot);
  if(!remove)next.push(item);
  return gearChanges(state,statSum(run,worn),statSum(run,next));
}
export function inventoryItems(state){const run=ensureGear(state);return run.inventory.map(i=>present(run,i));}
// Work done at the forge belongs to the hand that paid for it. It follows the
// pilgrim into the next piece of the same slot, and back again. Ranks from
// before the forge was rebuilt are part of the old piece and stay with it.
const oldRanks=item=>Math.min(gearLevel(item),integer(item.temperedFrom??gearLevel(item)));
const newRanks=item=>gearLevel(item)-oldRanks(item);
function carryForge(from,to){
  if(!from||from===to||newRanks(from)<=newRanks(to))return 0;
  const room=maxGearLevel-oldRanks(to),carried=Math.min(room,newRanks(from)),returned=newRanks(to);
  if(carried<=returned)return 0;
  const base=oldRanks(to),kept=oldRanks(from);
  to.temperedFrom=base;to.level=base+carried;
  from.temperedFrom=kept;from.level=kept+returned;
  return carried;
}
// After a promotion the old calling's weapon can no longer be worn, but its
// ranks still wait in the pack.
const forgeSource=(run,item)=>run.inventory.find(i=>i.id===run.equipment[item.slot])||
  run.inventory.filter(i=>i.slot===item.slot&&i!==item&&!canEquip(run,i)).sort((a,b)=>newRanks(b)-newRanks(a))[0];
export function equipItem(state,id){
  const run=ensureGear(state),item=run.inventory.find(i=>i.id===id);if(!item)return false;
  if(!canEquip(run,item))return false;
  if(run.equipment[item.slot]===id)delete run.equipment[item.slot];
  else{carryForge(forgeSource(run,item),item);run.equipment[item.slot]=id}
  reconcileHealth(run);return true;
}
// A quick, honest estimate for the "wear it now" button. It weighs what the
// numbers and awakened powers are worth in an ordinary fight; the bag still
// shows every exact change.
function wearEstimate(run,worn){
  const g=statSum(run,worn),powers=Object.values(g.powers).reduce((n,p)=>n+(p.grand?.09:.04),0)+
    .07*g.legendPowers.length+.09*g.uniquePowers.length+.03*Object.values(g.familyCounts).filter(n=>n>=2).length+
    .04*Object.values(g.setCounts).reduce((n,c)=>n+Math.floor(c/2),0);
  const attack=20+(run.attackBonus||0)+g.attackBonus;
  const offense=attack*(1+g.critChance*(.6+g.critDamage))*(1+g.attackSpeed)*(1+.45*g.skillDamage+.5*g.cooldownReduction+.35*g.finisher+.2*g.rushSpeed+.2*g.frostStrike)*(1+powers)*(1+masteryWorth(run,worn));
  const life=Math.max(1,(run.maxHp||100)-integer(run.gearHealth)+g.maxHpBonus);
  return {offense,guard:life/(1-Math.min(.85,g.defense))*(1+3*g.lifeSteal+.3*g.speedBonus)};
}
const gradeOrder=['common','rare','epic','set','legend','transcend','origin'];
const treasured=item=>isGrand(item.rar)||item.rar==='set'||!!uniqueGearDesign(item)||!!item.covenant||!!item.imprint;
export function gearVerdict(state,item,run=ensureGear(state),worn=wornItems(run)){
  if(!validGearItem(item)||!canEquip(run,item)||worn.some(i=>i.id===item.id))return null;
  const current=worn.find(i=>i.slot===item.slot),next={...item};
  carryForge(current?{...current}:forgeSource(run,item)&&{...forgeSource(run,item)},next);
  const before=wearEstimate(run,worn),after=wearEstimate(run,[...worn.filter(i=>i.slot!==item.slot),next]);
  const offense=after.offense/before.offense-1,guard=after.guard/before.guard-1;
  const cherished=current&&treasured(current)&&gradeOrder.indexOf(item.rar)<gradeOrder.indexOf(current.rar);
  return {offense,guard,current:current||null,score:(1+offense)*Math.pow(1+guard,.6)-1,
    better:!cherished&&offense>-.12&&guard>-.15&&(1+offense)*Math.pow(1+guard,.6)>1.01};
}
// The best new piece for each slot, tried on in turn so two finds never argue
// from the same empty hand.
export function gearUpgrades(state,ids=null){
  const run=ensureGear(state);let worn=wornItems(run);
  const start=wearEstimate(run,worn),picks=[];
  for(const slot of Object.keys(slots)){
    let best=null;
    for(const item of run.inventory){
      if(item.slot!==slot||ids&&!ids.has(item.id))continue;
      const verdict=gearVerdict(state,item,run,worn);
      if(verdict?.better&&(!best||verdict.score>best.score))best={...verdict,item};
    }
    if(!best)continue;
    const next={...best.item};carryForge(best.current?{...best.current}:null,next);
    worn=[...worn.filter(i=>i.slot!==slot),next];picks.push(best);
  }
  const end=wearEstimate(run,worn);
  return {items:picks.map(p=>present(run,p.item)),offense:end.offense/start.offense-1,guard:end.guard/start.guard-1};
}
export function earnLoot(state,roomOrKind,options={}){
  const random=typeof options==='function'?options:(options.random||Math.random);
  const run=ensureGear(state),room=typeof roomOrKind==='object'?roomOrKind:null,kind=room?.kind||roomOrKind;
  // Clearing pays a little coin; the real income is the spoils carried to a merchant.
  const base={normal:12,elite:20,mid:24,boss:30,treasure:15}[kind];
  if(!base||room?.gearClaimed)return {gold:0,item:null};
  const gold=Math.round(base*(1+random()*.4)*(1+statSum(run).goldBonus));
  if(room&&options.deferGold)room.goldDrop=(room.goldDrop||0)+gold;
  else run.gold+=gold;
  let item=null;
  if(!options.skipItem&&(kind==='elite'||kind==='mid'||room?.doorReward==='gear'||kind!=='normal'&&random()<.6)){
    const targeted=kind==='normal'&&room?.doorReward==='gear';
    const quality=ascendQuality(state,gearQuality(targeted?'marked':kind,random(),run.tribulation),random);
    const made=makeItem(run,random,quality,targeted?preferredFamily(run.weapon):undefined);
    if(room&&options.deferItem)room.lootGear=made;
    else run.inventory.push(made);
    item=present(run,made);
  }
  if(room)room.gearClaimed=true;
  return {gold,item};
}
export function claimLoot(state,room){
  if(!validGearItem(room?.lootGear))return null;
  const item=room.lootGear;
  delete room.lootGear;
  return claimFieldGear(state,item);
}
export function claimFieldGear(state,item){
  if(!validGearItem(item))return null;
  const run=ensureGear(state);
  if(run.inventory.some(owned=>owned.id===item.id))return null;
  run.inventory.push(item);
  return present(run,item);
}
function rollUniqueItem(run,random,quality,slot,greater){
  const choices=Object.entries(uniqueGear).filter(([,design])=>design.rar===quality&&(!slot||design.slot===slot));
  if(!choices.length)return null;
  const owned=new Set();
  const remember=item=>{if(item?.unique&&canEquip(run,item))owned.add(item.unique);};
  run.inventory.forEach(remember);
  for(const room of run.map?.rooms||[]){
    remember(room.lootGear);
    if(Array.isArray(room.fieldLoot))for(const drop of room.fieldLoot)remember(drop?.gear);
    if(Array.isArray(room.merchantBuyback))for(const sale of room.merchantBuyback)remember(sale?.item);
  }
  const missing=choices.filter(([key])=>!owned.has(key));
  // Roll by slot before design. A slot with six named designs must not
  // crowd five slots with two each out of a chest's loot table.
  const pool=missing.length?missing:choices;
  const slotsLeft=[...new Set(pool.map(([,design])=>design.slot))];
  const selected=slot||choose(slotsLeft,random);
  const options=pool.filter(([,design])=>design.slot===selected);
  const [unique]=options.length===1?options[0]:choose(options,random);
  return craftUnique(run,random,unique,quality,slot,greater);
}
function craftUnique(run,random,unique,quality,slot,greater){
  const design=typeof unique==='string'&&Object.hasOwn(uniqueGear,unique)&&uniqueGear[unique];
  if(!design||quality!==design.rar||slot&&slot!==design.slot)return null;
  const entries=Object.entries(design.aff),multiplier=1+dropDepth(run)*.08;
  const standout=greater?Math.floor(random()*entries.length):-1;
  const aff=entries.map(([k,amount],index)=>{
    const exceptional=index===standout,value=amount*multiplier*(exceptional?greaterBonus:1);
    const v=['hp','manaCapacity'].includes(k)?Math.round(value):Number(value.toFixed(4));
    return exceptional?{k,v,greater:true}:{k,v};
  });
  const item={id:itemId(run),name:design.name,slot:design.slot,rar:design.rar,family:design.family,unique,level:0,aff};
  if(item.slot==='weapon'&&!tuneWeapon(item,run,design)){
    item.motifWeapon=runWeapon(run);
    item.name=namedGear(item,design.name,uniqueWeaponTitles[unique]);
  }
  return item;
}

// On hard and truth pilgrimages a legend can rise further: Transcendent on hard
// and above, Primordial only on truth.
export function ascendQuality(state,quality,random){
  const tier=state?.difficulty==='truth'?2:state?.difficulty==='hard'?1:0;
  if(!tier)return quality;
  const cycle=Math.min(10,Math.max(0,Math.floor(Number(state.cycle)||0)));
  let next=quality;
  if(next==='epic'&&random()<.012+.002*cycle)next='legend';
  if(next==='legend'&&random()<.22+.02*cycle)next='transcend';
  if(tier>=2&&next==='transcend'&&random()<.28+.02*cycle)next='origin';
  return next;
}
export function rollFieldGear(state,random,{quality,family,slot,legend,name,trophy,set,greater=false,uniqueChance=0,unique}={}){
  const run=ensureGear(state);
  // A named choice in the vault stays the promised piece on every difficulty.
  if(unique!==undefined)return craftUnique(run,random,unique,quality,slot,greater);
  quality=ascendQuality(state,quality,random);
  if(uniqueChance>0&&!family&&!legend&&!name&&!trophy&&['epic','legend'].includes(quality)&&
    (!slot||Object.hasOwn(slots,slot))&&(uniqueChance>=1||random()<uniqueChance)){
    const item=rollUniqueItem(run,random,quality,slot,greater);
    if(item)return item;
  }
  const item=makeItem(run,random,quality,family,slot?[slot]:undefined,greater,set);
  if(legend&&isGrand(item.rar)&&Object.hasOwn(legends,legend)){
    item.legend=legend;item.name=grandName(item);
  }
  if(trophy&&Object.hasOwn(trophyLore,trophy)&&isGrand(item.rar)){
    item.trophy=trophy;item.name=namedGear(item,trophyLore[trophy][0],'요나단의 유산');
    if(item.rar!=='legend')item.name=(item.rar==='origin'?'태초의 ':'초월한 ')+item.name;
  }else if(name)item.name=name;
  return item;
}
export function claimTreasureRoom(state,room){
  if(room?.kind!=='treasure'||!room.offeringAvailable)return null;
  const run=ensureGear(state),random=roomRandom(room.layoutSeed??run.map?.seed,'treasure room reward');
  const quality=random()<Math.min(.2,.1+.012*(run.tribulation||0))?'legend':'epic';
  const gear=rollFieldGear(state,random,{quality,greater:random()<.25,uniqueChance:1});
  const gold=75;
  stockRelicChest(run,room,random);
  const relic=claimRelicChest(run,room);
  run.gold+=gold;
  room.offeringAvailable=false;
  room.gearClaimed=true;
  return {item:claimFieldGear(state,gear),relic:relic?.id,gold:gold+(relic?.gold||0)};
}

// Event gear reaches the same inventory/drop pipeline as combat gear.
export function grantEventGear(state,room,quality,{defer=false,slot,greater=false,name,unique}={}){
  const run=ensureGear(state);
  const random=roomRandom(room.layoutSeed,'event gear '+(room.event?.id||room.kind));
  const item=unique!==undefined?craftUnique(run,random,unique,quality,slot,greater):
    makeItem(run,random,quality,preferredFamily(run.weapon),slot?[slot]:undefined,greater);
  if(!item)return null;
  if(name&&!unique)item.name=name;
  if(defer)room.lootGear=item;
  else run.inventory.push(item);
  return present(run,item);
}

const supplies=[
  {id:'potion',kind:'supply',name:potions.heal.name,cost:95,limit:2},
  {id:'ward',kind:'supply',name:potions.ward.name,cost:110,limit:1,description:potions.ward.description},
  {id:'bread',kind:'supply',name:'보리떡',cost:70,limit:1,description:'지금 생명 40 회복'},
  {id:'reroll',kind:'supply',name:'제비',cost:90,limit:1,description:'카드 다시 뽑기 +1회'}
];
function currentMerchant(run){
  if(run.phase!=='map')return null;
  return run.map?.rooms.find(room=>room.id===run.map.current&&room.kind==='shop')||null;
}
function merchant(run,room){
  const key=run.church+'/'+room.id;
  const random=roomRandom(room.layoutSeed??run.map.seed,key);
  if(!run.gearVendors[key]){
    const preferred=preferredFamily(run.weapon);
    const matchingSlots=wornItems(run).filter(i=>i.family===preferred).map(i=>i.slot);
    const gaps=Object.keys(slots).filter(slot=>!matchingSlots.includes(slot));
    const first=makeItem(run,random,'common',preferred,gaps.length?gaps:Object.keys(slots));
    const alternatives=Object.entries(gearFamilies).filter(([id,f])=>id!==preferred&&(!f.weapons||f.weapons.includes(run.weapon)));
    const [other]=choose(alternatives,random);
    const second=makeItem(run,random,'common',other,Object.keys(slots).filter(slot=>slot!==first.slot));
    const special=roomRandom(room.layoutSeed??run.map.seed,'merchant featured');
    const featuredSlots=Object.keys(slots).filter(slot=>slot!==first.slot&&slot!==second.slot);
    const quality=gearQuality('vendor',special(),run.tribulation);
    const featured=makeItem(run,special,quality,preferred,featuredSlots,quality!=='common'&&special()<.06);
    run.gearVendors[key]=[first,second,featured];
  }else if(run.gearVendors[key].some(item=>!canEquip(run,item))){
    const seed=room.layoutSeed??run.map.seed;
    run.gearVendors[key]=run.gearVendors[key].map(item=>canEquip(run,item)?item:
      makeItem(run,roomRandom(seed,key+' '+item.id+' '+run.weapon),item.rar,preferredFamily(run.weapon),
        [item.slot],item.aff.some(affix=>affix.greater===true)));
  }
  if(!room.merchantSupplies||typeof room.merchantSupplies!=='object'||Array.isArray(room.merchantSupplies))room.merchantSupplies={};
  return run.gearVendors[key];
}
export function shopOffers(state){
  const run=ensureGear(state),room=currentMerchant(run);
  if(!room)return [];
  const goods=merchant(run,room).map(i=>{
    const item=present(run,i),comparison=compareGear(state,i);
    return {id:i.id,kind:'gear',name:i.name,cost:shopPrice(run,i),item,source:item.source,
      description:item.description,changes:comparison.map(change=>change.text),comparison,remaining:1};
  });
  const buyback=(room.merchantBuyback||[]).map(({item,cost})=>{
    const info=present(run,item),comparison=compareGear(state,item);
    return {id:'buyback:'+item.id,kind:'buyback',name:item.name,cost,item:info,source:info.source,
      description:info.description,changes:comparison.map(change=>change.text),comparison,remaining:1};
  });
  // Sealed bundles: the pilgrim picks the slot, the seal hides the quality until it is opened.
  const odds=gearOdds.sealed.map(rate=>Number((100*rate*lootMultiplier(run.tribulation)).toFixed(1))+'%');
  const sealed=sealedSlots.map(slot=>({id:'sealed:'+slot,kind:'sealed',slot,name:'봉인된 '+gearSlotNames[slot],cost:sealedCost,
    description:'희귀 이상 '+odds[3]+' · 영웅 이상 '+odds[2]+' (세트 포함)\n영웅·전설 등급은 고유 장비입니다.',
    remaining:Math.max(0,1-integer(room.merchantSupplies['sealed:'+slot]))}));
  return [...goods,...sealed,...supplies.map(o=>({...o,description:o.id==='potion'?potionDescription(run,'heal'):o.description,
    source:sourceNote(supplyLore[o.id]),remaining:Math.max(0,o.limit-integer(room.merchantSupplies[o.id]))})),...buyback];
}
export function buyOffer(state,id){
  const run=ensureGear(state),room=currentMerchant(run);
  if(!room)return false;
  const offer=shopOffers(state).find(entry=>entry.id===id);
  if(!offer?.remaining || run.gold<offer.cost || (id==='bread'&&run.hp>=run.maxHp))return false;
  if(offer.kind==='sealed'){
    const random=roomRandom((room.layoutSeed??run.map.seed)+integer(run.gearSerial),'sealed '+offer.slot);
    const quality=gearQuality('sealed',random(),run.tribulation);
    const made=rollFieldGear(state,random,{quality,slot:offer.slot,greater:quality!=='common'&&random()<.08,uniqueChance:1});
    run.inventory.push(made);
    room.merchantSupplies[offer.id]=1;
    room.lastSealed=made.id;
  }else if(offer.kind==='supply'){
    if(id==='potion')grantPotion(run,'heal');
    if(id==='ward')grantPotion(run,'ward');
    if(id==='bread')run.hp=Math.min(run.maxHp,run.hp+40);
    if(id==='reroll')run.rerolls=integer(run.rerolls)+1;
    room.merchantSupplies[id]=integer(room.merchantSupplies[id])+1;
  }else if(offer.kind==='buyback'){
    const stock=room.merchantBuyback,pos=stock.findIndex(entry=>entry.item.id===offer.item.id);
    if(pos<0||run.inventory.some(item=>item.id===offer.item.id))return false;
    run.inventory.push(stock.splice(pos,1)[0].item);
  }else{
    const stock=merchant(run,room),pos=stock.findIndex(i=>i.id===id);
    if(pos<0||run.inventory.some(item=>item.id===id))return false;
    run.inventory.push(stock.splice(pos,1)[0]);
  }
  run.gold-=offer.cost;
  return true;
}
export function upgradePreview(state,item){
  const run=ensureGear(state),level=gearLevel(item);
  if(level>=maxGearLevel)return null;
  const next={...item,temperedFrom:item.temperedFrom??level,level:level+1};
  const f=gearFamilies[item.family],lines=[];
  const power=gearPower(item),raised=gearPower(next);
  if(power&&power.rank!==raised.rank)lines.push(power.name+' 재발동 '+power.cooldown+'초 → '+raised.cooldown+'초');
  if(f)lines.push(f.label+' '+familyAmount(f,familyValue(f,level))+' → '+familyAmount(f,familyValue(f,level+1)));
  item.aff.forEach(({k},index)=>{
    const from=affixValue(item,index),to=affixValue(next,index);
    if(from!==to)lines.push(attributes[k][0]+' '+affixAmount(k,from)+' → '+affixAmount(k,to));
  });
  const equipped=run.equipment[item.slot]===item.id;
  const wear=wornItems(run).filter(i=>i.slot!==item.slot);
  const changes=gearChanges(state,statSum(run,[...wear,item]),statSum(run,[...wear,next]));
  const extra=changes.filter(c=>c.key==='attackBonus'||c.key==='defense').map(c=>c.label+' '+c.deltaText);
  lines.unshift(extra.join(' · '));
  lines.push('빈틈에 모아치기·고유기 피해 +2%p');
  const cost=Math.round((30+30*level+15*level*level)*(upgradeGrade[item.rar]||1));
  return {id:item.id,name:item.name,cost,level,nextLevel:next.level,lines,changes,
    description:(equipped?'착용 중':'배낭')+' · +'+level+' → +'+next.level+' / '+maxGearLevel+' · '+lines.join(' / ')+
      '　착용 합계 · '+(changes.map(c=>c.text).join(' / ')||'변화 없음 (상한 또는 반올림)')};
}
export function workshopOffers(state){
  const run=ensureGear(state);
  return run.inventory.map(i=>upgradePreview(state,i)).filter(Boolean);
}
export function upgradeItem(state,id){
  const run=ensureGear(state),item=run.inventory.find(i=>i.id===id);
  const offer=item&&upgradePreview(state,item);
  if(!offer||run.gold<offer.cost)return false;
  item.temperedFrom??=offer.level;
  item.level=offer.nextLevel;run.gold-=offer.cost;reconcileHealth(run);return true;
}
const canCraft=run=>run.phase==='hub'||run.phase==='map';
export function salvageGear(state,id){
  const run=ensureGear(state),i=run.inventory.findIndex(o=>o.id===id&&run.equipment[o.slot]!==id&&!engravedKey(state,o));
  if(i<0||!canCraft(run))return false;
  const [item]=run.inventory.splice(i,1);
  const shards={common:1,rare:2,epic:4,set:5,legend:7,transcend:12,origin:18}[item.rar];
  run.goldDust=(run.goldDust||0)+shards;
  if(item.legend&&Object.hasOwn(legends,item.legend)){
    run.extracted??=[];
    if(!run.extracted.includes(item.legend))run.extracted.push(item.legend);
  }
  return true;
}
// Sheaves fill a pack quickly. One sweep melts the plain pieces that are no
// better than what is worn; anything rare in its own way always stays.
// A piece that waits in a saved set (fits.js) is spoken for.
export const fitSlots=(run,id)=>(Array.isArray(run.fits)?run.fits:[]).flatMap((f,i)=>f&&f.gear&&Object.values(f.gear).includes(id)?[i+1]:[]);
export function sweepPlan(state){
  const run=ensureGear(state),worn=wornItems(run);
  if(!canCraft(run))return {ids:[],dust:0};
  const items=run.inventory.filter(i=>run.equipment[i.slot]!==i.id&&!engravedKey(state,i)&&!fitSlots(run,i.id).length&&(i.rar==='common'||i.rar==='rare'&&canEquip(run,i))&&
    !treasured(i)&&!i.legend&&newRanks(i)<1&&!i.aff.some(a=>a.greater)&&!gearVerdict(state,i,run,worn)?.better);
  return {ids:items.map(i=>i.id),dust:items.reduce((n,i)=>n+(i.rar==='rare'?2:1),0)};
}
export function sweepGear(state){
  const {ids}=sweepPlan(state),before=state.run.goldDust||0;let count=0;
  for(const id of ids)if(salvageGear(state,id))count++;
  return {count,dust:(state.run.goldDust||0)-before};
}
export function reforgeGear(state,id,index,random=Math.random){
  const run=ensureGear(state),item=run.inventory.find(o=>o.id===id);
  if(!item||!Number.isInteger(index)||!item.aff[index]||item.aff[index].greater||item.aff[index].implicit||item.rar==='set'||!canCraft(run))return false;
  const cost=2+(item.reforges||0);
  if(!(run.goldDust>=cost))return false;
  const keys=Object.keys(attributes).filter(k=>k!=='faith'&&!item.aff.some(a=>a.k===k));
  const key=choose(keys,random);
  item.aff[index]=rollAffix(key,rarity[item.rar][1]*(1+dropDepth(run)*.08),random);
  run.goldDust-=cost;item.reforges=(item.reforges||0)+1;reconcileHealth(run);
  return true;
}
// Bezalel's craft: a legend power drawn out by salvage can be engraved onto a rare or heroic piece.
export const imprintCost=6;
export function imprintOptions(state){
  const run=ensureGear(state);
  return (run.extracted||[]).filter(id=>Object.hasOwn(legends,id)).map(id=>({id,name:legends[id][0],effect:legends[id][1]}));
}
export function canImprint(item){return !!item&&['common','rare','epic'].includes(item.rar)}
export function imprintGear(state,id,legend){
  const run=ensureGear(state),item=run.inventory.find(o=>o.id===id);
  if(!canImprint(item)||!canCraft(run)||!(run.extracted||[]).includes(legend)||item.imprint===legend)return false;
  if(!(run.goldDust>=imprintCost))return false;
  run.goldDust-=imprintCost;item.imprint=legend;reconcileHealth(run);
  return true;
}
export function sellItem(state,id){
  const run=ensureGear(state),idx=run.inventory.findIndex(i=>i.id===id);if(idx<0)return false;
  const i=run.inventory[idx];if(run.equipment[i.slot]===id||engravedKey(state,i))return false;
  const cost=saleValue(i),room=currentMerchant(run);
  if(room)room.merchantBuyback=[{item:i,cost},...(room.merchantBuyback||[])].slice(0,buybackLimit);
  run.gold+=cost;run.inventory.splice(idx,1);return true;
}

// Spoils are only worth gold at a merchant's counter.
export function marketSpoils(state){
  const run=ensureGear(state);
  return spoilEntries(run,statSum(run).goldBonus);
}
export function sellSpoils(state,id){
  const run=ensureGear(state);
  if(!currentMerchant(run))return null;
  const result=sellSpoilStack(run,id,statSum(run).goldBonus);
  return result.count?result:null;
}

// Gear engraving (언약궤): a piece engraved with talents is kept in the ark and
// returns with the pilgrim on every new journey, even after falling.
export const engraveCosts={common:2,rare:4,epic:7,set:10,legend:12,transcend:16,origin:20};
export const engraveBaseSlots=2;
const covenantStore=state=>{
  if(!Array.isArray(state.covenant))state.covenant=[];
  state.covenant=state.covenant.filter(entry=>entry&&typeof entry.key==='string'&&validGearItem(entry.item));
  return state.covenant;
};
function engravedKey(state,item){
  return item?.covenant&&covenantStore(state).some(entry=>entry.key===item.covenant)?item.covenant:null;
}
export function engraveCapacity(state){
  return engraveBaseSlots;
}
const canEngraveNow=state=>['hub','complete','defeat'].includes(state.run.phase)&&!state.run.map;
export function engraveOptions(state){
  const run=ensureGear(state),store=covenantStore(state),open=canEngraveNow(state);
  const full=store.length>=engraveCapacity(state);
  return run.inventory.map(item=>{
    const engraved=!!engravedKey(state,item),cost=engraveCosts[item.rar]||2;
    return {id:item.id,name:item.name+(item.level?' +'+item.level:''),rar:item.rar,slot:item.slot,cost,engraved,
      canEngrave:open&&!engraved&&!full&&state.talents>=cost,canRelease:open&&engraved};
  }).sort((a,b)=>Number(b.engraved)-Number(a.engraved)||(engraveCosts[b.rar]||0)-(engraveCosts[a.rar]||0));
}
export function engraveItem(state,id){
  const run=ensureGear(state),item=run.inventory.find(entry=>entry.id===id);
  const option=item&&engraveOptions(state).find(entry=>entry.id===id);
  if(!option?.canEngrave)return false;
  state.talents-=option.cost;
  state.covenantSerial=(Math.floor(Number(state.covenantSerial))||0)+1;
  item.covenant='covenant-'+state.covenantSerial;
  covenantStore(state).push({key:item.covenant,item:JSON.parse(JSON.stringify(item))});
  return true;
}
export function releaseEngraving(state,id){
  const run=ensureGear(state),item=run.inventory.find(entry=>entry.id===id);
  const key=engravedKey(state,item);
  if(!key||!canEngraveNow(state))return false;
  state.covenant=covenantStore(state).filter(entry=>entry.key!==key);
  delete item.covenant;
  return true;
}
// The ark keeps the piece as it was last carried: forge ranks earned later go with it.
export function refreshEngravings(state){
  const run=state.run;
  for(const entry of covenantStore(state)){
    const carried=(run.inventory||[]).find(item=>item?.covenant===entry.key&&validGearItem(item));
    if(carried)entry.item=JSON.parse(JSON.stringify(carried));
  }
}
export function restoreEngravings(state){
  const run=ensureGear(state);
  for(const entry of covenantStore(state)){
    if(run.inventory.some(item=>item.covenant===entry.key))continue;
    const item={...JSON.parse(JSON.stringify(entry.item)),id:itemId(run),covenant:entry.key};
    tuneWeapon(item,run);
    run.inventory.push(item);
    if(!run.equipment[item.slot]&&canEquip(run,item))run.equipment[item.slot]=item.id;
  }
  reconcileHealth(run);
}
export function engravedGear(state){
  return covenantStore(state).map(entry=>({key:entry.key,name:entry.item.name,rar:entry.item.rar,slot:entry.item.slot,level:entry.item.level||0}));
}
