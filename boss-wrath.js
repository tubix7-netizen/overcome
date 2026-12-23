// 진노: the second hand of every church lord. A cast is one sentence spoken
// at a time; wrath runs on its own clock and crosses it, so the pilgrim has to
// read two warnings at once. Every blow is still painted before it lands and
// a dash carries through any one of them.
const TAU=Math.PI*2;
const RED='#ff5a52',VIOLET='#b27bff',FIRE='#ff9a55',GOLD='#ffd27a',PALE='#cfe8ff';
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const facing=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
const turn=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
const at=(p,angle,forward,right=0)=>({x:p.x+Math.sin(angle)*forward+Math.cos(angle)*right,z:p.z+Math.cos(angle)*forward-Math.sin(angle)*right});

// name, colour, the seconds between two visits and how many blows each brings.
export const wraths={
  shadow:{name:'뒤따르는 그림자',color:VIOLET,every:6.6,count:1,tell:'등 뒤 그림자의 칼 · 앞으로 빠지세요'},
  chains:{name:'조이는 사슬',color:VIOLET,every:6.4,count:3,tell:'사슬이 앞길을 막습니다 · 줄 사이로 방향을 바꾸세요'},
  stones:{name:'걸림돌',color:RED,every:6.2,count:3,tell:'앞길에도 돌이 떨어집니다 · 방향을 바꾸며 피하세요'},
  embers:{name:'쫓는 불씨',color:FIRE,every:6.4,count:3,fire:true,tell:'불씨가 앞길까지 쫓습니다 · 방향을 바꾸며 피하세요'},
  rows:{name:'타오르는 이랑',color:FIRE,every:8.4,count:2,fire:true,tell:'이랑이 번갈아 탑니다 · 방금 탄 줄로 옮기세요'},
  tides:{name:'안과 밖',color:PALE,every:8.2,count:2,tell:'안과 밖이 번갈아 터집니다 · 터진 곳으로 옮기세요'},
  doors:{name:'다가오는 벽',color:GOLD,every:9.0,count:1,tell:'빛의 벽이 다가옵니다 · 청록색 문으로 통과하세요'},
  pincers:{name:'양쪽의 뿔',color:RED,every:7.4,count:1,tell:'두 뿔이 엇갈립니다 · 네 갈래 사이로'},
  stars:{name:'떨어지는 별',color:VIOLET,every:7.2,count:4,tell:'별이 쏟아집니다 · 빈 곳을 찾아 움직이세요'},
  spiral:{name:'회전하는 탄막',color:RED,every:10,count:12,tell:'탄막이 돕니다 · 보스 곁을 같은 방향으로 도세요'}
};
// 악장: the wrath of each lord, and the one that joins it at the last gate.
const books={
  nicolas:['embers','shadow'],congregation:['chains','spiral'],balak:['stones','pincers'],balaam:['stones','rows'],
  jezebel:['rows','embers'],sardis:['shadow','tides'],philadelphia:['doors','stones'],laodicea:['tides','stones'],
  old_self:['shadow','pincers'],harlot:['stars','rows'],eighth_king:['pincers','stars'],
  dragon:['stars','doors'],serpent:['shadow','doors'],sin:['chains','stars'],warden:['stones','shadow'],
  mb_false_apostle:['shadow'],mb_lamp_keeper:['tides'],mb_ten_day_jailer:['chains'],mb_slanderer:['stones'],
  mb_throne_guard:['pincers'],mb_idol_priest:['embers'],mb_deep_things:['tides'],mb_jezebel_disciple:['embers'],
  mb_hollow_name:['shadow'],mb_soiled_garment:['stones'],mb_door_shutter:['doors'],mb_hour_of_trial:['pincers'],
  mb_self_rich:['stones'],mb_lukewarm:['tides'],mb_double_mind:['shadow'],mb_merchant:['stars'],mb_locust:['stars']
};
export const wrathBook=(role,area)=>books[role==='warden'&&books[area]?area:role]||null;

const zone=(p,radius,options={})=>({type:'dangerZone',x:p.x,z:p.z,radius,halfAngle:Math.PI,...options});
const lane=(p,angle,range,radius)=>({type:'dangerLane',x:p.x,z:p.z,angle,range,radius});
export function inWrath(shape,p){
  const dx=p.x-shape.x,dz=p.z-shape.z;
  if(shape.type==='dangerZone'){
    const d=Math.hypot(dx,dz);
    return d<=shape.radius&&d>=(shape.innerRadius||0)&&(shape.halfAngle>=Math.PI||Math.abs(turn(Math.atan2(dx,dz),shape.angle))<=shape.halfAngle);
  }
  const s=Math.sin(shape.angle),c=Math.cos(shape.angle),along=dx*s+dz*c;
  return along>=0&&along<=shape.range&&Math.abs(dx*c-dz*s)<=shape.radius;
}
// A wall of light with one open door (계 3:8). `u` runs from 0 to 1.
export const doorGap=1.20,wallHalf=9.4,wallDepth=.42,wallRun=12.6;
export function wallShapes(wall,u){
  const p=at(wall,wall.angle,(u-.5)*wallRun),side=wall.angle+Math.PI/2;
  const start=at(p,side,-wallHalf),left=wallHalf+wall.gate-doorGap,right=wallHalf-wall.gate-doorGap;
  return [lane(start,side,left,wallDepth),lane(at(p,side,wall.gate+doorGap),side,right,wallDepth)];
}
export const wallGate=(wall,u)=>at(at(wall,wall.angle,(u-.5)*wallRun),wall.angle+Math.PI/2,wall.gate);

// The score of one visit: when each warning appears and what it paints. The
// shape is built when its warning starts, from where the pilgrim stands then.
export function wrathScore(id,{count=wraths[id].count,pace=1,random=Math.random,reach=1}={}){
  const list=[],push=(start,wind,build,extra)=>list.push({start:start*pace,wind:Math.max(.50,wind*pace),build,...extra});
  const flip=random()<.5?1:-1,base=random()*TAU;
  switch(id){
    case 'shadow':for(let i=0;i<count;i++)push(i*.72,.86,({hero,heading})=>{
      const from=at(hero,heading+Math.PI+(i%2?1.25:0)*flip,1.75);
      return {shapes:[zone(from,3.5*reach,{angle:facing(from,hero),halfAngle:1.45})],ghost:from,form:'cleave'};
    });break;
    case 'chains':for(let i=0;i<count;i++)push(i*.42,.90,({hero,ahead,heading})=>{
      // Every other chain is drawn across the road ahead.
      const cross=i%2===1,angle=cross?heading+Math.PI/2+.35*flip:base+i*(TAU*.19)*flip,mark=cross?ahead(.9):hero;
      return {shapes:[lane(at(mark,angle,-7.2),angle,14.4,.92*reach)],form:'shock',beam:true};
    });break;
    // One where you stand, one where you are running to, one between the two:
    // neither standing still nor a straight run escapes the row.
    case 'stones':case 'embers':for(let i=0;i<count;i++)push(i*.34,.86,({ahead})=>({shapes:[zone(ahead([0,1,.5][i%3]),1.92*reach)],form:id==='embers'?'fire':'spirit'}));break;
    case 'rows':{
      let mark,angle;
      for(let i=0;i<count;i++)push(i*.84,1.02,({hero,boss})=>{
        if(!mark){mark={x:hero.x,z:hero.z};angle=facing(boss,hero)}
        const shift=i%2?1.7:0;
        return {shapes:[-2,-1,0,1,2].map(n=>lane(at(at(mark,angle,-6.4),angle,0,n*3.4+shift),angle,12.8,Math.min(1.28,1.18*reach))),form:'fire',beam:true};
      });break;
    }
    case 'tides':{
      let mark;
      for(let i=0;i<count;i++)push(i*.80,.98,({hero})=>{
        mark??={x:hero.x,z:hero.z};
        return {shapes:[i%2?zone(mark,6.4*reach,{innerRadius:2.55*reach}):zone(mark,2.75*reach)],form:'force'};
      });break;
    }
    case 'doors':for(let i=0;i<count;i++)push(i*1.75,.98,({hero})=>({
      wall:{x:hero.x,z:hero.z,angle:base+i*Math.PI/2*flip,gate:(random()<.5?-1:1)*(1.5+random()*1.5)},sweep:1.85,form:'light'
    }));break;
    case 'pincers':for(let i=0;i<count;i++)push(i*.86,.98,({hero})=>{
      const angle=base+i*Math.PI/4;
      return {shapes:[-.62,.62].map(a=>lane(at(hero,angle+a,-5.8),angle+a,11.6,1.08*reach)),form:'force',beam:true,horns:true};
    });break;
    case 'stars':for(let i=0;i<count;i++)push(i*.19,1.0,({hero,ahead})=>{
      const mark=i%4===0?ahead(1):i%4===2?ahead(0):at(hero,base+i*2.4*flip,1.6+(i*.618%1)*2.2);
      return {shapes:[zone(mark,1.82*reach)],form:'spirit',star:true};
    });break;
    case 'spiral':for(let i=0;i<count;i++)push(.72+i*.145,0,()=>({volley:[0,TAU/3,TAU*2/3].map(a=>base+a+i*.185*flip)}),{instant:true});break;
  }
  return list;
}

// Challenges with their own safe ground are never crossed by a second one.
const quiet=cast=>cast&&(cast.beat.counterOnly||['refuge','shatter','summon'].includes(cast.beat.kind));

export function createWrath(c){
  const {hero,now,effect,cue,strike,familiars,shoot,expose,inBounds}=c;
  let queue=[],live=[],serial=0;
  const owned=(e,list)=>list.some(h=>h.e===e&&h.storm);
  function call(e,id,options={}){
    const start=now()+(options.delay||0),info=wraths[id];
    for(const note of wrathScore(id,{...options,random:c.random}))
      queue.push({...note,at:start+note.start,e,id,info,storm:!!options.storm,power:options.power??.82});
  }
  // A visiting blow never falls on the very instant of the lord's own strike:
  // it comes half a beat after it. A storm keeps the time it was written in.
  const settle=(land,h)=>!h.storm&&h.e.cast&&h.e.windLeft>0&&Math.abs(now()+h.e.windLeft-land)<.24?now()+h.e.windLeft+.26:land;
  function open(note){
    const {e,info}=note,speed=c.velocity(),heading=speed.moving?Math.atan2(speed.x,speed.z):hero.angle;
    const ahead=share=>{
      if(!speed.moving||!share)return {x:hero.x,z:hero.z};
      const k=Math.min(.85,note.wind)*share,p={x:hero.x+speed.x*k,z:hero.z+speed.z*k};
      return inBounds(p)?p:{x:hero.x,z:hero.z};
    };
    const h={...note.build({hero,boss:e,heading,ahead}),e,info,id:note.id,storm:note.storm,power:note.power,from:now()};
    if(h.volley){
      for(const angle of h.volley)shoot(e,angle,e.damage*note.power*.8,info.color);
      cue('slash',.32,e);return;
    }
    if(h.shapes)h.shapes=h.shapes.filter(s=>s.type!=='dangerZone'||h.ghost||inBounds(s));
    if(h.shapes&&!h.shapes.length)return;
    if(h.wall)h.frame=wallShapes(h.wall,0);
    h.land=settle(now()+note.wind,h);h.group='wrath:'+(++serial);
    if(h.ghost)effect('arrival',h.ghost.x,h.ghost.z,1.25,.5,VIOLET);
    cue('warning',.34,h.ghost||h.shapes?.[0]||hero);
    live.push(h);
  }
  function release(h){
    const {e,info}=h;
    for(const s of h.shapes){
      if(h.beam){
        const end=at(s,s.angle,s.range);
        effect('beam',s.x,s.z,s.radius,.32,info.color,{toX:end.x,toZ:end.z,angle:s.angle,side:'enemy'});
      }else if(h.ghost)c.slash(s,info.color);
      else if(s.innerRadius)effect('bossRing',s.x,s.z,s.radius,.36,info.color,{innerRadius:s.innerRadius,side:'enemy'});
      else{
        effect('burst',s.x,s.z,s.radius,.36,info.color,{hostile:true,side:'enemy'});
        if(info.fire)expose(s,s.radius);
      }
      familiars(s,e.damage*h.power,h.form,e);
    }
    cue('impact',.42,h.shapes[0]);
    const s=h.shapes.find(s=>inWrath(s,hero));
    if(s)land(h,s);
    h.done=true;
  }
  function land(h,s){
    const angle=s.type==='dangerLane'?s.angle:facing(s,hero);
    if(strike(h.e.damage*h.power,angle,h.ghost?2.4:2.9,h.form)&&h.e.cast)h.e.cast.clean=false;
  }
  return {
    get live(){return live},
    call,
    busy:e=>owned(e,queue)||owned(e,live),
    hush(e){queue=queue.filter(n=>n.e!==e);live=live.filter(h=>h.e!==e)},
    clear(){queue=[];live=[]},
    step(dt,bosses){
      const t=now();
      for(const e of bosses){
        if(e.hp<=0||!e.wrathBook)continue;
        // Only a broken guard silences it.
        if(e.poiseBreakUntil>t){if(!e.cast?.signature)this.hush(e);e.wrathAt=Math.max(e.wrathAt||0,t+.9);continue}
        const stage=e.stage||1;
        if(stage<e.wrathFrom){e.wrathAt=t+3.2;continue}
        if(!e.wrathTold){e.wrathTold=true;e.wrathAt=t+1.6;c.announce(e,wraths[e.wrathBook[0]].name)}
        if(t<e.wrathAt||quiet(e.cast)||e.cast?.beat.kind==='storm'||owned(e,queue)||owned(e,live))continue;
        const id=e.wrathBook[stage>=3&&e.wrathBook.length>1?(e.wrathTurn=(e.wrathTurn||0)+1)%e.wrathBook.length:0];
        const info=wraths[id],more=(stage>=3?1:0)+(e.wrathMore||0);
        call(e,id,{count:info.count+(info.count>=12?more*3:info.count>=3?more:Math.min(1,more)),pace:e.wrathPace,reach:e.wrathReach});
        e.wrathAt=t+info.every*e.wrathRest*(stage>=3?.80:1);
      }
      if(queue.length){
        const due=queue.filter(n=>n.at<=t);
        if(due.length){queue=queue.filter(n=>n.at>t);for(const n of due)if(n.e.hp>0)open(n)}
      }
      for(const h of live){
        if(h.done||h.e.hp<=0){h.done=true;continue}
        if(h.wall){
          const u=(t-h.land)/h.sweep;
          if(u>=1){h.done=true;continue}
          if(u<0)continue;
          if(!h.sounded){h.sounded=true;cue('dash',.62,h.wall,h.wall.angle)}
          h.u=u;h.frame=wallShapes(h.wall,u);
          if(!h.struck){const s=h.frame.find(s=>inWrath(s,hero));if(s){h.struck=true;land(h,{type:'dangerLane',...s,angle:h.wall.angle})}}
        }else if(t>=h.land)release(h);
      }
      if(live.some(h=>h.done))live=live.filter(h=>!h.done);
    },
    warnings(cues){
      const t=now();
      for(const h of live){
        const left=h.land-t,progress=Math.max(0,Math.min(1,(t-h.from)/(h.land-h.from)));
        if(h.wall){
          const u=Math.max(0,Math.min(1,(t-h.land)/h.sweep)),gate=wallGate(h.wall,u),moving=left<=0;
          for(const s of h.frame||wallShapes(h.wall,0))cues.push({...s,progress:moving?1:progress,moving,warningGroup:h.group,warningRemaining:Math.max(0,left)});
          cues.push({type:'summonSeal',x:gate.x,z:gate.z,radius:.92,side:'enemy',interruptible:true,gate:true,progress});
        }else for(const s of h.shapes)cues.push({...s,progress,warningGroup:h.group,warningRemaining:left});
      }
    }
  };
}
