// Each district is described from its own north wall to its south entrance.
// X/Z remain in actor units; the largest room expands the gaps between objects.
import {vaultStone} from './visual-meshes.js';

const TAU=Math.PI*2;
export const churchDesigns={
  ephesus:{size:[10.4,9.5],sections:[[-1,-.40,.40],[-.72,-.40,.40],[-.72,-.76,.76],[-.43,-.76,.76],[-.43,-1,1],[.35,-1,1],[.64,-.82,.82],[1,-.56,.56]],build:theatre},
  smyrna:{size:[9.8,11],sections:[[-1,-.56,.84],[-.62,-.56,.84],[-.62,-1,.84],[-.33,-1,.84],[-.33,-1,1],[.27,-1,1],[.27,-.68,1],[.68,-.68,1],[.68,-.68,.50],[1,-.68,.50]],build:harbour},
  pergamum:{size:[10.8,9.6],sections:[[-1,-.34,.30],[-.52,-.75,.64],[-.24,-1,1],[.24,-1,1],[.49,-.76,.83],[1,-.24,.35]],build:acropolis},
  thyatira:{size:[11.4,8.5],sections:[[-1,-.92,.53],[-.64,-.92,.53],[-.64,-.92,1],[-.28,-.92,1],[-.28,-1,1],[.28,-1,1],[.28,-1,.74],[.60,-1,.74],[.60,-.53,.74],[1,-.53,.74]],build:dyeworks},
  sardis:{size:[10.2,10.1],sections:[[-1,-.33,.65],[-.75,-.33,.65],[-.75,-.82,.65],[-.48,-.82,1],[-.24,-1,1],[.25,-1,1],[.51,-.60,.78],[.73,-.60,.78],[.73,-.60,.39],[1,-.60,.39]],build:rampart},
  philadelphia:{size:[9.5,11.4],sections:[[-1,-.34,.34],[-.62,-.34,.34],[-.43,-.69,.69],[-.31,-1,1],[.31,-1,1],[.31,-.58,.58],[.68,-.58,.58],[.68,-.31,.31],[1,-.31,.31]],build:thresholds},
  laodicea:{size:[11,9.6],sections:[[-1,-.66,.66],[-.78,-.90,.90],[-.53,-.90,.90],[-.53,-.69,.69],[-.33,-.69,.69],[-.20,-1,1],[.26,-1,1],[.52,-.83,.83],[.79,-.83,.83],[1,-.56,.56]],build:baths},
  inner:{size:[9.8,10.8],sections:[[-1,-.58,.58],[-.64,-.58,.58],[-.64,-1,1],[.52,-1,1],[.52,-.58,.58],[1,-.58,.58]],build:mirrorCourt},
  babylon:{size:[12.4,9.8],sections:[[-1,-.39,.39],[-.81,-.39,.39],[-.81,-.62,.62],[-.53,-.62,.62],[-.53,-.82,.82],[-.28,-1,1],[.42,-1,1],[.42,-.69,.69],[1,-.69,.69]],build:citadel},
  spirit:{size:[11.25,10.6],sections:[[-1,-.37,.37],[-.67,-.77,.77],[-.42,-.77,.77],[-.42,-1,1],[.42,-1,1],[.42,-.77,.77],[.67,-.77,.77],[1,-.37,.37]],build:spiritCourt}
};

// The first room previews the outline used in its combat rooms. Retreats,
// workshops and story encounters keep the smaller footprints above.
const battleCourts={
  ephesus:{name:'일곱 등잔의 극장',size:[12.6,9.3],sections:[
    [-1,-.30,.30],[-.73,-.30,.30],[-.73,-.59,.59],[-.49,-.59,.59],[-.49,-.84,.84],
    [-.26,-1,1],[.27,-1,1],[.62,-.94,.94],[.88,-.78,.78],[1,-.51,.51]]},
  smyrna:{name:'긴 부두',size:[7.8,14.7],sections:[
    [-1,-.91,.51],[-.72,-.91,.51],[-.72,-.91,.93],[-.34,-.91,.93],[-.34,-.52,.93],
    [-.19,-.52,.93],[.19,-.93,.52],[.34,-.93,.52],[.34,-.93,.91],[.72,-.93,.91],[.72,-.51,.91],[1,-.51,.91]]},
  pergamum:{name:'마름모 성채',size:[11.8,11.8],sections:[[-1,0,0],[1,0,0]]},
  thyatira:{name:'베틀 거리',size:[15.5,7.6],sections:[
    [-1,-.78,.34],[-.67,-.78,.34],[-.67,-.78,.83],[-.35,-1,.83],
    [.35,-.83,1],[.67,-.83,.78],[.67,-.34,.78],[1,-.34,.78]]},
  sardis:{name:'톱니 성벽',size:[11.8,10.5],sections:[
    [-1,-.85,.85],[-.67,-.85,.85],[-.67,-.44,.44],[-.38,-.44,.44],[-.38,-1,1],
    [.38,-1,1],[.38,-.44,.44],[.67,-.44,.44],[.67,-.85,.85],[1,-.85,.85]]},
  philadelphia:{name:'십자 회랑',size:[12.7,13.4],sections:[
    [-1,-.38,.38],[-.29,-.38,.38],[-.29,-1,1],[.29,-1,1],[.29,-.38,.38],[1,-.38,.38]]},
  laodicea:{name:'쌍둥이 수조',size:[11.3,12.2],sections:[
    [-1,-.56,.56],[-.80,-.92,.92],[-.55,-.92,.92],[-.31,-.37,.37],[-.21,-.37,.37],
    [.21,-.37,.37],[.31,-.37,.37],[.55,-.92,.92],[.80,-.92,.92],[1,-.56,.56]]},
  inner:{name:'엇갈린 거울길',size:[11.7,11.9],sections:[
    [-1,-.98,.30],[-.62,-.98,.30],[-.29,-.32,.89],[.29,-.89,.32],[.62,-.30,.98],[1,-.30,.98]]},
  babylon:{name:'일곱 층의 단',size:[13.7,10.8],sections:[
    [-1,-.24,.24],[-.74,-.24,.24],[-.74,-.48,.48],[-.48,-.48,.48],[-.48,-.76,.76],
    [-.25,-.76,.76],[.25,-.76,.76],[.48,-.76,.76],[.48,-.48,.48],[.74,-.48,.48],[.74,-.24,.24],[1,-.24,.24]]},
  spirit:{name:'별의 문',size:[13.6,13.6],sections:[
    [-1,-.17,.17],[-.43,-.39,.39],[-.22,-.79,.79],[.22,-.79,.79],[.43,-.39,.39],[1,-.17,.17]]}
};
for(const [id,battle] of Object.entries(battleCourts))churchDesigns[id].battle=battle;

// Each room uses two district landmarks. The lists place the main work and
// the smaller structures independently as [fraction X, fraction Z, quarter-turn].
// Z is south at the bottom of the plan. Axial, offset and cross lanes stay
// available by keeping the room's four thresholds outside the installations.
const combatPlans={
  // One orchestra bowl can bend the procession; lampstands flank its aisles.
  ephesus:[
    [[[-.43,-.20]],[[.44,.32,1],[.43,-.54,1]]],
    [[[.47,-.34,2]],[[-.45,.10],[-.38,.55,1]]],
    [[[.31,-.40,2]],[[-.53,.17,1],[.54,.19,1]]],
    [[[-.48,.35,3]],[[.43,-.37,1],[.56,.34,1]]],
    [[[.46,.30,0]],[[-.47,-.39,1],[-.36,.37,1]]],
    [[[-.46,-.37],[.49,.36,2]],[[.49,-.38,1]]]
  ],
  // A grounding slip and open water define forks, rather than a double dock.
  smyrna:[
    [[[-.48,-.36,0]],[[.44,-.40,1],[.44,.36,0]]],
    [[[.44,.34,2]],[[-.47,-.41,0],[.46,-.53,1]]],
    [[[-.31,-.39,1]],[[.45,.29,0],[-.47,.40,1]]],
    [[[.48,-.27,0]],[[-.46,.38,1],[.49,.49,1]]],
    [[[.02,-.46,1]],[[-.43,.30,0],[.47,.33,1]]],
    [[[-.46,.34,2],[.47,-.32,0]],[[-.48,-.49,1]]]
  ],
  // The blade stele stands alone on a stair. Chevron walls turn the uphill path.
  pergamum:[
    [[[-.36,-.40,0]],[[.48,.18,1],[.40,-.43,2]]],
    [[[.37,-.45,1]],[[-.45,-.24,3],[-.34,.40,0]]],
    [[[.02,-.45,0]],[[-.45,.19,1],[.43,.42,2]]],
    [[[.48,.18,2]],[[-.42,-.44,1],[.40,-.49,0]]],
    [[[-.45,.40,3]],[[.45,-.32,1],[.50,.39,3]]],
    [[[-.49,-.33,0],[.46,.37,2]],[[.51,-.36,3]]]
  ],
  // Looms make straight corridors. The vats round off the ends of the aisles.
  thyatira:[
    [[[-.31,-.36,1]],[[.51,.29,0],[.48,-.40,1]]],
    [[[.35,.23,1]],[[-.47,-.29,0],[-.48,.44,1]]],
    [[[.06,-.44,0]],[[-.52,.24,0],[.51,-.26,1]]],
    [[[-.43,-.41,0],[.48,-.31,1]],[[.43,.43,1]]],
    [[[-.42,.31,3]],[[.48,.34,1],[.45,-.36,3]]],
    [[[.43,-.34,2],[-.42,.31,1]],[[-.46,-.46,1]]]
  ],
  // Compact towers offset the rampart's alternating breaches.
  sardis:[
    [[[-.46,-.45,0]],[[.12,-.39,0],[.43,.30,1]]],
    [[[.42,.29,2]],[[-.38,-.43,1],[-.40,.40,0]]],
    [[[-.48,.29,3]],[[.45,-.43,1],[.45,.46,2]]],
    [[[.02,-.43,0]],[[-.47,.12,3],[.51,-.08,1]]],
    [[[.49,-.36,1],[-.46,.40,3]],[[-.38,-.42,0]]],
    [[[-.44,-.32,0],[.48,.39,2]],[[.47,-.44,2],[-.53,.44,1]]]
  ],
  // Each opening in the staggered arcade is traversable, even from the side.
  philadelphia:[
    [[[.03,-.37,0],[-.46,.36,1]],[[.43,-.36,1]]],
    [[[-.46,-.32,1],[.42,-.34,1]],[[0,.30,0]]],
    [[[.42,-.47,0]],[[-.43,-.34,1],[.36,.32,1]]],
    [[[-.47,-.31,0],[.38,.39,2]],[[.43,-.31,1]]],
    [[[.02,-.43,0]],[[.52,-.30,1],[-.38,.43,1]]],
    [[[-.40,.28,1],[.45,-.31,0]],[[.39,.47,2]]]
  ],
  // An offset inlet and several cold pools split the bathhouse into wet courts.
  laodicea:[
    [[[-.42,-.36,0]],[[.45,-.22,1],[.46,.39,0]]],
    [[[.43,.29,2]],[[-.49,-.40,1],[-.38,.40,0]]],
    [[[.02,-.44,0]],[[-.47,.13,0],[.48,.16,0]]],
    [[[.48,-.33,1]],[[-.46,-.39,0],[.41,.42,1]]],
    [[[-.46,.35,1]],[[.44,-.40,1],[.48,.37,0]]],
    [[[-.46,-.35,0],[.45,.34,2]],[[.49,-.44,1]]]
  ],
  // Facing mirrors and oblique return lanes turn reflection into a maze motif.
  inner:[
    [[[-.39,-.34,1],[.38,-.34,3]],[[.27,.37,1]]],
    [[[.02,-.43,2]],[[.48,.17,3],[-.48,.28,1]]],
    [[[-.43,-.36,0],[.44,.35,2]],[[.43,-.38,3],[-.43,.38,1]]],
    [[[-.35,.24,1]],[[.45,-.37,1],[.02,-.53,2]]],
    [[[.37,-.29,1],[.40,.39,3]],[[-.44,-.14,1]]],
    [[[-.42,-.41],[.43,-.40,2]],[[-.42,.34,1],[.42,.36,3]]]
  ],
  // Two low terraces can form a cross street; the upper citadel stays offset.
  babylon:[
    [[[-.46,-.40,0]],[[.08,-.44,0],[.43,.33,1]]],
    [[[.36,-.43,1]],[[-.49,-.36,1],[-.48,.37,2]]],
    [[[.05,-.44,0]],[[-.50,.08,0],[.45,.35,1]]],
    [[[-.48,.35,3]],[[.41,-.40,1],[.49,.34,2]]],
    [[[.42,.36,2]],[[-.42,-.41,2],[-.44,.36,1]]],
    [[[-.48,-.37,0],[.44,.37,2]],[[.45,-.41,0],[-.47,.39,1]]]
  ],
  // Sunken crossings alternate short transverse bays with long voids.
  spirit:[
    [[[-.45,-.36,0],[.43,.36,1]],[[.44,-.39,1]]],
    [[[.42,-.32,0]],[[.46,.35,1],[-.45,.37,1]]],
    [[[.02,-.45,1]],[[-.47,.20,0],[.47,.23,0]]],
    [[[-.48,-.39,0],[-.48,.41,1]],[[.46,-.21,0]]],
    [[[.41,.36,0]],[[-.45,-.33,1],[.48,-.37,0]]],
    [[[-.46,.33,0],[.47,-.35,1]],[[-.47,-.44,1],[.47,.44,0]]]
  ]
};

function wallPiece(g,x,z,u,v,w,h,y,color){
  const length=Math.hypot(u-x,v-z);
  g.push();g.translate((x+u)/2,y,(z+v)/2);g.rotateY(Math.atan2(u-x,v-z));
  g.box(0,0,0,w,h,length,color);g.pop();
}
function ring(g,x,y,z,r,width,color,start=0,end=TAU,n=32){
  for(let i=0;i<n;i++){
    const a=start+(end-start)*i/n,b=a+(end-start)/n;
    wallPiece(g,x+Math.sin(a)*r,z+Math.cos(a)*r,x+Math.sin(b)*r,z+Math.cos(b)*r,width,.018,y,color);
  }
}
function marbleSeat(g,x,z,u,v,h,tier,index,p){
  const length=Math.hypot(u-x,v-z);
  g.push();g.translate((x+u)/2,0,(z+v)/2);g.rotateY(Math.atan2(u-x,v-z));
  g.box(0,h*.47,0,.67,h*.94,length,p.shade);
  g.box(0,h-.205,0,.705,.080,length-.02,p.tile);
  g.box(0,h-.098,0,.729,.086,length-.013,p.shade);
  g.box(0,h+.014,0,.740,.112,length-.022,index%3===0||tier===2?p.stone:'#a1ad9e');
  for(const sign of [-1,1]){
    g.box(sign*.366,h-.128,0,.026,.048,length-.030,p.stone);
    g.box(sign*.342,h*.46,0,.021,h*.75,length-.040,index%4===1?p.tile:p.shade);
  }
  g.pop();
}

function bronzeStand(g,p,hot){
  g.taper(0,.102,0,.97,.91,.204,p.shade,12);
  g.taper(0,.243,0,.91,.73,.116,p.stone,12);
  g.markCombatOccluder?.(true);
  g.taper(0,.33,0,.55,.46,.073,p.metal,16);
  g.taper(0,.495,0,.34,.182,.258,'#675740',16);
  g.taper(0,1.50,0,.172,.116,1.90,'#ad8d60',16);
  for(const y of [.66,1.12,1.78,2.35])g.taper(0,y,0,.190-y*.022,.183-y*.022,.078,p.metal,18);
  for(let i=-3;i<=3;i++){
    const reach=i*.403,y=2.75-Math.abs(i)*.17;
    if(i){
      const shoulder=1.08+Math.abs(i)*.13;
      g.beam(0,shoulder,0,reach*.61,y-.76,0,.083,'#73583d');
      g.beam(reach*.61,y-.76,0,reach*.95,y-.51,0,.081,p.metal);
      g.beam(reach*.95,y-.51,0,reach,y-.17,0,.070,'#a9884f');
      g.ball(reach*.62,y-.73,.02,.102,.093,.099,p.metal);
    }
    for(const [height,bottom,top,depth,tone] of [
      [-.204,.134,.170,.082,'#7f6543'],[-.094,.168,.251,.156,p.metal],[-.022,.24,.24,.054,'#c1a16a'],[.010,.18,.17,.027,p.edge]
    ])g.taper(reach,y+height,0,bottom,top,depth,tone,14);
    if(hot&&i!==0)continue;
    g.taper(reach,y+.230,0,.162,.012,.454,hot?'#eda162':'#e5b879',12);
    g.ball(reach-.022,y+.151,.032,.074,.136,.058,'#fff0c3');
  }
  g.markCombatOccluder?.(false);
}

function crest(g,x,z,h,p,hot){
  g.taper(x,h-.08,z,.24,.43,.20,p.metal,8);
  g.taper(x,h+.27,z,.29,.015,.62,hot?'#ff875a':p.glow,6);
  g.taper(x-.07,h+.17,z+.11,.14,.01,.35,hot?'#ffe0a0':'#faf0c8',5);
}
// Dimensions of the two landmark types in local coordinates. Pools use
// their actual water dimensions, including the planked edges at Smyrna.
const footprints={
  ephesus:[[5.8,5.8],[2,2]],pergamum:[[3.68,2.66],[4.6,2.2]],
  thyatira:[[3.84,1.18],[1.86,5.86]],sardis:[[2.84,2.84],[3.54,2.48]],
  philadelphia:[[3.1,.95],[2.72,.95]],inner:[[2.54,.85],[2.54,.85]],
  babylon:[[3.27,2.63],[2.66,1.43]]
};

// Start at the authored site and look for the closest clear shelf on the
// same side first. Keep the crossing and the approach to each door free until
// the room plan can check all detours. A small shelf may remain empty.
function placeFeature(court,placed,x,z,w,d){
  const {halfX,halfZ}=court;
  let best,score=Infinity;
  const trySite=(u,v)=>{
    const delta=(u-x)**2+(v-z)**2;
    if(delta>=score||Math.abs(u)<w/2+1.02||Math.abs(v)<d/2+1.02)return;
    if(!court.fits(u,v,w+.56,d+.56))return;
    if(placed.some(q=>Math.abs(q.x-u)<(q.w+w)/2+.18&&Math.abs(q.z-v)<(q.d+d)/2+.18))return;
    best={x:u,z:v,w,d};score=delta;
  };
  trySite(x,z);
  if(!best)for(let u=w/2+1.03;u<halfX-w/2;u+=.35)
    for(let v=d/2+1.03;v<halfZ-d/2;v+=.35){
      trySite(u,v);trySite(-u,v);trySite(u,-v);trySite(-u,-v);
    }
  if(best)placed.push(best);
  return best;
}

function siteTools(g,p,court,wrath,{rect,disk,segment,waterHole},plan,district){
  const {halfX,halfZ,shape,variant}=court;
  const details=[],placed=[];
  // Offsets alter the distances between landmarks, including the bypass lanes.
  const stagger=((shape%3)-1)*.026+((variant&2)?.012:-.012);
  function site(fx,fz,make,turn=0){
    const x=fx*halfX,z=fz*halfZ;
    const a=turn*Math.PI/2,c=Math.round(Math.cos(a)),s=Math.round(Math.sin(a));
    const px=(u,v)=>x+u*c+v*s,pz=(u,v)=>z-u*s+v*c;
    g.push();g.translate(x,0,z);
    if(turn)g.rotateY(a);
    const solid={
      motion:(u,v,y,form,radius,options)=>details.push({x:px(u,v),z:pz(u,v),y,form,radius,...options,...(turn&&{turn})}),
      box:(u,v,w,d)=>rect(px(u,v),pz(u,v),turn%2?d:w,turn%2?w:d),
      disk:(u,v,r)=>disk(px(u,v),pz(u,v),r),
      line:(u,v,w,d,r)=>segment(px(u,v),pz(u,v),px(w,d),pz(w,d),r)
    };
    make(solid);g.pop();
  }
  function pair(fx,fz,make){
    site(-fx,fz,make);
    site(fx,fz,make);
  }
  function feature(slot,fx,fz,make,water){
    const places=plan?plan[slot]:[[-fx,fz],[fx,fz]];
    for(const [fx,fz,turn=0] of places){
      const [width,depth]=water?[water[0]+(district==='smyrna'?1.14:0),water[1]]:footprints[district][slot];
      const point=placeFeature(court,placed,fx*halfX,fz*halfZ,turn%2?depth:width,turn%2?width:depth);
      if(!point)continue;
      const {x,z}=point;
      if(water){
        const [w,d,bed,surface,foam,warm=false]=water;
        waterHole(x,z,turn%2?d:w,turn%2?w:d,{bed,surface,foam,warm});
      }
      site(x/halfX,z/halfZ,make,turn);
    }
  }
  return {details,g,p,wrath,shape,stagger,site,pair,feature,halfX,halfZ};
}

// Fans of marble seating with an aisle between the tiers, facing an orchestra
// mosaic. The opposite hemicycle carries the seven-branched lampstand.
function theatre({g,p,wrath,feature,stagger}){
  feature(0,.54,-.33+stagger,solid=>{
    for(let tier=0;tier<3;tier++){
      const radius=1.30+tier*.60,h=.32+tier*.36;
      for(let j=0;j<9;j++){
        if(j===4)continue;
        const a=1.177+j*.437,b=a+.434;
        const x=Math.sin(a)*radius,z=Math.cos(a)*radius,u=Math.sin(b)*radius,v=Math.cos(b)*radius;
        marbleSeat(g,x,z,u,v,h,tier,j,p);
        solid.line(x,z,u,v,.34);
      }
    }
    ring(g,0,.027,0,1.02,.09,p.metal);
    ring(g,0,.026,0,.936,.046,p.tile);
    for(let i=0;i<8;i++){
      const a=i*TAU/8;
      g.tri([[0,.038,0],[.79*Math.sin(a),.038,.79*Math.cos(a)],[.35*Math.sin(a+.4),.038,.35*Math.cos(a+.4)]],p.accent);
    }
    const field=wrath?'#7f4e46':'#b9aba0';
    for(let i=0;i<24;i++){
      const a=i*TAU/24,x=Math.sin(a)*.898,z=Math.cos(a)*.898;
      g.push();g.translate(x,.038,z);g.rotateY(a+TAU*.125);
      g.box(0,0,0,.069,.010,.069,i%3===0?field:p.tile);
      g.pop();
    }
    // Brass strings on inlaid stone mark the orchestra's center.
    const surface=.052,tone=wrath?'#6a4d58':'#bda176';
    const crest=[[-.44,-.31],[-.25,.22],[0,.39],[.25,.22],[.44,-.31]];
    for(let i=1;i<crest.length;i++)wallPiece(g,...crest[i-1],...crest[i],.057,.014,surface,tone);
    wallPiece(g,-.44,-.31,.44,-.31,.07,.014,surface,tone);
    for(const x of [-.20,0,.20])wallPiece(g,x,-.28,x,.14,.035,.014,surface,p.stone);
  });
  feature(1,.51,.40,solid=>{
    solid.disk(0,0,.94);
    solid.motion(0,0,2.93,'wick');
    bronzeStand(g,p,wrath);
  });
}

// Finger piers flank a grounded merchant hull. The arch of each rib rises
// from the keel, with the mast, yard, stays and linen sail above the open slip.
function harbour({g,p,wrath,feature,stagger,halfX,halfZ,shape}){
  const fx=.54,fz=-.35+stagger,w=halfX*.31,d=halfZ*.35;
  const colors=wrath?['#392b42','#823f4a','#e79b76']:['#143645','#316e80','#95c6bd'];
  function dock(width,depth){
    for(const sign of [-1,1]){
      const u=sign*(width/2+.29);
      for(let i=0;i<12;i++)g.box(u,.04,depth*((i+.5)/12-.5),.56,.082,depth/12-.032,i%4?p.roof:'#977953');
      for(const v of [-depth*.41,depth*.41]){
        g.taper(sign*(width/2-.13),.18,v,.13,.12,.87,'#674d3d',7);
        g.taper(sign*(width/2-.13),.39,v,.14,.14,.12,p.metal,7);
      }
    }
  }
  feature(0,fx,fz,solid=>{
    const keel=d*.41,beam=w*.39;
    const keelCol=wrath?'#423034':'#704c38';
    for(let i=0;i<8;i++){
      const a=i/7,breadth=Math.sin(a*Math.PI)*beam,z=(a*2-1)*keel;
      for(const s of [-1,1]){
        g.beam(0,-.31,z,s*breadth*.78,.20,z,.072,keelCol);
        g.beam(s*breadth*.78,.20,z,s*breadth,.66,z,.075,'#b69266');
        if(!i)continue;
        const last=Math.sin((i-1)*Math.PI/7)*beam,z0=z-keel*2/7;
        g.beam(s*last,.43,z0,s*breadth,.43,z,.112,keelCol);
      }
    }
    g.beam(0,-.22,0,.09,3.56,-.21,.112,keelCol);
    g.beam(-1.22,3.20,-.21,1.27,3.04,-.19,.08,p.metal);
    g.beam(0,3.41,-.21,0,.60,keel,.021,'#d1bc90');
    for(const s of [-1,1])g.beam(.05,3.43,-.21,s*beam*.92,.56,-keel*.75,.019,'#b8a685');
    const stripes=6;
    for(let i=0;i<stripes;i++){
      const a=-1.13+i*.38,b=a+.38,hem=wrath&&(i%2===0)?2.41:1.70;
      const tint=wrath?(i%2?'#984636':'#d58d62'):(i%3?'#d4c4a1':'#538a95');
      solid.motion(0,0,3.16,'sail',0,{a,b,hem,tint});
    }
    dock(w,d);
  },[w,d,...colors]);
  const dockX=.57,dockZ=.37,dockWidth=halfX*.21,dockDepth=halfZ*(shape%2?.35:.28);
  feature(1,dockX,dockZ,()=>dock(dockWidth,dockDepth),[dockWidth,dockDepth,...colors]);
}

// A marble blade stele on a stepped acropolis. A low chevron bastion makes a
// second route behind its point; the flight of steps occupies the solid plinth.
function acropolis({g,p,wrath,feature,stagger}){
  feature(0,.52,-.36+stagger,solid=>{
    for(let i=0;i<4;i++){
      const w=3.64-i*.52,d=2.62-i*.32;
      g.box(0,.16+i*.31,0,w,.32,d,i%2?p.stone:p.shade);
      g.box(0,.32+i*.31,0,w+.04,.05,d+.04,p.metal);
    }
    solid.box(0,0,3.68,2.66);
    solid.motion(.11,0,3.94,'splinter');
    const faces=[[-.54,1.32,0],[0,1.32,.33],[.59,1.32,0],[0,1.32,-.29]];
    const tip=[wrath?.48:.16,4.52,-.1];
    for(let i=0;i<4;i++)g.tri([faces[i],faces[(i+1)%4],tip],[p.stone,p.tile,'#efe5ce',p.shade][i]);
    g.box(0,1.83,.01,1.77,.19,.58,p.metal);
    for(const s of [-1,1]){
      // Bronze wreath and plate set into the face of the lower pedestal.
      const x=s*.83;
      g.taper(x,.68,1.02,.21,.16,.41,p.roof,6);
      g.box(x,.77,1.05,.26,.12,.07,p.metal);
      for(let i=0;i<3;i++)g.beam(x,.68+i*.063,1.10,x+s*.18,.76+i*.09,1.14,.019,p.stone);
    }
    if(wrath){
      g.tri([[-.10,1.96,.325],[.18,2.75,.22],[.07,2.69,.245]],'#ff9765');
      g.tri([[.07,2.69,.245],[.18,2.75,.22],[.26,3.82,.078]],'#ffbb77');
    }
  });
  feature(1,.56,.35,solid=>{
    for(const s of [-1,1]){
      const u=s*1.85;
      wallPiece(g,0,.78,u,-.63,.58,.83,.415,p.roof);
      wallPiece(g,0,.78,u,-.63,.67,.15,.87,p.stone);
      solid.line(0,.78,u,-.63,.31);
      g.taper(u,.76,-.63,.44,.34,1.52,p.shade,6);
      solid.disk(u,-.63,.44);crest(g,u,-.63,1.73,p,wrath);
    }
  });
}

function dyeworks({g,p,wrath,feature,stagger,shape}){
  feature(0,.55,-.34+stagger,solid=>{
    g.box(0,.13,0,3.84,.26,1.18,p.edge);solid.box(0,0,3.84,1.18);
    for(const u of [-1.64,1.64]){
      g.box(u,1.43,0,.23,2.7,.31,'#745145');
      g.beam(u,.16,.45,u,1.53,0,.10,p.metal);
    }
    for(const y of [.62,2.57])g.beam(-1.76,y,0,1.76,y,0,.135,'#bc9266');
    const cloth=wrath?['#b4553e','#532f44','#da8a55']:['#873961','#c78661','#504c7e'];
    for(let j=0;j<13;j++){
      const x=-1.45+j*.232,z=.10+.10*Math.sin(j*.52);
      const hem=wrath?.69+(j%4)*.18:.60+(j%3)*.048;
      solid.motion(x,z,2.58,'loom',.21,{hem,tint:cloth[Math.floor(j/3)%3],thread:p.metal});
    }
    g.beam(-1.54,1.22,.19,1.54,1.33,.19,.047,'#d1b48b');
  });
  feature(1,.54,.36,solid=>{
    const pots=[[0,-.87,.93],[0,1.03,.78]];
    if(shape>=3)pots.push([0,-2.43,.50]);
    for(const [x,z,r] of pots){
      solid.disk(x,z,r);solid.motion(x,z,.873,'dye',r*.84);
      g.taper(x,.37,z,r*.78,r*.98,.73,'#9a6249',12);
      for(const y of [.23,.61])g.taper(x,y,z,r*(.84+y*.2),r*(.84+y*.2),.095,p.metal,12);
      g.taper(x,.79,z,r,r,.12,p.roof,12);
      g.taper(x,.858,z,r*.82,r*.82,.016,wrath?'#eb804c':z>0?'#836ba8':'#a54e70',12);
      g.beam(x-.31,.86,z-.22,x+.32,1.71,z+.30,.07,'#c59569');
    }
  });
}

function rampart({g,p,wrath,feature,stagger}){
  feature(0,.54,-.35+stagger,solid=>{
    solid.disk(0,0,1.42);solid.motion(0,0,2.19,'cinders');
    for(let i=0;i<5;i++){
      const r=1.40-i*.065;
      g.taper(0,.22+i*.44,0,r,r-.04,.44,i%2?p.shade:p.tile,8);
      g.taper(0,.44+i*.44,0,r+.025,r+.025,.055,p.stone,8);
    }
    for(let i=0;i<8;i++){
      if(i===1||i===2)continue;
      const a=i*TAU/8;
      g.box(Math.sin(a)*.99,2.47,Math.cos(a)*.99,.44,.52,.46,wrath?'#625350':p.stone);
    }
    for(let i=0;i<7;i++){
      const a=i*.51,x=1.22*Math.sin(a),z=1.24*Math.cos(a);
      g.beam(x,1.98-i*.22,z,x+.16,1.51-i*.20,z+.12,.08,wrath?'#934e37':'#557555');
    }
    g.beam(-.27,1.95,-.35,-.53,3.77,-.38,.074,'#705747');
    solid.motion(-.53,-.38,3.75,'rampartPennant',1.34,{tint:wrath?'#ae5c45':'#c6c5ac'});
  });
  feature(1,.53,.39,solid=>{
    for(const [x,z,u,v,h] of [[-1.32,-.41,-.64,-.41,.91],[.64,-.41,1.32,-.41,.91]]){
      wallPiece(g,x,z,u,v,.85,h,h/2,p.shade);
      wallPiece(g,x,z,u,v,.96,.17,h,p.stone);solid.line(x,z,u,v,.45);
      g.box(u,h+.22,v,.41,.43,.57,p.tile);
    }
    // Fallen crenellations leave a passable diagonal breach.
    for(const [x,z] of [[1.30,.83],[-1.30,.83]]){
      g.taper(x,.24,z,.36,.28,.49,p.tile,5);solid.disk(x,z,.36);
    }
  });
}

function thresholds({g,p,wrath,site,feature,stagger}){
  // Separate footings keep the opening underneath each lintel walkable.
  function portal(solid,span,h,broken){
    const spring=h*.802;
    for(const side of [-1,1]){
      const x=side*span;
      g.box(x,.14,0,.76,.28,.95,p.edge);solid.box(x,0,.76,.95);
      g.box(x,.314,0,.64,.105,.77,p.stone);
      for(let row=0;row<5;row++){
        const step=(spring-.48)/5;
        g.box(x,.375+(row+.5)*step,0,.48,step-.015,.59,row%3===0?p.tile:p.stone);
      }
      for(const face of [-1,1]){
        g.box(x,h*.435,face*.300,.276,h*.486,.051,p.shade);
        g.box(x,h*.435,face*.332,.18,h*.431,.034,p.accent);
        for(const y of [.298,.563])g.box(x,h*y,face*.352,.14,.036,.028,p.metal);
      }
      g.box(x,spring-.128,0,.59,.093,.72,p.tile);
      g.box(x,spring-.039,0,.66,.091,.80,p.stone);
      g.box(x,spring+.021,0,.69,.048,.83,p.metal);
    }
    const scale=span/1.182;
    g.push();g.translate(0,spring,0);g.scale(scale,scale,1.09);
    for(let k=0;k<13;k++){
      if(broken&&(k===3||k===4))continue;
      g.push();g.rotateZ(Math.PI*(k+.5)/13);
      g.mesh(vaultStone.positions,vaultStone.normals,vaultStone.indices,k===6?p.metal:k%3===0?p.tile:p.stone,'stone');
      g.pop();
    }
    g.pop();
    g.ball(0,spring+span*1.015,.323,.141,.121,.053,p.shade);
    g.ball(0,spring+span*1.015,.362,.099,.090,.042,wrath?'#c98058':p.metal);
    solid.motion(.28,0,h*1.13,'chips');
    for(let i=0;i<5;i++)g.box(0,.025,.31*(i-2),span*1.66,.042,.08,p.metal);
  }
  feature(0,.54,-.29+stagger,s=>portal(s,1.16,2.62,wrath));
  feature(1,.49,.33,s=>portal(s,.98,2.04,wrath));
  site(0,.63,()=>{
    ring(g,0,.03,0,.57,.09,p.metal,0,TAU,16);
    g.box(0,.034,.98,.11,.035,1.02,p.metal);g.box(.17,.034,1.30,.38,.035,.12,p.metal);
  });
}

function baths({g,p,wrath,feature,stagger,halfX,halfZ}){
  const pools=[[.53,-.32+stagger,.29,.29],[.56,.37,.23,.24]];
  for(const [i,[fx,fz,sw,sd]] of pools.entries()){
    const w=sw*halfX,d=sd*halfZ;
    feature(i,fx,fz,solid=>{
      for(const side of [-1,1]){
        g.box(side*(w/2-.10),-.05,0,.21,.24,d,'#c3bca1');
        g.box(0,-.05,side*(d/2-.10),w,.24,.21,'#c3bca1');
      }
      if(i!==0)return;
      // Header arcade and its round outfalls stand in the basin itself.
      for(const u of [-w*.35,w*.35]){
        g.taper(u,.66,-d*.34,.34,.27,2.12,p.stone,7);
        g.taper(u,1.73,-d*.34,.28,.43,.20,p.tile,7);
      }
      g.box(0,1.97,-d*.34,w*.94,.33,.62,p.stone);
      for(const u of [-w*.31,0,w*.31]){
        g.box(u,1.88,-d*.34+.35,.32,.22,.28,p.metal);
        solid.motion(u,-d*.34+.42,1.83,'outfall',.11,{tint:wrath?'#cb8c89':'#a1c8b8',shade:wrath?'#ab6977':'#7da5a7'});
      }
    },[w,d,'#365763',wrath?'#8d555e':'#548784',wrath?'#e2b0a0':'#c9d9bf',true]);
  }
}

function mirrorCourt({g,p,feature}){
  for(const [i,z] of [-.36,.34].entries())feature(i,.57,z,solid=>{
    solid.box(0,0,2.38,.76);
    g.box(0,.13,0,2.54,.26,.85,p.edge);
    g.box(0,1.35,0,2.32,2.49,.37,p.shade);
    g.box(0,1.38,.193,1.96,2.08,.027,'#677998');
    g.box(0,1.38,.214,1.86,1.98,.012,'#34495e');
    for(const side of [-1,1])g.box(side*1.05,1.37,.218,.085,2.24,.060,p.metal);
    g.beam(-.79,.67,.245,.72,2.18,.245,.019,'#97a9c2');
  });
}

function citadel({g,p,feature,wrath}){
  feature(0,.56,-.39,solid=>{
    solid.box(0,0,3.18,2.58);
    for(let tier=0;tier<4;tier++){
      g.box(0,.25+tier*.49,0,3.20-tier*.48,.49,2.57-tier*.36,tier%2?p.stone:p.shade);
      g.box(0,.49+tier*.49,0,3.27-tier*.48,.06,2.63-tier*.36,p.metal);
    }
    for(const side of [-1,1]){
      g.box(side*.61,2.40,-.34,.40,.87,.46,p.roof);
      crest(g,side*.61,-.34,2.91,p,wrath);
    }
  });
  feature(1,.57,.42,solid=>{
    solid.box(0,0,2.5,1.32);
    g.box(0,.33,0,2.55,.66,1.34,p.shade);
    g.box(0,.68,0,2.66,.09,1.43,p.stone);
    for(const x of [-.82,0,.82])g.box(x,.39,.68,.22,.26,.039,p.metal);
  });
}

function spiritCourt({g,p,feature,halfX,halfZ}){
  const w=halfX*.23,d=halfZ*.29;
  for(const [i,z] of [-.35,.35].entries()){
    feature(i,.56,z,()=>{
      for(const x of [-w*.36,w*.36]){
        g.taper(x,.49,0,.23,.13,1.84,p.tile,4);
        g.taper(x,1.57,0,.14,.007,.38,p.glow,4);
      }
    },[w,d,'#1d283f','#354b70','#7496b4']);
  }
}

export function buildChurch(design,g,p,court,wrath,tools){
  const kind=court.kind;
  const district=Object.keys(churchDesigns).find(key=>churchDesigns[key]===design);
  const plan=['normal','elite','mid'].includes(kind)?combatPlans[district]?.[court.shape]:null;
  const local=siteTools(g,p,court,wrath,tools,plan,district);
  if(['normal','elite','mid','boss'].includes(court.kind))design.build(local);
  else local.pair(.61,-.29,solid=>{
    solid.box(0,0,1.16,.84);
    g.box(0,.12,0,1.23,.24,.92,p.edge);
    g.box(0,.89,0,.69,1.49,.54,p.shade);
    g.box(0,1.68,0,.92,.17,.77,p.stone);
    g.box(0,1.02,.287,.25,.83,.035,p.accent);
  });
  return local.details;
}

export function animateChurch(g,details,t,wrath,reduce=false){
  for(const detail of details){
    const {x,z,y,form,turn=0}=detail;
    if(form==='dye')continue;
    if(g.inView&&!g.inView(x,z,2.6,y))continue;
    const phase=(reduce?0:t)+.3*x+.17*z;
    if(turn){g.push();g.translate(x,0,z);g.rotateY(turn*Math.PI/2);}
    drawChurchMotion(g,detail,turn?0:x,turn?0:z,phase,wrath&&!reduce);
    if(turn)g.pop();
  }
}

function drawChurchMotion(g,detail,x,z,phase,wrath){
  const {y,form,radius:r,tint}=detail;
  if(form==='sail'){
    const {a,b,hem}=detail;
    const point=(u,h)=>[x+u*(h?.84:1),h?hem+.08*u:y-u*.06,z+(h?.36+.14*Math.sin(phase*2.1+u*.87):-.20)];
    g.tri([point(a,false),point(b,true),point(b,false)],tint);
    g.tri([point(a,false),point(a,true),point(b,true)],tint);
    return;
  }
  if(form==='loom'){
    const {hem,thread}=detail;
    const sway=Math.sin(phase*2.5+detail.x*.67)*.085;
    const a=[x,y,z-.05],b=[x+r,y,z-.05],c=[x+r+sway,hem,z+sway],d=[x+sway,hem+.08,z+sway];
    g.tri([a,b,c],tint);g.tri([a,c,d],tint);
    g.tri([d,[x+sway+.028,hem+.079,z+sway],[x+sway+.013,hem-.11,z+sway]],thread);
    return;
  }
  if(form==='rampartPennant'){
    const tip=[x+r,y-.39+.08*Math.sin(phase*3),z+.19*Math.sin(phase*3)];
    g.tri([[x,y,z],tip,[x+.091,y-.735,z+.04]],tint);
    return;
  }
  if(form==='outfall'){
    const fall=[[x,y,z],[x+.018,1.37,z+.24],[x-.012,-.34,z+.34]];
    for(let i=1;i<fall.length;i++){
      const [u,h,v]=fall[i-1],[a,b,c]=fall[i],width=r*(1+.14*Math.sin(phase*10+i*2.2));
      g.tri([[u-width,h,v],[u+width,h,v],[a-width*.65,b,c]],tint);
      g.tri([[a-width*.65,b,c],[u+width,h,v],[a+width*.65,b,c]],detail.shade);
    }
    return;
  }
  if(!wrath)return;
  for(let i=0;i<4;i++){
    const f=((phase*.57+i/4)%1+1)%1,a=i*2.4+f*1.7;
    const falling=form==='chips',u=x+Math.sin(a)*(.13+.31*f),v=z+Math.cos(a)*.30;
    const yy=y+(falling?-1:1)*f*(form==='splinter'?.46:1.22);
    const stone=form==='chips'||form==='splinter',r=(stone?.095:.067)*(1-.58*f);
    g.taper(u,yy,v,r,r*.10,stone?r*2.8:.16,falling?'#d8ad88':i%2?'#e69760':'#ffca81',4);
  }
}
