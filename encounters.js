import {CHURCH_IDS} from './campaign.js';

export function isFifthChurch(church, clearedChurches = []) {
  if (!CHURCH_IDS.includes(church) || !Array.isArray(clearedChurches)) return false;
  const cleansed = new Set(clearedChurches.filter(id => CHURCH_IDS.includes(id)));
  return cleansed.size === 4 && !cleansed.has(church);
}

export const falseIncarnationScene = Object.freeze({
  id: 'falseIncarnation',
  speaker: '죄의 근원 · 거짓 현신',
  line: '쓰러진 자의 그림자가 제단을 거슬러 기어오른다. “다섯째 등불은 켜지지 않으리라.”',
  expression: {hero:'alert', other:'anger'}
});

const gold = amount => run => { run.gold = (run.gold || 0) + amount; };
const heal = amount => run => { run.hp = Math.min(run.maxHp, run.hp + amount); };

const encounters = {
  lamp: {
    title: '꺼져 가는 등잔',
    description: '순례자들이 두고 간 등잔 하나가 바람에 떨립니다. 기름을 부으면 잠시 숨을 고를 수 있습니다.',
    label: '등잔에 다가가기',
    choices: [
      {id:'offer', label:'기름 붓기 · 12 골드', description:'최대 생명 +8, 생명 32 회복', gold:12, apply:run=>{run.maxHp+=8;heal(32)(run)}, message:'등잔이 다시 밝혀졌습니다. 최대 생명 +8 · 생명 32 회복'},
      {id:'guard', label:'손으로 불꽃 가리기', description:'생명 12 회복', apply:heal(12), message:'불꽃을 지켰습니다. 생명 12 회복'}
    ]
  },
  traveller: {
    title: '길 잃은 여행자',
    description: '여행자는 순례길을 묻다가 상처를 드러냅니다. 길에는 아직 버려진 창고가 몇 곳 남아 있습니다.',
    label: '여행자에게 말 걸기',
    choices: [
      {id:'share', label:'물약을 건네기', description:'보답으로 38 골드 획득', potions:1, apply:gold(38), message:'여행자가 길을 떠났습니다. 38 골드 획득'},
      {id:'show', label:'안전한 길을 알려 주기', description:'12 골드 획득', apply:gold(12), message:'여행자의 보답 · 12 골드'}
    ]
  },
  oath: {
    title: '잊힌 서원의 돌',
    description: '낮은 돌 제단에 한 문장이 남아 있습니다. 나눌 수 있는 것을 남겨 두고 다음 길을 택하라.',
    label: '서원의 돌 읽기',
    choices: [
      {id:'vow', label:'힘을 바쳐 새기기 · 생명 14', description:'이번 여정의 무기 공격력 +5', hp:14, apply:run=>{run.attackBonus+=5;}, message:'서원을 새겼습니다. 무기 공격력 +5'},
      {id:'pray', label:'소리 내어 읽기', description:'이번 여정의 무기 공격력 +1', apply:run=>{run.attackBonus+=1}, message:'서원의 돌이 빛납니다. 무기 공격력 +1'}
    ]
  },
  snare: {
    title: '비밀 창고',
    description: '무거운 돌판으로 창고를 봉인했습니다. 문을 열면 숨어 있던 경비가 달려듭니다.',
    label: '봉인된 창고 살피기',
    trigger: '돌판 밟기',
    choices: [
      {id:'step', label:'창고 열기', description:'매복을 이기면 68 골드와 물약 2개 획득', battle:true},
      {id:'pass', label:'봉인을 두고 지나가기', description:'열린 길로 순례를 계속합니다.', message:'이곳의 봉인을 그대로 두었습니다.'}
    ]
  }
};

export const encounterIds = Object.keys(encounters);
export const encounterDetails = id => Object.hasOwn(encounters,id) ? encounters[id] : null;
function canChoose(run,choice) {
  return (!choice.gold || run.gold>=choice.gold) && (!choice.potions || run.potions>=choice.potions) && (!choice.hp || run.hp>choice.hp);
}
export function encounterOptions(run,event) {
  const encounter=encounterDetails(event?.id);
  if (!encounter || event.status!=='ready') return null;
  return {title:encounter.title,description:encounter.description,choices:encounter.choices.map(choice=>({
    id:choice.id,label:choice.label,description:choice.description,available:canChoose(run,choice)
  }))};
}
export function chooseEncounter(run,event,id) {
  const choice=encounterDetails(event?.id)?.choices.find(item=>item.id===id);
  if (!choice || event.status!=='ready' || !canChoose(run,choice)) return null;
  if (choice.battle) {
    event.status='active';
    run.phase='combat';
    return {battle:true,message:'숨었던 경비가 창고에서 쏟아져 나옵니다!'};
  }
  if (choice.gold) run.gold-=choice.gold;
  if (choice.potions) run.potions-=choice.potions;
  if (choice.hp) run.hp-=choice.hp;
  choice.apply?.(run);
  event.status='spent';
  return {battle:false,message:choice.message};
}


export function awardAmbush(run,room) {
  room.goldDrop=(room.goldDrop||0)+68;
  run.potions=(run.potions||0)+2;
  room.event.status='spent';
  return '비밀 창고 개방 · 68 골드와 물약 2개';
}
