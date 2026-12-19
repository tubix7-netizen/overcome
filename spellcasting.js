// Each incantation snapshots its aim. Delayed stages belong to the fight's
// entity queue, so pausing or changing rooms cannot leak a spell across scenes.
const point=({x,z})=>({x,z});
const heading=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
const range=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z);
const impact={moon:'slash',storm:'shock',earth:'force',wind:'slash',poison:'spirit',frost:'frost',fire:'fire',light:'pierce',spirit:'spirit',water:'force'};
const flash={moon:'ripple',fire:'flameRing',water:'nova',storm:'thunder',wind:'roar',earth:'slam',poison:'echo',light:'nova',spirit:'echo',frost:'frostWave'};
export function createSpellcasting({api,now,spawn,burst,visual,drop,area,line,hit,nearest,burn,slow,groundTarget,primeWeight}){
  const {hero}=api;
  let sequence=[];
  function delay(seconds,action){
    const ready=now()+seconds;
    spawn({step(){
      if(now()<ready)return true;
      action();return false;
    }});
  }
  function pull(e,center){
    if(e.boss||e.anchor||range(e,center)<.42)return;
    api.impulse(e,heading(e,center),Math.min(5,range(e,center)*2));
  }
  function bind(e){
    if(!e.boss)e.kitRootUntil=Math.max(now()+2,e.kitRootUntil||0);
  }
  return function cast(slot,spell,A,r){
    const {element:el,id,color,role}=spell;
    const from=point(hero),aim=groundTarget(14),at=point(aim),angle=heading(from,at);
    const front=(d,off=0)=>api.step(from,angle+off,d,.16);
    const proc={id,slot,impactVariant:el,tint:color,impact:impact[el],push:el==='water'?1.35:.12,poise:el==='earth'?9:1,
      stun:el==='earth'?.35:0,element:el==='storm'?'shock':el==='fire'?'fire':null};
    let lastHeal=-1,water=0;
    function trait(type,e,center){
      switch(type){
        case 'moon':if(!e.boss)e.kitRootUntil=Math.max(e.kitRootUntil||0,now()+.65);break;
        case 'fire':burn(e,A*.14,3,slot);break;
        case 'storm':e.kitShockUntil=now()+2;break;
        case 'water':if(water++<8)api.recoverMana(1);break;
        case 'earth':if(!e.boss)e.kitStunUntil=Math.max(now()+.35,e.kitStunUntil||0);break;
        case 'wind':pull(e,center);break;
        case 'poison':e.kitExposeUntil=Math.max(e.kitExposeUntil||0,now()+2);break;
        case 'frost':api.chill(e,2);break;
        case 'light':slow(e,.45,1.5);break;
        case 'spirit':
          if(hero.hp>0&&now()>=lastHeal+.25){hero.hp=Math.min(hero.maxHp,hero.hp+1);lastHeal=now()}
          break;
      }
    }
    // Transfer the trait only. The weight never counts as another spell,
    // consumes no slot and shares the cast's healing and mana limits.
    primeWeight?.({color,until:now()+4,apply:(e,center)=>trait(el,e,center)});
    const fx=(kind,p,radius,extra={})=>burst(kind,p.x,p.z,radius,.4,color,extra);
    function pulse(p,radius,factor,kind=flash[el],extra){
      fx(kind,p,radius);
      area(p,radius,A*factor,{...proc,onHit:e=>trait(el,e,p),...extra});
    }
    function ray(to,width,factor,kind='beam'){
      fx(kind,from,width,{toX:to.x,toZ:to.z});
      line(from,to,width,A*factor,{...proc,onHit:e=>trait(el,e,at)});
    }
    function field(p,second=false){
      const view=visual(el==='poison'?'plague':'zone',{...p,radius:2.9,color});
      let next=now(),tick=0;
      spawn({step(){
        view.progress=tick/6;
        if(now()<next)return true;
        if(tick===6){
          drop(view);
          if(r>=3)pulse(p,3.1,.55);
          if(r>=4&&!second)field(point(nearest(p,8,{exclude:new Set([aim.foe])})||nearest(hero,12)||p),true);
          return false;
        }
        next+=.5;
        if(!tick||tick===5)fx('ripple',p,2.9);
        area(p,2.9,A*.26,{...proc,push:.04,tick:tick>0,onHit(e){
          slow(e,.45,.68);trait(el,e,p);
          if(r>=1&&!tick)pull(e,p);
          if(r>=2&&tick===5)bind(e);
        }});
        tick++;
        return true;
      }});
    }
    function barrage(){
      switch(el){
        case 'fire':
          for(let i=0;i<3;i++)delay(.22*i,()=>{
            const p=point(aim.foe?.hp>0?aim.foe:at);
            fx('emberFall',p,1.85);delay(.28,()=>pulse(p,1.85,.74,'ripple'));
          });
          break;
        case 'moon':
          pulse(at,2.3,1.04);
          delay(.8,()=>{
            const end=api.step(at,heading(at,hero),range(at,hero),.16,true);
            fx('beam',at,.8,{toX:end.x,toZ:end.z});
            line(at,end,.84,A*1.25,{...proc,onHit:e=>trait(el,e,at)});
          });
          break;
        case 'water':
          for(let i=0;i<2;i++)delay(i*.42,()=>{
            const group=new Set();
            for(let j=1;j<=8;j++)delay(.04*j,()=>{
              const p=front(1.8*j);
              fx('ripple',p,1.55);
              area(p,1.8,A*1.15,{...proc,group,onHit:e=>trait(el,e,p)});
            });
          });
          break;
        case 'storm':{
          pulse(at,1.5,1.85);
          const seen=new Set([aim.foe]);
          let prev=at;
          for(let i=1;i<=4;i++)delay(i*.12,()=>{
            const e=nearest(prev,5.5,{exclude:seen});
            if(!e)return;
            seen.add(e);fx('bolt',prev,.5,{toX:e.x,toZ:e.z});
            if(hit(e,A,heading(prev,e),.1,proc))trait(el,e,prev);
            prev=point(e);
          });
          break;
        }
        case 'wind':
          for(let i=0;i<4;i++)delay(i*.13,()=>{
            const a=angle+i*Math.PI/4;
            const p=api.step(at,a,3.6,.16),q=api.step(at,a+Math.PI,3.6,.16);
            fx('beam',p,.45,{toX:q.x,toZ:q.z});
            line(p,q,.82,A*.61,{...proc,onHit:e=>trait(el,e,at)});
          });
          break;
        case 'earth':{
          const group=new Set();
          for(let i=1;i<=5;i++)delay(.1*i,()=>{
            const p=front(i*2.65-1);
            fx('slam',p,1.9);
            area(p,1.95,A*1.65,{...proc,group});
          });
          break;
        }
        case 'poison':
          for(let i=0;i<5;i++)delay(.45*i,()=>pulse(at,2.8,.46));
          break;
        case 'light':ray(front(16),.78,1.4);delay(.32,()=>ray(front(16),.48,1.16));break;
        case 'frost':pulse(at,2.8,.83);delay(.54,()=>pulse(at,2.8,1.25,'shatter'));break;
        case 'spirit':
          for(let i=0;i<4;i++)delay(.26*i,()=>{
            const p=point(nearest(hero,14)||at);
            fx('bolt',hero,.64,{toX:p.x,toZ:p.z});pulse(p,1.28,.55);
          });
          break;
      }
      for(let i=1;i<=Math.min(3,r);i++)delay(.34*i,()=>{
        const p=point(aim.foe?.hp>0?aim.foe:nearest(at,5)||at);
        fx('bolt',from,.4,{toX:p.x,toZ:p.z});pulse(p,i===3?2.5:.55,.35,'ripple');
      });
      if(r>=4)delay(1.2,()=>ray(front(15),.76,.85));
    }
    fx('mastery',from,1.1,{rank:r||1});
    if(role===0)barrage();
    if(role===1){
      api.protect(.9);
      pulse(hero,3.1,.9,flash[el],{push:r>=1?2.2:proc.push});
      if(r>=2)delay(.9,()=>{
        pulse(hero,3.4,.55,'ripple',{onHit(e){trait(el,e,hero);if(r>=3)bind(e)}});
        if(r>=4)pulse(nearest(hero,12)||hero,1.65,.85,'ripple');
      });
    }
    if(role===2)field(at);

    sequence=sequence.filter(note=>note.spell.element!==el&&now()-note.time<=5);
    sequence.push({time:now(),spell});
    if(sequence.length<3){
      api.noteTechnique('삼중주 '+sequence.length+'/3 · '+sequence.map(n=>n.spell.label).join(' › '),Math.min(3,5-now()+sequence[0].time));
      return;
    }
    const [first,second]=sequence.map(n=>n.spell);
    sequence=[];
    api.noteTechnique('삼중주 · '+first.label+' › '+second.label+' › '+spell.label,1.8);
    burst('trine',at.x,at.z,3.5,.94,color,{colors:[first.color,second.color,color]});
    [first,second,spell].forEach((s,i)=>delay(.15*i,()=>{
      const radius=2.4+.55*i;
      area(at,radius,A*(i===2?1.25:.35),{...proc,strikeSkill:'trine',strikeTier:i===2?3:1,impactVariant:s.element,tint:s.color,impact:impact[s.element],push:s.element==='water'?1.35:.12,
        element:s.element==='storm'?'shock':s.element==='fire'?'fire':null,onHit:e=>trait(s.element,e,at)});
      if(i===2)api.cue('impact',.95,at,angle,'heavy');
    }));
  };
}
