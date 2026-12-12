import {pilgrimBuild} from './campaign.js';
import {weaponDeck,trainingRank,trainingUpgrades,maxSaddleRank,artUnlocked,artUnlockCard,nextArtUnlock,applyTrainingCard,generalCards,artName,artEffect} from './arts.js';
import {baseMana} from './combat-builds.js';
import {majorGraceCards,graceLink,linkCard} from './major-graces.js';
import {canUseQuickPotion,grantPotion,potionCount,selectedPotion} from './potions.js';
import {discoverableTechniques,equipTechnique,learnOpeningTechnique,legacyTechniqueReplacement,migrateLegacyTechniques,openingTechniques,
  selectedTechnique,techniqueChoices,techniqueOwned,techniquePair,unlockTechnique} from './techniques.js';
import {maxTechniqueRank,migratedTechniqueTrainingPath,normalizeTechniqueTraining} from './technique-training.js';
import {learnTechniqueForm} from './technique-forms.js';
import {missingElements} from './secrets.js';
import {augmentOffers} from './augments.js';
// Slot upgrades persist; experience, grace and consumables belong to a single run.
// Talent ranks are the backbone of repeat journeys, so each rank is felt.
export const talentSteps={hp:20,atk:.08,gold:150,wisdom:.20,guard:.03};
export const UPGRADES = [
  ['hp','강건한 몸','최대 생명 +20',[4,7,10,14,18,24,30]],
  ['atk','연단된 손','무기와 고유기 위력 +8%',[5,8,12,16,20,26,32]],
  ['guard','믿음의 갑주','받는 피해 3% 감소',[6,10,15,21,28]],
  ['potion','기름을 준비한 자','시작 물약 +1',[6,12,18]],
  ['gold','착한 청지기','시작 골드 +150',[4,8,12,16]],
  ['reroll','두루마리 지혜','여정마다 은혜 다시 뽑기 +1',[5,9,14]],
  ['luck','은혜 위에 은혜','열매 카드의 등급 판정 보너스',[8,14,20]],
  ['wisdom','지혜를 얻으라','획득 경험치 +20%',[5,9,13,18]],
  ['covenant','언약궤','장비 각인 칸 +1 (기본 2칸)',[8,14,22,30]],
  ['dash','깊은 숨','대시 충전 +1 (기본 1회) · 독수리 날개와 중첩',[22]],
  ['hope','부활의 소망','여정마다 한 번, 최대 생명 80%로 부활',[30]]
].map(([id,name,description,cost])=>({id,name,description,cost,max:cost.length}));

const GRACES=[
  {id:'vigor',name:'강건함',description:'이번 여정의 최대 생명 +8',tier:'일반',health:8},
  {id:'strength',name:'담대함',description:'이번 여정의 무기 피해 +4%',tier:'일반',attack:.04},
  {id:'provision',name:'여행자의 양식',description:'물약 1개와 골드 12 획득',tier:'일반',potions:1,gold:12},
  {id:'mercy',name:'위로',description:'이후 전투방을 마칠 때마다 생명 2 회복',tier:'일반',heal:2},
  {id:'endurance',name:'견고한 반석',description:'최대 생명 +14, 생명 10 추가 회복',tier:'희귀',health:14,instantHeal:10},
  {id:'zeal',name:'뜨거운 열심',description:'이번 여정의 무기 피해 +8%',tier:'희귀',attack:.08},
  {id:'abundance',name:'넘치는 잔',description:'물약 2개와 골드 28 획득',tier:'희귀',potions:2,gold:28},
  {id:'radiance',name:'새벽의 은혜',description:'최대 생명 +12, 무기 피해 +9%',tier:'전설',health:12,attack:.09},
  {id:'river',name:'생명수의 강',description:'생명 전부 회복, 이후 전투방마다 생명 6 회복',tier:'전설',heal:6,fullHeal:true}
];
const FRUITS=[
  ['love','사랑','기술 재사용 시간 5% 감소'],['joy','희락','범위 기술 반경 +8%'],
  ['peace','화평','첫 기술에 빛의 탄환 추가'],['patience','오래 참음','냉각·소환 지속시간 +15%'],
  ['kindness','자비','빛 조각 흡수 반경 +1.5'],['goodness','양선','이동 속도 +6%'],
  ['faith','충성','전투방 완료 시 생명 3 회복'],['gentle','온유','치명타 확률 +5%'],
  ['restraint','절제','다음 열매 카드의 상위 등급 확률 증가']
].map(([id,name,description])=>({id,name,description,fruit:true}));
const fruitRank=(run,id)=>(run.graces||[]).filter(value=>value===id).length;
// The third pick of one fruit 'blooms' and changes how the pilgrim plays, not just a number.
export const FRUIT_BLOOMS={
  love:'공격 고유기를 쓰면 대시 1회 충전 (재발동 5초)',
  joy:'3단계 모아치기 적중 시 주변에 충격파',
  peace:'빛살 탄환이 적을 2명 더 관통',
  patience:'냉각된 적이 받는 모든 피해 +12%',
  kindness:'빛 조각을 모을 때마다 마나 +1',
  goodness:'대시 후 0.6초 동안 받는 피해 30% 감소',
  faith:'일반 적 이상을 쓰러뜨리면 생명 1 회복',
  gentle:'일반·정예 적에게 치명타를 내면 1초간 노출',
  restraint:'이후 열매 카드가 최소 영웅 등급'
};
export const fruitBlooms=run=>Object.keys(FRUIT_BLOOMS).filter(id=>fruitRank(run,id)>=3);
const gifts=new Map(GRACES.map(g=>[g.id,g]));
const nonnegative=n=>Math.max(0,Math.floor(Number(n)||0));
const rank=(state,id)=>Math.min(UPGRADES.find(u=>u.id===id)?.max||0,nonnegative(state.upgrades?.[id]));
// Roughly one card every two to three combat rooms keeps the build moving.
const xpGoal=level=>150+Math.min(18,level-1)*48;
const roomStudyBonus=10;
export const OMENS={
  fire_rain:{name:'불비',description:'타오르는 바닥이 나타납니다.'},
  frenzy:{name:'광란',description:'적의 움직임과 공격이 빨라집니다.'},
  quake:{name:'지진',description:'갈라진 바닥을 지나면 피해를 입습니다.'},
  locust:{name:'황충',description:'황충이 모인 자리를 피하세요.'},
  rain:{name:'단비',description:'전투를 마치면 최대 생명의 12%를 회복합니다.'}
};
export function rollOmen(kind,random=Math.random){
  if(!['normal','elite','mid','boss'].includes(kind)||random()>=.28)return null;
  const ids=Object.keys(OMENS);
  return ids[Math.min(ids.length-1,Math.floor(random()*ids.length))];
}

export function applyStartingGrowth(state){
  const run=state.run;
  state.upgrades??={};
  run.level=Math.max(1,nonnegative(run.level));
  run.xp=nonnegative(run.xp);
  run.nextXp=xpGoal(run.level);
  run.graces=Array.isArray(run.graces)?run.graces:[];
  run.gracePending=nonnegative(run.gracePending);
  run.bossGracePending=Math.min(run.gracePending,nonnegative(run.bossGracePending));
  run.trainingRefundPending=Math.min(run.gracePending-run.bossGracePending,nonnegative(run.trainingRefundPending));
  run.rerolls=nonnegative(run.rerolls);
  run.gold=nonnegative(run.gold);
  run.potions=nonnegative(run.potions);
  run.wardPotions=potionCount(run,'ward');
  if(!run.growthStarted){
    const hp=talentSteps.hp*rank(state,'hp');
    run.maxHp+=hp;
    if(run.hp>0)run.hp=Math.min(run.maxHp,run.hp+hp);
    run.gold+=talentSteps.gold*rank(state,'gold');
    run.potions+=1+rank(state,'potion');
    grantPotion(run,'ward');
    run.rerolls=Math.max(1,run.rerolls+rank(state,'reroll'));
    run.growthStarted=true;
  }
  return run;
}
export const talentRank=(state,id)=>rank(state,id);
export function upgradeOptions(state){
  const canShop=['hub','complete','defeat'].includes(state.run.phase)&&!state.run.map;
  const bonuses={hp:[talentSteps.hp,''],atk:[100*talentSteps.atk,'%'],guard:[100*talentSteps.guard,'%'],potion:[1,'개'],gold:[talentSteps.gold,''],
    reroll:[1,'회'],luck:[3.5,'%p'],wisdom:[100*talentSteps.wisdom,'%'],covenant:[1,'칸'],dash:[1,'회']};
  return UPGRADES.map(u=>{
    const level=rank(state,u.id),price=u.cost[level]??null;
    const value=n=>u.id==='hope'?(n?'여정당 1회':'없음'):'+'+(n*bonuses[u.id][0])+bonuses[u.id][1];
    const progression=price===null?value(level):value(level)+' → '+value(level+1);
    return {...u,description:u.description+' · 누적 '+progression,level,price,canBuy:canShop&&price!==null&&state.talents>=price};
  });
}
export function buyUpgrade(state,id){
  const choice=upgradeOptions(state).find(o=>o.id===id&&o.canBuy);
  if(!choice)return false;
  const run=applyStartingGrowth(state);
  state.talents-=choice.price;
  state.upgrades[id]=choice.level+1;
  if(id==='hp'){run.maxHp+=talentSteps.hp;if(run.hp>0)run.hp+=talentSteps.hp;}
  // Starting supplies can be claimed immediately at the very beginning of a journey.
  const fresh=run.phase==='hub'&&!run.battleWins&&!run.clearedChurches?.length;
  if(fresh&&id==='gold')run.gold+=talentSteps.gold;
  if(fresh&&id==='potion')run.potions++;
  if(fresh&&id==='reroll')run.rerolls++;
  return true;
}
export function roomExperience(state,room){
  if(!room||room.growthClaimed)return 0;
  const base={normal:9,elite:15,mid:19,boss:27,antipasTrial:27}[room.kind]||0;
  const bonus=room.doorReward==='shard'||room.doorReward==='card'?roomStudyBonus:0;
  return Math.round((base+bonus)*(1+talentSteps.wisdom*rank(state,'wisdom')));
}
export function grantExperience(state,amount){
  const run=state.run;
  if(!(amount>0))return;
  run.graceSeed??=Math.random().toString(36).slice(2);
  run.nextXp=xpGoal(run.level);
  run.xp+=amount;
  while(run.xp>=run.nextXp){
    run.xp-=run.nextXp;run.level++;run.nextXp=xpGoal(run.level);run.gracePending++;
  }
}
export function grantShards(state,room,shards){
  const claimed=new Set(room.shardClaims||[]);
  const previousCount=claimed.size;
  let value=0;
  for(const shard of shards)if(!claimed.has(shard.key)){
    value+=shard.value;claimed.add(shard.key);
    state.run.kills=(state.run.kills||0)+1;
  }
  if(value){
    room.shardClaims=[...claimed];
    const scaled=value*(1+talentSteps.wisdom*rank(state,'wisdom'))+(state.run.xpRemainder||0);
    grantExperience(state,Math.floor(scaled));
    state.run.xpRemainder=scaled%1;
  }
  return claimed.size-previousCount;
}
export function grantRoomGrowth(state,room){
  const total=roomExperience(state,room);
  if(!total)return 0;
  const run=applyStartingGrowth(state);
  room.growthClaimed=true;
  grantExperience(state,total);
  if(['mid','boss','antipasTrial'].includes(room.kind)||room.kind==='elite'&&room.id!=null&&room.id===run.map?.sealRoomId)grantBossGrace(run);
  if(run.map&&run.weapon==='sword'&&!run.clearedChurches.length){
    const first=artUnlocked(run,0),second=artUnlocked(run,1);
    if(room.kind==='normal'&&(!first||!second)&&!run.graces.some(isOpeningGrace)&&
      (!first||!run.map.rooms.some(other=>other.id!==room.id&&other.kind==='normal'&&other.cleared)))run.firstRoomGracePending=true;
    if(room.kind==='elite'&&room.id===run.map.sealRoomId&&!first)applyTrainingCard(run,artUnlockCard(run,0));
  }
  const graceHeal=run.graces.reduce((v,id)=>v+(gifts.get(id)?.heal||0),0);
  const rain=room.omen==='rain'?Math.ceil(run.maxHp*.12):0;
  run.hp=Math.min(run.maxHp,run.hp+graceHeal+rain+(run.items?.includes('mannaJar')?5:0)+Math.round(3*(run.fruitPower?.faith||0)));
  return total;
}
export function grantBossGrace(run){
  run.gracePending=nonnegative(run.gracePending)+1;
  run.bossGracePending=nonnegative(run.bossGracePending)+1;
}

export const skillReworkVersion=1;
const retiredTraining=path=>/^(?:rune[0-4]|(?:first|second)-(?:fire|frost|light)|aurora|haven|brand|still|crown)$/.test(path)||
  /^discipline-(?:flow|counter|script)$/.test(path)||
  /^(?:form|refine):(?:sword|greatsword|bow|scales|wand):[01]:[a-z-]+:[a-z-]+$/.test(path)||
  /^utility-mechanic:(?:sword|greatsword|bow|scales|wand)$/.test(path);
const artCardPath=id=>typeof id==='string'&&id.startsWith('art-')?id.slice(4):null;

function grantCardRefund(run,count){
  if(!count)return;
  run.gracePending=nonnegative(run.gracePending)+count;
  run.trainingRefundPending=nonnegative(run.trainingRefundPending)+count;
  delete run.graceLotIssued;
}

// Older saves kept only the highest of several per-skill mastery ranks.
// The card history can restore the paid steps, but never count a rank twice.
// Only purchases beyond the shared cap become picks, removed from the
// history at the same time so loading the same save again cannot repeat it.
function restoreMasteryCards(run){
  if(!Array.isArray(run.graces))return;
  const paid=new Map(),retained=[];
  for(const id of run.graces){
    const path=artCardPath(id);
    const slot=path&&(path==='summon:host'||path==='summon:might'?'mastery:wand:0':migratedTechniqueTrainingPath(path,run.weapon));
    if(!slot){retained.push(id);continue}
    const count=paid.get(slot)||0;
    if(count>=maxTechniqueRank)continue;
    paid.set(slot,count+1);
    retained.push(path.startsWith('summon:')?id:'art-'+slot);
  }
  for(const [slot,count] of paid)if(count>trainingRank(run,slot)){
    run.artTraining={...run.artTraining,[slot]:count};
  }
  grantCardRefund(run,run.graces.length-retained.length);
  run.graces=retained;
}

export function migrateSkillRework(run,old=run){
  if(old.skillReworkVersion===skillReworkVersion){restoreMasteryCards(run);return}
  run.skillReworkVersion=skillReworkVersion;
  const training={...run.artTraining},overflow={};
  for(const path of Object.keys(training)){
    if(retiredTraining(path))delete training[path];
    else if(Object.hasOwn(generalCards,path)&&trainingRank(run,path)>generalCards[path].maxRank){
      training[path]=generalCards[path].maxRank;
      overflow[path]=trainingRank(run,path)-training[path];
    }
  }
  run.artTraining=training;

  const credited=[0,1].map(slot=>new Set(techniqueChoices(run.weapon,slot)
    .filter(({id})=>techniqueOwned(run,slot,id)).map(({id})=>id)));
  const retained=[];
  let refund=0;
  for(const id of Array.isArray(run.graces)?run.graces:[]){
    const path=artCardPath(id);
    if(path&&(retiredTraining(path)||overflow[path]>0)){
      if(overflow[path]>0)overflow[path]--;
      refund++;
      continue;
    }
    const technique=typeof id==='string'?/^technique-([01])-([a-z-]+)$/.exec(id):null;
    const opening=typeof id==='string'&&run.weapon==='sword'?/^opening-([a-z-]+)$/.exec(id):null;
    if(technique||opening){
      const slot=technique?Number(technique[1]):0;
      const replacement=legacyTechniqueReplacement(run.weapon,slot,technique?.[2]??opening[1]);
      if(replacement!==undefined){
        if(!replacement||credited[slot].has(replacement)){refund++;continue}
        credited[slot].add(replacement);
        retained.push(technique?'technique-'+slot+'-'+replacement:'opening-'+replacement);
        continue;
      }
    }
    const sharedPath=path&&migratedTechniqueTrainingPath(path,run.weapon);
    retained.push(sharedPath?'art-'+sharedPath:id);
  }
  run.graces=retained;
  migrateLegacyTechniques(run);
  grantCardRefund(run,refund);
  restoreMasteryCards(run);
}

// Legacy mages retain their two mastery tracks. The retired alternatives
// become free draft picks once, separate from the three new spell choices.
export function retireMageTechniques(run){
  if(run.weapon!=='scales'||run.spells)return;
  const retained=run.graces.filter(id=>!/^technique-[01]-/.test(id));
  grantCardRefund(run,run.graces.length-retained.length);
  run.graces=retained;
  delete run.techniques;
  delete run.learnedTechniques;
  run.artUnlocks={...run.artUnlocks,first:true,second:true};
}

// Sword technique choices cannot be equipped after promotion. Only those
// cards pay out. Unspent picks, fruit, gifts and the rest of the build stay.
const swordCard=id=>typeof id==='string'&&/^(?:opening-|technique-[01]-|art-unlock-(?:first|second)$)/.test(id);
export function promotionTalents(run){
  if(run.weapon!=='sword')return 0;
  return (run.graces||[]).filter(swordCard).length;
}

export function promoteSwordTraining(run,weapon){
  if(run.weapon!=='sword'||!['greatsword','bow','scales','wand'].includes(weapon))return false;
  normalizeTechniqueTraining(run);
  const training=run.artTraining;
  const paths=new Map([['mastery:sword:0','mastery:'+weapon+':0'],['mastery:sword:1','mastery:'+weapon+':1'],
    ['calling:sword','calling:'+weapon]]);
  for(const [from,to] of paths){
    const earned=trainingRank(run,from);
    if(earned)training[to]=Math.min(from==='calling:sword'?3:maxTechniqueRank,trainingRank(run,to)+earned);
    delete training[from];
  }
  run.graces=(run.graces||[]).filter(id=>!swordCard(id)).map(id=>{
    const path=artCardPath(id);
    const to=path&&paths.get(migratedTechniqueTrainingPath(path,'sword')||path);
    return to?'art-'+to:id;
  });
  const promoted={weapon,artTraining:training};
  normalizeTechniqueTraining(promoted);
  run.artTraining=promoted.artTraining;
  if(run.firstRoomGracePending===true)run.gracePending=nonnegative(run.gracePending)+1;
  delete run.secret;
  delete run.awaitingSecret;
  delete run.techniqueFormLoadout;
  delete run.learnedTechniques;
  delete run.techniques;
  delete run.swordAttackOrigin;
  delete run.swordUtilityOrigin;
  delete run.firstRoomGracePending;
  delete run.firstAttackArtUsed;
  return true;
}
function chooser(seed){
  let n=302889;
  for(const ch of String(seed))n=Math.imul(n^ch.charCodeAt(0),16777619);
  return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
}
const fruitPreview={
  love:['공통','shared','재사용 시간 감소','tempo',5,'%'],
  joy:['공통','shared','범위 효과 반경','burst',8,'%'],
  peace:['공격 고유기','first','추가 빛살 피해 계수','pierce',55,'%'],
  patience:['공통','shared','냉각·소환 지속','frost',15,'%'],
  kindness:['공통','shared','빛 조각 흡수 반경','branch',1.5,'m'],
  goodness:['공통','shared','이동 속도','dash',6,'%'],
  faith:['공통','shared','전투방 회복','heart',3,''],
  gentle:['공통','shared','치명타 확률 보너스','focus',5,'%p'],
  restraint:['공통','shared','열매 등급 판정 가산','light',2.5,'%p']
};
const fruitMultipliers=[1,1.3,1.6,2];
function giftPreview(run,gift){
  if(gift.fruit){
    const [targetLabel,target,behavior,behaviorIcon,amount,unit]=fruitPreview[gift.id];
    const current=run.fruitPower?.[gift.id]||0,after=current+fruitMultipliers[gift.quality];
    const show=n=>'+'+Number((amount*n).toFixed(2))+unit;
    return {target,targetLabel,behavior,behaviorIcon,before:show(current),after:show(after)};
  }
  if(gift.health)return {target:'shared',targetLabel:'공통',behavior:gift.attack?'최대 생명 · 공격 피해 +'+Math.round(gift.attack*100)+'%':
    gift.instantHeal?'최대 생명 · 생명 '+gift.instantHeal+' 추가 회복':'최대 생명',behaviorIcon:'heart',
    before:String(run.maxHp),after:String(run.maxHp+gift.health)};
  if(gift.attack){
    const bonus=(run.graces||[]).reduce((v,id)=>v+(gifts.get(id)?.attack||0),0);
    const show=n=>'+'+Math.round(n*100)+'%';
    return {target:'shared',targetLabel:'공통',behavior:'공격 피해',behaviorIcon:'focus',before:show(bonus),after:show(bonus+gift.attack)};
  }
  if(gift.potions)return {target:'shared',targetLabel:'공통',behavior:'기름병 · 골드 +'+gift.gold,behaviorIcon:'heart',
    before:(run.potions||0)+'개',after:((run.potions||0)+gift.potions)+'개'};
  const recovery=(run.graces||[]).reduce((v,id)=>v+(gifts.get(id)?.heal||0),0);
  return {target:'shared',targetLabel:'공통',behavior:gift.fullHeal?'즉시 완전 회복 · 전투방 회복':'전투방 회복',
    behaviorIcon:'heart',before:'+'+recovery,after:'+'+(recovery+(gift.heal||0))};
}
export const isOpeningGrace=id=>typeof id==='string'&&id.startsWith('opening-');
function techniqueCard(run,slot,technique){
  const card=artUnlockCard(run,slot);
  const pair=techniquePair(run.weapon),other=1-slot;
  const partner=pair[slot]===technique.id&&selectedTechnique(run,other)?.id===pair[other]&&
    techniqueChoices(run.weapon,other).find(entry=>entry.id===pair[other]);
  return {...card,path:'technique-'+slot+'-'+technique.id,name:artName(run,slot,technique),
    description:artEffect(run,slot,technique),technique,techniqueSlot:slot,
    ...(partner?{completesPair:true,synergy:partner.name+' · 함께 장착하면 연계'}:{})};
}
export function graceOptions(state){
  const run=state.run;
  if(run.firstRoomGracePending===true)return openingTechniques().map(technique=>({
    id:'opening-'+technique.id,openingTechnique:true,art:techniqueCard(run,0,technique)
  }));
  if(!run.gracePending)return [];
  const random=chooser([run.graceSeed||'journey',run.graceRoll||0,run.graces?.length||0].join('/'));
  const luck=rank(state,'luck');
  const pool=weaponDeck(run),choices=[];
  const unlock=nextArtUnlock(run);
  const wounded=run.hp<run.maxHp*.46;
  const refund=run.trainingRefundPending>0;
  const boss=!refund&&run.bossGracePending>0;
  const major=majorGraceCards(run).filter(card=>card.path!=='major-gravity'||artUnlocked(run,1));
  if(unlock)choices.push({id:'art-'+unlock.path,art:unlock});
  const offerArt=(candidates,deck=pool)=>{
    const art=candidates[Math.floor(random()*candidates.length)];
    if(!art)return;
    const index=deck.indexOf(art);
    if(index>=0)deck.splice(index,1);
    choices.push({id:'art-'+art.path,art});
  };
  const link=boss&&graceLink(run);
  if(link&&!trainingRank(run,link.path)){
    const art=linkCard(link);
    choices.push({id:'art-'+art.path,art});
  }
  if(boss&&major.length&&choices.length<2){
    offerArt(major,major);
    const otherRank=major.filter(card=>card.rank!==choices.at(-1).art?.rank);
    if(choices.length<2&&major.length)offerArt(otherRank.length?otherRank:major,major);
  }
  // Keep a route to deepen an existing choice alongside the vision branch
  // and a free choice. Opening and boss rewards keep their own priorities.
  if(!boss&&!unlock){
    const upgrades=trainingUpgrades(run,pool);
    if(upgrades.length)offerArt(upgrades);
  }
  const awakenings=Math.max(0,(boss?3:2)-choices.length);
  const excluded=new Set(choices.filter(c=>c.art.augment).map(c=>c.art.augmentId));
  for(const art of augmentOffers(run,random,awakenings,excluded,missingElements(run)))choices.push({id:'art-'+art.path,art});
  if(choices.length<3){
    const discoveries=[0,1].filter(slot=>artUnlocked(run,slot)).flatMap(slot=>
      discoverableTechniques(run,slot).filter(technique=>!techniqueOwned(run,slot,technique.id))
        .map(technique=>techniqueCard(run,slot,technique)));
    const mastery=pool.filter(card=>card.mastery);
    const general=pool.filter(card=>card.general||card.path==='saddle');
    const roll=random();
    if(discoveries.length&&roll<.3){
      const discovery=discoveries[Math.floor(random()*discoveries.length)];
      choices.push({id:discovery.path,art:discovery});
    }else if(mastery.length&&roll<.56)offerArt(mastery);
    else if(general.length&&roll<.76)offerArt(general);
  }
  if(choices.length<3&&(wounded||random()<.3)){
    const roll=random(),tier=roll>=.98?'전설':roll>=.80?'희귀':'일반';
    const deck=GRACES.filter(gift=>gift.tier===tier&&(!wounded||gift.health||gift.potions||gift.fullHeal));
    const gift=deck[Math.floor(random()*deck.length)];
    if(gift)choices.push({...gift,...giftPreview(run,gift)});
  }
  const fruits=FRUITS.filter(f=>fruitRank(run,f.id)<3&&(f.id!=='peace'||artUnlocked(run,0)));
  while(choices.length<3){
    const deck=fruits.length?fruits:GRACES.filter(g=>!choices.some(c=>c.id===g.id));
    const i=Math.floor(random()*deck.length),gift=deck[i];
    if(fruits.length){
      fruits.splice(i,1);
      const roll=random()+luck*.035+(run.fruitPower?.restraint||0)*.025;
      const rolled=roll>.97?3:roll>.84?2:roll>.54?1:0;
      const quality=fruitRank(run,'restraint')>=3?Math.max(2,rolled):rolled;
      const step=fruitRank(run,gift.id)+1;
      const card={...gift,quality,tier:['일반','희귀','영웅','전설'][quality],fruitStep:step,
        ...(step===3?{bloom:FRUIT_BLOOMS[gift.id]}:{})};
      choices.push({...card,...giftPreview(run,card)});
    }else choices.push({...gift,...giftPreview(run,gift)});
  }
  return choices;

}
export function prepareGraceLot(run){
  if(run.firstRoomGracePending===true||!run.gracePending||run.graceLotIssued)return false;
  run.graceLotIssued=true;
  if(!run.rerolls)run.rerolls=1;
  return true;
}
export function rerollGrace(state){
  const run=state.run;
  if(run.firstRoomGracePending===true||!run.gracePending||!run.rerolls)return false;
  run.rerolls--;run.graceRoll=(run.graceRoll||0)+1;return true;
}
export function chooseGrace(state,id){
  const g=graceOptions(state).find(o=>o.id===id);
  if(!g)return false;
  const run=applyStartingGrowth(state);
  if(g.openingTechnique){
    const selected=g.art.technique.id;
    if(artUnlocked(run,0)){
      if(!techniqueOwned(run,0,selected)&&!unlockTechnique(run,0,selected))return false;
      if(!equipTechnique(run,0,selected))return false;
    }else if(!learnOpeningTechnique(run,selected))return false;
  }else if(g.art?.technique){
    if(!unlockTechnique(run,g.art.techniqueSlot,g.art.technique.id))return false;
  }else if(g.art?.transformation){
    if(!learnTechniqueForm(run,g.art.techniqueSlot,g.art.id))return false;
  }else if(g.art&&!applyTrainingCard(run,g.art))return false;
  if(g.fruit){
    run.fruitPower??={};
    run.fruitPower[id]=(run.fruitPower[id]||0)+fruitMultipliers[g.quality];
  }
  run.cardNames??=[];const name=g.art?.name||g.name;if(!run.cardNames.includes(name))run.cardNames.push(name);
  if(g.openingTechnique){delete run.firstRoomGracePending;if(!run.secret)run.awaitingSecret=true}
  else{
    if(run.trainingRefundPending>0)run.trainingRefundPending--;
    else if(run.bossGracePending>0)run.bossGracePending--;
    run.gracePending--;
    delete run.graceLotIssued;
  }
  run.graces.push(id);
  run.maxHp+=g.health||0;
  run.hp=g.fullHeal?run.maxHp:Math.min(run.maxHp,run.hp+(g.health||0)+(g.instantHeal||0));
  run.potions+=g.potions||0;run.gold+=g.gold||0;
  return true;
}
export function growthHero(state){
  const run=state.run;
  return {
    secret:run.secret,artTraining:run.artTraining||{},
    artUnlocks:run.artUnlocks,spells:run.spells,
    techniqueFormLoadout:run.techniqueFormLoadout,
    techniques:run.techniques,learnedTechniques:run.learnedTechniques,
    swordAttackOrigin:run.swordAttackOrigin,swordUtilityOrigin:run.swordUtilityOrigin,
    mountTier:Math.min(maxSaddleRank,trainingRank(run,'saddle')),
    maxMana:baseMana(run.level)+pilgrimBuild(state.pilgrim?.gender).mana,
    damageMultiplier:1+talentSteps.atk*rank(state,'atk')+(run.graces||[]).reduce((v,id)=>v+(gifts.get(id)?.attack||0),0),
    maxDashes:1+rank(state,'dash'),
    reviveAvailable:rank(state,'hope')>0&&!run.reviveUsed,
    talentDefense:talentSteps.guard*rank(state,'guard')
  };
}
export function useRevive(state){
  if(!growthHero(state).reviveAvailable)return false;
  const run=state.run;run.reviveUsed=true;run.hp=Math.max(1,Math.ceil(run.maxHp*.8));return true;
}
export function consumePotion(state,currentHp=state.run.hp){
  const run=state.run;
  if(run.vows?.fasting||!run.potions||currentHp<=0||currentHp>=run.maxHp)return 0;
  const heal=Math.min(run.maxHp-currentHp,Math.ceil(run.maxHp*(run.items?.includes('pitcher')?.45:.35)));
  run.potions--;run.hp=currentHp+heal;return heal;
}

export function consumeQuickPotion(state,hp,inCombat,wardActive=false){
  if(!canUseQuickPotion(state,hp,inCombat,wardActive))return null;
  const id=selectedPotion(state);
  if(id==='heal')consumePotion(state,hp);
  else state.run.wardPotions=potionCount(state.run,id)-1;
  return id;
}
