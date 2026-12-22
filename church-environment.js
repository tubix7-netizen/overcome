// Each district contributes its own landmark models. Their layout comes from
// the floor plan shared by the paving, portals and collision geometry.
import {vaultStone} from './visual-meshes.js';

const TAU=Math.PI*2;
export const churchDesigns={
  ephesus:{sanctuary:'일곱 등잔의 극장',build:theatre},
  smyrna:{sanctuary:'긴 부두',build:harbour},
  pergamum:{sanctuary:'마름모 성채',build:acropolis},
  thyatira:{sanctuary:'베틀 거리',build:dyeworks},
  sardis:{sanctuary:'톱니 성벽',build:rampart},
  philadelphia:{sanctuary:'십자 회랑',build:thresholds},
  laodicea:{sanctuary:'쌍둥이 수조',build:baths},
  inner:{sanctuary:'엇갈린 거울길',build:mirrorCourt},
  babylon:{sanctuary:'일곱 층의 단',build:citadel},
  spirit:{sanctuary:'별의 문',build:spiritCourt}
};
for(const [id,design] of Object.entries(churchDesigns))design.id=id;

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
}

function crest(g,x,z,h,p,hot){
  g.taper(x,h-.08,z,.24,.43,.20,p.metal,8);
  g.taper(x,h+.27,z,.29,.015,.62,hot?'#ff875a':p.glow,6);
  g.taper(x-.07,h+.17,z+.11,.14,.01,.35,hot?'#ffe0a0':'#faf0c8',5);
}
// Dimensions of the two landmark types in local coordinates. Pools use
// their actual water dimensions, including the planked edges at Smyrna.
const footprints={
  ephesus:[[5.8,5.8],[2.95,2.12]],pergamum:[[3.68,2.66],[4.6,2.2]],
  thyatira:[[3.84,1.18],[1.86,3.8]],sardis:[[2.84,2.84],[3.54,2.48]],
  philadelphia:[[3.1,.95],[2.72,.95]],inner:[[2.54,.85],[2.54,.85]],
  babylon:[[3.27,2.63],[2.66,1.43]]
};

// Each composition reserves a single axis or a pair of matching bays.
// Fit both sides together, including their bypass lanes. A narrow wall
// may shrink the pair, but can never move one member to a different bay.
function landmarkSites(court,district,slot,width,depth){
  const {halfX,halfZ,plan}=court;
  const motif=plan?.motif;
  const axial=motif==='relic',across=motif==='flank'||motif==='sentinel',opposed=motif==='turn';
  // Face the orchestra bowls and mirrors into the aisle. Door arches in a
  // transverse gallery run with the approach from the east and west.
  const inward=!opposed&&(
    (district==='ephesus'&&slot===0)||district==='inner'||
    (across&&(district==='philadelphia'||district==='pergamum'||district==='thyatira'&&slot===0))
  );
  const turn=axial?(district==='thyatira'?1:0):inward?1:0;
  const quay=plan.shape==='bridge'||plan.shape==='wharf';
  // The outer lane needs enough width for the enemy navigation grid,
  // including around a ship's stern and behind the curved rear seats.
  const dock=quay&&['smyrna','laodicea','spirit'].includes(district);
  const maxScale=dock?.76:plan.shape==='cleft'&&district==='ephesus'?.64:1;
  const sites=[];
  for(const scale of [1,.88,.76,.64,.52,.42]){
    if(scale>maxScale)continue;
    const w=scale*(turn?depth:width),d=scale*(turn?width:depth);
    // Leave room for the hero 2.72 units inside each door and for the
    // lateral turn behind an axial installation, even in a narrow arm.
    const minX=axial?0:1.35+w/2,maxX=axial?0:halfX-(across?3.55:.72)-w/2;
    const minZ=across?0:1.35+d/2,maxZ=across?0:halfZ-(axial?3.55:.72)-d/2;
    if(minX>maxX||minZ>maxZ)continue;
    const x=Math.min(maxX,Math.max(minX,halfX*.47));
    const z=Math.min(maxZ,Math.max(minZ,halfZ*.43));
    // A causeway has its broad landing beyond the neck. Test both
    // shoulders there before shortening the pair toward the centerline.
    const sitesToTry=[[x,z]];
    if(quay){
      const landing=Math.min(maxZ,halfZ*.735);
      // Set the slips wide enough for a path past the gate braziers.
      const span=Math.min(maxX,halfX*.54);
      sitesToTry.unshift([span,landing],[minX,landing]);
    }
    sitesToTry.push([minX,z],[x,minZ],[minX,minZ]);
    for(const [u,v] of sitesToTry){
      const fits=(a,b)=>court.fits(a,b,w+(axial?3.9:.78),d+(across?3.9:.78));
      if(!fits(-u,-v)||(!axial&&!fits(u,opposed?v:-v)))continue;
      sites.push({x:-u,z:-v,w,d,turn,scale,slot});
      if(!axial)sites.push({x:u,z:opposed?v:-v,w,d,turn:opposed?2:-turn,scale,slot});
      return sites;
    }
  }
  return sites;
}

function siteTools(g,p,court,wrath,{rect,disk,segment,waterHole},district){
  const {halfX,halfZ,plan}=court;
  const details=[];
  const secondary=['relic','votive','sentinel'].includes(plan.motif);
  function feature(slot,make,water){
    if(slot!==Number(secondary))return;
    const [width,depth]=water?[water[0]+(district==='smyrna'?1.14:0),water[1]]:footprints[district][slot];
    court.landmarks=landmarkSites(court,district,slot,width,depth);
    for(const {x,z,turn,scale} of court.landmarks){
      const a=turn*Math.PI/2,c=Math.round(Math.cos(a)),s=Math.round(Math.sin(a));
      const px=(u,v)=>x+scale*(u*c+v*s),pz=(u,v)=>z+scale*(v*c-u*s);
      const sw=(w,d)=>scale*(turn%2?d:w);
      if(water){
        const [w,d,bed,surface,foam,warm=false]=water;
        waterHole(x,z,sw(w,d),sw(d,w),{bed,surface,foam,warm});
      }
      g.push();g.translate(x,0,z);g.rotateY(a);g.scale(scale,scale,scale);
      g.markCombatOccluder?.(true);
      make({
        // Basins have the same depth even in a scaled-down installation.
        waterline:water?-.39/scale:undefined,
        // Dye particles run in world coordinates. The other animations use
        // model coordinates so the cloth stays attached to its own beam.
        motion:(u,v,y,form,radius,options)=>details.push({
          x:px(u,v),z:pz(u,v),y:form==='dye'?y*scale:y,form,
          radius:form==='dye'?radius*scale:radius,turn,scale,...options
        }),
        box:(u,v,w,d)=>rect(px(u,v),pz(u,v),sw(w,d),sw(d,w)),
        flame:(u,v,y,size=1)=>court.flames.push({x:px(u,v),z:pz(u,v),y:y*scale,size:size*scale}),
        disk:(u,v,r)=>disk(px(u,v),pz(u,v),r*scale),
        line:(u,v,w,d,r)=>segment(px(u,v),pz(u,v),px(w,d),pz(w,d),r*scale)
      });
      g.markCombatOccluder?.(false);
      g.pop();
    }
  }
  return {details,g,p,wrath,feature,halfX,halfZ};
}

// Ephesus alternates marble orchestra bowls with seven-branched lampstands.
// Its theater seats open toward the center aisle.
function theatre({g,p,wrath,feature}){
  feature(0,solid=>{
    for(let tier=0;tier<3;tier++){
      const radius=1.30+tier*.60,h=.32+tier*.36;
      for(let j=0;j<9;j++){
        if(j===4)continue;
        const mid=Math.PI+(j-4)*.437,a=mid-.217,b=mid+.217;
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
  feature(1,solid=>{
    // The lampstand sits on a dedicated seven-point brass mosaic.
    ring(g,0,.034,0,1.05,.07,p.metal,0,TAU,28);
    for(let i=-3;i<=3;i++){
      const a=i*TAU/7;
      g.push();g.rotateY(a);g.translate(0,.035,.984);
      g.tri([[-.084,0,0],[0,0,.15],[.084,0,0]],p.glow);
      g.pop();
    }
    solid.disk(0,0,.94);
    solid.motion(0,0,2.93,'wick');
    // 일곱 등잔: the seven lamps burn (계 1:20).
    for(let i=-3;i<=3;i++)solid.flame(i*.403,.03,2.98-Math.abs(i)*.17);
    bronzeStand(g,p,wrath);
  });
}

// Finger piers flank a grounded merchant hull. The arch of each rib rises
// from the keel, with the mast, yard, stays and linen sail above the open slip.
function harbour({g,p,wrath,feature,halfX,halfZ}){
  const w=Math.min(3.15,halfX*.31),d=Math.max(3.6,halfZ*.35);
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
  feature(0,solid=>{
    const keel=d*.41,beam=w*.39;
    const keelCol=wrath?'#423034':'#704c38';
    for(let i=0;i<8;i++){
      const a=i/7,breadth=Math.sin(a*Math.PI)*beam,z=(a*2-1)*keel;
      for(const s of [-1,1]){
        g.beam(0,solid.waterline+.05,z,s*breadth*.78,.20,z,.072,keelCol);
        g.beam(s*breadth*.78,.20,z,s*breadth,.66,z,.075,'#b69266');
        if(!i)continue;
        const last=Math.sin((i-1)*Math.PI/7)*beam,z0=z-keel*2/7;
        g.beam(s*last,.43,z0,s*breadth,.43,z,.112,keelCol);
      }
    }
    g.beam(0,solid.waterline+.05,0,.09,3.56,-.21,.112,keelCol);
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
  const dockWidth=halfX*.21,dockDepth=halfZ*.31;
  feature(1,()=>dock(dockWidth,dockDepth),[dockWidth,dockDepth,...colors]);
}

// A marble blade stele on a stepped acropolis. A low chevron bastion makes a
// second route behind its point; the flight of steps occupies the solid plinth.
function acropolis({g,p,wrath,feature}){
  feature(0,solid=>{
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
  feature(1,solid=>{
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

function dyeworks({g,p,wrath,feature}){
  feature(0,solid=>{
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
  feature(1,solid=>{
    const pots=[[0,-.94,.93],[0,1.09,.78]];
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

function rampart({g,p,wrath,feature}){
  feature(0,solid=>{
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
  feature(1,solid=>{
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

function thresholds({g,p,wrath,feature,halfZ}){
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
  feature(0,s=>portal(s,1.16,2.62,wrath));
  feature(1,s=>portal(s,.98,2.04,wrath));
  g.push();g.translate(0,0,.54*halfZ);
  ring(g,0,.03,0,.57,.09,p.metal,0,TAU,16);
  g.box(0,.034,.98,.11,.035,1.02,p.metal);g.box(.17,.034,1.30,.38,.035,.12,p.metal);
  g.pop();
}

function baths({g,p,wrath,feature,halfX,halfZ}){
  const pools=[[.29,.29],[.23,.24]];
  for(const [i,[sw,sd]] of pools.entries()){
    const w=sw*halfX,d=sd*halfZ;
    feature(i,solid=>{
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
  for(const i of [0,1])feature(i,solid=>{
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
  feature(0,solid=>{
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
  feature(1,solid=>{
    solid.box(0,0,2.5,1.32);
    g.box(0,.33,0,2.55,.66,1.34,p.shade);
    g.box(0,.68,0,2.66,.09,1.43,p.stone);
    for(const x of [-.82,0,.82])g.box(x,.39,.68,.22,.26,.039,p.metal);
  });
}

function spiritCourt({g,p,feature,halfX,halfZ}){
  const w=halfX*.23,d=halfZ*.29;
  for(const i of [0,1]){
    feature(i,solid=>{
      for(const x of [-w*.36,w*.36]){
        g.taper(x,(1.41+solid.waterline)/2,0,.23,.13,1.41-solid.waterline,p.tile,4);
        g.taper(x,1.57,0,.14,.007,.38,p.glow,4);
      }
    },[w,d,'#1d283f','#354b70','#7496b4']);
  }
}

export function buildChurch(design,g,p,court,wrath,tools){
  court.landmarks=[];court.flames=[];
  if(!court.plan?.motif||court.plan.motif==='quiet')return [];
  const local=siteTools(g,p,court,wrath,tools,design.id);
  design.build(local);
  return local.details;
}

const visibleForms=new Set(['sail','loom','rampartPennant','outfall']);
export function animateChurch(g,details,t,wrath,reduce=false){
  for(const detail of details){
    const {x,z,y,form,turn,scale}=detail;
    if(form==='dye'||((!wrath||reduce)&&!visibleForms.has(form)))continue;
    if(g.inView&&!g.inView(x,z,2.6,y*scale))continue;
    const phase=(reduce?0:t)+.3*x+.17*z;
    g.push();g.translate(x,0,z);g.rotateY(turn*Math.PI/2);g.scale(scale,scale,scale);
    g.markCombatOccluder?.(true);
    drawChurchMotion(g,detail,phase);
    g.markCombatOccluder?.(false);
    g.pop();
  }
}

function drawChurchMotion(g,detail,phase){
  const {y,form,radius:r,tint}=detail;
  if(form==='sail'){
    const {a,b,hem}=detail;
    const point=(u,h)=>[u*(h?.84:1),h?hem+.08*u:y-u*.06,h?.36+.14*Math.sin(phase*2.1+u*.87):-.20];
    g.tri([point(a,false),point(b,true),point(b,false)],tint);
    g.tri([point(a,false),point(a,true),point(b,true)],tint);
    return;
  }
  if(form==='loom'){
    const {hem,thread}=detail;
    const sway=Math.sin(phase*2.5+detail.x*.67)*.085;
    const a=[0,y,-.05],b=[r,y,-.05],c=[r+sway,hem,sway],d=[sway,hem+.08,sway];
    g.tri([a,b,c],tint);g.tri([a,c,d],tint);
    g.tri([d,[sway+.028,hem+.079,sway],[sway+.013,hem-.11,sway]],thread);
    return;
  }
  if(form==='rampartPennant'){
    const tip=[r,y-.39+.08*Math.sin(phase*3),.19*Math.sin(phase*3)];
    g.tri([[0,y,0],tip,[.091,y-.735,.04]],tint);
    return;
  }
  if(form==='outfall'){
    const fall=[[0,y,0],[.018,1.37,.24],[-.012,-.39/detail.scale,.34]];
    for(let i=1;i<fall.length;i++){
      const [u,h,v]=fall[i-1],[a,b,c]=fall[i],width=r*(1+.14*Math.sin(phase*10+i*2.2));
      g.tri([[u-width,h,v],[u+width,h,v],[a-width*.65,b,c]],tint);
      g.tri([[a-width*.65,b,c],[u+width,h,v],[a+width*.65,b,c]],detail.shade);
    }
    return;
  }
  for(let i=0;i<4;i++){
    const f=((phase*.57+i/4)%1+1)%1,a=i*2.4+f*1.7;
    const falling=form==='chips',u=Math.sin(a)*(.13+.31*f),v=Math.cos(a)*.30;
    const yy=y+(falling?-1:1)*f*(form==='splinter'?.46:1.22);
    const stone=form==='chips'||form==='splinter',r=(stone?.095:.067)*(1-.58*f);
    g.taper(u,yy,v,r,r*.10,stone?r*2.8:.16,falling?'#d8ad88':i%2?'#e69760':'#ffca81',4);
  }
}
