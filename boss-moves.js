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
const beams=(angles,range,width,wind,options={})=>({kind:'beam',angles,range,width,wind,...options});
const turningBlade=(radius,innerRadius,turnArc,wind,duration,options)=>({
  kind:'turningBlade',radius,innerRadius,turnArc,wind,duration,bladeHalfAngle:.19,...options
});
const ripple=(innerRadius,radius,width,wind,duration,options)=>({
  kind:'ripple',radius,innerRadius,width,wind,duration,...options
});
const breakSeals=(radius,offsets,wind,tell)=>({kind:'shatter',radius,offsets,wind,tell});
const seal={kind:'summon',radius:1.25,wind:1.18};
const refuge=(side,wind,tell)=>({kind:'refuge',side,radius:1.20,wind,tell});
const returnBolt=volley([0],1.22,{retarget:true,speed:5.1,range:9,counterOnly:true,
  tell:'응징탄이 옵니다 · 날아오는 탄환을 향해 대시해 되받으세요'});
const center=[[0,0]], sides=[[-2.5,0],[2.5,0]];
const hollow=(innerRadius,radius,wind)=>({...marks(radius,center,wind),innerRadius});
const fork=[-.43,.43], fan=[-.40,0,.40];
const cardinal=[0,pi/2,pi,3*pi/2];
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
  nicolas:{swing:move(3,1.80,sweep,
    ripple(1.52,4.65,.57,1.08,.93,{tell:'등잔의 불길이 퍼집니다 · 그림자 곁에 붙거나 불길 안으로 대시하세요'})),
    rush:move(4.3,2.05,hint(lunge,'돌진 뒤 갈고리가 돌아옵니다 · 칼날이 지나간 쪽으로'),
      turningBlade(3.35,.78,2.16,1.16,.68,{turn:pi,tell:'등 뒤를 훑는 갈고리 · 지나간 칼날을 따라가세요'})),
    rain:move(8,1.55,ember,hint(marks(1.20,sides,1.07,true),'불씨가 양옆으로 번집니다 · 원 밖의 빈 자리로 피하세요'))},
  // Hold the teal seal to deny the reinforcement. The radial bolts have
  // a walkable wedge between spokes once the pilgrim steps away from the caster.
  congregation:{circle:move(6,1.40,volley(spokes,1.08,{range:7.8}),
    volley(spokes,1.07,{turn:pi/6,range:7.8,tell:'사슬 탄막이 엇갈립니다 · 새로운 틈으로 옮기세요'})),summon:move(6,1.85,seal),
    fan:move(6,2.85,volley(fork,1),returnBolt)},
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
    circle:move(4.3,1.55,ripple(.85,5.25,.76,1.22,.92,{tell:'왕관의 파문이 퍼집니다 · 파문을 가로지르세요'}))},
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
  warden:{swing:move(2.65,1.35,cut(2.65,pi,1)),rush:move(4,1.68,lunge,
    ripple(1.27,3.95,.56,1.09,.76,{tell:'파수꾼이 착지한 곳에서 돌가루가 번집니다 · 지나간 고리를 건너세요'}))}
};
const mirror={
  sword:{swing:move(3,1.5,cut(3,1,.91),cut(3,1,.88,.85)),rush:move(4.3,1.5,lunge)},
  greatsword:{rush:move(4,1.6,lunge),swing:move(3.6,1.65,cut(3.6,2.24,1.3)),rain:move(7,1.5,marks(2,center,1.18))},
  bow:{bolt:move(8,1.35,thrust),fan:move(7,1.5,volley(fan,.99))},
  wand:{summon:move(6,1.75,seal),swing:move(3,1.4,sweep),circle:move(6,1.5,volley(spokes,1.18))},
  scales:{fan:move(7,1.4,volley(fan,1)),circle:move(6,1.45,volley(spokes,1.08)),rain:move(8,1.55,marks(1.55,sides,1.15))}
};
const mirroredFinal={
  sword:move(4.3,1.62,lunge,hint({...cut(2.85,.94,1.18),retarget:true},'착지 뒤 다시 겨눕니다 · 옆으로 빠지세요')),
  greatsword:move(4,1.70,cut(3.6,1.54,1.24),hint(marks(1.85,center,1.26),'대검을 피한 뒤 처음 서 있던 자리를 비우세요')),
  bow:move(8,1.65,gates,hint(volley(fan,1.18,{retarget:true}),'그림자가 다시 겨눕니다 · 선 사이를 확인하세요')),
  wand:move(6,1.72,seal,volley(spokes,1.18,{turn:pi/6})),
  scales:move(8,1.72,volley(fork,1.12),hint(hollow(1.65,3.9,1.25),'저울이 바깥을 누릅니다 · 고리 안이 안전합니다'))
};
const finales={
  nicolas:move(8,1.86,hint(marks(1.1,sides,1.12,true),'양옆의 불씨를 피하고 촛불 반경을 지키세요'),ember,
    hint({...cut(2.8,1.05,1.36),retarget:true},'그림자가 다시 겨눕니다 · 부채꼴 옆으로 빠지세요')),
  congregation:move(6,1.85,seal,
    beams(cardinal,6,.56,1.22,{at:'mark',tell:'처음 서 있던 자리에서 쇠사슬이 뻗습니다 · 대각선으로 피하세요'}),
    beams(cardinal,6,.56,1.04,{at:'mark',turn:pi/4,tell:'사슬이 비스듬히 교차합니다 · 먼저 지나간 줄로 옮기세요'})),
  balak:move(4.8,1.68,charge(4.8,.82,1.16),hint(cut(2.85,1.24,1.22,pi),'발락이 등 뒤를 벱니다 · 돌진 끝의 양옆으로 피하세요')),
  balaam:move(8,1.7,hint(hollow(1.55,3.85,1.22),'저주의 고리 안이 안전합니다'),
    ripple(.58,4.35,.70,1.08,.91,{at:'mark',inward:true,tell:'저주가 가운데로 조여 옵니다 · 고리 밖으로 빠져나가세요'}),thrust),
  jezebel:move(8,1.75,volley(fork,1.15,{tell:'두 불길 사이가 열려 있습니다'}),
    breakSeals(3.4,[[-1.85,0],[1.85,0]],2.28,'불씨 둘을 공격해 풀무를 끄세요 · 불씨가 남으면 붉은 원 밖으로'),
    volley([0],1.18,{retarget:true,tell:'새로 겨눈 불길의 옆으로 피하세요'})),
  sardis:move(4,1.82,lunge,
    ripple(.95,5.05,.68,1.20,.97,{at:'mark',tell:'첫 종은 처음 선 자리에서 퍼집니다 · 지나간 고리 안으로'}),
    ripple(.95,5.05,.68,1.20,1.04,{at:'mark',inward:true,tell:'메아리가 안으로 돌아옵니다 · 고리를 가로질러 바깥으로'})),
  philadelphia:move(7,3.0,
    beams([0,0],8,.63,1.10,{lanes:[-1.65,1.65],tell:'빛의 문이 양옆을 닫습니다 · 가운데가 열려 있습니다'}),
    refuge(1,1.62,'첫 번째 빛의 문 안에서 파동을 버티세요'),
    refuge(-1,1.85,'두 번째 빛의 문으로 옮기세요 · 두 문을 지키면 큰 빈틈이 열립니다')),
  laodicea:move(8,1.78,hint(hollow(1.55,4.10,1.24),'잿더미의 바깥 고리가 일어납니다 · 중심이 안전합니다'),
    hint(marks(1.58,center,1.15),'식은 재가 중심을 덮습니다 · 바깥으로 피하세요'),
    beams([0,pi],5.5,.69,1.19,{at:'mark',retarget:true,tell:'증기가 현재 방향과 그 반대로 뻗습니다 · 옆으로 피하세요'})),
  harlot:move(8,1.82,hint(marks(1.35,crown,1.25),'왕관의 바깥 점 사이로 이동하세요'),
    hint(marks(1.8,center,1.19),'왕관이 닫힙니다 · 처음 자리를 비우세요'),volley(spokes,1.2,{turn:pi/6})),
  eighth_king:move(5,3.1,charge(5,.86,1.16),
    refuge(-1,1.60,'왕관이 울립니다 · 첫 번째 청록색 피난처로'),
    refuge(1,1.82,'왕관이 다시 울립니다 · 두 번째 피난처로 옮기세요')),
  dragon:move(8,1.96,hint(marks(1.45,[[0,-2.8],[0,0],[0,2.8]],1.21,true),'용의 숨결이 일렬로 타오릅니다 · 줄 옆으로 피하세요'),
    turningBlade(5.65,1.22,-2.62,1.34,1.16,{retarget:true,tell:'용의 숨결이 회전합니다 · 목 아래로 파고들거나 불길을 건너세요'})),
  serpent:move(4.8,1.82,charge(4.8,.70,1.14),hint({...cut(3.05,.85,1.25),retarget:true},'뱀이 고개를 돌립니다 · 새로운 부채꼴 밖으로 피하세요'),
    turningBlade(3.75,.88,2.60,1.26,.82,{turn:pi,tell:'뱀이 꼬리를 감아 돌아옵니다 · 꼬리가 지나간 쪽으로'})),
  sin:move(8,2.05,volley(spokes,1.21,{turn:pi/6,tell:'별빛처럼 갈라지는 선 사이로 이동하세요'}),
    breakSeals(4.25,[[-2.1,.4],[2.1,.4]],2.45,'두 균열을 공격해 붕괴를 막으세요 · 남아 있으면 바깥으로'),
    beams(cardinal,7.4,.72,1.21,{at:'mark',turn:pi/4,tell:'균열이 대각선으로 갈라집니다 · 붉은 선 사이로 피하세요'}))
};
export function bossScore(role,area,weapon){
  if(role==='old_self')return {...(mirror[weapon]||mirror.sword),finale:mirroredFinal[weapon]||mirroredFinal.sword};
  const key=role==='warden'&&['sardis','philadelphia','laodicea'].includes(area)?area:role;
  return finales[key]?{...scores[key],finale:finales[key]}:scores[key];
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
    case 'turningBlade':
      return [{type:'dangerZone',...origin,angle,radius:beat.radius,innerRadius:beat.innerRadius,
        halfAngle:Math.abs(beat.turnArc)/2+beat.bladeHalfAngle,turnArc:beat.turnArc}];
    case 'ripple':
      return [{type:'dangerZone',...(beat.at==='mark'?mark:origin),angle,radius:beat.radius,innerRadius:beat.innerRadius,
        halfAngle:pi,rippleDirection:beat.inward?-1:1}];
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
    case 'beam':
      return beat.angles.map((bearing,i)=>{
        const point=offsetPoint(beat.at==='mark'?mark:origin,angle,beat.lanes?.[i]??0,0);
        return lane(point,angle+bearing,beat.width,.085);
      }).filter(p=>walkable(p.x,p.z,.085)&&p.range>.2);
    case 'shatter':
      return [{type:'dangerZone',...mark,radius:beat.radius,halfAngle:pi}];
    case 'refuge':{
      const point=[[beat.side*2,0],[beat.side*1.25,1],[-beat.side*1.8,0],[0,1.55],[0,0]]
        .map(([right,forward])=>offsetPoint(mark,angle,right,forward))
        .find(p=>walkable(p.x,p.z,.42)&&freeLine(mark,p,heroRadius));
      return [{type:'summonSeal',...(point||mark),radius:beat.radius,interruptible:true}];
    }
    case 'summon':{
      const point=[-1.85,1.85,0].map(side=>offsetPoint(mark,angle,side,0))
        .find(p=>walkable(p.x,p.z,.40)&&freeLine(mark,p,heroRadius));
      return point?[{type:'summonSeal',...point,radius:beat.radius,color:'#9ce8e5',side:'enemy',interruptible:true}]:[];
    }
  }
}

// The windup marks the entire path. During the strike only this moving slice
// is dangerous; it feeds both contact and the painted floor at the fixed step.
export function movingBossShape(beat,shape,progress){
  if(beat.kind==='turningBlade')return {...shape,moving:true,
    angle:shape.angle+beat.turnArc*(progress-.5),halfAngle:beat.bladeHalfAngle};
  const t=beat.inward?1-progress:progress;
  const inside=beat.innerRadius+t*(beat.radius-beat.innerRadius-beat.width);
  return {...shape,moving:true,innerRadius:inside,radius:inside+beat.width};
}

export function bossSealPoints(beat,mark,angle,walkable,freeLine){
  return beat.offsets.map(([right,forward])=>
    [1,.72,.46].map(scale=>offsetPoint(mark,angle,right*scale,forward*scale))
      .find(p=>walkable(p.x,p.z,.32)&&freeLine(mark,p,.20))
  ).filter(Boolean);
}

export function bossTell(e){
  const {beat,shapes,index,move,anchors}=e.cast;
  const label=move.beats.length>1?(index+1)+'/'+move.beats.length+'　':'';
  if(beat.kind==='shatter'){
    const remaining=anchors.filter(a=>a.hp>0).length;
    if(!remaining)return label+'폭발을 막았습니다 · 보스의 빈틈을 노리세요';
    if(remaining===1)return label+'보라색 표식 하나가 남았습니다 · 공격하거나 붉은 원 밖으로 피하세요';
  }
  if(beat.tell)return label+beat.tell;
  switch(beat.kind){
    case 'summon':return label+'청록색 봉인 안에 서서 소환을 막으세요';
    case 'rush':return label+'돌진 경로 옆으로 피하세요';
    case 'rain':return label+'표시된 원 바깥으로 이동하세요';
    case 'swing':return label+(beat.halfAngle===pi?'충격파의 원 밖으로 피하세요':'붉은 부채꼴 밖으로 피하세요');
    case 'bolt':return label+(shapes.length===1?'옆으로 피하거나 탄환을 향해 돌진하세요':'붉은 선 사이로 이동하세요');
  }
}
