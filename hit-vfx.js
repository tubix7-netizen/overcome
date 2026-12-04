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

function light(hex,strength){
  const [r,g,b]=hexColor(hex);
  return packColor(r*strength,g*strength,b*strength);
}

export function drawMonsterImpact(sb,hit,detail,contrast){
  const age=clamp(hit.progress/.79);
  if(age>=1)return;
  const {x,z,angle=0,height=.94,impactStyle:style}=hit;
  const tint=(style==='slash'&&tints[hit.impactElement])||tints[style]||tints.force;
  const charge=clamp(hit.charge/3);
  const finish=Number(!!hit.finisher);
  const reach=(.75+.41*clamp(hit.weight)+.28*charge+.17*finish)*(1+.28*age);
  const strength=contrast*(1-age)**1.33*(hit.periodicHit?.55:1);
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
