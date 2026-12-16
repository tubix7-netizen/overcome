import {journeyTotals} from './pilgrimage-legacy.js';

const lessons=[
  {id:'tailwind',name:'순풍',requirement:25,cooldown:5,
    description:'적을 처치하면 2초 동안 이동 속도가 20% 빨라집니다.'},
  {id:'opening',name:'틈새 호흡',requirement:150,cooldown:4,
    description:'완벽 회피나 대시 반사에 성공하면 첫째 고유기의 남은 대기 시간이 1초 줄어듭니다.'},
  {id:'rooted',name:'뿌리내림',requirement:350,cooldown:5,
    description:'0.5초 이상 멈춘 상태에서 맞으면 밀려나지 않습니다. 피해는 그대로 받습니다.'}
];

export function trainingLesson(id){
  return lessons.find(lesson=>lesson.id===id);
}

export function trainingOptions(state){
  const {kills}=journeyTotals(state);
  return lessons.map(({id,name,requirement,description,cooldown})=>{
    const unlocked=kills>=requirement;
    if(id==='rooted'&&state.run?.weapon==='greatsword'&&state.run.artTraining?.['calling:greatsword']>=2){
      description='0.5초 이상 멈추면 밀려나지 않습니다. 현재는 거인의 뼈대와 겹쳐 추가 효과가 없습니다.';
    }
    return {id,name,requirement,description:description+' · 재발동 '+cooldown+'초',unlocked,selected:unlocked&&state.training===id};
  });
}

export function trainingFor(state){
  const lesson=trainingLesson(state.training);
  return lesson&&journeyTotals(state).kills>=lesson.requirement?lesson.id:null;
}

export function selectTraining(state,id){
  const {run}=state;
  if(run?.phase!=='hub'||run.map||run.visitingVillage||!(run.hp>0))return false;
  const option=trainingOptions(state).find(lesson=>lesson.id===id);
  if(!option?.unlocked)return false;
  state.training=option.selected?null:id;
  return true;
}
