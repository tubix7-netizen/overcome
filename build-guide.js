import {artUnlocked,trainingRank} from './arts.js';
import {selectedTechnique,techniqueChoices,techniqueOwned} from './techniques.js';
import {techniqueTraining} from './technique-training.js';

// Each route pairs an attack skill with a utility skill and names the cards
// that strengthen it. Following a route never grants an effect by itself.
const route=(id,name,focus,family,skills,paths,steps,why)=>({id,name,focus,family,skills,paths,steps,why,pair:true});
const routes={
  sword:[
    route('light-poke','빛살 견제','거리를 두고 일직선 정리','scout',['origin','afterimage'],['first','tempo','afterglow'],
      [0,'적을 한 줄로 유도',1],'빛살 참격을 수련하면 평타 3타에도 검기가 실립니다. 분신과 나란히 베어 근접한 적 너머까지 노리세요.'),
    route('blade-dancer','섬광 암살','돌진과 처치로 이어 달리기','wayfarer',['flash-thrust','parry'],['first','surge','afterglow'],
      [0,'약한 적부터 처치',1],'섬광 돌파는 적을 쓰러뜨리면 바로 다시 쓸 수 있습니다. 위험할 땐 되받는 방패로 막아 공격 고유기를 초기화하세요.'),
    route('flame-host','불꽃 천군','붙어서 몰아치기','kindler',['host-blades','origin'],['second','focus','surge'],
      [1,0,'3단계 화염베기'],'화염검으로 리치를 늘리고 천군의 검을 두른 채 적 사이에서 싸우세요. 마무리는 3단계 화염베기입니다.'),
    route('thread-seal','귀환 발도','검기를 꺾고 세 갈래로 반격','watchman',['dawn-thread','watch-seal'],['first','second','focus'],
      [0,'옆으로 대시',1,'최대 모아치기'],'검기가 돌아올 길에 적이 놓이도록 옆으로 대시하세요. 인장을 켜고 4초 안에 최대 모아치기를 놓으세요. 네 번째 종의 자동 4타로도 검기가 갈라집니다.')
  ],
  greatsword:[
    route('pillar-hold','열화 연참','돌진 후 검기를 모아 일격','watchman',['origin','origin'],['first','second','tempo'],
      [1,'평타 두 번','모아치기',0,'고유기 두 번 더'],'불기둥 돌진과 평타로 검기 세 개를 모으세요. 2단계 이상 모아치기로 날린 뒤 열화 단층을 세 번 눌러 적을 꿰뚫으세요.'),
    route('crimson-berserk','회오리 광전사','적 무리 한가운데로','kindler',['cyclone','war-cry'],['first','surge','wellspring'],
      [1,'대시 공격',0,'모아치기'],'함성 직후 대시 공격으로 적진을 휘저으세요. 진홍 회오리로 끌어모은 적에게 모아 둔 검기를 쏟아냅니다.'),
    route('fall-counter','낙하 반격','뛰어들고 받아치기','warder',['skyfall-leap','iron-stance'],['first','second','focus'],
      [0,'고유기 두 번 더',1,'반격 베기'],'도약 후 고유기를 더 눌러 적을 끌어모아 베세요. 방향을 놓고 철벽 반격으로 물러나 적의 반격을 받아내세요.'),
    route('forge-strike','풀무 담금질','대시 직후 불씨 터뜨리기','kindler',['furnace','living-rock'],['first','focus','second'],
      [1,0,'불씨로 대시','2단계 이상 모아치기'],'반석을 두른 채 불씨를 심고 적 쪽으로 대시하세요. 착지하면 평타 두 번을 건너뛰고 3타를 모아 불씨가 사라지기 전에 터뜨릴 수 있습니다.')
  ],
  bow:[
    route('scatter-wing','산탄 기동','쏘고 빠지기','wayfarer',['origin','origin'],['first','second','surge'],
      [0,1,'강화된 기본 사격'],'소나기 화살의 반동과 독수리의 날개로 거리를 열고, 착지 뒤 강화된 기본 사격을 퍼부으세요.'),
    route('marked-hunt','저격 사냥','강한 적 하나를 노리기','scout',['sky-piercer','hunter-mark'],['first','second','afterglow'],
      [1,0,'표식 적 처치'],'가장 강한 적에게 표식을 새기고 천공의 화살로 꿰뚫으세요. 표식 적을 쓰러뜨리면 두 고유기가 초기화됩니다.'),
    route('snare-rain','덫과 화살비','묶어 두고 쏟아붓기','scout',['arrow-rain','snare'],['first','second','tempo'],
      [1,'적을 덫으로 유도',0],'덫으로 적을 묶어 두고 그 자리에 하늘 화살비를 쏟아부으세요.'),
    route('post-volley','교차 사격','두 자리에서 동시에 관통','scout',['split-flight','dew-post'],['first','second','focus'],
      [1,0,'2초 안에 대시','모아치기'],'초소를 세우고 갈래깃을 쏜 뒤 옆으로 대시하면 새 위치에서 한 번 더 쏩니다. 이어서 모아 쏘면 초소에서도 관통 화살을 쏩니다.')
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
    route('cloud-escort','구름 호위','영과 함께 버티기','cantor',['origin','origin'],['first','second','tempo'],
      [0,1,'장막 안에서 싸우기'],'공격령을 부르고 구름기둥 안에 머무르면 소환수가 더 빠르게 싸우고 받는 피해가 줄어듭니다.'),
    route('soul-barrage','파리 떼 폭격','많이 부르고 터뜨리기','kindler',['soul-swarm','spirit-burst'],['first','second','afterglow'],
      [0,'파리 떼 모으기',1],'파리 떼를 가득 부른 뒤 영혼 폭발로 한꺼번에 돌진시켜 터뜨리세요. 소환 수련은 무리 쪽이 어울립니다.'),
    route('plague-host','개구리 행렬','등불 곁에서 오래 싸우기','cantor',['plague-field','healing-lantern'],['first','second','wellspring'],
      [1,0,'등불 곁에서 싸우기'],'생명의 등불 곁의 소환수는 사라지지 않고 더 빨리 싸웁니다. 개구리 떼로 적을 느리게 묶고, 초달로 소환수를 고무하세요.'),
    route('hail-choir','우박 합창','소환수와 한 표적에 집중','cantor',['hail-cloud','answering-choir'],['first','second','focus'],
      [0,1,'5초 안에 2단계 이상 모아치기'],'우박 구름을 불러 적을 포격하세요. 합창을 켠 뒤 두 번째 공격을 모아 놓으면 가까운 전투 소환수와 함께 한곳에 빛살을 모읍니다.')
  ]
};

export const buildChoices=run=>Object.hasOwn(routes,run.weapon)?routes[run.weapon]:routes.sword;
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
  if(run.weapon==='scales'&&run.spells)return '';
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
