// Extra silhouettes are drawn in camera space around the actual point of
// contact. They use the same atlas, projection and hit-stop clock as the nick.
// Each motion has a different expansion and a different way of dissipating.
import {clamp,TAU} from './fx-shape.js';

const {cos,sin,PI}=Math,half=PI/2;
const open=t=>1-(1-clamp(t))**3;
const sides=[-1,1];

// A repeated hit or a distant contact only needs the direction of travel.
// Never repeat the full head of a whirlwind, shower or chain on every tick.
export function smallSignature(c,f){
  const {angle,t,at,sprite,rim,white}=c;
  switch(f.strikeKind){
    case 'spin':case 'wind':
      sprite(at(0,0),1.52,'crescent',rim,angle+4.2*t,.72);break;
    case 'rain':
      sprite(at(.08,.61*(1-t)),1.43,'streak',white,-half-.11,.14);break;
    case 'volley':case 'arrowBurst':
      for(const side of sides)sprite(at(0,0),.95,'streak',rim,angle+side*.48,.18);
      break;
    case 'lightning':
      sprite(at(0,.45*(1-t)),1.43,'bolt',white,-half,.44);break;
    case 'whip':case 'thrust':
      sprite(at(0,0),1.34,'lens',white,angle,.28);break;
  }
}

export function strikeSignature(c,f,turn){
  const {angle,t,dir,white,rim,ink}=c;
  const kind=f.strikeKind,tier=Math.min(3,f.strikeTier);
  const strong=tier>=2,ultimate=tier===3;
  const seed=(f.impactSeed??.5)-.5;
  const reach=(.81+.22*tier)*(f.critical?1.06:1);
  const fade=1-clamp((t-.34)/.66);
  const p=open(t/.52),q=open((t-.11)/.70);
  const expansion=.34+.66*p;
  const width=(.84+tier*.18)*(.22+.78*fade);
  // Undo the different sprite/chip multipliers used for the base contact.
  // This gives the same physical length to, e.g., a spear of light from a
  // bow and one from a spell without stretching the arrow's flight path.
  const pos=(x,y)=>c.at(x*reach/c.spread,y*reach/c.spread);
  const axis=a=>{
    const x=cos(a),y=sin(a);
    return (u,v=0)=>pos(x*u-y*v,y*u+x*v);
  };
  const stamp=(point,size,name,color,a=0,h=1)=>
    c.sprite(point,size*reach/(c.spread*c.chip),name,color,a,h);
  // Two tapered edges cut through both bright and dark floors. At full
  // mastery a narrow hot spine races down the centre of the broader stroke.
  function stroke(points,w,lit=true){
    const n=points.length-1;
    const outline=points.map((_,i)=>w*width*(i===0?.12:i===n?.036:1));
    c.stroke(points,outline,ink);
    c.stroke(points,outline.map(x=>x*.69),points.map((_,i)=>i===n||i===1&&lit?white:rim));
    if(ultimate&&lit)c.stroke(points,outline.map(x=>x*.29),white);
  }
  // Smooth tapered trails, for a swinging blade or flexing lash.
  function curve(point,w,n=8){
    const path=[],weights=[],tints=[];
    for(let i=0;i<=n;i++){
      const u=i/n;
      path.push(point(u));
      weights.push(width*w*(.04+.96*sin(PI*u)**.72));
      tints.push(u<.4?rim:white);
    }
    c.stroke(path,weights,ink);
    c.stroke(path,weights.map(x=>x*.71),tints);
    if(ultimate)c.stroke(path,weights.map(x=>x*.21),white);
  }
  const gleam=(point,a=0,size=.57)=>stamp(point,size*(.45+.55*fade),'spark4',white,a);
  function arc(point,diameter,a,ratio,bright=false){
    stamp(point,diameter*1.08,'crescent',ink,a,ratio);
    stamp(point,diameter,'crescent',bright?white:rim,a,ratio);
  }
  function shard(point,a,size,aspect=2.4){
    stamp(point,size*1.32,'shard',ink,a-half,aspect);
    stamp(point,size,'shard',rim,a-half,aspect);
    if(strong)stamp(point,size*.59,'shard',white,a-half,aspect);
  }

  switch(kind){
    case 'slash':case 'cleave':case 'counter':{
      // Separate a curved draw cut, a broad descending edge and the return
      // stroke of a parry. Keep the nick itself glued to the monster.
      const heavy=kind==='cleave',parry=kind==='counter';
      const cut=axis(parry?-turn:turn),bend=(heavy?.23:.55)*dir;
      const head=.12+1.43*p,tail=-1.15+1.14*q;
      curve(u=>cut(tail+(head-tail)*u,bend*((u-.65)**2*3.4-.24)),heavy?.28:.19);
      gleam(cut(head,bend*.22),turn,.72);
      if(heavy){
        for(const side of sides){
          const sign=side===1?1:.78;
          shard(cut(.37+q*sign,side*(.23+.61*p)),turn+side*.8,.26*fade,2.8);
        }
      }
      if(parry||strong){
        const cross=axis(turn+(parry?0:heavy?.15:1.18*dir)),off=heavy?.36:.07;
        stroke([cross(-1.13*expansion,off+.13),cross(.06,off),cross(1.03*expansion,off-.24)],.11,false);
      }
      if(ultimate){
        if(heavy){
          // The wide bevel breaks into two ragged parallel lips.
          for(const side of sides)stroke([cut(-1.62,.66*side),cut(-.33,.49*side),cut(head,.11*side)],.19);
          stamp(cut(.32,-.12*dir),2.82*expansion,'lens',rim,turn,.92);
        }else if(parry){
          for(const s of sides){
            const edge=axis(turn+s*.76);
            stamp(edge(.29),2.8*expansion,'lens',white,turn+s*.76,.37);
            gleam(edge(1.28*expansion),turn,.75);
          }
        }else arc(cut(.38*q,-.16*dir),2.85*expansion,turn+(dir>0?PI:0),.51,false);
      }
      break;
    }
    case 'thrust':case 'pierce':{
      // A thrust opens a diamond. A drilled arrow leaves two sequential
      // pressure cones perpendicular to the direction of penetration.
      const forward=axis(angle),spear=kind==='thrust',x=.17+1.48*p;
      stroke([forward(-1.68*(1-q)),forward(.09),forward(x)],spear?.19:.103);
      if(spear)for(const side of sides){
        stroke([forward(-.71,.07*side),forward(.43*p,.33*side*expansion),forward(x)],.104,false);
      }
      else for(let i=0;i<(strong?2:1);i++){
        const d=i===0?.52:-.52;
        stamp(forward(d*p),(.53+1.07*p)*(i?.72:1),'ring',i?white:rim,angle+half,.29);
      }
      if(strong)gleam(forward(x),angle,1);
      if(ultimate)for(const side of sides)stamp(forward(.72,side*.46*q),2.2,'streak',white,angle+side*.128,.16);
      break;
    }
    case 'wave':case 'moon':case 'echo':{
      const side=axis(angle),moon=kind==='moon',echo=kind==='echo';
      for(let i=0;i<tier+1;i++){
        const u=open((t-.062*i)/.6),r=.65+u*(2.07-.28*i);
        const a=angle+(echo?i*2.4:moon?-.6+.95*u+.43*i:0);
        const center=moon?pos(.52*cos(a),.52*sin(a)):side((echo?.22:.98)*u-i*.39,0);
        arc(center,r,a-half,echo?.63:moon?.90:.59,i===1);
        if(i===0||ultimate)gleam(axis(a)(.78*u,.72*(i%2?1:-1)*u),a,.54);
      }
      break;
    }
    case 'spin':case 'wind':{
      const wind=kind==='wind',count=strong?3:2;
      for(let i=0;i<count;i++){
        const a=angle+TAU*i/count+dir*(wind?3.17:4.35)*open(t);
        const r=(wind?1.16:1.28)*expansion;
        const end=axis(a);
        curve(u=>{
          const b=(1-u)*2.54,d=r*(.5+.54*u);
          return end(d*cos(b),.93*d*sin(b));
        },wind?.166:.214,7);
        stamp(end(r,0),.36,wind?'feather':'shard',i?rim:white,a-.46,wind?1:2.14);
      }
      if(ultimate)arc(pos(0,wind?.56*q:0),2.53*expansion,angle-dir*3*p,.61,true);
      break;
    }
    case 'slam':case 'stone':{
      // Momentum arrives vertically, then fractures fan out along the floor.
      const land=kind==='slam',floor=-.47;
      if(land)stroke([pos(.16,1.73*(1-q)),pos(0,.08),pos(0,floor-.18)],.32);
      for(const side of sides){
        const edge=side*(.27+1.17*p);
        stroke([pos(0,floor),pos(edge*.46,floor-.14),pos(edge*.61,floor+.02),pos(edge,floor-.27)],.119,false);
        const lift=(side>0?1.05:.82)*p-.88*t*t;
        const stone=pos(edge*.56,floor+lift);
        const size=(land?.38:.66)*(.53+.47*p);
        stamp(stone,size*1.29,'debris',ink,side*t*1.6,1.63);
        stamp(stone,size,'debris',rim,side*t*1.6,1.63);
        if(strong)shard(pos(edge,floor+.68*lift),side>0?.72:2.42,.2*fade);
      }
      if(!land||ultimate)shard(pos(0,floor+.89*p-.51*t*t),half,.52*fade,3.38);
      if(ultimate)stamp(pos(0,floor),3.55*expansion,'shock',white,0,.31);
      break;
    }
    case 'whip':{
      // A loop travelling down a lash, snapping at the far end.
      const lash=axis(angle),x=1.39*expansion,bend=.34+.39*fade;
      curve(u=>lash(-1.66+(x+1.66)*u,bend*sin(2.7*PI*(1-u)-2.6*q)*(.49+.64*u)),.18,13);
      gleam(lash(x,.13),angle,1.1);
      if(strong)arc(lash(.14,-.08),2.43*p,angle-2.56*t,.7);
      if(ultimate)for(const side of sides){
        stamp(lash(x-.21,side*.76*q),.71,'feather',white,angle+side,p);
        stamp(lash(.23,.54*side),1.96,'streak',rim,angle-side*.59,.19);
      }
      break;
    }
    case 'volley':case 'rain':case 'arrowBurst':{
      const rain=kind==='rain',burst=kind==='arrowBurst';
      const n=2*tier+1;
      for(let i=0;i<n;i++){
        const v=(i-(n-1)/2)/((n-1)/2);
        const a=rain?-half-.18:burst?angle+TAU*i/n:angle+.77*v;
        const point=axis(a);
        const flight=open((t-.033*((i*3)%5))/.62),d=.26+flight*(1.33-.21*Math.abs(v));
        const h=rain?v*1.14:0;
        const tip=rain?-.64+d*.91:d;
        const length=rain?1.63:burst?.87:1.12;
        const pos=point(tip,h);
        stamp(point(tip-.55*length,h),length*1.48,'streak',rim,a,.22);
        shard(pos,a,.193*fade,2.5);
        if(ultimate&&i%2===0)gleam(pos,a,.54);
      }
      break;
    }
    case 'snare':{
      for(const side of sides){
        const cord=axis(side*(.92-.22*p));
        stroke([cord(-1.14,.33),cord(-.35,.09),cord(.32,-.09),cord(1.14,-.33)],.12);
        for(const j of sides)shard(cord(j*(1.35-.55*p),-j*.36),side*.88,.21);
      }
      if(strong)stamp(pos(0,0),2.24-.82*q,'ring',rim,angle,.91);
      if(ultimate)stamp(pos(0,0),1.54,'hex',white,-t);
      break;
    }
    case 'flame':{
      for(let i=-tier;i<=tier;i++){
        const v=i/tier,lift=open((t-.042*Math.abs(i))/.54);
        const a=-v*.66-.17*sin(i+5*t);
        const x=v*(.31+.64*lift),y=(1.32-.76*Math.abs(v))*lift-.25+.49*t*t;
        const at=pos(x,y),s=(1.1-.32*Math.abs(v))*(1-.64*t);
        stamp(at,s*1.17,'flame',ink,a,1.56);
        stamp(at,s,'flame',i%2?rim:white,a,1.55);
        if(ultimate)stamp(pos(x*1.53,y+.78*q),.22,'comet',rim,half-a,1.7);
      }
      if(strong)arc(pos(0,-.15),2.9*expansion,PI,.55,true);
      if(ultimate)for(const side of sides){
        curve(u=>pos(side*(.27+1.13*sin(PI*u*.78))+.27*sin(u*6+4*t),-.35+u*(2.35*p+.54*t)),.27,7);
        gleam(pos(side*1.03,1.48*p+.54*t),0,.73);
      }
      break;
    }
    case 'lightning':{
      // An upper fork and a lower fork meet at the contact. Fork endpoints
      // stay fixed through hit stop, even when multiple targets conduct.
      for(const side of sides){
        const x=side*(.33+.56*p),y=side*(1.23+.58*p);
        const bolt=[pos(0,0),pos(x*.68,y*.43),pos(-x*.16,y*.36),pos(x,y)];
        stroke(bolt,.164);
        if(strong)stroke([bolt[1],pos(x*1.17,y*.35),pos(x*1.46,y*.72)],.11,false);
        if(ultimate){
          stroke([pos(0,0),pos(-x*1.26,y*.22),pos(-x*1.04,y*.07),pos(-x*1.82,y*.24)],.12);
          gleam(pos(-x*1.82,y*.24),.29,.72);
        }
        if(ultimate)gleam(bolt[3],-.37,.79);
      }
      break;
    }
    case 'frost':{
      for(let i=0;i<6;i++){
        const a=angle+PI*i/3,ray=axis(a),r=(i%2?1.33:1.67)*expansion;
        const end=ray(r);
        shard(ray(r*.62),a,.31*expansion,3.74);
        if(strong)stroke([ray(.63*r,.23),ray(.81*r),ray(.63*r,-.23)],.089,false);
        if(ultimate)gleam(end,a,.58);
      }
      break;
    }
    case 'water':case 'poison':{
      const water=kind==='water',r=(.52+.93*p);
      for(const side of sides){
        arc(pos(side*r*.54,.51*p),1.67*expansion,side*(.43-1.23*p),1.03,side>0);
        for(let i=0;i<tier;i++){
          const x=side*r*(1-.26*i),y=(.74+.4*i)*p-1.18*t*t;
          stamp(pos(x,y),.57-.072*i,water?'drop':'bubble',i%2?white:rim,-side*.73,water?1.31:1);
          if(ultimate)gleam(pos(x,y+.28),0,.43);
        }
      }
      if(strong)stamp(pos(0,-.45),r*2.1,'ring',rim,0,.39);
      break;
    }
    case 'summon':case 'spirit':case 'light':{
      const light=kind==='light',soul=kind==='spirit';
      if(light){
        stamp(pos(0,.35),3.2*expansion,'lens',white,half,.23);
        stamp(pos(0,.35),2.61*expansion,'flare',rim,0,1.28);
      }
      for(const side of sides){
        const a=side*(soul?.48+2.7*p:.47+.38*p);
        for(let i=0;i<tier+1;i++){
          const flap=a+side*.38*i,d=(1.12-.16*i)*expansion;
          const tip=pos(sin(flap)*d,cos(flap)*d+.24*q);
          stamp(tip,.73-i*.073,soul?'wisp':'feather',i%2?white:rim,-flap,1.39);
          if(i===0)gleam(tip,flap);
        }
        if(strong)arc(pos(side*.59*p,.31),1.68*expansion,side*1.16,light?.36:.61);
      }
      if(ultimate)stamp(pos(0,.14),3*expansion,'halo',rim,.6*t,.88);
      if(!light&&!soul)for(const side of sides){
        curve(u=>pos(side*1.62*u*expansion,-.13+1.42*u*u*expansion),.21);
        for(let j=0;j<=tier;j++){
          const x=side*(1.62-j*.22);
          stamp(pos(x*expansion,(1.28-.39*j)*expansion),.88,'lens',j===0?white:rim,side*.79,.53);
        }
      }
      break;
    }
  }
  // The last beat of a mastered strike sends out two gold fragments.
  // Start them late so the primary outline remains readable on small screens.
  if(ultimate&&q>0){
    const a=angle+seed*.75;
    for(const side of sides)gleam(axis(a)(side*(.61+.96*q),side*.59*q),a+q,.82*q);
  }
}
