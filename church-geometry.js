// Each pair is [depth, half-width] in fractions of the court bounds.
// Service rooms have recognizable shapes even when they share a district.
const roomPlans={
  entry:{scale:[.87,1.01],banks:[[-1,.50],[-.53,.50],[-.53,1],[.35,1],[.35,.54],[1,.54]]},
  elite:{scale:[1.10,.88]},
  mid:{scale:[1.02,1.10]},
  boss:{scale:[1.40,1.37]},
  antipasTrial:{scale:[1.12,.99],banks:[[-1,.46],[-.76,.46],[-.52,.78],[-.28,1],[.28,1],[.56,.79],[.80,.49],[1,.49]]},
  rest:{scale:[.87,.84],banks:[[-1,.69],[-.66,.69],[-.66,1],[.60,1],[1,.55]]},
  shop:{scale:[1.02,.87],banks:[[-1,.86],[-.60,.86],[-.60,1],[.45,1],[.45,.66],[1,.66]]},
  workshop:{scale:[.94,.86],banks:[[-1,.76],[-.76,1],[.50,1],[.85,.78],[1,.78]]},
  treasure:{scale:[.88,.93],banks:[[-1,.48],[-.65,.78],[-.36,1],[.38,1],[.38,.56],[1,.56]]},
  event:{scale:[.94,.92],banks:[[-1,.64],[-.60,.84],[-.45,1],[.44,1],[.73,.75],[1,.62]]},
  waterworks:{scale:[.88,.94],banks:[[-1,.68],[-.69,.92],[-.38,1],[.44,1],[.77,.76],[1,.76]]},
  ordeal:{scale:[.99,.95],banks:[[-1,.73],[-.62,1],[.62,1],[1,.73]]}
};

// Consecutive sections at one depth make a square shoulder. Sloping banks make
// chamfers. The same contour cuts the paving, carries the curb and limits motion.
export function churchCourt(design,kind,shape,variant) {
  const [width,depth]=design.size;
  const plan=roomPlans[kind], [scaleX,scaleZ]=plan?.scale??[1,1];
  const halfX=width*scaleX*[1,1.09,.95,1.05,.94,1.02][shape];
  const halfZ=depth*scaleZ*[1,.94,1.07,1.02,1.1,.97][shape];
  const banks=plan?.banks?.map(([z,span])=>[z,-span,span])??design.sections;
  const sections=banks.map(([z,left,right])=>[z*halfZ,left*halfX,right*halfX]);
  const rim=[...sections.map(([z,l])=>[l,z]),...sections.map(([z,,r])=>[r,z]).reverse()];
  const edges=[];
  for(let i=0;i<rim.length;i++){
    const [x,z]=rim[i],[u,v]=rim[(i+1)%rim.length];
    if(x!==u||z!==v)edges.push({x,z,u,v});
  }
  const strips=[];
  for(let i=1;i<sections.length;i++){
    const [az,al,ar]=sections[i-1],[bz,bl,br]=sections[i];
    if(bz===az)continue;
    strips.push({az,bz,al,ar,dl:(bl-al)/(bz-az),dr:(br-ar)/(bz-az)});
  }
  function contains(x,z){
    for(const s of strips){
      if(z<s.az||z>s.bz)continue;
      const dz=z-s.az;
      if(x>=s.al+s.dl*dz&&x<=s.ar+s.dr*dz)return true;
    }
    return false;
  }
  return {halfX,halfZ,kind,shape,variant,edges,strips,contains};
}

// Clip one convex strip at a vertical line. Only pool edges introduce splits.
function clipBank(poly,x,keepLeft){
  const inside=p=>keepLeft?p[0]<=x:p[0]>=x;
  const out=[];
  for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length];
    if(inside(a))out.push(a);
    if(inside(a)!==inside(b))out.push([x,a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0])]);
  }
  return out;
}
function pave(g,poly,color){
  for(let i=1;i<poly.length-1;i++)g.tri([poly[0],poly[i],poly[i+1]].map(([x,z])=>[x,0,z]),color);
}
export function paveCourt(g,court,pits,color){
  for(const {az,bz,al,ar,dl,dr} of court.strips){
    const cuts=[az,bz,...pits.flatMap(q=>[q.z-q.d/2,q.z+q.d/2]).filter(z=>z>az&&z<bz)];
    cuts.sort((a,b)=>a-b);
    for(let i=1;i<cuts.length;i++){
      const lo=cuts[i-1],hi=cuts[i];
      if(lo===hi)continue;
      const poly=[[al+dl*(lo-az),lo],[al+dl*(hi-az),hi],[ar+dr*(hi-az),hi],[ar+dr*(lo-az),lo]];
      const holes=pits.filter(q=>q.z-q.d/2<hi&&q.z+q.d/2>lo).sort((a,b)=>(a.x-a.w/2)-(b.x-b.w/2));
      let rest=poly;
      for(const q of holes){
        pave(g,clipBank(rest,q.x-q.w/2,true),color);
        rest=clipBank(rest,q.x+q.w/2,false);
      }
      pave(g,rest,color);
    }
  }
}
// The footing follows each bank, including inward corners. The cardinal edge
// that owns a portal is cut on both sides of its threshold.
export function encloseCourt(g,court,doors,p,segment){
  function curb(x,z,u,v){
    const length=Math.hypot(u-x,v-z);
    if(length<.015)return;
    const h=(z+v)*.5<-.4*court.halfZ?.67:.30;
    g.push();g.translate((x+u)/2,0,(z+v)/2);g.rotateY(Math.atan2(u-x,v-z));
    g.box(0,-.46,0,.41,.92,length+.04,p.edge);
    g.box(0,h/2,0,.29,h,length+.04,p.shade);
    g.box(0,h+.045,0,.40,.09,length+.06,p.stone);
    if(length>1.4){
      g.box(0,h*.68,0,.314,.046,length,p.metal);
      const n=Math.ceil(length/2);
      for(let i=0;i<n;i++)g.box(0,h+.11,(i+.5)*length/n-length/2,.42,.04,.09,p.edge);
    }
    g.pop();
    segment(x,z,u,v,.19);
  }
  for(const {x,z,u,v} of court.edges){
    const door=doors.find(d=>d.dx
      ?x===u&&x===d.dx*court.halfX&&Math.min(z,v)<0&&Math.max(z,v)>0
      :z===v&&z===d.dz*court.halfZ&&Math.min(x,u)<0&&Math.max(x,u)>0);
    if(!door){curb(x,z,u,v);continue;}
    const tx=Math.sign(u-x),tz=Math.sign(v-z),cx=door.dx*court.halfX,cz=door.dz*court.halfZ;
    curb(x,z,cx-tx*1.5,cz-tz*1.5);curb(cx+tx*1.5,cz+tz*1.5,u,v);
    g.box(cx,-.45,cz,door.dx?.40:3,.90,door.dx?3:.40,p.edge);
  }
}

// Squared distance to a capped line segment is used for curved seating,
// angled masonry and banks. Keep the cheap bounding-box rejection first.
export function solidSegment(x,z,u,v,r){
  const dx=u-x,dz=v-z;
  return {x:(x+u)/2,z:(z+v)/2,w:Math.abs(dx)+2*r,d:Math.abs(dz)+2*r,
    ax:x,az:z,dx,dz,inverse:1/(dx*dx+dz*dz||1),thickness:r};
}
