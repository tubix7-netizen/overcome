import {rareSites} from './rare-sites.js';
import {enemyBarHeight} from './enemy-labels.js';
// Boss blocking and spoken lines, staged before the first combat wave.
import {scripture} from './scripture.js';

const confrontation=(speaker,line,reading,actors,opening,reaction)=>({
  speaker,line,answer:reading.text,answerReference:reading.reference,actors,opening,reaction
});
export const confrontations={
  ephesus:confrontation('니골라당의 그림자','꺼져 가는 등잔 하나가 무엇을 바꾸겠느냐?',scripture.ephesusReply,['nicolas'],'taunt','anger'),
  smyrna:confrontation('참소의 그림자','네가 지킨 것을 내려놓으면 이 문을 열어 주마.',scripture.smyrnaReply,['congregation'],'lure','anger'),
  pergamum:confrontation('발람과 발락','상 위에 놓인 것 하나쯤 받아도 좋지 않겠느냐?',scripture.pergamumReply,['balaam','balak'],'lure','startled'),
  thyatira:confrontation('이세벨','이 비단을 걸치면 가야 할 길을 잊게 되리라.',scripture.thyatiraReply,['jezebel'],'lure','anger'),
  sardis:confrontation('잠든 파수꾼','성벽은 멀쩡하다. 누가 우리를 깨우느냐?',scripture.sardisReply,['warden'],'startled','anger'),
  philadelphia:confrontation('빗장의 수호자','네 작은 힘으로 이 문을 지킬 수 있겠느냐?',scripture.philadelphiaReply,['warden','seer'],'taunt','startled'),
  laodicea:confrontation('놋빛 파수꾼','너는 이미 모든 것을 가졌다. 무엇을 더 구하느냐?',scripture.laodiceaReply,['warden','seer'],'taunt','startled'),
  inner:confrontation('옛 사람','너를 가장 잘 아는 상대는 나다.',scripture.innerReply,['old_self'],'lure','anger'),
  babylon:confrontation('큰 성 바벨론','이 성의 영광을 보아라. 온 세상이 여기에 무릎 꿇는다.',scripture.babylonReply,['harlot'],'taunt','anger'),
  spirit:confrontation('유브라데의 네 천사','여섯째 나팔이 울렸다. 유브라데의 결박이 풀렸다.',scripture.spiritReply,['fallen_angel','fallen_angel'],'startled','anger')
};
const marked=new Set(['boss','elite','mid','rest','treasure','shop','workshop','forge','seal','event','potion','gold','shard','card','gear','oil','talent']);
export const specialRoomMark={...Object.fromEntries(Object.entries(rareSites).map(([kind,v])=>[kind,v.color])),waterworks:'#9ed4d7',ordeal:'#e8bf7f'};
// The sign's own color, or null for doors that carry no sign.
export function gateMarkColor(kind){
  if(Object.hasOwn(specialRoomMark,kind))return specialRoomMark[kind];
  if(!marked.has(kind))return null;
  return ['boss','elite','mid'].includes(kind)?'#ff9a7d':kind==='rest'?'#b0e2a5':kind==='shop'||kind==='workshop'||kind==='forge'?'#d8c1f8':'#ffd98a';
}
export function drawGateMark(g,d,kind,t){
  const paint=gateMarkColor(kind);
  if(!paint)return;
  const danger=['boss','elite','mid'].includes(kind),rest=kind==='rest',shop=kind==='shop'||kind==='workshop'||kind==='forge';
  g.push();g.translate(d.x-d.dx*.50,2.32+.04*Math.sin(t*2.0),d.z-d.dz*.50);
  g.rotateY(.52);g.scale(.9,.9,.9);
  if(kind==='observatory'){
    for(let j=0;j<4;j++){
      const a=j*Math.PI/4,x=Math.sin(a)*.34,y=Math.cos(a)*.34;
      g.beam(-x,-y,0,x,y,0,.038,paint);
    }
    g.ball(0,0,0,.12,.12,.12,'#fffbd3');
  }else if(kind==='orchard'){
    g.ball(0,-.08,0,.226,.22,.17,paint);
    g.beam(.01,.12,0,.22,.29,0,.08,'#bae59a');
  }else if(kind==='echoHall'){
    for(let j=-1;j<=1;j++){
      const y=.32-.13*Math.abs(j);g.beam(j*.175,-y,0,j*.175,y,0,.054,paint);
    }
  }else if(kind==='vault'){
    g.taper(0,-.077,0,.02,.32,.34,paint,6);g.taper(0,.17,0,.32,.135,.15,'#fff6c6',6);
  }else if(kind==='waterworks'){
    g.taper(0,-.13,0,.084,.29,.13,paint,9);
    g.taper(0,.034,0,.29,.017,.20,paint,9);
    g.beam(-.23,-.235,0,.23,-.235,0,.033,'#77aeb4');
  }else if(kind==='ordeal'){
    g.taper(0,.028,0,.33,.18,.27,paint,9);
    g.taper(0,-.12,0,.39,.33,.060,paint,9);
    g.ball(0,-.20,0,.054,.061,.054,paint);
  }else if(kind==='oil'){
    g.taper(0,0,0,.21,.09,.29,'#dbbd72',8);g.taper(0,.21,0,.08,.01,.21,'#ffe5af',5);
  }else if(kind==='talent'){
    g.taper(0,-.04,0,.24,.20,.16,'#dcb978',5);g.box(0,.06,0,.15,.025,.08,'#ffe9bc');
  }else if(kind==='potion'){
    g.ball(0,-.035,0,.18,.20,.13,'#abdbbb');g.box(0,.16,0,.13,.12,.13,'#ebcc96');
  }else if(kind==='gold'){
    for(const x of [-.12,.10])g.taper(x,-.08,0,.16,.16,.13,'#e7ba67',8);
  }else if(kind==='shard'||kind==='card'){
    g.taper(0,-.17,0,.014,.16,.18,'#b9eee3',4);
    g.taper(0,.05,0,.16,.014,.18,'#fff2aa',4);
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
// Recent damage lingers as a pale segment that drains after the hit.
const healthShown=new WeakMap();
export function drawHealth(g,a,t=0){
  const exposed=!a.ally&&a.exposedUntil>t;
  if((a.hp>=a.maxHp&&!exposed)||a.hp<=0||!a.maxHp)return;
  const fill=Math.max(0,Math.min(1,a.hp/a.maxHp)),w=a.ally?.42:a.boss?1.05:a.title?.78:.62;
  const shown=healthShown.get(a)||{lag:1,at:t};
  const dt=Math.max(0,Math.min(.1,t-shown.at));shown.at=t;
  shown.lag=shown.lag<fill?fill:Math.max(fill,shown.lag-dt*.55*(shown.lag-fill<.02?3:1));
  healthShown.set(a,shown);
  const kin=a.ally&&a.role==='familiar';
  const frame=exposed?'#a6fff1':kin?'#1c2a24':a.title?'#d9b26a':a.boss?'#7a3b3e':'#1d1c27',bar=kin?'#7fe0a4':a.boss?'#ff8a62':a.title?'#e87ad0':'#e5675e';
  const lift=kin?(a.kind==='hail'?2.35:a.kind==='fly'?.95:a.kind==='archangel'?1.45:a.kind==='sheep'?.75:a.kind==='host'?(a.upgraded?1.5:1.1):1.25)*(a.modelScale||1):enemyBarHeight(a);
  g.push();g.translate(a.x,lift,a.z);g.rotateY(.525);
  g.box(0,0,-.006,w+.1,.105,.024,frame);
  g.box(0,0,0,w+.04,.066,.03,'#2a2533');
  if(shown.lag>fill)g.box((fill+shown.lag)*w/2-w/2,0,.012,w*(shown.lag-fill),.046,.026,'#fff0d6');
  g.box((fill-1)*w/2,0,.016,w*fill,.046,.026,bar);
  g.box((fill-1)*w/2,.012,.02,w*fill,.014,.026,kin?'#c4f5d4':a.boss?'#ffc2a2':'#ffa59a');
  // Follow each foe's own timer, including an extension mid-opening.
  if(exposed){
    if(shown.until!==a.exposedUntil){
      shown.until=a.exposedUntil;
      shown.window=shown.until-t;
    }
    const remaining=Math.min(1,(shown.until-t)/shown.window);
    g.box(0,-.103,0,w+.045,.064,.023,'#0d2531');
    g.box((remaining-1)*w/2,-.103,.014,w*remaining,.042,.026,'#6affdc');
  }
  g.pop();
}
