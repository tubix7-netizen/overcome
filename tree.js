// 생명나무: the permanent skill tree. Each cleared sanctuary leaves 생명수, and
// the pilgrim pours it into a shared trunk, the bough of the current calling and
// the twelve fruits that the promises to the seven churches have opened.
// Points are never lost. A new calling reads its own bough with the same water.
import {CHURCH_IDS,PROMISES} from './campaign.js';

import {lotRandom} from './mastery.js';

const node=(id,name,ref,verse,icon,at,lines,more={})=>({id,name,ref,verse,icon,at,lines,max:lines.length,cost:1,needs:[],...more});
const crown=(id,name,ref,verse,icon,at,line,needs,rival)=>node(id,name,ref,verse,icon,at,[line],{cost:2,needs,rival,crown:true});

// Positions are percentages of one screen of the tree, measured from its foot.
export const limbs={
  blade:{name:'말씀의 검',hint:'공격',color:'#ff9f63',nodes:[
    node('edge','벼린 날','히 4:12','하나님의 말씀은 살았고 운동력이 있어 좌우에 날선 어떤 검보다도 예리하여','skill:weapon',[16.7,13],
      ['무기 공격 피해 +2%','무기 공격 피해 +4%','무기 공격 피해 +6%']),
    node('fervor','열심을 품고','롬 12:11','부지런하여 게으르지 말고 열심을 품고 주를 섬기라','skill:fire',[8.4,36],
      ['적을 처치하면 3초간 공격 속도 +5%','적을 처치하면 3초간 공격 속도 +10%'],{needs:['edge']}),
    node('gap','갑옷 솔기','왕상 22:34','한 사람이 우연히 활을 당기어 이스라엘 왕의 갑옷 솔기를 쏜지라','skill:pierce',[25,36],
      ['빈틈이 드러난 적에게 주는 피해 +3%','빈틈이 드러난 적에게 주는 피해 +6%'],{needs:['edge']}),
    node('seventh','일곱째 외침','수 6:16','일곱번째에 제사장들이 나팔을 불 때에 여호수아가 백성에게 이르되 외치라','relic:ramHorn',[16.7,57],
      ['무기 공격이 일곱 번 적중하면 다음 무기 공격은 반드시 치명타'],{needs:['fervor','gap']}),
    crown('gideon','기드온의 횃불','삿 7:20','세 대가 나팔을 불며 항아리를 부수고 좌수에 횃불을 들고','relic:pitcher',[8.4,82],
      '5m 안에 적이 셋 이상이면 주는 피해 +10%',['seventh'],'sling'),
    crown('sling','다윗의 물맷돌','삼상 17:49','손을 주머니에 넣어 돌을 취하여 물매로 던져 블레셋 사람의 이마를 치매','relic:sling',[25,82],
      '정예와 보스에게 주는 피해 +6%',['seventh'],'gideon')
  ]},
  spring:{name:'생수의 샘',hint:'고유기 · 마나',color:'#6fdcf5',nodes:[
    node('well','깊은 우물','요 4:14','나의 주는 물은 그 속에서 영생하도록 솟아나는 샘물이 되리라','skill:river',[50,13],
      ['최대 마나 +5','최대 마나 +10','최대 마나 +15']),
    node('psalm','새 노래','시 33:3','새 노래로 그를 노래하며 즐거운 소리로 공교히 연주할지어다','relic:psalm',[41.7,36],
      ['고유기 피해 +2%','고유기 피해 +4%'],{needs:['well']}),
    node('brook','그릿 시냇가','왕상 17:4','그 시냇물을 마시라 내가 까마귀들을 명하여 거기서 너를 먹이게 하리라','skill:echo',[58.3,36],
      ['고유기가 적중하면 마나 2 회복 · 1.5초마다','고유기가 적중하면 마나 4 회복 · 1.5초마다'],{needs:['well']}),
    node('rain','이른 비 늦은 비','신 11:14','여호와께서 너희 땅에 이른 비, 늦은 비를 적당한 때에 내리시리니','skill:tempo',[50,57],
      ['고유기 재사용 시간 −5%'],{needs:['psalm','brook']}),
    crown('elijah','엘리야의 달음질','왕상 18:46','여호와의 능력이 엘리야에게 임하매 저가 허리를 동이고','skill:saddle',[41.7,82],
      '완벽 회피하면 2초간 5m 안의 적이 느려지고 마나 12 회복',['rain'],'cruse'),
    crown('cruse','마르지 않는 기름병','왕상 17:16','통의 가루가 다하지 아니하고 병의 기름이 없어지지 아니하니라','relic:potion-heal',[58.3,82],
      '마나가 모자라면 부족한 마나 2마다 생명 1로 고유기 사용 · 생명 25% 이하에서는 불가',['rain'],'elijah')
  ]},
  rock:{name:'요새와 반석',hint:'방어',color:'#e8cf8b',nodes:[
    node('frame','반석 위에','시 40:2','내 발을 반석 위에 두사 내 걸음을 견고케 하셨도다','relic:plumb',[83.3,13],
      ['받는 피해 −2%','받는 피해 −4%','받는 피해 −6%']),
    node('rally','다시 새 힘을','사 40:31','오직 여호와를 앙망하는 자는 새 힘을 얻으리니','skill:heart',[75,36],
      ['피격 후 4초 안에 적을 맞히면 잃은 생명의 15%까지 회복','피격 후 4초 안에 적을 맞히면 잃은 생명의 30%까지 회복'],{needs:['frame']}),
    node('oil','기름 바른 방패','사 21:5','너희 방백들아 일어나 방패에 기름을 바를지어다','relic:lampOil',[91.6,36],
      ['투사체에 받는 피해 −6%','투사체에 받는 피해 −12%'],{needs:['frame']}),
    node('stand','굳게 서라','엡 6:14','그런즉 서서 진리로 너희 허리띠를 띠고 의의 흉배를 붙이고','skill:shield',[83.3,57],
      ['모으거나 고유기를 쓰는 동안 받는 피해 −15%'],{needs:['rally','oil']}),
    crown('faith','믿음의 방패','엡 6:16','모든 것 위에 믿음의 방패를 가지고 이로써 능히 악한 자의 모든 화전을 소멸하고','relic:shield',[75,82],
      '피격 후 4초간 받는 피해 −25%',['stand'],'rise'),
    crown('rise','일곱 번 넘어질지라도','잠 24:16','대저 의인은 일곱번 넘어질지라도 다시 일어나려니와','relic:almond',[91.6,82],
      '전투마다 한 번, 쓰러질 피해를 생명 1로 버티고 2초간 피해 무효',['stand'],'faith')
  ]}
};

const bough=(name,color,nodes)=>({name,color,nodes});
export const boughs={
  sword:bough('검사의 가지','#ffdc8f',[
    node('sword1','숨 고르기','시 144:1','저가 내 손을 가르쳐 싸우게 하시며 손가락을 가르쳐 치게 하시도다','skill:control',[50,14],
      ['대시 후 2초간 무기 공격 피해 +4%','대시 후 2초간 무기 공격 피해 +8%']),
    node('sword2','남겨진 검흔','시 45:3','능한 자여 칼을 허리에 차고 왕의 영화와 위엄을 입으소서','skill:split',[26,37],
      ['평타 3타가 지난 자리를 검흔이 한 번 더 베기'],{needs:['sword1']}),
    node('sword3','되받는 검','잠 27:17','철이 철을 날카롭게 하는 것 같이','awaken:major-reprisal',[50,40],
      ['완벽 회피하면 다음 무기 공격은 반드시 치명타'],{needs:['sword1']}),
    node('sword4','깊은 상처','렘 23:29','내 말이 불 같지 아니하냐 반석을 쳐서 부스러뜨리는 방망이 같지 아니하냐','skill:burst',[74,37],
      ['치명타에 맞은 적은 3초간 받는 피해 +5%'],{needs:['sword1']}),
    crown('sword5','에훗의 왼손','삿 3:21','에훗이 왼손으로 우편 다리에서 칼을 빼어','relic:flint',[36,71],
      '대시로 지나친 적을 베어 냄 · 2초마다',['sword2','sword3','sword4'],'sword6'),
    crown('sword6','칼에 붙은 손','삼하 23:10','손이 피곤하여 칼에 붙기까지 블레셋 사람을 치니라','awaken:discipline-counter',[64,71],
      '무기 공격이 적중할 때마다 공격 속도 +1.5% · 2초 유지 · 최대 8겹',['sword2','sword3','sword4'],'sword5')
  ]),
  greatsword:bough('전사의 가지','#ff9e60',[
    node('greatsword1','강하고 담대하게','수 1:9','마음을 강하게 하고 담대히 하라 두려워 말며 놀라지 말라','awaken:major-stars',[50,14],
      ['모아치기 피해 +4%','모아치기 피해 +8%']),
    node('greatsword2','뿌리내린 발','골 2:7','그 안에 뿌리를 박으며 세움을 입어','skill:dash',[26,37],
      ['모으는 동안 받는 피해 −20%'],{needs:['greatsword1']}),
    node('greatsword3','땅의 떨림','삼상 14:15','땅도 진동하였으니 이는 큰 떨림이었더라','awaken:major-rift',[50,40],
      ['2단계 이상 모아치기 앞으로 균열 두 줄기 · 3초마다'],{needs:['greatsword1']}),
    node('greatsword4','성벽 깨기','시 18:29','내가 주를 의뢰하고 적군에 달리며 내 하나님을 의지하고 담을 뛰어 넘나이다','skill:burst',[74,37],
      ['보스의 자세를 무너뜨리는 힘 +15%'],{needs:['greatsword1']}),
    crown('greatsword5','삼손의 마지막 힘','삿 16:28','구하옵나니 이번만 나로 강하게 하사','relic:locks',[36,71],
      '생명이 줄수록 주는 피해 증가 · 생명 30%에서 최대 +12%',['greatsword2','greatsword3','greatsword4'],'greatsword6'),
    crown('greatsword6','여리고의 함성','수 6:20','백성이 나팔 소리를 듣는 동시에 크게 소리질러 외치니 성벽이 무너져 내린지라','awaken:link-collapse',[64,71],
      '2단계 이상 모아치기를 일곱 번 쓰면 둘레 전체에 큰 지진',['greatsword2','greatsword3','greatsword4'],'greatsword5')
  ]),
  bow:bough('궁수의 가지','#9ce8e5',[
    node('bow1','바람 읽기','전 1:6','바람은 남으로 불다가 북으로 돌이키며 이리 돌며 저리 돌아','skill:split',[50,14],
      ['5m보다 먼 적에게 주는 피해 +3%','5m보다 먼 적에게 주는 피해 +6%']),
    node('bow2','뒤따르는 깃','시 91:4','저가 너를 그 깃으로 덮으시리니','relic:wings',[26,37],
      ['대시가 끝나면 가까운 적에게 화살 두 발 · 2초마다'],{needs:['bow1']}),
    node('bow3','꿰뚫는 눈','삿 20:16','물매로 돌을 던지면 호리도 틀림이 없는 자더라','awaken:major-rift',[50,40],
      ['같은 적을 여섯 번 이어 맞히면 1.5초간 빈틈 노출 · 적마다 8초'],{needs:['bow1']}),
    node('bow4','암사슴의 발','합 3:19','나의 발을 사슴과 같게 하사 나로 나의 높은 곳에 다니게 하시리로다','relic:sandal',[74,37],
      ['적을 처치하면 대시 1회 회복 · 4초마다'],{needs:['bow1']}),
    crown('bow5','요나단의 세 화살','삼상 20:20','내가 과녁을 쏘려 함 같이 살 셋을 그 곁에 쏘고','skill:pierce',[36,71],
      '첫째 고유기를 쓰면 적을 쫓는 화살 세 발',['bow2','bow3','bow4'],'bow6'),
    crown('bow6','독수리의 눈','욥 39:29','거기서 움킬 만한 것을 살피나니 그 눈이 멀리 봄이며','skill:focus',[64,71],
      '치명타 피해 +15%',['bow2','bow3','bow4'],'bow5')
  ]),
  scales:bough('마법사의 가지','#bc9cff',[
    node('scales1','깊은 묵상','시 1:2','오직 여호와의 율법을 즐거워하여 그 율법을 주야로 묵상하는 자로다','awaken:discipline-script',[50,14],
      ['주문 피해 +3%','주문 피해 +6%']),
    node('scales2','남은 별빛','시 147:4','저가 별의 수효를 계수하시고 저희를 다 이름대로 부르시는도다','relic:spirit',[26,37],
      ['주문 하나가 적 셋 이상에 닿으면 마나 8 회복 · 4초마다'],{needs:['scales1']}),
    node('scales3','세 겹 줄','전 4:12','삼겹 줄은 쉽게 끊어지지 아니하느니라','awaken:link-orbit',[50,40],
      ['서로 다른 세 주문을 이어 쓰면 셋째 주문 재사용 시간 30% 단축'],{needs:['scales1']}),
    node('scales4','구름 휘장','시 105:39','여호와께서 구름을 펴사 덮개를 삼으시고 밤에 불로 밝히셨으며','relic:mantle',[74,37],
      ['주문을 쓴 뒤 1초간 받는 피해 −20%'],{needs:['scales1']}),
    crown('scales5','다니엘의 지혜','단 1:17','하나님이 이 네 소년에게 지식을 얻게 하시며 모든 학문과 재주에 명철하게 하신 외에','relic:lamp',[36,71],
      '마나가 60% 이상이면 주문 피해 +6%',['scales2','scales3','scales4'],'scales6'),
    crown('scales6','풀무불 가운데','단 3:25','네 사람이 불 가운데로 다니는데 상하지도 아니하였고','relic:brazier',[64,71],
      '피격하면 몸 둘레에 불길이 세 번 일어남 · 8초마다',['scales2','scales3','scales4'],'scales5')
  ]),
  wand:bough('소환술사의 가지','#a5f4c8',[
    node('wand1','목자의 음성','요 10:27','내 양은 내 음성을 들으며 나는 저희를 알며 저희는 나를 따르느니라','relic:staff',[50,14],
      ['소환수가 주는 피해 +4%','소환수가 주는 피해 +8%']),
    node('wand2','우리의 온기','전 4:11','두 사람이 함께 누우면 따뜻하거니와 한 사람이면 어찌 따뜻하랴','relic:brazier',[26,37],
      ['소환수가 셋 이상이면 전투 중 2초마다 생명 1 회복'],{needs:['wand1']}),
    node('wand3','지팡이와 막대기','시 23:4','주의 지팡이와 막대기가 나를 안위하시나이다','awaken:link-escort',[50,40],
      ['피격하면 4초간 소환수의 공격 속도와 피해 +20% · 8초마다'],{needs:['wand1']}),
    node('wand4','쉴 만한 물가','시 23:2','그가 나를 푸른 초장에 누이시며 쉴만한 물 가으로 인도하시는도다','awaken:link-fault',[74,37],
      ['둘째 고유기를 쓰면 소환수 생명 15% 회복'],{needs:['wand1']}),
    crown('wand5','산울타리','욥 1:10','주께서 그와 그 집과 그 모든 소유물을 산울로 두르심이 아니니이까','awaken:link-refuge',[36,71],
      '소환수가 함께 있으면 받는 피해 −10%',['wand2','wand3','wand4'],'wand6'),
    crown('wand6','추수할 일꾼','마 9:38','추수하는 주인에게 청하여 추수할 일군들을 보내어 주소서 하라','skill:wheatsheaf',[64,71],
      '2단계 이상 모아치기를 세 번 쓸 때마다 영 둘이 와서 함께 싸움',['wand2','wand3','wand4'],'wand5')
  ])
};

// The twelve blessings were only journal entries during the pilgrimage. Each
// one now hangs on the tree once received, and up to three can be carried.
const fruit=(id,icon,at,line)=>({id,icon,at,line});
const hung=[
  fruit('fruit','skill:pomegranate',[11,38],'3단계 모아치기를 쓰면 생명 4% 회복 · 8초마다'),
  fruit('crown','relic:crown',[24,60],'생명이 80% 이상이면 주는 피해 +5%'),
  fruit('second_life','skill:oliveWreath',[11,81],'교회마다 한 번, 쓰러질 때 생명 30%로 다시 일어남'),
  fruit('manna','relic:mannaJar',[36,83],'전투방을 정화할 때마다 생명 5% 회복'),
  fruit('white_stone','relic:pearl',[35,41],'적마다 8초에 한 번, 첫 타격 피해 +50%'),
  fruit('iron_rod','relic:mace',[46,61],'3단계 모아치기가 둘레까지 내리침 · 4초마다'),
  fruit('morning_star','relic:star',[57,38],'고유기를 쓰면 가까운 적에게 새벽 별이 떨어짐 · 5초마다'),
  fruit('white_robe','relic:linen',[61,83],'전투를 시작한 뒤와 그 후 20초마다 피해를 한 번 막음'),
  fruit('life_book','skill:vellum',[69,60],'완벽 회피하면 모든 고유기 재사용 시간 1초 단축 · 마나 8 회복'),
  fruit('pillar','relic:lampstand',[86,81],'모으는 동안 밀려나지 않고 받는 피해 −25%'),
  fruit('seal','relic:reed',[79,36],'고유기를 다섯 번 쓸 때마다 그 고유기를 바로 다시 사용'),
  fruit('throne','relic:prism',[91,59],'생명이 절반 이하인 보스에게 주는 피해 +8%')
];
export const fruits=CHURCH_IDS.flatMap(church=>PROMISES[church].map(({id,label,reference,description})=>
  ({...hung.find(entry=>entry.id===id),name:label,ref:reference,verse:description,church})));
export const fruitSlots=[4,12,24];

export const trunkNodes=Object.values(limbs).flatMap(limb=>limb.nodes);
const catalog=new Map([...trunkNodes,...Object.values(boughs).flatMap(b=>b.nodes)].map(n=>[n.id,n]));
export const treeNode=id=>catalog.get(id);
const groupCost=nodes=>{
  let sum=0;
  for(const n of nodes)if(!n.rival||nodes.find(m=>m.id===n.rival&&nodes.indexOf(m)<nodes.indexOf(n))===undefined)sum+=n.cost*n.max;
  return sum;
};
// Everything a single calling can hold: rival crowns are a choice, not a sum.
export const fullWater=groupCost(trunkNodes)+groupCost(boughs.sword.nodes);
export const waterTalents=2;

const record=value=>!!value&&typeof value==='object'&&!Array.isArray(value);
const count=(n,max)=>Number.isFinite(n)?Math.max(0,Math.min(max,Math.floor(n))):0;
const spent=(nodes,ranks)=>nodes.reduce((sum,n)=>sum+(ranks[n.id]||0)*n.cost,0);
const open=(n,ranks)=>!n.needs.length||n.needs.some(id=>ranks[id]>0);

// Rebuild a branch in growing order so an edited or older record can never hold
// a crown without its limb, two rival crowns, or more water than was earned.
function regrow(nodes,raw,budget){
  const ranks={};
  for(const n of nodes){
    if(!open(n,ranks)||n.rival&&ranks[n.rival])continue;
    const rank=Math.min(count(raw?.[n.id],n.max),Math.floor(budget/n.cost));
    if(rank<1)continue;
    ranks[n.id]=rank;budget-=rank*n.cost;
  }
  return ranks;
}
export function normalizeTree(state){
  const raw=record(state.tree)?state.tree:null;
  const churches=[...new Set((Array.isArray(raw?.churches)?raw.churches:[]).filter(id=>CHURCH_IDS.includes(id)))];
  let water;
  if(raw)water=count(raw.water,fullWater);
  else{
    // Older pilgrims receive the water their finished sanctuaries would have left.
    const cleared=state.run?.clearedChurches||[];
    for(const id of CHURCH_IDS)if(cleared.includes(id)||PROMISES[id].some(gift=>state.promises?.includes(gift.id)))churches.push(id);
    water=Math.min(fullWater,2*count(state.bossKills,9999)+churches.length);
  }
  const trunk=regrow(trunkNodes,raw?.trunk,water);
  const left=water-spent(trunkNodes,trunk),own={};
  for(const [weapon,{nodes}] of Object.entries(boughs))own[weapon]=regrow(nodes,raw?.boughs?.[weapon],left);
  const tree=state.tree={water,churches,trunk,boughs:own,fruits:[],seen:raw?.seen===true,
    lot:typeof raw?.lot==='string'&&raw.lot?raw.lot.slice(0,16):Math.random().toString(36).slice(2,10)};
  tree.fruits=[...new Set((Array.isArray(raw?.fruits)?raw.fruits:[]).filter(id=>fruits.some(f=>f.id===id)&&state.promises?.includes(id)))]
    .slice(0,fruitSlots.length);
  return tree;
}
function treeOf(state){
  const tree=record(state.tree)&&record(state.tree.trunk)&&record(state.tree.boughs)?state.tree:normalizeTree(state);
  // Water poured into the trunk since this calling was last worn comes out of
  // the end of its bough, so no calling can carry more than was earned.
  const weapon=state.run?.weapon,own=boughs[weapon]&&tree.boughs[weapon];
  if(own){
    const budget=tree.water-spent(trunkNodes,tree.trunk);
    if(spent(boughs[weapon].nodes,own)>budget)tree.boughs[weapon]=regrow(boughs[weapon].nodes,own,budget);
  }
  return tree;
}
const branch=(state,n)=>trunkNodes.includes(n)?treeOf(state).trunk:treeOf(state).boughs[weaponOf(n)];
const weaponOf=n=>Object.keys(boughs).find(w=>boughs[w].nodes.includes(n));

export function treeWater(state,weapon=state.run.weapon){
  const tree=treeOf(state),own=boughs[weapon]?.nodes||[];
  const used=spent(trunkNodes,tree.trunk)+spent(own,tree.boughs[weapon]||{});
  return {total:tree.water,used,left:tree.water-used,full:fullWater};
}
export const fruitCapacity=state=>fruitSlots.filter(need=>treeWater(state).used>=need).length;
export const heldFruits=state=>treeOf(state).fruits.slice(0,fruitCapacity(state));
export const nodeRank=(state,id)=>branch(state,catalog.get(id))?.[id]||0;
export function nodeStatus(state,id){
  const n=catalog.get(id),ranks=branch(state,n),rank=ranks?.[id]||0;
  const other=!trunkNodes.includes(n)&&weaponOf(n)!==state.run.weapon;
  const rival=!!(n.rival&&ranks[n.rival]),grown=open(n,ranks);
  const affordable=treeWater(state).left>=n.cost;
  const reason=other?'이 직업으로 전직하면 자라는 가지입니다.':rank>=n.max?'':
    rival?'맞은편 열매 가지와 함께 고를 수 없습니다.':!grown?'아래 가지를 먼저 틔워 주세요.':
    !affordable?'생명수가 '+n.cost+' 필요합니다.':'';
  return {node:n,rank,max:n.max,cost:n.cost,other,rival,grown,canPour:rank<n.max&&!reason,
    canDraw:!other&&rank>0&&supports(n,ranks),reason};
}
// Water can be drawn back freely, but not from below a branch that still grows on it.
function supports(n,ranks){
  if(ranks[n.id]>1)return true;
  const rest={...ranks};delete rest[n.id];
  return [...catalog.values()].every(m=>!rest[m.id]||open(m,rest));
}
export function pourWater(state,id){
  if(!catalog.has(id)||!nodeStatus(state,id).canPour)return false;
  const ranks=branch(state,catalog.get(id));
  ranks[id]=(ranks[id]||0)+1;
  return true;
}
// 제비: the pilgrim does not choose the branch from the whole tree. Water opens
// three by lot, always the same three until one of them is watered.
export function treeOffers(state){
  const tree=treeOf(state),weapon=state.run.weapon;
  const pool=[...trunkNodes,...(boughs[weapon]?.nodes||[])].map(n=>n.id).filter(id=>nodeStatus(state,id).canPour);
  if(pool.length<4)return pool;
  const random=lotRandom([tree.lot,weapon,treeWater(state).used].join('/'));
  return Array.from({length:3},()=>pool.splice(Math.floor(random()*pool.length),1)[0]);
}
export const pourLot=(state,id)=>treeOffers(state).includes(id)&&pourWater(state,id);
export function drawWater(state,id){
  if(!catalog.has(id)||!nodeStatus(state,id).canDraw)return false;
  const ranks=branch(state,catalog.get(id));
  if(--ranks[id]<1)delete ranks[id];
  return true;
}
export function resetTree(state,part){
  const tree=treeOf(state);
  if(part!=='bough')tree.trunk={};
  if(part!=='trunk')tree.boughs[state.run.weapon]={};
  return true;
}
export function carryFruit(state,id){
  const tree=treeOf(state);
  if(!fruits.some(f=>f.id===id)||!state.promises.includes(id))return false;
  const held=heldFruits(state);
  if(held.includes(id))tree.fruits=held.filter(other=>other!==id);
  else if(held.length<fruitCapacity(state))tree.fruits=[...held,id];
  else return false;
  return true;
}

// A sanctuary's guardian leaves two measures, one more for a church never
// cleansed before. Returning to the same church in one journey leaves a single one.
export function earnWater(state,church){
  const tree=treeOf(state),revisit=state.run.clearedChurches.includes(church);
  const first=CHURCH_IDS.includes(church)&&!tree.churches.includes(church);
  if(first)tree.churches.push(church);
  return giveWater(state,(revisit?1:2)+Number(first));
}
// A full tree turns what overflows into talents.
export function giveWater(state,gained){
  const tree=treeOf(state);
  const water=Math.min(gained,fullWater-tree.water),talents=(gained-water)*waterTalents;
  tree.water+=water;
  if(talents)state.talents=(state.talents||0)+talents;
  return {water,talents};
}

// The build a fight reads: active ranks for this calling and the carried fruits.
export function treeBuild(state){
  const tree=treeOf(state),ranks={...tree.trunk,...(tree.boughs[state.run.weapon]||{})};
  for(const id of heldFruits(state))ranks['fruit:'+id]=1;
  return Object.keys(ranks).length?ranks:null;
}
// Plain numbers join the hero's own stats, where menus and other systems see them.
export function treeStats(build){
  const rank=id=>build?.[id]||0;
  return {
    manaCapacity:5*rank('well'),
    skillDamage:.02*rank('psalm')+.03*rank('scales1'),
    cooldownReduction:.05*rank('rain'),
    critDamage:.15*rank('bow6'),
    poisePower:.15*rank('greatsword4')
  };
}
export function treeRoomHeal(state,maxHp){
  return heldFruits(state).includes('manna')?Math.ceil(maxHp*.05):0;
}
