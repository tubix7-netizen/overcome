import {strikeSignature,smallSignature} from './strike-art.js';
import {clamp} from './fx-shape.js';
import {impactOffset} from './enemy-motion.js';
import {hexColor,packColor} from './sprite-batch.js';

// Lit edge, local colour and the dark edge against bright ground.
// These are painted *after* bloom so a spell can't bleach the cut away.
const pigments={
  slash:['#fffad6','#ffad32','#321428'],cleave:['#fff6c1','#ff721f','#391222'],
  sun:['#fffde0','#ffbb4a','#542339'],needle:['#fffbe4','#ff834f','#481931'],
  stone:['#ffffff','#8deaff','#172657'],
  pierce:['#effffd','#52f6dd','#082333'],force:['#fff1c5','#eca662','#361f27'],
  fire:['#fff6ad','#ff6914','#a52219'],frost:['#f0ffff','#57ceff','#153577'],
  shock:['#fff6ff','#bb7bff','#3d196e'],water:['#e6ffff','#3ce1ff','#06428a'],
  spirit:['#eaffbd','#63f1ac','#073446'],familiar:['#fffccc','#62efae','#073531'],
  counter:['#ffffff','#7affed','#153856'],light:['#ffffea','#ffce45','#8c4818'],
  bell:['#f7ffff','#37ebff','#0f387c'],hurt:['#fff0b6','#ff5939','#4b0e24'],
  wind:['#f2fff9','#8fe0c4','#12323c'],steam:['#ffffff','#98efff','#194a63'],
  plasma:['#fff1fc','#ff6ac8','#6b1854'],
  moon:['#f6fcff','#a4baff','#222768'],earth:['#ffe9b4','#e29956','#441e21'],
  poison:['#efffa5','#afed4a','#2c4322'],soul:['#fff3fc','#ffa7db','#602253'],
  frog:['#f4ffc1','#99e871','#163b2a'],fly:['#ffffbb','#d2e271','#3d3018']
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

// Share the contact between the depth-tested light and the mark above bloom.
// Keep the impact on the same part of the moving body. Detached fragments
// and a ricochet's change of course stay where the collision took place.
export function impactPoint(f,reduced=false,initial=false){
  if(f.arrowMode==='bank'&&Number.isFinite(f.shotX)&&Number.isFinite(f.shotZ)){
    return {x:f.shotX,y:f.shotY??f.height??.98,z:f.shotZ};
  }
  let x=f.x,y=f.height??.98,z=f.z;
  if(Number.isFinite(f.edgeX)&&Number.isFinite(f.edgeZ)){
    x=f.edgeX;z=f.edgeZ;
  }else if(f.arrowMode&&Number.isFinite(f.shotY)){
    const sin=Math.sin(f.angle),cos=Math.cos(f.angle);
    const cross=Math.max(-.24,Math.min(.24,(f.shotX-f.x)*cos-(f.shotZ-f.z)*sin));
    x+=cross*cos;z-=cross*sin;
    y+=Math.max(-.17,Math.min(.21,f.shotY-y));
  }
  const owner=f.impactOwner;
  if(initial||!owner)return {x,y,z};
  const pose=!reduced&&!f.heroHit&&!f.allyHit&&f.side==='hero'?impactOffset(owner):null;
  return {x:x+(owner.x-f.x)+(pose?.x||0),z:z+(owner.z-f.z)+(pose?.z||0),
    y:y+(owner.y||0)-(f.impactBaseY||0)+(pose?.y||0)};
}
function plane(sb,f,scale,reduced=false){
  const r=sb.right,u=sb.up,v=sb.forward;
  function heading(a,rise=0){
    const x=Math.sin(a),z=Math.cos(a);
    return Math.atan2(x*u[0]+z*u[2]+rise*u[1],x*r[0]+z*r[2]+rise*r[1]);
  }
  const angle=heading(f.angle||0);
  const exit=f.arrowMode==='bank'?heading(f.exitAngle):angle;
  let tangent,crossing,cutSpan;
  if(Number.isFinite(f.edgeAngle)){
    // The sword moves across the ray from the hand, not along that ray.
    const d=f.direction||((f.combo||1)%2?1:-1);
    const rise=f.finisher&&f.combo===3?-1.26:f.charge===3?-.10:-d*(f.weapon==='greatsword'?.27:.38);
    tangent=heading(f.edgeAngle+d*HALF_PI,rise);
    // Begin at the point of first contact. Project the body behind it
    // onto the cutting axis so a tip graze only opens a short nick.
    if(Number.isFinite(f.edgeX)&&Number.isFinite(f.edgeZ)){
      const x=f.x-f.edgeX,z=f.z-f.edgeZ;
      const dx=x*r[0]+z*r[2],dy=x*u[0]+z*u[2];
      const along=dx*Math.cos(tangent)+dy*Math.sin(tangent);
      const across=dy*Math.cos(tangent)-dx*Math.sin(tangent);
      const radius=f.impactOwner?.hurtRadius||Math.hypot(x,z);
      const rim=Math.max(.23,Math.min(f.targetBoss?1.02:.61,radius*1.14));
      const half=Math.sqrt(Math.max(.01,rim*rim-across*across));
      cutSpan={length:Math.max(.20,Math.min(rim*2,along+half))/scale,
        bend:Math.max(-.15,Math.min(.15,across*.38))/scale};
    }
  }
  if(f.arrowMode==='through'&&Number.isFinite(f.edgeX)&&Number.isFinite(f.edgeZ)){
    // The chord shortens for grazing hits. Speed is in world units, while
    // the visible tunnel is foreshortened by the camera.
    const x=Math.sin(f.angle),z=Math.cos(f.angle);
    const chord=Math.max(.12,2*((f.x-f.edgeX)*x+(f.z-f.edgeZ)*z));
    const span=chord*Math.hypot(x*r[0]+z*r[2],x*u[0]+z*u[2])/scale;
    crossing={chord,span};
  }
  const depth=Math.min(2.25,(f.targetBoss?1.24:f.heroHit?.98:.93)*Math.max(1,f.targetScale||1));
  function anchor({x,y,z}){
    x+=depth*v[0];y+=depth*v[1];z+=depth*v[2];
    return (dx,dy)=>[x+scale*(dx*r[0]+dy*u[0]),y+scale*(dx*r[1]+dy*u[1]),z+scale*(dx*r[2]+dy*u[2])];
  }
  const origin=anchor(impactPoint(f,false,true));
  const at=f.impactOwner?anchor(impactPoint(f,reduced)):origin;
  return {angle,exit,tangent,crossing,cutSpan,at,origin};
}
function rotate(at,a){
  const c=Math.cos(a),s=Math.sin(a);
  return (x,y)=>at(x*c-y*s,y*c+x*s);
}
const hitForm=hit=>hit.impactForm||(hit.weapon==='greatsword'&&hit.impactStyle==='slash'?'cleave':hit.impactStyle||'force');
function impactPalette(f,form,hurt){
  const allyEdge=f.impactStyle==='familiar'&&form==='slash';
  const look=engraving[f.look]||f.look?.split('+')[0];
  const infused=engraving[look]||look||f.impactElement;
  // A summoned creature's coordinated volley is light, even for a frog
  // whose normal attack is a splash. Its attack type takes precedence.
  const variant=form==='light'?'light':f.impactVariant==='spirit'?'soul':f.impactVariant;
  const hue=hurt?'hurt':pigments[variant]?variant:allyEdge?'familiar':f.weapon==='sword'&&f.charge===3&&f.combo===4?'bell':
    (form==='slash'||form==='cleave'||form==='pierce'||form==='force')&&pigments[infused]?infused:
    form==='pierce'&&pigments[f.arrowStyle]?f.arrowStyle:form;
  return pigments[hue]||pigments.force;
}
export const impactColors=hit=>impactPalette(hit,hitForm(hit),hit.allyHit);
export const impactTint=hit=>impactPalette(hit,hitForm(hit),hit.allyHit)[1];

// Only the first contact of a channelled skill gets a full silhouette.
const followUp=f=>f.tick&&!f.strikeLead;
function impactPriority(f){
  const age=clamp(f.progress);
  if(f.periodicHit)return -3-age;
  if(followUp(f))return -.64-age;
  // Resolve simultaneous contacts by strength, without letting an old
  // charged critical hide the next swing as the mark closes.
  const strength=(f.critical?.66:0)+(f.finisher?.66:0)+clamp(f.weight)*.34+clamp(f.charge/3)*.55;
  // A close volley or a simultaneous star burst must not hide the
  // change of trajectory at its origin. Release priority after the exit.
  const exit=f.arrowMode==='through'||f.arrowMode==='bank';
  return 1+Math.min(1.25,strength)+(exit?1.11*clamp(1-age/.38):0)-age*3.75;
}

// Reserve the richest marks for the newest contacts. Paint them last,
// above fading marks and status damage, even when they arrived late.
export function contactRank(f){
  if(followUp(f)||f.periodicHit)return -4+impactPriority(f);
  return impactPriority(f)+.25*(f.strikeTier||0)+(f.targetBoss?.54:0)+(f.impactStyle==='counter'?.46:f.guarded?.17:0);
}

// Bloom, local illumination and the sharp top layer must all choose the
// same strike. An earlier critical must not obscure a fresh hit on this foe.
export function preferContact(f,prior){
  if(!prior)return true;
  if(!followUp(f)&&!f.periodicHit&&!followUp(prior)&&!prior.periodicHit&&
    Number.isFinite(f.contactAt)&&Number.isFinite(prior.contactAt)){
    if(f.contactAt!==prior.contactAt)return f.contactAt>prior.contactAt;
    const direct=q=>q.sweepId!=null||q.shotId!=null;
    if(direct(f)!==direct(prior))return direct(f);
  }
  return contactRank(f)>=contactRank(prior);
}

function contact(sb,f,form,detail,contrast,reduced,hurt=false){
  const allyEdge=f.impactStyle==='familiar'&&form==='slash';
  const age=clamp(f.progress/(hurt?.94:.79));
  const big=f.finisher||f.charge>=2||f.killed;
  const weight=clamp(f.weight??.5);
  const low=(f.height??1)-(f.impactBaseY||0)<.86&&!f.targetBoss;
  const blade=form==='slash'||form==='cleave'||form==='counter';
  // Keep blade entry, grazing length and arrow exit in world units. Increase
  // the stroke thickness instead. Loose fragments can fly farther apart.
  const boost=!hurt&&!reduced&&!followUp(f);
  const aligned=blade||form==='pierce';
  const spread=!boost||aligned?1:detail?1.32:1.13;
  const thickness=boost?(detail?1.53:1.29):1;
  const chip=!boost?1:!detail?1.19:blade?1.54:aligned?1.70:1.24;
  const scale=spread*(.86+.16*weight+(big?.12:0)+.20*clamp((f.targetScale||1)-1)+(f.targetBoss?.10:0))*
    (hurt?.81:detail?1:.82)*(allyEdge?.77:1)*(low&&blade?.84:1);
  const [hot,edge,deep]=impactPalette(f,form,hurt);
  const alpha=contrast*(reduced?.73:1)*(1-clamp((age-.39)/.61)**1.28);
  const t=reduced?.30:age;
  const rich=detail&&!reduced;
  const {at,origin,angle,exit,tangent,crossing,cutSpan}=plane(sb,f,scale,reduced);
  const dir=f.direction||((f.combo||1)%2?1:-1);
  const rim=paint(edge,alpha),ink=paint(deep,alpha),white=paint(hot,alpha);
  const stroke=(path,widths,color)=>sb.ribbon(path,widths.map(w=>scale*thickness*w),color,'groundStroke');
  const sprite=(p,w,name,color,a=0,h=1)=>sb.billboard(...p,w*scale*chip,name,color,a,h);
  return {at,origin,angle,exit,tangent,crossing,cutSpan,stroke,sprite,form,dir,t,alpha,edge,deep,ink,rim,white,big,rich,hurt,spread,chip,reduced};
}

// Match the descending stroke, rising return and overhead third blow in
// sculpt.js. Mirror the cut when the attacker switches sides of the target.
// Seed only small variations so the same strike stays legible at any FPS.
function cutAxis({angle,form,dir,tangent},f){
  const heavy=form==='cleave',counter=form==='counter';
  const chop=f.finisher&&f.combo===3,round=f.charge===3&&!heavy;
  const jitter=(f.impactSeed??.5)-.5;
  const tilt=chop?-1.39:round?-.26:counter?-.83:
    dir<0?(heavy?.72:.51):heavy?-.97:-.68;
  const slope=tilt+.18*Math.sin(angle)+jitter*.18;
  const turn=tangent??(Math.cos(angle)<0?Math.PI-slope:slope);
  return {heavy,counter,chop,round,jitter,turn};
}

// A single travelling point drives both the pre-bloom reflection and
// the solid nick. Its tail follows through the body on the same arc.
function cutTrace(c,f,axis){
  const {heavy,counter,chop,round,turn}=axis,{at,t,dir,cutSpan}=c;
  const advance=ease(t/(heavy?.40:.30)),edge=rotate(at,turn);
  const half=(heavy?1.17:counter?.86:1.02)+(round?.14:0);
  const head=.06+1.01*advance;
  const tail=-.09-.91*ease(t/.235)+1.97*clamp((t-.34)/.66)**1.65;
  const bend=chop?.025:heavy?.052*dir:round?.24:.14*dir;
  if(!cutSpan)return {advance,head,tail,point:(x,d)=>edge(x*half,bend*(x*x-.08)+d)};
  const span=cutSpan.length+(heavy?.14:.055);
  const start=-.066+span*.75*clamp((t-.29)/.71)**1.4;
  const stop=.055+span*advance;
  const point=(x,d)=>{
    const p=clamp(x/span);
    return edge(x,d+4*p*(1-p)*(cutSpan.bend-bend*.36));
  };
  return {advance,head:stop,tail:start,point};
}

// Cast a short coloured reflection into the glow buffer. Use the same
// camera plane, recoil and weapon angle as the crisp mark drawn on top.
export function drawImpactLight(sb,f,detail,nearby){
  const form=hitForm(f),c=contact(sb,f,form,detail,1,false);
  const {at,sprite,angle,exit,edge,big}=c;
  const size=(big?1.13:1)*(detail?1+.078*(f.strikeTier||0):1);
  const blade=form==='slash'||form==='cleave'||form==='counter';
  const arrow=form==='pierce';
  // Let the glow follow the cut through recovery, especially at low FPS.
  const t=clamp(f.progress/(blade?.78:.66));
  const fall=blade?1-ease(clamp((t-.28)/.72)**1.98):(1-t)**(arrow?1.12:1.45);
  const center=at(0,0);
  let power=fall*(big?1.18:1)*(detail?1.16:.78);
  if(power<.01)return;
  // Group only lights that overlap in this actual camera projection.
  // The first (highest priority) strike keeps its full highlight.
  if(nearby){
    const [x,y,z]=center;
    const project=v=>x*v[0]+y*v[1]+z*v[2];
    const u=project(sb.right),v=project(sb.up);
    let overlap=0;
    for(const p of nearby){
      const d2=(p.u-u)**2+(p.v-v)**2;
      overlap+=p.energy*clamp(1-d2/4)**2;
    }
    nearby.push({u,v,energy:power});
    power/=(1+1.85*overlap);
  }
  const flash=1-ease(c.t/.41);
  sprite(center,(arrow?1.07:blade?1.73:2.46)*size*(1+.27*t),'glow',
    light(edge,power*(arrow?.37:blade?.49:.66)*(.70+.30*flash)));
  if(blade){
    const axis=cutAxis(c,f),{turn,heavy}=axis;
    const {head,tail,point}=cutTrace(c,f,axis);
    const reach=c.cutSpan ? .67+1.35*(head-tail) : (heavy?3.14:2.42)*(.40+.60*ease(t/.36));
    sprite(point((head+tail)/2,0),reach,'lens',light(edge,(.68+.44*flash)*power),turn,heavy?.43:.35);
    sprite(point(head,0),.88*size,'spark4',light(edge,1.43*power),turn,.82);
  }else if(arrow){
    const entry=f.arrowMode==='rain'?-HALF_PI+.22*((f.impactSeed??.5)-.5):angle;
    sprite(center,1.02,'streak',light(edge,(.62+.54*flash)*power),entry,.33);
    if(f.arrowMode==='through'||f.arrowMode==='bank'){
      const crossing=c.crossing;
      const travel=f.progress*(f.duration||.27)*(f.shotSpeed||22);
      const fly=crossing?ease((travel-crossing.chord)/.90):ease((t-.05)/.37);
      const p=rotate(c.origin,exit)(crossing?.span??(.12+.66*fly),0);
      if(fly>0)sprite(p,1.10,'spark4',light(edge,1.89*power*fly),exit,.79);
    }
  }else{
    sprite(center,(.53+1.71*ease(t/.92))*size,'shock',light(edge,.75*power),angle);
    if(detail)sprite(center,1.31*size,'spark4',light(edge,(.57+.68*flash)*power),angle+.27);
  }
}

function cut(c,f={}){
  const {at,origin,stroke,sprite,dir,t,ink,rim,white,rich,hurt}=c;
  const axis=cutAxis(c,f),{heavy,counter,chop,round,jitter,turn}=axis;
  const {advance,head,tail,point}=cutTrace(c,f,axis);
  const fitted=!!c.cutSpan;
  // On contact the bevel opens briefly. Its lit lips meet again as the
  // mark closes from the entry side, leaving the dark groove a beat longer.
  const bite=clamp((t-.32)/.66),open=1-bite;
  const width=(heavy?.29:.19)*(f.critical?1.13:1)*(.7+.3*advance)*(1-.8*bite)*
    (fitted?Math.min(.9,.52+c.cutSpan.length*.22):1);
  const glint=clamp(1-(t-.18)/.57);
  const hot=paint(c.edge,c.alpha*(.36+.64*glint),1+.28*glint);
  const mid=tail+(head-tail)*.55;
  if(!rich){
    const path=[point(tail,0),point(mid,0),point(head,0)];
    stroke(path,[.008,width*1.5,.006],ink);
    stroke(path,[.006,width*.83,.004],[rim,white,rim]);
    sprite(point(head,0),fitted?.43:.72,'lens',white,turn,.31);
    return;
  }
  const groove=(off,w,cols)=>{
    const u=tail+(head-tail)*.31,v=tail+(head-tail)*.72;
    stroke([point(tail,0),point(u,off*.91),point(v,off),point(head,0)],
      [.004,w*.81,w,.003],cols);
  };
  groove(0,width*1.55,ink);
  groove(-width*.32*open,width*.54*open,[hot,hot,glint>.28?white:hot,hot]);
  groove(width*.37*open,width*.31*open,[ink,hot,hot,glint>.28?white:hot]);

  // Sparks are ejected from the struck position, not dragged along with
  // recoil. Light strokes throw needles. A heavy impact tumbles larger chips.
  const travel=rotate(origin,turn);
  const cast=ease(t/(heavy?.97:.79));
  for(let i=0;i<(hurt?2:4);i++){
    const side=i%2?-1:1,debris=heavy&&i%2;
    const lag=.019*i;
    const s=ease((t-lag)/(heavy?.9:.76));
    const vx=(.74+.21*i+.28*jitter*side)*(heavy?1.14:1)*(fitted?.79:1);
    const vy=side*(.98+.39*Math.sin(i*4.1+jitter*3))*(fitted?.64:1);
    const chip=travel(vx*s,vy*s);
    chip[1]+=(.81+.16*i)*t-(heavy?1.62:1.42)*t*t;
    const spin=debris?cast*(3+jitter):Math.atan2(vy,vx)-HALF_PI;
    sprite(chip,(debris?.32:.21)*(1-.59*t)*(fitted?.79:1),debris?'debris':'shard',
      i%3?rim:white,turn+spin,debris?1.13:3.6-2.6*t);
    if(i<2&&!hurt&&t>lag){
      const foot=travel(vx*s*.36,vy*s*.36);
      stroke([foot,chip],[.006,.136*glint],[hot,white]);
    }
  }
  if(hurt)return;
  sprite(point(head-.05,0),(.26+.37*glint)*(1-t),'spark4',white,turn,1.28);
  if(counter||round){
    // A late crossing glint marks a parry or the returning spinning edge.
    const cross=rotate(at,turn+(counter?1.60:1.14));
    const span=(counter?.91:.68)*ease((t-.04)/.34)*open;
    if(span>0){
      const path=[cross(-span,.06),cross(0,0),cross(span,.04)];
      stroke(path,[.006,.22,.01],ink);
      stroke(path,[.003,.12,.005],[rim,white,rim]);
    }
  }else if(heavy||chop){
    // Fractures open at the exit *after* the edge passes through the body.
    const split=ease((t-.09)/.35)*open;
    if(split>0)for(const side of [-1,1]){
      const x=fitted?head*(side===1?.68:.44):side===1?.27:.04;
      const branch=[point(x,0),point(x+.25*split,.19*side*split),
        point(x+.45*split,(.56+.20*jitter*side)*side*split)];
      stroke(branch,[.084,.12,.003],[ink,rim,white]);
    }
  }else{
    // A short lifted shaving curls away from the cutting edge.
    const gap=dir*(width*.73+(fitted?.13:.24)*cast);
    stroke([point(tail,0),point(mid,gap*.84),point(head,gap)],
      [.003,.085*open,.006],[ink,rim,white]);
  }
}

// A penetrating shot has one moving projectile. Show a punched opening
// travelling across the body and an exit fan, never a second stuck shaft.
function passThrough(c,f){
  const {at,origin,angle,stroke,sprite,t,alpha,white,rim,ink,rich}=c;
  const bodyPlane=rotate(at,angle),wakePlane=rotate(origin,angle);
  const {crossing}=c,shift=(crossing?.span??0)*.5;
  const body=(x,y)=>bodyPlane(x+shift,y),wake=(x,y)=>wakePlane(x+shift,y);
  const roll=(f.impactSeed??.5)-.5;
  const needle=f.arrowStyle==='needle';
  const radius=crossing?shift:f.targetBoss?.48:.34;
  // A fast arrow reaches the far side sooner. Sample at simulation time
  // so that the exit waits for hit stop and freezes with the impact.
  const travel=t*(f.duration||.27)*.79*(f.shotSpeed||22);
  const cross=clamp(travel/(crossing?.chord??(2*radius+.12)));
  const burst=clamp((travel-(crossing?.chord??(radius+.09)))/1.65);
  const open=ease(burst);
  // As the arrow clears the far side the opening contracts quickly.
  // Detached splinters continue on their own ballistic trajectories.
  const pinch=1-ease((t-.21)/.75);
  const front=-radius+(crossing?0:.12)+2*radius*cross;
  const tip=body(front,0),end=body(-radius-.35*pinch,0);
  const mid=body((front-radius)*.5,0);
  const strokeWidth=(needle?.31:.245)*(.48+.52*pinch);
  stroke([end,mid,tip],[.006,strokeWidth,.052],ink);
  stroke([end,mid,tip],[.004,strokeWidth*.52,.022],[rim,white,rim]);
  const edge=body(-radius+(crossing?0:.04),0);
  sprite(edge,.47*pinch,'spark4',white,angle,.87+cross*.59);
  if(!rich){
    sprite(body(front+.12*open,0),.58,'lens',rim,angle,.30);
    return;
  }
  // Two lips spring apart and shrink. They remain attached to the
  // target, while the splinters beyond its far edge keep moving.
  for(const sign of [-1,1]){
    const gap=sign*(.055+.16*Math.sin(Math.PI*t))*(1+sign*roll*.56);
    stroke([body(-radius-.05,0),body(crossing?(front-radius)*.46:front*.46,gap),tip],
      [.008,.094*pinch,.012],[rim,white,rim]);
    const spur=body(-radius-.13-.21*cross,sign*(.10+.29*cross));
    stroke([edge,spur],[.11*pinch,.003],[white,rim]);
  }
  if(!burst)return;
  const d=radius+.10*open;
  const rush=(needle?1.79:1.44)*open;
  const mouth=wake(d,0);
  const peel=.84*rush*clamp((t-.20)/.56);
  const path=[wake(d-.17+peel,0),wake(d+.22*rush+.70*peel,0),wake(d+rush,0)];
  stroke(path,[.005,.215*pinch,.002],ink);
  stroke(path,[.004,.116*pinch,.002],[rim,white,rim]);
  sprite(mouth,.65+.39*open,'ring',paint(c.edge,alpha*(1-.57*burst)),angle+HALF_PI,.32);
  sprite(mouth,.54*(1-.64*burst),'spark4',white,angle,1.34);
  for(let i=0;i<(needle?7:5);i++){
    const side=i%2?-1:1;
    const spread=side*(.25+.23*(i%3))+.21*roll;
    const k=(1-.091*i)*ease((burst-.026*i)/.95);
    const x=d+k*(1.14+.32*Math.sin(9*i+roll))+.38*t;
    const y=spread*(.08+k)+t*(.49+.24*Math.cos(i+roll))-.92*t*t;
    const chip=wake(x,y);
    if(i<2)stroke([wake(d+.04,0),wake((x+d)*.5,y*.52),chip],
      [.015*pinch,.116*pinch,.003],[white,rim,rim]);
    sprite(chip,(.23-.014*i)*(1-.36*burst),'shard',i%3?rim:white,
      angle-HALF_PI+Math.atan(spread)+side*burst*.61,1.72);
  }
}

// A rebound folds at a fixed pivot on the flight path. The outgoing
// tangent may point back toward the shooter or across the incoming one.
function bankContact(c,f){
  const {origin,angle,exit,stroke,sprite,t,white,rim,ink,rich}=c;
  const before=rotate(origin,angle),after=rotate(origin,exit);
  const p=origin(0,0),out=.13+.98*ease(t/.39);
  const tail=before(-.98+.82*t,0),lead=after(out,0);
  for(const end of [tail,lead]){
    stroke([p,end],[.27*(1-.72*t),.004],ink);
    stroke([p,end],[.132*(1-.72*t),.002],[white,rim]);
  }
  sprite(p,.65*(1-.5*t),'spark4',white,exit+.62,1.38);
  if(!rich)return;
  const turn=Math.atan2(Math.sin(exit-angle),Math.cos(exit-angle));
  const normal=angle+turn*.5-(turn<0?-1:1)*HALF_PI;
  const scatter=rotate(origin,normal);
  for(let i=0;i<5;i++){
    const a=(i-2)*.54+.32*((f.impactSeed??.5)-.5),d=(.14+.58*ease(t))*(i%2?.74:1.18);
    const chip=scatter(Math.cos(a)*d,Math.sin(a)*d);
    sprite(chip,.21*(1-.38*t),'shard',i%2?rim:white,normal+a-HALF_PI+t,1.54);
  }
  sprite(p,.35+.46*ease(t/.55),'ring',rim,normal,.57);
}

// Only a stopped shot leaves a flexing shaft attached to the target.
function pierce(c,f){
  if(!c.hurt&&f.arrowMode==='through')return passThrough(c,f);
  if(!c.hurt&&f.arrowMode==='bank')return bankContact(c,f);
  if(f.arrowMode==='rain')c.angle=-HALF_PI+.22*((f.impactSeed??.5)-.5);
  const {at,origin,angle,stroke,sprite,t,white,rim,ink,rich,hurt}=c;
  const jitter=(f.impactSeed??.5)-.5;
  if(f.arrowMode==='burst'){
    // A feather bursting or a snare closing has no incoming shaft.
    for(const sign of [-1,1]){
      const a=rotate(at,angle+sign*.71);
      const path=[a(-.34,0),a(0,.085),a(.19+.38*ease(t),0)];
      stroke(path,[.01,.18,.002],[ink,white,rim]);
    }
    sprite(at(0,0),.35,'spark4',white,angle);
    return;
  }
  const precise=f.arrowMode==='stick'&&Number.isFinite(f.edgeX);
  const snap=ease(t/.29),slide=precise?.10*snap:-.18*(1-snap),shaft=rotate(at,angle);
  const wobble=Math.sin((22+5*jitter)*t)*(1-t)**3*(.128+.06*jitter);
  const tip=shaft(slide-(precise?0:.12),0),nock=slide-(hurt?.75:.94)+.11*snap;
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
    const side=i%2?-1:1,d=ease(t/.90)*(.43+.096*i+.14*side*jitter);
    const p=scatter((i<2?.79:-.25)*d-.1,d*(i<2?.45:.68)*side);
    p[1]-=.17*t*t;
    sprite(p,.18*(1-.48*t),'shard',i%3?rim:white,angle+side*(i<2?1.94:.41),1.68);
  }
  if(c.big)sprite(tip,.29+.29*snap,'ring',rim,angle,1.35);
}

// Contract towards the impact for two frames, then eject debris along the
// incoming direction. The same clock drives both sides of the collision.
function release(t){
  return .14*(1-ease(t/.11))+ease((t-.11)/.42);
}
function summon(c,f){
  const {at,origin,angle,stroke,sprite,t,white,rim,ink,rich,form,hurt}=c;
  const rake=form==='familiar',push=release(t),turn=(f?.impactSeed??.5)-.5;
  const drift=rotate(origin,angle);
  if(rake){
    const claw=rotate(at,angle-.82+.48*turn);
    for(const k of (rich?[-1,0,1]:[-1,1])){
      const snap=ease((t-.045*(k+1))/.29);
      const y=k*.23,length=.79-.13*Math.abs(k),lead=length*(.06+1.14*snap);
      const path=[claw(-length+.54*t,y+.26),claw(k*.08,y),claw(lead,y*.52-.14)];
      if(rich)stroke(path,[.018,.23,.009],ink);
      stroke(path,[.006,.128,.004],[rim,white,rim]);
    }
  }else{
    // Two opposing crescents close on the body and open into a spiral.
    const a=angle+1.08*push+turn;
    const loop=rotate(at,a);
    for(const sign of [-1,1]){
      const r=sign*(.02+.59*push);
      const pos=loop(r,sign*.12*push),w=(.72+.5*push)*(1-.38*t);
      sprite(pos,w*1.23,'crescent',ink,a-sign*HALF_PI,.89);
      sprite(pos,w,'crescent',rim,a-sign*HALF_PI,.86);
    }
    sprite(at(0,0),.56*(1-t*.82),'shard',white,a,1.67);
  }
  if(!rich)return;
  for(let i=0;i<(hurt?3:4);i++){
    const u=clamp((t-.045*i)/.83),a=i*2.4+1.23*ease(u)+turn,d=.07+(.59+.15*i)*push;
    const x=Math.cos(a)*d,y=Math.sin(a)*d;
    const p=drift(.68*push+x,y);
    if(!rake&&!hurt){
      const trail=drift(.37*push+.45*x+.52*y,.45*y-.52*x);
      stroke([drift(.17*push,0),trail,p],[.008,.135,.018],[ink,rim,white]);
    }
    sprite(p,(.33-.15*t),rake?'feather':'petal',i%2?rim:white,angle+a-.84,1.42);
  }
}

// Pressure shears the hot core into three coals. Sample their ballistic
// paths at earlier times to bend the tails as gravity pulls them down.
function embers(c,phase){
  const {origin,sprite,stroke,angle,t,rim,white,ink}=c;
  for(let i=0;i<3;i++){
    const a=angle+[0,.94,-1.26][i]+.26*Math.sin(phase+4*i);
    const x=Math.cos(a),y=Math.sin(a)*.77;
    const speed=1.34+.25*Math.cos(phase+2*i);
    function point(age){
      const flight=speed*(.06+age*(2.57-1.21*age));
      return origin(x*flight,y*flight+1.42*age-1.98*age*age);
    }
    const age=clamp(t-.06-i*.04);
    const head=point(age),tail=point(Math.max(0,age-.19)),neck=point(Math.max(0,age-.09));
    const v=speed*(2.57-2.42*age);
    const tangent=Math.atan2(y*v+1.42-3.96*age,x*v)+HALF_PI;
    stroke([tail,neck,head],[.01,.158,.084],[ink,rim,white]);
    sprite(head,.38-.16*t,'flame',rim,tangent,1.67);
    sprite(head,.19-.083*t,'debris',white,a+5*t);
  }
}

// The bolt follows a single channel, breaks around the target and then
// jumps forward. Secondary forks originate on that channel, never at its hub.
function discharge(c,phase,radius){
  const {origin,angle,stroke,t,white,rim,ink,rich,hurt}=c;
  const line=rotate(origin,angle),sway=.17*Math.sin(phase);
  const pull=ease((t-.27)/.62);
  const start=line(-.78+.83*pull,.22+sway);
  const elbow=line(.35*radius,-.21+sway);
  const kink=line(.62*radius,.24+.17*Math.cos(phase));
  const tip=line(1.22*radius,.18*Math.sin(phase+1.6));
  if(!rich){
    stroke([start,elbow,kink,tip],[.01,.13,.115,.01],[rim,white,white,rim]);
    return;
  }
  const path=[start,line(-.41+.43*pull,-.14),line(-.19+.31*pull,.12),elbow,kink,tip];
  if(!hurt)stroke(path,[.01,.24,.19,.25,.19,.02],ink);
  stroke(path,[.01,.11,.096,.15,.104,.004],[rim,white,rim,white,white,rim]);
  if(hurt||t<=.09)return;
  for(const side of [-1,1]){
    const branch=side>0?kink:elbow,p=ease((t-.09)/.36);
    const x=side>0?.62:.35,y=side*(.22+.71*p);
    const corner=line((x+.29)*radius,y*.79);
    const end=line((x+.68)*radius,y);
    // A shorter lower fork makes room for the glow, corona and spark
    // while keeping the original per-hit geometry budget.
    if(side<0){
      const arc=[branch,corner,end];
      stroke(arc,[.05,.15,.004],ink);
      stroke(arc,[.03,.08,.003],[rim,white,rim]);
    }else{
      const arc=[branch,corner,line((x+.13)*radius,y*.88),end];
      stroke(arc,[.05,.15,.13,.004],ink);
      stroke(arc,[.03,.08,.073,.003],[rim,white,white,rim]);
    }
  }
}

function fracture(c,phase,radius){
  const {origin,angle,sprite,stroke,t,white,rim,ink,rich,hurt}=c;
  const n=rich&&!hurt?6:3;
  for(let i=0;i<n;i++){
    // The three longest splinters travel with the blow. Short flakes
    // break backwards a beat later. Gravity acts down in camera space.
    const main=!(i%2),a=angle+[.18,2.87,-.92,-2.1,1.28,.65][i]+.28*Math.sin(phase+i*2);
    const x=Math.cos(a),y=Math.sin(a);
    const fall=clamp((t-(main?.14:.21))/.79);
    const r=(main?radius:.16+.74*ease((t-.16)/.49))*(1+.22*Math.cos(phase+2*i));
    const d=r+(main?.52:.32)*fall;
    const point=origin(x*d,y*d*.87+.44*fall-1.14*fall*fall);
    const spin=a-HALF_PI+fall*(main?.87:-3.42);
    const w=(main?.66:.39)*(1-.43*t);
    if(rich){
      if(main&&!hurt){
        const trail=origin(x*(d*.65),y*d*.55+.22*fall-.39*fall*fall);
        stroke([trail,point],[.01,.15],[ink,rim]);
        sprite(origin(x*d-y*.31,y*d*.81+x*.32-1.12*fall*fall),.27,'shard',white,a-fall*4,1.5);
      }
      sprite(point,w*1.26,'shard',ink,spin,1.78);
    }
    sprite(point,w,'shard',main?rim:white,spin,1.69);
    if(rich&&main&&!hurt)sprite(point,w*.55,'shard',white,spin,1.74);
  }
}

// A blast starts at the body and breaks open. The front outruns the core,
// then both recede while the individual tongues, shards or bolts separate.
function detonate(c,f){
  const phase=(f?.impactSeed??.5)*TAU;
  const {at,origin,angle,stroke,sprite,form,t,white,rim,ink,rich,hurt,alpha,deep,edge}=c;
  const fire=form==='fire',ice=form==='frost',water=form==='water',arc=form==='shock';
  const force=form==='force',flat=force?.62:water?.84:.91;
  const p=release(t),lift=fire?.36*t:0;
  const n=rich&&!hurt?6:3;
  const radius=.18+(force?.75:arc?1.18:1.04)*p;
  const push=clamp((t-.08)/.70),expand=.35+1.73*p;
  const center=at(0,lift);
  // Pressure front. The far rim opens to reveal the target underneath it.
  if(rich){
    const opacity=alpha*(1-.83*push);
    const front=rotate(origin,angle)(.29*p,0);
    sprite(front,expand*1.38,'shock',paint(deep,opacity*.77),angle,flat);
    sprite(front,expand*1.17,'crescent',paint(edge,opacity*.74),angle-HALF_PI,flat);
  }
  if(fire){
    // Overlapping hot pockets break apart and darken from the outside in.
    // Fire rises after expansion, while expelled embers fall independently.
    const count=rich&&!hurt?4:3,heat=1-clamp((t-.15)/.64);
    for(let i=0;i<count;i++){
      const a=angle+[.18,-.72,2.68,1.19][i]+.35*Math.sin(i*1.91+phase);
      const x=Math.cos(a),y=Math.sin(a);
      const plume=release(t-.026*i);
      const d=(.053+.79*plume+.19*t)*(1+.24*Math.sin(17*i+phase));
      const pocket=origin(x*d,.66*y*d+(1+.39*Math.sin(i*8.1+phase))*t*t*1.34);
      const size=(.35+.99*plume)*(1+.22*Math.sin(i*7.6+phase))*(1-.46*push);
      if(rich){
        sprite(pocket,size*1.32,'smoke',paint(hurt?'#581430':'#671824',alpha*.96),a);
        sprite(pocket,size,'smoke',paint(edge,alpha,.78+.58*heat),a-.7);
      }
      const tilt=Math.atan2(-x,y)*(1-.86*t)+.24*Math.sin(4*i+3*t+phase);
      sprite(pocket,size*(.56+.39*heat),'flame',paint(hurt?'#ff8261':'#ff9a26',alpha,.42+.65*heat),tilt,1.08+.27*Math.sin(i+phase));
    }
    if(rich&&!hurt)embers(c,phase);
  }else if(arc){
    discharge(c,phase,radius);
  }else if(ice){
    fracture(c,phase,radius);
  }else{
    for(let i=0;i<n;i++){
      const a=angle+(i%2?-1:1)*(.22+.42*i)+.23*Math.sin(i*12.34+1.42+phase);
      const x=Math.cos(a),y=Math.sin(a),distance=radius*(.77+.15*Math.cos(i*2.38));
      const size=1+.22*Math.cos(i*1.76);
      const drop=(force||water)?.49*t*t:0;
      const point=origin(x*distance,y*distance*flat+lift-drop);
      if(water){
        const tail=origin(x*distance*.56,y*distance*flat*.56-drop*.31);
        if(rich&&i%2===0)stroke([tail,point],[.028,.159],[ink,rim]);
        sprite(point,.39*size*(1-t*.4),'drop',i%2?rim:white,a+HALF_PI,1.26);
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
  const core=(.36+.44*ease(t/.11))*(1-clamp((t-.11)/.28));
  if(core>0){
    // The burst supplies the dark rim on outgoing bolts in the same quad budget.
    if(rich&&!fire&&(!arc||hurt))sprite(center,core*1.35,'smoke',paint(deep,.70*alpha),angle);
    sprite(center,core*1.08,force?'debris':fire?'smoke':'dot',fire?white:rim,angle);
    sprite(center,core*.78,arc?'spark6':fire?'sun':ice?'snow':force?'burst':'spark4',white,angle+p*.31);
  }
  if(!rich||hurt||fire||arc||ice)return;
  for(let i=0;i<4;i++){
    const a=angle+i*2.4+.41+phase*.24,d=(.91+.11*i)*p+.14;
    const v=origin(Math.cos(a)*d,Math.sin(a)*d*flat-.43*t*t);
    sprite(v,.23-.11*t,water?'drop':'shard',i%2?white:rim,a+HALF_PI,1.57);
  }
}
// Keep the action's original form for recoil. Spell variants distinguish
// two cuts, two bursts or two spirits whose combat roles are quite different.
function spellMark(c,f){
  const {origin,at,angle,stroke,sprite,ink,rim,white,t,rich}=c;
  const variant=f.impactVariant,phase=(f.impactSeed??.5)*TAU,p=ease(t/.75);
  if(variant==='host'&&c.form==='slash'){
    // The host thrusts from its own position. Pinch a short diamond at
    // the point, then let the pressure arc spring off the leading edge.
    const line=rotate(at,angle),wake=rotate(origin,angle);
    const thrust=ease(t/.36),tip=.04+.42*thrust,open=1-.74*t;
    const trail=[line(-1.2+.89*p,0),line(tip-.42,0),line(tip,0)];
    stroke(trail,[.005,.32*open,.012],ink);
    stroke(trail,[.003,.16*open,.007],[rim,white,rim]);
    const barb=.19*open;
    for(const side of [-1,1]){
      stroke([line(tip-.34,barb*side),line(tip,0)],[.075,.013],[rim,white]);
    }
    if(rich){
      sprite(line(tip,0),.52*open,'spark4',white,angle,1.28);
      for(const side of [-1,1]){
        const a=side*(.6+.26*Math.sin(phase+side));
        const end=wake(tip+.39*p,Math.sin(a)*p);
        stroke([wake(tip-.16,0),end],[.10*open,.008],[white,rim]);
        sprite(end,.18*open,'shard',white,a+angle-HALF_PI,1.73);
      }
    }
    return true;
  }
  if(variant==='earth'){
    // Lift three slabs from below the target. The outer pieces separate
    // after the middle one erupts, then roll back down into the dust.
    sprite(origin(0,-.42),.65+1.43*p,'shock',rim,0,.28);
    for(const side of [-1,0,1]){
      const u=clamp((t-(side?.075:0))/.91);
      const x=side*(.18+.61*ease(u))+.13*Math.sin(phase)*u;
      const y=-.31+(.75+.2*Math.cos(phase+side))*(side?1.03:1.47)*ease(u/.55)-1.29*u*u;
      const a=-side*(.49+u*u*2.9)+.13*Math.sin(phase);
      const w=(side?.49:.68)*(1-.47*u),tip=origin(x,y);
      if(rich){
        sprite(origin(x*.68,-.29),w*1.59,'smoke',ink,a);
        sprite(tip,w*1.34,'debris',ink,a,1.63);
        sprite(origin(x*1.4+.2*Math.cos(phase),y-.24),.18,'debris',white,-a*2);
      }
      sprite(tip,w,'debris',side?rim:white,a,1.59);
    }
  }else if(variant==='poison'){
    // Air pockets surface and collapse in sequence, leaving hollow rims.
    for(let i=0;i<(rich?5:3);i++){
      const u=clamp((t-.043*i)/.78),a=i*2.4+phase;
      const x=Math.sin(a)*(.19+.64*ease(u))+.11*Math.sin(a+6*u);
      const y=-.21+.31*Math.cos(a)+u*(.66+.14*i);
      const w=.23+.26*ease(u/.4)+.12*Math.cos(a),pos=origin(x,y);
      if(rich){
        sprite(pos,w*1.39,'ring',ink);
        sprite(origin(x-w*.19,y+w*.18),.13*(1-u),'dot',white);
      }
      sprite(pos,w,'ring',rim);
      sprite(pos,w*(1-clamp((u-.21)/.42)),'dot',i%2?ink:white);
    }
  }else if(variant==='moon'||variant==='wind'){
    const moon=variant==='moon',a=angle-HALF_PI+.15*Math.sin(phase);
    for(let i=0;i<2;i++){
      const turn=moon?a+.42*p:a+(i?.5*TAU:0)+1.67*p;
      const arc=rotate(at,turn),pos=arc(0,moon?-.48+.74*p-i*.34:.31-.47*p);
      const w=(moon?2.18-i*.65:1.71)*(1-.42*t);
      if(rich)sprite(pos,w*1.18,'crescent',ink,turn,moon?1:.65);
      sprite(pos,w,'crescent',i?rim:white,turn,moon?1:.65);
      sprite(arc(.37*w,.14),.35*(1-.63*t),moon?'spark4':'feather',rim,turn-1);
      if(rich)sprite(arc(-.40*w,.25),.25,moon?'spark4':'feather',white,turn+.6);
    }
  }else if(variant==='water'||(variant==='frog'&&c.form==='familiar')){
    const frog=variant==='frog',size=frog?.77:1;
    const width=(.50+1.86*p)*size;
    sprite(at(0,-.09),width,'ring',rim,0,frog?.38:.62);
    if(rich)sprite(at(0,-.09),width*.75,'ring',white,0,.39);
    for(let i=0;i<(rich?6:4);i++){
      const side=i%2?1:-1,v=.9+.19*Math.sin(i*2.4+phase);
      const x=size*(side*(.07+.57*p+.68*t)*(v+i*.04)+.43*p*Math.cos(angle));
      const y=size*((1.44-.24*Math.floor(i/2))*v*p-1.69*t*t-.09+.35*p*Math.sin(angle));
      const head=origin(x,y);
      if(rich){
        const neck=origin(.55*x,.65*y+.16+.23*t);
        stroke([origin(.19*x,.12*y),neck,head],[.012,.17*size,.04],[ink,rim,white]);
        sprite(origin(x*1.12,y-.28),.12*size,'dot',white);
      }
      sprite(head,(.36-.16*t)*size,'drop',i%2?white:rim,side*(2.27-1.32*t),1.26);
    }
  }else if(variant==='light'){
    // A narrow contact line stays aligned with the ray. The two halves
    // of the halo turn away from it, leaving the target visible.
    const along=rotate(at,angle),r=.29+.68*p;
    sprite(along(0,0),1.27+r,'lens',rim,angle,.4);
    for(const side of [-1,1]){
      const a=angle+side*(.8+.31*p+.13*Math.sin(phase));
      const pos=along(0,r*.56*side);
      if(rich)sprite(pos,r*1.43,'crescent',ink,angle+(side<0?Math.PI:0));
      sprite(pos,r*1.21,'crescent',rim,angle+(side<0?Math.PI:0));
      sprite(rotate(origin,a)(r,0),.35*(1-.61*t),'spark4',white,a);
      if(rich)sprite(along(-r*.59,.19*side),r,'lens',white,a,.42);
    }
    sprite(at(0,0),.89*(1-.68*t),'spark4',white,angle);
  }else if(variant==='fly'&&c.form==='familiar'){
    const sting=rotate(at,angle+.15*Math.cos(phase));
    const point=sting(.14,0),shaft=[sting(-.86+.51*p,0),sting(-.29+.17*p,0),point];
    stroke(shaft,[.01,.27,.03],ink);
    stroke(shaft,[.01,.15,.01],[rim,white,rim]);
    sprite(point,.27+.31*p,'ring',rim);
    if(rich)for(const side of [-1,1])sprite(sting(-.21,.38*side*p),.19,'drop',white,angle+side*.56,1.4);
  }else return false;
  return true;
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
// A sharp, directional burst at the instant of contact. Its centre rides
// the struck surface. It fades before the thrown fragments hit the floor.
// One quad only for foreground strikes, never on status ticks or allies.
function strikeBurst(c,f){
  const {form,t,at,sprite,alpha,edge,big}=c;
  const peak=f.strikeTier>0?.33:.58;
  if(t>=peak)return;
  const blade=form==='slash'||form==='cleave'||form==='counter';
  const arrow=form==='pierce',heavy=big||f.heavyHit;
  const direction=blade?cutAxis(c,f).turn:
    f.arrowMode==='rain'?-HALF_PI:f.arrowMode==='bank'?c.exit:c.angle;
  const gain=(heavy?1.14:1)*(f.critical?1.12:1);
  const width=(blade?(form==='slash'?1.38:1.56):arrow?(f.arrowMode==='through'?1.45:1.04):1.65)*gain;
  const open=ease(t/.33),fall=1-clamp((t-.11)/(peak-.11))**.83;
  const p=at(0,0),tilt=.13*((f.impactSeed??.5)-.5);
  sprite(p,width*(.71+.46*open),'strikeBurst',paint(edge,alpha*fall,1.09),
    direction+tilt,arrow?.69:blade?.82:.95);
}
function renderContact(c,f){
  if(!c.hurt&&c.rich){
    strikeBurst(c,f);
    if(f.strikeTier>0&&f.strikeKind)strikeSignature(c,f,cutAxis(c,f).turn);
  }else if(!c.hurt&&!c.reduced&&(f.strikeSkill||f.strikeTier>0))smallSignature(c,f);
  if(!c.hurt&&f.impactVariant&&spellMark(c,f)){
    accents(c,f);
    return;
  }
  switch(c.form){
    case 'slash':case 'cleave':case 'counter':cut(c,f);break;
    case 'pierce':pierce(c,f);break;
    case 'familiar':case 'spirit':summon(c,f);break;
    default:detonate(c,f);
  }
  if(!c.hurt)accents(c,f);
}
export function drawMonsterImpact(sb,hit,detail,contrast=1,reduced=false){
  if(hit.progress>=.79)return;
  const form=hitForm(hit);
  // Multi-hit skills use the same tick flag as lingering status effects.
  // Keep each arrow, rotating blade and chain bolt visible at low cost.
  const repeated=followUp(hit)&&(form==='slash'||form==='cleave'||form==='pierce'||form==='shock');
  if(hit.periodicHit||followUp(hit)&&!repeated){
    if(!reduced){
      const {at}=plane(sb,hit,1),p=clamp(hit.progress/.79);
      sb.billboard(...at(0,.20*p),.42*(1-p),form==='fire'?'flame':'mote',
        light((pigments[form]||pigments.force)[1],.65*contrast*(1-p)));
    }
    return;
  }
  renderContact(contact(sb,hit,form,detail&&!repeated,contrast,reduced,hit.allyHit),hit);
}

// A shield buckles toward the hero. A parry sends a gold point back
// along the incoming lane. An evaded attack splits around empty space.
function defend(c,mode){
  const {at,angle,t,stroke,sprite,rich,alpha}=c;
  const side=rotate(at,angle+Math.PI),parry=mode==='parry';
  const edge=paint(parry?'#ffbd39':'#56f4d4',alpha);
  const ink=paint(parry?'#50233c':'#07394c',alpha),tip=paint('#fffdea',alpha);
  if(mode==='evade'){
    const open=ease(t/.68),flow=1.12*open;
    for(const sign of [-1,1]){
      const path=[side(1.12-flow,sign*.14),side(.56-flow,sign*(.29+.26*open)),side(-flow,sign*.19)];
      if(rich)stroke(path,[.01,.22,.01],ink);
      stroke(path,[.006,.105,.006],[edge,tip,edge]);
    }
    return;
  }
  const spread=.28+.45*ease(t/.56);
  const x=.77-.18*Math.sin(Math.PI*clamp(t/.46));
  const guard=[side(x-.26,-spread),side(x,0),side(x-.26,spread)];
  stroke(guard,[.045,.34,.045],ink);
  stroke(guard,[.014,.19,.014],[edge,tip,edge]);
  if(parry){
    const reach=.76*ease((t-.03)/.55);
    for(const sign of [-1,1]){
      const point=[side(x+reach-.29,sign*.25),side(x+reach+.1,0)];
      if(rich)stroke(point,[.07,.22],ink);
      stroke(point,[.018,.12],[edge,tip]);
    }
  }
  if(!rich)return;
  sprite(side(x,0),.56*(1-t),parry?'spark6':'spark4',tip,angle);
  for(const sign of [-1,1]){
    sprite(side(x+.43*t,sign*spread),.21*(1-.61*t),'shard',edge,angle+sign*.62,1.6);
  }
}

// The red notch stays on the incoming side even if the hero turns away.
// Hostile shots, slashes and spells use the same silhouettes as outgoing hits.
export function drawHeroImpact(sb,hit,reduced=false,detail=true){
  if(hit.progress>=.94)return;
  const form=hit.impactForm||(hit.projectile?'pierce':'force');
  const c=contact(sb,hit,form,detail,1,reduced,true);
  if(hit.defense)return defend(c,hit.defense);
  const source=rotate(c.at,c.angle+Math.PI),d=.24+(hit.heavyHit?.52:.29)*ease(c.t);
  const depth=hit.heavyHit?1-.29*ease(c.t/.34):.55;
  const notch=[source(.35,-d),source(depth,-.06),source(depth,.06),source(.35,d)];
  c.stroke(notch,[.03,.26,.26,.03],c.ink);
  c.stroke(notch,[.008,.15,.15,.008],[c.rim,c.white,c.white,c.rim]);
  // Keep damage red while retaining the spell's own luminous edge.
  if(['frost','shock','water','spirit','light'].includes(form)){
    c.edge=pigments[form][1];c.rim=paint(c.edge,c.alpha);
  }
  // Floor spikes have no incoming shaft to embed.
  if(form==='pierce'&&hit.projectile===false)return pierce(c,{...hit,arrowMode:'burst'});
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
