import {artUnlocked,trainingRank} from './arts.js';
import {selectedTechnique,techniqueChoices,techniqueOwned,techniquePair} from './techniques.js';
import {selectedTechniqueForm,techniqueFormRefinementRank} from './technique-forms.js';
import {techniqueTraining,techniqueTrainingEffects} from './technique-training.js';

// Each route points to cards that exist in the draft deck. Actions describe
// normal combat and do not grant an effect merely for following the guide.
const routes={
  sword:[
    {id:'flame-blade',name:'화염검 마무리',focus:'긴 리치 · 한 번의 큰 베기',family:'kindler',paths:['second','rune1','focus'],
      steps:[1,'긴 검으로 거리 유지','3단계 모아치기'],
      why:'긴 평타로 적을 견제하다가 3단계로 놓아 화염검을 소모하세요. 유틸기 능력치 수련은 지속 시간과 마무리 위력을 늘려 줍니다.'},
    {id:'guard-counter',name:'모아치기 반격',focus:'보스가 빈틈을 보일 때',family:'warder',paths:['discipline-counter','focus','rune4'],
      steps:['공격 피하기','2단계 이상 모아치기',0],
      why:'틈새 읽기는 모아치기를 맞힌 뒤 쓰는 참격에 충격파를 더합니다. 깊은 호흡과 별의 칼집을 갖추면 최대 모아치기에 유성우가 따라옵니다.'},
    {id:'dawn-counter',name:'새벽 되받기',focus:'회피 직후 반격',pair:true,family:'wayfarer',paths:['discipline-counter','tempo','first'],
      steps:[1,'공격 피하기',0],trigger:'옆걸음으로 공격을 피한 직후 쓰면 참격이 돌아오며 한 번 더 벱니다.',
      why:'파수의 옆걸음으로 움직이며 가까운 적을 베고, 회피에 성공하면 한 번 더 벱니다. 순례자의 방패로 실제 공격을 막아도 되베기를 준비할 수 있습니다.'}
  ],
  greatsword:[
    {id:'pillar-guard',name:'불기둥 반격',focus:'막아내고 큰 한 방',family:'watchman',paths:['rune1','discipline-counter','focus'],
      steps:[1,'2단계 이상 모아치기',0],
      why:'공격이 닿기 직전에 불기둥을 펼치고, 적이 동작을 마치면 칼을 모으세요. 성문지기 두 부위는 모아치기 명중 뒤 짧은 보호막을 줍니다.'},
    {id:'ember-fissure',name:'불씨 균열',focus:'통로와 밀집한 적',family:'kindler',paths:['rune0','rune2','first'],
      steps:['적을 직선에 모으기',0,'다가오는 적 모아치기'],
      why:'균열은 앞쪽에서 먼 쪽으로 차례로 터집니다. 측면 균열과 불티 파편을 함께 익히면 단층에 교차 포화가 붙습니다.'},
    {id:'standard-quake',name:'깃발 균열',focus:'모아 놓고 강타',pair:true,family:'warder',paths:['first','tempo','focus'],
      steps:[1,'적 둘 또는 보스 겨냥',0],trigger:'깃발 가까이 일반 적 둘이나 보스가 있을 때 공격 고유기를 쓰면 깃발에서 추가 충격이 일어납니다.',
      why:'깃발을 꽂는 순간 가까운 적을 때리고 일반 적을 끌어당깁니다. 균열 강타는 앞쪽의 지정 지점을 때립니다.'}
  ],
  bow:[
    {id:'piercing-volley',name:'관통 사격',focus:'한 줄로 들어오는 적',family:'scout',paths:['rune0','rune1','first'],
      steps:['적을 한 줄로 유도','모아쏘기',0],
      why:'실바늘 관통과 척후병 두 부위를 갖추면 같은 줄의 다음 적까지 맞힐 수 있습니다. 적이 흩어지면 부채꼴로 쏘세요.'},
    {id:'mobile-bow',name:'기동 사격',focus:'거리를 열고 자리 바꾸기',family:'wayfarer',paths:['discipline-flow','second','tempo'],
      steps:[1,'화살을 먼저 모으기','대시 직후 적에게 쏘기'],
      why:'날개가 대시 한 칸을 채우고 조준 중에도 속도를 유지합니다. 첫 화살에 관통이 붙으며 대시 후 모아쏘면 옆에서 화살이 더 나갑니다.'},
    {id:'crosswind-mark',name:'표식 교차 사격',focus:'옆으로 돌며 조준',pair:true,family:'scout',paths:['first','second','discipline-flow'],
      steps:[1,'옆으로 대시',0],trigger:run=>`표식한 적에 대한 첫 직접 타격은 관통합니다. 옆으로 ${Number(Math.max(.36,1.18+(techniqueTrainingEffects(run,1,'trail-mark').lateral||0)).toFixed(2))}m 이상 이동해 맞히면 대시 1칸이 찹니다.`,
      why:'양쪽 화살이 만나는 거리에선 일반 적을 붙잡습니다. 표식을 걸 적이 없으면 유틸기의 마나와 재사용 시간을 쓰지 않습니다.'}
  ],
  scales:[
    {id:'frost-chain',name:'서리 제어',focus:'적을 늦추고 냉각을 터뜨리기',family:'cantor',paths:['rune3','rune1','second'],
      steps:[1,0,'남은 적에게 기본 사격'],
      why:'서리 저울추는 인장 안을, 겨울 성가(성가대 두 부위)는 내 주변을 냉각합니다. 냉각 뒤 사슬은 깨뜨림, 두 저울추를 갖춘 기본 사격은 쇄빙을 일으킵니다.'},
    {id:'storm-chain',name:'사슬 포화',focus:'가까이 붙은 적을 연쇄 타격',family:'kindler',paths:['rune0','rune2','first'],
      steps:[1,0,'기본 사격 연타'],
      why:'인장으로 적을 늦춘 뒤 사슬을 건너게 하세요. 양극과 잔류 전하를 함께 익히면 사슬에 폭발하는 불씨탄도 붙습니다.'},
    {id:'weighed-storm',name:'저울 위의 벼락',focus:'장 안의 적을 연쇄 타격',pair:true,family:'cantor',paths:['first','second','tempo'],
      steps:[1,'장 안의 적 조준',0],trigger:'천벌의 중심이 장 안에 닿으면 번개가 주변 적 한 명에게 더 갈라집니다.',
      why:'장 안에 2단계 이상 모아치기를 맞히면 가까운 물에도 한 번 전격이 퍼집니다.'}
  ],
  wand:[
    {id:'sheltered-spirits',name:'장막 소환',focus:'한 자리를 지키며 호위',family:'cantor',paths:['rune1','second','tempo'],
      steps:[1,0,'기본 공격으로 마나 회복'],
      why:'장막을 펼치면 바로 보호받고 안에 있는 영은 더 빠르게 공격합니다. 영이 없다면 유틸기의 소환부터 이어갈 수 있습니다.'},
    {id:'ember-spirits',name:'불씨 소환',focus:'이동하면서 지속 화력',family:'kindler',paths:['rune0','rune2','first'],
      steps:['폭발 마력탄으로 영 소환','대시로 거리 벌리기',0],
      why:'2단계 이상 모으면 마력탄이 처음 맞힌 곳에서 터지고 영 둘을 부릅니다. 영의 불씨와 쌍등불을 함께 익히면 영의 부름에 교차 포화가 붙습니다.'},
    {id:'lantern-echo',name:'등불과 메아리',focus:'영을 보내 표식 폭발',pair:true,family:'cantor',paths:['first','second','tempo'],
      steps:[1,0,'영이 표식 적 명중'],trigger:'등불에서 부른 영이 표식 적을 맞히면 주변에 파동이 최대 두 번 퍼집니다.',
      why:'등불 범위 안에서 영이 쏘는 탄환이 강해집니다.'}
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

const comboPartners={
  'bend-blade':['origin'], 'drawn-blade':['watch-beacon'],
  'cross-cutover':['watch-tether'], 'cross-feint':['watch-beacon'],
  'split-reprisal':['watchful-step'], 'step-reprisal':['watch-beacon'],
  'watch-beacon':['drawn-blade','cross-feint','step-reprisal'], 'watch-tether':['cross-cutover'],
  'running-fault':['line-standard'], 'split-fault':['gathering-standard'],
  'anvil-fault':['gathering-standard'], 'ram-fault':['gathering-standard'], 'line-standard':['running-fault'],
  'relay-crosswind':['seam-mark'], 'seam-mark':['relay-crosswind'],
  'hinge-crosswind':['angle-mark'], 'angle-mark':['hinge-crosswind'],
  'axis-verdict':['counterweight-field'], 'counterweight-field':['axis-verdict'],
  'rebound-verdict':['receiver-field'], 'receiver-field':['rebound-verdict'],
  'echo-relay':['walking-lantern'], 'echo-thread':['sentry-lantern'], 'echo-answer':['gate-lantern'],
  'gate-lantern':['echo-answer'], 'sentry-lantern':['echo-thread']
};
const comboRanks={'split-fault':3,'anvil-fault':1,'ram-fault':3,'ground-standard':1,'repelling-standard':1,'echo-thread':3};

function equippedForm(run,slot,choice){
  return artUnlocked(run,slot)&&techniqueOwned(run,slot,choice.id)&&selectedTechnique(run,slot)?.id===choice.id
    ?selectedTechniqueForm(run,slot,choice.id):null;
}

export function equippedBuildTechniques(run){
  return [0,1].map(slot=>{
    const choice=selectedTechnique(run,slot),ready=artUnlocked(run,slot)&&techniqueOwned(run,slot,choice.id);
    return {slot,choice,status:ready?'equipped':'locked',form:equippedForm(run,slot,choice)};
  });
}

export function buildFormConditions(run,pair){
  return pair.flatMap(({slot,form})=>{
    if(!form)return [];
    const partner=pair.find(item=>item.slot!==slot),partners=comboPartners[form.id];
    const samePair=partner?.status==='equipped'&&(!partners||partners.includes(partner.form?.id)||partners.includes(partner.choice.id));
    const rank=comboRanks[form.id],learned=!rank||techniqueFormRefinementRank(run,form)>=rank;
    const threadRank=form.id==='sentry-lantern'&&samePair&&techniqueFormRefinementRank(run,partner.form)<3;
    const label=!form.combo?'사용 방식':!samePair?'다른 조합에서 발동':!learned?`${rank}랭크 필요`:
      threadRank?'실잇기 인장 3랭크 필요':'장착 연계';
    return [{slot,form,label,text:form.combo||form.description}];
  });
}

export function buildTechniques(run,build){
  if(!build.pair)return [];
  return techniquePair(run.weapon).flatMap((id,slot)=>{
    const choice=techniqueChoices(run.weapon,slot).find(entry=>entry.id===id);
    if(!choice)return [];
    const owned=techniqueOwned(run,slot,id),equipped=owned&&selectedTechnique(run,slot)?.id===id;
    return [{slot,choice,status:equipped?'equipped':owned?'owned':'locked',form:equippedForm(run,slot,choice)}];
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
    const matching=buildChoices(run).find(build=>build.pair&&techniquePair(run.weapon)[card.techniqueSlot]===card.technique.id);
    return matching?matching.name+' · 연계 기술':'';
  }
  if(card.unlock||!card.path)return '';
  const matches=build=>build.paths.some(path=>buildTraining(run,path).path===card.path);
  const matching=matches(recommended)?recommended:buildChoices(run).find(matches);
  if(!matching)return '';
  const label=card.mastery?'추천 능력치 수련':card.inscription||card.path.startsWith('rune')?'추천 각인':'빌드 추천';
  return matching.name+' · '+label;
}
