import {claimFieldGear,ensureGear,gearQuality,isGrand,rollFieldGear,validGearItem} from './equipment.js';
import {preferredFamily} from './gear-builds.js';
import {roomRandom} from './pilgrimage-economy.js';
import {draughtIds,grantPotion,potions} from './potions.js';
import {claimScriptureChapter,collectableScriptureIds,drawRelic,isScriptureChapter,relics,scriptureChapterIds,scriptureChapters} from './treasures.js';
import {saddleLore} from './item-lore.js';
import {grantSpoil,isSpoil,rollSpoil,spoils} from './spoils.js';

export const celestialSaddleName=saddleLore.name;
// Where each named trophy is won, for the collection page.
const trophySources={nicolas:'에베소 · 니골라당의 그림자',congregation:'서머나 · 참소의 그림자',balak:'버가모 · 발락',balaam:'버가모 · 발람',
  jezebel:'두아디라 · 여자 이세벨',sardis:'사데 · 잠든 파수꾼',philadelphia:'빌라델비아 · 문턱의 시험',laodicea:'라오디게아 · 미지근함의 그림자',
  old_self:'나의 내면 · 옛 사람',harlot:'바벨론 · 큰 음녀',ten_kings:'바벨론 · 열 뿔',eighth_king:'바벨론 · 여덟째 왕',
  fallen_angel:'영계 · 범죄한 네 천사',dragon:'영계 · 큰 붉은 용',serpent:'영계 · 옛 뱀',sin:'마지막 순례의 끝'};
const trophyMisses=(state,id)=>Math.max(0,Math.floor(Number(state?.trophyPity?.[id])||0));
// Keep the sixth kill guaranteed, including for older saves with five misses.
function trophyChance(state,id){
  const misses=trophyMisses(state,id);
  return misses>=5?100:Math.min(100,10+10*misses+1.5*(state?.run?.tribulation||0));
}
export function trophyCatalog(state){
  const found=new Set(Array.isArray(state?.trophies)?state.trophies:[]);
  return Object.entries(trophies).map(([id,[slot,,legend]])=>({id,slot,legend,found:found.has(id),
    source:trophySources[id]||'',pity:trophyMisses(state,id),chance:trophyChance(state,id)}));
}

// Major enemies drop an inscription tied to how they fought. The rest of the
// item still rolls with the room seed so two visits can yield different builds.
const trophies={
  nicolas:['belt','kindler','brazier'],
  congregation:['helm','warder','watch'],
  balak:['armor','warder','mantle'],
  balaam:['belt','scout','reed'],
  jezebel:['boots','kindler','kiln'],
  sardis:['helm','watchman','watch'],
  philadelphia:['shield','kindler','spirit'],
  laodicea:['belt','cantor','hail'],
  old_self:['shield','wayfarer','psalm'],
  harlot:['belt','cantor','mantle'],
  ten_kings:['armor','warder','jaw'],
  eighth_king:['helm','warder','watch'],
  fallen_angel:['belt','wayfarer','reed'],
  dragon:['boots','kindler','kiln'],
  serpent:['belt','scout','star'],
  sin:['weapon','wayfarer','spirit']
};
// Some older rolls produced a named item without logging it. Recover only
// verified pieces and retain any misses earned after that drop.
export function restoreTrophyCollection(state){
  const run=state.run,found=new Set(state.trophies);
  function remember(item){
    const id=item?.trophy;
    if(typeof id!=='string'||found.has(id)||!Object.hasOwn(trophies,id))return;
    if(trophies[id][0]===item.slot&&isGrand(item.rar)&&validGearItem(item))found.add(id);
  }
  for(const bag of [run.inventory,run.entryLoadout?.inventory])if(Array.isArray(bag))bag.forEach(remember);
  for(const entry of state.covenant)remember(entry?.item);
  for(const room of run.map?.rooms||[]){
    for(const drop of room.fieldLoot||[])remember(drop.gear);
    if(Array.isArray(room.merchantBuyback))for(const entry of room.merchantBuyback)remember(entry?.item);
  }
  state.trophies=[...found];
}
// Preserve space for equipment even when a full room of loose spoils has
// already reached the ordinary save limits.
const sourceLimit=128,dropLimit=56,gearReserve=12;
const rewardKey=/^\d{1,2}\/\d{1,2}$/;
const physicalPoint=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&Math.abs(p.x)<=96&&Math.abs(p.z)<=96;
const roomSeed=(state,room)=>room.layoutSeed??state.run.map?.seed??0;
const validId=id=>typeof id==='string'&&id.length>0&&id.length<=72&&/^[\w:/-]+$/.test(id);

function validDrop(drop){
  if(!physicalPoint(drop)||!validId(drop.id))return false;
  if(drop.type==='fieldGear')return validGearItem(drop.gear);
  if(drop.type==='fieldSaddle')return true;
  if(drop.type==='fieldPotion')return Object.hasOwn(potions,drop.potion);
  if(drop.type==='fieldGold')return Number.isInteger(drop.amount)&&drop.amount>=1&&drop.amount<=100;
  if(drop.type==='fieldScripture')return isScriptureChapter(drop.scripture);
  if(drop.type==='fieldSpoil')return isSpoil(drop.spoil);
  return drop.type==='fieldRelic'&&Object.hasOwn(relics,drop.relic);
}
export function sanitizeFieldLoot(room){
  if(room.scriptureDropRolled!==true)delete room.scriptureDropRolled;
  if(Array.isArray(room.fieldLootClaims))room.fieldLootClaims=[...new Set(room.fieldLootClaims.filter(validId))].slice(0,sourceLimit+gearReserve);
  else delete room.fieldLootClaims;
  if(!Array.isArray(room.fieldLoot)){delete room.fieldLoot;return}
  const seen=new Set();
  room.fieldLoot=room.fieldLoot.filter(drop=>{
    if(!validDrop(drop)||seen.has(drop.id))return false;
    seen.add(drop.id);return true;
  }).slice(0,dropLimit+gearReserve);
}
function queue(room,source,p,drop){
  const claims=Array.isArray(room.fieldLootClaims)?room.fieldLootClaims:(room.fieldLootClaims=[]);
  const pending=Array.isArray(room.fieldLoot)?room.fieldLoot:(room.fieldLoot=[]);
  const reserve=drop.type==='fieldGear'?gearReserve:0;
  if(claims.includes(source)||pending.some(item=>item?.id===source)||claims.length>=sourceLimit+reserve||pending.length>=dropLimit+reserve)return [];
  claims.push(source);
  const field={...drop,id:source,x:p.x,z:p.z};
  pending.push(field);
  return [field];
}
const alreadyDropped=(room,id)=>room.fieldLootClaims?.includes(id)||room.fieldLoot?.some(drop=>drop.id===id);
const waitingSaddle=run=>run.map?.rooms.some(r=>r.fieldLoot?.some(drop=>drop.type==='fieldSaddle'));
const gearReward=(state,random,options)=>({type:'fieldGear',gear:rollFieldGear(state,random,options)});
const spoilReward=(random,bias)=>({type:'fieldSpoil',spoil:rollSpoil(random,bias)});
// Keep loose spoils separate from the equipment on the ground.
function scatterSpoils(room,source,point,random,count,bias){
  const drops=[];
  for(let i=0;i<count;i++){
    const a=i*2.4+random()*.8,at={x:point.x+Math.sin(a)*.85,z:point.z+Math.cos(a)*.85};
    drops.push(...queue(room,source+':spoil'+i,physicalPoint(at)?at:point,spoilReward(random,bias)));
  }
  return drops;
}
const scriptureDropRates=new Map([['normal',.009],['event',.009],['ordeal',.016],['elite',.024],['mid',.052],['antipasTrial',.052],['boss',.11]]);
export function queueScriptureDrop(state,room,point){
  if(!state?.run||room?.cleared!==true||room.scriptureDropRolled===true||!physicalPoint(point))return [];
  const rate=scriptureDropRates.get(room.kind);
  if(!rate||(room.kind==='event'||room.kind==='ordeal')&&!room.eventResult)return [];
  // Record misses as well as successful drops so reopening a checkpoint cannot reroll a room.
  room.scriptureDropRolled=true;
  const source='scripture:room';
  const random=roomRandom(roomSeed(state,room),source+':'+room.id);
  if(random()>=rate)return [];
  const unavailable=new Set(scriptureChapterIds(state.scriptureChapters));
  const rooms=Array.isArray(state.run.map?.rooms)?state.run.map.rooms:[];
  for(const candidate of [room,...rooms]){
    if(!Array.isArray(candidate?.fieldLoot))continue;
    for(const drop of candidate.fieldLoot){
      if(drop?.type==='fieldScripture'&&validDrop(drop))unavailable.add(drop.scripture);
    }
  }
  const pool=collectableScriptureIds.filter(id=>!unavailable.has(id));
  return pool.length?queue(room,source,point,{type:'fieldScripture',scripture:pool[Math.floor(random()*pool.length)]}):[];
}

function greaterRoll(run,seed,source,quality){
  const base={rare:.006,epic:.025,legend:.07}[quality]||0;
  const rate=Math.min(.15,base*(1+.09*(run.clearedChurches?.length||0)+.06*(run.tribulation||0)));
  return rate>0&&roomRandom(seed,source+' greater affix')()<rate;
}

export function spawnEnemyLoot(state,room,enemy,point){
  if(state.run.phase!=='combat'||!room||!enemy||!physicalPoint(point)||!rewardKey.test(enemy.rewardKey))return [];
  const run=ensureGear(state),seed=roomSeed(state,room);
  if(enemy.falseIncarnation){
    const source='boss:false-incarnation';
    if(alreadyDropped(room,source))return [];
    const random=roomRandom(seed,source);
    const quality=gearQuality('mid',random(),run.tribulation);
    const result=run.celestialSaddle
      ?gearReward(state,random,{quality,family:preferredFamily(run.weapon),
        greater:greaterRoll(run,seed,source,quality)})
      :{type:'fieldSaddle'};
    const dropped=queue(room,source,point,result);
    if(dropped.length&&result.type==='fieldSaddle')run.celestialSaddle=true;
    return dropped;
  }

  // The caught tax collector spills his purse: a ring of gold and one piece of better-than-elite gear.
  if(enemy.role==='publican'){
    const source='publican:'+enemy.rewardKey;
    if(alreadyDropped(room,source+':gear'))return [];
    const random=roomRandom(seed,source);
    const drops=[];
    for(let i=0;i<4;i++){
      const a=i*Math.PI/2+random()*.6,at={x:point.x+Math.sin(a)*.7,z:point.z+Math.cos(a)*.7};
      drops.push(...queue(room,source+':gold'+i,physicalPoint(at)?at:point,{type:'fieldGold',amount:18+Math.floor(random()*18)}));
    }
    drops.push(...scatterSpoils(room,source,point,random,2,1));
    const quality=gearQuality('mid',random(),run.tribulation);
    drops.push(...queue(room,source+':gear',point,gearReward(state,random,{quality,greater:greaterRoll(run,seed,source,quality)})));
    return drops;
  }
  // A formation shares one trophy, awarded where its final member falls.
  const grouped=enemy.role==='ten_kings'||enemy.role==='fallen_angel';
  const trophyId=enemy.role==='warden'&&room.kind==='boss'?run.church:enemy.role;
  const trophy=enemy.boss&&trophies[trophyId];
  if(trophy&&(!grouped||enemy.groupDefeated!==false)){
    const source='boss:'+trophyId;
    if(alreadyDropped(room,source))return [];
    const [slot,family,legend]=trophy;
    const random=roomRandom(seed,source);
    // Target farming: every boss has a named trophy. Each kill without it raises the next chance,
    // so a pilgrim who keeps returning is sure to win it within a handful of tries.
    const pity=trophyMisses(state,trophyId);
    const named=random()<trophyChance(state,trophyId)/100;
    const quality=named?'legend':gearQuality('boss',random(),run.tribulation);
    const prize=queue(room,source,point,gearReward(state,random,{quality,family,slot,legend,trophy:trophyId,
      greater:greaterRoll(run,seed,source,quality)}));
    if(!prize.length)return [];
    // Ordinary rolls can also ascend into a named piece. The shelf and
    // missed-drop counter must agree with the actual item left on the ground.
    state.trophyPity??={};
    if(prize[0].gear.trophy===trophyId){
      state.trophyPity[trophyId]=0;
      state.trophies=[...new Set([...(Array.isArray(state.trophies)?state.trophies:[]),trophyId])];
    }else state.trophyPity[trophyId]=pity+1;
    return [...prize,...scatterSpoils(room,source,point,roomRandom(seed,source+' spoils'),1,2)];
  }

  const mid=enemy.midBoss||enemy.boss&&room.kind==='mid';
  const elite=mid||Boolean(enemy.title||enemy.elite);
  const wisp=enemy.role==='wisp'||enemy.visualRole==='wisp';
  const marked=elite&&room.doorReward==='gear';
  const source=elite?'elite:'+enemy.rewardKey:'enemy:'+enemy.rewardKey;
  // Older checkpoints stored one claim per captain room or marked door.
  if(elite&&(alreadyDropped(room,'elite:captain')||marked&&alreadyDropped(room,'door:gear')))return [];
  if(alreadyDropped(room,source))return [];
  const random=roomRandom(seed,source),roll=random();
  const saddle=roll<(elite?.012:.00045)&&!run.celestialSaddle&&!waitingSaddle(run);
  if(!elite&&saddle)return queue(room,source,point,{type:'fieldSaddle'});
  // Keep the tiny gear roll independent of carrying a saddle and of ordinary
  // spoils. A captain's saddle and spoils are extras, never replacements.
  if(elite||roomRandom(seed,source+' equipment')()<(wisp?.0003:.001)){
    // Only spontaneous field captains roll for gear. A marked door and
    // a guardian room still deliver the equipment shown on the route.
    const bonusCaptain=elite&&!mid&&!marked&&room.kind==='normal';
    const equipment=!bonusCaptain||roomRandom(seed,source+' equipment')()<.40;
    const quality=gearQuality(marked?'marked':mid?'mid':elite?'elite':'field',random(),run.tribulation);
    const drops=equipment?queue(room,source,point,gearReward(state,random,{quality,family:marked?preferredFamily(run.weapon):undefined,uniqueChance:marked?0:.35,
      greater:greaterRoll(run,seed,source,quality)})):[];
    if(saddle)drops.push(...queue(room,source+':saddle',point,{type:'fieldSaddle'}));
    if(elite){
      drops.push(...scatterSpoils(room,source,point,roomRandom(seed,source+' spoils'),1,1));
      // An independent roll leaves equipment, saddle and ordinary spoils unchanged.
      const flask=roomRandom(seed,source+' draught');
      if(!run.vows?.fasting&&flask()<(mid?.35:.12)){
        const potion=draughtIds[Math.floor(flask()*draughtIds.length)];
        drops.push(...queue(room,source+':flask',point,{type:'fieldPotion',potion}));
      }
    }
    return drops;
  }
  if(roll<.030&&!wisp)return queue(room,source,point,{type:'fieldGold',amount:1+Math.floor(random()*4)});
  if(roll<.032&&!wisp){
    const reserved=run.map?.rooms.flatMap(r=>r.fieldLoot?.map(drop=>drop.relic).filter(Boolean)||[])||[];
    const relic=drawRelic([...(run.items||[]),...reserved],random);
    if(relic)return queue(room,source,point,{type:'fieldRelic',relic});
  }
  // Most of what a foe leaves behind is something to sell.
  if(roll<(wisp?.04:.11))return queue(room,source,point,spoilReward(random,0));
  return [];
}

export function queueBrokenPropLoot(state,room,props,brokenIds){
  if(!room||!Array.isArray(brokenIds)||!Array.isArray(props))return [];
  const previous=Array.isArray(room.brokenProps)?room.brokenProps:(room.brokenProps=[]);
  const changes=[];
  for(const prop of props){
    if(!physicalPoint(prop)||!Number.isInteger(prop.id)||!brokenIds.includes(prop.id)||previous.includes(prop.id))continue;
    previous.push(prop.id);
    const source='prop:'+prop.id,random=roomRandom(roomSeed(state,room),source);
    // Mark misses as broken too, so a checkpoint cannot farm the same prop.
    const roll=random();
    if(roll>=.38)continue;
    const potion=roll<(prop.material==='wood'?.05:.02);
    const drop=potion?{type:'fieldPotion',potion:random()<.24?'ward':'heal'}:
      {type:'fieldGold',amount:1+Math.floor(random()*(prop.material==='wood'?6:3))};
    changes.push(...queue(room,source,prop,drop));
  }
  return changes;
}

export function restoreGroundPositions(room,world){
  const reachable=(x,z)=>world.canWalk(x,z,.40)&&world.isReachable(x,z);
  function moveOffBlockedFloor(point){
    if(!physicalPoint(point)||reachable(point.x,point.z))return;
    for(const radius of [.65,1.25,2,3.2]){
      for(let i=0;i<12;i++){
        const angle=i*Math.PI/6,x=point.x+Math.sin(angle)*radius,z=point.z+Math.cos(angle)*radius;
        if(!reachable(x,z))continue;
        Object.assign(point,{x,z});
        return;
      }
    }
    Object.assign(point,world.spawn);
  }
  if(room.dropAnchor&&!physicalPoint(room.dropAnchor))room.dropAnchor={...world.spawn};
  else moveOffBlockedFloor(room.dropAnchor);
  if(Array.isArray(room.fieldLoot))for(const drop of room.fieldLoot)moveOffBlockedFloor(drop);
}

export function groundLootObjects(state,room){
  return (Array.isArray(room?.fieldLoot)?room.fieldLoot:[]).filter(validDrop).map(drop=>{
    let label;
    if(drop.type==='fieldGear')label=drop.gear.name;
    if(drop.type==='fieldSaddle')label=celestialSaddleName;
    if(drop.type==='fieldPotion')label=potions[drop.potion].name;
    if(drop.type==='fieldGold')label='골드 '+drop.amount;
    if(drop.type==='fieldRelic')label=relics[drop.relic][0];
    if(drop.type==='fieldScripture')label='태초 말씀 · '+scriptureChapters[drop.scripture].name;
    if(drop.type==='fieldSpoil')label=spoils[drop.spoil].name;
    const greater=drop.gear?.aff.some(affix=>affix.greater===true);
    if(greater)label='✦ '+label;
    return {...drop,label:label+' 줍기',sourceLabel:label,greater,rar:drop.gear?.rar||(drop.type==='fieldSpoil'?spoils[drop.spoil].grade:({fieldSaddle:'legend',fieldRelic:'rare',fieldScripture:'epic'})[drop.type]),
      slot:drop.gear?.slot,weapon:state.run.weapon};
  });
}

export function claimGroundLoot(state,room,id){
  if(!Array.isArray(room?.fieldLoot))return null;
  const index=room.fieldLoot.findIndex(drop=>drop?.id===id&&validDrop(drop));
  if(index<0)return null;
  const run=ensureGear(state),[drop]=room.fieldLoot.splice(index,1);
  const claims=room.fieldLootClaims??=[];
  if(!claims.includes(drop.id)&&claims.length<sourceLimit+gearReserve)claims.push(drop.id);
  if(drop.type==='fieldGear')return {...drop,item:claimFieldGear(state,drop.gear)};
  if(drop.type==='fieldScripture')return {...drop,chapter:claimScriptureChapter(state,drop.scripture)};
  if(drop.type==='fieldSaddle')run.celestialSaddle=true;
  if(drop.type==='fieldPotion')grantPotion(run,drop.potion);
  if(drop.type==='fieldSpoil')grantSpoil(run,drop.spoil);
  if(drop.type==='fieldRelic'){
    if(!Array.isArray(run.items))run.items=[];
    if(run.items.includes(drop.relic)){run.gold+=18;return {...drop,type:'fieldGold',amount:18}}
    run.items.push(drop.relic);
  }
  if(drop.type==='fieldGold')run.gold+=drop.amount;
  return drop;
}
