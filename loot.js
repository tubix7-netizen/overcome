import {claimFieldGear,ensureGear,gearQuality,rollFieldGear,validGearItem} from './equipment.js';
import {preferredFamily} from './gear-builds.js';
import {roomRandom} from './pilgrimage-economy.js';
import {grantPotion,potions} from './potions.js';
import {drawRelic,relics} from './treasures.js';

export const celestialSaddleName='천상의 안장';

// Major enemies drop an inscription tied to how they fought. The rest of the
// item still rolls with the room seed so two visits can yield different builds.
const trophies={
  nicolas:['니골라의 식어가는 등잔','belt','kindler','brazier'],
  congregation:['참소를 이긴 면류관','helm','warder','watch'],
  balak:['발락의 자주 겉옷','armor','warder','mantle'],
  balaam:['발람의 갈대 인장','belt','scout','reed'],
  jezebel:['이세벨의 풀무 신','boots','kindler','kiln'],
  sardis:['깨어난 파수꾼의 투구','helm','watchman','watch'],
  philadelphia:['열린 문의 등불','shield','kindler','spirit'],
  laodicea:['식은 물의 잔','belt','cantor','hail'],
  old_self:['금이 간 거울의 방패','shield','wayfarer','psalm'],
  harlot:['무너진 성의 금잔','belt','cantor','mantle'],
  ten_kings:['열 왕의 갈라진 흉배','armor','warder','jaw'],
  eighth_king:['여덟째 왕의 면류관','helm','warder','watch'],
  fallen_angel:['풀린 사슬의 인장','belt','wayfarer','reed'],
  dragon:['붉은 용의 불씨','boots','kindler','kiln'],
  serpent:['옛 뱀을 결박한 띠','belt','scout','star'],
  sin:['마지막 밤을 지난 등불','weapon','wayfarer','spirit']
};
const sourceLimit=128,dropLimit=56;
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
  return drop.type==='fieldRelic'&&Object.hasOwn(relics,drop.relic);
}
export function sanitizeFieldLoot(room){
  if(Array.isArray(room.fieldLootClaims))room.fieldLootClaims=[...new Set(room.fieldLootClaims.filter(validId))].slice(0,sourceLimit);
  else delete room.fieldLootClaims;
  if(!Array.isArray(room.fieldLoot)){delete room.fieldLoot;return}
  const seen=new Set();
  room.fieldLoot=room.fieldLoot.filter(drop=>{
    if(!validDrop(drop)||seen.has(drop.id))return false;
    seen.add(drop.id);return true;
  }).slice(0,dropLimit);
}
function queue(room,source,p,drop){
  const claims=room.fieldLootClaims??=[];
  const pending=room.fieldLoot??=[];
  if(claims.includes(source)||pending.some(item=>item.id===source)||claims.length>=sourceLimit||pending.length>=dropLimit)return [];
  claims.push(source);
  const field={...drop,id:source,x:p.x,z:p.z};
  pending.push(field);
  return [field];
}
const alreadyDropped=(room,id)=>room.fieldLootClaims?.includes(id)||room.fieldLoot?.some(drop=>drop.id===id);
const waitingSaddle=run=>run.map?.rooms.some(r=>r.fieldLoot?.some(drop=>drop.type==='fieldSaddle'));
const gearReward=(state,random,options)=>({type:'fieldGear',gear:rollFieldGear(state,random,options)});
function greaterRoll(run,seed,source,quality){
  const base={rare:.012,epic:.045,legend:.12}[quality]||0;
  const rate=Math.min(.27,base*(1+.09*(run.clearedChurches?.length||0)+.06*(run.tribulation||0)));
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

  // A formation shares one trophy, awarded where its final member falls.
  const grouped=enemy.role==='ten_kings'||enemy.role==='fallen_angel';
  const trophyId=enemy.role==='warden'&&room.kind==='boss'?run.church:enemy.role;
  const trophy=enemy.boss&&trophies[trophyId];
  if(trophy&&(!grouped||enemy.groupDefeated!==false)){
    const source='boss:'+trophyId;
    if(alreadyDropped(room,source))return [];
    const [name,slot,family,legend]=trophy;
    const random=roomRandom(seed,source);
    const quality=gearQuality('boss',random(),run.tribulation);
    return queue(room,source,point,gearReward(state,random,{quality,family,slot,legend,name:quality==='legend'?name:undefined,
      greater:greaterRoll(run,seed,source,quality)}));
  }

  const elite=Boolean(enemy.title)||enemy.boss&&room.kind==='mid';
  const wisp=enemy.role==='wisp'||enemy.visualRole==='wisp';
  const marked=room.doorReward==='gear'&&!wisp&&!alreadyDropped(room,'door:gear');
  const source=marked?'door:gear':elite?'elite:captain':'enemy:'+enemy.rewardKey;
  if(alreadyDropped(room,source))return [];
  const random=roomRandom(seed,source),roll=random();
  // Unclaimed saddles on the map also suppress that rare roll while exploring.
  if(!marked&&!run.celestialSaddle&&!waitingSaddle(run)&&roll<(elite?.012:.00045))return queue(room,source,point,{type:'fieldSaddle'});
  if(marked||elite||roll<(wisp?.015:.060)){
    const quality=gearQuality(enemy.boss&&room.kind==='mid'?'mid':elite?'elite':marked?'marked':'field',random(),run.tribulation);
    return queue(room,source,point,gearReward(state,random,{quality,family:marked?preferredFamily(run.weapon):undefined,
      greater:greaterRoll(run,seed,source,quality)}));
  }
  if(roll<.092&&!wisp)return queue(room,source,point,{type:'fieldGold',amount:1+Math.floor(random()*4)});
  if(roll<.101&&!wisp){
    const reserved=run.map?.rooms.flatMap(r=>r.fieldLoot?.map(drop=>drop.relic).filter(Boolean)||[])||[];
    const relic=drawRelic([...(run.items||[]),...reserved],random);
    if(relic)return queue(room,source,point,{type:'fieldRelic',relic});
  }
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
    const potion=random()<(prop.material==='wood'?.18:.06);
    const drop=potion?{type:'fieldPotion',potion:random()<.24?'ward':'heal'}:
      {type:'fieldGold',amount:1+Math.floor(random()*(prop.material==='wood'?6:3))};
    changes.push(...queue(room,source,prop,drop));
  }
  return changes;
}

export function groundLootObjects(state,room){
  return (Array.isArray(room?.fieldLoot)?room.fieldLoot:[]).filter(validDrop).map(drop=>{
    let label;
    if(drop.type==='fieldGear')label=drop.gear.name;
    if(drop.type==='fieldSaddle')label=celestialSaddleName;
    if(drop.type==='fieldPotion')label=potions[drop.potion].name;
    if(drop.type==='fieldGold')label='골드 '+drop.amount;
    if(drop.type==='fieldRelic')label=relics[drop.relic][0];
    const greater=drop.gear?.aff.some(affix=>affix.greater===true);
    if(greater)label='✦ '+label;
    return {...drop,label:label+' 줍기',sourceLabel:label,greater,rar:drop.gear?.rar||({fieldSaddle:'legend',fieldRelic:'rare'})[drop.type],
      slot:drop.gear?.slot,weapon:state.run.weapon};
  });
}

export function claimGroundLoot(state,room,id){
  if(!Array.isArray(room?.fieldLoot))return null;
  const index=room.fieldLoot.findIndex(drop=>drop.id===id&&validDrop(drop));
  if(index<0)return null;
  const run=ensureGear(state),[drop]=room.fieldLoot.splice(index,1);
  const claims=room.fieldLootClaims??=[];
  if(!claims.includes(drop.id)&&claims.length<sourceLimit)claims.push(drop.id);
  if(drop.type==='fieldGear')return {...drop,item:claimFieldGear(state,drop.gear)};
  if(drop.type==='fieldSaddle')run.celestialSaddle=true;
  if(drop.type==='fieldPotion')grantPotion(run,drop.potion);
  if(drop.type==='fieldRelic'){
    if(!Array.isArray(run.items))run.items=[];
    if(run.items.includes(drop.relic)){run.gold+=18;return {...drop,type:'fieldGold',amount:18}}
    run.items.push(drop.relic);
  }
  if(drop.type==='fieldGold')run.gold+=drop.amount;
  return drop;
}
