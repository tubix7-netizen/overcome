// Bank sections are [depth, west bank, east bank], in fractions of court bounds.
const roomPlans={
  entry:{scale:[.87,1.01],banks:[[-1,-.58,.58],[-.64,-.58,.58],[-.64,-.88,.88],[-.39,-.88,.88],[-.24,-1,1],[.34,-1,1],[.57,-.51,.51],[1,-.51,.51]]},
  elite:{scale:[1.10,.88]},
  mid:{scale:[1.02,1.10]},
  boss:{scale:[1.40,1.37]},
  antipasTrial:{scale:[1.12,.99],banks:[[-1,-.46,.46],[-.76,-.46,.46],[-.52,-.78,.78],[-.28,-1,1],[.28,-1,1],[.56,-.79,.79],[.80,-.49,.49],[1,-.49,.49]]},
  rest:{scale:[.87,.84],banks:[[-1,-.62,.51],[-.76,-.88,.78],[-.44,-1,.93],[.43,-1,.94],[.72,-.77,.82],[1,-.41,.58]]},
  shop:{scale:[1.02,.87],banks:[[-1,-.74,.86],[-.68,-.74,.90],[-.68,-.96,.90],[-.39,-.96,1],[.42,-1,1],[.42,-.55,.79],[1,-.55,.68]]},
  workshop:{scale:[.94,.86],banks:[[-1,-.93,.63],[-.75,-.98,.87],[-.45,-.98,.87],[-.45,-.98,1],[.47,-.99,1],[.72,-.67,.94],[1,-.67,.77]]},
  treasure:{scale:[.88,.93],banks:[[-1,-.46,.46],[-.70,-.46,.46],[-.70,-.82,.82],[-.43,-.82,.82],[-.23,-1,1],[.37,-1,1],[.53,-.64,.64],[.53,-.51,.51],[1,-.51,.51]]},
  event:{scale:[.94,.92],banks:[[-1,-.59,.71],[-.64,-.89,.91],[-.41,-.97,1],[.40,-1,.91],[.40,-1,.66],[.69,-.81,.66],[1,-.62,.45]]},
  waterworks:{scale:[.88,.94],banks:[[-1,-.68,.68],[-.69,-.92,.92],[-.39,-1,1],[.42,-1,1],[.72,-.70,.84],[1,-.70,.63]]},
  ordeal:{scale:[.99,.95],banks:[[-1,-.49,.49],[-.77,-.74,.74],[-.55,-.91,.91],[-.23,-1,1],[.50,-1,1],[.72,-.77,.77],[1,-.67,.67]]}
};

const chamberBanks=[
  // Three terraced steps and a broad south apron.
  [[-1,-.38,.41],[-.83,-.38,.41],[-.83,-.63,.68],[-.66,-.63,.68],[-.66,-.94,.85],[-.39,-.94,.93],[-.25,-1,1],[.38,-1,1],[.73,-.83,.89],[1,-.66,.76]],
  // A west gallery returns around an offset eastern wing.
  [[-1,-.96,.41],[-.65,-.96,.50],[-.46,-.96,.75],[-.46,-.86,.95],[-.23,-.86,1],[.26,-1,1],[.36,-.67,1],[.70,-.67,.97],[.70,-.54,.97],[1,-.43,.91]],
  // Long causeways open into the crossing court.
  [[-1,-.34,.34],[-.74,-.34,.34],[-.55,-.73,.74],[-.55,-.85,.85],[-.30,-1,1],[.32,-1,1],[.50,-.83,.83],[.66,-.43,.43],[1,-.43,.43]],
  // Wide northwest and southeast chamfers break the straight sightlines.
  [[-1,-.44,.68],[-.77,-.71,.94],[-.42,-1,.94],[-.27,-1,1],[.27,-1,1],[.46,-.85,1],[.76,-.58,.81],[1,-.42,.52]],
  // One long flank and stepped recesses on the opposite side.
  [[-1,-.57,.96],[-.76,-.57,.96],[-.76,-.76,.96],[-.49,-.76,.96],[-.28,-1,1],[.25,-1,1],[.44,-.77,1],[.44,-.77,.89],[.79,-.72,.89],[1,-.58,.70]],
  // Alternating balconies keep two distinct side courts beside the axis.
  [[-1,-.64,.71],[-.77,-.85,.71],[-.77,-.98,.92],[-.48,-.98,.92],[-.48,-.80,.81],[-.22,-1,1],[.28,-1,1],[.47,-.78,.90],[.47,-.71,1],[.77,-.71,1],[.77,-.58,.76],[1,-.58,.76]]
];
const widthScale=[1,1.09,.95,1.05,.94,1.02], depthScale=[1,.94,1.07,1.02,1.1,.97];
const portalHalfWidth=1.60, portalShoulder=2.34;
const mix=(a,b,t)=>a+(b-a)*t;

function bankAt(banks,z){
  for(let i=1;i<banks.length;i++){
    const [a,left,right]=banks[i-1],[b,west,east]=banks[i];
    if(b<=z)continue;
    const t=(z-a)/(b-a);
    return [mix(left,west,t),mix(right,east,t)];
  }
  return banks.at(-1).slice(1);
}

function courtBanks(design,kind,shape,variant,halfX,halfZ){
  const role=roomPlans[kind]?.banks, authored=design.sections;
  const combat=kind==='normal'||kind==='elite'||kind==='mid';
  const layout=chamberBanks[shape];
  const fixed=kind==='boss'||kind==='antipasTrial';
  const base=role??(fixed?authored:layout);
  const flip=Boolean(variant&1);
  const band=portalShoulder/halfZ,cap=portalShoulder/halfX,districtMix=role ? .17 : .32;
  const stations=[];
  for(const [z,west,east] of base){
    // The fixed-width flat shoulders carry the two side entrances.
    if(Math.abs(z)<=band)continue;
    const [left,right]=flip&&!fixed?[-east,-west]:[west,east];
    let [l,r]=[left,right];
    if(!fixed){
      const [districtLeft,districtRight]=bankAt(authored,z);
      l=mix(left,districtLeft,districtMix);
      r=mix(right,districtRight,districtMix);
      if(role){
        const [s,t]=bankAt(layout,z),[a,b]=flip?[-t,-s]:[s,t];
        l=mix(l,a,.16);r=mix(r,b,.16);
      }
    }
    const min=combat&&Math.abs(z)<=.71?.73:cap;
    stations.push([z,-Math.max(min,-l),Math.max(min,r)]);
  }
  // Keep landmark shoulders intact where a tapered tail first enters the play area.
  if(combat)for(const z of [-.68,.68]){
    if(z>=-band&&z<=band||stations.some(([d])=>d===z))continue;
    stations.sort(([a],[b])=>a-b);
    const [l,r]=bankAt(stations,z);
    stations.push([z,Math.min(-.73,l),Math.max(.73,r)]);
  }
  stations.push([-band,-1,1],[band,-1,1]);
  return stations.sort(([a],[b])=>a-b);
}

// The same contour cuts the paving, carries the curb and limits motion.
export function churchCourt(design,kind,shape,variant,passage) {
  const [width,depth]=design.size;
  const [scaleX,scaleZ]=roomPlans[kind]?.scale??[1,1];
  const halfX=passage?.width??width*scaleX*widthScale[shape],halfZ=passage?.depth??depth*scaleZ*depthScale[shape];
  const sections=passage?passage.banks.map(([z,l,r])=>variant&1?[z,-r,-l]:[z,l,r]):courtBanks(design,kind,shape,variant,halfX,halfZ)
    .map(([z,left,right])=>[z*halfZ,left*halfX,right*halfX]);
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
  const portal=(dx,dz,inset=.67)=>({x:dx*(halfX-inset),z:dz*(halfZ-inset)});
  return {halfX,halfZ,kind,shape,variant,edges,strips,contains,portal};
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
const masonry=[
  {rear:.76,course:1.78,toe:.77,face:'tile'},
  {rear:.82,course:2.12,toe:.54,face:'stone'},
  {rear:.61,course:1.27,toe:.83,face:'shade'},
  {rear:.91,course:2.32,toe:.63,face:'tile'},
  {rear:.73,course:1.50,toe:.68,face:'stone'},
  {rear:.87,course:1.93,toe:.73,face:'shade'}
];

// The portal opening is clipped in world units, even when a bank has several
// short segments beside the crossing.
export function encloseCourt(g,court,doors,p,segment){
  const finish=masonry[court.shape];
  function curb(x,z,u,v){
    const length=Math.hypot(u-x,v-z);
    if(length<.015)return;
    const nx=(z-v)/length,nz=(u-x)/length;
    const rear=(nx+nz*.88)<-.34;
    const h=rear?finish.rear+(court.kind==='boss'?.12:0):.27;
    g.push();g.translate((x+u)/2,0,(z+v)/2);g.rotateY(Math.atan2(u-x,v-z));
    // Local +X is inside the court. The heavy courses project outward.
    g.box(-.15,-.53,0,.55,1.06,length+.028,p.edge);
    g.box(-.24,-.74,0,finish.toe,.18,length+.035,p.shade);
    g.box(-.12,-.21,0,.67,.11,length+.038,p.tile);
    g.box(-.02,h*.50,0,.31,h,length+.026,p.shade);
    g.box(-.02,h+.031,0,.45,.079,length+.042,p.stone);
    const n=Math.ceil(length/finish.course),course=length/n;
    for(let i=0;i<n;i++){
      const offset=(i+.5)*course-length/2;
      g.box(-.192,h*.47,offset,.066,h*.49,course*.91,p[finish.face]);
      if(rear)g.box(-.027,h+.081,offset,.37,.026,course*.91,p.tile);
    }
    if(rear&&length>.72)g.box(-.027,h*.74,0,.341,.034,length,p.metal);
    g.pop();
    segment(x,z,u,v,.19);
  }
  for(const {x,z,u,v} of court.edges){
    const door=doors.find(d=>d.dx
      ?x===u&&x===d.dx*court.halfX&&Math.min(z,v)<d.z+portalHalfWidth&&Math.max(z,v)>d.z-portalHalfWidth
      :z===v&&z===d.dz*court.halfZ&&Math.min(x,u)<d.x+portalHalfWidth&&Math.max(x,u)>d.x-portalHalfWidth);
    if(!door){curb(x,z,u,v);continue;}
    const length=Math.hypot(u-x,v-z),tx=(u-x)/length,tz=(v-z)/length;
    const start=(door.x-x)*tx+(door.z-z)*tz;
    const before=start-portalHalfWidth,after=start+portalHalfWidth;
    if(before>0)curb(x,z,x+tx*before,z+tz*before);
    if(after<length)curb(x+tx*after,z+tz*after,u,v);
  }
  for(const door of doors){
    const {dx,dz}=door,{x,z}=court.portal(dx,dz,0);
    g.push();g.translate(x,0,z);g.rotateY(Math.atan2(dx,dz));
    g.box(0,-.48,-.01,portalHalfWidth*2,.96,.82,p.edge);
    g.box(0,-.05,-.020,portalHalfWidth*2,.098,.73,p.tile);
    for(const side of [-1,1]){
      g.box(side*1.39,.027,-.054,.31,.046,.78,p.stone);
      g.box(side*1.24,.053,-.092,.036,.014,.65,p.metal);
    }
    g.pop();
  }
}

// Squared distance to a capped line segment is used for curved seating,
// angled masonry and banks. Keep the cheap bounding-box rejection first.
export function solidSegment(x,z,u,v,r){
  const dx=u-x,dz=v-z;
  return {x:(x+u)/2,z:(z+v)/2,w:Math.abs(dx)+2*r,d:Math.abs(dz)+2*r,
    ax:x,az:z,dx,dz,inverse:1/(dx*dx+dz*dz||1),thickness:r};
}
