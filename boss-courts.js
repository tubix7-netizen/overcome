// Boss courts keep their cardinal thresholds and a broad, flat fighting floor.
// The banks, landmarks and paving tell a different story in each district.
const plans={
  ephesus:{size:[12.8,9.4],sections:[[-1,-.27,.27],[-.80,-.27,.27],[-.80,-.53,.53],[-.65,-.53,.53],[-.65,-.76,.76],[-.37,-1,1],[.39,-1,1],[.80,-.88,.88],[1,-.46,.46]]},
  smyrna:{size:[9.4,14.1],sections:[[-1,-.94,.39],[-.64,-.94,.39],[-.64,-.94,.93],[-.20,-.94,.93],[.23,-.90,.55],[.60,-.90,.55],[.60,-.49,.91],[1,-.49,.91]]},
  pergamum:{size:[12.1,11.8],sections:[[-1,0,0],[1,0,0]]},
  thyatira:{size:[14.9,8.1],sections:[[-1,-.82,.43],[-.65,-.82,.43],[-.65,-.82,.78],[-.31,-1,.78],[.31,-.78,1],[.65,-.78,.82],[.65,-.43,.82],[1,-.43,.82]]},
  sardis:{size:[11.7,11.1],sections:[[-1,-.88,.88],[-.73,-.88,.88],[-.73,-.41,.41],[-.48,-.41,.41],[-.48,-1,1],[.48,-1,1],[.48,-.41,.41],[.73,-.41,.41],[.73,-.88,.88],[1,-.88,.88]]},
  philadelphia:{size:[11.9,12.7],sections:[[-1,-.42,.42],[-.36,-.42,.42],[-.36,-1,1],[.36,-1,1],[.36,-.42,.42],[1,-.42,.42]]},
  laodicea:{size:[11.1,12.3],sections:[[-1,-.42,.42],[-.85,-.90,.90],[-.34,-.90,.90],[-.18,-.49,.49],[.23,-.45,.45],[.39,-.45,.45],[.61,-.95,.95],[.83,-.95,.95],[1,-.48,.48]]},
  inner:{size:[11.7,11.6],sections:[[-1,-.94,.27],[-.65,-.94,.27],[-.39,-.79,.88],[-.22,-.79,.93],[.24,-.93,.55],[.45,-.58,.72],[.67,-.28,.98],[1,-.28,.98]]},
  babylon:{size:[13.1,11.1],sections:[[-1,-.26,.26],[-.77,-.26,.26],[-.77,-.51,.51],[-.57,-.51,.51],[-.57,-.79,.79],[-.28,-.79,.79],[.28,-.79,.79],[.57,-.79,.79],[.57,-.51,.51],[.77,-.51,.51],[.77,-.26,.26],[1,-.26,.26]]},
  spirit:{size:[13.1,12.8],sections:[[-1,-.16,.16],[-.52,-.39,.39],[-.29,-.77,.77],[.29,-.77,.77],[.52,-.39,.39],[1,-.16,.16]]}
};
export const bossCourtDesigns=plans;

const sides=[-1,1];
const TAU=Math.PI*2;

function slab(g,x,z,u,v,w,h,y,color){
  const length=Math.hypot(u-x,v-z);
  if(length<.02)return;
  g.push();
  g.translate((x+u)/2,y,(z+v)/2);
  g.rotateY(Math.atan2(u-x,v-z));
  g.box(0,0,0,w,h,length,color);
  g.pop();
}

function stroke(g,points,color,width=.07,y=.028){
  for(let i=1;i<points.length;i++)slab(g,...points[i-1],...points[i],width,.014,y,color);
}

function at(g,x,z,angle,draw){
  g.push();
  g.translate(x,0,z);
  g.rotateY(angle);
  draw();
  g.pop();
}

function wedges(g,span,depth,steps,h,p){
  for(let i=0;i<steps;i++){
    const y=h*(i+.5)/steps,z=-i*depth/(steps*1.4);
    g.box(0,y,z,span-i*.12,h/steps,depth-i*depth/(steps*1.35),i%2?p.shade:p.tile);
    g.box(0,y+h/steps*.48,z+depth/2-i*depth/(steps*2.7),span-i*.12,.052,.075,p.stone);
  }
}

function column(g,x,z,h,r,p){
  g.box(x,.11,z,r*2.61,.22,r*2.61,p.edge);
  g.taper(x,.29,z,r*1.14,r,.18,p.stone,10);
  g.taper(x,h*.51,z,r*.9,r*.71,h-.52,p.shade,12);
  g.taper(x,h*.52,z,r*.79,r*.61,h-.69,p.stone,12);
  g.taper(x,h-.17,z,r*.73,r*1.23,.27,p.tile,10);
  g.box(x,h-.003,z,r*2.48,.14,r*2.48,p.stone);
}

function arch(g,r,bottom,thickness,z,stone,edge,start=0,end=Math.PI){
  const front=z+thickness*.53,back=z-thickness*.53,outer=r+thickness;
  for(let i=0;i<10;i++){
    const a=start+(end-start)*(i+.03)/10,b=start+(end-start)*(i+.975)/10;
    const a0=[r*Math.cos(a),bottom+r*Math.sin(a)],b0=[r*Math.cos(b),bottom+r*Math.sin(b)];
    const a1=[outer*Math.cos(a),bottom+outer*Math.sin(a)],b1=[outer*Math.cos(b),bottom+outer*Math.sin(b)];
    const u=[...a0,front],v=[...b0,front],w=[...b1,front],s=[...a1,front];
    const q=[...a0,back],t=[...b0,back],m=[...b1,back],n=[...a1,back];
    g.tri([u,s,w],stone);g.tri([u,w,v],stone);
    g.tri([q,m,n],edge);g.tri([q,t,m],edge);
    g.tri([q,u,v],edge);g.tri([q,v,t],edge);
    g.tri([n,m,w],stone);g.tri([n,w,s],stone);
  }
}

function fabric(g,x,y,z,w,h,c1,c2){
  for(let i=0;i<5;i++){
    const offset=i/5,from=x+offset*w,to=from+w/5;
    const drape=(i%2)*.047,next=((i+1)%2)*.047;
    const hem=y-h+Math.abs(offset-.45)*h*.26;
    const a=[from,y,z+drape],b=[to,y,z+next],c=[to,hem+.024,z+next+.109],d=[from,hem,z+drape+.11];
    for(const vertices of [[a,d,b],[b,d,c],[b,d,a],[c,d,b]])g.tri(vertices,i%3===0?c2:c1);
  }
  g.beam(x-.09,y+.055,z,x+w+.09,y+.055,z,.027,c2);
}

function stageTools(g,p,court,wrath,solids){
  const {halfX,halfZ}=court;
  function site(fx,fz,w,d,build,angle=0){
    const x=fx*halfX,z=fz*halfZ;
    if(w&&d){
      const u=Math.abs(Math.cos(angle)),v=Math.abs(Math.sin(angle));
      solids.rect(x,z,w*u+d*v,w*v+d*u);
    }
    at(g,x,z,angle,build);
  }
  function pool(fx,fz,w,d,water){
    const x=fx*halfX,z=fz*halfZ;
    solids.waterHole(x,z,w,d,water);
    return {x,z};
  }
  return {g,p,halfX,halfZ,wrath,site,pool,solid:solids};
}

// Orchestra floor between two curved grandstands. Raised seating replaces
// the ordinary courts' loose rows of small objects.
function ephesus({g,p,halfX,halfZ,site,solid}){
  for(const side of sides){
    const cx=side*halfX*.57,cz=-halfZ*.20;
    for(let tier=0;tier<3;tier++){
      const r=2.6+tier*.73,h=.38+tier*.36,span=side*1.51;
      for(let i=0;i<8;i++){
        const a=span*(i/8-.52)+side*1.61,b=span*((i+1)/8-.52)+side*1.61;
        const x=cx+side*(Math.cos(a)*r-1.3),z=cz+Math.sin(a)*r;
        const u=cx+side*(Math.cos(b)*r-1.3),v=cz+Math.sin(b)*r;
        if(Math.min(Math.abs(x),Math.abs(u))<6.16)continue;
        slab(g,x,z,u,v,.72,h,h*.5,p.shade);
        slab(g,x,z,u,v,.78,.102,h-.038,i%3===0?p.tile:p.stone);
        slab(g,x,z,u,v,.80,.035,h-.123,p.metal);
        solid.segment(x,z,u,v,.38);
      }
    }
    site(side*.56,-.54,2.15,1.26,()=>{
      g.box(0,.20,0,2.08,.40,1.16,p.edge);
      g.box(0,.46,0,2.15,.16,1.22,p.stone);
      for(const x of [-.79,.79])column(g,x,0,2.16,.27,p);
      g.box(0,2.25,0,2.08,.25,.55,p.stone);
      fabric(g,-.54,2.08,.105,1.08,.96,'#48695f',p.metal);
    });
  }
}

// One damaged hull is moored beside the north-west quay. The other bank
// carries a crane and stone mooring blocks, keeping the central deck open.
function smyrna({g,p,halfX,halfZ,site,pool,wrath}){
  const w=halfX*.238,d=halfZ*.362;
  const water=wrath?{bed:'#292e41',surface:'#514454',foam:'#ad857e'}:{bed:'#1b3946',surface:'#355e6b',foam:'#7c9b99'};
  for(const side of sides){
    const {x,z}=pool(side*.585,-.27,w,d,water);
    for(let i=0;i<11;i++){
      const end=z-d/2+(i+.5)*d/11;
      g.box(x-side*(w/2+.52),.068,end,1.02,.138,d/11-.038,i%4===1?'#856d57':'#5d514b');
    }
    for(const f of [-.44,.44]){
      g.taper(x-side*(w/2+.53),.34,z+d*f,.165,.137,.52,p.shade,10);
      g.taper(x-side*(w/2+.53),.59,z+d*f,.196,.135,.15,p.metal,12);
    }
    if(side!==-1)continue;
    at(g,x,z,-.12,()=>{
      const keel=d*.41;
      for(let i=0;i<8;i++){
        const v=i/7,z=(2*v-1)*keel,span=Math.sin(v*Math.PI)*w*.39;
        for(const side of sides){
          g.beam(0,-.26,z,side*span*.80,.27,z,.092,'#76513e');
          g.beam(side*span*.80,.27,z,side*span,.72,z,.08,'#9d7a56');
          if(!i)continue;
          const last=Math.sin((i-1)*Math.PI/7)*w*.39,z0=z-2*keel/7;
          g.beam(side*last,.44,z0,side*span,.44,z,.124,'#59483b');
        }
      }
      g.beam(0,-.16,keel,0,.48,-keel,.16,'#685040');
      g.beam(0,-.05,0,.18,3.38,-.28,.115,'#876848');
      g.beam(-1.47,2.67,-.19,1.54,2.28,-.19,.080,'#936e4c');
      g.beam(.15,3.31,-.24,.12,.39,keel*.91,.026,'#a89373');
      fabric(g,-1.28,2.52,-.16,2.44,1.35,'#a5987f','#6e8482');
    });
  }
  site(.545,-.53,1.74,1.26,()=>{
    g.box(0,.27,0,1.60,.52,1.19,p.shade);
    g.box(0,.56,0,1.72,.13,1.27,p.stone);
    g.beam(.29,.56,0,.29,3.89,0,.15,'#795f48');
    g.beam(.63,3.87,0,-1.87,3.02,0,.131,'#8b6a4e');
    g.beam(.28,1.32,0,-1.51,3.14,0,.092,'#725239');
    g.beam(-1.79,3.01,0,-1.79,1.60,0,.027,p.metal);
    g.taper(-1.79,1.49,0,.17,.078,.19,p.edge,10);
  });
}

function pergamum({g,p,site,wrath}){
  for(const side of sides){
    site(side*.56,-.33,3.2,2.45,()=>{
      wedges(g,2.76,2.16,4,1.24,p);
      const base=[[-.62,1.33,.38],[.55,1.33,.38],[.61,1.33,-.28],[-.48,1.33,-.46]];
      const tip=[side*.32,4.9,-.19];
      for(let i=0;i<base.length;i++){
        const a=base[i],b=base[(i+1)%base.length];
        g.tri([a,b,tip],[p.stone,p.tile,p.shade,'#a18d80'][i]);
        g.tri([tip,b,a],[p.stone,p.tile,p.shade,'#a18d80'][i]);
      }
      g.box(0,1.48,.03,1.49,.15,.91,p.metal);
      if(wrath)g.beam(.12,1.59,.34,side*.34,3.58,.06,.029,'#af7159');
    });
    site(side*.55,.31,2.48,1.37,()=>{
      g.box(0,.24,0,2.34,.47,1.22,p.shade);
      g.box(0,.55,0,2.48,.17,1.35,p.stone);
      for(let i=0;i<5;i++){
        const x=(i-2)*.40,d=.79+Math.abs(i-2)*.075;
        g.box(x,.82,-.07,.26,.39,d,i%2?p.tile:p.shade);
      }
    },side*.48);
  }
}

function thyatira({g,p,site,wrath}){
  site(-.60,-.33,3.27,2.9,()=>{
    const chimney=.89;
    g.box(0,.21,0,3.20,.42,2.74,p.edge);
    for(const sign of sides){
      g.box(sign*.96,1.05,.04,.63,1.76,2.36,p.shade);
      for(let i=0;i<6;i++)g.box(sign*.987,.48+i*.24,1.28,.67,.217,.093,i%2?'#736360':'#846e64');
    }
    g.box(0,1.21,-.30,1.47,1.71,.70,p.edge);
    arch(g,.68,1.00,.283,1.20,p.stone,p.shade);
    g.box(0,.787,.75,1.33,.071,.73,wrath?'#805348':'#634c48');
    for(let i=-2;i<=2;i++)g.box(i*.24,.83,.85,.072,.03,.84,'#80716b');
    for(const sign of sides)g.box(sign*.81,2.12,0,1.18,.17,2.47,p.tile);
    g.box(0,2.225,-.07,2.56,.268,2.27,p.shade);
    for(let i=0;i<6;i++)g.box(chimney,2.44+i*.24,-.51,.82-i*.036,.222,.82-i*.032,i%2?p.tile:p.shade);
    g.box(chimney,3.86,-.51,.87,.18,.87,p.edge);
  });
  site(.60,-.12,2.96,2.1,()=>{
    for(const x of [-1.27,1.27])g.box(x,1.54,0,.20,3.05,.42,'#5a4a4b');
    g.box(0,.39,0,2.80,.19,1.75,p.shade);
    g.beam(-1.34,2.94,0,1.34,2.94,0,.129,'#876154');
    g.beam(-1.34,1.05,.13,1.34,1.05,.13,.070,'#684f49');
    for(let i=0;i<13;i++){
      const x=-1.11+i*.184;
      g.beam(x,1.08,.14,x,2.91,0,.015,i%2===0?'#ae8871':'#8f6864');
    }
    fabric(g,-.93,2.89,.063,1.84,1.53,'#794356','#a37b68');
    for(const z of [.66,-.66])g.box(0,.133,z,2.87,.24,.295,p.tile);
  },-.19);
}

function sardis({g,p,site}){
  for(const side of sides){
    site(side*.61,-.31,2.20,3.35,()=>{
      g.box(0,.33,0,2.14,.66,3.28,p.shade);
      g.box(0,.70,0,2.18,.16,3.30,p.stone);
      for(let i=0;i<4;i++){
        const z=-1.24+i*.81,height=side===1&&i===3?.56:1.31;
        g.box(side*.66,.73+height*.5,z,.74,height,.50,i%2?p.tile:p.shade);
        g.box(side*.66,.765+height,z,.86,.12,.65,p.stone);
      }
      g.box(side*.56,.96,0,.51,.40,3.31,p.tile);
    });
  }
  site(-.55,.33,2.44,1.67,()=>{
    wedges(g,2.35,1.33,3,.70,p);
    for(const side of sides)column(g,side*.82,0,2.70,.29,p);
    g.box(0,2.72,0,2.24,.26,.64,p.stone);
    g.beam(0,2.68,.12,0,2.38,.12,.08,'#695642');
    g.taper(0,2.09,.12,.41,.18,.63,'#917853',20);
    g.taper(0,1.745,.12,.46,.43,.14,'#aa8e5d',20);
    g.taper(0,1.657,.12,.445,.439,.045,'#554a40',20);
    g.ball(0,1.62,.12,.083,.11,.079,'#947a53');
  },.16);
}

function philadelphia({g,p,site,wrath}){
  for(const side of sides)for(const sign of sides){
    site(side*.55,sign*.245,2.76,1.9,()=>{
      const upper=sign<0?2.26:1.89;
      g.box(0,.12,0,2.68,.24,1.63,p.shade);
      g.box(0,.29,.17,2.74,.155,1.68,p.stone);
      g.box(0,1.29,-.073,1.83,1.98,.255,sign<0?p.roof:p.edge);
      for(const s of sides)column(g,s*1.02,0,upper+.53,.284,p);
      arch(g,.749,upper-.49,.278,.05,p.stone,p.tile);
      g.box(0,upper+.62,-.013,2.70,.158,.50,p.tile);
      for(let i=-3;i<=3;i++){
        const x=i*.217,height=upper-1.22+Math.sqrt(.73*.73-x*x);
        g.box(x,1.02+(height-.21)*.5,.15,.109,height-.23,.068,i===0?p.metal:p.shade);
      }
      g.box(0,1.43,.212,.32,.22,.055,wrath?'#8a6261':p.metal);
    },side*-.53);
  }
}

function laodicea({g,p,halfX,halfZ,site,pool,solid,wrath}){
  const w=halfX*.245,d=halfZ*.35;
  for(const side of sides){
    const warm=side===1;
    const water=warm?{bed:'#4a3946',surface:wrath?'#745055':'#675058',foam:'#b88e79',warm:true}
      :{bed:'#2b4658',surface:'#4d7180',foam:'#84a8ac'};
    const {x,z}=pool(side*.54,-.49,w,d,water);
    solid.rect(x,z,w+.69,d+.70);
    for(const sign of sides){
      const u=x+sign*(w*.5+.15),v=z+sign*(d*.5+.15);
      g.box(u,.145,z,.31,.282,d+.57,p.shade);
      g.box(u,.304,z,.44,.08,d+.70,p.stone);
      g.box(x,.145,v,w+.63,.28,.31,p.shade);
      g.box(x,.304,v,w+.69,.08,.44,p.stone);
    }
    site(side*.51,-.76,1.93,1.32,()=>{
      g.box(0,.25,0,1.86,.48,1.19,p.shade);
      g.box(0,.53,0,1.92,.13,1.23,p.stone);
      for(const sign of sides)column(g,sign*.66,0,2.43,.235,p);
      g.box(0,2.51,0,1.88,.22,.61,p.tile);
      g.taper(0,1.14,.14,.34,.20,.93,warm?'#8b5e51':'#638787',16);
      g.taper(0,1.67,.14,.23,.38,.12,p.metal,16);
    });
  }
}

function inner({g,p,site,wrath}){
  for(const side of sides){
    const dark=side===1;
    site(side*.61,-.23,1.86,3.32,()=>{
      const stone=dark?'#59647c':p.stone,reflect=dark?'#415277':'#657991';
      g.box(0,.21,0,1.64,.41,3.23,p.edge);
      g.box(0,.5,0,1.76,.18,3.30,p.shade);
      g.box(0,2.24,-.11,1.60,3.31,.48,stone);
      g.box(0,2.26,.152,1.43,3.09,.081,p.edge);
      g.box(0,2.26,.205,1.31,2.99,.043,reflect);
      for(const x of [-.735,.735])g.box(x,2.25,.237,.077,3.31,.15,stone);
      g.box(0,3.90,.239,1.552,.113,.147,stone);
      g.tri([[-.63,1.12,.245],[.57,2.79,.245],[-.59,3.00,.245]],dark?'#53658a':'#8a9bad');
      g.tri([[.59,3.68,.245],[-.03,3.61,.245],[.62,2.47,.245]],dark?'#626f8b':'#a5afba');
      if(wrath||dark){
        g.beam(-.55,3.77,.252,-.16,2.76,.252,.016,'#2c344b');
        g.beam(-.16,2.76,.252,.42,2.29,.252,.014,'#2c344b');
        g.beam(-.16,2.76,.252,-.24,1.02,.252,.014,'#2c344b');
      }
    },side*-.75);
  }
}

function babylon({g,p,site,wrath}){
  for(const side of sides){
    site(side*.61,-.39,3.67,3.83,()=>{
      const crown=side===1?4.03:4.68;
      wedges(g,3.53,3.41,4,1.14,p);
      g.box(0,1.35,-.41,3.19,.44,2.62,p.roof);
      for(const x of [-.97,.97]){
        g.box(x,2.53,-.36,.69,2.20,1.00,p.edge);
        g.box(x,1.57,.20,.91,.23,.19,p.metal);
        g.box(x,2.55,.145,.58,1.68,.073,wrath?'#765152':'#936d59');
        g.box(x,3.61,-.36,.94,.31,1.21,p.stone);
      }
      g.box(0,2.63,-.54,1.19,2.55,.53,p.shade);
      g.box(0,3.91,-.37,3.02,.23,1.39,p.metal);
      for(let i=0;i<5;i++){
        const x=(i-2)*.57,height=(.20+(.10*(2-Math.abs(i))))*(side===1?.72:1);
        g.box(x,4.03+height*.5,-.37,.401,height,1.08,p.roof);
      }
      fabric(g,-.33,crown-.99,.18,.66,.93,'#854e55','#a47a64');
    });
    site(side*.53,.42,2.16,1.28,()=>{
      g.box(0,.23,0,2.07,.44,1.25,p.edge);
      g.box(0,.49,0,2.19,.17,1.27,p.stone);
      g.box(0,.81,-.08,1.63,.54,.82,p.roof);
      for(const x of [-.55,0,.55]){
        g.taper(x,1.15,.02,.23,.16,.22,p.metal,8);
        g.taper(x,1.35,.02,.12,.05,.27,p.metal,8);
      }
    },side*-.24);
  }
}

function spirit({g,p,site,wrath}){
  const stone=wrath?'#697492':'#8398b0',edge='#46607b';
  for(const side of sides)for(const [z,rise,w,d] of [[-.22,3.90,2.55,2.21],[.24,2.78,2.15,1.56]]){
    site(side*.60,z,w,d,()=>{
      g.box(0,.17,0,w-.075,.33,d-.10,p.edge);
      g.box(0,.405,0,w,.15,d,p.tile);
      g.box(0,.58,0,w*.82,.19,d*.79,p.shade);
      const rock=[[-.71,.67,.28],[.11,.67,.63],[.71,.67,.11],[.36,.67,-.57],[-.48,.67,-.42]];
      const shoulders=[[-.42,rise*.64,.17],[.03,rise*.68,.30],[.35,rise*.67,.08],[.16,rise*.67,-.32],[-.26,rise*.67,-.22]];
      const peak=[side*.42,rise,-.37];
      for(const [i,a] of rock.entries()){
        const j=(i+1)%rock.length,b=rock[j],u=shoulders[i],v=shoulders[j],c=[stone,p.tile,edge,p.shade,'#6b809e'][i];
        for(const vertices of [[a,b,u],[b,v,u],[u,v,peak]])g.tri(vertices,c);
      }
      for(const x of [-.88,.91]){
        g.taper(x,.86,-.23,.18,.124,.29,p.shade,7);
        g.taper(x,1.17,-.23,.14,.013,.39,stone,7);
      }
    },side*(.30+z*.54));
  }
}

const builds={ephesus,smyrna,pergamum,thyatira,sardis,philadelphia,laodicea,inner,babylon,spirit};

export function buildBossCourt(id,g,p,court,wrath,solids){
  builds[id](stageTools(g,p,court,wrath,solids));
}

function strip(g,x,z,w,d,tint,y=.013){
  g.box(x,y,z,w,.014,d,tint);
}

const floors={
  ephesus(g,p){
    // Laid around the orchestra, with the inner surface deliberately plain.
    for(const side of sides){
      stroke(g,[[side*3.24,-5.65],[side*4.74,-4.15],[side*5.28,-1.79],[side*5.35,2.15],[side*4.77,4.54],[side*3.69,5.61]],p.tile,.17);
      stroke(g,[[side*3.58,-5.83],[side*5.09,-4.29],[side*5.61,-1.82],[side*5.62,2.15],[side*5.08,4.76],[side*3.93,5.88]],p.shade,.11);
      for(let i=0;i<11;i++){
        const a=-.51+i*.102;
        stroke(g,[[side*(5.34-Math.abs(a)*.74),a*8.6],[side*(5.63-Math.abs(a)*.74),a*8.6]],p.metal,.052,.039);
      }
    }
  },
  smyrna(g,p){
    for(const side of sides){
      const x=side*4.87;
      for(let i=-5;i<=5;i++){
        strip(g,x,i*1.04,1.96,1.015,i%4===0?'#6f695f':'#60605c');
        strip(g,x,i*1.04-.39,1.89,.034,'#4b5355',.023);
      }
      stroke(g,[[side*3.83,-6.1],[side*3.83,6.2]],p.tile,.13);
      stroke(g,[[side*5.89,-5.78],[side*5.89,5.78]],p.shade,.16);
    }
  },
  pergamum(g,p){
    for(const side of sides){
      for(const sign of sides){
        const w=side*4.51,z=sign*4.77;
        stroke(g,[[side*.96,z],[side*3.23,z],[w,sign*3.23],[w,sign*1.42]],p.tile,.18);
        stroke(g,[[side*1.29,z+sign*.36],[side*3.40,z+sign*.36],[w+side*.34,sign*3.36]],p.metal,.077);
        for(let i=0;i<3;i++)strip(g,side*(3.24+i*.38),sign*(4.79-i*.43),.28,.14,p.shade,.036);
      }
    }
  },
  thyatira(g,p){
    for(const side of sides){
      strip(g,side*4.6,0,1.51,12.39,p.shade);
      stroke(g,[[side*3.81,-6],[side*3.81,6]],p.tile,.104);
      stroke(g,[[side*5.38,-6],[side*5.38,6]],p.metal,.076);
      for(let i=-6;i<=6;i++){
        const z=i*.865;
        stroke(g,[[side*4.9,z-.34],[side*4.24,z],[side*4.9,z+.34]],i%3===0?'#81656a':'#78696e',.110,.033);
      }
    }
  },
  sardis(g,p){
    for(const side of sides){
      for(const z of [-3.9,3.9]){
        strip(g,side*4.63,z,1.8,3.73,p.shade);
        stroke(g,[[side*3.74,z-1.85],[side*5.4,z-1.85],[side*5.4,z+1.85],[side*3.74,z+1.85]],p.tile,.14);
        for(let i=0;i<4;i++)strip(g,side*4.83,z-1.2+i*.80,1,.10,i===2?p.metal:p.edge,.035);
      }
    }
  },
  philadelphia(g,p){
    for(const side of sides)for(const sign of sides){
      stroke(g,[[side*2.65,sign*5.69],[side*2.65,sign*4.13],[side*4.97,sign*4.13],[side*4.97,sign*2.05]],p.tile,.139);
      stroke(g,[[side*2.89,sign*5.69],[side*2.89,sign*4.40],[side*5.23,sign*4.40],[side*5.23,sign*2.21]],p.metal,.057);
    }
    for(const z of [-6.10,6.10]){
      strip(g,0,z,4.87,.22,p.shade);
      for(let i=-3;i<=3;i++)strip(g,i*.66,z,.31,.10,p.tile,.034);
    }
  },
  laodicea(g,p){
    for(const side of sides){
      strip(g,side*4.76,.10,1.1,11.5,side===1?'#746477':'#60717f');
      for(const x of [side*4.18,side*5.33])stroke(g,[[x,-5.61],[x,5.81]],p.tile,.090);
      for(let i=-4;i<=4;i++){
        strip(g,side*4.76,i*1.19,.71,.12,i%2===0?p.metal:p.shade,.031);
      }
    }
    for(const z of [-5.65,5.65])stroke(g,[[-4.28,z],[-2.12,z],[0,z*.931],[2.12,z],[4.28,z]],p.shade,.13);
  },
  inner(g,p){
    const broken=[[-4.92,-6],[-3.55,-4.26],[-.57,-1.28],[-.92,.59],[2.38,2.86],[4.99,6]];
    const patch=[[-5.82,-6.10],...broken.slice(0,-1)];
    for(let i=1;i<patch.length;i++){
      const v=patch[i-1],w=patch[i];
      // Narrow fissure shadow continues across the paving at floor height.
      const base=[-2.95,.011,-1.30],a=[v[0],.011,v[1]],b=[w[0],.011,w[1]];
      const area=(a[2]-base[2])*(b[0]-base[0])-(a[0]-base[0])*(b[2]-base[2]);
      g.tri(area>0?[base,a,b]:[base,b,a],i%2?'#4b5770':'#44546e');
    }
    stroke(g,broken,p.edge,.116,.023);
    stroke(g,[[-3.55,-4.26],[-2.17,-4.76],[-1.57,-5.81]],p.shade,.071);
    stroke(g,[[2.38,2.86],[3.83,2.02],[5.10,2.14]],p.shade,.071);
  },
  babylon(g,p){
    for(const side of sides){
      strip(g,side*4.53,0,2.56,12.95,'#63535c');
      stroke(g,[[side*3.18,-6.47],[side*3.18,6.47]],p.tile,.155);
      stroke(g,[[side*3.49,-6.49],[side*3.49,6.49]],p.metal,.072);
      stroke(g,[[side*5.86,-6.49],[side*5.86,6.49]],p.shade,.19);
      for(let i=-5;i<=5;i++){
        strip(g,side*4.51,i*1.13,1.08,.17,p.shade,.027);
        if(i%3===0)strip(g,side*4.10,i*1.13,.23,.23,p.metal,.038);
      }
    }
  },
  spirit(g,p){
    for(let i=-5;i<=5;i++){
      const z=i*1.15,x=i%2*.67;
      strip(g,x,z,7.58,1.116,i%3===0?'#4e5e79':'#465672');
      for(const side of sides)strip(g,x+side*3.84,z,.10,1.116,p.tile,.029);
      if(i%3===0)for(const side of sides)stroke(g,[[x+side*4.2,z],[x+side*5.34,z-.50]],p.shade,.096,.032);
    }
  }
};

export function paveBossCourt(id,g,p,court){
  floors[id](g,p,court);
}
