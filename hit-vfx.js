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

// 타격 불꽃: the hit spark action games put on every contact. A white-hot
// star pops at full size on the first frames, a thin cut line or cross rays
// slice through the body, a shock ring snaps outward, and heavy blows add
// radial speed lines. Everything sits on the camera side of the foe so it
// reads over the body, not behind it.
function drawHitSpark(sb,hit,age,tint,detail){
  const heavy=!!(hit.critical||hit.finisher||hit.charge>=2);
  const w=clamp(hit.weight??.4);
  const R=(.85+.5*w+(heavy?.4:0))*(detail?1:.75);
  const F=sb.forward||[0,0,1],Rt=sb.right||[1,0,0],Up=sb.up||[0,1,0];
  // On the struck foe's body, nudged past its middle along the blow so the
  // burst sits on the monster and not on the pilgrim who swung.
  const ang=hit.angle||0,past=.18;
  const cx=hit.x+Math.sin(ang)*past-F[0]*.3,cy=(hit.height??1)-.1-F[1]*.3,cz=hit.z+Math.cos(ang)*past-F[2]*.3;
  const snap=age<.16?1:Math.max(0,1-(age-.16)/.5);
  const fade=(1-age)**1.5;
  const seed=Math.sin(hit.x*12.9898+hit.z*78.233)*43758.5453,r=seed-Math.floor(seed);
  const white=light('#ffffff',1.25*fade),core=light(tint[0],1.05*fade),rim=light(tint[1],.85*fade);
  // Soft glow behind, then the hard star on top.
  sb.billboard(cx,cy,cz,R*1.25*(1-.35*age),'glow',light(tint[1],.38*fade));
  sb.billboard(cx,cy,cz,R*(.5+1.05*snap),'spark4',white,r*1.5);
  sb.billboard(cx,cy,cz,R*(.35+.8*snap),'spark8',core,r*1.5+.39);
  sb.billboard(cx,cy,cz,R*(.45+2.1*age**.55),'ring',light(tint[0],.8*(1-age)**2.2));
  // A screen-space direction, diagonal like a real cut.
  const th=(r>.5?1:-1)*(.42+.42*r);
  const dir=k=>[Rt[0]*Math.cos(k)+Up[0]*Math.sin(k),Rt[1]*Math.cos(k)+Up[1]*Math.sin(k),Rt[2]*Math.cos(k)+Up[2]*Math.sin(k)];
  const style=hit.impactStyle;
  if(style==='slash'||style==='counter'){
    const d=dir(th);
    sb.axial(cx,cy,cz,...d,R*(1.15+.6*age),R*.13*(1-age)**.8,'streak',white,rim);
    if(heavy){const d2=dir(th+Math.PI/2.6);sb.axial(cx,cy,cz,...d2,R*(.95+.5*age),R*.1*(1-age),'streak',core,rim)}
  }else{
    const d=dir(th*.4),d2=dir(th*.4+Math.PI/2);
    sb.axial(cx,cy,cz,...d,R*(.9+.55*age)*(style==='pierce'?1.4:1),R*.07*(1-age),'streak',white,rim);
    sb.axial(cx,cy,cz,...d2,R*(.6+.4*age),R*.06*(1-age),'streak',core,rim);
  }
  if(heavy&&detail){
    // Radial speed lines burst out of the contact like an impact frame.
    for(let i=0;i<10;i++){
      const k=i/10*Math.PI*2+r*3,d=dir(k),rad=R*(.55+1.9*age**.7);
      sb.axial(cx+d[0]*rad,cy+d[1]*rad,cz+d[2]*rad,...d,R*(.32+.25*(i%3)/2)*(1-age*.6),R*.035,'streak',light(tint[0],1.2*fade),light(tint[1],0));
    }
  }
}

export function drawMonsterImpact(sb,hit,detail,contrast){
  const age=clamp(hit.progress/.79);
  if(age>=1)return;
  const {x,z,angle=0,height=.94,impactStyle:style}=hit;
  const tint=(style==='slash'&&tints[hit.impactElement])||tints[style]||tints.force;
  if(!hit.periodicHit)drawHitSpark(sb,hit,age,hit.look&&(lookTints[hit.look]||lookTints[hit.look.split('+')[0]])||tint,detail);
  const charge=clamp(hit.charge/3);
  const finish=Number(!!hit.finisher);
  const reach=(.95+.5*clamp(hit.weight)+.32*charge+.22*finish)*(1+.34*age);
  const strength=contrast*1.2*(1-age)**1.2*(hit.periodicHit?.55:1);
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
