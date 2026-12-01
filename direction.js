// Boss blocking and spoken lines, staged before the first combat wave.
export const confrontations={
  ephesus:['니골라','꺼져 가는 등잔 하나가 무엇을 바꾸겠느냐?','처음 사랑을 기억하라.',['nicolas']],
  smyrna:['참소의 그림자','네가 지킨 것을 내려놓으면 이 문을 열어 주마.','죽도록 충성하라.',['congregation']],
  pergamum:['발람과 발락','상 위에 놓인 것 하나쯤 받아도 좋지 않겠느냐?','내 이름을 굳게 잡으라.',['balaam','balak']],
  thyatira:['이세벨','이 비단을 걸치면 가야 할 길을 잊게 되리라.','가진 것을 굳게 잡으라.',['jezebel']],
  sardis:['잠든 파수꾼','성벽은 멀쩡하다. 누가 우리를 깨우느냐?','깨어 남은 것을 굳게 하라.',['warden']],
  philadelphia:['빗장의 수호자','네 작은 힘으로 이 문을 지킬 수 있겠느냐?','네 면류관을 지켜라.',['warden','seer']],
  laodicea:['놋빛 파수꾼','너는 이미 모든 것을 가졌다. 무엇을 더 구하느냐?','열심을 내어 돌이키라.',['seer','warden']],
  inner:['옛 사람','너를 가장 잘 아는 상대는 나다.','처음 들었던 말씀을 지켜라.',['old_self']],
  babylon:['큰 성 바벨론','이 성의 영광을 보아라. 온 세상이 여기에 무릎 꿇는다.','내 백성아, 그곳에서 나오라.',['harlot']],
  spirit:['범죄한 네 천사','마지막 인을 풀고 이곳까지 왔느냐?','끝까지 이기는 자가 되어라.',['fallen_angel','fallen_angel']]
};
export function drawGateMark(g,d,kind,t){
  const special=['boss','elite','mid','rest','treasure','shop','workshop','forge','seal','event','potion','gold','card','gear','oil','talent'].includes(kind);
  if(!special)return;
  const danger=['boss','elite','mid'].includes(kind),rest=kind==='rest',shop=kind==='shop'||kind==='workshop'||kind==='forge';
  const paint=danger?'#ff9a7d':rest?'#b0e2a5':shop?'#d8c1f8':'#ffd98a';
  g.push();g.translate(d.x-d.dx*.50,2.32+.04*Math.sin(t*2.0),d.z-d.dz*.50);
  g.rotateY(.52);g.scale(.9,.9,.9);
  if(kind==='oil'){
    g.taper(0,0,0,.21,.09,.29,'#dbbd72',8);g.taper(0,.21,0,.08,.01,.21,'#ffe5af',5);
  }else if(kind==='talent'){
    g.taper(0,-.04,0,.24,.20,.16,'#dcb978',5);g.box(0,.06,0,.15,.025,.08,'#ffe9bc');
  }else if(kind==='potion'){
    g.ball(0,-.035,0,.18,.20,.13,'#abdbbb');g.box(0,.16,0,.13,.12,.13,'#ebcc96');
  }else if(kind==='gold'){
    for(const x of [-.12,.10])g.taper(x,-.08,0,.16,.16,.13,'#e7ba67',8);
  }else if(kind==='card'){
    g.box(0,0,0,.31,.45,.06,'#c6b2df');g.beam(-.08,-.07,.045,.08,.07,.045,.02,'#685778');
  }else if(kind==='gear'){
    g.beam(-.14,-.20,0,.17,.22,0,.044,'#b0dde5');g.beam(-.19,-.05,0,-.015,-.17,0,.038,'#e4ba87');
  }else if(kind==='seal'){
    g.taper(0,-.095,0,.014,.31,.20,'#d9a94e',4);
    g.taper(0,.125,0,.31,.022,.24,'#ffe9a6',4);
    g.ball(0,.015,.22,.054,.067,.028,'#fff4c0');
  }else if(kind==='event'){
    g.taper(0,-.135,0,.18,.24,.14,'#bea4e5',5);
    g.taper(0,.075,0,.17,.007,.36,'#ede1fb',5);
  }else if(danger){
    g.ball(0,0,0,.23,.20,.13,paint);g.box(0,-.14,.035,.25,.15,.13,paint);
    for(const s of [-1,1]){g.box(s*.089,.015,.12,.08,.055,.025,'#533441');g.beam(s*.16,.10,0,s*.28,.27,-.06,.050,paint);}
  }else if(rest){
    g.beam(0,-.23,0,0,.20,0,.038,paint);
    for(const s of [-1,1])g.tri([0,0,.025,s*.27,.19,0,s*.22,-.01,0],paint);
  }else if(shop){
    g.beam(-.18,-.17,0,.13,.15,0,.044,paint);g.beam(-.01,.24,0,.26,.06,0,.075,paint);
  }else{
    g.box(0,-.035,0,.45,.25,.22,paint);g.box(0,0,.116,.475,.045,.024,'#9d713c');g.box(0,-.02,.14,.057,.11,.02,'#fff0bf');
  }
  g.pop();
}
export function drawHealth(g,a){
  if(a.hp>=a.maxHp||a.hp<=0||!a.maxHp)return;
  const fill=Math.max(0,Math.min(1,a.hp/a.maxHp)),w=a.boss?1.05:.62;
  g.push();g.translate(a.x,a.boss?3.47*(a.modelScale||1):a.role==='wisp'?.86:a.role==='shade'?1.26:2.53,a.z);g.rotateY(.525);
  g.box(0,0,0,w+.06,.07,.03,'#262734');g.box((fill-1)*w/2,0,.018,w*fill,.043,.026,a.boss?'#ff9b70':'#e68072');g.pop();
}
