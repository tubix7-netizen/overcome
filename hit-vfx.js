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

// A bright contour reads against both pale masonry and dark costumes. Use
// the impact normal in view space, so the incoming side stays correct as
// the camera orbits. Keep these strokes off the path of ground warnings.
function impactPlane(sb,hit,side=1) {
  const f=sb.forward,r=sb.right,u=sb.up;
  const angle=hit.angle||0,dx=Math.sin(angle),dz=Math.cos(angle);
  const ax=dx*r[0]+dz*r[2],ay=dx*u[0]+dz*u[2];
  const len=Math.hypot(ax,ay);
  const c=len>.01?side*ax/len:0,s=len>.01?side*ay/len:side;
  const h=hit.height??.95,lift=hit.targetBoss?.72:h>1.4?.57:.45;
  const x=hit.x+f[0]*lift,y=h+f[1]*lift,z=hit.z+f[2]*lift;
  const at=(along,across)=>{
    const right=along*c-across*s,up=along*s+across*c;
    return [x+right*r[0]+up*u[0],y+right*r[1]+up*u[1],z+right*r[2]+up*u[2]];
  };
  return {at,angle:Math.atan2(s,c)};
}

// The two broken brackets mark where a blow came from. They recoil toward
// the hero, then break outwards. An arrow strikes a narrower point.
export function drawHeroImpact(sb,hit,reduced=false,detail=true){
  const age=clamp(hit.progress/.94);
  if(age>=1)return;
  const {at,angle}=impactPlane(sb,hit,-1);
  const power=.68+.32*clamp(hit.weight??.5);
  const kick=reduced?0:1-(1-age)**3;
  const fade=(1-age)**1.6*power*(reduced?.62:1);
  const ink=packColor(.12*fade,.026*fade,.038*fade,.93*fade);
  const rim=light('#ff483e',1.2*fade),hot=light('#ffe2b5',1.25*fade);
  const thin=hit.projectile;
  const radius=thin?.55:.72;
  for(const side of [-1,1]){
    const h=side*radius;
    const line=[at(.39-.20*kick,h*(.10+.35*kick)),at(.36-.03*kick,h*(.52+.34*kick)),at(.21+.23*kick,h*(.89+.33*kick))];
    sb.ribbon(line,[.19,.18,.025],ink,'groundStroke');
    sb.ribbon(line,[.115,.108,.02],[hot,rim,rim],'trail');
    if(!reduced&&detail)sb.billboard(...at(.42+.45*kick,h*(.44+.50*kick)),.28*fade,'shard',rim,angle-side*.86,1.48);
  }
  sb.billboard(...at(.42-.27*kick,0),(.9-.48*kick)*power,thin?'spark4':'spark6',hot,angle);
  if(!reduced)sb.billboard(...at(.31,0),1.24*power,'glow',light('#fe492e',.44*fade));
}

// At arm's length a strike may point almost straight into the camera. Work
// on the contact plane so even those strikes keep a readable edge. A brief
// dark underprint separates the hot shape from the enemy's lit silhouette.
const callingTints={
  sword:['#fff5c7','#ffac4f'],greatsword:['#ffedb2','#ff782c'],
  bow:['#edfffb','#56e5e7'],scales:['#fff1ff','#b37aff'],wand:['#fffbd2','#5ee4a1']
};
const bellTints=['#efffff','#5deaff'];
const HALF_PI=Math.PI*.5;
function drawContact(sb,hit,tint,age,detail,contrast,reduced){
  const {at,angle}=impactPlane(sb,hit);
  const style=hit.impactStyle;
  const guarded=hit.guarded,arrow=style==='pierce',spirit=style==='spirit'||style==='familiar';
  const blade=style==='slash'||style==='counter',cleave=blade&&hit.weapon==='greatsword';
  const heavy=!!(hit.critical||hit.finisher||hit.charge>=2||hit.killed);
  const weight=clamp(hit.weight??.4);
  const size=(.82+.24*weight+(heavy?.18:0)+(hit.targetBoss?.12:0))*(detail?1:.79);
  const direction=hit.direction||([2,4].includes(hit.combo)?-1:1);
  // The stroke appears complete at contact, then splits as the sparks
  // overtake it. No per-frame randomness during a held impact frame.
  const release=reduced?0:1-(1-age)**3;
  const punch=1-clamp((age-.09)/.48),fade=contrast*(1-age)**1.38;
  const full=hit.charge>=3&&!reduced&&detail;
  const hard=light(tint[0],fade),rim=light(tint[1],fade*.85),dim=light(tint[1],fade*.24);
  const ink=packColor(.065*fade,.036*fade,.095*fade,.89*fade);
  const cut=blade?direction*(cleave?.83:hit.finisher?1.07:1.31):0;
  const along=Math.cos(cut),across=Math.sin(cut);
  const mark=(i,j)=>at(size*(i*along-j*across),size*(j*along+i*across));
  const center=at(0,0),k=detail&&!reduced&&hit.critical;
  const accent=k?'spark8':arrow?'flare':spirit?'wardBloom':style==='shock'?'hex':'spark4';
  if(detail&&!reduced){
    sb.billboard(...center,size*1.55,'glow',light(tint[1],.23*fade));
    if((heavy||cleave)&&punch>.02)
      sb.billboard(...center,size*(1.5+.76*release),'burst',light(k?'#ffca63':tint[1],.78*punch),angle+cut);
  }
  if(blade||arrow){
    // A blade sweeps across the target, a shaft pierces in the direction
    // of travel. A parry sends the short edge back toward the attacker.
    const half=(arrow?1.19:cleave?1.21:.99)*(.53+.47*punch);
    const drift=release*(style==='counter'?-.48:arrow?.39:.22);
    const bend=arrow?0:cleave?.15:.07;
    const path=[mark(drift-half,bend),mark(drift-.09,-bend*.32),mark(drift+half*.42,-bend*.14),mark(drift+half,bend*.36)];
    const width=(arrow?.123:cleave?.236:.178)*size*(.53+.47*punch);
    if(detail)sb.ribbon(path,[.012,width*1.86,width*1.53,.008],ink,'groundStroke');
    sb.ribbon(path,[.008,width,.79*width,.006],[dim,hard,rim,rim],full?'groundStroke':'trail');
    if(detail&&!reduced){
      if(arrow){
        const front=.12+.55*release,spread=.22+.46*release;
        sb.billboard(...mark(front,0),size*.43,'ring',rim,angle,2.6*spread+.74);
        for(const side of [-1,1])
          sb.ribbon([mark(front-.4,side*spread),mark(front+.09,side*spread*.45),mark(front+.14,side*.10)],
            [.01,.081,.018],[dim,rim,hard],'trail');
      }else{
        const gap=(cleave?.18:.084)+release*(cleave?.38:.19);
        sb.ribbon([mark(-.67,gap),mark(-.04,gap*.71),mark(.37,gap*.85)],
          [.01,cleave?.138:.066,.01],[dim,rim,hard],'trail');
      }
    }
  }else if(spirit){
    const count=detail&&!reduced?5:2;
    for(let i=0;i<count;i++){
      const a=(i+.16)*2*Math.PI/count+release*.48,d=size*(.12+.51*release);
      sb.billboard(...at(d*Math.cos(a),d*Math.sin(a)),size*(.27-.11*age),
        style==='familiar'?'feather':'petal',i%2?rim:hard,angle+a-HALF_PI,1.68);
    }
  }else if(style==='shock'){
    const gap=.22+.41*release;
    for(const sign of [-1,1]){
      const branch=[at(0,0),mark(sign*.13,sign*.35),mark(sign*.35,sign*.22),mark(sign*(.46+gap),sign*gap)];
      if(detail)sb.ribbon(branch,[.13,.22,.14,.014],ink,'groundStroke');
      sb.ribbon(branch,[.045,.13,.075,.018],[rim,hard,rim,dim],'trail');
      if(detail&&!reduced)sb.billboard(...branch[3],size*.35,'shard',hard,angle-.4+age,.81);
    }
  }else if(style==='force'){
    sb.billboard(...center,size*(.39+release*1.29),'ring',rim,angle,1.1);
  }else{
    // A plume or shards sit above the point of contact in world space.
    const icy=style==='frost'||style==='water';
    const count=detail&&!reduced?3:2;
    for(let i=0;i<count;i++){
      const side=(i-(count-1)*.5)*2/count;
      const gap=side*(.21+.56*release)*size;
      sb.billboard(center[0]+gap*sb.right[0],center[1]+(.33-.14*Math.abs(side))*release,center[2]+gap*sb.right[2],
        size*(icy?.37:.60),icy?style==='water'?'drop':'shard':'flame',side?rim:hard,-side*(.51+age*.45),1.28);
    }
  }
  sb.billboard(...center,size*(.52+.52*punch)*(reduced?.74:1),accent,hard,angle+cut);
  if(!detail||reduced)return;
  // Full charges punch two notched facets out of the contact, opening
  // across a cut, downrange from an arrow or outward from a spell. Keep
  // these short and deterministic through hit-stop, with no screen flash.
  if(full&&age<.68&&!guarded){
    const swell=1-(1-clamp(age/.38))**3;
    const intensity=contrast*(1-age/.68)**1.21;
    const edge=light(tint[1],1.28*intensity);
    for(const side of [-1,1]){
      const shift=blade?.13*side:arrow?.34:.04;
      const gap=side*(.12+.45*swell),flare=side*(.23+.66*swell);
      const facet=[mark(shift-.49*swell,gap),mark(shift+.05,flare),mark(shift+.66*swell,gap*.71)];
      sb.ribbon(facet,[.019,.23,.008],ink,'groundStroke');
      sb.ribbon(facet,[.009,.122,.006],[edge,light(tint[0],intensity),edge],'groundStroke');
    }
  }
  // Guarded blows shed splinters backward from a curved shell. The crown
  // collapses when poise is broken, so this reads differently from a crit.
  if(guarded){
    const d=.31+.49*release;
    const shield=[at(-.09,-d),at(-.37,-.57*d),at(-.42,0),at(-.37,.57*d),at(-.09,d)];
    sb.ribbon(shield,[.012,.14,.20,.14,.012],ink,'groundStroke');
    sb.ribbon(shield,[.008,.063,.088,.063,.008],[dim,hard,rim,hard,dim],'trail');
  }
  // Deterministically uneven slivers fly forward and drop. Their width
  // shrinks before their length, leaving a few needle tips after the spark.
  const n=guarded?5:arrow?4:heavy||cleave?7:spirit?2:4;
  const seed=(Number(hit.targetId)||0)*.97+(hit.combo||0)*.78;
  for(let i=0;i<n;i++){
    const jitter=Math.sin(seed+i*8.23);
    const offset=((i+.5)/n-.5)*(arrow?1.84:blade?3.6:5.54)+jitter*.17;
    const a=offset+(guarded?Math.PI:0);
    const d=size*(.19+(.88+.21*jitter)*release);
    const dx=Math.cos(a),dy=Math.sin(a);
    const p=at(dx*d,dy*d);
    p[1]-=age*age*.56;
    const wide=i%3===0;
    const span=(wide?.26:.127)*size*(1-age*.71);
    sb.billboard(...p,span,wide?'shard':'lens',wide?rim:hard,
      angle+a-(wide?HALF_PI:0),wide?1.19:1);
    if((wide||heavy)&&age<.71){
      const tail=(.34+.14*jitter)*size*(1-age);
      const back=at(dx*(d-tail),dy*(d-tail));back[1]-=age*age*.35;
      sb.ribbon([back,p],[.006,.048+.013*weight],[dim,wide?rim:hard],'trail');
    }
  }
  if(k){
    const gap=size*(.38+.46*release);
    const sun=light('#ffb732',.98*fade);
    // Two opposed golden facets bracket the hot core, with a narrow
    // horizontal reflection that remains level as the character turns.
    sb.billboard(...center,2.33*size,'lens',sun,0,.125*punch+.024);
    for(const side of [-1,1]){
      const point=at(0,0).map((v,i)=>v+sb.right[i]*gap*side);
      sb.billboard(...point,.24*size,'shard',sun,0,1.44);
    }
  }
}
export function drawMonsterImpact(sb,hit,detail,contrast=1,reduced=false){
  const age=clamp(hit.progress/.79);
  if(age>=1)return;
  const style=hit.impactStyle;
  const look=hit.look&&(lookTints[hit.look]||lookTints[hit.look.split('+')[0]]);
  const weapon=style==='slash'||style==='force'||style==='pierce'||style==='shock'||style==='spirit';
  const bell=hit.weapon==='sword'&&hit.charge===3&&hit.combo===4;
  const tint=look||tints[hit.impactElement]||(bell&&bellTints)||(weapon&&callingTints[hit.weapon])||tints[style]||tints.force;
  if(hit.periodicHit||hit.tick){
    if(!reduced){
      const {at}=impactPlane(sb,hit);
      sb.billboard(...at(0,.18*age),.42*(1-age),style==='fire'?'flame':'spark4',light(tint[1],.65*contrast*(1-age)));
    }
    return;
  }
  drawContact(sb,hit,tint,age,detail,contrast*(reduced?.69:1),reduced);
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
