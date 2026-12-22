// The landings of Jacob's ladder: bright stone courts hung in the open sky,
// with one flight rising out of each and another falling away below it.
const PI=Math.PI;
const sky=(name,floor,tile,edge,shade,accent,air,light)=>({name,palette:{floor,tile,edge,stone:'#e0d6bb',shade,metal:'#d3a955',accent,roof:accent,glow:'#ffe7a8'},air,light});
// The light changes as the climb goes on: dusk, starlight, moon, dawn, heaven.
export const ladderSkies=[
  sky('해 질 녘','#6b6676','#968fa0','#342f4c','#665e80','#a2607a',{deep:[.070,.050,.125],mist:[.44,.27,.36],light:[1,.60,.36],cloud:.86,shine:.95,stars:.5},'#ffbf82'),
  sky('별이 빛나는 밤','#596378','#8590a6','#27345a','#546691','#4a74c4',{deep:[.014,.030,.085],mist:[.14,.23,.45],light:[.56,.76,1],cloud:.68,shine:.72,stars:1.15},'#b9d8ff'),
  sky('달무리','#5f757c','#8ea6aa','#28444f','#597a89','#3f9aa4',{deep:[.012,.052,.078],mist:[.17,.39,.45],light:[.74,1,.95],cloud:.76,shine:.84,stars:.8},'#c9fff0'),
  sky('새벽','#897f88','#bbaca8','#463c58','#857792','#d38a86',{deep:[.13,.10,.21],mist:[.62,.45,.52],light:[1,.76,.56],cloud:.92,shine:1.12,stars:.28},'#ffd9b0'),
  sky('하늘빛','#a69f8f','#d3c8ab','#5a5461','#9d9484','#d8b565',{deep:[.20,.27,.44],mist:[.62,.63,.68],light:[1,.86,.58],cloud:.94,shine:.72,stars:.12},'#fff0c2')
];
export const ladderSky=rung=>ladderSkies[Math.min(ladderSkies.length-1,Math.floor((rung-1)/5))];
const halls=[
  {name:'여덟 모 층계참',banks:[[-7.2,4.2],[-4.2,8.2],[4.2,8.2],[7.2,4.2]],posts:[[-4.4,-2.6],[4.4,-2.6],[-4.4,2.8],[4.4,2.8]]},
  {name:'네 날개 층계참',banks:[[-7.6,3.9],[-3.7,3.9],[-3.7,8.9],[3.7,8.9],[3.7,3.9],[7.6,3.9]],posts:[[-6.3,0],[6.3,0]]},
  {name:'긴 층계참',banks:[[-8,4.6],[-6,6.4],[6,6.4],[8,4.6]],posts:[[-3.4,-3.6],[3.4,-.2],[-3.4,3.4]]},
  {name:'허리 좁은 층계참',banks:[[-7.4,6.9],[-5.2,7.6],[-1.6,5.4],[1.6,5.4],[5.2,7.6],[7.4,6.9]],posts:[[-5.2,-4.4],[5.2,4.2]]},
  {name:'모난 층계참',banks:[[-7.8,3.6],[-1.4,9.2],[1.4,9.2],[7.8,3.6]],posts:[[-5.4,.2],[0,-3.9],[5.4,.2]]}
];
const bethel={name:'벧엘',banks:[[-9,4.4],[-7.2,7.8],[-3.4,10.6],[3.4,10.6],[7.2,7.8],[9,4.4]],posts:[]};
export function ladderCourt(form,kind){
  const hall=kind==='boss'?bethel:halls[((form%halls.length)+halls.length)%halls.length];
  const sections=hall.banks.map(([z,w])=>[z,-w,w]);
  const halfX=Math.max(...hall.banks.map(b=>b[1])),halfZ=-hall.banks[0][0];
  const rim=[...sections.map(([z,l])=>[l,z]),...sections.map(([z,,r])=>[r,z]).reverse()],edges=[],strips=[];
  rim.forEach(([x,z],i)=>{const [u,v]=rim[(i+1)%rim.length];if(x!==u||z!==v)edges.push({x,z,u,v})});
  for(let i=1;i<sections.length;i++){
    const [az,al,ar]=sections[i-1],[bz,bl,br]=sections[i];
    if(bz!==az)strips.push({az,bz,al,ar,dl:(bl-al)/(bz-az),dr:(br-ar)/(bz-az)});
  }
  const contains=(x,z)=>strips.some(s=>z>=s.az&&z<=s.bz&&x>=s.al+s.dl*(z-s.az)&&x<=s.ar+s.dr*(z-s.az));
  const fits=(x,z,w,d)=>[-1,1].every(a=>[-1,1].every(b=>contains(x+a*w/2,z+b*d/2)));
  return {halfX,halfZ,kind,shape:0,variant:0,edges,strips,contains,fits,portal:(dx,dz,inset=.67)=>({x:dx*(halfX-inset),z:dz*(halfZ-inset)}),plan:{name:hall.name},name:hall.name,posts:hall.posts,ladder:true};
}
export const stairHalf=1.95;
const rise=.40,run=.52,flight=19;
const stepAt=(court,i)=>({y:.12+i*rise,z:-court.halfZ-.42-i*run});
// The height underfoot at a depth of the court: a tread at a time.
export function stairHeight(court,z){
  const up=z<0,past=Math.abs(z)-court.halfZ-.42+run*.5;
  if(past<=0)return 0;
  const n=past/run,i=Math.floor(n),lift=Math.min(1,(n-i)/.55),climb=lift*lift*(3-2*lift);
  return up?(i?.12+(i-1+climb)*rise:.12*climb):-(i?.18+(i-1+climb)*rise:.18*climb);
}
export function buildLadder(g,court,p,sky,{rung,kind,pillar,lamp,disk,segment,lightSpots,canWalk,pavementPatch}){
  const {halfZ}=court,boss=kind==='boss';
  // Parapets stay low toward the viewer; the foundation falls away in courses.
  for(const {x,z,u,v} of court.edges){
    const length=Math.hypot(u-x,v-z),nx=(z-v)/length,nz=(u-x)/length,rear=nx+nz*.88<-.34;
    const north=z===v&&z===-halfZ,south=z===v&&z===halfZ,gap=north||south;
    const rail=(ax,az,bx,bz)=>{
      const l=Math.hypot(bx-ax,bz-az);if(l<.05)return;
      const h=rear?.62:.24;
      g.push();g.translate((ax+bx)/2,0,(az+bz)/2);g.rotateY(Math.atan2(bx-ax,bz-az));
      g.box(-.04,h/2,0,.30,h,l+.02,p.shade);g.box(-.04,h+.04,0,.42,.09,l+.04,p.stone);
      g.box(.118,h*.55,0,.014,.05,l,p.metal);
      if(rear)for(let i=0,n=Math.max(1,Math.round(l/1.3));i<n;i++){
        const o=(i+.5)*l/n-l/2;g.box(.115,h*.5,o,.02,h*.56,l/n*.62,p.edge);g.box(.128,h*.5,o,.014,h*.32,.07,p.metal);
      }
      g.pop();
    };
    g.push();g.translate((x+u)/2,0,(z+v)/2);g.rotateY(Math.atan2(u-x,v-z));
    g.box(-.12,-.09,0,.62,.17,length+.05,p.stone);g.box(-.12,-.22,0,.56,.09,length+.05,p.metal);
    g.box(-.02,-.72,0,.55,.92,length+.05,p.shade);g.box(-.10,-1.24,0,.66,.12,length+.06,p.tile);
    g.box(.16,-1.95,0,.5,1.3,length-.1,p.edge);g.box(.1,-2.63,0,.58,.1,length-.1,p.shade);
    for(let i=0,n=Math.max(1,Math.round(length/1.55));i<n;i++){
      const o=(i+.5)*length/n-length/2,w=length/n;
      g.box(-.31,-.72,o,.03,.62,w*.56,p.edge);g.box(-.33,-.72,o,.03,.44,w*.13,p.metal);
      g.box(.36,-3.2-.25*(i%3),o,.42,1.3+.5*(i%3),w*.58,p.edge);
    }
    g.pop();
    if(gap){
      rail(x,z,x+Math.sign(u-x)*(length/2-stairHalf),z);rail(u-Math.sign(u-x)*(length/2-stairHalf),v,u,v);
    }else rail(x,z,u,v);
    segment(x,z,u,v,.19);
  }
  for(const {x,z} of court.edges){
    g.taper(x,-.09,z,.43,.43,.18,p.stone,10);g.taper(x,-.72,z,.36,.36,1.05,p.shade,10);
    g.taper(x,-1.95,z,.30,.33,1.3,p.edge,8);g.taper(x,.3,z,.24,.24,.62,p.shade,10);g.taper(x,.66,z,.31,.31,.11,p.stone,10);
  }
  // The flight upward turns from stone to light, a slab at a time.
  const mix=(a,b,t)=>'#'+[0,1,2].map(i=>Math.round(parseInt(a.slice(1+i*2,3+i*2),16)*(1-t)+parseInt(b.slice(1+i*2,3+i*2),16)*t).toString(16).padStart(2,'0')).join('');
  for(let i=0;i<flight;i++){
    const {y,z}=stepAt(court,i),t=Math.min(1,.16+i/9),w=stairHalf*(1-.018*i);
    g.box(0,y-.1,z,w*2,.2,run*.94,mix(p.tile,'#fff3cb',t));
    g.box(0,y+.012,z+run*.38,w*2,.03,.09,mix(p.metal,'#fffdf0',t));
    if(i<9)g.box(0,y-.36,z-.02,w*1.9,.34,run*.7,mix(p.edge,'#d9c08a',t*.7));
    for(const side of [-1,1])if(i%3===1){
      g.box(side*(w+.13),y+.24,z,.2,.8,.2,mix(p.stone,'#fff6d6',t));g.box(side*(w+.13),y+.68,z,.3,.08,.3,mix(p.metal,'#fffdf0',t));
      g.ball(side*(w+.13),y+.84,z,.1,.13,.1,sky.light);
    }
  }
  for(let i=0;i<9;i++){
    const z=halfZ+.42+i*run,y=-.18-i*rise,t=i/9;
    g.box(0,y-.1,z,stairHalf*2-.1*i,.2,run*.94,mix(p.tile,p.edge,t));
    if(i<5)g.box(0,y+.012,z+run*.38,stairHalf*2-.1*i,.03,.08,mix(p.metal,p.edge,t));
  }
  for(const [z,face] of [[-halfZ+.1,1],[halfZ-.1,-1]])for(const side of [-1,1]){
    const x=side*(stairHalf+.42),h=face>0?1.5:.62;
    g.box(x,.16,z,.78,.32,.78,p.edge);g.box(x,h/2+.2,z,.52,h,.52,p.stone);g.box(x,h+.24,z,.7,.12,.7,p.metal);
    g.taper(x,h+.42,z,.17,.27,.24,p.metal,8);g.ball(x,h+.6,z,.17,.25,.17,sky.light);
    disk(x,z,.44);lightSpots.push({x,z:z+.25*face,y:h+.7,radius:face>0?5.8:4.4,color:sky.light});
  }
  for(const [x,z] of court.posts)if(canWalk(x,z,.7))pillar(x,z,boss?2.3:1.35+.35*((x>0)+(z>0)),(rung+x+z)%3<1);
  const corners=boss?[[-7.9,-4.6],[7.9,-4.6],[-7.9,4.6],[7.9,4.6]]:court.strips.length===5?[[-7.4,-2.4],[7.4,2.4]]:[[-court.halfX+1.6,-1],[court.halfX-1.6,1]];
  for(const [x,z] of corners)lamp(x,z,6.6);
  // A compass of inlaid stone: four winds, as the promise ran (창 28:14).
  const y=.012,R=boss?3.7:2.5;
  pavementPatch(g,0,0,R,R*.94,y,p.metal,40);pavementPatch(g,0,0,R-.09,(R-.09)*.94,y+.004,p.shade,40);
  pavementPatch(g,0,0,R*.74,R*.70,y+.008,p.metal,40);pavementPatch(g,0,0,R*.74-.06,R*.70-.06,y+.012,p.floor,40);
  for(let i=0;i<8;i++){
    const a=i*PI/4,l=i%2?R*.52:R*.92,w=i%2?.17:.25,s=Math.sin(a),c=Math.cos(a);
    g.tri([[s*l,y+.02,c*l],[c*w,y+.02,-s*w],[0,y+.02,0]],i%2?p.accent:p.stone);
    g.tri([[s*l,y+.02,c*l],[0,y+.02,0],[-c*w,y+.02,s*w]],i%2?p.shade:p.metal);
  }
  for(let i=0;i<4;i++)g.box(0,y+.004,-halfZ+1.2+i*.62,1.5-.14*i,.012,.13,i%2?p.metal:p.stone);
}
// 하나님의 사자가 그 위에서 오르락 내리락하고. Figures of light on the stairs.
function messengers(court,t,still){
  const time=still?3:t,length=flight-1.5;
  return Array.from({length:6},(_,k)=>{
    const up=k%2===0,phase=(time*(.044+.007*(k%3))+k*.187)%1,i=(up?phase:1-phase)*length,{y,z}=stepAt(court,i);
    return {x:(up?-.95:.95)+.14*Math.sin(k*2.1),y:y+.10+(still?0:.05*Math.sin(time*2.2+k)),z,up,beat:still?.4:.5+.5*Math.sin(time*2.3+k*1.7),k};
  });
}
export function animateLadder(r,court,sky,t,still=false){
  for(const {x,y,z,up,beat} of messengers(court,t,still)){
    if(r.inView&&!r.inView(x,z,1.6,y+.9))continue;
    const s=1.18,back=z+(up?.13:-.13),b=up?1:-1;
    r.taper(x,y+.10*s,z,.27*s,.19*s,.20*s,'#ffe9b8',10);r.taper(x,y+.40*s,z,.19*s,.10*s,.42*s,'#fff4d6',10);
    r.taper(x,y+.70*s,z,.12*s,.13*s,.20*s,'#fffaea',8);r.ball(x,y+.92*s,z,.095*s,.115*s,.095*s,'#ffe3c2');
    r.ball(x,y+.95*s,z+(up?.03:-.03),.105*s,.10*s,.10*s,'#e9c67d');
    // Two arched wings, layered from the shoulder out to the long feathers.
    for(const side of [-1,1]){
      const lift=.12*beat,at=(u,v,d=.05)=>[x+side*u*s,y+(v+lift*u*1.6)*s,back+b*d*s];
      const root=at(.05,.74,0),rim=[at(.20,1.06),at(.40,1.20,.08),at(.62,1.10,.13),at(.66,.80,.13),at(.54,.52,.10),at(.36,.30,.07),at(.17,.20,.03),at(.04,.40,0)];
      for(let i=1;i<rim.length;i++)r.tri([root,rim[i-1],rim[i]],['#fffaf0','#f6e6c4','#e6cf9f'][Math.min(2,Math.floor(i/2.5))]);
    }
  }
}
// Light on the flight: it is quiet in battle and opens with the way upward.
export function ladderGlow(sb,court,sky,t,locked,inView,lit,still=false){
  const open=locked?.62:1,breathe=still?1:.93+.07*Math.sin(t*1.3),k=open*breathe;
  const gold='#ffefc6',top=stepAt(court,flight-1.2);
  const n=Math.hypot(rise,run),dy=rise/n,dz=-run/n,middle=stepAt(court,8.5),half=8.6*n;
  sb.axial(0,middle.y+.5,middle.z,0,dy,dz,half,3.1,'glow',lit(gold,.34*k),lit(gold,.12*k));
  for(const side of [-1,1])sb.axial(side*(stairHalf+.05),middle.y+.10,middle.z,0,dy,dz,half,.13,'glow',lit(gold,1.05*k),lit('#ffd98c',.55*k));
  for(let i=0;i<flight;i+=1){
    const {y,z}=stepAt(court,i);
    if(inView&&!inView(0,z,3,y))continue;
    const wave=still?.5:.5+.5*Math.sin(t*1.7-i*.55);
    sb.axial(0,y+.05,z+run*.40,1,0,0,stairHalf,.10,'glow',lit('#ffe7ac',(.26+.035*i+.42*wave*wave)*k));
  }
  // The top step is never seen: the flight passes into light.
  for(const [size,power] of [[9,.5],[5.4,.75],[3,.9]])sb.billboard(0,top.y+.7,top.z,size,'glow',lit(gold,power*k));
  sb.decal(0,.05,-court.halfZ+1.1,3.3,'glow',lit(sky.light,.30*k),0,2.2);
  for(const {x,y,z,beat} of messengers(court,t,still)){
    if(inView&&!inView(x,z,2,y+.9))continue;
    sb.billboard(x,y+.75,z,2.5+.25*beat,'glow',lit('#ffdf9c',.30*open));
  }
}

// The pillar at Bethel, set upright and anointed (창 28:18), in the village:
// a gilded ladder stands on the dais and its head is lost in light.
export const bethelPillar={x:-3.55,z:9.1,radius:1.02};
const pillarRise=5.1,pillarLean=.95;
export function buildBethelPillar(g,p,{disk,objects,lightSpots}){
  const {x,z,radius}=bethelPillar;
  g.taper(x,.06,z,radius+.3,radius+.3,.12,p.edge,12);g.taper(x,.16,z,radius,radius+.05,.14,'#c9b088',12);g.taper(x,.245,z,radius-.12,radius-.1,.04,'#e6d3a4',12);
  // The ladder behind, the anointed stone before it.
  const foot=z-.18,rails=Math.hypot(pillarRise,pillarLean);
  for(const side of [-1,1]){
    g.push();g.translate(x+side*.46,.24+pillarRise/2,foot-pillarLean/2);g.rotateX(-Math.atan2(pillarLean,pillarRise));
    g.box(0,0,0,.115,rails,.115,'#e8c778');g.box(0,0,.062,.05,rails,.012,'#fff0c4');g.pop();
  }
  for(let i=0;i<11;i++){const k=(i+.7)/11.4;g.box(x,.24+pillarRise*k,foot-pillarLean*k,.86,.085,.14,i%2?'#f3dda2':'#e9cb85');g.box(x,.24+pillarRise*k+.046,foot-pillarLean*k,.80,.012,.10,'#fff4d2')}
  g.push();g.translate(x-.62,0,z+.46);g.rotateY(.45);
  for(const [y,w,d,h,turn,color] of [[.52,.52,.42,.58,0,'#8d8576'],[1.0,.45,.37,.42,.16,'#a09786'],[1.29,.32,.27,.18,-.12,'#e0c27a']]){
    g.push();g.translate(0,y,0);g.rotateY(turn);g.box(0,0,0,w,h,d,color);g.pop();
  }
  g.box(.05,1.1,.2,.09,.42,.025,'#ffe19a');g.box(-.1,.92,.215,.05,.5,.025,'#ffd67e');
  g.pop();
  for(let i=0;i<7;i++){const a=i*.9+.3;g.ball(x+Math.sin(a)*(radius+.05),.17,z+Math.cos(a)*(radius+.05),.12,.09,.11,i%2?'#a89c86':'#8c8371')}
  disk(x,z,radius+.04);
  lightSpots.push({x,z:z+.5,y:2.1,radius:3.8,color:'#ffe7ac'});
  objects.push({type:'ladder',label:'야곱의 사다리',x,z:z+radius+.72,signHeight:1.05});
}
export function pillarGlow(sb,t,inView,lit,still=false){
  const {x,z}=bethelPillar,foot=z-.18;
  if(inView&&!inView(x,z,4,2))return;
  // A light climbs the rungs, one after another.
  for(let i=0;i<11;i++){
    const k=(i+.7)/11.4,wave=still?.4:Math.max(0,Math.sin(t*1.5-i*.55))**3;
    sb.axial(x,.30+pillarRise*k,foot-pillarLean*k+.08,1,0,0,.86,.11,'glow',lit('#ffe9b0',.25+1.1*wave));
  }
  const y=.24+pillarRise,far=foot-pillarLean;
  for(const [size,power,color] of [[4.6,.34,'#ffd68a'],[2.5,.62,'#ffe9b6'],[1.2,.8,'#fffbe9']])sb.billboard(x,y+.05,far,size,'glow',lit(color,power));
  sb.axial(x,y+1.5,far-.28,0,.985,-.17,2.6,.5,'glow',lit('#fff1c6',.5),lit('#ffe3a0',0));
}
