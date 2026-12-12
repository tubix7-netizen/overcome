import {artUnlocked,trainingRank} from './arts.js';
import {selectedTechnique,techniqueChoices,techniqueOwned} from './techniques.js';
import {techniqueTraining} from './technique-training.js';
import {isMage} from './elemental-spells.js';

// Each route pairs an attack skill with a utility skill and names the cards
// that strengthen it. Following a route never grants an effect by itself.
const route=(id,name,focus,family,skills,paths,steps,why)=>({id,name,focus,family,skills,paths,steps,why,pair:true});
const routes={
  sword:[
    route('light-poke','빛살 견제','거리를 두고 일직선 정리','scout',['origin','afterimage'],['first','tempo','afterglow'],
      [0,'적을 한 줄로 유도',1],'빛살 참격으로 멀리서 꿰뚫고, 적이 붙으면 빛의 분신을 세워 한 번 벨 때 두 번 베어 내세요.'),
    route('blade-dancer','섬광 암살','돌진과 처치로 이어 달리기','wayfarer',['flash-thrust','parry'],['first','surge','afterglow'],
      [0,'약한 적부터 처치',1],'섬광 돌파는 적을 쓰러뜨리면 바로 다시 쓸 수 있습니다. 위험할 땐 되받는 방패로 막아 공격 고유기를 초기화하세요.'),
    route('flame-host','불꽃 천군','붙어서 몰아치기','kindler',['host-blades','origin'],['second','focus','surge'],
      [1,0,'3단계 화염베기'],'화염검으로 리치를 늘리고 천군의 검을 두른 채 적 사이에서 싸우세요. 마무리는 3단계 화염베기입니다.')
  ],
  greatsword:[
    route('pillar-hold','불기둥 돌파','파고들어 검기 일제 방출','watchman',['origin','origin'],['first','second','tempo'],
      [1,'기본 2타 → 모아치기',0,'두 번 더 탭'],'돌진 후 기둥 곁에서 기본 2타와 2단계 이상 모아치기를 맞혀 검기 세 개를 모으세요. 고유기를 연달아 눌러 균열 → 교차 베기 → 홍월참으로 쏟아냅니다.'),
    route('crimson-berserk','회오리 광전사','적 무리 한가운데로','kindler',['cyclone','war-cry'],['first','surge','wellspring'],
      [1,'대시 공격',0,'한 번 더 탭'],'전쟁의 함성으로 대시를 채우고 적 사이를 누비세요. 회전 중 한 번 더 누르면 회오리가 끝날 때 모은 검기를 쏩니다.'),
    route('fall-counter','낙하 반격','뛰어들고 받아치기','warder',['skyfall-leap','iron-stance'],['first','second','focus'],
      ['모아치기',0,'착지 후 한 번 더 탭',1],'검기를 모아 천벌 낙하로 뛰어들고 한 번 더 눌러 홍월참을 날리세요. 적의 반격이 오면 방향을 누른 채 철벽 반격으로 빠져나오세요.')
  ],
  bow:[
    route('scatter-wing','산탄 기동','쏘고 빠지기','wayfarer',['origin','origin'],['first','second','surge'],
      ['제자리 모아차기',0,1,'기본 사격 연타'],'붙은 적을 차서 약점 두 칸을 채우세요. 소나기 화살과 날개로 거리를 벌린 뒤 기본 화살로 약점을 터뜨리면 속사가 시작됩니다.'),
    route('marked-hunt','저격 사냥','강한 적 하나를 노리기','scout',['sky-piercer','hunter-mark'],['first','second','afterglow'],
      [1,0,'세 번째 화살로 관통'],'멀리 있는 표식 적을 천공의 화살로 꿰뚫으세요. 같은 적에게 기본 화살을 이어 맞히면 세 번째에 약점이 터지고, 표식 적을 처치하면 두 고유기가 초기화됩니다.'),
    route('snare-rain','덫과 화살비','묶어 두고 쏟아붓기','scout',['arrow-rain','snare'],['first','second','tempo'],
      [1,'적을 덫으로 유도',0],'덫으로 적을 묶어 두고 그 자리에 하늘 화살비를 쏟아부으세요.')
  ],
  scales:[
    route('chain-verdict','사슬 판결','늦추고 건너뛰기','cantor',['origin','origin'],['first','second','tempo'],
      [1,0,'장 안의 적 사격'],'다림줄 안의 적은 느려지고 번개 피해를 더 받습니다. 그 안으로 심판의 사슬을 건너게 하세요.'),
    route('storm-orb','구체 제압','적 사이에 버티기','cantor',['ball-lightning','static-shield'],['first','second','wellspring'],
      [1,0,'적 사이에 서기'],'보호막을 두르고 적 사이에 서서 천둥 구체를 굴리면 사방으로 번개가 튑니다.'),
    route('thunder-step','낙뢰 이동','치고 빠지는 마법사','kindler',['thunderfall','storm-step'],['first','focus','afterglow'],
      [0,1,'기본 공격으로 번개 튕기기'],'낙뢰로 적을 기절시키고 번개 이동으로 거리를 다시 잡으세요. 이동 뒤 기본 공격이 번개를 튕깁니다.')
  ],
  wand:[
    route('cloud-escort','구름 호위','장막 안에서 총공격 지휘','cantor',['origin','origin'],['first','second','tempo'],
      [0,1,'모아치기로 총공격'],'천군을 부른 뒤 구름기둥 안에서 총공격을 지휘하세요. 진화하면 생명책의 행렬이 표적 주변을 치고 소환수도 회복합니다.'),
    route('soul-barrage','파리 떼 폭격','많이 부르고 터뜨리기','kindler',['soul-swarm','spirit-burst'],['first','second','afterglow'],
      [0,'파리 떼 모으기',1],'파리 떼를 모으고 영혼 폭발로 분신을 날리세요. 소모한 생명은 모아치기로 회복하세요. 무리 수련과 갈림가지가 잘 어울립니다.'),
    route('plague-host','개구리 행렬','등불 곁에서 오래 싸우기','cantor',['plague-field','healing-lantern'],['first','second','wellspring'],
      [1,0,'등불 곁에서 싸우기'],'개구리 떼의 파문으로 적을 늦추고 등불로 회복하세요. 적이 흩어지면 소환 버튼을 짧게 눌러 다른 종류로 바꾸고, 꾹 눌러 교대하세요.')
  ]
};

const spellRoutes=[
  route('arcane-flow','연속 시전','다른 주문 세 개를 5초 안에 연계','cantor',null,['tempo','afterglow','wellspring'],
    ['서로 다른 두 속성','세 번째 주문','마나 12 회복'],'재사용 대기 시간이 긴 주문을 먼저 쓰면 다음 연계를 일찍 시작할 수 있습니다.'),
  route('arcane-spring','지혜의 샘','주문 위력과 마나 회복','kindler',null,['calling:scales','wellspring','surge'],
    ['제어','공격','방어'],'제어 주문으로 적을 묶은 뒤 공격을 퍼붓고 마지막 방어 주문을 이으세요.')
];
export const buildChoices=run=>isMage(run)?spellRoutes:Object.hasOwn(routes,run.weapon)?routes[run.weapon]:routes.sword;
export function buildTraining(run,path){
  if(path!=='first'&&path!=='second')return {path,rank:trainingRank(run,path)};
  const slot=Number(path==='second');
  const {path:trainingPath,rank}=techniqueTraining(run,slot);
  return {path:trainingPath,rank,slot};
}
export const learnedSteps=(run,build)=>build.paths.filter(path=>buildTraining(run,path).rank>0).length;

function equippedForm(){
  return null;
}

export function equippedBuildTechniques(run){
  return [0,1].map(slot=>{
    const choice=selectedTechnique(run,slot),ready=artUnlocked(run,slot)&&techniqueOwned(run,slot,choice.id);
    return {slot,choice,status:ready?'equipped':'locked',form:equippedForm(run,slot,choice)};
  });
}

export function buildFormConditions(){
  return [];
}

export function buildTechniques(run,build){
  if(!build.skills)return [];
  return build.skills.flatMap((id,slot)=>{
    const choice=techniqueChoices(run.weapon,slot).find(entry=>entry.id===id);
    if(!choice)return [];
    const owned=techniqueOwned(run,slot,id),equipped=owned&&selectedTechnique(run,slot)?.id===id;
    return [{slot,choice,status:equipped?'equipped':owned?'owned':'locked',form:null}];
  });
}

export function recommendedBuild(run,familyCounts={}){
  const choices=buildChoices(run);
  const score=build=>{
    const pair=buildTechniques(run,build);
    const techniqueScore=pair.reduce((total,{status})=>total+({equipped:7,owned:4,locked:-3})[status],0);
    return learnedSteps(run,build)*4+Math.min(4,familyCounts[build.family]||0)+techniqueScore;
  };
  return choices.map(build=>({build,score:score(build)})).reduce((best,next)=>next.score>best.score?next:best).build;
}

export function buildCardHint(run,card,recommended){
  if(card.technique){
    const matching=buildChoices(run).find(build=>build.skills?.[card.techniqueSlot]===card.technique.id);
    return matching?matching.name+' · 추천 조합':'';
  }
  if(card.unlock||!card.path)return '';
  const matches=build=>build.paths.some(path=>buildTraining(run,path).path===card.path);
  const matching=matches(recommended)?recommended:buildChoices(run).find(matches);
  if(!matching)return '';
  return matching.name+' · '+(card.mastery?'추천 스킬 수련':'빌드 추천');
}
