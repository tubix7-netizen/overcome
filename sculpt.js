// Closed, smooth-shaded surfaces for the common combat actors. The loft rings
// follow anatomical landmarks so the geometry can deform between joint poses.
const tau = Math.PI * 2;
const clamp = (x, lo=0, hi=1) => Math.min(hi, Math.max(lo, x || 0));
const mix = (a, b, x) => a+(b-a)*x;
const ease = t => { const u=clamp(t); return u*u*(3-2*u); };
const between = (t, from, until) => ease((t-from)/(until-from));

function node(g, point, fn, x=0, y=0, z=0) {
  g.push();
  g.translate(...point);
  if (z) g.rotateZ(z);
  if (y) g.rotateY(y);
  if (x) g.rotateX(x);
  fn();
  g.pop();
}

function loft(profile, count=12, contour=null) {
  const positions=[], indices=[];
  for (let ring=0;ring<profile.length;ring++) {
    const [y,rx,rz,z=0,x=0]=profile[ring];
    for (let j=0;j<count;j++) {
      const angle=tau*j/count;
      const p=[x+rx*Math.sin(angle),y,z+rz*Math.cos(angle)];
      positions.push(...(contour ? contour(p,angle,ring) : p));
    }
  }
  for (let i=0;i<profile.length-1;i++) for(let j=0;j<count;j++) {
    const a=i*count+j,b=i*count+(j+1)%count;
    indices.push(a,b,a+count,b,b+count,a+count);
  }
  const top=(profile.length-1)*count;
  for (let i=1;i<count-1;i++) indices.push(0,i+1,i,top,top+i,top+i+1);
  const normals=new Float32Array(positions.length);
  for(let i=0;i<indices.length;i+=3){
    const a=3*indices[i],b=3*indices[i+1],c=3*indices[i+2];
    const u=positions[b]-positions[a],v=positions[b+1]-positions[a+1],w=positions[b+2]-positions[a+2];
    const x=positions[c]-positions[a],y=positions[c+1]-positions[a+1],z=positions[c+2]-positions[a+2];
    const normal=[v*z-w*y,w*x-u*z,u*y-v*x];
    for(let n=0;n<3;n++)for(const k of [a,b,c])normals[k+n]+=normal[n];
  }
  for (let i=0;i<normals.length;i+=3) {
    const length=Math.hypot(normals[i],normals[i+1],normals[i+2])||1;
    for(let j=0;j<3;j++) normals[i+j]/=length;
  }
  return {positions:new Float32Array(positions),normals,indices:new Uint16Array(indices)};
}

const sphere=loft([
  [-1,.008,.008],[-.866,.5,.5],[-.50,.866,.866],[0,1,1],[.50,.866,.866],[.866,.5,.5],[1,.008,.008]
],12);
function draw(g, shape, color, x=0,y=0,z=0,sx=1,sy=1,sz=1) {
  g.push();
  if(x||y||z)g.translate(x,y,z);
  if(sx!==1||sy!==1||sz!==1)g.scale(sx,sy,sz);
  g.mesh(shape.positions,shape.normals,shape.indices,color);
  g.pop();
}

const tunic=loft([
  [-.18,.196,.145,.006],[-.06,.219,.152,.013],[.12,.198,.154,.004],
  [.31,.240,.176,.012],[.50,.294,.184,.008],[.585,.311,.165,.001],
  [.638,.240,.127,.005],[.69,.120,.099,.013],[.718,.072,.077,.012]
],12);
const waist=loft([[-.10,.214,.160],[-.075,.226,.174],[.034,.208,.165],[.06,.199,.150]],12);
const topSleeve=loft([[-1,.78,.82],[-.82,1.04,.98],[-.43,1.03,1],[-.10,.83,.87],[.08,.54,.63]],10);
const lowerSleeve=loft([[-1,.62,.66],[-.88,.67,.73],[-.42,.93,1],[.02,.83,.84]],10);
const handShape=loft([[-.106,.036,.043,.018],[-.066,.066,.050,.012],[-.010,.067,.054],[.040,.049,.043],[.057,.036,.034]],10);
const longBoot=loft([[-.13,.069,.072,.010],[-.105,.092,.092,.013],[.015,.106,.102],[.24,.097,.112,.012],[.29,.077,.085,.005]],12);
const footShape=loft([[-.086,.045,.080,.044],[-.061,.092,.152,.050],[-.013,.095,.159,.047],[.042,.082,.133,.025],[.088,.065,.073,.002]],12);
const bevel=loft([[-.10,.60,.60],[-.066,.89,.87],[-.018,1,.98],[.020,1,1],[.064,.87,.86],[.105,.56,.58]],12);
const mantle=loft([[-.073,.81,.74],[-.039,1,.97],[.030,1,1],[.102,.79,.82],[.149,.40,.43],[.170,.01,.01]],12);
const pouch=loft([[-.11,.051,.037],[-.080,.075,.060],[.033,.081,.063],[.085,.059,.051],[.105,.048,.036]],10);
const neck=loft([[-.015,.089,.085],[.051,.083,.079],[.122,.088,.081],[.143,.104,.093]],10);
const face=loft([
  [.117,.049,.049,.029],[.126,.087,.077,.027],[.157,.114,.106,.024],
  [.218,.145,.134,.018],[.282,.159,.143,.005],[.347,.163,.137,-.005],
  [.417,.153,.119,-.011],[.467,.101,.085,-.017],[.477,.035,.034,-.012]
],16,(p,a,i) => {
  // Nose, cheek and chin are part of a single mesh.
  const front=Math.max(0,Math.cos(a));
  p[2]+=(i===4?.039:i===3?.032:i===2?.011:.008)*front**7;
  p[2]+=(i===3?.014:0)*front*(1-front)*4;
  return p;
});
const hair=loft([
  [.148,.070,.074,-.040],[.184,.119,.114,-.039],[.281,.160,.154,-.023],
  [.381,.181,.153,-.004],[.445,.161,.128,.000],[.482,.109,.097,-.012],[.496,.022,.021,-.013]
],16,(p,a,i) => {
  const front=Math.max(0, Math.cos(a));
  const raise=[.201,.173,.117,.034,0,0,0][i]*front;
  p[1]+=raise+.022*Math.sin(3*a+.32)*(1-i/8);
  p[2]+=.004*Math.cos(5*a)*front;
  return p;
});
const lock=loft([[-.067,.014,.012,.013],[-.016,.049,.036,.022],[.044,.063,.040,.008],[.093,.047,.043,-.016],[.115,.012,.014,-.018]],8);
const circlet=loft([[0,.147,.129],[.024,.161,.138],[.033,.152,.130]],14);

const colors = {
  hero: {coat:'#2b6572',pants:'#37434d',sleeve:'#668a8c',gold:'#ca9f66',goldLight:'#f5d592',hide:'#594645',wrapping:'#b6aba0',metal:'#83a9ad',dark:'#223d4b',mantle:'#c08b54',scarf:'#bc5749',edge:'#ffd08b',cloth:'#e0bf91',inner:'#987e66',skin:'#cf906c',skinLight:'#e5ae7e',hair:'#322a32',hairLight:'#614641',iris:'#516b6e'},
  shadow: {coat:'#4f4d66',pants:'#353344',sleeve:'#807b94',gold:'#9d889b',goldLight:'#d2b2c5',hide:'#483e4d',wrapping:'#ada4b4',metal:'#9a8ba0',dark:'#362f42',mantle:'#80728a',scarf:'#9a627e',edge:'#c8a0b8',cloth:'#8c7d91',inner:'#55485f',skin:'#a48791',skinLight:'#c9a1ad',hair:'#332c3d',hairLight:'#514356',iris:'#d4a6c7'},
  oracle: {coat:'#6d5076',pants:'#40334e',sleeve:'#8e6d99',gold:'#bea183',goldLight:'#eac7b4',hide:'#594551',wrapping:'#a396a5',metal:'#9b87a2',dark:'#382d46',mantle:'#9981a2',scarf:'#83657b',edge:'#e8af9b',cloth:'#956683',inner:'#524059',skin:'#98768d',skinLight:'#d6a2ad',hair:'#3a2a45',hairLight:'#625073',iris:'#ffcba2'}
};

function stroke(a) {
  const attack = clamp(a.attack);
  const p=1-attack;
  if(!attack)return {power:0,sweep:0,lift:0,follow:0};
  const force=clamp((a.strikeCharge||0)/3);
  const combo=a.combo||1;
  const direction=combo%2===0?-1:1;
  const impact=between(p,0,.29);
  const follow=1-between(p,.54,1);
  const actionWeight=(.72+.28*force)*follow;
  const turnWithStroke=clamp(a.strikeDash?1.28:1,0,1.28);
  return {
    power:actionWeight,
    sweep:actionWeight*direction*mix(-.82,1.28,impact)*turnWithStroke,
    lift:actionWeight*(a.skillPose?mix(-.84,-1.38,impact):
      combo===3?mix(-1.95,-.10,impact):mix(-1.16,.08+force*.15,impact)),
    follow:Math.sin(Math.PI*clamp(p*1.18))*follow
  };
}

function footMotion(phase, m, side) {
  const p=(phase+ (side>0?.5:0))%1;
  if(p<.58) return {lift:0,z:mix(.52,-.50,p/.58)*m,rock:mix(-.13,.21,p/.58)*m};
  const swing=(p-.58)/.42;
  return {lift:Math.sin(swing*Math.PI)*.31*m,z:mix(-.50,.52,ease(swing))*m,rock:Math.sin(swing*Math.PI)*-.29*m};
}

function leg(g,p,s,hip,phase,m,dash,recoil,pose,mounted) {
  const foot=mounted?{z:.17,lift:0,rock:.13}:footMotion(phase,m,s);
  const hipX=s*(.161+.045*m);
  const footX=mounted?s*.49:hipX;
  const y=mounted?hip-.66:.112+foot.lift+.13*dash;
  const z=mounted?-.16:foot.z+(s<0?.18:-.14)*(1-m)+s*(.18+pose.follow*.2)*pose.power-s*.32*dash;
  const hY=hip-.01;
  const dy=y-hY,dz=z,span=Math.hypot(dy,dz)||1;
  const bend=Math.sqrt(Math.max(.008,.459*.459-span*span/4));
  const knee=[mounted?s*.49:hipX+s*.015,hY+.5*dy+dz/span*bend,dz*.5-dy/span*bend];
  const upper=Math.atan2(-knee[2],hY-knee[1]);
  const lower=Math.atan2(knee[2]-z,knee[1]-y);
  const thighRoll=mounted?Math.atan2(knee[0]-hipX,Math.hypot(knee[1]-hY,knee[2])):s*.025;
  node(g,[hipX,hY,0],()=>draw(g,topSleeve,p.pants,0,0,0,.111,Math.hypot(knee[0]-hipX,knee[1]-hY,knee[2]),.114),upper,0,thighRoll);
  node(g,knee,()=>{
    const length=Math.hypot(knee[1]-y,z-knee[2]);
    draw(g,lowerSleeve,p.pants,0,0,0,.102,length,.110);
    draw(g,longBoot,p.hide,0,-length+.10,0,.96,.91,1);
    draw(g,bevel,p.wrapping,0,-length+.19,0,.093,.21,.095);
    draw(g,bevel,p.gold,0,-length+.213,0,.097,.096,.103);
  },lower,0,0);
  node(g,[footX,y,z],()=>{
    draw(g,footShape,p.hide);
    draw(g,footShape,p.dark,0,-.021,.013,1.035,.54,1.025);
  },foot.rock-pose.follow*s*.11-dash*.31+recoil*.12,.12*s+pose.sweep*.23);
}

const blade=loft([[.023,.021,.015],[.123,.071,.026],[.267,.070,.025],[.646,.056,.021],[.773,.034,.013],[.874,.002,.001]],6,(p,a)=>[p[0]+.018*p[1]*p[1],p[1],p[2]]);
const bladeEdge=loft([[.107,.061,.006],[.224,.062,.007],[.636,.050,.005],[.767,.028,.003],[.878,.001,.001]],4);
const guard=loft([[-.156,.021,.027],[-.08,.028,.034],[0,.036,.041],[.079,.026,.032],[.143,.012,.021]],8);
const handle=loft([[-.185,.031,.029],[-.119,.028,.027],[.001,.024,.023],[.037,.033,.030]],8);
const bowBranch=loft([[.008,.026,.027],[.173,.029,.026,.030],[.31,.024,.023,.038],[.442,.018,.017,-.027],[.54,.009,.010,-.109]],8);
const finger=loft([[-.058,.014,.019],[-.032,.023,.026],[.020,.021,.021],[.048,.009,.010,.007]],8);

function weapon(g,p,a,pose) {
  const evolved=a.evolved, edge=evolved?'#fbdfa1':'#e2e9d5';
  if(a.weapon==='bow'){
    const drawDistance=.20*clamp(a.charge)+.055*pose.power;
    for(const side of [-1,1]){
      node(g,[0,0,0],()=>draw(g,bowBranch,p.mantle),0,0,side===1?0:Math.PI);
      g.beam(0,.54*side,-.109,0,0,-.113-drawDistance,.0054,edge);
    }
    if(drawDistance>.040){
      g.beam(0,.004,-.11-drawDistance,0,.004,.34,.008,edge);
      g.beam(-.017,.004,.333,0,.004,.391,.007,edge);
      g.beam(.017,.004,.333,0,.004,.391,.007,edge);
    }
    return;
  }
  if(a.weapon==='wand'||a.weapon==='scales'||a.role==='seer'){
    const scales=a.weapon==='scales';
    draw(g,handle,p.hide,0,.09,0,scales?1.3:1,2.75,1);
    draw(g,bevel,p.gold,0,.30,0,.050,.18,.050);
    if(scales){
      g.beam(-.30,.369,0,.30,.369,0,.018,p.goldLight);
      for(const s of [-1,1]){
        const x=s*.263,z=s*pose.follow*.095;
        g.beam(x,.365,0,x-.088,.15,z,.006,p.goldLight);
        g.beam(x,.365,0,x+.088,.15,z,.006,p.goldLight);
        draw(g,mantle,p.gold,x,.158,z,.113,.53,.109);
      }
    } else {
      const col=evolved?'#b9f9d1':'#b6c8e2';
      draw(g,mantle,p.goldLight,0,.348,0,.065,.50,.063);
      draw(g,sphere,col,0,.431,0,.062,.102,.057);
      for(const s of [-1,1])g.beam(0,.337,0,s*.070,.458,0,.012,p.gold);
    }
    return;
  }
  const heavy=a.weapon==='greatsword', w=heavy?1.55:1;
  draw(g,handle,p.hide,0,0,0,w,w,w);
  draw(g,sphere,p.goldLight,0,-.164*w,0,.033*w,.042*w,.034*w);
  node(g,[0,.051,0],()=>draw(g,guard,p.gold,0,0,0,1,heavy?1.62:1,1),0,.12,Math.PI*.55);
  draw(g,blade,evolved?'#ccae7e':'#87aeb3',0,0,0,w*1.24,heavy?2.00:1.52,1.45);
  draw(g,bladeEdge,edge,0,0,.004,w*1.18,heavy?1.99:1.52,1.22);
  draw(g,bladeEdge,edge,0,0,-.005,w*1.18,heavy?1.99:1.52,1.22);
}

const shoulder=loft([[-.122,.40,.54],[-.081,.87,.93],[-.016,1,1],[.058,.88,.89],[.112,.49,.58],[.122,.244,.30]],10);
const brace=loft([[-.189,.062,.072],[-.130,.072,.081],[-.067,.088,.085],[-.042,.072,.072]],10);
function arm(g,p,a,s,m,cycle,pose,dash){
  const bow=a.weapon==='bow',caster=a.weapon==='scales'||a.weapon==='wand'||a.role==='seer';
  const c=clamp(a.charge), armed=!a.peaceful, equipped=armed&&(bow?s<0:s>0);
  let up=-.18+.58*cycle, elbow=-.66-.24*cycle;
  let spread=s*(.16+m*.13), yaw=.0;
  if(armed&&bow){
    up=-1.12-c*.13-pose.follow*.09;
    elbow=s<0?-.23:-.81-c*1.05+pose.follow*.61;
    spread=s*(.16+(s>0?c*.49:.045));yaw=(s<0?.21:-.24)-s*.30*pose.follow;
  }else if(equipped){
    up=-.32+.26*cycle+pose.lift+c*(caster?-.36:-.93)+dash*.74;
    elbow=-.61-c*.57+.27*pose.follow;
    yaw=pose.sweep*(caster?.71:1.65)-c*.36;
    spread=.21+pose.power*(.33+.36*pose.follow)+c*.29;
  }else{
    up-=pose.follow*(caster?1.02:.42)+c*.36-dash*.51;
    yaw=pose.sweep*.48;spread+=s*pose.power*.33;
    if(a.weapon==='greatsword'&&c>.02){
      up-=c*.57;
      elbow-=c*.63;
      spread+=c*.32;
    }
  }
  if(a.mounted&&!equipped&&!pose.power&&!bow){
    up=-.95;
    elbow=-.54;
    spread=s*.035;
  }
  const pickup=clamp(a.pickupPose)*(1-pose.power);
  if(s>0&&pickup){
    up=mix(up,.46,pickup);
    elbow=mix(elbow,-.10,pickup);
    spread=mix(spread,.21,pickup);
  }
  if(a.peaceful){
    const receive=clamp(a.receive);
    up=-.11-receive*.82;
    elbow=-.28-receive*.57;
  }
  node(g,[s*.286,.568,.006],()=>{
    draw(g,topSleeve,p.sleeve,0,0,0,.111,.238,.113);
    if(s<0) {
      draw(g,shoulder,p.gold,s*.021,.012,.002,.157,1.04,.157);
      draw(g,shoulder,p.metal,s*.026,.033,.004,.140,.91,.151);
      draw(g,mantle,p.goldLight,s*.049,.072,.057,.034,.21,.048);
    } else {
      draw(g,shoulder,p.coat,s*.011,.017,-.004,.135,.94,.136);
      draw(g,bevel,p.gold,0,-.155,0,.106,.3,.109);
    }
    node(g,[s*.012,-.226,.016],()=>{
      draw(g,lowerSleeve,p.skin,0,0,0,.076,.215,.076);
      draw(g,brace,p.hide,0,0,.006);
      draw(g,bevel,p.wrapping,0,-.157,0,.074,.23,.080);
      draw(g,bevel,p.gold,0,-.083,0,.079,.17,.088);
      node(g,[0,-.217,.008],()=>{
        draw(g,handShape,p.skin);
        node(g,[s*.043,-.011,.035],()=>draw(g,finger,p.skinLight),-.33,0,-s*.38);
        if(equipped){
          const bladeTilt=bow?-.07:caster?.2:mix(1.05-.94*pose.follow,-.59,c);
          const bladeRoll=caster?.13:.14+pose.sweep*.33-.77*pose.follow;
          node(g,[0,-.043,.033],()=>weapon(g,p,a,pose),bladeTilt-up-elbow,-yaw*.24,s*bladeRoll);
        }
      },pose.follow*s*.17);
    },elbow,.11*s,0);
  },up,yaw,spread);
}

const clasp=loft([[-.07,.031,.025],[-.04,.060,.027],[.023,.064,.029],[.068,.027,.022]],8);
const eyeShape=loft([[-.013,.005,.003],[-.009,.021,.009],[0,.049,.016],[.011,.028,.011],[.015,.006,.004]],8);
const hoodShape=loft([
  [.039,.095,.095,-.017],[.101,.188,.156,-.020],[.214,.183,.177,-.036],
  [.348,.192,.185,-.021],[.437,.180,.158,-.013],[.516,.093,.095,-.026],[.548,.012,.009,-.037]
],14,(p,a,i)=>{
  const front=Math.max(0,Math.cos(a));
  p[2]-=.083*front*(i>1&&i<5?1:.30);
  p[1]+=.023*Math.sin(3*a);
  return p;
});
const collar=loft([[-.047,.144,.114],[-.022,.154,.124],[.027,.167,.136],[.049,.147,.111]],14,
    (p,a,i)=>[p[0],p[1]+.017*Math.sin(a*2+i*.8),p[2]]);
const chestLeather=loft([[-.081,.210,.157],[-.052,.208,.160],[.016,.216,.166],[.047,.200,.159]],14,
    (p,a)=>[p[0],p[1]+.030*Math.sin(a),p[2]]);
const capeRings=[
  [-.54,.24,.022,-.33,-.015],[-.46,.245,.044,-.29,-.04],[-.25,.24,.049,-.255,-.035],
  [-.02,.25,.040,-.245,-.02],[.19,.265,.046,-.214],[.35,.26,.055,-.185],
  [.47,.255,.046,-.151],[.55,.26,.038,-.116],[.585,.21,.024,-.094]
];
const sashRings=[
  [-.73,.032,.005,-.27],[-.58,.060,.012,-.237],[-.38,.081,.015,-.188],
  [-.24,.088,.019,-.137],[-.12,.072,.022,-.085],[.025,.060,.025,-.044]
];
function mantleCloth(g,p,a,t,m,dash,pose){
  const curl=pose.sweep*.16+clamp(a.turn,-1,1)*.24;
  const drift=.29*m+.41*dash+pose.follow*.16;
  const broad=loft(capeRings,10,(v,angle,i)=>{
    const fade=(1-i/(capeRings.length-1))**1.4;
    v[0]+=fade*(curl+.046*Math.sin(t*4.2-i*.53+angle)*(.5+m));
    v[1]+=fade*(.06*m+.30*dash+.085*Math.cos(angle*2+t*3.6+i*.43));
    v[2]-=fade*(drift+.034*Math.sin(angle*5+i*.76));
    return v;
  });
  draw(g,broad,p.cloth);
  const hem=.18+.11*Math.abs(curl);
  for (const s of [-1,1]) {
    const fly=loft(sashRings,8,(v,angle,i)=>{
      const f=1-i/(sashRings.length-1);
      v[0]+=s*f*.11+f*(curl+.083*Math.sin(t*6.2+i*.68+s));
      v[1]+=f*(.19*m+.26*dash)-s*.036*f;
      v[2]-=f*(drift+.07*Math.sin(t*4.1+i*.9+s));
      return v;
    });
    draw(g,fly,p.scarf,s*.073,.586-s*.031,-.139,1,hem+(s>0?.77:.89),1);
  }
}

function drawHead(g,p,a,caster,t,pose,m) {
  const gaze=clamp(a.turn,-1,1)*.20;
  const breathing=.036*Math.sin(t*2.3)*(1-m);
  node(g,[0,.665,.006],()=>{
    if(a.role==='hero')g.scale(1.10,1.065,1.085);
    draw(g,neck,p.skin);
    draw(g,face,p.skinLight);
    if(caster){
      draw(g,hoodShape,p.coat);
      draw(g,face,p.dark,0,0,.013,.94,1,1);
      for(const s of [-1,1]){
        node(g,[s*.12,.229,.055],()=>draw(g,lock,p.sleeve,0,0,0,.7,1.8,.6),-.38,0,s*.18);
      }
    }else{
      draw(g,hair,p.hair);
      for(let n=0;n<5;n++){
        const x=-.132+n*.048;
        node(g,[x,.438+.026*Math.sin(n*.52),.078-.009*n],()=>draw(g,lock,n===1||n===3?p.hairLight:p.hair,0,0,0,1,1.02,1),-.42,.22,.42);
      }
      for(const s of [-1,1]){
        draw(g,sphere,p.skin,s*.148,.242,.001,.028,.053,.025);
        node(g,[s*.145,.287,.052],()=>draw(g,lock,p.hair,0,0,0,.61,1.07,.67),.18,0,s*.22);
      }
      draw(g,circlet,p.mantle,0,.366,-.012);
      draw(g,clasp,p.goldLight,-.120,.386,.103,.36,.37,.26);
    }
    const blink=Math.max(.12,1-(Math.max(0,Math.sin(t*1.51+1.1))**180)*.88);
    for(const side of [-1,1]){
      const eyeX=side*.065;
      const eyeColor=caster?p.iris:'#e8d7bb';
      const tilt=side*.13-pose.power*.14;
      node(g,[eyeX,.318,caster?.165:.144],()=>{
        draw(g,eyeShape,p.hair,0,.003,0,1,.70,.71);
        draw(g,eyeShape,eyeColor,0,0,.004,.91,.72*blink,.76);
        if(!caster){
          draw(g,sphere,p.iris,side*.003,0,.014,.017,.011*blink,.009);
          draw(g,sphere,p.goldLight,side*.002,.003,.022,.004,.005*blink,.004);
        }
      },0,side*.31,tilt);
      node(g,[eyeX,.348,.137],()=>draw(g,eyeShape,p.hair,0,0,0,.91,.64,.65),0,side*.35,tilt);
    }
    if(!caster){
      draw(g,eyeShape,'#955f58',.001,.199,.150,.61,.61,.61);
      draw(g,eyeShape,p.skinLight,-.002,.186,.144,.57,.52,.61);
    }
  },-.035+m*.109+breathing+pose.lift*.091,gaze-pose.sweep*.39,pose.follow*.064);
}

function clothingDetails(g,p,caster){
  draw(g,tunic,p.coat);
  draw(g,waist,p.hide,0,.035,0);
  draw(g,chestLeather,p.hide,0,.094,0,1,.68,1.04);
  draw(g,clasp,p.gold,.015,.107,.171,.75,.58,.77);
  if(caster) draw(g,mantle,p.cloth,0,-.060,0,.24,3,.17);
  else{
    node(g,[.183,.077,.093],()=>draw(g,pouch,p.hide),0,.42,-.21);
    draw(g,clasp,p.gold,-.086,.101,.170,.31,.40,.46);
  }
  draw(g,collar,p.scarf,0,.646,.012);
  for(const s of [-1,1]){
    node(g,[s*.109,.455,.133],()=>draw(g,lock,p.cloth,0,0,0,1.26,2.13,1.19),-.65,s*.20,-s*.62);
    node(g,[s*.170,.495,.146],()=>draw(g,bevel,p.inner,0,0,0,.037,1.04,.049),0,0,s*.43);
  }
  draw(g,clasp,p.goldLight,-.226,.501,.074,.78,.73,.73);
  draw(g,sphere,p.mantle,-.226,.501,.101,.022,.024,.015);
  for(let i=0;i<3;i++){
    node(g,[.114-i*.040,.244+i*.082,.165+i*.006],()=>draw(g,bevel,p.gold,0,0,0,.033,.132,.033),0,0,.94);
  }
}

function feathers(g,t,dash){
  for(const side of [-1,1]){
    const flutter=.17*Math.sin(t*17+side)*(.4+dash);
    node(g,[side*.166,.42,-.12],()=>{
      for(let i=0;i<5;i++){
        node(g,[side*(.18+i*.071),.13-i*.038,-.01-i*.023],()=>{
          draw(g,lock,i%2?'#c1e5d4':'#ede5be',0,0,0,1.16,3.3+i*.32,.78);
        },-.52,side*.15,side*(-1.19+i*.157));
      }
    },.14,side*(.37+flutter),side*(.23+dash*.33));
  }
}

export function drawAdventurer(g,a,t){
  const p=colors[a.role==='old_self'?'shadow':a.role==='seer'?'oracle':'hero'];
  const caster=a.role==='seer';
  const phase=a.phase||0, m=clamp(a.move), dash=clamp(a.dash), hit=clamp(a.hit);
  const pose=stroke(a);
  const wind=clamp(a.windup), charge=clamp(a.charge);
  const recoil=Math.max(hit,clamp(a.recoil),clamp(a.stagger)*.68);
  const turn=clamp(a.turn,-1,1), cycles=Math.sin(phase*tau);
  const fall=clamp(a.fall);
  const mounted=!!a.mounted, pickup=clamp(a.pickupPose)*(1-pose.power);
  const footfall=Math.cos(phase*tau*2+.36)*m;
  const crouch=.114*charge+.145*wind+.062*pose.power+.115*dash+.1*fall+(mounted?.10:.33)*pickup;
  const hip=.98+footfall*.065+.010*Math.sin(t*2.8)*(1-m)-crouch;
  const lowerYaw=pose.sweep*.23+turn*.097;
  const root=(m*.24+dash*.62)*(.78-.47*pose.power)-hit*.19+wind*.18+pose.follow*.19+pickup*.61;
  const offset=.080*pose.follow-.064*charge;
  const recoilYaw=(a.recoilAngle||0)-(a.angle||0);
  const sway=m*cycles*.025-pose.sweep*.062+.075*recoil*Math.sin(recoilYaw);
  const raising=caster?.12+Math.sin(t*2.3)*.087:0;
  const torsoSquash=clamp(.041+wind*.105+charge*.077+hit*.082-footfall*.051-pose.follow*.046,0,.19);
  node(g,[sway,raising,offset],()=>{
    node(g,[0,hip,0],()=>{
      node(g,[0,-hip,0],()=>{
        leg(g,p,-1,hip,phase,m*(1-.65*pose.power),dash,recoil,pose,mounted);
        leg(g,p,1,hip,phase,m*(1-.65*pose.power),dash,recoil,pose,mounted);
      },0,lowerYaw,0);
      node(g,[0,0,0],()=>{
        g.scale(1+torsoSquash*.56,1-torsoSquash,1+torsoSquash*.42);
        clothingDetails(g,p,caster);
        mantleCloth(g,p,a,t,m,dash,pose);
        if(a.wings&&(dash>.035||a.showWings))feathers(g,t,dash);
        drawHead(g,p,a,caster,t,pose,m);
        for(const s of [-1,1])arm(g,p,a,s,m,s*cycles*m*(1-pose.power),pose,dash);
      },root,pose.sweep*.60-turn*.24,.10*cycles*m-.19*turn+.20*recoil-.21*pickup);
    },fall*.86,0,fall*.89);
  });
}

const horseBody=loft([
  [-.84,.052,.090,.06],[-.78,.254,.235,.012],[-.63,.368,.344,.034],
  [-.42,.392,.389,.057],[-.10,.324,.371,.068],[.24,.356,.393,.046],
  [.53,.380,.392,-.017],[.69,.263,.271,-.086],[.77,.065,.142,-.05]
],12);
const horseNeck=loft([
  [-.25,.280,.256,.00],[-.09,.276,.277,.022],[.13,.244,.269,.023],
  [.33,.195,.227,.035],[.51,.158,.207,.033],[.64,.121,.143,.045]
],10);
const horseFace=loft([
  [-.33,.116,.134,.033],[-.27,.152,.146,.018],[-.14,.134,.132,.017],
  [.02,.147,.165,.015],[.19,.194,.197,.006],[.33,.158,.156,-.004],
  [.39,.096,.096,-.016]
],12);
const horseSock=loft([
  [-1.06,.074,.082,.026],[-.92,.078,.078,.009],[-.44,.057,.061,.010],
  [-.09,.088,.094,.004],[.045,.093,.096,0]
],8);
const horseHoof=loft([
  [-.063,.089,.112,.022],[-.038,.104,.115,.023],[.042,.090,.100,.013],
  [.078,.071,.085,.007]
],8);
const horseEar=loft([
  [-.025,.066,.042,0],[.038,.064,.042,.017],[.127,.045,.026,.005],[.223,.010,.013,-.016]
],7);
const horseHair=loft([
  [-.05,.059,.067],[.065,.112,.066,.025],[.22,.105,.057,.023],
  [.39,.079,.050,-.015],[.57,.047,.038,-.064],[.75,.002,.003,-.143]
],8);
const horsePad=loft([
  [-.37,.240,.027,-.017],[-.26,.285,.082,-.004],[-.05,.320,.091,.003],
  [.161,.290,.077,.012],[.292,.211,.051,-.019]
],10);
const tack={
  greatsword:{hide:'#9a533c',light:'#bb774d',mane:'#392936',blanket:'#b4443d',trim:'#ffc083'},
  wand:{hide:'#a3966c',light:'#b8ae81',mane:'#515047',blanket:'#487e65',trim:'#afe1aa'},
  scales:{hide:'#343748',light:'#54546f',mane:'#202333',blanket:'#755ba0',trim:'#caa9f4'},
  bow:{hide:'#c6c9b6',light:'#ece7cb',mane:'#c2a77b',blanket:'#397d8a',trim:'#f8e4ad'}
};

function horseLeg(g,p,side,front,m,gait,dash,bob){
  const hoofPhase=(gait+(side>0?.22:0)+(front?.55:0))%1;
  const swing=clamp((hoofPhase-.48)/.52);
  const airborne=Math.sin(Math.PI*swing)*m;
  const stride=hoofPhase<.48?mix(.45,-.43,hoofPhase/.48):mix(-.43,.45,ease(swing));
  const x=side*(front?.241:.259),z=front?.49:-.55;
  const y=.99, ankleY=.087+airborne*(front?.34:.42)-bob;
  const ankleZ=z+stride*m*(.76+dash*.26);
  const kneeY=mix(y,ankleY,.46)+airborne*.08;
  const kneeZ=mix(z,ankleZ,.42)+(front?.07:-.24)+airborne*(front?-.22:.14);
  const thighLength=Math.hypot(y-kneeY,z-kneeZ), shinLength=Math.hypot(kneeY-ankleY,kneeZ-ankleZ);
  node(g,[x,y,z],()=>{
    draw(g,topSleeve,p.hide,0,0,0,front?.13:.171,thighLength,.163);
    draw(g,sphere,p.light,0,-.103,.005,front?.115:.152,.23,.160);
  },Math.atan2(z-kneeZ,y-kneeY));
  node(g,[x,kneeY,kneeZ],()=>{
    draw(g,sphere,p.hide,0,0,0,.092,.116,.100);
    draw(g,horseSock,p.light,0,0,0,1,shinLength,1);
  },Math.atan2(kneeZ-ankleZ,kneeY-ankleY));
  node(g,[x,ankleY,ankleZ],()=>draw(g,horseHoof,p.mane),airborne*.44);
}

export function drawMountedAdventurer(g,a,t){
  const p=tack[a.weapon]||tack.bow;
  const motion=clamp(a.move), dash=clamp(a.dash), turn=clamp(a.turn,-1,1);
  const gait=((a.phase||0)+dash*.4)%1;
  const wave=Math.sin(gait*tau), weight=clamp(.78*motion+.35*dash);
  const bob=weight*(.045+wave*.105), sway=weight*.043*Math.sin(gait*tau+.4);
  g.push();
  g.translate(sway,bob,0);
  for(const s of [-1,1])for(const f of [true,false])horseLeg(g,p,s,f,weight,gait,dash,bob);
  node(g,[0,1.11,0],()=>{
    node(g,[0,0,0],()=>draw(g,horseBody,p.hide),Math.PI*.5);
    node(g,[0,.18,.49],()=>{
      draw(g,horseNeck,p.light);
      for(let j=0;j<4;j++){
        node(g,[(j%2?.058:-.074),.13+j*.145,-.20],()=>draw(g,horseHair,p.mane,0,0,0,.88,.54,.83),
          -1.95-wave*.12,-.35-Math.sin(t*5+j)*.17,.26);
      }
      node(g,[0,.597,.132],()=>{
        draw(g,horseFace,p.hide);
        draw(g,sphere,p.light,0,-.243,.066,.149,.108,.149);
        node(g,[.021,.258,.137],()=>draw(g,horseHair,p.mane,0,0,0,.72,.41,.67),1.92,0,.42);
        for(const s of [-1,1]){
          node(g,[s*.109,.334,-.062],()=>{
            draw(g,horseEar,p.hide);
            draw(g,horseEar,p.blanket,0,.021,.029,.63,.81,.54);
          },-.18+Math.sin(t*2.6+s)*.15+.20*weight,0,-s*.21);
          draw(g,sphere,'#232032',s*.157,.168,.092,.043,.049,.047);
          draw(g,sphere,p.trim,s*.175,.179,.108,.019,.018,.015);
          draw(g,sphere,p.mane,s*.109,-.214,.175,.031,.023,.021);
          g.beam(s*.151,-.143,.070,s*.145,.19,-.030,.029,p.blanket);
          draw(g,sphere,p.trim,s*.152,-.145,.075,.035,.035,.035);
        }
        g.beam(-.154,-.113,.114,.154,-.113,.114,.029,p.blanket);
      },-1.18+wave*weight*.16,-turn*.18);
    },.44-wave*weight*.11,-turn*.13);
    node(g,[0,.10,-.745],()=>{
      draw(g,horseHair,p.mane,0,0,0,1.42,1.37,1.07);
      draw(g,horseHair,p.light,.022,.094,-.045,.51,.92,.58);
    },-2.34+weight*.83,Math.sin(t*4)*.28+turn*.29,-.067);
    const raised=a.mountTier>0;
    draw(g,sphere,'#473746',0,.392,-.078,.309,.126,.407);
    draw(g,sphere,p.trim,0,.464,-.112,.266,.078,.346);
    for(const s of [-1,1]){
      node(g,[s*.338,.114,-.088],()=>{
        draw(g,horsePad,p.blanket);
        g.beam(-.228,-.30,.035,.228,-.30,.035,.028,p.trim);
        if(raised){
          g.tri([-.087,-.091,.098,0,.066,.112,.087,-.091,.098],p.trim);
          g.tri([-.087,-.091,.098,.087,-.091,.098,0,-.222,.082],'#ffdeb1');
        }
      },s*.08,s*Math.PI*.5,s*.079);
      g.beam(s*.32,.295,-.18,s*.48,-.182,-.253,.036,'#54434b');
      g.beam(s*.48,-.184,-.226,s*.48,-.198,-.092,.023,p.trim);
      g.beam(s*.16,.82,1.012,s*.26,.49,.30,.020,p.trim);
    }
    node(g,[0,-.46,-.06],()=>{
      drawAdventurer(g,{...a,move:motion*.27,dash:dash*.26},t);
    },-.058+wave*weight*.077,0,-turn*.141);
  },weight*wave*.116+dash*.025,0,-turn*.14);
  g.pop();
}

const muzzle=loft([[-.09,.057,.047,.017],[-.065,.083,.056,.011],[-.016,.115,.064],
  [.085,.131,.077,-.012],[.192,.145,.089,-.016],[.258,.098,.065,-.022]],12);
const jaw=loft([[-.045,.044,.019],[-.023,.064,.027],[.080,.075,.030],[.195,.105,.039]],10);
const horn=loft([[-.01,.031,.040],[.02,.061,.043],[.099,.048,.027,-.033],[.201,.028,.02,-.061],[.27,.002,.003,-.089]],8);
const tail=loft([[-.04,.071,.073],[.13,.10,.076],[.27,.072,.057,-.033],[.49,.055,.045,-.083],[.67,.023,.026,-.158],[.77,.004,.006,-.211]],9);
const houndRib=loft([
  [-.53,.055,.078,-.017],[-.38,.172,.176,-.013],[-.10,.204,.188,.034],
  [.20,.248,.222,.019],[.39,.213,.195,.016],[.61,.126,.147,.007]
],14);
const houndMane=loft([[-.22,.127,.136],[-.083,.211,.225,.048],[.059,.239,.229,.017],[.16,.187,.175,-.021],[.24,.129,.137,-.025]],12);

export function drawSpectralHound(g,a,t){
  const m=clamp(a.move), phase=a.phase||0, dash=clamp(a.dash), wind=clamp(a.windup);
  const hit=Math.max(clamp(a.hit),clamp(a.recoil));
  const leap=Math.max(0,Math.sin((1-clamp(a.attack))*Math.PI))*clamp(a.attack*2);
  const crouch=.154*wind;
  const altitude=Math.cos(phase*tau*2)*m*.035+leap*.15-crouch;
  const hide='#575162',stripe='#826c85',hollow='#343441',warm='#feb584';
  node(g,[0,altitude,0],()=>{
    node(g,[0,.57,0],()=>draw(g,houndRib,hide),Math.PI*.5);
    node(g,[0,.633,.201],()=>draw(g,houndMane,stripe),Math.PI*.45);
    for(const s of [-1,1])for(const front of [-1,1]){
      const hipZ=front*.30;
      const d=footMotion((phase+(front<0?.5:0)+.062)%1,m,s);
      const up=(d.z+dash*.24+.18*leap)*(front>0?.91:1.14);
      const tucked=d.lift*.95+leap*(front>0?.23:.55);
      node(g,[s*(front>0?.179:.145),.57,hipZ],()=>{
        draw(g,topSleeve,front>0?hide:stripe,0,0,0,.092,.241,.106);
        node(g,[s*.015,-.200,-.016],()=>{
          draw(g,lowerSleeve,hollow,0,0,0,.061,.278,.074);
          draw(g,footShape,hide,0,-.26,.042,.73,.78,.63);
          for(let i=-1;i<=1;i++)draw(g,finger,warm,i*.036,-.255,.099,.56,.43,.56);
        },.31+tucked*(front>0?-1.64:1.48));
      },-up,front*.08*s,front*s*.13);
    }
    node(g,[0,.824,.476],()=>{
      draw(g,sphere,hide,0,-.025,.02,.174,.146,.176);
      node(g,[0,-.077,.227],()=>draw(g,muzzle,stripe),-Math.PI*.51);
      node(g,[0,-.141,.249],()=>draw(g,jaw,hollow),-Math.PI*.51-leap*.54-wind*.18);
      draw(g,sphere,hollow,0,-.048,.282,.074,.045,.043);
      for(const s of [-1,1]){
        node(g,[s*.102,.095,-.047],()=>draw(g,horn,hollow),-.15-.1*wind,0,s*-.39);
        node(g,[s*.114,.094,-.019],()=>draw(g,horn,stripe,0,0,0,.58,.83,.5),-.12-.1*wind,0,s*-.38);
        node(g,[s*.114,.015,.121],()=>draw(g,eyeShape,warm,0,0,.0,.90,1,.87),0,s*.50,-s*.18);
        node(g,[s*.066,-.112,.252],()=>draw(g,horn,'#e0cbbb',0,0,0,.44,.25,.54),0,0,Math.PI);
      }
    },wind*.24-leap*.46+hit*.29,Math.sin(t*1.8)*.08*(1-m),0);
    node(g,[0,.613,-.43],()=>draw(g,tail,stripe),-1.25-dash*.40,Math.sin(t*5.7)*(.32+m*.21),0);
  },-.14*m-leap*.28+hit*.14,0,.11*hit+.32*clamp(a.fall));
}

const guardBody=loft([
  [-.17,.304,.215],[-.09,.304,.223],[.09,.337,.222],[.34,.45,.276,.018],
  [.54,.492,.286,.016],[.635,.393,.242,-.008],[.72,.298,.229,-.008],[.755,.134,.142,.005]
],12);
const guardPlate=loft([
  [.175,.033,.023,.266],[.212,.124,.043,.284],[.289,.267,.045,.263],
  [.440,.393,.082,.213],[.535,.380,.078,.209],[.575,.260,.047,.202],
  [.605,.120,.012,.185]
],14,(p,a,i)=>{
  p[1]+=.042*(i/6)*Math.sin(a)**2;
  p[2]+=.021*Math.cos(a*(i<4?1:3));
  return p;
});
const guardHelm=loft([[.015,.130,.133],[.046,.186,.170],[.192,.221,.189],[.309,.210,.188,-.016],[.392,.181,.164,-.022],[.429,.096,.094,-.024]],12);
const gauntlet=loft([
  [-.44,.078,.086,.041],[-.390,.135,.124,.031],[-.298,.149,.128,.012],
  [-.223,.139,.126,.006],[-.17,.121,.105],[-.025,.103,.092]
],12);
const guardMetal={rock:'#626574',rune:'#e9ab70',ion:'#fce2a4',dark:'#3e3d4b',silver:'#8e8c92',bronze:'#ba8b61'};

export function drawStoneGuard(g,a,t){
  const m=clamp(a.move), phase=a.phase||0, pose=stroke(a);
  const wind=clamp(a.windup),hit=clamp(a.hit), recoil=Math.max(clamp(a.recoil),hit);
  const p=guardMetal, y=.86-wind*.073-pose.power*.027;
  const gait=phase*tau,lean=m*.166+pose.follow*.28-.18*recoil;
  node(g,[0,0,.12*pose.follow],()=>{
    for(const s of [-1,1]){
      const foot=footMotion(phase,m,s),z=foot.z*.70-s*.18*(1-m);
      node(g,[s*.228,y-.033,0],()=>{
        draw(g,topSleeve,p.dark,0,0,0,.158,.36,.172);
        node(g,[0,-.291,0],()=>{
          draw(g,longBoot,p.rock,0,-.23,0,1.40,1.14,1.41);
          draw(g,footShape,p.silver,0,-.39,.026,1.81,1.19,1.5);
          draw(g,bevel,p.bronze,0,-.09,.008,.138,.38,.143);
        },.14+foot.lift);
      },-z*1.55,0,s*.10);
    }
    node(g,[0,y,.0],()=>{
      draw(g,guardBody,p.rock);
      draw(g,guardPlate,p.silver);
      for(const s of [-1,1]){
        const seam=[[s*.033,.445,.309],[s*.074,.472,.316],[s*.148,.46,.297],[s*.20,.51,.290],[s*.276,.52,.262]];
        for(let i=1;i<seam.length;i++)g.beam(...seam[i-1],...seam[i],.007,i%2?p.dark:p.bronze);
      }
      for(const s of [-1,1]){
        node(g,[s*.447,.523,.018],()=>{
          draw(g,shoulder,p.bronze,s*.024,.012,0,.196,1.32,.207);
          draw(g,shoulder,p.silver,s*.029,.066,-.009,.182,1.06,.201);
          draw(g,topSleeve,p.dark,0,-.09,0,.139,.304,.136);
          node(g,[s*.018,-.31,.014],()=>{
            draw(g,gauntlet,p.rock);
            draw(g,bevel,p.bronze,0,-.21,.008,.134,.61,.132);
            for(let i=0;i<3;i++)draw(g,bevel,i===1?p.ion:p.rune,(i-1)*.056,-.341,.118,.023,.32,.021);
          },-.35-pose.follow*.44);
        },Math.sin(gait)*.25*m*s-(s>0?wind*1.22+pose.lift:pose.follow*.84),pose.sweep*.52,s*(.20+wind*.21+pose.power*.24));
      }
      node(g,[0,.203,.258],()=>{
        draw(g,clasp,p.dark,0,0,0,1.56,1.47,1.22);
        draw(g,sphere,p.rune,0,0,.045,.065,.080,.031);
        draw(g,sphere,p.ion,0,.013,.067,.031+.009*Math.sin(t*5),.052,.014);
      });
      node(g,[0,.645,.031],()=>{
        draw(g,guardHelm,p.dark);
        draw(g,guardHelm,p.silver,0,.013,-.030,1.02,1.02,.85);
        draw(g,eyeShape,p.rune,0,.214,.173,2.94,1.12,1.28);
        draw(g,eyeShape,p.ion,0,.218,.186,2.08,.72,.71);
        for (const s of [-1,1]){
          node(g,[s*.161,.306,-.027],()=>draw(g,horn,p.bronze,0,0,0,1,.86,1),-.35,0,s*-.46);
        }
      },-.13*wind+pose.follow*.22,-pose.sweep*.32,.08*recoil);
    },lean,pose.sweep*.41,.055*Math.sin(gait)*m+.28*recoil);
  },clamp(a.fall)*.51,0,clamp(a.fall)*.60);
}
