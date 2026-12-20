// The menu and the fight use the same catalogue. Only the opening skill
// spends a normal link. A second, different family can finish it instead.
import {weaveEffects} from './weave.js';
export const followSeconds=4;
const finish=(id,name,description)=>({id,name,description,color:weaveEffects[id].color});
export const finishers={
  basic:finish('basic','깊은 호흡','마나 5를 되찾고 첫 기술의 남은 대기 시간을 1초 줄입니다.'),
  watchman:finish('watchman','방패 세우기','적중 직후 0.8초간 피해를 막습니다. 적의 큰 공격 직전에 맞히세요.'),
  scout:finish('scout','약점 포착','맞힌 적에게 1.6초간 빈틈을 만듭니다. 남겨 둔 기술로 노리세요.'),
  cantor:finish('cantor','서리 파편','주변을 냉각합니다. 표적이 이미 냉각됐다면 먼저 번개로 깨뜨립니다.'),
  warder:finish('warder','쐐기','충격파로 경직을 18 쌓습니다. 이미 무너진 적에게는 추가 피해를 줍니다.'),
  kindler:finish('kindler','불씨 폭발','적중한 자리에 불꽃이 터집니다. 표적이 불타고 있으면 폭발 범위와 피해가 커집니다.'),
  wayfarer:finish('wayfarer','바람걸음','주변 적을 밀어내며 대시를 1회 되찾습니다.')
};
const pairs=new Map();
function pair(a,b,id,name,color,description){
  const data={id,name,color,description};
  pairs.set(a+'/'+b,data);
  pairs.set(b+'/'+a,data);
}
pair('watchman','scout','cover','엄호 사격','#ffe8a1','0.9초간 방어합니다. 공격을 막으면 가장 가까운 적에게 관통 화살 3발을 돌려줍니다.');
pair('watchman','cantor','wall','겨울 성벽','#afeaff','주변 적을 냉각하고 가까운 일반 탄환을 최대 5개 지웁니다. 지운 탄환마다 마나 3을 회복합니다.');
pair('watchman','warder','bastion','성문 반격','#edcbff','1초간 방어합니다. 공격을 막으면 자신 주위에 경직 36을 쌓는 충격파가 터집니다.');
pair('watchman','kindler','altar','타는 제단','#ffb46f','발밑에 불을 피웁니다. 0.8초 뒤 불꽃 안에 남으면 1초간 보호받고 주변 적에게 화염 피해를 줍니다.');
pair('watchman','wayfarer','shelter','피난길','#b6f9c9','대시 1회를 되찾습니다. 3초 안에 대시하면 도착 후 1초간 보호받고 마나 8을 회복합니다.');
pair('scout','cantor','hail','우박 화살','#9be3ff','시야 안의 적 최대 3명에게 냉각 화살을 한 발씩 발사합니다. 적이 하나면 0.42초 뒤 한 발 더 쏩니다. 냉각된 적에게는 번개 화살을 쏩니다.');
pair('scout','warder','pin','틈새 저격','#edceff','0.55초 뒤에도 조준한 원 안에 있는 표적에게 경직 26을 쌓고 1.5초간 빈틈을 엽니다.');
pair('scout','kindler','hunt','불길 추적','#ffb17c','표적을 따라 두 번 폭발합니다. 두 번째 폭발이 불타는 표적에 맞으면 1.1초간 빈틈이 생깁니다. 시전 전에 불붙였다면 강한 폭발이 한 번 더 터집니다.');
pair('scout','wayfarer','crossfire','교차 사격','#9bf8de','대시 1회를 되찾습니다. 3초 안에 대시하면 출발점과 도착점에서 표적에게 관통 화살을 쏩니다.');
pair('cantor','warder','glacier','빙하 낙하','#afc9ff','적을 끌어모은 뒤 0.55초 후 얼음이 떨어집니다. 냉각된 적은 번개로 깨뜨리고 일반 적은 잠시 멈춥니다.');
pair('cantor','kindler','thaw','해빙','#ffbc91','주변을 냉각하고 0.7초 뒤 불을 붙여 빈틈을 엽니다. 적이 모일수록 강해집니다(최대 3명).');
pair('cantor','wayfarer','blizzard','눈보라','#aeefff','대시 1회를 되찾습니다. 3초 안에 대시하면 출발점에 적을 두 번 끌어모아 냉각합니다.');
pair('warder','kindler','kiln','풀무질','#ff976e','같은 자리를 두 번 내려칩니다. 두 번째 불기둥은 경직되거나 균형을 잃은 적에게 더 강합니다.');
pair('warder','wayfarer','breach','돌파','#d4c2ff','대시 1회를 되찾습니다. 3초 안에 대시하면 도착 지점에서 경직 24를 쌓고 주변 적에게 1초간 빈틈을 만듭니다.');
pair('kindler','wayfarer','trail','불길 가르기','#ffc46e','대시 1회를 되찾습니다. 3초 안에 대시하면 경로에 불꽃이 두 차례 번집니다. 적을 가로지르세요.');
export const fusionFor=(a,b)=>pairs.get(a+'/'+b)||null;

// Keep a single, consumable choice per encounter. Neither a failed cast
// nor another pellet from the same release can spend it a second time.
export function createFollow(slots,rapid){
  let pending=null,result=null;
  const live=time=>pending&&time<pending.until;
  function open(time,slot){
    pending={id:slots[slot],slot,steps:0,at:time,until:time+followSeconds};
    result=null;
  }
  function take(time,move){
    const {slot}=pending;
    pending=null;
    result={name:move.name,color:move.color,until:time+1.25};
    return {move,slot};
  }
  function cast(time,slot){
    if(!live(time)||slot===pending.slot)return;
    const move=fusionFor(pending.id,slots[slot]);
    if(move)return take(time,move);
  }
  function contact(time,level,entry){
    if(!live(time))return;
    if(rapid){
      if(!entry?.onFoot||entry.followCounted||!(entry.at>=pending.at))return;
      entry.followCounted=true;
      if(++pending.steps<3)return;
    }else if(!(level>=2))return;
    return take(time,finishers[pending.id]);
  }
  function hud(time){
    const follow=live(time)?{id:pending.id,slot:pending.slot,seconds:pending.until-time,steps:pending.steps,rapid}:null;
    return {follow,result:result?.until>time?result:null};
  }
  function clear(){pending=result=null}
  return {open,cast,contact,hud,clear,live};
}
