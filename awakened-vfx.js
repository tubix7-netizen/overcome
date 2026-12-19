// Evolution crests, charged edges and the mounted forms of travelling attacks.
// Solid inlays keep the silhouette in daylight as well as over a dark floor.
import {hexColor,packColor} from './sprite-batch.js';
import {clamp,point,TAU} from './fx-shape.js';

const LIFE=['#052e37','#287b6f','#39e594','#aeffb1','#fff3ad'];
const SKY=['#112842','#247abd','#51d6ff','#c7faff','#fffce5'];
const IRON=['#541c34','#c8401e','#ff7621','#ffbb37','#fff6ad'];
const STONE=['#0c3143','#2a7788','#34dfd8','#bcffff','#ffffff'];
const SUN=['#38203b','#996123','#ffbe39','#ffe098','#ffffee'];
const STAR=['#251549','#4e43ad','#a874ff','#efcaff','#fff8ff'];
const HOST=['#113836','#267d60','#60e3a6','#b6ffd6','#ffe38c'];
const mantles={sword:LIFE,greatsword:IRON,bow:STONE,scales:STAR,wand:HOST};
const sides=[-1,1];
function ink(hex,brightness,opacity=brightness){
  const [r,g,b]=hexColor(hex);
  return packColor(r*brightness,g*brightness,b*brightness,opacity);
}
function palette(weapon,mounted){
  if(mounted&&weapon==='sword')return SKY;
  if(mounted&&weapon==='bow')return SUN;
  return mantles[weapon];
}

// The two halves sit just behind the shoulders. The attack opens the mantle,
// then it settles over the back again. Mounting adds a second gilt layer.
export function drawMantle(sb,h,time,quality){
  const mounted=h.mounted,weapon=h.weapon,pal=palette(weapon,mounted);
  if(!pal||!(h.evolved||mounted))return;
  const quiet=h.reducedMotion,detail=quality>=.75&&!quiet,t=quiet?0:time;
  const open=quiet?0:h.attackStage==='strike'?1-clamp(h.attackPhase):clamp(h.charge)*.6;
  const scale=(h.modelScale||1)*(mounted?1.34:1)*(1+.18*open);
  const lift=.052*Math.sin(2.6*t)+.11*open;
  const bright=(quiet?.62:.82)+.13*open;
  const edge=ink(pal[2],bright,.78),core=ink(pal[4],bright,.73),gold=ink('#ffd575',.83,.76);
  const R=sb.right,U=sb.up,D=sb.forward;
  const x=h.x-D[0]*.22,y=(h.y||0)+(mounted?1.96:1.22)*(h.modelScale||1)-D[1]*.22,z=h.z-D[2]*.22;
  for(const side of sides){
    const at=(dx,dy)=>[x+scale*(dx*side*R[0]+dy*U[0]),y+scale*(dx*side*R[1]+dy*U[1]),z+scale*(dx*side*R[2]+dy*U[2])];
    if(!quiet){
      // Spill the crest's own colour over the shoulder when it opens.
      sb.billboard(...at(.56,.10+lift),scale*(1.23+.57*open),'glow',ink(pal[2],.36+.46*open,0));
    }
    if(weapon==='bow'){
      // The feather fan has a long tapered primary and two short secondaries.
      for(let i=0;i<(detail?3:2);i++){
        const path=[at(.19,.04-i*.08),at(.54,.16-i*.16),at(1.02-.082*i,.59-.26*i+lift)];
        sb.ribbon(path,[.02,.16-.025*i,.003],[edge,edge,core],'groundStroke');
      }
    }else if(weapon==='scales'){
      const p=at(.66,.18+side*.085*Math.sin(t*1.9)+lift);
      sb.billboard(...p,.64,'ring',edge,.59*side,.40);
      sb.billboard(...p,.41,'shard',core,.05*side,1.45);
      if(detail)sb.billboard(...at(.68,-.27+lift),.23,'spark4',core);
    }else if(weapon==='greatsword'){
      for(let i=0;i<(detail?3:2);i++){
        const lean=.43+.37*i+.20*lift;
        sb.billboard(...at(.43+.12*i,.17-.18*i+lift),.59-.08*i,'flame',edge,-side*lean,1.53);
      }
      sb.billboard(...at(.47,.14+lift),.26,'shard',core,-side*.57,1.78);
    }else if(weapon==='wand'){
      for(let i=0;i<(detail?3:2);i++)
        sb.billboard(...at(.47+.13*i,.24-.15*i+lift),.32,'petal',i===0?core:edge,-side*(.25+.76*i),1.72);
      sb.billboard(...at(.56,.06+lift),.44,'wardBloom',core,t*.45);
    }else{
      const tip=at(.74,.77+lift);
      const edgePath=[at(.28,-.31),at(.49,.13),tip];
      sb.ribbon(edgePath,[.012,.22,.002],[edge,edge,core],'groundStroke');
      sb.ribbon([at(.21,.16),at(.48,.08),at(.83,.20)],[.015,.10,.012],gold,'groundStroke');
      if(detail)sb.billboard(...tip,.24,'spark4',core);
    }
    if(mounted){
      const path=[at(.27,-.31),at(.78,-.19+lift),at(1.27,.41+lift)];
      sb.ribbon(path,[.013,.113,.004],[edge,gold,core],'groundStroke');
      if(detail)sb.billboard(...path[1],.39,'spark4',gold);
    }
  }
}

export function awakenedPalette(f){
  if(f.side!=='hero')return;
  if(f.hostVolley)return HOST;
  if(f.lifeBlade)return f.returning?SUN:LIFE;
  if(f.type==='arrow'&&f.weapon==='bow'){
    if(f.bowFlight==='homing')return SUN;
    if(f.bowFlight==='ricochet'||f.bowFlight==='stone')return STONE;
  }
  if(!f.awakened&&!f.mounted&&!f.riding)return;
  return palette(f.weapon,f.mounted||f.riding);
}

// Attach to the sampled combat arc. The edge never suggests a longer reach
// than the one used by hit detection. Fire curls in, leaves unfold outward.
export function drawAwakenedEdge(sb,f,outer,inner,fade,detail){
  const pal=awakenedPalette(f);
  if(!pal||fade<.05)return;
  const heavy=f.weapon==='greatsword',life=f.weapon==='sword'&&!f.mounted;
  const n=detail?7:3,steps=outer.length-1;
  const tint=ink(pal[2],fade*.95),tip=ink(pal[4],fade*.94);
  const trail=[];
  for(let i=0;i<n;i++){
    const k=Math.round(steps*(i+1)/(n+1)),a=inner[k],b=outer[k];
    const size=.46+.26*(i%2)+.17*i/n;
    const height=heavy?size:.48*size;
    const p=[a[0]*.6+b[0]*.4,a[1]+height*.48,a[2]*.6+b[2]*.4];
    const tilt=(i/n-.5)*1.43+(f.direction||1)*.24;
    const sprite=heavy?'flame':life||f.weapon==='wand'?'petal':'shard';
    sb.billboard(...p,size*(heavy?.95:.58),sprite,i%2?tint:tip,tilt,heavy?1.56:1.37);
    if(detail){
      trail.push(p);
      if(heavy)sb.billboard(p[0],a[1]+height*.20,p[2],size*.38,'shard',tip,tilt);
    }
  }
  if(detail)sb.ribbon(trail,.065,ink('#ffce6b',fade*.86),'trail');
}

// A returning leaf blade and a burning iron cross use the same radius and
// heading as the underlying crescent. Only the leading edge is ornamented.
export function drawCrescentTip(sb,tr,detail){
  if(!tr.lifeBlade&&!(tr.awakened&&tr.weapon==='greatsword'))return;
  const a=tr.angle,r=tr.radius,pal=awakenedPalette(tr);
  if(!pal)return;
  const dx=Math.sin(a),dz=Math.cos(a);
  for(const side of sides){
    const x=tr.x+side*dz*r,z=tr.z-side*dx*r;
    sb.plane(x,1.12,z,dz*r*.39,0,-dx*r*.39,(dx-dz*side*.52)*r,.28,(dz+dx*side*.52)*r,
      tr.lifeBlade?'petal':'flame',ink(pal[3],.93));
    if(detail)sb.billboard(x,1.17,z,.36,'shard',ink(pal[4],.96),side*.65,1.37);
  }
  sb.billboard(tr.x,1.16,tr.z,tr.lifeBlade?.76:.95,tr.lifeBlade?'wardBloom':'cross',ink(pal[4],.93),a);
  if(tr.lifeBlade&&tr.returning)sb.billboard(tr.x,1.16,tr.z,.62,'spark4',ink(LIFE[3],.95));
}

// Flight orientation belongs to the projectile, not the rider. The shape
// follows a turning arrow on the ground plane while the wake records history.
export function drawAwakenedHead(sb,tr,pal,detail){
  const {x,y,z,angle,weapon}=tr,dx=Math.sin(angle),dz=Math.cos(angle);
  const tone=ink(pal[2],.92,.71),highlight=ink(pal[4],.95),dark=ink(pal[0],.93);
  const at=(d,w,h=0)=>[x+dx*d+dz*w,y+h,z+dz*d-dx*w];
  if(tr.type==='arrow'){
    const ricochet=tr.bowFlight==='ricochet',seeking=tr.bowFlight==='homing';
    const span=seeking?.48:ricochet?.31:.39;
    const length=seeking?.92:ricochet?.42:.67;
    const path=[at(-length,-span),at(.23,0),at(-length,span)];
    sb.ribbon(path,[.01,.38,.01],dark,'groundStroke');
    sb.ribbon(path,[.004,.24,.004],[tone,highlight,tone],'groundStroke');
    sb.axial(x-dx*.37,y,z-dz*.37,dx,0,dz,length+.45,.128,'lens',highlight,tone);
    if(detail||seeking)for(const s of sides){
      const p=at(-length*.64,s*span*.49,.07);
      sb.plane(...p,dz*.15,0,-dx*.15,(dx-dz*s*.49)*length*.73,.10,(dz+dx*s*.49)*length*.73,
        seeking?'feather':'shard',tone);
    }
    if(ricochet)sb.billboard(x,y,z,.54,'spark4',highlight,.69);
  }else if(weapon==='scales'){
    if(tr.wingBolt){
      sb.axial(x-dx*.18,y,z-dz*.18,dx,0,dz,.52,.09,'lens',highlight,tone);
      sb.billboard(x,y,z,.48,'spark4',highlight,.27,1.31);
      return;
    }
    // A crystal between the pans of the scales becomes a ringed eclipse.
    const radius=tr.riding?.72:.53;
    sb.billboard(x,y,z,radius*1.42,'dot',dark);
    sb.billboard(x,y,z,radius*1.2,tr.riding?'ring':'hex',tone);
    sb.billboard(x,y,z,radius*.86,tr.riding?'spark4':'shard',highlight,0,tr.riding?1.47:1.23);
    if(tr.riding)sb.billboard(x,y,z,radius*2.17,'ring',ink('#ffda81',.93),.51,.30);
    else for(const s of sides)sb.billboard(x+sb.right[0]*.32*s,y,z+sb.right[2]*.32*s,.22,'shard',tone,.29*s,1.66);
    if(detail)sb.billboard(x,y,z,radius*1.86,'spark8',ink('#bd72ff',.65,0),.29);
  }else{
    const scale=tr.hostVolley?.70:1;
    sb.billboard(x,y,z,.78*scale,'wardBloom',highlight,angle);
    sb.axial(x-dx*.22,y,z-dz*.22,dx,0,dz,.79*scale,.19*scale,'comet',highlight,tone);
    for(const s of sides){
      const p=at(-.22*scale,s*.24*scale);
      sb.plane(...p,dz*.26*scale,0,-dx*.26*scale,(dx-dz*s*.76)*.46*scale,.12,(dz+dx*s*.76)*.46*scale,
        tr.hostVolley?'petal':'feather',tone);
    }
    if(detail)sb.billboard(x,y,z,.43*scale,'spark4',highlight);
  }
}

// Link exactly the two positions cleared by the collision check. Corkscrews
// peel away from the start while the upright seam closes at the destination.
export function drawBlinkCut(sb,f,quality,reduced){
  const dx=f.toX-f.x,dz=f.toZ-f.z,distance=Math.hypot(dx,dz);
  if(!Number.isFinite(distance))return;
  const p=clamp(f.progress),fade=(1-p)**1.42;
  if(fade<.012)return;
  const returnTrip=f.skill===2;
  const edge=ink(returnTrip?'#ffce7b':'#62d4ff',fade),white=ink('#fffbdc',fade);
  sb.billboard(f.toX,1.61,f.toZ,.68,'shard',white,0,3.16);
  if(distance<.18)return;
  const at=(u,w=0,h=0)=>[f.x+u*dx+dz*w/distance,1.68+h,f.z+u*dz-dx*w/distance];
  if(reduced){
    sb.ribbon([at(0),at(.5),at(1)],[.008,.13,.008],edge,'groundStroke');
    return;
  }
  const from=p**1.4,mid=(from+1)*.5;
  const path=[at(from),at(mid),at(1)];
  sb.ribbon(path,[.024,.35,.09],ink('#0e2148',fade),'groundStroke');
  sb.ribbon(path,[.012,.19,.054],[edge,white,edge],'trail');
  if(quality<.75)return;
  const reach=Math.min(1,distance*.27);
  for(const s of sides){
    const wire=[],width=[];
    for(let i=0;i<=7;i++){
      const f=i/7,a=(f*1.17+p)*Math.PI,k=reach*s*Math.sin(f*Math.PI)*(.41+.33*p);
      wire.push(at(from+(1-from)*f,k*Math.sin(a),k*Math.cos(a)));
      width.push(.009+.10*Math.sin(Math.PI*f));
    }
    sb.ribbon(wire,width,s>0?edge:white,'groundStroke');
    sb.billboard(...wire[3],.37,'shard',edge,s*.75);
  }
}

export function drawStarPull(sb,f,remaining,quality,reduced){
  if(remaining<=0||!(f.radius>0))return;
  const fall=reduced?.66:clamp(remaining*f.duration/f.strikeAt);
  const turns=quality>=.75&&!reduced?3:2;
  for(let k=0;k<turns;k++){
    const tail=TAU*(k/turns-.24*fall),points=[];
    for(let j=0;j<5;j++){
      const u=j/4;
      points.push(point(f.x,.19+.11*u,f.z,f.radius*(.32+.68*fall)*(1-.88*u),tail+u*1.63));
    }
    sb.ribbon(points,[.009,.09,.136,.07,.007],ink(k%2?'#ffd790':'#cc9bff',.78),'groundStroke');
  }
}
