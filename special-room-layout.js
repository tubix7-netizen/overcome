// Room plans keep their interaction anchors and obstructions in the same
// coordinates. A tight court can use a shallower or mirrored furnishing.
const layouts={
  rest:{shift:1.95,depth:.15,action:[0,-.80],core:[[0,-2.20,.43],[1.12,-1.46,.40]],
    structure:side=>[[side*2.66,-2.51,.27,2.35],[side*1.92,-3.69,1.70,.27]]},
  treasure:{shift:1.95,depth:-.36,action:[0,-.95],core:[[0,-2,.43]],
    structure:side=>[[side*1.88,-3.80,2.04,1.02],[-side*.70,-4.14,1.68,.74],[side*2.03,-1.67,.24,1.34]]},
  shop:{shift:2.18,depth:.36,action:[0,-.88],core:[[0,-2.75,3.2,1.05]],
    structure:side=>[[side*1.72,-1.58,.77,1.65]]},
  workshop:{shift:2.36,depth:.10,action:[0,-.88],core:[[0,-2.75,3.2,1.05]],
    structure:side=>[[-side*1.72,-1.47,.80,1.97],[side*1.93,-3.66,.98,.72]]},
  event:{shift:2.02,depth:.12,action:[0,-1.83],core:[[0,-2.78,.54]],
    structure:side=>[[side*1.58,-3.21,.34,1.28],[-side*.72,-3.89,1.24,.27]]},
  waterworks:{shift:1.33,depth:-.55,action:[0,-.53],core:[[0,-2.15,3.72,1.91]],
    structure:()=>[[-1.89,.18,1,1.80],[1.89,.18,1,1.80]]},
  ordeal:{shift:2.84,depth:-3.72,action:[0,1.14],core:[[0,0,1.76,1.28]],
    structure:side=>[[side*.68,2.53,.34,1.26],[side*.68,4.30,.34,.74]]},
};

function contains(box,x,z,radius){
  const [bx,bz,w,d]=box,dx=Math.abs(x-bx),dz=Math.abs(z-bz);
  if(d===undefined)return dx*dx+dz*dz<(w+radius)**2;
  const u=Math.max(0,dx-w/2),v=Math.max(0,dz-d/2);
  return u*u+v*v<=radius*radius;
}

function fit([x,z,w,d],canWalk){
  const dx=d===undefined?w:w/2,dz=d===undefined?w:d/2;
  return [-1,0,1].every(a=>[-1,0,1].every(b=>canWalk(x+a*dx,z+b*dz,.10)));
}

function connected(start,action,walkable,halfX,halfZ){
  const step=.58,cols=Math.ceil((halfX+Math.abs(action[0]))*2/step)+1,rows=Math.ceil((halfZ+Math.abs(action[1]))*2/step)+1;
  const grid=new Uint8Array(cols*rows);
  const at=id=>[action[0]+(id%cols-Math.floor(cols/2))*step,
    action[1]+(Math.floor(id/cols)-Math.floor(rows/2))*step];
  const center=Math.floor(rows/2)*cols+Math.floor(cols/2);
  if(!walkable(...action,.38))return false;
  const targets=start.map(([x,z])=>{
    const j=Math.round((x-action[0])/step)+Math.floor(cols/2);
    const k=Math.round((z-action[1])/step)+Math.floor(rows/2);
    const nearby=[];
    for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){
      const row=k+dz,col=j+dx,id=row*cols+col;
      if(row<0||row>=rows||col<0||col>=cols)continue;
      const [nx,nz]=at(id);
      if(walkable(nx,nz,.38)&&walkable((nx+x)/2,(nz+z)/2,.38))nearby.push(id);
    }
    return nearby;
  });
  if(targets.some(ids=>!ids.length))return false;
  const queue=[center];grid[center]=1;
  for(let i=0;i<queue.length;i++){
    const id=queue[i],col=id%cols;
    for(const next of [col>0?id-1:-1,col+1<cols?id+1:-1,id-cols,id+cols]){
      if(next<0||next>=grid.length||grid[next])continue;
      const [x,z]=at(next);
      if(!walkable(x,z,.38)){grid[next]=2;continue;}
      grid[next]=1;queue.push(next);
    }
    if(targets.every(ids=>ids.some(id=>grid[id]===1)))return true;
  }
  return false;
}

export function placeSpecialInterior(kind,{canWalk,doors,spawn,halfX,halfZ,decorVariant,event}){
  const layout=layouts[kind];
  if(!layout||kind==='event'&&!event)return null;
  const preferred=((decorVariant??0)&1?-1:1)*(kind==='rest'||kind==='shop'||kind==='event'?-1:1);
  const snare=kind==='event'&&event?.id==='snare';
  const depth=layout.depth,shift=snare?3.26:layout.shift;
  const action=snare?[0,-1.46]:layout.action;
  const entries=[[spawn.x,spawn.z],...doors.map(d=>[d.x-d.dx*2.05,d.z-d.dz*2.05])]
    .filter(([x,z])=>canWalk(x,z,.38));
  for(const [side,scale] of [[preferred,1],[-preferred,1],[preferred,.63],[-preferred,.63]]){
    const x=side*shift*scale,z=depth;
    const translate=([u,v,...size])=>[u+x,v+z,...size];
    const core=layout.core.map(translate);
    if(!core.every(box=>fit(box,canWalk)))continue;
    const structure=(snare?layout.structure(side).slice(1):layout.structure(side)).filter(box=>fit(translate(box),canWalk));
    const goal=translate(action);
    const walkable=(u,v,r)=>canWalk(u,v,r)&&!core.some(box=>contains(box,u,v,r))&&
      !structure.some(box=>contains(translate(box),u,v,r));
    if(entries.every(entry=>walkable(...entry,.38))&&connected(entries,goal,walkable,halfX,halfZ))
      return {x,z,side,structure};
  }
  return null;
}
