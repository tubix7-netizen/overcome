import {journeyTotals} from './pilgrimage-legacy.js';
import {claimFieldGear,rollFieldGear} from './equipment.js';
import {grantPotion} from './potions.js';

const hasSpace=(count=0)=>Number.isSafeInteger(count)&&count>=0&&count<Number.MAX_SAFE_INTEGER;
const recipes=[
  {id:'satchel',name:'피난길 약낭',requirement:1,gold:20,oil:1,
    description:'들꿀과 바람의 향유를 1개씩 만듭니다.',
    blocked:run=>run.vows?.fasting?'금식의 서원 중':
      !hasSpace(run.strideFlasks)||!hasSpace(run.galeFlasks)?'물약 보유 한도':'',
    make({run}){
      grantPotion(run,'stride');
      grantPotion(run,'gale');
      return '들꿀 1개와 바람의 향유 1개를 만들었습니다.';
    }},
  {id:'lot',name:'순례자의 제비',requirement:3,gold:45,dust:1,
    description:'은혜를 다시 뽑을 기회를 1회 얻습니다.',
    blocked:run=>hasSpace(run.rerolls)?'':'제비 보유 한도',
    make({run}){
      run.rerolls=(run.rerolls??0)+1;
      return '제비 1개를 만들었습니다. 은혜 다시 뽑기 '+run.rerolls+'회 보유';
    }},
  {id:'boots',name:'길잡이의 신발',requirement:6,gold:420,dust:6,
    description:'정금 옵션이 붙은 영웅 등급 이상의 길잡이 신발을 만듭니다.',
    blocked:run=>hasSpace(run.gearSerial)?'':'장비 보유 한도',
    make(state){
      const item=rollFieldGear(state,Math.random,{quality:'epic',family:'wayfarer',slot:'boots',greater:true});
      return claimFieldGear(state,item)&&item.name+' 제작 완료 · 가방에 보관했습니다.';
    }}
];

function blocked(run,recipe){
  // A checkpoint visit can be rolled back to its entry loadout.
  if(run?.phase!=='hub'||run.map||run.visitingVillage||!(run.hp>0))return '마을에 복귀한 뒤 제작 가능';
  const reason=recipe.blocked(run);
  if(reason)return reason;
  if(recipe.oil&&(!Number.isSafeInteger(run.potions)||run.potions<recipe.oil))return '기름병 '+recipe.oil+'개 필요';
  if(recipe.dust&&(!Number.isSafeInteger(run.goldDust)||run.goldDust<recipe.dust))return '정금 '+recipe.dust+'개 필요';
  if(!Number.isSafeInteger(run.gold)||run.gold<recipe.gold)return recipe.gold+' 골드 필요';
  return '';
}

export function craftOptions(state){
  const {bosses}=journeyTotals(state);
  return recipes.map(recipe=>{
    const {id,name,description,requirement,gold,oil,dust}=recipe;
    const costLabel=gold+' 골드 · '+(oil?'기름병 '+oil:'정금 '+dust)+'개';
    const unlocked=bosses>=requirement;
    const reason=unlocked?blocked(state.run,recipe):'지역 보스 누적 '+requirement+'회 처치 필요';
    return {id,name,description,requirement,unlocked,costLabel,canCraft:!reason,reason};
  });
}

export function craftLegacy(state,id){
  const recipe=recipes.find(entry=>entry.id===id);
  if(!recipe||journeyTotals(state).bosses<recipe.requirement||blocked(state.run,recipe))return false;
  const receipt=recipe.make(state);
  if(!receipt)return false;
  const {run}=state;
  run.gold-=recipe.gold;
  if(recipe.oil)run.potions-=recipe.oil;
  if(recipe.dust)run.goldDust-=recipe.dust;
  return receipt;
}
