import {trainingRank} from './arts.js';

// Each route points to cards that exist in the draft deck. Actions describe
// normal combat and do not grant an effect merely for following the guide.
const routes={
  sword:[
    {id:'flame-blade',name:'화염검 연타',focus:'빠른 근접 공격',family:'kindler',paths:['second-fire','rune1','first-fire'],
      steps:[1,'기본 공격 3연타','모아치기'],
      why:'화염검이 남아 있는 동안 베기를 이어가세요. 불 각인은 강화 피해를, 등불지기는 마나 회복을 올려 줍니다.'},
    {id:'guard-counter',name:'모아치기 반격',focus:'보스가 빈틈을 보일 때',family:'warder',paths:['discipline-counter','focus','rune4'],
      steps:['공격 피하기','2단계 이상 모아치기',0],
      why:'틈새 읽기는 모아치기를 맞힌 뒤 쓰는 참격에 충격파를 더합니다. 깊은 호흡과 별의 칼집을 갖추면 최대 모아치기에 유성우가 따라옵니다.'}
  ],
  greatsword:[
    {id:'pillar-guard',name:'불기둥 반격',focus:'막아내고 큰 한 방',family:'watchman',paths:['rune1','discipline-counter','focus'],
      steps:[1,'2단계 이상 모아치기',0],
      why:'공격이 닿기 직전에 불기둥을 펼치고, 적이 동작을 마치면 칼을 모으세요. 성문지기 두 부위는 모아치기 명중 뒤 짧은 보호막을 줍니다.'},
    {id:'ember-fissure',name:'불씨 균열',focus:'통로와 밀집한 적',family:'kindler',paths:['rune0','rune2','first-fire'],
      steps:['적을 직선에 모으기',0,'다가오는 적 모아치기'],
      why:'균열은 앞쪽에서 먼 쪽으로 차례로 터집니다. 측면 균열과 불티 파편을 함께 익히면 단층에 교차 포화가 붙습니다.'}
  ],
  bow:[
    {id:'piercing-volley',name:'관통 사격',focus:'한 줄로 들어오는 적',family:'scout',paths:['rune0','rune1','first-light'],
      steps:['적을 한 줄로 유도','모아쏘기',0],
      why:'실바늘 관통과 척후병 두 부위를 갖추면 같은 줄의 다음 적까지 맞힐 수 있습니다. 적이 흩어지면 부채꼴로 쏘세요.'},
    {id:'mobile-bow',name:'기동 사격',focus:'거리를 열고 자리 바꾸기',family:'wayfarer',paths:['discipline-flow','second-light','tempo'],
      steps:[1,'화살을 먼저 모으기','대시 직후 적에게 쏘기'],
      why:'날개가 대시 한 칸을 채우고 조준 중에도 속도를 유지합니다. 대시 직후 적 쪽으로 쏘아 맞히면 바람걸음이 다음 공격 고유기를 강화합니다.'}
  ],
  scales:[
    {id:'frost-chain',name:'서리 제어',focus:'적을 늦추고 냉각을 터뜨리기',family:'cantor',paths:['rune3','rune1','second-frost'],
      steps:[1,0,'남은 적에게 기본 사격'],
      why:'서리 저울추는 인장 안을, 겨울 성가(성가대 두 부위)는 내 주변을 냉각합니다. 냉각 뒤 사슬은 깨뜨림, 두 저울추를 갖춘 기본 사격은 쇄빙을 일으킵니다.'},
    {id:'storm-chain',name:'사슬 포화',focus:'가까이 붙은 적을 연쇄 타격',family:'kindler',paths:['rune0','rune2','first-fire'],
      steps:[1,0,'기본 사격 연타'],
      why:'인장으로 적을 늦춘 뒤 사슬을 건너게 하세요. 양극과 잔류 전하를 함께 익히면 사슬에 폭발하는 불씨탄도 붙습니다.'}
  ],
  wand:[
    {id:'sheltered-spirits',name:'장막 소환',focus:'한 자리를 지키며 호위',family:'cantor',paths:['rune1','second-fire','tempo'],
      steps:[1,0,'기본 공격으로 마나 회복'],
      why:'장막 안에서 영이 더 빨리 공격하고 오래 머뭅니다. 영의 메아리와 속행을 익혀 장막과 소환의 빈 시간을 줄이세요.'},
    {id:'ember-spirits',name:'불씨 소환',focus:'이동하면서 지속 화력',family:'kindler',paths:['rune0','rune2','first-fire'],
      steps:['폭발 마력탄으로 영 소환','대시로 거리 벌리기',0],
      why:'2단계 이상 모으면 마력탄이 처음 맞힌 곳에서 터지고 영 둘을 부릅니다. 영의 불씨와 쌍등불을 함께 익히면 영의 부름에 교차 포화가 붙습니다.'}
  ]
};

export const buildChoices=run=>Object.hasOwn(routes,run.weapon)?routes[run.weapon]:routes.sword;
export const learnedSteps=(run,build)=>build.paths.filter(path=>trainingRank(run,path)>0).length;

export function recommendedBuild(run,familyCounts={}){
  const choices=buildChoices(run);
  const score=build=>learnedSteps(run,build)*4+Math.min(2,familyCounts[build.family]||0);
  return choices.reduce((best,build)=>score(build)>score(best)?build:best);
}

export function buildCardHint(run,card,recommended){
  if(card.unlock||!card.path)return '';
  const matching=recommended.paths.includes(card.path)?recommended:buildChoices(run).find(build=>build.paths.includes(card.path));
  return matching?matching.name+' · 추천 수련':'';
}
