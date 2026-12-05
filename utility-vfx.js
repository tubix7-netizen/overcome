import {spawn} from './particles.js';
import {packColor,hexColor} from './sprite-batch.js';
import {TAU,clamp,point,splitmix} from './fx-shape.js';

const forms={
  sword:{sprite:'burst',body:'#ff914c',core:'#ffe9bc'},
  frost:{sprite:'snow',body:'#78c9ff',core:'#e9ffff'},
  greatsword:{sprite:'wardPlate',body:'#ffad55',core:'#fff0c4'},
  bow:{sprite:'feather',body:'#71dcca',core:'#e8fff3'},
  scales:{sprite:'plumb',body:'#b790f4',core:'#f3dbff'},
  wand:{sprite:'wardBloom',body:'#69d9a6',core:'#eeffe4'}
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
  const vertices=[],widths=[],tints=[],edge=[];
  for(let i=0;i<=9;i++){
    const u=i/9, a=angle+side*u*1.62;
    vertices.push(point(x,y+(u-.5)*.58,z,r*(.78+u*.31),a));
    const stroke=Math.sin(Math.PI*u);
    widths.push(.50*stroke+.024);
    tints.push(lit(look.body,fade*(.23+.76*stroke)));
    edge.push(lit(look.core,fade*.82*stroke**1.35));
  }
  sb.ribbon(vertices,widths,tints,'trail');
  sb.ribbon(vertices,.125,edge,'bolt');
}

function firePillar(sb,x,z,time,fade,tall){
  const height=tall?3.12:2.36;
  for(let i=0;i<2;i++){
    const turn=time*3.4+i*Math.PI,shape=[],tints=[],widths=[];
    for(let k=0;k<=7;k++){
      const u=k/7;
      shape.push(point(x,.22+height*u,z,.89-.60*u,turn+u*4.9));
      widths.push((.04+.28*Math.sin(Math.PI*u))*(1-u*.4));
      tints.push(lit(i===1?'#ffe1a0':'#ffa750',fade*(1-u*.67)*.76));
    }
    sb.ribbon(shape,widths,tints,'trail');
  }
  sb.billboard(x,height*.46,z,1.32,'flame',lit('#f79a5d',fade*.38),.06*Math.sin(time*5),height/1.32);
}

function cloudPillar(sb,x,z,time,fade,open){
  for(let i=0;i<3;i++){
    const turn=i*2.40+time*.84,y=.34+i*.57,spread=.18+.24*Math.sin(i*.59);
    const origin=point(x,y*open,z,spread,turn);
    sb.billboard(...origin,(.50+open*.64)*(1-i*.062),'smoke',shade('#b9e9d2',fade*.17),turn*.13,.87);
  }
  sb.axial(x,open*1.12,z,0,1,0,open*1.08,.33,'ray',lit('#9be5b9',.32*fade));
}

function eagleWing(sb,origin,side,width,height,angle,color){
  const c=Math.cos(angle),s=Math.sin(angle);
  const [rx,ry,rz]=sb.right,[ux,uy,uz]=sb.up;
  sb.plane(...origin,side*width*(rx*c+ux*s),side*width*(ry*c+uy*s),side*width*(rz*c+uz*s),
    height*(ux*c-rx*s),height*(uy*c-ry*s),height*(uz*c-rz*s),'eagleWing',color);
}

function wardPlate(sb,origin,angle,width,height,look,fade){
  const dx=Math.cos(angle),dz=-Math.sin(angle);
  sb.plane(...origin,dx*width,0,dz*width,0,height,0,'wardPlate',lit(look.body,fade));
  if(fade>.56)sb.plane(...origin,dx*width*.95,0,dz*width*.95,0,height*.95,0,'wardPlate',lit(look.core,fade*.52));
}

function wardBoundary(sb,x,z,r,fade,tint,angle){
  for(let i=0;i<4;i++){
    const marks=[];
    for(let j=0;j<=4;j++)marks.push(point(x,.18,z,r,angle+i*TAU/4+(j-2)*.13));
    sb.ribbon(marks,.084,lit(tint,fade),'bolt','flat');
  }
}

export function drawUtilityCast(sb,f) {
  const block=f.type==='utilityBlock', look=block?forms.greatsword:style(f);
  if(!look)return;
  const {x,z,angle=0,radius:r}=f, p=clamp(f.progress), y=f.mounted?1.78:.91;
  const open=1-(1-clamp(p*4.5))**3, linger=(1-p)**1.62;
  if(block){
    const a=angle+Math.PI, start=point(x,y,z,r,a);
    wardPlate(sb,start,a,.86,1.05,look,1.76*linger);
    sb.billboard(...start,1.58+1.32*p,'spark6',lit(look.core,1.32*linger),a);
    return;
  }
  const field=f.kind==='wand'||f.kind==='scales';
  const radius=field?r:1.48+(f.mounted?.35:0);
  switch(f.kind){
    case 'sword':
      for(const side of [-1,1])curl(sb,x,y,z,angle+side*p*.48,radius*open+.21,look,1.35*linger,side);
      const edge=point(x,y+.10,z,.52,angle+.76);
      sb.billboard(...edge,1.31+.49*open,f.frost?'snow':'spark8',lit(look.core,1.38*linger),.3+p*.82);
      break;
    case 'greatsword':
      firePillar(sb,x,z,p*.65,.86*linger,f.mounted);
      for(let i=0;i<5;i++){
        const a=i*TAU/5+angle, d=radius*open;
        const origin=point(x,y+.14+Math.sin(p*Math.PI)*.28,z,d,a);
        const width=(.42+.16*open)*d;
        wardPlate(sb,origin,a,width,.93,look,1.26*linger);
      }
      break;
    case 'bow': {
      for(const side of [-1,1]){
        const origin=[x+sb.right[0]*side*(.60+.67*open),y+.46,z+sb.right[2]*side*(.60+.67*open)];
        const tilt=side*(.44-.50*p);
        eagleWing(sb,origin,side,.65+1.02*open,.54+.36*open,tilt,lit(look.body,1.39*linger));
        eagleWing(sb,origin,side,.58+.94*open,.48+.31*open,tilt,lit(look.core,.65*linger));
        curl(sb,x,y,z,angle+side*.29,radius*open+.38,look,.84*linger,side);
      }
      break;
    }
    case 'scales': {
      const height=2.92-1.38*open;
      sb.axial(x,height,z,0,-1,0,1.34,.40,'ray',lit(look.body,.78*linger));
      sb.billboard(x,height,z,1.22,'plumb',lit(look.core,1.32*linger),.14*(1-open),2.48);
      break;
    }
    case 'wand':
      cloudPillar(sb,x,z,p,linger,open);
      for(let i=0;i<4;i++){
        const a=i*TAU/4+angle, d=r*open*.93;
        const [px,,pz]=point(x,0,z,d,a);
        sb.axial(px,.87*open,pz,0,1,0,.87*open,.22,'ray',lit(look.body,linger*1.38));
        sb.billboard(px,1.59*open,pz,.82,'wardBloom',lit(look.core,linger*1.21),a);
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
    sb.billboard(x,.93,z,r*(1.36+age*.74),mask,lit(look.core,1.16*alpha),angle*.15);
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
    sb.ribbon(pts,.31,colors,'trail');
    const [px,py,pz]=pts[2];
    sb.billboard(px,py,pz,.58+.24*move,'feather',lit(look.core,fade*.77),side*.93,.95+.15*Math.sin(t*5));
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
  if(art.kind==='sword')return; // The held blade and impact already show the imbue.
  if(art.kind==='greatsword'){
    if(art.technique==='gathering-standard'){
      const color=art.color||look.body;
      const points=art.relayEnd?[art,art.relayEnd]:[art];
      for(const banner of points){
        sb.axial(banner.x,.64,banner.z,0,1,0,.64,.15,'streak',lit(color,fade*.68));
        sb.billboard(banner.x,1.29,banner.z,.57,'chev',lit(look.core,fade*(art.standardReady?.87:.37)),Math.PI);
      }
      if(art.relayEnd)sb.ribbon([[x,.20,z],[art.relayEnd.x,.20,art.relayEnd.z]],.085,lit(color,fade*.65),'trail','flat');
      if(art.variant==='line-standard'){
        const angle=art.standardAngle,length=art.strikeRadius*1.22;
        const start=point(x,.20,z,length,angle+Math.PI),end=point(x,.20,z,length,angle);
        sb.ribbon([start,[x,.20,z],end],[.04,.09,.04],lit(color,fade*.76),'bolt','flat');
      }
      return;
    }
    const r=hero.mounted?1.57:1.22, y=hero.mounted?1.48:.92;
    firePillar(sb,x,z,wave,.41*fade,hero.mounted);
    for(let i=0;i<5;i++){
      const a=i*TAU/5+wave*.32;
      const origin=point(x,y,z,r,a),width=r*.49;
      wardPlate(sb,origin,a,width,y*.79,look,fade*.66);
    }
    return;
  }
  if(art.kind==='bow'){
    if(art.technique==='trail-mark'||art.technique==='hunter-mark'){
      const mark=art.trailMark,target=mark?.target||art.target;
      if(target?.hp>0){
        const low=target.role==='wisp'||target.profile?.visual==='wisp';
        const height=target.boss?3.82*(target.modelScale||1):low?1.49:target.role==='shade'?1.89:2.89;
        const ready=mark?.firstPierce||art.hunterHits>0||mark?.firstAngle!==undefined||
          (art.variant==='rolling-mark'&&mark?.dash&&mark.dash.distance>=mark.lateral&&time<=mark.dash.until);
        sb.billboard(target.x,(target.y||0)+height,target.z,ready?.52:.43,'chev',lit(art.color,(ready?1.18:.86)*fade),Math.PI);
      }
      return;
    }
    if(art.technique==='snare'){
      const color=art.color,reach=art.radius*.96,armed=art.snarePower>0;
      for(let i=0;i<4;i++){
        const heading=i*TAU/4;
        const corner=point(x,.12,z,reach,heading);
        const left=point(x,.12,z,reach,heading-.28),right=point(x,.12,z,reach,heading+.28);
        sb.ribbon([left,corner,right],.052,lit(color,fade*(armed?.78:.40)),'trail','flat');
        sb.billboard(...corner,.18,'spark4',lit(look.core,fade*.52),heading);
      }
      sb.billboard(x,.14,z,armed?.39:.26,'spark4',lit(color,fade*.64),wave*.64);
      return;
    }
    bowWind(sb,hero,wave,look,fade);
    return;
  }
  const r=art.radius;
  if(!r)return;
  wardBoundary(sb,x,z,r,.58*fade,look.body,art.kind==='scales'?0:Math.PI*.25);
  if(art.kind==='scales'){
    // The hanging plumb line marks the center where the field checks distance.
    sb.billboard(x,1.62,z,1.14,'plumb',lit(look.core,.94*fade),.06*Math.sin(wave*3.1),2.54);
    const repelling=art.variant==='repulsion-field';
    for(let i=0;i<6;i++){
      const a=(i+.5)*TAU/6, travel=.55*((wave*.48+i/6)%1),d=r*(repelling?.35+travel:.90-travel);
      const [px,py,pz]=point(x,.19,z,d,a);
      sb.decal(px,py,pz,.52,'chev',lit(look.core,fade*.58),a+(repelling?0:Math.PI));
    }
    let shown=0;
    for(const foe of actors||[]){
      if(!(foe.utilitySlowedUntil>time)||foe.hp<=0||shown>=8)continue;
      const reach=foe.boss?1.6:1.05;
      sb.billboard(foe.x,foe.boss?.75:.47,foe.z,reach*.56,'plumb',lit(look.body,.53*fade),0,1.52);
      shown++;
    }
    for(const foe of art.plumbMarks?.keys()||[]){
      if(foe.hp<=(foe.heldDamage||0)||Math.hypot(x-foe.x,z-foe.z)>r)continue;
      const low=foe.role==='wisp'||foe.profile?.visual==='wisp';
      const height=(foe.y||0)+(foe.boss?2.24:low?1.24:1.66)*(foe.modelScale||1);
      sb.billboard(foe.x,height,foe.z,.34,'spark4',lit(look.core,fade),0,1.26);
      sb.billboard(foe.x,height+.26,foe.z,.16,'spark4',lit(look.body,.84*fade),0,1.2);
    }
    const receiver=art.receiverTarget;
    if(receiver?.hp>0&&Math.hypot(x-receiver.x,z-receiver.z)<=r){
      const height=(receiver.y||0)+(receiver.boss?2.24:1.58)*(receiver.modelScale||1);
      sb.billboard(receiver.x,height,receiver.z,.45,'spark4',lit(look.core,fade),0,1.34);
    }
    return;
  }
  const covered=Math.hypot(hero.x-x,hero.z-z)<=r;
  cloudPillar(sb,x,z,wave,fade*(covered?.62:.38),1);
  for(let i=0;i<4;i++){
    const a=i*TAU/4+Math.PI*.25, edge=point(x,.58,z,r*.96,a);
    sb.axial(...edge,0,1,0,.47,.19,'ray',lit(look.body,.61*fade));
    sb.billboard(...edge,.51,'spark4',lit(look.core,.57*fade),a);
  }
  // Only familiars standing inside the ward receive its faster cadence.
  for(const ally of actors||[]){
    if(!ally.ally||ally.hp<=0||Math.hypot(ally.x-x,ally.z-z)>r)continue;
    const mx=(x+ally.x)*.5,mz=(z+ally.z)*.5;
    sb.ribbon([[x,.76,z],[mx,.46,mz],[ally.x,.57,ally.z]],.16,lit(look.body,.57*fade),'trail');
  }
}
