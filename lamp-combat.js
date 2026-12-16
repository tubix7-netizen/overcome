// Lamp charges and moving lights belong to one encounter. They are not weapon
// shots: a passing wave cannot open an arrow branch or spend a stored crit.
const sunrise='#ffe099',sea='#79f2ef',starlight='#ceb1ff';
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const bearing=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
const valid=e=>e&&e.hp>(e.heldDamage||0);
const passive={gearEffect:true,slotPower:'lamp'};

export function createLampCombat({hero,enemies,now,active,power,nextId,freeLine,walkable,
  nearestFoe,damageEnemy,blast,ring,flourish,cue,later,hasSkill}){
  const id=hero.lamp;
  if(!['echo','tide','star'].includes(id))return null;
  const rank=hero.lampRank===3?3:hero.lampRank===2?2:1;
  const maxStars=rank===1?2:3,echoDelay=.34,echoCooldown=3;
  const orbit=[],flying=[];
  let readyAt=0,strokes=0;
  const skyLesson=()=>id==='star'&&!hasSkill();
  const activate=()=>cue('lamp',.56,hero,hero.angle,undefined,{lamp:id});

  function evade(){
    if(id!=='echo'||!active()||now()+1e-8<readyAt)return;
    readyAt=now()+echoCooldown;
    activate();
    const p={x:hero.x,z:hero.z},radius=rank===1?2.35:3.1;
    const amount=power()*.68;
    // Leave the afterimage exactly where the incoming attack was avoided.
    // Holding a reference to the moving actor would drag the blast along.
    if(!hero.reducedMotion){
      const ghost={...hero,mounted:false,mountTime:0,utility:null};
      flourish('lampEcho',p,1,sunrise,echoDelay,{kit:'mirror',ghost,ghostLife:echoDelay,palette:'gold'});
    }
    ring(p,radius,sunrise,echoDelay,'hero');
    function dawn(scale){
      if(!active())return;
      flourish('radiance',p,radius,sunrise,.39,{lamp:id});
      cue('shatter',.46*scale,p);
      blast(p,radius,amount*scale,sunrise,.12,null,true,undefined,{...passive,impactForm:'light'});
    }
    later(echoDelay,()=>dawn(1));
    if(rank===3)later(echoDelay+.32,()=>dawn(.58));
  }

  function light(type,radius,color){
    return {id:nextId(),type,radius,color,x:hero.x,z:hero.z,angle:0,shot:true,
      side:'hero',lamp:id,progress:.5,travel:0,weight:.32};
  }
  function charge(){
    if(id!=='star'||!active()||orbit.length>=maxStars)return;
    const count=rank===3&&!orbit.length?2:1;
    for(let i=0;i<count;i++)orbit.push(light('bolt',.19,starlight));
    ring(hero,.83,starlight,.29,'hero');
  }
  function landed(beat){
    if(!active()||!beat||beat.lampCounted)return;
    // A single tap can sweep several targets, pierce, split, or ricochet.
    beat.lampCounted=true;
    if(id==='tide'&&strokes<3){
      if(++strokes===3)ring(hero,1.13,sea,.34,'hero');
    }else if(skyLesson()&&++strokes===4){
      strokes=0;charge();
    }
  }
  function dash(angle){
    if(id!=='tide'||!active()||strokes<3)return;
    strokes=0;
    activate();
    const wave=light('crescent',rank===1?.55:.77,sea);
    Object.assign(wave,{angle,water:true,damage:power()*.47,reach:8.6,hits:new Set()});
    flying.push(wave);
    flourish('water',hero,1.12,sea,.35);
  }
  function release(foe){
    if(!orbit.length||!active())return;
    const target=valid(foe)&&distance(hero,foe)<14&&freeLine(hero,foe)?foe:nearestFoe(null,14);
    if(!target)return;
    activate();
    // Reuse the orbiting lights and their trails for the transition to flight.
    for(const [i,star] of orbit.entries()){
      Object.assign(star,{target,angle:bearing(star,target),speed:11+i*2.1,damage:power()*.33,radius:.25});
      flying.push(star);
    }
    orbit.length=0;
  }

  function stepWave(wave,dt){
    const step=Math.min(wave.reach-wave.travel,16*dt);
    const dx=Math.sin(wave.angle),dz=Math.cos(wave.angle);
    const x=wave.x+dx*step,z=wave.z+dz*step;
    const open=walkable(x,z,.085);
    if(open){
      wave.x=x;wave.z=z;wave.travel+=step;
      for(const e of enemies){
        if(!valid(e)||wave.hits.has(e.id))continue;
        const u=e.x-x,v=e.z-z,r=e.hurtRadius??e.radius;
        if(Math.abs(u*dz-v*dx)>wave.radius*2+r||Math.abs(u*dx+v*dz)>.34+r||!freeLine(wave,e))continue;
        wave.hits.add(e.id);
        damageEnemy(e,wave.damage,wave.angle,e.boss?.04:.16,false,'skill',false,
          {...passive,color:sea,impactForm:'water',impactStyle:'frost'});
      }
      if(wave.travel<wave.reach-1e-6)return true;
    }
    if(rank!==3||wave.returning||wave.travel<.45)return false;
    ring(wave,.95,sea,.24,'hero');
    wave.returning=true;wave.angle+=Math.PI;
    wave.reach=wave.travel;wave.travel=0;wave.hits.clear();wave.damage*=.62;
    return true;
  }
  function stepStar(star,dt){
    if(!valid(star.target))star.target=nearestFoe(null,14);
    const e=star.target;
    if(!valid(e)||star.travel>=16)return false;
    star.angle=bearing(star,e);
    const step=Math.min(distance(star,e),star.speed*dt);
    star.x+=Math.sin(star.angle)*step;star.z+=Math.cos(star.angle)*step;star.travel+=step;
    if(!walkable(star.x,star.z,.085))return false;
    if(distance(star,e)>(e.hurtRadius??e.radius)+.19)return true;
    if(freeLine(star,e))damageEnemy(e,star.damage,star.angle,.06,false,'skill',false,
      {...passive,impactForm:'spirit',impactStyle:'spirit',color:starlight});
    return false;
  }
  function step(dt){
    if(!active())return;
    for(let i=0;i<orbit.length;i++){
      const point=orbit[i],a=(hero.reducedMotion?.8:now()*2.85)+i*Math.PI*2/orbit.length;
      const p={x:hero.x+Math.sin(a)*1.07,z:hero.z+Math.cos(a)*1.07};
      const at=walkable(p.x,p.z,.085)&&freeLine(hero,p)?p:hero;
      point.x=at.x;point.z=at.z;point.angle=a+Math.PI/2;
    }
    for(let i=flying.length-1;i>=0;i--){
      const p=flying[i];
      if(!(p.water?stepWave(p,dt):stepStar(p,dt)))flying.splice(i,1);
    }
  }
  function hud(){
    if(!active())return null;
    if(id==='echo'){
      const secs=now()+1e-8<readyAt?readyAt-now():0;
      return {id,ratio:1-secs/echoCooldown,ready:!secs,hint:secs?Math.ceil(secs)+'초':'완벽 회피'};
    }
    if(id==='tide')return {id,ratio:strokes/3,ready:strokes===3,hint:strokes===3?'대시':'기본 '+strokes+'/3'};
    if(!orbit.length&&skyLesson())return {id,ratio:strokes/4,ready:false,hint:'기본 '+strokes+'/4'};
    return {id,ratio:orbit.length/maxStars,ready:!!orbit.length,hint:orbit.length?'별 '+orbit.length+' · 기본':'고유기'};
  }
  return {evade,dash,skill:charge,release,landed,step,hud,
    get countsBasics(){return id==='tide'||skyLesson()},
    get fx(){return active()?[...orbit,...flying].map(({id,type,x,z,angle,color,travel,water,weight,radius,returning,progress,side,lamp,shot})=>
      ({id,type,x,z,angle,color,travel,water,weight,radius,returning,progress,side,lamp,shot})):[]}
  };
}
