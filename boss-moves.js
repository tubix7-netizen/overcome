// One entry is one counterattack for the health gate. Each beat gets its own
// windup. Offsets are in the cast's original frame (right, forward), so the
// player can bait a mark and then move without dragging the warning with them.
const pi=Math.PI;
const move=(reach,opening,...beats)=>({reach,opening,beats});
const cut=(radius,halfAngle,wind,turn=0)=>({kind:'swing',radius,halfAngle,wind,turn});
const charge=(range,width,wind,turn=0)=>({kind:'rush',range,width,wind,turn});
const marks=(radius,offsets,wind,fire=false)=>({kind:'rain',radius,offsets,wind,fire});
const volley=(angles,wind,options={})=>({kind:'bolt',angles,wind,speed:6.8,range:9,...options});
const hint=(beat,tell)=>({...beat,tell});
const seal={kind:'summon',radius:1.25,wind:1.18};
const center=[[0,0]], sides=[[-2.5,0],[2.5,0]];
const hollow=(innerRadius,radius,wind)=>({...marks(radius,center,wind),innerRadius});
const fork=[-.43,.43], fan=[-.40,0,.40];
const crown=Array.from({length:5},(_,i)=>[2.8*Math.cos(2*pi*i/5),2.8*Math.sin(2*pi*i/5)]);
const spokes=Array.from({length:6},(_,i)=>i*pi/3);
const gates=volley([0,0],1,{lanes:[-1.65,1.65],tell:'두 줄 사이로 열린 문을 통과하세요'});
const thrust=volley([0],.93,{speed:8.6});
const ember=marks(1.75,center,1.12,true);
const sweep=cut(3,1.24,.90);
const lunge=charge(4.3,.82,.98);

const scores={
  // The shrinking lamp remains the safe ground. Slip behind the blade or
  // sidestep the committed charge and its long recovery.
  nicolas:{swing:move(3,1.30,sweep),
    rush:move(4.3,1.78,hint(lunge,'돌진 옆으로 피한 뒤, 니골라 등 뒤에서 벗어나세요'),cut(2.65,.96,1.09,pi)),
    rain:move(8,1.55,ember,hint(marks(1.20,sides,1.07,true),'불씨가 양옆으로 번집니다 · 원 밖의 빈 자리로 피하세요'))},
  // Hold the teal seal to deny the reinforcement. The radial bolts have
  // a walkable wedge between spokes once the pilgrim steps away from the caster.
  congregation:{circle:move(6,1.40,volley(spokes,1.08,{range:7.8}),
    volley(spokes,1.07,{turn:pi/6,range:7.8,tell:'사슬 탄막이 엇갈립니다 · 새로운 틈으로 옮기세요'})),summon:move(6,1.85,seal),
    fan:move(6,1.45,volley(fork,1),thrust)},
  balak:{rush:move(4.8,1.55,charge(4.8,.82,1.05),
    hint({...cut(2.75,.78,1.18),retarget:true},'발락이 착지한 자리에서 다시 겨눕니다 · 옆으로 피하세요')),
    swing:move(3,1.55,cut(3,1.45,.92),cut(3,.90,.83,pi))},
  balaam:{bolt:move(8,1.38,thrust),
    rain:move(8,1.60,marks(1.25,[[0,0],[0,2.7],[0,5.4]],1.18),
      hint(marks(1.25,sides,1.05),'제단의 양옆이 터집니다 · 가운데로 돌아가세요')),
    fan:move(7,1.5,volley(fan,1.05))},
  // The fork leaves the middle open. The furnace first marks the pilgrim's
  // flanks, then burns the space between them.
  jezebel:{fan:move(7,1.42,volley(fork,1,{tell:'첫 불길은 가운데가 비어 있습니다'}),
    volley([0],1.03,{tell:'가운데로 불길이 돌아옵니다 · 옆으로 피하세요'})),
    rain:move(8,1.65,hint(marks(1.45,sides,1.1),'양옆이 먼저 타오릅니다 · 다음은 가운데예요'),ember),
    circle:move(7,1.5,volley(spokes,1.12,{turn:pi/6}))},
  sardis:{swing:move(3.2,1.62,hint(cut(3.2,1.1,1.12),'앞을 벤 뒤 등 뒤를 벱니다 · 옆으로 피하세요'),cut(3.2,1.1,.86,pi)),
    circle:move(4,1.65,hint(hollow(1.65,4.05,1.28),'첫 종소리는 고리 안쪽이 안전합니다'),
      hint(marks(1.60,center,1.12),'둘째 종소리는 가운데를 울립니다 · 고리 밖으로 피하세요')),
    rush:move(4,1.5,lunge)},
  philadelphia:{bolt:move(7,1.55,gates,volley([0],1.06,{range:7.8,tell:'문이 닫힙니다 · 가운데 줄에서 벗어나세요'})),
    rush:move(4.8,1.62,charge(4.8,.66,1.08)),
    swing:move(4,1.5,cut(4,.59,1))},
  laodicea:{rain:move(8,1.65,marks(1.65,center,1.04),hint(marks(1.42,sides,.93),'양옆이 터집니다 · 첫 원 자리로 돌아가세요')),
    swing:move(3,1.48,cut(3,pi,1.15),hint(marks(1.7,center,1.12),'식은 재가 첫 자리에 쏟아집니다 · 옆으로 이동하세요')),
    fan:move(7,1.5,volley(fork,.98),volley([0],.85))},
  harlot:{rain:move(8,1.72,hint(marks(1.35,crown,1.22),'왕관의 원 사이에서 기다리세요'),hint(marks(1.9,center,1.06),'왕관이 닫힙니다 · 가운데에서 벗어나세요')),
    summon:move(7,1.85,seal),circle:move(6,1.5,volley(spokes,1.1))},
  ten_kings:{swing:move(2.55,1.3,cut(2.55,.87,1)),rush:move(3.6,1.4,charge(3.6,.62,1.12))},
  eighth_king:{rush:move(5,1.9,hint(charge(5,.94,1.18),'왕이 같은 길로 되돌아옵니다 · 옆으로 피하세요'),charge(5,.94,.95,pi)),
    rain:move(8,1.55,marks(1.4,[[0,0],[0,3],[-3,0],[3,0]],1.2)),
    circle:move(4.3,1.55,cut(4.3,pi,1.3))},
  fallen_angel:{bolt:move(7,1.32,volley(fork,1.05)),circle:move(6,1.4,volley([0,pi/2,pi,3*pi/2],1.08))},
  dragon:{fan:move(6,1.85,hint(cut(6,.51,1.25,-.68),'세 번 휩씁니다 · 지나간 자리로 피하세요'),cut(6,.51,.83),cut(6,.51,.83,.68)),
    rush:move(5.2,1.6,charge(5.2,1.12,1.18)),rain:move(8,1.65,marks(1.6,[[0,-3],[0,0],[0,3]],1.22,true))},
  serpent:{rush:move(4.4,1.68,hint(charge(4.4,.65,.98),'옆으로 피하세요 · 착지한 뱀이 다시 겨눕니다'),{...cut(2.8,.68,.96),retarget:true}),
    swing:move(3.4,1.48,cut(3.4,1.72,1.06,pi),cut(3.4,.85,.87)),fan:move(7,1.4,volley(fork,.98))},
  // The true finale crosses two six-spoke volleys, then closes the crown.
  // Its charge ends in a full-circle impact at the landing point.
  sin:{circle:move(7,1.78,volley(spokes,1.15),volley(spokes,.99,{turn:pi/6,tell:'둘째 탄막이 빗겨 옵니다 · 새 틈으로 옮기세요'})),
    rain:move(8,1.82,marks(1.9,center,1.16),marks(1.42,crown,1.0)),
    rush:move(5.2,1.9,charge(5.2,.9,1.1),cut(2.75,pi,1.15))},
  false_sin:{fan:move(6,1.65,volley(fork,1.18,{speed:4.8,range:6})),
    rain:move(7,1.75,marks(1.45,center,1.18))},
  warden:{swing:move(2.65,1.35,cut(2.65,pi,1)),rush:move(4,1.4,lunge)}
};
const mirror={
  sword:{swing:move(3,1.5,cut(3,1,.91),cut(3,1,.88,.85)),rush:move(4.3,1.5,lunge)},
  greatsword:{rush:move(4,1.6,lunge),swing:move(3.6,1.65,cut(3.6,2.24,1.3)),rain:move(7,1.5,marks(2,center,1.18))},
  bow:{bolt:move(8,1.35,thrust),fan:move(7,1.5,volley(fan,.99))},
  wand:{summon:move(6,1.75,seal),swing:move(3,1.4,sweep),circle:move(6,1.5,volley(spokes,1.18))},
  scales:{fan:move(7,1.4,volley(fan,1)),circle:move(6,1.45,volley(spokes,1.08)),rain:move(8,1.55,marks(1.55,sides,1.15))}
};
export function bossScore(role,area,weapon){
  if(role==='old_self')return mirror[weapon]||mirror.sword;
  if(role==='warden'&&['sardis','philadelphia','laodicea'].includes(area))return scores[area];
  return scores[role];
}

function offsetPoint(origin,angle,right,forward){
  const dx=Math.sin(angle),dz=Math.cos(angle);
  return {x:origin.x+dz*right+dx*forward,z:origin.z-dx*right+dz*forward};
}

// Compile world-space geometry once per tell. Release uses these same shapes,
// including their wall-clipped ends and the bearing of the previous beat.
export function bossShapes(beat,origin,mark,angle,bodyRadius,heroRadius,clipLane,walkable,freeLine){
  function lane(point,bearing,width,clearance){
    return {type:'dangerLane',...point,...clipLane(point,bearing,beat.range,width,clearance)};
  }
  switch(beat.kind){
    case 'swing':
      return [{type:'dangerZone',...origin,angle,radius:beat.radius,halfAngle:beat.halfAngle}];
    case 'rush':
      return [lane(origin,angle,beat.width,bodyRadius)];
    case 'rain':
      return beat.offsets.map(([r,f])=>offsetPoint(mark,angle,r,f))
        .filter(p=>walkable(p.x,p.z,.075))
        .map(p=>({type:'dangerZone',...p,radius:beat.radius,halfAngle:pi,...beat.innerRadius&&{innerRadius:beat.innerRadius}}));
    case 'bolt':
      return beat.angles.map((a,i)=>{
        const point=offsetPoint(origin,angle,beat.lanes?.[i]??0,0);
        return lane(point,angle+a,heroRadius+.23,.085);
      }).filter(p=>walkable(p.x,p.z,.085)&&p.range>0);
    case 'summon':{
      const point=[-1.85,1.85,0].map(side=>offsetPoint(mark,angle,side,0))
        .find(p=>walkable(p.x,p.z,.40)&&freeLine(mark,p,heroRadius));
      return point?[{type:'summonSeal',...point,radius:beat.radius,color:'#9ce8e5',side:'enemy',interruptible:true}]:[];
    }
  }
}

export function bossTell(e){
  const {beat,shapes,index,move}=e.cast;
  const label=move.beats.length>1?(index+1)+'/'+move.beats.length+'　':'';
  if(beat.tell)return label+beat.tell;
  switch(beat.kind){
    case 'summon':return label+'청록색 봉인 안에 서서 소환을 막으세요';
    case 'rush':return label+'돌진 경로 옆으로 피하세요';
    case 'rain':return label+'표시된 원 바깥으로 이동하세요';
    case 'swing':return label+(beat.halfAngle===pi?'충격파의 원 밖으로 피하세요':'붉은 부채꼴 밖으로 피하세요');
    case 'bolt':return label+(shapes.length===1?'옆으로 피하거나 탄환을 향해 돌진하세요':'붉은 선 사이로 이동하세요');
  }
}
