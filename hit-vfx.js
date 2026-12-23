import {clamp,swingRise} from './fx-shape.js';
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
// Screen-plane helpers around the struck point. Fire, splinters and drops only
// need "along the blow" and "up"; blades use the world path of the swing below.
function plane(sb,f,scale,reduced=false){
  const r=sb.right,u=sb.up,v=sb.forward;
  const heading=a=>{const x=Math.sin(a),z=Math.cos(a);return Math.atan2(x*u[0]+z*u[2],x*r[0]+z*r[2])};
  const angle=f.arrowMode==='rain'?-HALF_PI+.22*((f.impactSeed??.5)-.5):heading(f.angle||0);
  const exit=f.arrowMode==='bank'?heading(f.exitAngle):angle;
  const depth=Math.min(2.25,(f.targetBoss?1.24:f.heroHit?.98:.93)*Math.max(1,f.targetScale||1));
  const {x,y,z}=impactPoint(f,reduced);
  const o=[x+depth*v[0],y+depth*v[1],z+depth*v[2]];
  const at=(dx,dy)=>[o[0]+scale*(dx*r[0]+dy*u[0]),o[1]+scale*(dx*r[1]+dy*u[1]),o[2]+scale*(dx*r[2]+dy*u[2])];
  return {angle,exit,at,o};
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

const isBlade=form=>form==='slash'||form==='cleave'||form==='counter';
function contact(sb,f,form,detail,contrast,reduced,hurt=false){
  const age=clamp(f.progress/(hurt?.94:.79)),weight=clamp(f.weight??.5);
  const big=!!(f.finisher||f.heavyHit||f.charge>=2||f.killed),tier=detail&&!reduced&&!hurt?clamp((f.strikeTier||0)/3)*3:0;
  const scale=(.88+.20*weight+(big?.16:0)+(f.critical?.10:0)+.16*clamp((f.targetScale||1)-1)+(f.targetBoss?.24:0)+.11*tier)*
    (hurt?.80:detail?1:.82);
  const [hot,edge,deep]=impactPalette(f,form,hurt);
  const alpha=contrast*(reduced?.73:1)*(1-clamp((age-.42)/.58)**1.2),t=reduced?.30:age;
  const {at,angle,exit,o}=plane(sb,f,scale,reduced);
  const rim=paint(edge,alpha),white=paint(hot,alpha),ink=paint(deep,alpha*.5);
  const stroke=(path,widths,color,sprite='groundStroke')=>sb.ribbon(path,widths.map(w=>scale*w),color,sprite);
  const sprite=(p,w,name,color,a=0,h=1)=>sb.billboard(...p,w*scale,name,color,a,h);
  return {sb,at,angle,exit,o,scale,stroke,sprite,form,t,alpha,edge,rim,white,ink,big,tier,seed:f.impactSeed??.5,
    rich:detail&&!reduced,hurt,reduced};
}

// The very path of the weapon across the body. Its direction is the tangent of
// the swing where it touched, it curves around the one who swings, and it
// falls or rises exactly as the visible blade does.
export function swingFrame(f){
  const a=Number.isFinite(f.edgeAngle)?f.edgeAngle:f.angle||0;
  const d=f.direction||((f.combo||1)%2?1:-1);
  const radius=Math.max(1,f.swing?.radius||2.6);
  return {along:[Math.cos(a)*d,0,-Math.sin(a)*d],out:[Math.sin(a),0,Math.cos(a)],radius,
    slope:swingRise(f)[1]*.30};
}
function cutPath(c,f){
  const {along,out,radius,slope}=swingFrame(f);
  // Centre the stroke on the body, wherever around its edge it first touched.
  let shift=0;
  if(Number.isFinite(f.edgeX)&&Number.isFinite(f.edgeZ)&&!c.hurt)
    shift=Math.max(-.8,Math.min(.8,(f.x-f.edgeX)*along[0]+(f.z-f.edgeZ)*along[2]));
  const half=(c.form==='cleave'?1.10:.94)*c.scale*(c.big?1.12:1);
  return {point:(u,lift=0)=>{
    const s=u*half,bend=s*s/(2*radius),q=s+shift;
    return [c.o[0]+along[0]*q-out[0]*bend,c.o[1]+slope*s+lift,c.o[2]+along[2]*q-out[2]*bend];
  }};
}
// Where the stroke has reached, and where its tail has already closed.
const cutSpan=t=>[-1+2*ease(.10+t/.24),-1+2*clamp((t-.20)/.80)**1.25*.93];
function sweepLine(c,point,w,lift,colors,sprite,steps){
  const [head,tail]=cutSpan(c.t),path=[],widths=[];
  for(let i=0;i<=steps;i++){
    const u=i/steps;
    path.push(point(tail+(head-tail)*u,lift));
    widths.push(i===0||i===steps?.004:w*Math.sin(Math.PI*u**.82)**.8);
  }
  c.stroke(path,widths,colors,sprite);
}
function cut(c,f){
  const {point}=cutPath(c,f),{t,rich}=c,heavy=c.form==='cleave'||c.big;
  const w=(heavy?.30:.21)*(1-.72*t),steps=rich?6:2;
  if(rich)sweepLine(c,point,w*2.3,0,paint(c.edge,.42*c.alpha),'trail',steps);
  sweepLine(c,point,w,0,c.rim,'groundStroke',steps);
  sweepLine(c,point,w*.5,0,c.white,'groundStroke',steps);
  if(c.form==='counter'&&t<.7)c.sprite(point(0),(.5+1.2*ease(t/.6)),'ring',paint(c.edge,c.alpha*(1-t/.7)));
  if(!rich)return;
  // A stronger technique leaves companions beside the first line, never across it.
  for(let i=0;i<Math.floor(c.tier/1.5);i++)
    sweepLine(c,k=>point(k*(.78-.2*i),(i?-1:1)*.24*c.scale),w*.42,0,c.white,'trail',4);
}

// A shot keeps its own line: in one side, out of the other.
function pierce(c,f){
  const {at,angle,exit,t,rim,white,stroke,sprite,rich,hurt}=c;
  const shot=rotate(at,angle),open=ease(t/.26),thin=1-.8*t;
  if(f.arrowMode==='burst'){
    for(const side of [-1,1]){
      const k=rotate(at,angle+side*.8);
      stroke([k(-.1+.3*t,0),k(.24+.4*open,.05*side),k(.35+.6*open,0)],[.01,.12*thin,.004],[rim,white,rim]);
    }
    sprite(at(0,0),.5*(1-t),'spark4',white,angle);return;
  }
  if(f.arrowMode==='bank'){
    const away=rotate(at,exit);
    stroke([shot(-1.1+1.0*t,0),shot(-.05,0)],[.01,.15*thin],[rim,white]);
    stroke([away(0,0),away(.18+1.1*open,0)],[.16*thin,.004],[white,rim]);
    sprite(at(0,0),.7*(1-t),'spark4',white,exit);return;
  }
  const through=f.arrowMode==='through';
  const from=through?-1.0+1.5*clamp((t-.12)/.88):-.82+.42*ease(t/.7),to=through?-.3+1.65*open:.08+.05*open;
  if(rich)stroke([shot(from,0),shot((from+to)/2,0),shot(to,0)],[.01,.34*thin,.01],paint(c.edge,.42*c.alpha),'trail');
  stroke([shot(from,0),shot((from+to)/2,0),shot(to,0)],[.006,.13*thin,through?.006:.05],[rim,white,white]);
  sprite(shot(through?.1:.02,0),(hurt?.5:.62)*(1-t),'spark4',white,angle);
  if(rich&&t<.75)sprite(shot(through?.42*open:0,0),.25+.62*ease(t/.6),'ring',paint(c.edge,c.alpha*(1-t/.75)),angle+HALF_PI,.42);
  if(rich&&c.tier>=1)for(const side of [-1,1])
    stroke([shot(-.15,side*.05),shot(.3+.9*open,side*(.08+.12*c.tier*open))],[.10*thin,.004],[white,rim]);
}

// Loose pieces: each travels on one ballistic path and turns only as it falls.
function pieces(c,n,{sprite,size,reach=.8,cone=TAU,gravity=0,rise=0,spin=0,aspect=1,follow=false,seed=1}){
  const u=ease(c.t/.85);
  for(let i=0;i<n;i++){
    const j=Math.sin((c.seed*7+i)*12.9898*seed)*.5,a=c.angle+((i+.5)/n-.5)*cone+j*.5;
    const d=reach*(.45+.55*Math.abs(Math.cos(i*2.1+c.seed*9)))*u;
    const p=c.at(Math.cos(a)*d,Math.sin(a)*d*.8+rise*c.t*(1+.3*j)-gravity*c.t*c.t);
    c.sprite(p,size*(1+.4*j)*(1-.78*c.t),sprite,i%3?c.rim:c.white,follow?a-HALF_PI:spin?a+spin*c.t*(i%2?-1:1):.35*j,aspect);
  }
}
function wave(c,size,flat,sprite='ring'){
  if(c.t<.8)c.sprite(c.at(0,0),.35+size*ease(c.t/.7),sprite,paint(c.edge,c.alpha*.75*(1-c.t/.8)),0,flat);
}
function curl(c,side,turns,reach,w){
  const path=[],widths=[],n=c.rich?5:2,go=ease(c.t/.6),back=.75*clamp((c.t-.25)/.75);
  for(let i=0;i<=n;i++){
    const u=back+(go-back)*i/n,a=c.angle+side*(HALF_PI+turns*u)+c.seed,d=reach*(.18+.82*u);
    path.push(c.at(Math.cos(a)*d,Math.sin(a)*d*.75+.3*c.t));widths.push(i===0||i===n?.006:w*(1-.6*c.t));
  }
  c.stroke(path,widths,c.rich?[c.rim,c.rim,c.white,c.white,c.rim,c.rim]:[c.rim,c.white,c.rim]);
}
function bolts(c){
  // Lightning clings to the body and jumps to a new path three times.
  const step=c.reduced?0:Math.floor(c.t*5),n=c.rich?2+Math.floor(c.tier/2):1;
  for(let i=0;i<n;i++){
    const seed=c.seed*31+i*5+step*3,a=c.angle+(i-.5)*1.9+Math.sin(seed)*.4,k=rotate(c.at,a),pts=[];
    const m=c.rich?5:2;
    for(let j=0;j<=m;j++)pts.push(k(-.45+1.25*j/m,j===0||j===m?0:Math.sin(seed+j*2.7)*.24));
    const line=w=>pts.map((_,j)=>j===m?.004:w*(1-.7*c.t));
    c.stroke(pts,line(.17),c.rim);c.stroke(pts,line(.075),c.white);
  }
}
function claws(c){
  const k=rotate(c.at,c.angle-.9);
  for(const row of c.rich?[-1,0,1]:[0]){
    const open=ease((c.t-.05*(row+1))/.26),shut=clamp((c.t-.3)/.7);
    const path=[k(-.75+1.0*shut,row*.24+.12),k(-.75+.75*(open+shut),row*.24-.05),k(-.75+1.5*open,row*.24+.10)];
    c.stroke(path,[.006,.19*(1-.6*c.t),.006],c.rim);c.stroke(path,[.004,.09*(1-.6*c.t),.004],c.white);
  }
}
const looks={
  force(c){wave(c,1.35,1);pieces(c,c.rich?5+c.tier:3,{sprite:'streak',size:.42,reach:1.05,cone:2.3,follow:false,spin:.001,aspect:.24})},
  fire(c){pieces(c,c.rich?5+c.tier:3,{sprite:'flame',size:.62,reach:.55,cone:4.4,rise:.95,aspect:1.35});
    if(c.rich)pieces(c,4,{sprite:'mote',size:.20,reach:1.1,cone:3,rise:1.3,gravity:.6,seed:2})},
  frost(c){pieces(c,c.rich?6+c.tier:3,{sprite:'shard',size:.42,reach:.92,cone:5.2,gravity:.45,follow:true,aspect:1.9});
    c.sprite(c.at(0,0),.95*(1-.6*c.t),'snow',c.white,c.seed)},
  shock(c){bolts(c)},
  water(c){wave(c,1.25,.45);pieces(c,c.rich?6+c.tier:3,{sprite:'drop',size:.27,reach:.85,cone:4,rise:1.7,gravity:2.2,aspect:1.25})},
  light(c){const up=.35+1.1*ease(c.t/.4);
    c.stroke([c.at(0,-.35*up),c.at(0,.2*up),c.at(0,up)],[.006,.24*(1-.8*c.t),.006],[c.rim,c.white,c.rim]);
    wave(c,1.0,.4);if(c.rich)pieces(c,4+c.tier,{sprite:'mote',size:.24,reach:.7,rise:1.1})},
  spirit(c){for(const side of [-1,1])curl(c,side,2.6,.95,.15);
    if(c.rich)pieces(c,3+c.tier,{sprite:'petal',size:.26,reach:.85,rise:.6,spin:2})},
  familiar(c){claws(c);if(c.rich&&c.tier)pieces(c,2+c.tier,{sprite:'feather',size:.27,reach:.9,rise:.4,spin:2})},
  earth(c){wave(c,1.2,.4,'shock');pieces(c,c.rich?6+c.tier:3,{sprite:'debris',size:.30,reach:.75,cone:4,rise:1.8,gravity:2.4,spin:3})},
  poison(c){pieces(c,c.rich?6+c.tier:3,{sprite:'bubble',size:.40,reach:.65,rise:.85})},
  moon(c){c.sprite(c.at(0,.05),1.25+.35*ease(c.t/.5),'crescent',c.white,c.angle-HALF_PI+.5*c.t);
    if(c.rich)pieces(c,3+c.tier,{sprite:'spark4',size:.25,reach:.9})},
  wind(c){for(const side of [-1,1])curl(c,side,4.2,1.1,.11);if(c.rich)pieces(c,2+c.tier,{sprite:'feather',size:.24,reach:1,spin:3})},
  soul(c){curl(c,1,3.4,1,.13);pieces(c,c.rich?5+c.tier:2,{sprite:'petal',size:.30,reach:.8,rise:.9,spin:2})},
  frog(c){wave(c,1.0,.38);pieces(c,c.rich?4+c.tier:2,{sprite:'drop',size:.24,reach:.7,cone:2.4,rise:1.2,gravity:1.9,aspect:1.2})},
  fly(c){const k=rotate(c.at,c.angle),in1=ease(c.t/.3);
    c.stroke([k(-.8+.5*c.t,0),k(-.3,0),k(.15*in1,0)],[.006,.13*(1-.7*c.t),.01],[c.rim,c.white,c.white]);
    if(c.rich)pieces(c,3+c.tier,{sprite:'mote',size:.18,reach:.6,cone:2})},
  host(c){const k=rotate(c.at,c.angle),go=ease(c.t/.3);
    c.stroke([k(-1+1.1*c.t,0),k(-.1+.2*go,0),k(-.4+1.4*go,0)],[.006,.24*(1-.75*c.t),.006],[c.rim,c.white,c.white]);
    if(c.rich)wave(c,.8,.5)}
};
function paintHit(c,f){
  const variant=!c.hurt&&f.impactVariant,look=variant&&looks[variant==='spirit'&&c.form!=='spirit'?'soul':variant];
  if(c.t<.34&&!c.hurt)c.sprite(c.at(0,0),(c.big?.95:.70)*(1-c.t/.34)*(f.critical?1.35:1),f.critical?'spark8':'spark4',c.white,c.angle);
  if(c.rich&&!c.hurt&&f.critical&&c.t<.6)c.sprite(c.at(0,0),.4+1.25*ease(c.t/.5),'ring',paint('#ffcf5a',c.alpha*(1-c.t/.6)));
  if(look)look(c);
  else if(isBlade(c.form))cut(c,f);
  else if(c.form==='pierce')pierce(c,f);
  else (looks[c.form]||looks.force)(c);
  if(!c.hurt&&c.rich&&f.guarded){
    const guard=rotate(c.at,c.angle),d=.34+.34*ease(c.t),path=[guard(-.12,-d),guard(-.38,0),guard(-.12,d)];
    c.stroke(path,[.03,.17,.03],paint('#b2f9ff',c.alpha));
  }
}
export function drawMonsterImpact(sb,hit,detail,contrast=1,reduced=false){
  if(hit.progress>=.79)return;
  const form=hitForm(hit);
  // Multi-hit skills use the same tick flag as lingering status effects.
  // Keep each arrow, rotating blade and chain bolt visible at low cost.
  const repeated=followUp(hit)&&(isBlade(form)||form==='pierce'||form==='shock');
  if(hit.periodicHit||followUp(hit)&&!repeated){
    if(!reduced){
      const {at}=plane(sb,hit,1),p=clamp(hit.progress/.79);
      sb.billboard(...at(0,.20*p),.42*(1-p),form==='fire'?'flame':'mote',
        light((pigments[form]||pigments.force)[1],.65*contrast*(1-p)));
    }
    return;
  }
  paintHit(contact(sb,hit,form,detail&&!repeated,contrast,reduced,hit.allyHit),hit);
}

// The coloured light a blow throws into the glow buffer, on the same path as
// the crisp mark. Crowded hits share one exposure instead of bleaching out.
export function drawImpactLight(sb,f,detail,nearby){
  const form=hitForm(f),c=contact(sb,f,form,detail,1,false),t=c.t;
  let power=(1-t)**1.6*(c.big?1.15:1)*(detail?1:.72);
  if(power<.01)return;
  const center=c.at(0,0);
  if(nearby){
    const [x,y,z]=center,project=v=>x*v[0]+y*v[1]+z*v[2],u=project(sb.right),v=project(sb.up);
    let overlap=0;
    for(const p of nearby)overlap+=p.energy*clamp(1-((p.u-u)**2+(p.v-v)**2)/4)**2;
    nearby.push({u,v,energy:power});
    power/=1+1.85*overlap;
  }
  c.sprite(center,(isBlade(form)?1.7:form==='pierce'?1.2:2.1)*(1+.3*t),'glow',light(c.edge,.62*power));
  if(isBlade(form))sweepLine(c,cutPath(c,f).point,.46*(1-.6*t),0,light(c.edge,1.25*power),'trail',detail?6:2);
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
  paintHit(c,hit);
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
