import {schools,spellInfo,spellPair} from './elemental-spells.js';

const copy=p=>({x:p.x,z:p.z});
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const bearing=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);

// Spell time, targets, damage and follow-ups share the fight's fixed step.
// An echo never spends mana, starts a new cooldown or advances the sequence.
export function createSpellCasting({api,burst,visual,drop,spawn,area,hit,line,nearest,burn,slow,groundTarget,addSpeed}){
  const {hero,enemies,time}=api;
  let sequence=[];
  function after(seconds,act){
    const at=time()+seconds;
    spawn({step(){
      if(time()<at)return true;
      if(hero.hp>0)act();
      return false;
    }});
  }
  function stay(kind,pos,radius,color,duration,update){
    const start=time(),f=visual(kind,{...copy(pos),radius,color});
    spawn({step(dt){
      f.x=pos.x;f.z=pos.z;f.progress=Math.min(1,(time()-start)/duration);
      update?.(dt);
      if(f.progress<1)return true;
      drop(f);return false;
    }});
  }
  function heal(percent){
    if(hero.hp>0)hero.hp=Math.min(hero.maxHp,hero.hp+Math.ceil(hero.maxHp*percent));
  }
  function cast(slot,amount,echo=false,spell=hero.spells[slot]){
    if(!spell)return false;
    const {element,rank,form}=spell,{color,name}=spellInfo(spell);
    const from=copy(hero),aim=groundTarget(12),at=copy(aim),angle=bearing(from,at);
    const tier2=rank>=2,tier3=rank>=3;
    const A=amount*(1+.13*(rank-1));
    const style={fire:'fire',storm:'shock',ice:'frost'}[element];
    const opt={slot,id:'spell-'+element,tint:color,impact:style||'force',element:style,push:.12};
    const point=(p,d,a=angle)=>api.step(p,a,d,.15,false);
    const fx=(kind,p,r=1,extra={})=>burst(kind,p.x,p.z,r,.46,color,extra);
    const splash=(p,r,power,extra={},kind='nova')=>{
      fx(kind,p,r);
      area(p,r,A*power,{...opt,...extra});
    };
    const ray=(p,q,width,power,extra={},kind='beam')=>{
      if(distance(p,q)<.01)return;
      fx(kind,p,width,{toX:q.x,toZ:q.z});
      line(p,q,width,A*power,{...opt,...extra});
    };
    const expose=seconds=>e=>{e.kitExposeUntil=Math.max(e.kitExposeUntil||0,time()+seconds)};
    const freeze=e=>api.chill(e,2.5);
    const pull=e=>{
      if(e.boss||e.anchor)return;
      const d=distance(at,e);
      if(d>.65)api.shift(e,(at.x-e.x)*.38,(at.z-e.z)*.38,e.radius??.4);
    };
    function vortex(duration){
      stay('cyclone',at,2.5,color,duration,dt=>{
        for(const e of enemies){
          const d=distance(e,at);
          if(e.hp<=0||e.boss||e.anchor||d>4.2||d<=.6||!api.freeLine(at,e))continue;
          const ratio=Math.min(.35,dt*5/d);
          api.shift(e,(at.x-e.x)*ratio,(at.z-e.z)*ratio,e.radius??.4);
        }
      });
    }
    function field(p,kind,seconds,damage,options={},tint=color){
      stay(kind,p,2.5,tint,seconds);
      const n=Math.round(seconds*2);
      for(let i=0;i<n;i++)after(i*.5,()=>area(p,2.5,A*damage,{...opt,tint,tick:true,push:0,...options}));
    }
    function meteor(p,small=false){
      fx('meteor',p,small?1.45:2.45,{impactAt:.6,big:!small});
      after(.28,()=>{
        splash(p,small?1.45:2.45,small?.38:1.25,{onHit:e=>burn(e,A*.11,3,slot),heavy:!small},'flameRing');
        api.cue('impact',small?.4:.8,p);
      });
    }
    function shards(p){
      const group=new Set();
      for(let n=0;n<8;n++)ray(p,point(p,3.6,n*Math.PI/4),.25,.52,{group,onHit:freeze},'thrust');
    }
    function thunder(e,damage){
      if(!e)return;
      fx('thunder',e,1,{small:true});hit(e,A*damage,angle,.08,{...opt,stun:1.1});
    }

    if(form==='attack'){
      if(aim.foe)hero.angle=angle;
      switch(element){
        case 'fire':
          meteor(at);
          if(tier2)after(.3,()=>field(at,'zone',3,.09));
          if(tier3)for(const side of [-1,1])after(.55+side*.13,()=>meteor(point(at,.88,angle+side*Math.PI/2),true));
          break;
        case 'water': {
          const end=point(from,12);
          ray(from,end,1.35,.84,{push:1.15},'thrust');
          after(.48,()=>ray(end,from,1.5,.76,{push:tier2?1.4:.1},'thrust'));
          if(tier3)for(const sign of [-1,1])ray(from,point(from,10,angle+sign*.24),.88,.35,{},'thrust');
          break;
        }
        case 'storm': {
          let p=from,e=aim.foe;
          const seen=new Set(),links=[];
          while(e&&links.length<5){
            links.push([copy(p),e]);seen.add(e);p=e;e=nearest(p,5,{exclude:seen});
          }
          if(!links.length)fx('bolt',from,1,{toX:at.x,toZ:at.z});
          function jump([a,e],power){
            fx('bolt',a,1,{toX:e.x,toZ:e.z});
            hit(e,A*power,bearing(a,e),.1,{...opt,stun:.25});
          }
          links.forEach((pair,i)=>after(.065*i,()=>jump(pair,i?.73:1.27)));
          if(tier2)after(.33,()=>thunder(aim.foe,.53));
          if(tier3)links.slice().reverse().forEach((pair,i)=>after(.52+.06*i,()=>jump(pair,.45)));
          break;
        }
        case 'wind':
          for(const n of [-1,0,1]){
            const p=point(from,1.1*Math.abs(n),angle+n*Math.PI/2);
            ray(p,point(p,12,bearing(p,at)),.63,.53,{onHit:tier2?pull:undefined},'thrust');
          }
          if(tier3){vortex(1.5);for(const t of [.4,.8,1.2])after(t,()=>area(at,2.5,A*.3,opt))}
          break;
        case 'earth': {
          const group=new Set();
          for(let i=0;i<4;i++){
            const p=point(from,Math.max(4,distance(from,at))*(i+1)/4);
            after(i*.09,()=>splash(p,1.65,1.43,{group,stun:.6,poise:12},'slam'));
            if(tier2&&(i===0||i===3))after(.65,()=>splash(p,2,.43,{poise:7},'slam'));
          }
          if(tier3)after(1,()=>splash(at,2.8,.82,{stun:.7,poise:16,heavy:true},'slam'));
          break;
        }
        case 'poison':
          field(at,'plague',2.5,.39,{onHit:tier2?e=>slow(e,.56,1.3):undefined});
          if(tier3)after(2.5,()=>splash(at,3.1,1));
          break;
        case 'light': {
          const end=point(from,15);
          ray(from,end,.78,1.62);
          if(tier2)for(const side of [-1,1])ray(at,point(at,4,angle+side*Math.PI/2),.52,.31);
          if(tier3)after(.35,()=>ray(from,end,1.1,.79));
          break;
        }
        case 'ice':
          splash(at,2.6,.76,{stun:1,onHit:freeze},'frostWave');
          after(.64,()=>{splash(at,2.6,.71,{poise:8},'shatter');if(tier2)shards(at)});
          if(tier3)after(1.1,()=>splash(at,3.1,.84,{stun:.6,onHit:freeze},'frostWave'));
          break;
      }
    }else if(form==='ward'){
      const duration=element==='earth'?2:1.2;
      api.protect(duration);stay('spellWard',hero,1.17,color,duration);
      switch(element){
        case 'fire':
          splash(from,3.2,.78,{onHit:e=>burn(e,A*.12,2,slot)},'flameRing');
          if(tier2)field(from,'zone',3,.11);
          break;
        case 'water':
          hero.chill=0;fx('nova',from,2.7);heal(.05);
          if(tier2)after(.88,()=>{heal(.04);fx('nova',hero,2.7)});
          break;
        case 'storm': {
          thunder(aim.foe,.8);
          if(tier2){
            const excluded=new Set([aim.foe]);
            for(let i=0;i<2;i++){const e=nearest(hero,9,{exclude:excluded});excluded.add(e);thunder(e,.65)}
          }
          break;
        }
        case 'wind':
          splash(from,3.5,.48,{push:2.1},'roar');api.dash.add(1);
          if(tier2)addSpeed(.4,3);
          break;
        case 'earth':
          splash(from,2.6,.56,{stun:1},'slam');
          if(tier2)after(.55,()=>splash(from,3.5,.45,{poise:26},'slam'));
          break;
        case 'poison':
          field(from,'plague',2.5,.18,{onHit:tier2?expose(3):undefined});
          break;
        case 'light':
          splash(from,4.2,.53,{stun:1.2},'parryFlash');
          if(tier2)ray(from,point(from,10),.57,.6);
          break;
        case 'ice':
          splash(from,3.3,.56,{stun:1.15,onHit:freeze},'spellSeal');
          if(tier2)after(duration,()=>shards(copy(hero)));
          break;
      }
    }else{
      switch(element){
        case 'fire':
          field(at,'zone',4,.13,{onHit:e=>slow(e,.72,1)});
          if(tier2)meteor(at,true);
          break;
        case 'water':
          splash(at,2.8,.7,{push:1.8});api.recoverMana(9);
          if(tier2)after(.4,()=>{splash(at,3,.52,{push:1});api.dash.add(1)});
          break;
        case 'storm': {
          const end=api.step(from,api.heading()??angle,4.8,.35,true);
          Object.assign(hero,end,{vx:0,vz:0});api.protect(.36);
          ray(from,end,.95,1,{stun:.53},'bolt');
          if(tier2)after(.32,()=>ray(end,from,1.15,.66,{},'bolt'));
          break;
        }
        case 'wind':
          vortex(2);splash(at,3.3,.43,{onHit:pull});
          if(tier2)after(1.98,()=>splash(at,2.9,.68,{stun:1.2}));
          break;
        case 'earth':
          field(at,'zone',4,.11,{onHit:e=>slow(e,.7,.6)});
          if(tier2)after(3.85,()=>splash(at,2.8,.75,{stun:1.4},'slam'));
          break;
        case 'poison':
          splash(at,3.2,.58,{stun:.78,onHit:expose(4)});
          if(tier2)field(at,'plague',2.5,.18);
          break;
        case 'light':
          ray(from,at,.6,.52,{onHit:expose(5)});
          if(tier2)after(.32,()=>splash(at,2.7,.72,{onHit:expose(5)}));
          break;
        case 'ice':
          stay('zone',at,3,color,2);
          splash(at,3,.37,{onHit:freeze},'frostWave');
          after(1,()=>splash(at,3,.47,{onHit:freeze,stun:tier2?1.4:0},'frostWave'));
          break;
      }
    }
    if(form!=='attack'&&tier3)after(.66,()=>cast(slot,amount*.7,true,{...spell,form:'attack',rank:1}));
    if(form!=='ward')fx('spellSeal',from,1.12,{rank});
    if(echo)return true;

    sequence=sequence.filter(s=>time()-s.time<=5&&s.slot!==slot);
    const last=sequence.at(-1),pair=spellPair(last?.element,element);
    sequence.push({slot,element,time:time(),amount});
    if(pair){
      fx('fusion',at,2.35,{second:schools[last.element].color});
      if(pair[0]==='water')splash(at,2.45,.54,{stun:.85},'thunder');
      if(pair[0]==='fire')field(at,'cyclone',3,.12,{element:'fire'},schools.fire.color);
      if(pair[0]==='ice')splash(at,2.45,.55,{poise:24},'shatter');
      if(pair[0]==='light'){heal(.04);splash(at,2.45,.45)}
    }
    const order=sequence.map(s=>schools[s.element].label).join(' · ');
    api.noteTechnique((pair?pair[2]+' / ':name+' / ')+order+' '+sequence.length+'/3',1.4);
    if(sequence.length===3){
      const first=sequence[0];
      api.recoverMana(12);
      burst('spellSeal',at.x,at.z,3,.84,color,{rank:3,tints:sequence.map(s=>schools[s.element].color)});
      area(at,3,A*.95,{...opt,poise:13,heavy:true});
      api.noteTechnique((pair?pair[2]+' · ':'')+(hero.evolved?'새벽 별 · '+schools[first.element].label+' 재시전':'세 빛의 합일 · 마나 +12'),1.6);
      sequence=[];
      if(hero.evolved)after(.48,()=>{
        burst('mastery',hero.x,hero.z,1.6,.66,'#ffe08a',{rank:4});
        cast(first.slot,first.amount,true);
      });
    }
    return true;
  }
  return cast;
}
