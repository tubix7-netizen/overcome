import {spawn} from './particles.js';
import {playerGroundColor,drawPlayerRim} from './ground-cues.js';
import {packColor,hexColor} from './sprite-batch.js';
import {TAU,clamp,point,splitmix} from './fx-shape.js';

const forms={
  sword:{sprite:'burst',body:'#ff914c',core:'#ffe9bc'},
  frost:{sprite:'snow',body:'#78c9ff',core:'#e9ffff'},
  greatsword:{sprite:'wardPlate',body:'#ffad55',core:'#fff0c4'},
  bow:{sprite:'feather',body:'#71dcca',core:'#e8fff3'},
  scales:{sprite:'plumb',body:'#b790f4',core:'#f3dbff'},
  wand:{sprite:'smoke',body:'#81cdc0',core:'#ebfff7'}
};
const style=f=>forms[f.frost?'frost':f.kind==='familiar'?'wand':f.kind];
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

function firePillar(sb,x,z,time,fade,tall){
  const height=tall?3.35:2.67;
  for(let i=0;i<3;i++){
    const turn=time*3.4+i*TAU/3,shape=[],tints=[],widths=[];
    for(let k=0;k<=8;k++){
      const u=k/8;
      shape.push(point(x,.22+height*u,z,.89-.60*u,turn+u*4.9));
      widths.push((.04+.28*Math.sin(Math.PI*u))*(1-u*.4));
      tints.push(lit(i===2?'#ffe1a0':'#ffc260',fade*(1-u*.67)*.57));
    }
    sb.ribbon(shape,widths,tints,'trail');
  }
  sb.billboard(x,height*.46,z,1.32,'flame',lit('#f79a5d',fade*.29),.06*Math.sin(time*5),height/1.32);
}

function cloudPillar(sb,x,z,time,fade,open){
  for(let i=0;i<6;i++){
    const turn=i*2.40+time*.84,y=.37+i*.38,spread=.18+.24*Math.sin(i*.59);
    const origin=point(x,y*open,z,spread,turn);
    sb.billboard(...origin,(.53+open*.89)*(1-i*.052),'smoke',shade('#e3edea',fade*.18),turn*.13,.87);
  }
  sb.axial(x,open*1.22,z,0,1,0,open*1.12,.34,'ray',lit('#c7eee8',.19*fade));
}

function eagleWing(sb,origin,side,width,height,angle,color){
  const c=Math.cos(angle),s=Math.sin(angle);
  const [rx,ry,rz]=sb.right,[ux,uy,uz]=sb.up;
  sb.plane(...origin,side*width*(rx*c+ux*s),side*width*(ry*c+uy*s),side*width*(rz*c+uz*s),
    height*(ux*c-rx*s),height*(uy*c-ry*s),height*(uz*c-rz*s),'eagleWing',color);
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
  const field=f.kind==='wand'||f.kind==='scales';
  const radius=field?r:1.48+(f.mounted?.35:0);
  const floor=f.kind==='scales'?playerGroundColor:look.body;
  sb.decal(x,.187,z,.48+radius*2.07*open,'shock',lit(floor,(field?.41:.62)*linger));
  sb.decal(x,.169,z,radius*2.47,'glow',lit(floor,.27*linger));
  switch(f.kind){
    case 'sword':
      for(const side of [-1,1])curl(sb,x,y,z,angle+side*p*.7,radius*open+.21,look,1.15*linger,side);
      const edge=point(x,y+.10,z,.52,angle+.76);
      sb.billboard(...edge,1.85-.63*p,f.frost?'snow':'spark8',lit(look.core,.95*linger),.3+p*.82);
      break;
    case 'greatsword':
      firePillar(sb,x,z,p*.65,.78*linger,f.mounted);
      for(let i=0;i<6;i++){
        const a=i*TAU/6+angle, d=radius*open;
        const origin=point(x,y+.14+Math.sin(p*Math.PI)*.28,z,d,a);
        const width=(.46+.23*open)*d;
        sb.plane(...origin,Math.cos(a)*width,0,-Math.sin(a)*width,0,.93,0,'wardPlate',lit(look.core,linger*.86));
      }
      break;
    case 'bow': {
      for(const side of [-1,1]){
        const origin=[x+sb.right[0]*side*(.60+.67*open),y+.46,z+sb.right[2]*side*(.60+.67*open)];
        eagleWing(sb,origin,side,.61+.94*open,.52+.32*open,side*(.44-.50*p),lit(look.body,.77*linger));
        curl(sb,x,y,z,angle+side*.29,radius*open+.38,look,linger,side);
      }
      break;
    }
    case 'scales':
      sb.decal(x,.194,z,r*2.21,'seal',lit(floor,linger*.38),t*.38);
      sb.axial(x,1.7,z,0,-1,0,1.7,.82,'ray',lit(look.body,.49*linger));
      sb.billboard(x,1.65,z,1.13,'plumb',lit(look.core,.88*linger),.14*(1-open),2.64);
      break;
    case 'wand':
      cloudPillar(sb,x,z,p,linger,open);
      for(let i=0;i<5;i++){
        const a=i*TAU/5+angle, d=r*open*.91;
        const [px,,pz]=point(x,0,z,d,a);
        sb.axial(px,.9*open,pz,0,1,0,.9*open,.29,'ray',lit(look.body,linger*.9));
        sb.billboard(px,1.67*open,pz,.76,'wardBloom',lit(look.core,linger*.95),a);
      }
      break;
  }
}

export function drawUtilityContact(sb,f) {
  const look=style(f);
  if(!look)return;
  const {x,z,radius:r,angle=0}=f, age=clamp(f.progress), alpha=(1-age)**1.6;
  if(f.kind==='sword'){
    const mask=f.frost?'snow':'spark6';
    sb.billboard(x,.93,z,r*(1.36+age*.74),mask,lit(look.core,.79*alpha),angle*.15);
    sb.decal(x,.162,z,r*(1.35+.9*age),'shock',lit(playerGroundColor,.58*alpha),angle);
    return;
  }
  if(f.kind==='wand'){
    const a=angle+Math.PI,y=f.mounted?1.60:.89;
    const origin=point(x,y,z,.58,a);
    sb.plane(...origin,Math.cos(a)*r,0,-Math.sin(a)*r,0,r*.88,0,'wardBloom',lit(look.core,.76*alpha));
    sb.billboard(...origin,r*1.33,'glow',lit(look.body,.30*alpha));
    return;
  }
  const front=point(x,.60,z,.36+age*.29,angle);
  sb.axial(...front,Math.sin(angle),.03,Math.cos(angle),r*.74,r*.33,'streak',lit(look.core,.75*alpha));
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
    if(!hero.attackStage&&!hero.reducedMotion)
      curl(sb,x,.78,z,wave*2.9,.71,look,.43*fade,1);
    return;
  }
  if(art.kind==='greatsword'){
    const r=hero.mounted?1.57:1.22, y=hero.mounted?1.48:.92;
    sb.decal(x,.185,z,r*2/.82,'ring',lit(look.core,.48*fade));
    firePillar(sb,x,z,wave,.41*fade,hero.mounted);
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
  const floor=art.kind==='scales'?playerGroundColor:look.body;
  if(art.kind==='scales')drawPlayerRim(sb,x,z,r,.78*fade);
  else sb.decal(x,.173,z,r*2/.82,'ring',lit(floor,.33*fade));
  sb.decal(x,.176,z,r*1.92,'rune',lit(floor,.20*fade),wave*.34);
  if(art.kind==='scales'){
    // The hanging plumb line marks the center where the field checks distance.
    sb.billboard(x,1.62,z,1.05,'plumb',lit(look.core,.69*fade),.06*Math.sin(wave*3.1),2.73);
    for(let i=0;i<8;i++){
      const a=(i+.5)*TAU/8, d=r*(.89-.49*((wave*.38+i/8)%1));
      const [px,py,pz]=point(x,.19,z,d,a);
      sb.decal(px,py,pz,.45,'chev',lit(look.core,fade*.36),a+Math.PI);
    }
    let shown=0;
    for(const foe of actors||[]){
      if(!(foe.utilitySlowedUntil>time)||foe.hp<=0||shown>=8)continue;
      const reach=foe.boss?1.6:1.05;
      sb.decal(foe.x,.192,foe.z,reach,'halo',lit(playerGroundColor,.52*fade),-wave*.83);
      sb.billboard(foe.x,foe.boss?.75:.47,foe.z,reach*.56,'plumb',lit(look.body,.53*fade),0,1.52);
      shown++;
    }
    return;
  }
  const covered=Math.hypot(hero.x-x,hero.z-z)<=r;
  cloudPillar(sb,x,z,wave,fade*(covered?.62:.38),1);
  if(covered)sb.decal(hero.x,.184,hero.z,1.31,'wardBloom',lit(look.core,.36*fade),wave*.25);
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
