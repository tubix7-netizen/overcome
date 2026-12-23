// One entry is one counterattack for the health gate. Each beat gets its own
// windup. Offsets are in the cast's original frame (right, forward), so the
// player can bait a mark and then move without dragging the warning with them.
import {wraths} from './boss-wrath.js';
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
// Keep a readable reaction window for attacks that relocate the boss or
// ask for a timed return, even when phase, frenzy and cycle speed stack.
// A leap lands on the pilgrim's first position: the painted circle is the landing.
const leap=(radius,wind,tell)=>({kind:'rain',radius,offsets:[[0,0]],wind,leap:true,minimumWind:.86,tell:tell||'뛰어올라 내려찍습니다 · 처음 선 자리에서 벗어나세요'});
// A blink moves the caster behind or beside the pilgrim before the beat is painted.
const blink=(beat,side='behind',tell)=>({...beat,blink:side,minimumWind:.90,tell:tell||beat.tell});
const refuge=(side,wind,tell)=>({kind:'refuge',side,radius:1.20,wind,tell});
const returnBolt=volley([0],1.22,{retarget:true,speed:5.1,range:9,counterOnly:true,minimumWind:.90,
  tell:'응징탄이 옵니다 · 날아오는 탄환을 향해 대시해 되받으세요'});
// The lord plants its feet and calls down a whole storm of its wrath. The
// painted ring around it is the opening roar; it can be struck all the while.
const storm=(id,count,wind=1.12,tell,also)=>({kind:'storm',storm:id,count,wind,radius:2.05,minimumWind:.95,...also&&{also},
  tell:tell||wraths[id].tell});
const fury=(...beats)=>({...move(8,2.1,...beats),stage:2});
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
  nicolas:{fury:fury(storm('embers',6)),
    swing:move(3,1.80,sweep,
    ripple(1.52,4.65,.57,1.08,.93,{tell:'등잔의 불길이 퍼집니다 · 그림자 곁에 붙거나 불길 안으로 대시하세요'})),
    rush:move(4.3,2.05,hint(lunge,'돌진 뒤 갈고리가 돌아옵니다 · 칼날이 지나간 쪽으로'),
      turningBlade(3.35,.78,2.16,1.16,.68,{turn:pi,tell:'등 뒤를 훑는 갈고리 · 지나간 칼날을 따라가세요'})),
    rain:move(8,1.55,ember,hint(marks(1.20,sides,1.07,true),'불씨가 양옆으로 번집니다 · 원 밖의 빈 자리로 피하세요')),
    leap:{...move(8,1.6,leap(2.0,1.15,'그림자가 뛰어듭니다 · 처음 선 자리에서 벗어나세요'),
      ripple(1.0,4.2,.6,1.0,.85,{tell:'착지한 자리에서 불길이 번집니다 · 고리를 건너세요'})),stage:2}},
  // Hold the teal seal to deny the reinforcement. The radial bolts have
  // a walkable wedge between spokes once the pilgrim steps away from the caster.
  congregation:{fury:fury(storm('spiral',15,1.2,'사단의 회가 원을 그립니다 · 보스 곁을 같은 방향으로 도세요')),
    circle:move(6,1.40,volley(spokes,1.08,{range:7.8}),
    volley(spokes,1.07,{turn:pi/6,range:7.8,tell:'사슬 탄막이 엇갈립니다 · 새로운 틈으로 옮기세요'})),summon:move(6,1.85,seal),
    fan:move(6,2.85,volley(fork,1),returnBolt),
    accuse:{...move(6,1.6,blink(cut(2.8,1.1,1.05),'behind','참소자가 등 뒤에 나타납니다 · 앞으로 빠지세요'),
      volley(spokes,1.0,{range:6.5,tell:'참소가 사방으로 흩어집니다 · 틈으로'})),stage:2}},
  balak:{fury:fury(leap(2.2,1.15,'발락이 세 번 뛰어내립니다 · 계속 움직이세요'),{...leap(2.2,.98),fresh:true,retarget:true,tell:'두 번째 도약 · 새 착지점을 비우세요'},{...leap(2.4,.98),fresh:true,retarget:true,tell:'세 번째 도약 · 멈추지 마세요'}),
    rush:move(4.8,1.55,charge(4.8,.82,1.05),
    hint({...cut(2.75,.78,1.18),retarget:true},'발락이 착지한 자리에서 다시 겨눕니다 · 옆으로 피하세요')),
    swing:move(3,1.55,cut(3,1.45,.92),cut(3,.90,.83,pi)),
    leap:{...move(8,1.6,leap(2.2,1.2,'발락이 뛰어올라 내려찍습니다 · 자리를 비우세요'),cut(3.2,pi,.95)),stage:2},
    tribute:move(8,1.6,hint(marks(1.3,crown,1.1),'왕의 조공이 둘레에 쏟아집니다 · 원 사이로'),charge(4.8,.8,.95))},
  balaam:{fury:fury(storm('spiral',13,1.2,'발람이 저주를 돌립니다 · 곁을 같은 방향으로 도세요')),
    bolt:move(8,1.38,thrust),
    rain:move(8,1.60,marks(1.25,[[0,0],[0,2.7],[0,5.4]],1.18),
      hint(marks(1.25,sides,1.05),'제단의 양옆이 터집니다 · 가운데로 돌아가세요')),
    fan:move(7,1.5,volley(fan,1.05)),
    beam:{...move(8,1.6,beams([0],8,.6,1.15,{tell:'저주의 빛줄기 · 옆으로 피하세요'}),
      beams([-.5,.5],8,.6,1.0,{retarget:true,tell:'저주가 갈라집니다 · 거리를 벌려 두 줄 사이로'})),stage:2}},
  // The fork leaves the middle open. The furnace first marks the pilgrim's
  // flanks, then burns the space between them.
  jezebel:{fury:fury(storm('rows',4)),
    fan:move(7,1.42,volley(fork,1,{tell:'거리를 벌려 첫 불길 사이로 피하세요'}),
    volley([0],1.03,{tell:'가운데로 불길이 돌아옵니다 · 옆으로 피하세요'})),
    rain:move(8,1.65,hint(marks(1.45,sides,1.1),'양옆이 먼저 타오릅니다 · 다음은 가운데예요'),ember),
    circle:move(7,1.5,volley(spokes,1.12,{turn:pi/6})),
    rush:{...move(5,1.6,charge(5,.8,1.05),volley(fan,.95,{retarget:true,tell:'돌진 끝에서 불길을 뿌립니다 · 틈으로'})),stage:2}},
  sardis:{fury:fury(storm('shadow',4,1.1,'도적같이 네 번 옵니다 · 등 뒤를 벗어나세요')),
    swing:move(3.2,1.62,hint(cut(3.2,1.1,1.12),'앞을 벤 뒤 등 뒤를 벱니다 · 옆으로 피하세요'),cut(3.2,1.1,.86,pi)),
    circle:move(4,1.65,hint(hollow(1.65,4.05,1.28),'첫 종소리는 고리 안쪽이 안전합니다'),
      hint(marks(1.60,center,1.12),'둘째 종소리는 가운데를 울립니다 · 고리 밖으로 피하세요')),
    rush:move(4,1.5,lunge),
    wake:{...move(4,1.6,blink(cut(3,1.2,1.1),'behind','잠든 파수꾼이 등 뒤에서 깨어납니다 · 앞으로'),
      hint(marks(1.4,sides,1.0),'양옆으로 종이 울립니다 · 가운데로')),stage:2}},
  philadelphia:{fury:fury(storm('doors',2)),
    bolt:move(7,1.55,gates,volley([0],1.06,{range:7.8,tell:'문이 닫힙니다 · 가운데 줄에서 벗어나세요'})),
    rush:move(4.8,1.62,charge(4.8,.66,1.08)),
    swing:move(4,1.5,cut(4,.59,1)),
    door:{...move(4,1.6,turningBlade(3.6,.8,3.4,1.15,1.0,{tell:'문짝이 돌며 닫힙니다 · 문이 지나간 쪽으로'})),stage:2}},
  laodicea:{fury:fury(storm('tides',5,1.1,'차고 더운 물이 번갈아 터집니다 · 터진 곳으로 옮기세요',['stones',4])),
    rain:move(8,1.65,marks(1.65,center,1.04),hint(marks(1.42,sides,.93),'양옆이 터집니다 · 첫 원 자리로 돌아가세요')),
    swing:move(3,1.48,cut(3,pi,1.15),hint(marks(1.7,center,1.12),'식은 재가 첫 자리에 쏟아집니다 · 옆으로 이동하세요')),
    fan:move(7,1.5,volley(fork,.98),volley([0],.85)),
    leap:{...move(8,1.7,leap(1.9,1.15),hint(marks(1.2,crown,1.0),'토해 낸 재가 둘레에 쏟아집니다 · 원 사이로')),stage:2}},
  harlot:{fury:fury(storm('stars',11,1.1,'잔이 쏟아집니다 · 빈 곳을 찾아 움직이세요',['chains',3])),
    rain:move(8,1.72,hint(marks(1.35,crown,1.22),'왕관의 원 사이에서 기다리세요'),hint(marks(1.9,center,1.06),'왕관이 닫힙니다 · 가운데에서 벗어나세요')),
    summon:move(7,1.85,seal),circle:move(6,1.5,volley(spokes,1.1)),
    beam:{...move(8,1.6,beams(cardinal,7,.6,1.15,{at:'mark',tell:'잔의 빛이 십자로 뻗습니다 · 대각선으로'}),
      beams(cardinal,7,.6,1.0,{at:'mark',turn:pi/4,tell:'비스듬히 다시 뻗습니다 · 지나간 줄로'})),stage:2}},
  ten_kings:{swing:move(2.55,1.3,cut(2.55,.87,1)),rush:move(3.6,1.4,charge(3.6,.62,1.12)),
    crown:{...move(8,1.6,leap(1.8,1.2,'뿔 달린 왕이 뛰어듭니다 · 자리를 비우세요')),stage:2}},
  eighth_king:{fury:fury(storm('pincers',4,1.1,'뿔이 거듭 엇갈립니다 · 네 갈래 사이로',['stones',4])),
    rush:move(5,1.9,hint(charge(5,.94,1.18),'왕이 같은 길로 되돌아옵니다 · 옆으로 피하세요'),charge(5,.94,.95,pi)),
    rain:move(8,1.55,marks(1.4,[[0,0],[0,3],[-3,0],[3,0]],1.2)),
    circle:move(4.3,1.55,ripple(.85,5.25,.76,1.22,.92,{tell:'왕관의 파문이 퍼집니다 · 파문을 가로지르세요'})),
    flank:{...move(4,1.5,blink(cut(3,1.3,1.05),'side','왕이 옆에서 나타납니다 · 반대쪽으로'),charge(5,.9,.95)),stage:2}},
  fallen_angel:{bolt:move(7,1.32,volley(fork,1.05)),circle:move(6,1.4,volley([0,pi/2,pi,3*pi/2],1.08)),
    trumpet:{...move(8,1.5,beams([0],7,.55,1.15,{tell:'나팔 소리가 곧게 뻗습니다 · 옆으로'})),stage:2}},
  dragon:{fury:fury(storm('stars',14,1.2,'용의 꼬리가 하늘의 별을 끌어내립니다 · 빈 곳으로',['pincers',2])),
    fan:move(6,1.85,hint(cut(6,.51,1.25,-.68),'세 번 휩씁니다 · 지나간 자리로 피하세요'),cut(6,.51,.83),cut(6,.51,.83,.68)),
    rush:move(5.2,1.6,charge(5.2,1.12,1.18)),rain:move(8,1.65,marks(1.6,[[0,-3],[0,0],[0,3]],1.22,true)),
    leap:{...move(8,1.8,leap(2.6,1.3,'용이 날아올라 덮칩니다 · 자리를 비우세요'),
      ripple(1.4,5.5,.8,1.1,1.0,{tell:'날갯짓이 퍼집니다 · 고리를 건너세요'})),stage:2}},
  serpent:{fury:fury(storm('doors',3,1.1,'뱀이 물을 강같이 토합니다 · 청록색 틈으로 건너세요',['shadow',2])),
    rush:move(4.4,1.68,hint(charge(4.4,.65,.98),'옆으로 피하세요 · 착지한 뱀이 다시 겨눕니다'),{...cut(2.8,.68,.96),retarget:true}),
    swing:move(3.4,1.48,cut(3.4,1.72,1.06,pi),cut(3.4,.85,.87)),fan:move(7,1.4,volley(fork,.98)),
    slither:{...move(4.4,1.5,blink(charge(4.4,.7,1.0),'side','뱀이 옆으로 미끄러져 돌진합니다 · 경로 옆으로'),
      {...cut(2.8,.9,.9),retarget:true}),stage:2}},
  // The true finale crosses two six-spoke volleys, then closes the crown.
  // Its charge ends in a full-circle impact at the landing point.
  sin:{abyss:fury(storm('chains',8,1.1,null,['stars',7])),fury:fury(storm('spiral',17,1.2)),
    circle:move(7,1.78,volley(spokes,1.15),volley(spokes,.99,{turn:pi/6,tell:'둘째 탄막이 빗겨 옵니다 · 새 틈으로 옮기세요'})),
    rain:move(8,1.82,marks(1.9,center,1.16),marks(1.42,crown,1.0)),
    rush:move(5.2,1.9,charge(5.2,.9,1.1),cut(2.75,pi,1.15)),
    collapse:{...move(6,1.8,turningBlade(4.6,1.0,3.4,1.25,1.1,{tell:'죄의 그림자가 크게 돕니다 · 지나간 쪽으로'}),
      ripple(.8,5.4,.72,1.1,1.0,{at:'mark',tell:'무너짐이 퍼집니다 · 고리를 건너세요'})),stage:2}},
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
const mirrorFury=fury(storm('shadow',5,1.1,'옛 사람이 네 등 뒤를 압니다 · 앞으로 빠지세요',['chains',3]));
const finales={
  nicolas:move(8,1.86,hint(marks(1.1,sides,1.12,true),'양옆의 불씨를 피하고 촛불 반경을 지키세요'),ember,
    hint({...cut(2.8,1.05,1.36),retarget:true},'그림자가 다시 겨눕니다 · 부채꼴 옆으로 빠지세요'),storm('embers',7)),
  congregation:move(6,1.85,seal,storm('chains',6),
    beams(cardinal,6,.56,1.22,{at:'mark',tell:'처음 서 있던 자리에서 쇠사슬이 뻗습니다 · 대각선으로 피하세요'}),
    beams(cardinal,6,.56,1.04,{at:'mark',turn:pi/4,tell:'사슬이 비스듬히 교차합니다 · 먼저 지나간 줄로 옮기세요'})),
  balak:move(4.8,1.68,charge(4.8,.82,1.16),storm('stones',6),hint(cut(2.85,1.24,1.22,pi),'발락이 등 뒤를 벱니다 · 돌진 끝의 양옆으로 피하세요')),
  balaam:move(8,1.7,hint(hollow(1.55,3.85,1.22),'저주의 고리 안이 안전합니다'),
    ripple(.58,4.35,.70,1.08,.91,{at:'mark',inward:true,tell:'저주가 가운데로 조여 옵니다 · 고리 밖으로 빠져나가세요'}),storm('spiral',14)),
  jezebel:move(8,1.75,volley(fork,1.15,{tell:'거리를 벌려 두 불길 사이로 피하세요'}),
    breakSeals(3.4,[[-1.85,0],[1.85,0]],2.28,'불씨 둘을 공격해 풀무를 끄세요 · 불씨가 남으면 붉은 원 밖으로'),
    storm('spiral',14,1.15,'음행의 불꽃이 돕니다 · 곁을 같은 방향으로 도세요'),
    volley([0],1.18,{retarget:true,tell:'새로 겨눈 불길의 옆으로 피하세요'})),
  sardis:move(4,1.82,lunge,storm('shadow',4),
    ripple(.95,5.05,.68,1.20,.97,{at:'mark',tell:'첫 종은 처음 선 자리에서 퍼집니다 · 지나간 고리 안으로'}),
    ripple(.95,5.05,.68,1.20,1.04,{at:'mark',inward:true,tell:'메아리가 안으로 돌아옵니다 · 고리를 가로질러 바깥으로'})),
  philadelphia:move(7,3.0,
    beams([0,0],8,.63,1.10,{lanes:[-1.65,1.65],tell:'빛의 문이 양옆을 닫습니다 · 가운데가 열려 있습니다'}),
    storm('doors',2),
    refuge(1,1.62,'첫 번째 빛의 문 안에서 파동을 버티세요'),
    refuge(-1,1.85,'두 번째 빛의 문으로 옮기세요 · 두 문을 지키면 큰 빈틈이 열립니다')),
  laodicea:move(8,1.78,hint(hollow(1.55,4.10,1.24),'잿더미의 바깥 고리가 일어납니다 · 중심이 안전합니다'),
    hint(marks(1.58,center,1.15),'식은 재가 중심을 덮습니다 · 바깥으로 피하세요'),
    storm('tides',6,1.12,null,['stones',5]),
    beams([0,pi],5.5,.69,1.19,{at:'mark',retarget:true,tell:'증기가 현재 방향과 그 반대로 뻗습니다 · 옆으로 피하세요'})),
  harlot:move(8,1.82,hint(marks(1.35,crown,1.25),'왕관의 바깥 점 사이로 이동하세요'),
    hint(marks(1.8,center,1.19),'왕관이 닫힙니다 · 처음 자리를 비우세요'),storm('rows',4),volley(spokes,1.2,{turn:pi/6})),
  eighth_king:move(5,3.1,charge(5,.86,1.16),storm('stars',11),
    refuge(-1,1.60,'왕관이 울립니다 · 첫 번째 청록색 피난처로'),
    refuge(1,1.82,'왕관이 다시 울립니다 · 두 번째 피난처로 옮기세요')),
  dragon:move(8,1.96,hint(marks(1.45,[[0,-2.8],[0,0],[0,2.8]],1.21,true),'용의 숨결이 일렬로 타오릅니다 · 줄 옆으로 피하세요'),
    storm('spiral',17,1.2,'용의 불길이 휘돕니다 · 곁을 같은 방향으로 도세요'),
    turningBlade(5.65,1.22,-2.62,1.34,1.16,{retarget:true,tell:'용의 숨결이 회전합니다 · 목 아래로 파고들거나 불길을 건너세요'})),
  serpent:move(4.8,1.82,charge(4.8,.70,1.14),hint({...cut(3.05,.85,1.25),retarget:true},'뱀이 고개를 돌립니다 · 새로운 부채꼴 밖으로 피하세요'),
    storm('shadow',5),
    turningBlade(3.75,.88,2.60,1.26,.82,{turn:pi,tell:'뱀이 꼬리를 감아 돌아옵니다 · 꼬리가 지나간 쪽으로'})),
  sin:move(8,2.05,volley(spokes,1.21,{turn:pi/6,tell:'별빛처럼 갈라지는 선 사이로 이동하세요'}),
    breakSeals(4.25,[[-2.1,.4],[2.1,.4]],2.45,'두 균열을 공격해 붕괴를 막으세요 · 남아 있으면 바깥으로'),
    storm('stars',15,1.15,'하늘이 두루마리같이 떠나갑니다 · 빈 곳으로'),
    beams(cardinal,7.4,.72,1.21,{at:'mark',turn:pi/4,tell:'균열이 대각선으로 갈라집니다 · 붉은 선 사이로 피하세요'}))
};

// Mid-bosses: one strong guardian per room, each drawn from Revelation 2–3.
// Every guardian answers three health gates; the last one is its finale.
const four=[[0,2.6],[0,-2.6],[-2.6,0],[2.6,0]];
const altarSeals=name=>({anchorName:name});
Object.assign(scores,{
  mb_false_apostle:{
    fury:fury(storm('shadow',3)),
    test:move(3,1.6,blink(cut(2.9,1.15,1.05),'behind','자칭 사도가 등 뒤로 옮겨 섭니다 · 앞으로 빠지세요'),
      hint(cut(2.9,1.15,.85,pi),'거짓 축복이 되돌아옵니다 · 옆으로')),
    fan:move(7,2.6,volley(fan,1.0,{tell:'거짓 서신이 세 갈래로 날아옵니다 · 틈으로'}),returnBolt),
    rain:move(8,1.6,hint(marks(1.3,crown,1.15),'거짓 표적이 둘레에 박힙니다 · 가운데가 안전합니다'),
      hint(marks(1.7,center,1.0),'표적이 가운데로 닫힙니다 · 바깥으로')),
    summon:{...move(6,1.8,{...seal,add:'seer'}),stage:2}
  },
  // The lamp keeper guards a circle of light: rings, a sweeping lampstand
  // and sparks. Nicolas keeps the blade, the charge and the embers.
  mb_lamp_keeper:{
    fury:fury(storm('tides',4)),
    lamp:move(5,1.6,hint(hollow(1.5,4.1,1.15),'등불의 고리가 탑니다 · 처음 선 자리가 안전합니다'),
      ripple(.6,4.3,.65,1.0,.9,{at:'mark',inward:true,tell:'빛이 안으로 거두어집니다 · 고리를 가로질러 바깥으로'})),
    stand:move(4,1.6,turningBlade(3.6,.8,3.0,1.15,1.0,{tell:'촛대가 크게 돕니다 · 지나간 쪽으로'})),
    sparks:move(6,1.5,volley(spokes,1.05,{range:7}),volley(spokes,.92,{turn:pi/6,range:7,tell:'불티가 엇갈립니다 · 새 틈으로'})),
    move:{...move(8,1.6,beams([0],7.5,.6,1.1,{tell:'촛대를 옮기는 빛 · 옆으로'}),
      beams([-.55,.55],7.5,.6,.95,{retarget:true,tell:'빛이 갈라집니다 · 거리를 벌려 두 줄 사이로'})),stage:2}
  },
  mb_ten_day_jailer:{
    fury:fury(storm('chains',5)),
    chain:move(7,1.6,beams([0],7.5,.6,1.1,{tell:'사슬이 곧게 뻗습니다 · 옆으로'}),
      beams([-.45,.45],7.5,.6,.95,{retarget:true,tell:'사슬이 갈라집니다 · 거리를 벌려 두 줄 사이로'})),
    cage:move(5,1.6,hint(hollow(1.5,4,1.2),'옥의 테두리가 내려옵니다 · 안쪽에 머무세요'),
      hint(marks(1.55,center,1.0),'옥 안쪽이 닫힙니다 · 바깥으로')),
    rush:move(4.6,1.5,charge(4.6,.8,1.0),cut(2.7,pi,.95)),
    summon:{...move(6,1.8,{...seal,add:'shade'}),stage:2}
  },
  mb_slanderer:{
    fury:fury(storm('spiral',12)),
    fan:move(7,1.45,volley(fan,1.0),volley(fork,.9,{retarget:true,tell:'다시 겨눕니다 · 거리를 벌려 두 줄 사이로'})),
    circle:move(6,1.5,volley(spokes,1.05,{range:7.5}),volley(spokes,.95,{turn:pi/6,range:7.5,tell:'엇갈린 비방 · 새 틈으로'})),
    counter:move(6,2.6,volley(fork,1.0),returnBolt),
    blink:{...move(3,1.5,blink(cut(2.6,1.2,1.0),'side','훼방자가 옆으로 끼어듭니다 · 반대쪽으로')),stage:2}
  },
  mb_throne_guard:{
    fury:fury(storm('pincers',3)),
    swing:move(3.2,1.55,cut(3.2,1.4,1.1),cut(3.2,1.4,.85,pi)),
    sweep:move(4.5,1.6,turningBlade(4.0,.9,3.4,1.2,1.05,{tell:'창이 보좌를 돌아 훑습니다 · 지나간 쪽으로'})),
    decree:move(8,1.6,beams([0,pi],7,.6,1.1,{at:'mark',tell:'보좌의 명령이 앞뒤로 · 옆으로'}),
      beams([pi/2,3*pi/2],7,.6,.95,{at:'mark',tell:'명령이 좌우로 돌아섭니다 · 앞뒤로'})),
    rain:{...move(8,1.6,marks(1.3,[[0,0],[0,2.7],[0,5.4]],1.15),hint(marks(1.3,sides,1.0),'양옆이 무너집니다 · 가운데로')),stage:2}
  },
  mb_idol_priest:{
    fury:fury(storm('embers',6)),
    fire:move(8,1.55,ember,hint(marks(1.2,sides,1.0,true),'제단 불씨가 양옆으로 · 빈 자리로')),
    fan:move(7,1.5,volley(fan,1.0),volley([0],.85,{retarget:true,speed:8.6})),
    summon:move(6,1.8,{...seal,add:'seer'}),
    smoke:{...move(8,1.6,beams([0,pi],6,.6,1.1,{at:'mark',tell:'제물의 연기가 앞뒤로 뻗습니다 · 옆으로'}),
      beams([pi/2,3*pi/2],6,.6,.95,{at:'mark',tell:'연기가 좌우로 돌아섭니다 · 앞뒤로'})),stage:2}
  },
  mb_deep_things:{
    fury:fury(storm('tides',4)),
    pull:move(6,1.6,ripple(.6,4.4,.7,1.1,.95,{at:'mark',inward:true,tell:'깊은 곳이 안으로 끌어당깁니다 · 고리를 가로질러 바깥으로'}),
      hint(marks(1.6,center,1.0),'중심이 꺼집니다 · 바깥으로')),
    circle:move(6,1.5,volley(spokes,1.05),volley(spokes,.9,{turn:pi/6,tell:'엇갈린 탄막 · 새 틈으로'})),
    beam:move(8,1.6,beams(cardinal,6.5,.55,1.15,{at:'mark',tell:'깊음이 십자로 갈라집니다 · 대각선으로'}),
      beams(cardinal,6.5,.55,1.0,{at:'mark',turn:pi/4,tell:'비스듬히 다시 갈라집니다 · 지나간 줄로'})),
    rise:{...move(3,1.5,blink(cut(2.6,pi,1.05),'behind','깊은 것이 등 뒤에서 솟습니다 · 원 밖으로')),stage:2}
  },
  // The disciple teaches: it calls listeners, draws circles of the 'deep
  // things' and slips about. Jezebel herself keeps the furnace and the fork.
  mb_jezebel_disciple:{
    fury:fury(storm('rows',3)),
    summon:move(6,1.8,{...seal,add:'shade'}),
    teach:move(6,1.55,hint(hollow(1.5,4,1.15),'가르침의 고리가 바깥을 덮습니다 · 안쪽으로'),
      ripple(.6,4.3,.65,1.0,.9,{at:'mark',inward:true,tell:'고리가 조여 옵니다 · 가로질러 바깥으로'})),
    whisper:move(8,1.55,beams([0],7.5,.6,1.1,{tell:'속삭임이 곧게 뻗습니다 · 옆으로'}),volley(spokes,.95,{turn:pi/6,range:7})),
    slip:{...move(3,1.5,blink(cut(2.7,1.2,1.0),'side','제자가 옆으로 숨어듭니다 · 반대쪽으로'),
      blink(cut(2.7,1.2,.9),'behind','다시 등 뒤에서 · 앞으로')),stage:2}
  },
  // A name read aloud from a scroll: the guardian keeps its distance and
  // writes lines of light, unlike the watchman's blade and bell up close.
  mb_hollow_name:{
    fury:fury(storm('chains',5)),
    fan:move(7,1.5,hint(volley(fan,1.0),'살았다 하는 이름이 날아옵니다 · 틈으로'),volley(fork,.92)),
    beam:move(8,1.6,beams([0],8,.6,1.15,{tell:'이름이 빛줄기로 적힙니다 · 옆으로'}),
      beams([-.5,.5],8,.6,1.0,{retarget:true,tell:'이름이 갈라집니다 · 거리를 벌려 두 줄 사이로'})),
    rush:move(4.5,1.5,charge(4.5,.8,1.0)),
    circle:{...move(6,1.5,volley(spokes,1.05,{turn:pi/6})),stage:2}
  },
  mb_soiled_garment:{
    fury:fury(storm('stones',6)),
    rush:move(4.4,1.5,charge(4.4,.75,.95),hint({...charge(4.4,.75,.9),retarget:true},'다시 달려듭니다 · 옆으로')),
    rain:move(8,1.6,hint(marks(1.3,crown,1.15),'얼룩이 둘레에 번집니다 · 가운데로'),hint(marks(1.75,center,1.0),'가운데가 더럽혀집니다 · 바깥으로')),
    swing:move(3,1.45,cut(3,pi,1.05)),
    leap:{...move(8,1.6,leap(2.0,1.15),cut(2.8,pi,.9)),stage:2}
  },
  // A shadow that would bar the open door: it slams, bars and lunges.
  // The watchman of Philadelphia keeps the gates of light and the refuges.
  mb_door_shutter:{
    fury:fury(storm('doors',2)),
    slam:move(3,1.5,cut(3,1.3,1.05),hint(cut(3,1.3,.85,pi),'문을 되밀어 닫습니다 · 옆으로')),
    bar:move(8,1.6,leap(2.1,1.15,'빗장이 내려꽂힙니다 · 자리를 비우세요'),
      hint(marks(1.25,four,1.0),'빗장이 네 방향으로 · 대각선으로')),
    rush:move(4.8,1.5,charge(4.8,.75,1.0),hint({...charge(4.8,.75,.9),retarget:true},'다시 문으로 달려듭니다 · 옆으로')),
    lock:{...move(6,1.5,volley(spokes,1.05),volley(spokes,.9,{turn:pi/6,tell:'자물쇠가 엇갈려 잠깁니다 · 새 틈으로'})),stage:2}
  },
  mb_hour_of_trial:{
    fury:fury(storm('spiral',14)),
    hands:move(4.5,1.6,turningBlade(4.2,.9,3.6,1.2,1.1,{tell:'시곗바늘이 돕니다 · 바늘이 지나간 쪽으로'})),
    tick:move(6,1.5,volley(cardinal,1.0,{range:7}),volley(cardinal,.9,{turn:pi/4,range:7,tell:'다음 시각 · 비스듬히 옮기세요'})),
    hour:move(6,1.6,ripple(1.0,5,.65,1.1,.95,{at:'mark',tell:'한 시간이 퍼집니다 · 고리를 건너세요'}),
      hint(marks(1.5,center,1.0),'시각이 가운데에 멈춥니다 · 옆으로')),
    skip:{...move(3,1.5,blink(cut(2.6,pi,1.0),'side','시간이 건너뜁니다 · 원 밖으로')),stage:2}
  },
  mb_self_rich:{
    fury:fury(storm('stars',9)),
    coins:move(7,1.5,volley(fan,1.0,{tell:'금화가 흩뿌려집니다 · 틈으로'}),volley(fan,.9,{turn:.2,retarget:true})),
    rain:move(8,1.6,hint(marks(1.3,crown,1.15),'금 더미가 둘레에 쏟아집니다 · 가운데로'),hint(marks(1.7,center,1.0),'창고가 가운데로 무너집니다 · 바깥으로')),
    summon:move(6,1.8,{...seal,add:'seer'}),
    leap:{...move(8,1.6,leap(2.2,1.2),ripple(1.1,4.2,.6,1.0,.9,{tell:'금빛 파문 · 고리를 건너세요'})),stage:2}
  },
  mb_lukewarm:{
    fury:fury(storm('tides',5)),
    hot:move(8,1.55,ember,hint(marks(1.3,sides,1.0,true),'뜨거운 물이 양옆으로 · 가운데로')),
    cold:move(6,1.55,hint(hollow(1.5,4,1.15),'찬물이 바깥을 덮습니다 · 안쪽으로'),
      ripple(.6,4.3,.65,1.0,.9,{at:'mark',inward:true,tell:'물줄기가 조여 옵니다 · 고리를 가로질러 바깥으로'})),
    spit:move(7,1.5,beams([0],7,.65,1.1,{tell:'토해 내는 물줄기 · 옆으로'}),beams([-.5,.5],7,.6,.95,{retarget:true,tell:'거리를 벌려 두 물줄기 사이로'})),
    circle:{...move(6,1.5,volley(spokes,1.05),volley(spokes,.9,{turn:pi/6})),stage:2}
  },
  mb_double_mind:{
    fury:fury(storm('shadow',4)),
    swing:move(3,1.5,cut(3,1.1,1.0),blink(cut(3,1.1,.9),'behind','다른 마음이 등 뒤에서 · 앞으로')),
    fan:move(7,1.45,volley(fan,1.0),volley(fork,.9,{retarget:true})),
    rain:move(8,1.6,hint(marks(1.45,sides,1.05),'양옆 먼저 · 가운데로'),hint(marks(1.6,center,1.0),'가운데로 · 바깥으로')),
    leap:{...move(8,1.6,leap(2.0,1.15),cut(2.8,pi,.9)),stage:2}
  },
  mb_merchant:{
    fury:fury(storm('stars',11)),
    coins:move(7,1.5,volley(fan,1.0),volley(spokes,.95,{turn:pi/6})),
    rush:move(5,1.55,charge(5,.85,1.0),hint({...cut(2.8,1.1,1.05),retarget:true},'다시 겨눕니다 · 옆으로')),
    rain:move(8,1.6,hint(marks(1.35,crown,1.15),'값진 물건이 쏟아집니다 · 원 사이로'),hint(marks(1.8,center,1.0),'가운데로 · 바깥으로')),
    summon:{...move(6,1.8,{...seal,add:'shade'}),stage:2}
  },
  mb_locust:{
    fury:fury(storm('stars',11,1.1,'황충이 하늘을 덮습니다 · 빈 곳으로')),
    rush:move(4.6,1.4,charge(4.6,.75,.9),hint({...charge(4.6,.75,.85),retarget:true},'황충이 다시 날아듭니다 · 옆으로')),
    leap:move(8,1.5,leap(1.9,1.05,'황충이 뛰어 덮칩니다 · 자리를 비우세요'),volley(spokes,.95)),
    sting:move(3,1.45,cut(3,1.2,.95),hint(cut(3,1.2,.8,pi),'전갈 꼬리가 되돌아옵니다 · 옆으로')),
    swarm:{...move(3,1.5,blink(cut(2.6,pi,1.0),'behind','황충 떼가 등 뒤에 내려앉습니다 · 원 밖으로')),stage:2}
  }
});
Object.assign(finales,{
  mb_false_apostle:move(8,1.9,blink(cut(3,1.2,1.1),'behind','시험하는 자의 마지막 거짓 · 앞으로 빠지세요'),
    beams(cardinal,6.5,.55,1.1,{at:'mark',tell:'거짓이 십자로 드러납니다 · 대각선으로'}),volley(spokes,1.0,{turn:pi/6})),
  mb_lamp_keeper:move(8,2.0,hint(hollow(1.6,4.2,1.2),'첫사랑의 등불 · 고리 안쪽이 안전합니다'),
    volley(spokes,1.05,{turn:pi/6,range:7.5}),
    turningBlade(3.6,.8,2.6,1.2,.9,{retarget:true,tell:'촛대가 돌며 훑습니다 · 지나간 쪽으로'})),
  mb_ten_day_jailer:move(8,2.0,hint(hollow(1.5,4.2,1.2),'옥문이 둘레를 닫습니다 · 안쪽에 머무세요'),
    hint(marks(1.6,center,1.05),'옥 안이 무너집니다 · 바깥으로'),
    charge(5,.85,1.0),leap(2.2,1.15,'간수가 덮칩니다 · 자리를 비우세요')),
  mb_slanderer:move(8,2.6,hint(marks(1.3,crown,1.15),'소문이 둘레에 퍼집니다 · 원 사이로'),
    volley(spokes,1.05,{turn:pi/6}),returnBolt),
  mb_throne_guard:move(8,2.0,turningBlade(3.9,.9,3.0,1.2,1.0,{tell:'홀이 크게 돕니다 · 지나간 쪽으로'}),
    beams(cardinal,6.5,.56,1.1,{at:'mark',tell:'보좌에서 사방으로 · 대각선으로'}),
    ripple(.9,5.2,.7,1.1,1.0,{tell:'보좌의 마지막 진동 · 고리를 건너세요'})),
  mb_idol_priest:move(8,2.0,{...breakSeals(3.4,[[-1.85,0],[1.85,0]],2.2,'제단 불씨 둘을 공격해 끄세요 · 남으면 붉은 원 밖으로'),...altarSeals('제단 불씨')},
    volley(spokes,1.05),hint(marks(1.8,center,1.05,true),'제단이 마지막으로 타오릅니다 · 바깥으로')),
  mb_deep_things:move(8,2.0,hint(hollow(1.6,4.3,1.2),'깊음의 바깥 고리 · 중심이 안전합니다'),
    ripple(.6,4.6,.7,1.05,.95,{at:'mark',inward:true,tell:'깊음이 다시 조여 옵니다 · 고리를 가로질러 바깥으로'}),
    volley(spokes,1.0,{turn:pi/6})),
  mb_jezebel_disciple:move(8,2.0,{...seal,add:'shade'},
    hint(hollow(1.5,4.2,1.15),'마지막 가르침의 고리 · 안쪽으로'),volley(spokes,1.0,{turn:pi/6,range:7.5})),
  mb_hollow_name:move(8,2.0,beams(cardinal,6.5,.55,1.15,{at:'mark',tell:'이름이 십자로 새겨집니다 · 대각선으로'}),
    beams(cardinal,6.5,.55,1.0,{at:'mark',turn:pi/4,tell:'비껴 다시 새겨집니다 · 지나간 줄로'}),volley(spokes,1.0,{turn:pi/6})),
  mb_soiled_garment:move(8,2.0,charge(4.6,.8,1.05),hint({...charge(4.6,.8,.95),retarget:true},'다시 돌진합니다 · 옆으로'),
    hint(marks(1.3,crown,1.05),'흰 옷을 지키세요 · 원 사이로')),
  mb_door_shutter:move(8,2.0,leap(2.3,1.15,'문을 닫으려는 자가 덮칩니다 · 자리를 비우세요'),
    hint(marks(1.3,four,1.05),'빗장이 사방으로 · 대각선으로'),charge(5,.85,.95)),
  mb_hour_of_trial:move(8,2.1,turningBlade(4.2,.9,3.6,1.2,1.1,{tell:'첫 바늘 · 지나간 쪽으로'}),
    turningBlade(4.2,.9,-3.6,1.0,1.1,{retarget:true,tell:'거꾸로 도는 바늘 · 반대로 피하세요'}),volley(spokes,1.0)),
  mb_self_rich:move(8,2.0,hint(marks(1.3,crown,1.15),'부요의 왕관 · 원 사이로'),
    leap(2.3,1.15,'무게로 짓누릅니다 · 자리를 비우세요'),volley(spokes,1.0,{turn:pi/6})),
  mb_lukewarm:move(8,2.0,volley(spokes,1.05),
    ripple(.6,4.4,.68,1.05,.92,{at:'mark',inward:true,tell:'미지근한 물이 조여 옵니다 · 가로질러 바깥으로'}),
    beams([-.5,.5],7,.6,1.0,{retarget:true,tell:'거리를 벌려 두 물줄기 사이로'})),
  mb_double_mind:move(8,2.0,blink(cut(3,1.2,1.1),'behind','두 마음이 갈라섭니다 · 앞으로'),
    blink(cut(3,1.2,.95),'side','다시 옆에서 · 반대쪽으로'),volley(spokes,1.0)),
  mb_merchant:move(8,2.0,hint(marks(1.35,crown,1.15),'바벨론의 상품이 쏟아집니다 · 원 사이로'),
    charge(5,.85,1.0),volley(spokes,1.0,{turn:pi/6})),
  mb_locust:move(8,2.0,leap(2.0,1.1,'무저갱에서 솟아오릅니다 · 자리를 비우세요'),
    blink(cut(2.8,pi,1.0),'behind','황충 떼가 등 뒤로 · 원 밖으로'),volley(spokes,1.0,{turn:pi/6}))
});

export function bossScore(role,area,weapon){
  if(role==='old_self'){
    const last=mirroredFinal[weapon]||mirroredFinal.sword;
    return {...(mirror[weapon]||mirror.sword),fury:mirrorFury,finale:{...last,beats:[...last.beats,storm('pincers',4)]}};
  }
  const key=role==='warden'&&['sardis','philadelphia','laodicea'].includes(area)?area:role;
  return finales[key]?{...scores[key],finale:finales[key]}:scores[key];
}

// A fresh mark is taken at the start of this beat, never during the warning.
// Cross back through the previous lane, escape both footprints, or stop
// inside the open annulus. Each family teaches a different footwork pattern.
const follow=(beat,tell,minimumWind=.84)=>({...beat,fresh:true,retarget:true,minimumWind,tell});
const footprints=follow({...marks(1.46,center,1.08),echo:true},'지나온 자리도 폭발합니다 · 두 원을 벗어나세요',.92);
const rings=follow({...hollow(2.56,4.04,1.17),core:1.10},'안팎이 함께 터집니다 · 두 붉은 원 사이에 서세요',.98);
const row=follow(marks(1.34,[[-2.52,0],[0,0],[2.52,0]],1.08),'세 곳이 나란히 무너집니다 · 줄을 가로질러 피하세요');
const cross=follow(beams(cardinal,6.3,.54,1.08,{at:'mark'}),'발밑에서 빛이 십자로 뻗습니다 · 대각선 틈으로');
const oblique=follow({...cross,turn:pi/4},'빛줄기가 비스듬히 뻗습니다 · 네 갈래 사이로');
const rails=follow(beams([0,pi,0,pi,0,pi],5.8,.53,1.08,{at:'mark',lanes:[-2.6,-2.6,0,0,2.6,2.6]}),
  '세 줄이 길을 가릅니다 · 줄 사이로 한 걸음');
const arc=follow(ripple(.94,4.22,.64,1.09,.81,{at:'mark',inward:true}),
  '발밑으로 고리가 조입니다 · 밖으로 돌파하세요',.86);
const rake=follow(turningBlade(4.18,.84,-2.74,1.12,.85,{}),'칼날이 돌아옵니다 · 지나간 칼날을 따라가세요',.88);
const pursuit=follow(charge(5.28,.78,1.07),'다시 겨눈 돌진 · 붉은 길 옆으로');
const crush=follow(leap(1.94,1.11),'다시 뛰어듭니다 · 새 착지점을 비우세요',.90);
// Second phase, closing phase, then an extra reply for the final regions.
const replies={
  mb_false_apostle:[footprints,oblique],mb_lamp_keeper:[row,rings],
  mb_ten_day_jailer:[rails,footprints],mb_slanderer:[oblique,row],
  mb_throne_guard:[pursuit,rake],mb_idol_priest:[row,cross],
  mb_deep_things:[rings,footprints],mb_jezebel_disciple:[footprints,rails],
  mb_hollow_name:[rails,cross],mb_soiled_garment:[footprints,crush],
  mb_door_shutter:[row,pursuit],mb_hour_of_trial:[rake,oblique],
  mb_self_rich:[rings,row],mb_lukewarm:[cross,arc],
  mb_double_mind:[footprints,rings],mb_merchant:[cross,rails],mb_locust:[pursuit,footprints],
  nicolas:[row,footprints],congregation:[rails,rings],
  balak:[rake,crush],balaam:[cross,footprints],jezebel:[footprints,rails],
  sardis:[rings,cross],philadelphia:[rails,oblique],laodicea:[row,rings],
  warden:[pursuit,row],false_sin:[footprints,cross],
  harlot:[footprints,rings,oblique],eighth_king:[pursuit,rails,footprints],
  dragon:[row,crush,cross],serpent:[footprints,pursuit,oblique],sin:[rings,rails,footprints]
};
const mirrorReplies={
  sword:[pursuit,rake,footprints],greatsword:[crush,row,rings],bow:[rails,oblique,footprints],
  scales:[cross,rings,oblique],wand:[footprints,arc,cross]
};

// The same enlarged geometry drives the floor outlines and damage. Preserve
// all blue seals, the return shot, and the gaps between radial projectiles.
function pressure(beat,k){
  const b={...beat};
  switch(b.kind){
    case 'swing':
      b.radius*=k;
      b.halfAngle=Math.min(pi,b.halfAngle*(1+(k-1)*.65));
      if(b.halfAngle===pi)b.minimumWind=Math.max(b.minimumWind||0,b.radius/5+.19);
      break;
    case 'turningBlade':b.radius*=k;b.bladeHalfAngle*=k;break;
    case 'ripple':b.width*=k;break;
    case 'beam':case 'rush':b.width*=k;break;
    case 'bolt':
      if(!b.counterOnly){b.shotRadius=.23*k;b.speed*=k}
      break;
    case 'rain':
      // Keep a route through the crown, the paired rings and the side marks.
      b.radius*=b.offsets.length>1?Math.min(k,1.10):k;
      if(b.core)b.core*=k;
      break;
  }
  return b;
}
export function bossSequence(e,pattern,difficulty,tactics=0){
  const move=e.score[pattern],stage=e.stage||1;
  const key=e.falseIncarnation?'false_sin':e.role==='warden'&&replies[e.church]?e.church:e.role;
  const followups=e.role==='old_self'?mirrorReplies[e.weapon]||mirrorReplies.sword:replies[key];
  const k=1.06+.035*(stage-1)+.022*Math.min(7,e.lordRank||0)+(difficulty==='truth'?.04:difficulty==='hard'?.02:0);
  const beats=[...move.beats];
  // Formations already overlap each other. Keep their widened tells, without
  // forcing two different safe zones on the same player at the same time.
  const solo=followups&&key!=='balak'&&key!=='balaam'&&key!=='false_sin';
  const gate=beats.findIndex(beat=>beat.counterOnly||beat.kind==='refuge');
  // Late solo fights open with a reply even on the first health bar.
  // Parry and refuge challenges keep their original approach timing.
  if(followups&&(stage>=2||beats.length===1||solo&&tactics===2&&gate<0)){
    const index=e.phaseAnswered&&stage>=2?e.actions%followups.length:Number(stage>=3);
    const extra=pattern==='finale'&&stage>=3?followups.slice(1):[followups[index]];
    // A successful parry or a pair of refuges should immediately open the
    // advertised counterattack window. Insert pressure before that challenge.
    beats.splice(gate<0?beats.length:gate,0,...extra);
  }
  return {...move,beats:beats.map((beat,i)=>{
    const b=pressure(beat,k);
    if(solo&&tactics&&i>0&&!b.blink&&(b.kind==='swing'||b.kind==='turningBlade'||b.kind==='rush'))
      b.pursuit=pressure(crush,k);
    if(solo&&tactics===2&&b.fresh&&b.kind==='rain'&&!b.innerRadius&&!b.leap)b.intercept=true;
    return b;
  })};
}

function offsetPoint(origin,angle,right,forward){
  const dx=Math.sin(angle),dz=Math.cos(angle);
  return {x:origin.x+dz*right+dx*forward,z:origin.z-dx*right+dz*forward};
}

// Compile world-space geometry once per tell. Release uses these same shapes,
// including their wall-clipped ends and the bearing of the previous beat.
export function bossShapes(beat,origin,mark,angle,bodyRadius,heroRadius,clipLane,walkable,freeLine,previousMark){
  function lane(point,bearing,width,clearance){
    return {type:'dangerLane',...point,...clipLane(point,bearing,beat.range,width,clearance)};
  }
  switch(beat.kind){
    case 'swing':
      return [{type:'dangerZone',...origin,angle,radius:beat.radius,halfAngle:beat.halfAngle}];
    case 'storm':
      return [{type:'dangerZone',...origin,radius:beat.radius,halfAngle:pi}];
    case 'turningBlade':
      return [{type:'dangerZone',...origin,angle,radius:beat.radius,innerRadius:beat.innerRadius,
        halfAngle:Math.abs(beat.turnArc)/2+beat.bladeHalfAngle,turnArc:beat.turnArc}];
    case 'ripple':
      return [{type:'dangerZone',...(beat.at==='mark'?mark:origin),angle,radius:beat.radius,innerRadius:beat.innerRadius,
        halfAngle:pi,rippleDirection:beat.inward?-1:1}];
    case 'rush':
      return [lane(origin,angle,beat.width,bodyRadius)];
    case 'rain':{
      const zones=beat.offsets.map(([r,f])=>offsetPoint(mark,angle,r,f))
        .filter(p=>walkable(p.x,p.z,.075))
        .map(p=>({type:'dangerZone',...p,radius:beat.radius,halfAngle:pi,...beat.innerRadius&&{innerRadius:beat.innerRadius}}));
      if(beat.core)zones.push({type:'dangerZone',...mark,radius:beat.core,halfAngle:pi});
      if(beat.echo&&previousMark&&Math.hypot(previousMark.x-mark.x,previousMark.z-mark.z)>.45&&
        walkable(previousMark.x,previousMark.z,.075)){
        zones.push({type:'dangerZone',...previousMark,radius:beat.radius,halfAngle:pi});
      }
      return zones;
    }
    case 'bolt':
      return beat.angles.map((a,i)=>{
        const point=offsetPoint(origin,angle,beat.lanes?.[i]??0,0);
        return lane(point,angle+a,heroRadius+(beat.shotRadius??.23),.085);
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
  if(beat.echo&&shapes.length===1)return label+'발밑이 폭발합니다 · 붉은 원 밖으로';
  if(beat.fresh&&beat.lanes&&shapes.length<beat.lanes.length)return label+'붉은 선을 벗어나세요 · 줄 사이로 한 걸음';
  if(beat.fresh&&beat.offsets?.length>1&&shapes.length<beat.offsets.length)return label+'표시된 원 바깥으로 이동하세요';
  if(beat.kind==='shatter'){
    const remaining=anchors.filter(a=>a.hp>0).length;
    if(!remaining)return label+'폭발을 막았습니다 · 보스의 빈틈을 노리세요';
    if(remaining===1)return label+'보라색 표식 하나가 남았습니다 · 공격하거나 붉은 원 밖으로 피하세요';
  }
  // Opposing rays overlap up close. A wall may also remove one branch.
  if(beat.angles?.length===2&&beat.angles[0]<0&&beat.angles[1]>0){
    if(shapes.length===1)return label+'남은 붉은 선 옆으로 피하세요';
    if(!beat.tell)return label+'거리를 벌려 두 탄환 사이로 피하세요';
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
