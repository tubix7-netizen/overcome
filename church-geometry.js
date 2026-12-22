import {mayRise,panelWall} from './court-dress.js';
import {pilgrimagePlan} from './room-archetypes.js';

const portalHalfWidth=1.60,portalShoulder=2.34;

// Flat landings are only as long as an actual gate needs. The rest of
// the bank, including square returns, is exactly the authored silhouette.
function courtBanks(plan,halfX,halfZ){
  const stations=[];
  for(const [z,left,right] of plan.sections){
    if(Math.abs(z)*halfZ<=portalShoulder)continue;
    stations.push([z*halfZ,Math.min(-portalShoulder,left*halfX),Math.max(portalShoulder,right*halfX)]);
  }
  stations.push([-portalShoulder,-halfX,halfX],[portalShoulder,-halfX,halfX]);
  return stations.sort(([a],[b])=>a-b);
}

export function churchCourt(design,kind,shape=0,variant=0,id=shape+1,layoutEdition=0) {
  const plan=kind==='boss'?design:pilgrimagePlan(design.id,kind,id,layoutEdition);
  const [width,depth]=plan.size;
  const halfX=kind==='boss'?width*1.4:width,halfZ=kind==='boss'?depth*1.37:depth;
  const sections=courtBanks(plan,halfX,halfZ);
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
  // Check both ends of every strip under a landmark. Checking four corners
  // alone can miss a stepped recess halfway along a quay.
  function fits(x,z,w,d){
    const lo=z-d/2,hi=z+d/2;
    if(lo < -halfZ || hi > halfZ)return false;
    for(const {az,bz,al,ar,dl,dr} of strips){
      const a=Math.max(lo,az)-az,b=Math.min(hi,bz)-az;
      if(a>=b)continue;
      if(x-w/2<al+Math.max(dl*a,dl*b)||x+w/2>ar+Math.min(dr*a,dr*b))return false;
    }
    return true;
  }
  const portal=(dx,dz,inset=.67)=>({x:dx*(halfX-inset),z:dz*(halfZ-inset)});
  return {halfX,halfZ,kind,shape,variant,edges,strips,contains,fits,portal,plan,name:plan.name};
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
export function encloseCourt(g,court,doors,p,segment,raised=[]){
  const finish=masonry[court.shape],tall=court.kind==='boss'?1.62:1.36;
  function curb(x,z,u,v){
    const length=Math.hypot(u-x,v-z);
    if(length<.015)return;
    const nx=(z-v)/length,nz=(u-x)/length;
    const rear=(nx+nz*.88)<-.34;
    const high=rear&&mayRise(court,x,z,u,v,tall);
    const h=high?tall:rear?finish.rear+(court.kind==='boss'?.12:0):.27;
    g.push();g.translate((x+u)/2,0,(z+v)/2);g.rotateY(Math.atan2(u-x,v-z));
    // Local +X is inside the court. The heavy courses project outward.
    g.box(-.15,-.53,0,.55,1.06,length+.028,p.edge);
    g.box(-.24,-.74,0,finish.toe,.18,length+.035,p.shade);
    g.box(-.12,-.21,0,.67,.11,length+.038,p.tile);
    g.box(-.10,-1.38,0,.50,.64,length+.02,p.edge);g.box(-.20,-1.09,0,.60,.09,length+.03,p.tile);
    if(high){
      panelWall(g,length,h,p,finish.course);g.pop();
      raised.push({x,z,u,v});segment(x,z,u,v,.19);return;
    }
    g.box(-.02,h*.50,0,.31,h,length+.026,p.shade);
    g.box(-.02,h+.031,0,.45,.079,length+.042,p.stone);
    const n=Math.ceil(length/finish.course),course=length/n;
    for(let i=0;i<n;i++){
      const offset=(i+.5)*course-length/2;
      g.box(-.192,h*.47,offset,.066,h*.49,course*.91,p[finish.face]);
      if(rear)g.box(-.027,h+.081,offset,.37,.026,course*.91,p.tile);
    }
    if(length>.72)g.box(-.027,h*(rear?.74:.66),0,.341,.034,length,p.metal);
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
