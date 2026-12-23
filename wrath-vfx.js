import {packColor,hexColor} from './sprite-batch.js';
import {spawn} from './particles.js';
import {TAU,clamp} from './fx-shape.js';
import {wallGate} from './boss-wrath.js';
// What the warnings on the floor are waiting for: stones and stars on their
// way down, a sword raised behind the pilgrim, chains drawn tight, a wall of
// light with one door. Nothing here decides a hit.
const light=(hex,k)=>{const [r,g,b]=hexColor(hex);return packColor(r*k,g*k,b*k)};
const paint=(hex,a,k=1)=>{const [r,g,b]=hexColor(hex);return packColor(r*k*a,g*k*a,b*k*a,a)};
const rand=(a,b)=>a+Math.random()*(b-a);
const at=(p,angle,forward,right=0)=>({x:p.x+Math.sin(angle)*forward+Math.cos(angle)*right,z:p.z+Math.cos(angle)*forward-Math.sin(angle)*right});
const landed=new WeakSet();

// One falling thing. It is highest when its warning opens and touches the
// floor on the instant the blow lands, so its height is a second clock.
function falling(sb,s,p,t,kind,reduced){
  const drop=1-p,y=.3+8.6*drop**1.55,lean=kind==='star'?2.9*drop:.5*drop;
  const x=s.x+lean,z=s.z-lean*.55,big=.62+.20*s.radius;
  const shade=clamp((p-.1)/.8);
  sb.decal(s.x,.128,s.z,s.radius*(1.1+.5*shade),'dot',paint('#07040d',.50*shade),0);
  if(p<.10&&!reduced)return;
  const trail=kind==='star'?['#fff3ff','#b27bff']:kind==='fire'?['#fff0bd','#ff6a22']:['#ffd9b0','#a8433a'];
  const long=reduced?.7:1.5+1.3*p,dir=[-lean/Math.max(.2,drop)*.26,-1,lean*.55/Math.max(.2,drop)*.26];
  sb.axial(x-dir[0]*long*.8,y+long*.8,z-dir[2]*long*.8,...dir,long,big*(kind==='star'?.32:.48),'comet',light(trail[0],.95),light(trail[1],.1));
  if(kind==='star'){
    sb.billboard(x,y,z,big*2.1,'spark8',light('#fff2ff',.95),t*3+s.x);
    sb.billboard(x,y,z,big*2.9,'glow',light('#b27bff',.55));
    return;
  }
  // The body itself is a solid rock, drawn with the fighters.
  if(kind==='fire'){
    sb.billboard(x,y,z,big*3.1,'glow',light('#ff7a2a',.70));
    for(let i=0;i<4;i++){
      const a=i*TAU/4+t*7,q=big*.34;
      sb.billboard(x+Math.sin(a)*q,y+.28*big,z+Math.cos(a)*q,big*1.25,'flame',light(i%2?'#ffd58a':'#ff8a3a',.62),.2*Math.sin(t*17+i),1.5);
    }
  }else sb.billboard(x,y,z,big*2.1,'glow',light('#c8553f',.34));
}
function fallingAt(s,p,kind){
  const drop=1-p,lean=.5*drop;
  return {x:s.x+lean,y:.3+8.6*drop**1.55,z:s.z-lean*.55,size:.62+.20*s.radius,kind};
}
// Twelve uneven corners, twenty facets. Lit like any other body in the room.
const phi=(1+Math.sqrt(5))/2;
const corners=[[-1,phi,0],[1,phi,0],[-1,-phi,0],[1,-phi,0],[0,-1,phi],[0,1,phi],[0,-1,-phi],[0,1,-phi],[phi,0,-1],[phi,0,1],[-phi,0,-1],[-phi,0,1]]
  .map((c,i)=>c.map(v=>v*(.43+.13*Math.sin(i*5.3+1))));
const facets=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];
const tones={stone:['#6d5a5c','#8b7470','#574649','#a58c80'],fire:['#3a1a1c','#5b2320','#2a1218','#d2541f']};
function rock(g,q,t){
  const tone=tones[q.kind];
  g.push();g.translate(q.x,q.y,q.z);g.rotateY(t*2.1+q.x);g.rotateX(t*3.4+q.z);
  g.scale(q.size*.62,q.size*.56,q.size*.60);
  facets.forEach((f,i)=>g.tri(f.map(n=>corners[n]),tone[i%7===3?3:i%3]));
  g.pop();
}
// Links slide in from both ends and lock on the beat.
function chain(sb,s,p,reduced){
  const n=11,half=s.range/2,open=reduced?0:(1-clamp(p/.86))**1.6;
  for(let i=0;i<n;i++){
    const u=(i+.5)/n*2-1,far=u*half+Math.sign(u||1)*open*4.2;
    const q=at(s,s.angle,half+far),flat=i%2;
    const y=.24+.55*open+.05*Math.sin(i*2.1),k=.25+.75*p;
    sb.axial(q.x,y,q.z,Math.sin(s.angle),0,Math.cos(s.angle),.62,flat?.13:.30,'ring',paint('#1d1230',.86*k));
    sb.axial(q.x,y+.04,q.z,Math.sin(s.angle),0,Math.cos(s.angle),.55,flat?.10:.25,'ring',light('#c9a4ff',.85*k));
  }
}
// Fire gathers under a furrow before it opens.
function furrow(sb,s,p,t,color){
  for(let i=0;i<6;i++){
    const q=at(s,s.angle,(i+.5)*s.range/6),beat=.5+.5*Math.sin(t*13+i*2.3+s.x);
    sb.billboard(q.x,.18+.24*p,q.z,(.34+.5*p)*(.8+.3*beat),'flame',light(color,(.16+.52*p*p)*(.7+.3*beat)),(beat-.5)*.4,1.35);
  }
}
function horns(sb,s,p,reduced){
  const run=reduced?1:clamp(p/.9)**1.7,q=at(s,s.angle,run*s.range*.5),y=.7;
  const a=Math.sin(s.angle),c=Math.cos(s.angle),k=.3+.7*p;
  sb.axial(q.x,y,q.z,a,.12,c,1.35,.34,'comet',paint('#2b0c12',.9*k),paint('#2b0c12',0));
  sb.axial(q.x+a*.12,y+.05,q.z+c*.12,a,.12,c,1.15,.22,'comet',light('#ffe0c0',.95*k),light('#ff4a3c',.1));
}
function basin(sb,s,p,t){
  const outer=!!s.innerRadius,hex=outer?'#8fd4ff':'#ff8a62',n=outer?10:6;
  const reach=outer?(s.innerRadius+s.radius)/2:s.radius*.55;
  for(let i=0;i<n;i++){
    const a=i*TAU/n+t*(outer?-.5:.8),beat=.5+.5*Math.sin(t*9+i*1.7);
    const x=s.x+Math.sin(a)*reach,z=s.z+Math.cos(a)*reach;
    sb.decal(x,.137,z,(.9+.7*beat)*(outer?1.4:1),'waterRipple',light(hex,(.12+.34*p)*(1-.5*beat)),a);
    sb.billboard(x,.3+.7*p*beat,z,.32+.44*p,'wisp',light(hex,.12+.46*p*p),0,1.7);
  }
}
function wall(sb,h,t,p,moving){
  const frame=h.frame;if(!frame)return;
  const k=moving?1:.30+.5*p,tall=moving?2.7:.6+1.9*p;
  for(const s of frame){
    if(!(s.range>.05))continue;
    const q=at(s,s.angle,s.range/2),ux=Math.sin(s.angle),uz=Math.cos(s.angle),half=s.range/2;
    // One curtain, brightest at the floor and gone at the top.
    for(const [high,hex,gain] of [[tall*1.25,'#a84e14',.80],[tall*.8,'#f0a83c',.62],[tall*.33,'#ffe9ae',.50]])
      sb.plane(q.x,.08,q.z,ux*half,0,uz*half,0,high,0,'trail',light(hex,gain*k));
    const n=Math.max(1,Math.round(s.range/.8));
    for(let i=0;i<n;i++){
      const b=at(s,s.angle,(i+.5)*s.range/n),beat=.5+.5*Math.sin(t*11+i*2.7);
      sb.billboard(b.x,.35+tall*(.26+.20*beat),b.z,.5+.3*beat,'wisp',light('#ffe6a8',.46*k*(1.1-.6*beat)),(beat-.5)*.4,2.1);
    }
    sb.axial(q.x,.2,q.z,ux,0,uz,half,.15,'trail',light('#fff3cc',.95*k));
  }
  // The open door: two bright posts and a lintel, always in the safe colour.
  const g=wallGate(h.wall,h.u||0),side=h.wall.angle+Math.PI/2;
  for(const sign of [-1,1]){
    const q=at(g,side,sign*1.08);
    sb.plane(q.x,1.25,q.z,sb.right[0]*.17,sb.right[1]*.17,sb.right[2]*.17,0,1.25,0,'ray',light('#66ffe0',1.05));
    sb.billboard(q.x,2.42,q.z,.5,'spark4',light('#e6fffa',.95));
  }
  sb.axial(g.x,2.4,g.z,Math.sin(side),0,Math.cos(side),1.1,.09,'streak',light('#a4fff0',.9));
}
// The blade a shadow is about to swing, over its head.
function sword(sb,h,p){
  const s=h.shapes[0],a=s.angle,lift=1.75+.45*Math.min(1,p*1.6),x=h.ghost.x-Math.sin(a)*.25,z=h.ghost.z-Math.cos(a)*.25;
  const k=.25+.75*p;
  sb.axial(x,lift+.35,z,-Math.sin(a)*.62,.8,-Math.cos(a)*.62,1.05,.19,'comet',light('#f4e6ff',1.05*k),light('#b27bff',.2));
  sb.billboard(x,lift+1.05,z,.35+.75*clamp((p-.6)/.3)*(1-clamp((p-.92)/.08)),'spark4',light('#ffffff',.9*k));
  sb.decal(h.ghost.x,.127,h.ghost.z,1.7,'smoke',paint('#140a22',.62),a);
}

export function drawWrath(sb,list,now,t,inView,reduced=false,quality=1){
  let budget=quality<.75?12:26;
  for(const h of list||[]){
    if(budget<=0||sb.limit-sb.n<240)return;
    const p=clamp((now-h.from)/Math.max(.05,h.land-h.from));
    if(h.wall){wall(sb,h,t,p,now>=h.land);budget-=6;continue}
    if(h.ghost){if(!inView||inView(h.ghost.x,h.ghost.z,2,1))sword(sb,h,p);budget--;continue}
    for(const s of h.shapes){
      if(budget--<=0)break;
      const mid=s.type==='dangerLane'?at(s,s.angle,s.range/2):s;
      if(inView&&!inView(mid.x,mid.z,s.type==='dangerLane'?s.range/2+1:s.radius+1.5,2))continue;
      if(h.id==='chains')chain(sb,s,p,reduced);
      else if(h.id==='rows')furrow(sb,s,p,t,'#ff9a3c');
      else if(h.id==='pincers')horns(sb,s,p,reduced);
      else if(h.id==='tides')basin(sb,s,p,t);
      else falling(sb,s,p,t,h.id==='stars'?'star':h.id==='embers'?'fire':'stone',reduced);
    }
  }
}
// A dark copy of the pilgrim stands behind the pilgrim (롬 6:6 옛 사람).
function shadeOf(h,hero,now){
  h.shade??={...hero,x:h.ghost.x,z:h.ghost.z,y:0,angle:h.shapes[0].angle,move:0,dash:0,charge:0,skillPose:0,hit:0,squash:0,mounted:false,
    weapon:'greatsword',companion:null,moment:null,utility:null,windup:0,attack:1,attackStage:'gather',attackPhase:0,combo:3,expression:'alert'};
  h.shade.attackPhase=clamp((now-h.from)/Math.max(.05,h.land-h.from));
  return h.shade;
}
export function drawWrathBodies(g,list,now,t,hero,drawModel,tint){
  for(const h of list||[]){
    const p=clamp((now-h.from)/Math.max(.05,h.land-h.from));
    if(h.ghost){tint(g,.93,()=>drawModel(g,shadeOf(h,hero,now),t));continue}
    if(h.id!=='stones'&&h.id!=='embers')continue;
    if(p>=.10)for(const s of h.shapes)rock(g,fallingAt(s,p,h.id==='embers'?'fire':'stone'),t);
  }
}
export function drawWrathGhosts(g,list,now,hero,drawModel){
  for(const h of list||[])if(h.ghost)g.ghost(h,'#b27bff',.62+.38*clamp((now-h.from)/.5),mesh=>drawModel(mesh,shadeOf(h,hero,now),h.from));
}
// Landing: rubble, sparks and a scar, once for each blow.
export function stepWrath(list,now,quality=1,reduced=false){
  if(reduced)return;
  for(const h of list||[]){
    if(h.wall||now<h.land-.034||landed.has(h))continue;
    landed.add(h);
    const n=(h.shapes.length>3?.34:1)*quality;
    for(const s of h.shapes){
      if(s.type==='dangerLane'){
        for(let i=0;i<10*n;i++){
          const q=at(s,s.angle,rand(0,s.range),rand(-s.radius,s.radius)*.7),up=rand(2.4,6.6);
          spawn({x:q.x,y:.2,z:q.z,vx:rand(-.6,.6),vy:up,vz:rand(-.6,.6),gravity:-11,life:rand(.35,.62),size:rand(.12,.24),end:.04,
            sprite:h.id==='rows'?'flame':'shard',color:'#fff6e6',to:h.info.color,k:1.05,floor:.14,spin:rand(-7,7)});
        }
        continue;
      }
      const stone=h.id==='stones';
      for(let i=0;i<(stone?13:8)*n;i++){
        const a=Math.random()*TAU,v=rand(2.2,6);
        spawn({x:s.x,y:.35,z:s.z,vx:Math.sin(a)*v,vy:rand(3.5,8),vz:Math.cos(a)*v,gravity:-17,drag:.5,floor:.15,life:rand(.55,.95),fade:.5,
          size:rand(.15,.34),end:.10,sprite:stone?'debris':'shard',color:stone?'#8d7168':'#fff6ff',to:stone?'#3a2a2e':h.info.color,cover:stone?.95:0,k:1,spin:rand(-9,9)});
      }
      spawn({x:s.x,y:.13,z:s.z,size:.5,end:s.radius*2.3,sprite:'shock',mode:'d',color:'#fff4e2',to:h.info.color,k:.85,life:.30,fadeIn:.02,fade:1.3});
      if(!s.innerRadius)spawn({x:s.x,y:.1,z:s.z,size:1.1,end:.5,sprite:'ray',mode:'r',aspect:3.4,color:'#fff2e0',to:h.info.color,k:.62,life:.26,fadeIn:.02});
    }
  }
}
