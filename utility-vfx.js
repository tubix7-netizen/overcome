import {spawn} from './particles.js';
import {packColor,hexColor} from './sprite-batch.js';
import {TAU,clamp,point,splitmix} from './fx-shape.js';

const forms={
  sword:{sprite:'burst',body:'#ff914c',core:'#ffe9bc'},
  frost:{sprite:'snow',body:'#78c9ff',core:'#e9ffff'},
  greatsword:{sprite:'wardPlate',body:'#ffad55',core:'#fff0c4'},
  bow:{sprite:'feather',body:'#71dcca',core:'#e8fff3'},
  scales:{sprite:'hourglass',body:'#b790f4',core:'#f3dbff'},
  wand:{sprite:'wardBloom',body:'#64e3ad',core:'#e9ffca'}
};
const style=f=>forms[f.frost?'frost':f.kind];
const lit=(hex,k)=>{
  const [r,g,b]=hexColor(hex);
  return packColor(r*k,g*k,b*k);
};
const shade=(hex,opacity)=>{
  const [r,g,b]=hexColor(hex);
  return packColor(r*opacity,g*opacity,b*opacity,opacity);
};

export function emitUtility(f,quality) {
  const block=f.type==='utilityBlock', look=block?forms.greatsword:style(f);
  if(!look)return;
  const {x,z,angle=0,radius:r}=f, area=f.kind==='wand'||f.kind==='scales';
  const total=Math.round((block?10:area?19:14)*quality);
  const y=f.mounted?1.27:.48;
  for(let i=0;i<total;i++){
    const a=block?angle+Math.PI+(i/Math.max(1,total-1)-.5)*2.4:i*2.39996+angle;
    const dx=Math.sin(a),dz=Math.cos(a),seed=splitmix(i*11+x+z);
    const rim=area?r*(.39+seed*.55):block?r*.94:.48+seed*.34;
    const out=(f.kind==='scales'?-1:1)*(1.15+1.65*seed);
    const size=.16+seed*.14;
    const sprite=block?'streak':i%3===0?look.sprite:'mote';
    spawn({x:x+dx*rim,y:y+seed*.35,z:z+dz*rim,vx:dx*out,vy:.9+2.2*seed,vz:dz*out,
      life:.38+.32*seed,size,end:.04,sprite,mode:block?'s':'b',stretch:.09,color:look.core,to:look.body,
      k:.97,gravity:block?-7:0,drag:1.9,spin:seed*3-.9,fadeIn:.04,fade:1.35});
  }
}

function curl(sb,x,y,z,angle,r,look,fade,side){
  const vertices=[],widths=[],tints=[];
  for(let i=0;i<=9;i++){
    const u=i/9, a=angle+side*u*1.62;
    vertices.push(point(x,y+(u-.5)*.58,z,r*(.78+u*.31),a));
    widths.push(.44*Math.sin(Math.PI*u)+.016);
    tints.push(lit(look.body,fade*(.31+.69*u)));
  }
  sb.ribbon(vertices,widths,tints,'trail');
}

export function drawUtilityCast(sb,f,t) {
  const block=f.type==='utilityBlock', look=block?forms.greatsword:style(f);
  if(!look)return;
  const {x,z,angle=0,radius:r}=f, p=clamp(f.progress), y=f.mounted?1.78:.91;
  const open=1-(1-clamp(p*3.3))**3, linger=Math.max(0,1-p)**1.4;
  if(block){
    const a=angle+Math.PI, start=point(x,y,z,r,a);
    sb.plane(...start,Math.cos(a)*.86,0,-Math.sin(a)*.86,0,1.05,0,'wardPlate',lit(look.core,(1-p)**2*1.75));
    sb.billboard(...start,1.48+1.9*p,'spark4',lit(look.body,1.24*linger),a);
    return;
  }
  const radius=f.kind==='wand'||f.kind==='scales'?r:1.48+(f.mounted?.35:0);
  sb.decal(x,.187,z,.48+radius*2.07*open,'shock',lit(look.body,.62*linger));
  sb.decal(x,.169,z,radius*2.47,'glow',lit(look.body,.27*linger));
  switch(f.kind){
    case 'sword':
      for(const side of [-1,1])curl(sb,x,y,z,angle+side*p*.7,radius*open+.21,look,1.15*linger,side);
      const edge=point(x,y+.10,z,.52,angle+.76);
      sb.billboard(...edge,1.85-.63*p,f.frost?'snow':'spark8',lit(look.core,.95*linger),.3+p*.82);
      break;
    case 'greatsword':
      for(let i=0;i<6;i++){
        const a=i*TAU/6+angle, d=radius*open;
        const origin=point(x,y+.14+Math.sin(p*Math.PI)*.28,z,d,a);
        const width=(.46+.23*open)*d;
        sb.plane(...origin,Math.cos(a)*width,0,-Math.sin(a)*width,0,.93,0,'wardPlate',lit(look.core,linger*.86));
      }
      break;
    case 'bow': {
      for(const side of [-1,1]){
        const a=angle+Math.PI*.5*side, distance=.31+2.15*open, origin=point(x,y+.38,z,distance,a);
        sb.billboard(...origin,1.06+.92*open,'feather',lit(look.body,.48*linger),side*(.94-p*.57),1.15);
        curl(sb,x,y,z,angle+side*.29,radius*open+.38,look,linger,side);
      }
      break;
    }
    case 'scales':
      sb.decal(x,.194,z,r*2.21,'seal',lit(look.body,linger*.38),t*.38);
      sb.axial(x,1.7,z,0,-1,0,1.7,.82,'ray',lit(look.body,.49*linger));
      sb.billboard(x,1.6,z,2.3-open*.98,'hourglass',lit(look.core,.84*linger),Math.PI*(1-open));
      break;
    case 'wand':
      for(let i=0;i<5;i++){
        const a=i*TAU/5+angle, d=r*open*.91;
        const [px,,pz]=point(x,0,z,d,a);
        sb.axial(px,.9*open,pz,0,1,0,.9*open,.29,'ray',lit(look.body,linger*.9));
        sb.billboard(px,1.67*open,pz,.76,'wardBloom',lit(look.core,linger*.95),a);
      }
      break;
  }
}

function bowWind(sb,hero,t,look,fade){
  const {x,z,angle=0}=hero,y=hero.mounted?1.8:.62;
  // The wake length follows actual movement, so it never implies an extra dash.
  const move=clamp(hero.move),length=.88+move*1.66;
  for(const side of [-1,1]){
    const pts=[],colors=[];
    for(let i=0;i<=8;i++){
      const u=i/8, back=length*u, spread=side*(.51+.80*u), yt=y+.34*Math.sin(Math.PI*u);
      pts.push([x-Math.sin(angle)*back+Math.cos(angle)*spread,yt,z-Math.cos(angle)*back-Math.sin(angle)*spread]);
      colors.push(lit(look.body,(1-u)*fade*(.39+.26*move)));
    }
    sb.ribbon(pts,.28,colors,'trail');
    const [px,py,pz]=pts[2];
    sb.billboard(px,py,pz,.51+.18*move,'feather',lit(look.core,fade*.54),side*.93,.95+.15*Math.sin(t*5));
  }
}

export function drawUtility(sb,hero,actors,t,time){
  const art=hero.utility;
  if(!(art?.until>time))return;
  const look=style(art);
  if(!look)return;
  const age=Math.max(0,time-(art.start??time-1));
  const fade=clamp(age*7)*clamp((art.until-time)*5);
  const wave=hero.reducedMotion?0:t;
  const {x,z}=art.radius?art:hero;
  if(art.kind==='sword'){
    sb.decal(x,.184,z,1.77,'halo',lit(look.body,.47*fade),-wave*1.28);
    sb.decal(x,.169,z,2.05,'glow',lit(look.body,.20*fade));
    return;
  }
  if(art.kind==='greatsword'){
    const r=hero.mounted?1.57:1.22, y=hero.mounted?1.48:.92;
    sb.decal(x,.185,z,r*2/.82,'ring',lit(look.core,.48*fade));
    for(let i=0;i<6;i++){
      const a=i*TAU/6+wave*.32;
      const origin=point(x,y,z,r,a),width=r*.57;
      sb.plane(...origin,Math.cos(a)*width,0,-Math.sin(a)*width,0,y*.79,0,'wardPlate',lit(look.body,fade*.43));
    }
    return;
  }
  if(art.kind==='bow'){
    sb.decal(x,.167,z,1.67,'halo',lit(look.body,.40*fade),wave*1.48);
    bowWind(sb,hero,wave,look,fade);
    return;
  }
  const r=art.radius;
  if(!r)return;
  sb.decal(x,.165,z,r*2.18,'scorch',shade('#141329',.34*fade));
  sb.decal(x,.173,z,r*2/.82,'ring',lit(look.body,.33*fade));
  sb.decal(x,.176,z,r*1.92,'rune',lit(look.body,.20*fade),wave*.34);
  if(art.kind==='scales'){
    // Hourglass and inward-moving ticks identify a movement debuff from afar.
    sb.billboard(x,1.25+.11*Math.sin(wave*2.8),z,1.30,'hourglass',lit(look.core,.66*fade));
    for(let i=0;i<8;i++){
      const a=(i+.5)*TAU/8, d=r*(.89-.49*((wave*.38+i/8)%1));
      const [px,py,pz]=point(x,.19,z,d,a);
      sb.decal(px,py,pz,.45,'chev',lit(look.core,fade*.36),a+Math.PI);
    }
    return;
  }
  sb.billboard(x,1.12,z,1.17,'wardBloom',lit(look.core,fade*.62),wave*.45);
  for(let i=0;i<5;i++){
    const a=i*TAU/5+wave*.32, edge=point(x,.58,z,r*.95,a);
    sb.axial(...edge,0,1,0,.46,.19,'ray',lit(look.body,.40*fade));
    sb.billboard(...edge,.51,'spark4',lit(look.core,.57*fade),a);
  }
  // Only familiars standing inside the ward receive its faster cadence.
  for(const ally of actors||[]){
    if(!ally.ally||ally.hp<=0||Math.hypot(ally.x-x,ally.z-z)>r)continue;
    const mx=(x+ally.x)*.5,mz=(z+ally.z)*.5;
    sb.ribbon([[x,.76,z],[mx,.46,mz],[ally.x,.57,ally.z]],.16,lit(look.body,.57*fade),'trail');
    sb.decal(ally.x,.186,ally.z,.98,'halo',lit(look.core,.57*fade),-wave);
  }
}
