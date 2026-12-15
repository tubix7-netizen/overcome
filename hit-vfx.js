import {clamp} from './fx-shape.js';
import {hexColor,packColor} from './sprite-batch.js';

// Lit edge, local colour and the dark edge against bright ground.
// These are painted *after* bloom so a spell can't bleach the cut away.
const pigments={
  slash:['#fffad6','#ffad32','#321428'],cleave:['#fff6c1','#ff721f','#391222'],
  pierce:['#effffd','#52f6dd','#082333'],force:['#fff1c5','#eca662','#361f27'],
  fire:['#fff6ad','#ff6914','#a52219'],frost:['#f0ffff','#57ceff','#153577'],
  shock:['#fff6ff','#bb7bff','#3d196e'],water:['#e6ffff','#3ce1ff','#06428a'],
  spirit:['#eaffbd','#63f1ac','#073446'],familiar:['#fffccc','#62efae','#073531'],
  counter:['#ffffff','#7affed','#153856'],light:['#ffffea','#ffce45','#8c4818'],
  bell:['#f7ffff','#37ebff','#0f387c'],hurt:['#fff0b6','#ff5939','#4b0e24'],
  wind:['#f2fff9','#8fe0c4','#12323c'],steam:['#ffffff','#98efff','#194a63'],
  plasma:['#fff1fc','#ff6ac8','#6b1854']
};
const engraving={storm:'shock','fire+frost':'steam','fire+storm':'plasma'};
const HALF_PI=Math.PI*.5,TAU=Math.PI*2;
const ease=t=>1-(1-clamp(t))**3;
function paint(hex,alpha,k=1){
  const [r,g,b]=hexColor(hex);
  return packColor(r*k*alpha,g*k*alpha,b*k*alpha,alpha);
}
function light(hex,k){
  const [r,g,b]=hexColor(hex);
  return packColor(r*k,g*k,b*k);
}

// Project the travel direction onto the camera plane. Cuts and embedded
// shafts follow recoil, detached sparks and shrapnel keep their launch point.
function plane(sb,f,scale){
  const r=sb.right,u=sb.up,v=sb.forward;
  const a=f.angle||0,x=Math.sin(a),z=Math.cos(a);
  const angle=Math.atan2(x*u[0]+z*u[2],x*r[0]+z*r[2]);
  const owner=f.impactOwner||f;
  const depth=Math.min(2.25,(f.targetBoss?1.24:f.heroHit?.98:.93)*Math.max(1,f.targetScale||1));
  const y=f.height??.98;
  function anchor(x,y,z){
    x+=depth*v[0];y+=depth*v[1];z+=depth*v[2];
    return (dx,dy)=>[x+scale*(dx*r[0]+dy*u[0]),y+scale*(dx*r[1]+dy*u[1]),z+scale*(dx*r[2]+dy*u[2])];
  }
  const origin=anchor(f.x,y,f.z);
  const at=owner===f?origin:anchor(owner.x,y+(owner.y||0)-(f.impactBaseY||0),owner.z);
  return {angle,at,origin};
}
function rotate(at,a){
  const c=Math.cos(a),s=Math.sin(a);
  return (x,y)=>at(x*c-y*s,y*c+x*s);
}
function contact(sb,f,form,detail,contrast,reduced,hurt=false){
  const age=clamp(f.progress/(hurt?.94:.79));
  const big=f.finisher||f.charge>=2||f.killed;
  const weight=clamp(f.weight??.5);
  const allyEdge=f.impactStyle==='familiar'&&form==='slash';
  const low=(f.height??1)-(f.impactBaseY||0)<.86&&!f.targetBoss;
  const blade=form==='slash'||form==='cleave'||form==='counter';
  const scale=(.86+.16*weight+(big?.12:0)+.20*clamp((f.targetScale||1)-1)+(f.targetBoss?.10:0))*
    (hurt?.81:detail?1:.82)*(allyEdge?.77:1)*(low&&blade?.84:1);
  const look=engraving[f.look]||f.look?.split('+')[0];
  const infused=engraving[look]||look||f.impactElement;
  const hue=hurt?'hurt':allyEdge?'familiar':f.weapon==='sword'&&f.charge===3&&f.combo===4?'bell':
    (form==='slash'||form==='cleave'||form==='pierce'||form==='force')&&pigments[infused]?infused:form;
  const [hot,edge,deep]=pigments[hue]||pigments.force;
  const alpha=contrast*(reduced?.73:1)*(1-clamp((age-.39)/.61)**1.28);
  const t=reduced?.30:age;
  const rich=detail&&!reduced;
  const {at,origin,angle}=plane(sb,f,scale);
  const dir=f.direction||((f.combo||1)%2?1:-1);
  const rim=paint(edge,alpha),ink=paint(deep,alpha),white=paint(hot,alpha);
  const stroke=(path,widths,color)=>sb.ribbon(path,widths.map(w=>scale*w),color,'groundStroke');
  const sprite=(p,w,name,color,a=0,h=1)=>sb.billboard(...p,w*scale,name,color,a,h);
  return {at,origin,angle,stroke,sprite,form,dir,t,alpha,edge,deep,ink,rim,white,big,rich,hurt};
}

// The leading point crosses the body first. The groove remains as a dark
// hairline between two unequal edges, then closes up from the entry side.
function cut(c){
  const {at,origin,angle,stroke,sprite,form,dir,t,ink,rim,white,rich,hurt}=c;
  const heavy=form==='cleave',counter=form==='counter';
  // Keep alternate strikes oblique even when looking straight down a lane.
  const turn=heavy?-1.18+.18*Math.sin(angle):counter?-.85:angle+dir*.77;
  const edge=rotate(at,turn);
  const half=heavy?1.20:counter?.86:1.06;
  const head=.14+.94*ease(t/.34),tail=-1+1.94*clamp((t-.35)/.67)**1.7;
  const bend=heavy?.048:.135*dir,sw=heavy?.32:.228;
  const width=sw*(1-.75*clamp((t-.28)/.72));
  const point=(x,d)=>edge(x*half,bend*(x*x-.08)+d);
  const mid=tail+(head-tail)*.55;
  if(!rich){
    const path=[point(tail,0),point(mid,0),point(head,0)];
    stroke(path,[.008,width*1.5,.006],ink);
    stroke(path,[.006,width*.83,.004],[rim,white,rim]);
    sprite(point(mid,.115),.85,'lens',rim,turn,.26);
    return;
  }
  const groove=(off,w,cols)=>{
    const u=tail+(head-tail)*.31,v=tail+(head-tail)*.72;
    stroke([point(tail,0),point(u,off*.91),point(v,off),point(head,0)],
      [.004,w*.81,w,.003],cols);
  };
  groove(0,width*1.39,ink);
  groove(-width*.31,width*.47,[rim,white,white,rim]);
  groove(width*.37,width*.26,[ink,rim,white,white]);
  const gap=width*.78+.11*t;
  stroke([point(tail+.03,gap),point(mid,gap*.81),point(head-.12,gap*.72)],[.003,.076,.008],[ink,rim,white]);
  const travel=rotate(origin,turn);
  const cast=ease(t/.73);
  // Separate edge fragments keep flying after the target moves.
  for(let i=0;i<(hurt?2:heavy?6:4);i++){
    const side=i%2?-1:1,dx=(.19+.25*i)*cast-.4+.12*i;
    const dy=side*(.12+(.42+.19*Math.sin(i*6.8))*cast);
    const chip=travel(dx*1.19,dy*1.24);chip[1]-=(heavy?.65:.32)*t*t;
    sprite(chip,(heavy?.30:.228)*(1-.50*t),heavy&&i%2?'debris':'shard',
      i%3?rim:white,turn-HALF_PI+side*(.67-.36*cast),1.46);
  }
  if(!hurt){
    const tip=point(head-.07,0);
    sprite(tip,.48*(1-t),'spark4',white,turn,1.24);
    if(heavy&&!c.big){
      // Two small fractures branch off the far end of a heavy strike.
      for(const side of [-1,1]){
        const chip=[point(.20,0),point(.46,.21*side),point(.65,.44*side)];
        stroke(chip,[.072,.10,.003],[ink,rim,white]);
      }
    }else if(counter||c.big){
      const cross=rotate(at,turn+(heavy?1.10:1.44));
      stroke([cross(-.84,.07),cross(-.09,0),cross(.78,.035)],[.006,.21,.01],ink);
      stroke([cross(-.86,.07),cross(.06,0),cross(.81,.035)],[.003,.11,.005],[rim,white,rim]);
    }
  }
}

// A short, flexing shaft, fletching and a pin-sized chip at the entry point.
// The shaft ends at the skin. Only chips pass to the far side.
function pierce(c){
  const {at,origin,angle,stroke,sprite,t,white,rim,ink,rich,hurt}=c;
  const snap=ease(t/.29),slide=-.18*(1-snap),shaft=rotate(at,angle);
  const wobble=Math.sin(22*t)*(1-t)**3*.092;
  const tip=shaft(slide-.12,0),nock=slide-(hurt?.75:.94)+.11*snap;
  const spine=[shaft(nock,wobble),shaft((nock+slide)*.5,-wobble*.38),tip];
  stroke(spine,[.09,.11,.082],ink);
  stroke(spine,[.042,.052,.036],[rim,white,rim]);
  sprite(tip,.30,'dot',ink);
  if(!rich)return;
  for(const sign of [-1,1]){
    stroke([shaft(nock-.03,wobble+sign*.135),shaft(nock+.13,wobble+sign*.066),shaft(nock+.26,wobble*.4)],
      [.012,.088,.008],[white,rim,rim]);
  }
  sprite(tip,.36,'spark4',white,angle);
  const scatter=rotate(origin,angle);
  for(let i=0;i<4;i++){
    const side=i%2?-1:1,d=ease(t/.90)*(.43+.096*i);
    const p=scatter((i<2?.79:-.25)*d-.1,d*(i<2?.45:.68)*side);
    p[1]-=.17*t*t;
    sprite(p,.18*(1-.48*t),'shard',i%3?rim:white,angle+side*(i<2?1.94:.41),1.68);
  }
  if(c.big)sprite(tip,.29+.29*snap,'ring',rim,angle,1.35);
}

function summon(c){
  const {at,origin,angle,stroke,sprite,t,white,rim,ink,rich,form}=c;
  const rake=form==='familiar',push=ease(t/.79);
  if(rake){
    // Three staggered talon marks converge on the same point.
    const claw=rotate(at,angle-.82);
    for(const k of (rich?[-1,0,1]:[-1,1])){
      const y=k*.18,length=.65-.14*Math.abs(k),lead=length*(.28+.79*ease((t-.036*k)/.30));
      const path=[claw(-length+.4*t,y+.17),claw(k*.078,y),claw(lead,y*.70-.04)];
      if(rich)stroke(path,[.009,.196,.012],ink);
      stroke(path,[.006,.093,.004],[rim,white,rim]);
    }
  }else{
    // A pair of curved green wisps bursts out of a split seed.
    const loop=rotate(at,angle+.86*push);
    for(const sign of [-1,1]){
      const p=loop(sign*(.14+.44*push),0);
      sprite(p,1.04,'crescent',ink,angle+sign*HALF_PI+push*.86,.79);
      sprite(p,.88,'crescent',rim,angle+sign*HALF_PI+push*.86,.76);
    }
    sprite(at(0,0),.45*(1-t*.6),'shard',white,angle,1.85);
  }
  if(!rich)return;
  for(let i=0;i<4;i++){
    const a=angle+i*2.4+.88*push,d=.24+(.46+.10*i)*push;
    const p=origin(Math.cos(a)*d,Math.sin(a)*d+.12*t);
    sprite(p,(.24-.14*t),rake?'feather':'petal',i%2?rim:white,a-.84,1.34);
  }
}

// A blast starts at the body and breaks open. The front outruns the core,
// then both recede while the individual tongues, shards or bolts separate.
function detonate(c){
  const {at,origin,angle,stroke,sprite,form,t,white,rim,ink,rich,hurt,alpha,deep,edge}=c;
  const fire=form==='fire',ice=form==='frost',water=form==='water',arc=form==='shock';
  const force=form==='force',flat=force?.62:water?.84:.91;
  const p=ease(t/.72),lift=fire?.33*t:0;
  const n=rich&&!hurt?6:3;
  const radius=.18+(force?.75:arc?1.18:1.04)*p;
  const push=clamp((t-.06)/.78),expand=.42+1.45*p;
  const center=at(0,lift);
  // Pressure front. The far rim opens to reveal the target underneath it.
  if(rich){
    const opacity=alpha*(1-.83*push);
    sprite(center,expand*1.34,'shock',paint(deep,opacity*(fire?.38:.65)),0,flat);
    sprite(center,expand*1.28,fire?'burst':'ring',paint(edge,opacity*.81),0,flat);
  }
  if(fire){
    // Overlapping hot pockets break apart and darken from the outside in.
    // Fire rises after expansion, while expelled embers fall independently.
    const count=rich&&!hurt?5:3,heat=1-clamp((t-.15)/.64);
    for(let i=0;i<count;i++){
      const a=i*TAU/count+.29+angle*.2+.18*Math.sin(i*1.91);
      const x=Math.cos(a),y=Math.sin(a);
      const d=(.10+.43*p+.24*t)*(1+.23*Math.sin(17*i));
      const pocket=origin(x*d,.74*y*d+(1+.39*Math.sin(i*8.1))*t*t*1.12);
      const size=(.44+.92*p)*(1+.18*Math.sin(i*7.6))*(1-.49*push);
      if(rich){
        sprite(pocket,size*1.32,'smoke',paint(hurt?'#581430':'#671824',alpha*.96),a);
        sprite(pocket,size,'smoke',paint(edge,alpha,.78+.58*heat),a-.7);
      }
      const tilt=-x*(1.15-.90*t)+.26*Math.sin(4*i+3*t);
      sprite(pocket,size*(.46+.39*heat),'flame',paint(hurt?'#ff8261':'#ffb237',alpha,.44+.86*heat),tilt,1.28);
    }
  }else if(arc){
    const forks=rich&&!hurt?3:2;
    for(let i=0;i<forks;i++){
      const a=angle+i*TAU/forks-.36;
      const arm=rotate(origin,a);
      const path=[arm(.2*push,0),arm(radius*.68,.26),arm(radius*.83,-.14),arm(radius*1.39,.25)];
      if(rich&&!hurt)stroke(path,[.14,.21,.17,.012],ink);
      if(rich)stroke(path,[.074,.12,.078,.005],[rim,white,white,rim]);
      else stroke([path[0],path[1],path[3]],[.07,.11,.006],white);
    }
  }else{
    for(let i=0;i<n;i++){
      const a=i*TAU/n+angle*.31+.21*Math.sin(i*12.34+1.42);
      const x=Math.cos(a),y=Math.sin(a),distance=radius*(.77+.15*Math.cos(i*2.38));
      const size=1+.22*Math.cos(i*1.76);
      const drop=(ice||force||water)?.49*t*t:0;
      const point=origin(x*distance,y*distance*flat+lift-drop);
      if(ice){
        const w=.42*size*(1-.60*t);
        if(rich)sprite(point,w*1.24,'shard',ink,a-HALF_PI,2.2);
        sprite(point,w,'shard',i%2?rim:white,a-HALF_PI,2.41);
      }else if(water){
        sprite(point,.39*size*(1-t*.4),'drop',i%2?rim:white,a-HALF_PI,1.26);
        if(rich)sprite(origin(x*distance*1.64,y*distance*1.49-drop),.13,'dot',white);
      }else if(force){
        point[1]+=.75*t-1.14*t*t;
        sprite(point,.31*size,'debris',i%2?ink:rim,a+t*4);
        if(rich)sprite(point,.21*size,'debris',i%2?rim:white,a+t*4);
      }else{
        sprite(point,.30*size*(1-t*.65),'shard',i%2?rim:white,a-HALF_PI,3.4);
        if(rich)sprite(origin(x*distance*1.56,y*distance*1.48),.21,'spark4',white,a);
      }
    }
  }
  const core=(.50+.45*ease(t/.21))*(1-clamp((t-.09)/.55));
  if(core>0){
    if(rich&&!fire)sprite(center,core*1.35,'smoke',paint(deep,.70*alpha),angle);
    sprite(center,core*1.08,force?'debris':fire?'smoke':'dot',fire?white:rim,angle);
    sprite(center,core*.78,arc?'spark6':fire?'sun':ice?'snow':force?'burst':'spark4',white,angle+p*.31);
  }
  if(!rich||hurt)return;
  // Beyond the hot front, fragments arc away from the original blast.
  for(let i=0;i<4;i++){
    const a=angle+i*2.4+.41,d=(.91+.11*i)*p+.14;
    const x=Math.cos(a)*d,y=Math.sin(a)*d*flat;
    const v=origin(x,y+lift);v[1]-=t*t*(fire?.1:.43);
    if(fire){
      const back=origin(x*.63,y*.63+lift);back[1]-=t*t*.035;
      stroke([back,v],[.012,.074],[ink,rim]);
    }
    sprite(v,(fire?.31:.23)-.11*t,fire?'flame':water?'drop':'shard',i%2?white:rim,a-HALF_PI,1.57);
  }
}
function accents(c,f){
  const {at,angle,stroke,sprite,form,t,alpha,rich}=c;
  if(!rich)return;
  if(f.guarded){
    const guard=rotate(at,angle),d=.34+.34*ease(t);
    const path=[guard(-.12,-d),guard(-.38,0),guard(-.12,d)];
    stroke(path,[.03,.24,.03],paint('#0a1931',alpha));
    stroke(path,[.01,.12,.01],paint('#b2f9ff',alpha));
  }
  if(!f.critical)return;
  const small=form==='pierce';
  const offset=(small?.26:.57)+ease(t)*(small?.16:.37);
  for(const dir of [-1,1]){
    const p=at(dir*offset,.085*dir);
    sprite(p,small?.17:.23,'shard',paint('#ffb531',alpha),0,1.45);
    sprite(p,small?.14:.26,'spark4',paint('#fff9c9',alpha),.11);
  }
}
function renderContact(c,f){
  switch(c.form){
    case 'slash':case 'cleave':case 'counter':cut(c);break;
    case 'pierce':pierce(c);break;
    case 'familiar':case 'spirit':summon(c);break;
    default:detonate(c);
  }
  if(!c.hurt)accents(c,f);
}
export function drawMonsterImpact(sb,hit,detail,contrast=1,reduced=false){
  if(hit.progress>=.79)return;
  const form=hit.impactForm||(hit.weapon==='greatsword'&&hit.impactStyle==='slash'?'cleave':hit.impactStyle||'force');
  // Multi-hit skills use the same tick flag as lingering status effects.
  // Keep each arrow, rotating blade and chain bolt visible at low cost.
  const repeated=hit.tick&&(form==='slash'||form==='cleave'||form==='pierce'||form==='shock');
  if(hit.periodicHit||hit.tick&&!repeated){
    if(!reduced){
      const {at}=plane(sb,hit,1),p=clamp(hit.progress/.79);
      sb.billboard(...at(0,.20*p),.42*(1-p),form==='fire'?'flame':'mote',
        light((pigments[form]||pigments.force)[1],.65*contrast*(1-p)));
    }
    return;
  }
  renderContact(contact(sb,hit,form,detail&&!repeated,contrast,reduced,hit.allyHit),hit);
}

// The red notch stays on the incoming side even if the hero turns away.
// Hostile shots, slashes and spells use the same silhouettes as outgoing hits.
export function drawHeroImpact(sb,hit,reduced=false,detail=true){
  if(hit.progress>=.94)return;
  const form=hit.impactForm||(hit.projectile?'pierce':'force');
  const c=contact(sb,hit,form,detail,1,reduced,true);
  const source=rotate(c.at,c.angle+Math.PI),d=.24+.29*ease(c.t);
  const notch=[source(.35,-d),source(.55,-.06),source(.55,.06),source(.35,d)];
  c.stroke(notch,[.03,.26,.26,.03],c.ink);
  c.stroke(notch,[.008,.15,.15,.008],[c.rim,c.white,c.white,c.rim]);
  renderContact(c,hit);
}

// Broken halves of a guard meet at the expiration of the real opening.
// Use a fixed emblem when motion is reduced, without dropping its timing.
function brokenGuard(sb,e,s,left,reduced){
  const u=clamp(left/1.65),split=reduced?.6:Math.min(1,u*4);
  const snap=reduced?0:clamp((u-.79)/.21)**2;
  const edge=light('#9effed',.95),face=light('#ffe6a5',.94);
  const ink=packColor(.021,.10,.16,.90);
  const scale=Math.min(1.44,s);
  const center=[e.x,1.12*s+(e.y||0),e.z].map((v,i)=>v+sb.forward[i]*Math.min(1.23,s*.66));
  const point=(x,y)=>center.map((v,i)=>v+scale*(sb.right[i]*x+sb.up[i]*y));
  for(const sign of [-1,1]){
    const gap=.08*split+.12*snap;
    const path=[point(sign*(.11+gap),.43),point(sign*(.37+gap),.31),
      point(sign*(.30+gap),-.025),point(sign*gap,-.22)];
    sb.ribbon(path,[.076,.194,.148,.041],ink,'groundStroke');
    sb.ribbon(path,[.034,.101,.079,.021],[face,edge,edge,face],'trail');
    if(snap>0)sb.billboard(...point(sign*(.55+gap),.36+snap*.22),.20*snap,'shard',face,-sign*.61);
  }
  sb.billboard(...point(0,.10),scale*.27,'shard',face,-.28,1.55);
}

// Status that stays on a foe: burning flames, chill frost, a frozen ice
// shell and crackling lightning. Drawn every frame as light.
export function drawEnemyStatus(sb,actors,time,clock,inView,reduced=false){
  for(const e of actors){
    if(e.ally||e.role==='hero'||!(e.hp>0)||inView&&!inView(e.x,e.z,2))continue;
    const s=(e.modelScale||1)*(e.boss?1.3:1),low=e.role==='shade'||e.role==='wisp',h=(low?.7:1.1)*s;
    if(e.poiseBreakUntil>time)brokenGuard(sb,e,s,e.poiseBreakUntil-time,reduced);
    const burning=e.kitBurn?.until>time||e.scorchedUntil>time;
    const frozen=e.frozenUntil>time?Math.min(1,(e.frozenUntil-time)*2.5):0;
    const chilled=!frozen&&e.chill>0;
    const shocked=e.shockedUntil>time?(e.shockedUntil-time)/.7:0;
    if(reduced){
      // Keep the status legible without a flickering shell or strobe.
      if(burning)sb.billboard(e.x,h*.72,e.z,.74*s,'flame',light('#ffae60',.82));
      if(chilled||frozen)sb.billboard(e.x,h*.9,e.z,(frozen?.94:.61)*s,'snow',light('#ceefff',.78));
      if(shocked>0)sb.billboard(e.x,h*1.1,e.z,.58*s,'spark4',light('#dec2ff',.83));
      continue;
    }
    if(burning){
      for(let i=0;i<3;i++){
        const k=clock*7+i*2.1+e.id,lift=((clock*1.6+i/3)%1);
        const x=e.x+Math.sin(i*2.1+e.id)*.22*s,z=e.z+Math.cos(i*2.1+e.id)*.22*s;
        sb.billboard(x,h*(.35+lift*.9),z,(.42-.25*lift)*s,'flame',light('#ffb04a',1.2*(1-lift)),Math.sin(k)*.2);
      }
      sb.billboard(e.x,h*.6,e.z,1.3*s,'glow',light('#ff6a2c',.35+.1*Math.sin(clock*13+e.id)));
    }
    if(chilled){
      sb.decal(e.x,.12,e.z,1.2*s,'ring',light('#9fe6ff',.35),clock*.5);
      for(let i=0;i<2;i++){
        const lift=(clock*.8+i*.5+e.id*.13)%1;
        sb.billboard(e.x+Math.sin(i*3+clock)*.3*s,h*(.3+lift),e.z+Math.cos(i*3+clock)*.3*s,.12,'spark4',light('#e6f8ff',1-lift),clock*2);
      }
    }
    if(frozen){
      // An ice shell: tall crystal spikes and a cold glow around the body.
      const glint=.75+.25*Math.sin(clock*3+e.id);
      sb.billboard(e.x,h*.65,e.z,1.9*s,'glow',light('#9fe6ff',.55*frozen));
      sb.decal(e.x,.13,e.z,1.8*s,'hex',light('#bfeaff',.6*frozen),e.id);
      for(let i=0;i<7;i++){
        const a=i/7*Math.PI*2+e.id,r=.34*s,tilt=.35+.25*((i*37)%5)/5;
        const x=e.x+Math.sin(a)*r,z=e.z+Math.cos(a)*r;
        sb.axial(x,.1,z,Math.sin(a)*tilt,1,Math.cos(a)*tilt,(.7+.5*((i*13)%3)/3)*h,.24*s,'ray',
          light('#f4fcff',1.1*frozen*glint),light('#7cc8ee',.5*frozen));
      }
      sb.billboard(e.x+.15*s,h*1.05,e.z,.35,'spark8',light('#ffffff',1.2*frozen*(Math.sin(clock*5+e.id)>.6?1:.2)),clock);
    }
    if(shocked>0){
      for(let i=0;i<2;i++){
        const seed=Math.floor(clock*18)+i*7+e.id,a=seed*2.399,b=a+1.8+Math.sin(seed)*.8;
        const p=(ang,y)=>[e.x+Math.sin(ang)*.35*s,y,e.z+Math.cos(ang)*.35*s];
        sb.ribbon([p(a,h*.4),[e.x+Math.sin(seed)*.1,h*(.7+.2*Math.sin(seed*3)),e.z+Math.cos(seed)*.1],p(b,h*1.1)],.07,
          [light('#ffffff',1.4*shocked),light('#d9c2ff',1.2*shocked),light('#bc9cff',.6*shocked)],'trail');
      }
    }
  }
}
