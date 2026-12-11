// Room archetypes: every combat room in a church gets its own floor plan on top
// of the district's landmarks. A plan is pure data (walls, pillars, abyss pits,
// fallen columns and spike fields) so the world can test it for open routes
// before anything is drawn.

export const roomArchetypes=['open','colonnade','crossroads','abyss','serpent','islands','ruins','thornfield','sanctum','divide'];
export const archetypeNames={
  open:'열린 뜰',colonnade:'열주랑',crossroads:'십자로',abyss:'무저갱',serpent:'굽은 길',
  islands:'갈라진 섬돌',ruins:'무너진 폐허',thornfield:'가시밭',sanctum:'안뜰 제단',divide:'갈라진 회랑'
};
const weights={open:.45,colonnade:1,crossroads:1,abyss:1,serpent:1,islands:1,ruins:1,thornfield:.8,sanctum:1,divide:1};

// Picks a plan other than those of adjacent rooms. `avoid` holds names or indices.
export function chooseArchetype(random,avoid=[],kind='normal'){
  const banned=new Set(avoid.map(a=>typeof a==='number'?roomArchetypes[a]:a));
  let pool=roomArchetypes.filter(name=>!banned.has(name));
  // Strong foes need room to be read: keep their rooms open enough to dodge.
  if(kind==='mid')pool=pool.filter(name=>!['serpent','thornfield','divide'].includes(name));
  if(!pool.length)pool=['open'];
  const total=pool.reduce((sum,name)=>sum+weights[name],0);
  let roll=random()*total;
  for(const name of pool){roll-=weights[name];if(roll<=0)return roomArchetypes.indexOf(name);}
  return roomArchetypes.indexOf(pool.at(-1));
}

// A straight wall split into short pieces so one blocked piece never voids the rest.
function wallRun(items,x0,z0,x1,z1,h,thick=.62){
  const length=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.round(length/1.55));
  for(let i=0;i<n;i++){
    const t=(i+.5)/n,x=x0+(x1-x0)*t,z=z0+(z1-z0)*t,piece=length/n+.02;
    const alongX=Math.abs(x1-x0)>=Math.abs(z1-z0);
    items.push({t:'wall',x,z,w:alongX?piece:thick,d:alongX?thick:piece,h,run:items.runs});
  }
  items.runs=(items.runs||0)+1;
}

export function planArchetype(index,{halfX,halfZ,random,kind='normal'}){
  const name=roomArchetypes[index]||'open',items=[];
  const X=f=>f*halfX,Z=f=>f*halfZ;
  const flip=random()<.5?-1:1;
  const tall=()=>1.5+random()*1.1;
  if(name==='colonnade'){
    for(const side of [-1,1])for(const f of [-.62,-.30,.02,.34])
      items.push({t:'pillar',x:X(side*.40),z:Z(f),h:tall(),broken:random()<.25});
    items.push({t:'pillar',x:0,z:Z(-.62),h:2.4,broken:false});
  }else if(name==='crossroads'){
    const w=Math.min(3.4,X(.34)),d=Math.min(3.0,Z(.30));
    for(const sx of [-1,1])for(const sz of [-1,1]){
      const x=sx*X(.56),z=sz*Z(.52);
      wallRun(items,x-sx*w/2,z,x+sx*w/2,z,1.05,d*.55);
      items.push({t:'pillar',x:x-sx*(w/2+.2),z:z-sz*(d*.3+.25),h:1.9,broken:sx*sz>0});
    }
  }else if(name==='abyss'){
    const w=Math.min(4.6,X(.46)),d=Math.min(3.6,Z(.36)),z=Z(-.16);
    items.push({t:'pit',x:0,z,w,d});
    for(const sx of [-1,1])for(const sz of [-1,1])
      items.push({t:'pillar',x:sx*(w/2+.95),z:z+sz*(d/2+.75),h:tall(),broken:random()<.4});
  }else if(name==='serpent'){
    wallRun(items,X(-.92*flip),Z(-.40),X(.20*flip),Z(-.40),1.15);
    wallRun(items,X(.92*flip),Z(.02),X(-.20*flip),Z(.02),1.0);
    items.push({t:'pillar',x:X(.24*flip),z:Z(-.40),h:2.1,broken:false},{t:'pillar',x:X(-.24*flip),z:Z(.02),h:1.8,broken:true});
  }else if(name==='islands'){
    const w=Math.min(2.6,X(.24)),d=Math.min(2.2,Z(.22));
    for(const sx of [-1,1])for(const f of [-.46,.10])items.push({t:'pit',x:sx*X(.40),z:Z(f)+sx*flip*.35,w,d});
    items.push({t:'pillar',x:0,z:Z(-.18),h:2.5,broken:false});
  }else if(name==='ruins'){
    for(let i=0;i<14&&items.length<9;i++){
      const x=X((random()*2-1)*.72),z=Z(-.78+random()*1.2);
      if(items.some(q=>Math.hypot(q.x-x,q.z-z)<2.3))continue;
      if(random()<.45){
        const a=random()*Math.PI,len=1.6+random()*1.2;
        items.push({t:'fallen',x,z,u:x+Math.cos(a)*len,v:z+Math.sin(a)*len});
      }else items.push({t:'pillar',x,z,h:.7+random()*1.3,broken:true});
    }
  }else if(name==='thornfield'){
    let n=0;
    for(const fz of [-.56,-.22,.12])for(const fx of [-.48,0,.48]){
      items.push({t:'hazard',x:X(fx)+(random()-.5)*.6,z:Z(fz)+(random()-.5)*.5,r:.78,period:2.6+random()*1.2,offset:(n++)*.7});
    }
    items.push({t:'pillar',x:X(-.70),z:Z(-.39),h:1.6,broken:true},{t:'pillar',x:X(.70),z:Z(-.05),h:1.6,broken:true});
  }else if(name==='sanctum'){
    const w=Math.min(3.4,X(.32)),back=Z(-.60),front=Z(-.16);
    wallRun(items,-w,back,w,back,1.25);
    for(const sx of [-1,1]){
      wallRun(items,sx*w,back+.6,sx*w,front,1.1);
      items.push({t:'pillar',x:sx*(w-.1),z:front+.85,h:2.3,broken:false});
    }
    items.push({t:'altar',x:0,z:(back+front)/2-.2});
  }else if(name==='divide'){
    const z=Z(-.20),gap=1.75;
    wallRun(items,X(-.86),z,-gap,z,1.2);
    wallRun(items,gap,z,X(.86),z,1.2);
    for(const sx of [-1,1])items.push({t:'pillar',x:sx*(gap+.35),z:z+.75,h:2.2,broken:sx===flip});
  }
  if(kind==='mid')return items.filter(q=>q.t!=='hazard');
  return items;
}
