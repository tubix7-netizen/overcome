import {clamp} from './fx-shape.js';
import {hexColor,packColor} from './sprite-batch.js';

const tints={
  slash:['#fff1cf','#d4aa76'],
  pierce:['#f4f8ec','#b5cebc'],
  shock:['#fbebff','#bc9cec'],
  fire:['#ffd398','#f68949'],
  frost:['#f0fbff','#9abdcf'],
  water:['#ecfff5','#86c4c1'],
  spirit:['#f0ffdc','#9bd3a7'],
  familiar:['#ecffda','#73c8a9'],
  counter:['#effff0','#76cabb'],
  force:['#fff1dd','#baa58e']
};
// Engraved elements tint the hit spark too.
const lookTints={
  fire:['#ffe0a8','#ff7a3c'],frost:['#f0fbff','#7fd2ff'],storm:['#f6eaff','#b48bff'],
  light:['#fff8d8','#ffc566'],spirit:['#effff4','#7df0b2'],wind:['#f2fff9','#8fe0c4'],
  'fire+frost':['#ffffff','#cfe3ea'],'fire+storm':['#ffe4f6','#ff6ac8']
};

function light(hex,strength){
  const [r,g,b]=hexColor(hex);
  return packColor(r*strength,g*strength,b*strength);
}

// Project the actual blow into the camera plane. The cut is transverse to
// the swing, an arrow stays on its trajectory, and heavy sparks fan forward.
function drawHitSpark(sb,hit,age,tint,detail,contrast,reduced){
  const heavy=!!(hit.critical||hit.finisher||hit.charge>=2);
  const R=(.73+.35*clamp(hit.weight??.4)+(heavy?.33:0))*(detail?1:.74);
  const F=sb.forward,Rt=sb.right,Up=sb.up;
  const a=hit.angle||0,dx=Math.sin(a),dz=Math.cos(a);
  // Renderer.forward points toward the camera. Lift the spark just off the
  // foe's front surface so a broad torso cannot hide the first impact frame.
  const offset=(hit.height??1)>1.2?.56:.40;
  const cx=hit.x+dx*.08+F[0]*offset,cy=(hit.height??1)+F[1]*offset,cz=hit.z+dz*.08+F[2]*offset;
  const heading=Math.atan2(dx*Up[0]+dz*Up[2],dx*Rt[0]+dz*Rt[2]);
  const dir=k=>[Rt[0]*Math.cos(k)+Up[0]*Math.sin(k),Rt[1]*Math.cos(k)+Up[1]*Math.sin(k),Rt[2]*Math.cos(k)+Up[2]*Math.sin(k)];
  const style=hit.impactStyle,slash=style==='slash'||style==='counter',pierce=style==='pierce';
  const th=heading+(slash?Math.PI*.5-(hit.finisher?.68:.23):0);
  const fade=(1-age)**1.6*contrast,snap=1-clamp((age-.1)/.47);
  const white=light(tint[0],1.27*fade),rim=light(tint[1],.74*fade);
  sb.billboard(cx,cy,cz,R*(.35+.78*snap),pierce?'cross':'spark4',white,th);
  if(!detail||reduced)return;
  sb.billboard(cx,cy,cz,R*1.6,'glow',light(tint[1],.32*fade));
  sb.axial(cx,cy,cz,...dir(th),R*(.56+.42*snap)*(pierce?1.42:1),R*.074*(1-age),'streak',white,rim);
  if(heavy){
    sb.billboard(cx,cy,cz,R*(.54+1.85*age**.55),'ring',light(tint[0],.58*fade));
    sb.axial(cx,cy,cz,...dir(th+1.32),R*(.42+.30*snap),R*.07*(1-age),'streak',white,rim);
  }
  const n=heavy?7:pierce?3:4;
  for(let i=0;i<n;i++){
    const spread=(i/(n-1)-.5)*(pierce?1.02:slash?3.6:5.4);
    const d=dir(heading+spread),speed=.73+.19*(i%3);
    const rad=R*(.16+speed*(1-(1-age)**3));
    const fall=age*age*.38;
    sb.axial(cx+d[0]*rad,cy+d[1]*rad-fall,cz+d[2]*rad,
      d[0],d[1]-age*.34,d[2],R*(.13+.17*speed)*(1-age),R*.037,'streak',white,light(tint[1],0));
  }
}

export function drawMonsterImpact(sb,hit,detail,contrast=1,reduced=false){
  const age=clamp(hit.progress/.79);
  if(age>=1)return;
  const {x,z,angle=0,height=.94,impactStyle:style}=hit;
  const tint=(style==='slash'&&tints[hit.impactElement])||tints[style]||tints.force;
  if(!hit.periodicHit)drawHitSpark(sb,hit,age,hit.look&&(lookTints[hit.look]||lookTints[hit.look.split('+')[0]])||tint,detail,contrast,reduced);
  detail=detail&&!reduced;
  if(reduced&&hit.periodicHit)return;
  const charge=clamp(hit.charge/3);
  const finish=Number(!!hit.finisher);
  const reach=(.95+.5*clamp(hit.weight)+.32*charge+.22*finish)*(1+.34*age);
  const strength=contrast*(reduced?.85:1.1)*(1-age)**1.2*(hit.periodicHit?.46:1);
  const edge=light(tint[0],strength*(.89+.12*charge));
  const body=light(tint[1],strength*.79);
  const after=light(tint[1],strength*.29);
  const forwardX=Math.sin(angle),forwardZ=Math.cos(angle);
  const camera=sb.forward||[0,0,0];
  const offset=height>1.2?.44:.35;
  // Coordinates are relative to the contact, with a horizontal axis beside
  // the strike and a second axis along the strike. No motif is a floor decal.
  const at=(across,up,along)=>[
    x+reach*(forwardX*along+forwardZ*across)+offset*camera[0],
    height+reach*up+offset*camera[1],
    z+reach*(forwardZ*along-forwardX*across)+offset*camera[2]
  ];
  const axial=(across,up,along,side,rise,forward,length,width,sprite,head=edge,tail=body)=>{
    sb.axial(...at(across,up,along),forwardX*forward+forwardZ*side,rise,forwardZ*forward-forwardX*side,
      reach*length,reach*width,sprite,head,tail);
  };

  switch(style){
    case 'slash': {
      const drop=.16+.35*finish+.10*charge;
      sb.ribbon([at(-.60,drop,-.13),at(-.19,.10,.055),at(.24,-.07,.16),at(.65,-drop,.19)],
        [.023,.21+.065*charge,.15,.025].map(width=>width*reach),[after,edge,body,after],'trail');
      if(detail)
        axial(.18,-.07,-.18,1,-drop,.30,.42,.073,'streak',body,after);
      break;
    }
    case 'pierce':
      axial(0,.015,.14,0,0,1,.64+.18*charge,.057,'streak');
      if(detail){
        axial(-.11,.13,.06,-.24,.19,1,.35,.042,'streak',body,after);
        axial(.12,-.065,.11,.25,-.12,1,.32,.042,'streak',body,after);
      }
      sb.billboard(...at(0,.025,.13),reach*.21,'spark4',edge,age*.6);
      break;
    case 'shock': {
      const bend=Math.sin(x*8.1+z*4.4)>0?1:-1;
      const knee=at(bend*.13,.13,-.10);
      sb.ribbon([at(0,-.21,-.54),knee,at(-bend*.16,.01,.20),at(bend*.10,.40,.47)],
        reach*.10,[after,edge,edge,body],'trail');
      if(detail){
        sb.ribbon([knee,at(bend*.36,.16,.12),at(bend*.47,.34,.24)],reach*.052,[body,edge,after],'trail');
        sb.ribbon([knee,at(-bend*.31,.22,.06),at(-bend*.44,.12,.38)],reach*.047,[edge,body,after],'trail');
      }
      break;
    }
    case 'fire':
      axial(0,.23+age*.24,.09,.03,1,.16,.36,.22,'flame',body,edge);
      if(detail){
        for(const side of [-1,1])
          sb.billboard(...at(side*(.14+age*.54),.40+age*.42,.22),reach*.19,'mote',body,side*age);
      }
      break;
    case 'frost':
    case 'water': {
      const ice=style==='frost';
      const sprite=ice?'shard':'drop';
      for(const side of [-1,1])
        sb.billboard(...at(side*(.16+.45*age),.13+age*.32,.12),reach*(ice?.30:.22),sprite,edge,side*(.74+age*.35));
      if(detail)sb.billboard(...at(0,.23+age*.37,.13),reach*.25,sprite,body,-age*.45);
      break;
    }
    case 'spirit':
    case 'familiar': {
      const familiar=style==='familiar';
      const reachSide=familiar?.29:.36;
      sb.billboard(...at(0,.06,.06),reach*.39,'orb',edge);
      for(const side of [-1,1])
        axial(side*reachSide*(.66+age),.09+age*.13,.09,side*.61,familiar?.67:.30,1,
          .30,.14,familiar?'feather':'petal',detail?edge:body,after);
      break;
    }
    case 'counter':
      axial(0,.06,.09,.08,.18,1,.62,.084,'bolt');
      axial(0,.07,.08,1,.02,-.11,.39,.069,'trail',edge,after);
      if(detail)sb.billboard(...at(0,.08,.12),reach*.42,'spark6',body,-.14);
      break;
    default:
      sb.billboard(...at(0,.14,.06),reach*.53,'spark4',edge,.21);
      if(detail)axial(0,.02,.19,0,.17,1,.35,.13,'streak',body,after);
      break;
  }
  if(hit.critical)
    sb.billboard(...at(0,.20,.16),reach*(.48+.14*age),'spark8',light('#fff3c8',.89*strength),.48+age*.25);
}

// Status that stays on a foe: burning flames, chill frost, a frozen ice
// shell and crackling lightning. Drawn every frame as light.
export function drawEnemyStatus(sb,actors,time,clock,inView){
  for(const e of actors){
    if(e.ally||e.role==='hero'||!(e.hp>0)||inView&&!inView(e.x,e.z,2))continue;
    const s=(e.modelScale||1)*(e.boss?1.3:1),low=e.role==='shade'||e.role==='wisp',h=(low?.7:1.1)*s;
    const burning=e.kitBurn?.until>time||e.scorchedUntil>time;
    const frozen=e.frozenUntil>time?Math.min(1,(e.frozenUntil-time)*2.5):0;
    const chilled=!frozen&&e.chill>0;
    const shocked=e.shockedUntil>time?(e.shockedUntil-time)/.7:0;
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
