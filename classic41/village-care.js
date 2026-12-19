import {draughtIds,grantPotion,oilUpgrade,potionCount,potionDescription,potions} from './potions.js';

export const villageStations={
  villageRest:{kind:'rest',title:'쉼터',action:'쉬기'},
  villageSupply:{kind:'supplies',title:'물약 보급소',action:'보급 받기'},
  villageProvision:{kind:'provisions',title:'기도 제단',action:'기도하기'}
};

const prayers={
  shelter:{id:'shelter',label:'보호의 기도',description:'다음 전투방에서 받는 피해 12% 감소',icon:'shield',incomingDamageMultiplier:.88},
  courage:{id:'courage',label:'용기의 기도',description:'다음 전투방에서 공격 피해 10% 증가',icon:'fire',damageMultiplier:1.10}
};
const supplies=[{id:'heal',price:14,icon:'potion-heal'},{id:'ward',price:20,icon:'potion-ward'},
  ...draughtIds.map(id=>({id,price:potions[id].price,icon:'potion-'+id}))];
const progress=run=>(run.clearedChurches?.length||0)+(run.clearedFinals?.length||0);
const inVillage=run=>run.hp>0&&(!run.map&&['hub','complete'].includes(run.phase)||run.phase==='map'&&run.visitingVillage===true);

export function villagePrayer(run){
  return Object.hasOwn(prayers,run.villagePrayer)?prayers[run.villagePrayer]:null;
}

export function villageServiceOptions(run,kind,{mana,maxMana}){
  const ready=inVillage(run);
  if(kind==='rest')return [{id:'refresh',label:'푹 쉬기',description:'생명과 마나를 가득 채웁니다.',icon:'heart',
    price:'무료',disabled:!ready||(run.hp>=run.maxHp&&mana>=maxMana)}];
  if(kind==='supplies'){
    const fasting=!!run.vows?.fasting,received=run.villageReliefStage===progress(run);
    const oil=oilUpgrade(run);
    const gold=Number.isSafeInteger(run.gold)?Math.max(0,run.gold):0;
    const reason=fasting?'금식의 서원 중':oil.maxed?'최대 강화':gold<oil.price?(oil.price-gold)+' 골드 부족':'';
    // A stale tap cannot buy a second attempt. Every roll changes the quote.
    const upgrade={id:'oilUpgrade/'+oil.rank+'/'+oil.misses,label:'기름병 강화',icon:'potion-heal',
      oil,price:oil.price,count:potionCount(run,'heal'),reason,disabled:!ready||!!reason};
    const relief={id:'relief',label:'순례자 몫 받기',icon:'pitcher',price:received?'받음':'무료',disabled:!ready||fasting||received,
      description:fasting?'금식의 서원 중에는 받을 수 없습니다.':'기름병 1개 · 새로운 지역을 정화하면 다시 받을 수 있습니다.'};
    return [upgrade,relief,...supplies.map(({id,price,icon})=>({id,icon,label:potions[id].name,
      price:price+' 골드',count:potionCount(run,id),description:fasting?'금식의 서원 중에는 살 수 없습니다.':potionDescription(run,id),
      disabled:!ready||fasting||!(run.gold>=price)}))];
  }
  if(kind==='provisions')return Object.values(prayers).map(prayer=>({...prayer,price:run.villagePrayer===prayer.id?'준비됨':'무료',
    disabled:!ready||run.phase==='complete'||run.villagePrayer===prayer.id}));
  return [];
}

export function prepareInVillage(run,kind,id,resources,random=Math.random){
  const option=villageServiceOptions(run,kind,resources).find(choice=>choice.id===id&&!choice.disabled);
  if(!option)return '';
  if(kind==='rest'){
    run.hp=run.maxHp;run.mana=resources.maxMana;
    return '생명과 마나가 가득 찼습니다.';
  }
  if(kind==='provisions'){
    run.villagePrayer=id;
    return option.label+' · 다음 전투를 준비했습니다.';
  }
  if(option.oil){
    const {rank,misses,price,chance,next}=option.oil;
    const success=chance===100||random()<chance/100;
    run.gold-=price;
    run.oilRank=rank+Number(success);
    run.oilFailures=success?0:misses+1;
    // Keep both the payment and its result through a retreat. Use entry
    // funds first, then any gold earned since starting this church.
    const entry=run.entryLoadout;
    if(run.visitingVillage&&entry&&entry!==run){
      entry.gold=Math.max(0,(entry.gold||0)-price);
      entry.oilRank=run.oilRank;
      entry.oilFailures=run.oilFailures;
      entry.oilInherited=run.oilInherited;
    }
    return (success?'강화 성공 · '+run.oilRank+'강 · 생명 '+next+' 회복':'강화 실패 · '+rank+'강 유지')+' · −'+price+' 골드';
  }
  if(id==='relief'){
    run.villageReliefStage=progress(run);
    grantPotion(run,'heal');
    return '순례자 몫을 받았습니다 · 기름병 '+potionCount(run,'heal')+'개 보유';
  }
  const supply=supplies.find(item=>item.id===id);
  run.gold-=supply.price;
  grantPotion(run,id);
  return option.label+' 1개 획득 · −'+supply.price+' 골드';
}
