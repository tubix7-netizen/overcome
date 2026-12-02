import {legends} from './treasures.js';
// Equipment belongs to the current journey. The permanent temple progression lives in growth.js.
const slots={weapon:['무기','atk'],helm:['투구','hp'],armor:['갑옷','dr'],belt:['허리띠','crit'],boots:['신발','spd'],shield:['방패','dr']};
export const gearSlotNames=Object.fromEntries(Object.entries(slots).map(([id,[name]])=>[id,name]));
const attributes={atk:['공격력',.03,.07],hp:['최대 생명',10,24],dr:['피해 감소',.03,.06],crit:['치명타 확률',.02,.05],critDmg:['치명타 피해',.1,.22],aspd:['공격속도',.04,.09],spd:['이동속도',.03,.07],cdr:['기술 재사용 감소',.04,.09],ls:['흡혈',.005,.012],gold:['골드 획득',.08,.18],skill:['기술 피해',.08,.16],faith:['믿음의 방패',1,1]};
Object.assign(attributes,{
  frostStrike:['냉각 대상 피해',.10,.20],rushSpeed:['대시 후 2초 공격속도',.11,.25],
  finisher:['모아치기 피해',.08,.18],nova:['폭발 반경',.05,.12]
});
const rarity={common:['일반',1,0,8,'청동'],rare:['희귀',1.15,1,20,'은'],epic:['영웅',1.3,2,45,'수정'],legend:['전설',1.55,3,90,'진주'],set:['전신갑주',1.5,2,80,'']};
const setPieces={belt:['진리의 허리띠',{crit:.08,critDmg:.2}],armor:['의의 흉배',{dr:.1,hp:30}],boots:['평안의 복음의 신',{spd:.1,cdr:.08}],shield:['믿음의 방패',{dr:.06,faith:1}],helm:['구원의 투구',{hp:45,ls:.01}],weapon:['성령의 검',{atk:.2,aspd:.08}]};
const weaponName={sword:'검',bow:'활',wand:'완드',greatsword:'큰 칼',scales:'저울'};
const checkedRuns = new WeakSet();
const integer=n=>Number.isFinite(Number(n))?Math.max(0,Math.floor(Number(n))):0;
const choose=(a,r)=>a[Math.min(a.length-1,Math.floor(r()*a.length))];
function itemId(run){return 'gear-'+(++run.gearSerial);}
function rollAffix(k,scale,random){
  const [,low,high]=attributes[k],roll=random(),tier=Math.min(3,1+Math.floor(roll*3));
  const round=value=>k==='hp'?Math.round(value):Number(value.toFixed(4));
  return {k,tier,v:round((low+roll*(high-low))*scale),
    low:round((low+(tier-1)*(high-low)/3)*scale),high:round((low+tier*(high-low)/3)*scale)};
}
function makeItem(run,r,quality){
  const depth=(run.clearedChurches?.length||0)+(run.clearedFinals?.length||0);
  const roll=r();const tier=quality||(roll<.52?'common':roll<.83?'rare':roll<.96?'epic':'legend');
  const slot=choose(Object.keys(slots),r), mul=1+depth*.08;
  const item={slot,rar:tier,id:itemId(run),name:'',level:0,aff:[]};
  if(tier==='set'){
    item.name=setPieces[slot][0];
    item.aff=Object.entries(setPieces[slot][1]).map(([k,v])=>({k,v:k==='hp'?Math.round(v*mul):k==='faith'?v:v*mul}));
  }else{
    item.name=rarity[tier][4]+' '+(slot==='weapon'?(weaponName[run.weapon]||'검'):slots[slot][0]);
    const keys=[slots[slot][1]];if(slot==='armor')keys.push('hp');
    for(let i=0;i<rarity[tier][2];i++)keys.push(choose(Object.keys(attributes).filter(k=>k!=='faith'&&!keys.includes(k)),r));
    item.aff=keys.map(k=>rollAffix(k,rarity[tier][1]*mul,r));
  }
  if(tier==='legend'){item.legend=choose([ ...Object.keys(legends),...(run.extracted||[]) ],r);item.name=legends[item.legend][0]+' · '+slots[slot][0]}
  return item;
}
function validItem(i){return i && typeof i.id==='string' && typeof i.name==='string' && Object.hasOwn(slots,i.slot) && Object.hasOwn(rarity,i.rar) && Array.isArray(i.aff) && i.aff.every(a=>a&&Object.hasOwn(attributes,a.k)&&Number.isFinite(a.v)&&a.v>=0);}
function statSum(run){
  const sum={};let set=0;
  for(const i of run.inventory){
    if(run.equipment[i.slot]!==i.id)continue;
    if(i.rar==='set')set++;
    for(const a of i.aff)sum[a.k]=(sum[a.k]||0)+a.v*(a.k==='faith'?1:1+.2*integer(i.level));
  }
  const health=Math.round(((sum.hp||0)+(set>=2?25:0))*(set>=6?1.15:1));
  return {frostStrike:sum.frostStrike||0,rushSpeed:sum.rushSpeed||0,finisher:sum.finisher||0,nova:sum.nova||0,legendPowers:run.inventory.filter(i=>run.equipment[i.slot]===i.id&&Object.hasOwn(legends,i.legend)).map(i=>i.legend),attackBonus:Math.round(20*((sum.atk||0)+(set>=4?.1:0)+(set>=6?.15:0))),maxHpBonus:health,defense:Math.min(.68,(sum.dr||0)+(set>=4?.1:0)+(set>=6?.15:0)),speedBonus:(sum.spd||0)+(set>=6?.08:0),critChance:Math.min(.65,sum.crit||0),critDamage:sum.critDmg||0,attackSpeed:(sum.aspd||0)+(set>=6?.15:0),cooldownReduction:Math.min(.5,sum.cdr||0),lifeSteal:sum.ls||0,goldBonus:sum.gold||0,skillDamage:sum.skill||0,faithShield:!!sum.faith,fullArmor:set>=6,setCount:set};
}
function reconcileHealth(run){
  const next=statSum(run).maxHpBonus,previous=integer(run.gearHealth);
  if(Number.isFinite(run.maxHp)){run.maxHp=Math.max(1,run.maxHp+next-previous);run.hp=Math.min(run.hp,run.maxHp);}
  run.gearHealth=next;
}
export function ensureGear(state){
  const run=state.run;
  if(!Array.isArray(run.inventory))run.inventory=[];
  if(!run.equipment||typeof run.equipment!=='object'||Array.isArray(run.equipment))run.equipment={};
  run.gearSerial=integer(run.gearSerial);run.gold=integer(run.gold);run.potions=integer(run.potions);
  if(!checkedRuns.has(run)){
    run.inventory=run.inventory.filter(validItem);
    for(const i of run.inventory){
      const serial=Number(i.id.match(/^gear-(\d+)$/)?.[1]);
      if(Number.isSafeInteger(serial))run.gearSerial=Math.max(run.gearSerial,serial);
    }
    if(!run.gearVendors||typeof run.gearVendors!=='object'||Array.isArray(run.gearVendors))run.gearVendors={};
    for(const [key,stock] of Object.entries(run.gearVendors)){
      if(!Array.isArray(stock))delete run.gearVendors[key];
      else run.gearVendors[key]=stock.filter(validItem);
    }
    if(!state.legacyGearImported && state.legacySource?.run?.build){
      const b=state.legacySource.run.build;
      const byUid=new Map();
      for(const [equipped,items] of [[true,Object.values(b.equip||{})],[false,b.bag||[]]]){
        if(!Array.isArray(items))continue;
        for(const old of items){
          if(!old||!Array.isArray(old.aff))continue;
          let i=old.uid==null?null:byUid.get(String(old.uid));
          if(!i){
            i={id:itemId(run),slot:old.slot,name:old.name,rar:old.rar,aff:old.aff.map(a=>({k:a.k,v:a.v})),level:0};
            if(!validItem(i))continue;
            if(old.uid!=null)byUid.set(String(old.uid),i);
            run.inventory.push(i);
          }
          if(equipped)run.equipment[i.slot]=i.id;
        }
      }
      state.legacyGearImported=true;
    }
    const existing=[...run.inventory,...Object.values(run.gearVendors).flat(),...(run.map?.rooms||[]).map(q=>q.lootGear).filter(Boolean)];
    for(const i of existing)if(i.rar==='legend'&&!Object.hasOwn(legends,i.legend)){
      const ids=Object.keys(legends),hash=[...i.id].reduce((h,c)=>(Math.imul(h,31)+c.charCodeAt(0))>>>0,0);
      i.legend=ids[hash%ids.length];
    }
    run.gearReady=true;
    reconcileHealth(run);
    checkedRuns.add(run);
  }
  return run;
}
export function gearStats(state){return statSum(ensureGear(state));}
function affixLines(i){return i.aff.map(({k,v,tier,low,high})=>{
  const value=v*(k==='faith'?1:1+.2*integer(i.level));
  const fmt=n=>k==='hp'?String(Math.round(n)):Number((100*n).toFixed(1))+'%';
  const level=1+.2*integer(i.level);
  const range=tier&&Number.isFinite(low)&&Number.isFinite(high)?' 〔'+tier+'등급 '+fmt(low*level)+'–'+fmt(high*level)+'〕':'';
  return k==='faith'?'탄환 방어':attributes[k][0]+' +'+fmt(value)+range;
});}
function description(i){return affixLines(i).join(' · ');}
function present(run,i){
  const lines=affixLines(i);
  return {...i,slotName:gearSlotNames[i.slot],rarity:rarity[i.rar][0],affixLines:lines,
    description:[...lines,legends[i.legend]?.[1]].filter(Boolean).join(' · '),equipped:run.equipment[i.slot]===i.id};
}
const compareLabels={frostStrike:'냉각 대상 피해',rushSpeed:'대시 후 공격속도',finisher:'모아치기 피해',nova:'폭발 반경',attackBonus:'공격력',maxHpBonus:'최대 생명',defense:'피해 감소',speedBonus:'이동 속도',critChance:'치명타 확률',critDamage:'치명타 피해',attackSpeed:'공격 속도',cooldownReduction:'기술 재사용 감소',lifeSteal:'흡혈',goldBonus:'골드 획득',skillDamage:'기술 피해',faithShield:'탄환 방어',setCount:'세트 부위'};
export function compareGear(state,item,{remove=false}={}){
  const run=ensureGear(state),before=statSum(run);
  const after=statSum({...run,equipment:{...run.equipment,[item.slot]:remove?null:item.id}});
  const changes=Object.entries(compareLabels).flatMap(([key,label])=>{
    const delta=after[key]-before[key];
    if(!delta)return [];
    const percent=!['attackBonus','maxHpBonus','faithShield','setCount'].includes(key);
    const amount=Number((Math.abs(delta)*(percent?100:1)).toFixed(1));
    return [{up:delta>0,text:(delta>0?'↑ ':'↓ ')+label+(delta>0?' +':' −')+amount+(percent?'%':'')}];
  });
  for(const [id,[name,effect]] of Object.entries(legends)){
    const had=before.legendPowers.includes(id),has=after.legendPowers.includes(id);
    if(had!==has)changes.push({up:has,text:(has?'↑ 획득 · ':'↓ 상실 · ')+name+'　'+effect});
  }
  if(before.fullArmor!==after.fullArmor)changes.push({up:after.fullArmor,text:(after.fullArmor?'↑ 획득':'↓ 상실')+' · 전신갑주 완성 효과'});
  return changes;
}
export function inventoryItems(state){const run=ensureGear(state);return run.inventory.map(i=>present(run,i));}
export function equipItem(state,id){
  const run=ensureGear(state),item=run.inventory.find(i=>i.id===id);if(!item)return false;
  if(run.equipment[item.slot]===id)delete run.equipment[item.slot];else run.equipment[item.slot]=id;
  reconcileHealth(run);return true;
}
export function earnLoot(state,roomOrKind,options={}){
  const random=typeof options==='function'?options:(options.random||Math.random);
  const run=ensureGear(state),room=typeof roomOrKind==='object'?roomOrKind:null,kind=room?.kind||roomOrKind;
  const base={normal:25,elite:35,mid:38,boss:42,treasure:20}[kind];
  if(!base||room?.gearClaimed)return {gold:0,item:null};
  const gold=Math.round(base*(1+random()*.4)*(1+statSum(run).goldBonus));
  if(room&&options.deferGold)room.goldDrop=(room.goldDrop||0)+gold;
  else run.gold+=gold;
  let item=null;
  if(kind!=='normal'||room?.doorReward==='gear'||random()<.20){
    const odds=random(),strong=['elite','mid','boss'].includes(kind);
    let quality=kind==='boss'&&run.clearedChurches.length===1?'legend':kind==='elite'?(odds<.10?'set':odds<.22?'legend':'epic'):strong?(odds<.10?'set':odds<.20?'legend':odds<.48?'epic':'rare'):null;
    if(run.tribulation&&quality!=='legend'&&random()<Math.min(.60,.04*run.tribulation))quality='legend';
    const made=makeItem(run,random,quality);
    if(room&&options.deferItem)room.lootGear=made;
    else run.inventory.push(made);
    item=present(run,made);
  }
  if(room)room.gearClaimed=true;
  return {gold,item};
}
export function claimLoot(state,room){
  if(!validItem(room?.lootGear))return null;
  const run=ensureGear(state),item=room.lootGear;
  delete room.lootGear;
  if(run.inventory.some(owned=>owned.id===item.id))return null;
  run.inventory.push(item);
  return present(run,item);
}
const supplies=[{id:'potion',name:'회복 물약',cost:35,description:'최대 생명의 35% 회복 · 가방에 보관'},{id:'bread',name:'생명의 떡',cost:25,description:'지금 생명 40 회복'},{id:'reroll',name:'제비뽑기',cost:30,description:'은혜 다시 뽑기 +1회'}];
function merchant(run){
  const key=(run.church||'village')+'/'+(run.map?.current??'gate');
  run.gearVendors??={};
  if(!run.gearVendors[key])run.gearVendors[key]=[makeItem(run,Math.random,'rare'),makeItem(run,Math.random,Math.random()<.12?'set':'epic')];
  return run.gearVendors[key];
}
export function shopOffers(state){const run=ensureGear(state);return [...supplies,...merchant(run).map(i=>({id:i.id,name:i.name,description:rarity[i.rar][0]+' · '+description(i),cost:rarity[i.rar][3]*3}))];}
export function buyOffer(state,id){
  const run=ensureGear(state),offer=shopOffers(state).find(o=>o.id===id);
  if(!offer || run.gold<offer.cost || (id==='bread'&&run.hp>=run.maxHp))return false;
  if(id==='potion')run.potions++;else if(id==='bread')run.hp=Math.min(run.maxHp,run.hp+40);
  else if(id==='reroll')run.rerolls=integer(run.rerolls)+1;
  else {const stock=merchant(run),pos=stock.findIndex(i=>i.id===id);if(pos<0)return false;run.inventory.push(stock.splice(pos,1)[0]);}
  run.gold-=offer.cost;return true;
}
export function workshopOffers(state){
  const run=ensureGear(state);return run.inventory.filter(i=>integer(i.level)<5).map(i=>({id:i.id,name:i.name,cost:18+12*integer(i.level),level:integer(i.level),description:'모든 장비 옵션이 기본 수치의 20%만큼 증가합니다.'}));
}
export function upgradeItem(state,id){
  const run=ensureGear(state),offer=workshopOffers(state).find(o=>o.id===id);if(!offer||run.gold<offer.cost)return false;
  const item=run.inventory.find(i=>i.id===id);item.level=offer.level+1;run.gold-=offer.cost;reconcileHealth(run);return true;
}
export function salvageGear(state,id){
  const run=ensureGear(state),i=run.inventory.findIndex(o=>o.id===id&&run.equipment[o.slot]!==id);
  if(i<0||run.phase!=='map')return false;
  const [item]=run.inventory.splice(i,1);
  const shards={common:1,rare:2,epic:4,set:5,legend:7}[item.rar];
  run.goldDust=(run.goldDust||0)+shards;
  if(item.legend&&Object.hasOwn(legends,item.legend)){
    run.extracted??=[];
    if(!run.extracted.includes(item.legend))run.extracted.push(item.legend);
  }
  return true;
}
export function reforgeGear(state,id,index,random=Math.random){
  const run=ensureGear(state),item=run.inventory.find(o=>o.id===id);
  if(!item||!Number.isInteger(index)||!item.aff[index]||item.rar==='set'||run.phase!=='map')return false;
  const cost=2+(item.reforges||0);
  if(!(run.goldDust>=cost))return false;
  const current=item.aff[index],keys=Object.keys(attributes).filter(k=>k!=='faith'&&k!==current.k&&!item.aff.some(a=>a.k===k));
  const key=choose(keys,random);
  item.aff[index]=rollAffix(key,rarity[item.rar][1],random);
  run.goldDust-=cost;item.reforges=(item.reforges||0)+1;reconcileHealth(run);
  return true;
}
export function sellItem(state,id){
  const run=ensureGear(state),idx=run.inventory.findIndex(i=>i.id===id);if(idx<0)return false;
  const i=run.inventory[idx];if(run.equipment[i.slot]===id)return false;
  run.gold+=Math.max(1,Math.round(rarity[i.rar][3]*(1+.2*integer(i.level))*.5));run.inventory.splice(idx,1);return true;
}
