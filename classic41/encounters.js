import {CHURCH_IDS} from './campaign.js';
import {grantPotion,potionCount} from './potions.js';
import {relics,drawRelic} from './treasures.js';
import {roomRandom} from './pilgrimage-economy.js';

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

function relicExchange(run,seed){
  const owned=Array.isArray(run.items)?run.items.filter(id=>Object.hasOwn(relics,id)):[];
  const random=roomRandom(seed,'reliquary exchange');
  const payment=owned[Math.floor(random()*owned.length)];
  const choices=[],seen=[...owned];
  for(const path of [['cinder','trumpet','sandal','dove'],['echo','prism','lampOil','lampstand','almond']]){
    const pool=path.filter(id=>!seen.includes(id));
    const id=pool[Math.floor(random()*pool.length)]||drawRelic(seen,random);
    if(!id)break;
    seen.push(id);
    choices.push({
      id,label:relics[id][0]+' 받기',description:(payment?'교환에 쓸 유물은 '+relics[payment][0]+'입니다. ':'정금 3개를 건넵니다. ')+relics[id][1],
      dust:payment?0:3,apply:run=>{run.items=[...owned.filter(id=>id!==payment),id];},
      message:relics[id][0]+' 획득'
    });
  }
  choices.push({id:'leave',label:'뚜껑 닫기',description:'거래를 그만둡니다.',message:'유물이 든 나무함을 닫았습니다.'});
  return choices;
}

function surveyChoices(run,seed){
  const rooms=run.map?.rooms.filter(room=>room.kind==='normal'&&!room.cleared&&!room.hiddenCache)||[];
  const branches=rooms.filter(room=>room.neighbors.length===1);
  const pool=branches.length?branches:rooms;
  const room=pool[Math.floor(roomRandom(seed,'survey cache')()*pool.length)];
  const choices=[];
  if(room)choices.push({
    id:'mark',label:'창고 위치 표시 · 18 골드',
    description:`지도 ${room.y+1}행 ${room.x+1}열에 표식. 전투를 끝내면 유물 상자가 드러납니다.`,
    gold:18,apply:()=>{room.hiddenCache=true;room.surveyedCache=true;},message:'지도에 유물이 숨은 방을 표시했습니다.'
  });
  choices.push({id:'copy',label:'보급 경로 건네기',description:'포도주 부대와 정산 달란트 1개를 받습니다.',
    apply:run=>{grantPotion(run,'ward');run.talentCache=(run.talentCache||0)+1;},message:'포도주 부대 +1 · 정산 달란트 +1'});
  return choices;
}

const rareExchanges={
  dawnWatch:['파수병','종이 한 번 더 울리면 저들이 계단까지 올라올 거요.','그때까지 여기서 종줄을 지키면 되겠군요.'],
  ivory:['달빛 순례자','내겐 이 길이 익숙하지만 저 고갯길은 처음이군. 짐을 줄이고 싶네.','무엇을 가져오셨는지 봐도 될까요?'],
  archive:['기록지기','마지막 서랍이 녹슬었어. 힘으로 당기면 안의 종이가 찢어질 거야.','홈이 보입니다. 정금 조각을 써 볼까요?'],
  cistern:['물을 긷는 이','귀를 대 보렴. 저 아래 아직 물이 흘러.','돌을 들 힘이 남았는지 먼저 살펴보죠.'],
  caravan:['보급 짐꾼','행렬이 저 고개를 넘기 전에 다시 걸어야 하는데, 발이 이 모양이네.','잠시 짐을 내려놓으세요. 제 가방을 살펴볼게요.'],
  sealedForge:['풀무지기','오래 꺼졌던 불인데, 안에서 쇠붙이 구르는 소리가 났네.','저 문을 열면 무엇이 나올지 모르겠군요.'],
  ashAltar:['잿길의 순례자','나도 이 불 앞에서 오래 망설였어. 자네는 무엇을 걸 텐가?','돌아갈 길까지 생각하고 고르겠습니다.'],
  reliquary:['메아리를 모으는 노인','짐 속에서 오래 울린 물건이 있나? 내 것과 바꿀 수 있지.','무엇을 내어 주실 건지 먼저 들려주세요.'],
  lostSurvey:['길을 재는 이','이 표시를 그린 뒤에 길이 무너졌어. 그 밑에 아직 짐이 남았을 거야.','표시를 옮겨 적으면 다시 찾을 수 있겠군요.'],
  wilderness:['낯선 이','이 금을 보게. 그대가 원하던 힘도 여기 있지. 잠깐 무릎만 꿇으면 되네.','제가 섬길 분은 따로 있습니다.'],
  crackedMint:['주조터지기','풀무가 갈라졌어. 남은 금속이 식기 전에 결정해야 해.','손을 뻗기 전에, 어디가 가장 뜨거운지 알려 주세요.']
};
export const ordealEncounterId='watchTrial';
const watchTrials={
  sweep:{waves:[['shade','shade','shade','wisp','wisp','wisp']],growthKind:'normal',gold:56,heal:true,ward:true,
    start:'한 무리가 한꺼번에 몰려옵니다.',end:'돌격조 격파 · 56 골드, 기름병, 포도주 부대'},
  stand:{waves:[['warden','wisp'],['warden','seer']],growthKind:'elite',wardedWardens:true,gold:0,dust:4,gear:{quality:'epic'},
    start:'봉인 파수꾼은 방어막으로 첫 피해를 막습니다.',end:'두 파수조 격파 · 영웅 장비, 정금 4개'}
};
const encounters = {
  [ordealEncounterId]:{
    dedicated:true,icon:'trumpet',title:'파수의 시험',description:'한 시험을 골라 도전할 수 있습니다. 종을 울리지 않고 지나가도 길은 열려 있습니다.',label:'시험의 종 살피기',
    choices:[
      {id:'sweep',label:'돌격조 맞서기',description:'적 여섯 · 한 파도\n승리 시 56 골드, 기름병 1개, 포도주 부대 1개',battle:true},
      {id:'stand',label:'봉인 파수꾼 꺾기',description:'첫 피해를 막는 파수꾼과 호위 · 두 파도\n승리 시 영웅 장비 1개, 정금 4개',battle:true},
      {id:'leave',label:'시험 건너뛰기',description:'보상 없이 순례를 이어갑니다.',message:'종소리를 뒤로하고 다음 길로 향합니다.'}
    ]
  },
  lamp: {
    title: '꺼져 가는 등잔',
    description: '순례자들이 두고 간 등잔 하나가 바람에 떨립니다. 기름을 부으면 잠시 숨을 고를 수 있습니다.',
    label: '등잔에 다가가기',
    choices: [
      {id:'offer', label:'기름 붓기 · 12 골드', description:'최대 생명 +12, 생명 48 회복', gold:12, apply:run=>{run.maxHp+=12;heal(48)(run)}, message:'등잔이 다시 밝혀졌습니다. 최대 생명 +12 · 생명 48 회복'},
      {id:'guard', label:'손으로 불꽃 가리기', description:'최대 생명의 35% 회복', apply:run=>heal(Math.ceil(run.maxHp*.35))(run), message:'불꽃을 지켰습니다. 최대 생명의 35%만큼 회복'}
    ]
  },
  traveller: {
    title: '길 잃은 여행자',
    description: '여행자는 순례길을 묻다가 상처를 드러냅니다. 길에는 아직 버려진 창고가 몇 곳 남아 있습니다.',
    label: '여행자에게 말 걸기',
    choices: [
      {id:'share', label:'물약을 건네기', description:'보답으로 65 골드 획득', potions:1, apply:gold(65), message:'여행자가 길을 떠났습니다. 65 골드 획득'},
      {id:'show', label:'안전한 길을 알려 주기', description:'30 골드 획득', apply:gold(30), message:'여행자의 보답 · 30 골드'}
    ]
  },
  oath: {
    title: '잊힌 서원의 돌',
    description: '낮은 돌 제단에 한 문장이 남아 있습니다. 나눌 수 있는 것을 남겨 두고 다음 길을 택하라.',
    label: '서원의 돌 읽기',
    choices: [
      {id:'vow', label:'힘을 바쳐 새기기 · 생명 14', description:'이번 여정의 무기 공격력 +7', hp:14, apply:run=>{run.attackBonus+=7;}, message:'서원을 새겼습니다. 무기 공격력 +7'},
      {id:'pray', label:'소리 내어 읽기', description:'이번 여정의 무기 공격력 +3', apply:run=>{run.attackBonus+=3}, message:'서원의 돌이 빛납니다. 무기 공격력 +3'}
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
  },
  dawnWatch: {
    rare:true, icon:'trumpet', title:'새벽종의 파수',
    description:'바람이 멎고 탑 위의 종이 한 번 울립니다. 종 아래로 다가가면 밤을 지키던 파수병이 모입니다.',
    label:'새벽종의 종루',
    ambush:{gold:84,ward:true,gear:{quality:'rare'},start:'새벽종이 울리고 파수병이 종루를 에워쌉니다.',end:'새벽종 파수 완료 · 84 골드, 포도주 부대, 희귀 장비'},
    choices:[
      {id:'keepWatch',label:'종루 지키기',description:'정예 매복에서 살아남으면 84 골드, 포도주 부대, 현재 무기 계열 희귀 장비를 얻습니다.',battle:true},
      {id:'leave',label:'다음 길로 가기',description:'종소리를 뒤로하고 순례를 이어갑니다.',message:'종루의 불빛이 멀어집니다.'}
    ]
  },
  ivory: {
    rare:true, icon:'pearl', title:'달빛 순례자',
    description:'흰 천으로 얼굴을 가린 순례자가 오래 간직한 장비를 내놓습니다. 다음에 갈 길에 필요한 물건만 챙기려는 듯합니다.',
    label:'달빛 아래의 순례자',
    choices:[
      {id:'trade',label:'순례자의 장비 받기',description:'62 골드로 현재 무기 계열의 희귀 장비 1개를 얻습니다.',gold:62,gear:'rare',message:'달빛 순례자가 장비를 건넸습니다.'},
      {id:'ask',label:'장비 손질법 묻기',description:'정금 조각 2개를 받습니다.',apply:run=>{run.goldDust=(run.goldDust||0)+2},message:'손질법을 배우고 정금 조각 2개를 받았습니다.'}
    ]
  },
  archive: {
    rare:true, icon:'linen', title:'잠긴 기록보관소',
    description:'녹슨 자물쇠 너머로 두루마리 꾸러미가 보입니다. 고운 정금을 자물쇠 홈에 넣으면 닫힌 서랍이 열릴 것 같습니다.',
    label:'기록보관소 서랍',
    choices:[
      {id:'unlock',label:'정금으로 서랍 열기',description:'정금 조각 3개를 써서 미보유 유물을 얻습니다. 모든 유물이 있으면 40 골드를 얻습니다.',dust:3,relicDraw:true,message:'서랍이 열렸습니다.'},
      {id:'read',label:'밖에 놓인 메모 읽기',description:'은혜 다시 뽑기 +1회',apply:run=>{run.rerolls=(run.rerolls||0)+1},message:'남겨진 메모를 읽었습니다. 은혜 다시 뽑기 +1회'}
    ]
  },
  cistern: {
    rare:true, icon:'pitcher', title:'숨은 저수조',
    description:'마른 바닥 아래에서 물소리가 납니다. 열기 어려운 돌덮개 밑으로 오래된 물길이 이어집니다.',
    label:'숨은 물길 살피기',
    choices:[
      {id:'lift',label:'힘을 주어 돌덮개 들기',description:'현재 생명 16을 써서 기름병 2개와 포도주 부대 1개를 얻습니다.',hp:16,apply:run=>{grantPotion(run,'heal');grantPotion(run,'heal');grantPotion(run,'ward')},message:'물길을 열어 기름병 2개와 포도주 부대 1개를 채웠습니다.'},
      {id:'drink',label:'바위 틈에서 물 마시기',description:'최대 생명의 25% 회복',apply:run=>heal(Math.ceil(run.maxHp*.25))(run),message:'맑은 물을 마시고 생명을 회복했습니다.'}
    ]
  },
  caravan: {
    rare:true, icon:'sandal', title:'밤길의 보급 짐꾼',
    description:'흩어진 보급 행렬에서 뒤처진 짐꾼이 짐을 묶고 있습니다. 상처에 쓸 물약이 남아 있으면 하나를 달라고 합니다.',
    label:'보급 짐꾼에게 말 걸기',
    choices:[
      {id:'give',label:'기름병 건네기',description:'기름병 1개를 나누고 44 골드와 정산 달란트 2개를 받습니다.',potions:1,apply:run=>{gold(44)(run);run.talentCache=(run.talentCache||0)+2},message:'보급 짐꾼의 보답 · 44 골드와 정산 달란트 2개'},
      {id:'guide',label:'가까운 쉼터 알려 주기',description:'짐꾼이 나눠 준 포도주 부대 1개 획득',apply:run=>grantPotion(run,'ward'),message:'포도주 부대 1개를 받았습니다.'}
    ]
  },
  sealedForge: {
    rare:true, icon:'clay', title:'잠든 풀무',
    description:'버려진 공방에 불씨가 하나 남아 있습니다. 정금을 풀무에 넣으면 이곳에 잠든 장인이 남긴 본을 하나 쓸 수 있습니다.',
    label:'잠든 풀무 살피기',
    choices:[
      {id:'weapon',label:'무기 벼리기 · 정금 5개',description:'현재 무기 계열의 희귀 무기. 최대 수치의 150%인 정금 옵션 하나가 붙습니다.',dust:5,gear:{quality:'rare',slot:'weapon',greater:true},message:'풀무의 불로 무기를 벼렸습니다.'},
      {id:'armor',label:'갑옷 벼리기 · 정금 5개',description:'현재 무기 계열의 희귀 갑옷. 최대 수치의 150%인 정금 옵션 하나가 붙습니다.',dust:5,gear:{quality:'rare',slot:'armor',greater:true},message:'풀무의 불로 갑옷을 벼렸습니다.'},
      {id:'gather',label:'남은 숯 걷어 내기',description:'정금 조각 2개를 회수합니다.',apply:run=>{run.goldDust=(run.goldDust||0)+2},message:'숯더미에서 정금 조각 2개를 찾았습니다.'}
    ]
  },
  ashAltar: {
    rare:true, icon:'cinder', title:'재의 맹세',
    description:'재 속에 묻힌 향로에서 아직 연기가 납니다. 불길 속에서 마지막 파수까지 버틴 자에게 향로의 봉인이 풀립니다.',
    label:'재의 향로 살피기',
    ambush:{gold:50,omen:'fire_rain',dust:4,gear:{quality:'epic',greater:true},start:'불비가 내리고 향로를 지키는 정예가 나타납니다.',end:'재의 맹세 완수 · 50 골드, 정금 4개, 정금 옵션이 붙은 영웅 장비'},
    choices:[
      {id:'ignite',label:'향로 밝히기',description:'불비가 내리는 정예 전투. 승리하면 정금 옵션이 붙은 영웅 장비, 정금 4개와 50 골드 획득.',battle:true},
      {id:'leave',label:'불씨 덮어 두기',description:'향로를 덮고 지나갑니다.',message:'향로를 덮고 길을 떠났습니다.'}
    ]
  },
  reliquary: {
    rare:true, icon:'prism', title:'메아리를 모으는 노인',
    description:'노인이 튼튼한 나무함 두 개를 엽니다. 자신의 이야기가 담긴 유물을 건네면, 찾고 있던 물건으로 바꿔 준다고 합니다.',
    label:'나무함 안 살피기',choices:relicExchange
  },
  lostSurvey: {
    rare:true, icon:'staff', title:'묻힌 보급 지도',
    description:'석판 아래에 표시가 반쯤 지워진 지도가 있습니다. 대가를 주고 비밀 창고의 좌표를 해독하거나, 남은 경로를 근처 보급대에 알려 줄 수 있습니다.',
    label:'석판 살피기',choices:surveyChoices
  },
  // A temptation: taking the bundle costs life for gold and a legend; turning away is answered with more.
  wilderness: {
    rare:true, icon:'staff', title:'광야의 제안',
    description:'해 질 녘 광야에서 낯선 이가 금빛 보따리를 풀어 보입니다. 지금 무릎만 꿇으면 이 모든 것을 주겠다고 합니다.',
    label:'낯선 이의 보따리',
    choices:[
      {id:'kneel',label:'보따리 받기',description:'150 골드와 전설 장비 한 점을 얻습니다. 대신 이번 여정의 최대 생명이 25 줄어듭니다.',
        apply:run=>{run.maxHp=Math.max(1,run.maxHp-25);run.hp=Math.min(run.hp,run.maxHp);gold(150)(run)},gear:{quality:'legend'},
        message:'보따리를 받았습니다. 손에 쥔 금이 이상하게 무겁습니다. 최대 생명 −25'},
      {id:'refuse',label:'단호히 거절하기',description:'아무것도 받지 않고 돌아섭니다.',
        apply:run=>{run.maxHp+=10;run.hp=run.maxHp;run.goldDust=(run.goldDust||0)+3},gear:{quality:'epic',greater:true},
        message:'낯선 이가 사라진 자리에 맑은 물과 정금, 잘 벼린 장비가 놓여 있습니다. 최대 생명 +10 · 생명 모두 회복 · 정금 +3'}
    ]
  },
  crackedMint: {
    rare:true, icon:'plumb', title:'갈라진 주조터',
    description:'정금을 담은 틀이 갈라진 바닥 건너편에 보입니다. 포도주를 부으면 땅을 붙든 봉인이 잠시 느슨해집니다.',
    label:'주조 틀 살피기',
    ambush:{gold:18,omen:'quake',dust:7,start:'봉인이 풀립니다. 땅이 흔들리고 주조터의 수호병이 일어납니다.',end:'주조터 수색 완료 · 정금 7개, 18 골드'},
    choices:[
      {id:'quench',label:'틀 식히기 · 포도주 부대 1개',description:'지진 속 정예 전투. 승리하면 정금 7개와 18 골드를 얻습니다.',wards:1,battle:true},
      {id:'scavenge',label:'가장자리 쓸어 담기',description:'안전하게 정금 조각 1개를 회수합니다.',apply:run=>{run.goldDust=(run.goldDust||0)+1;},message:'정금 조각 1개를 회수했습니다.'}
    ]
  }
};

export const encounterIds = Object.keys(encounters).filter(id=>!encounters[id].dedicated);
export const encounterDetails = id => Object.hasOwn(encounters,id) ? encounters[id] : null;
export function encounterBattle(event){
  const encounter=encounterDetails(event?.id);
  if(event?.id===ordealEncounterId)return Object.hasOwn(watchTrials,event.committed)?watchTrials[event.committed]:null;
  return encounter?.ambush??null;
}
const choicesFor=(encounter,run,seed)=>typeof encounter.choices==='function'?encounter.choices(run,seed):encounter.choices;
export function committedEncounterChoice(id,committed){
  const choices=encounterDetails(id)?.choices;
  return Array.isArray(choices)&&choices.find(choice=>choice.battle&&choice.id===committed)?.id;
}
function canChoose(run,choice) {
  return (!choice.gold || run.gold>=choice.gold) && (!choice.potions || run.potions>=choice.potions) &&
    (!choice.wards || potionCount(run,'ward')>=choice.wards) &&
    (!choice.hp || run.hp>choice.hp) && (!choice.dust || run.goldDust>=choice.dust);
}
const skipsOrdeal=(encounter,choice)=>encounter.dedicated===true&&choice.id==='leave';
const choiceAvailable=(run,event,encounter,choice)=>event.committed?
  event.committed===choice.id||skipsOrdeal(encounter,choice):canChoose(run,choice);
export function encounterOptions(run,event,seed) {
  const encounter=encounterDetails(event?.id);
  if (!encounter || event.status!=='ready') return null;
  return {title:encounter.title,description:encounter.description,exchange:rareExchanges[event.id],rare:!!encounter.rare,icon:encounter.icon||event.id,
    choices:choicesFor(encounter,run,seed).map(choice=>({
      id:choice.id,label:choice.label,description:choice.description,
      available:choiceAvailable(run,event,encounter,choice)
  }))};
}
export function chooseEncounter(run,event,id,seed) {
  const encounter=encounterDetails(event?.id);
  const choice=encounter&&choicesFor(encounter,run,seed).find(item=>item.id===id);
  if(!choice||event.status!=='ready'||!choiceAvailable(run,event,encounter,choice))return null;
  if(!event.committed){
    if (choice.gold) run.gold-=choice.gold;
    if (choice.potions) run.potions-=choice.potions;
    if (choice.wards) run.wardPotions-=choice.wards;
    if (choice.hp) run.hp-=choice.hp;
    if (choice.dust) run.goldDust-=choice.dust;
  }
  if (choice.battle) {
    event.status='active';
    event.committed=id;
    run.phase='combat';
    return {battle:true,rare:!!encounter.rare,message:encounterBattle(event)?.start||'숨었던 경비가 창고에서 쏟아져 나옵니다!'};
  }
  choice.apply?.(run);
  event.status='spent';
  const skipped=skipsOrdeal(encounter,choice);
  if(skipped)delete event.committed;
  return {battle:false,rare:!!encounter.rare,message:choice.message,gear:choice.gear,relicDraw:choice.relicDraw,...(skipped&&{skipped})};
}


export function awardAmbush(run,room) {
  if(room.event?.status!=='active')return null;
  const special=encounterBattle(room.event);
  if(room.event.id===ordealEncounterId&&!special)return null;
  room.goldDrop=(room.goldDrop||0)+(special?.gold??68);
  room.event.status='spent';
  if(special){
    if(special.heal)grantPotion(run,'heal');
    if(special.ward)grantPotion(run,'ward');
    if(special.dust)run.goldDust=(run.goldDust||0)+special.dust;
    return special.end;
  }
  run.potions=(run.potions||0)+2;
  return '비밀 창고 개방 · 68 골드와 물약 2개';
}
