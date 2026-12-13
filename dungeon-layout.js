import {roomRandom} from './pilgrimage-economy.js';

// Width, height, entry column, main walk and additional loop budget.
// The IDs are stable save keys, independent of the positions on the chart.
// North is up on the chart (negative Z on a floor). No route enters the
// village exit on the south side of the starting chamber.
const plans={
  gallery:[6,3,0,'EENEEEN',1],
  jetty:[3,6,1,'NNWNNEN',1],
  doubleBend:[5,4,0,'NEESENNE',1],
  crown:[5,4,2,'WWNNEEEN',2],
  cloister:[4,4,0,'EEENWWNN',0],
  tower:[4,5,1,'ENWNNEN',1],
  causeway:[6,4,0,'NEEESENEN',0],
  fork:[5,5,2,'NENWNEN',3],
  spiral:[5,5,0,'EEEENNNWW',1],
  terraces:[5,4,0,'NENEENE',2],
  colonnade:[3,6,0,'ENNNENN',2],
  court:[4,4,0,'NNEEEN',3]
};
const byRegion={
  ephesus:['terraces','cloister','fork'],smyrna:['gallery','jetty','causeway'],
  pergamum:['tower','crown','cloister'],thyatira:['doubleBend','colonnade','gallery'],
  sardis:['cloister','court','doubleBend'],philadelphia:['fork','colonnade','terraces'],
  laodicea:['causeway','doubleBend','tower'],inner:['spiral','jetty','tower'],
  babylon:['crown','spiral','causeway'],spirit:['court','fork','crown']
};
const directions={N:[0,1],E:[1,0],W:[-1,0],S:[0,-1]};
const pick=(items,r)=>items[Math.floor(r()*items.length)];
export function makeLayout(church,seed){
  const rand=roomRandom(seed,church+' pathways');
  const template=pick(byRegion[church]||byRegion.ephesus,rand);
  const [width,height,start,route,budget]=plans[template];
  const reverse=rand()<.5;
  const all=new Map(),key=(x,y)=>x+width*y;
  function add(x,y){
    const p={x,y,links:[]};all.set(key(x,y),p);return p;
  }
  function connect(a,b){a.links.push(b);b.links.push(a)}
  const entry=add(start,0),spine=[entry];
  for(const dir of route){
    const [dx,dy]=directions[dir],tail=spine.at(-1);
    const next=add(tail.x+dx,tail.y+dy);connect(tail,next);spine.push(next);
  }
  const last=spine.at(-1);
  const nearby=a=>Object.values(directions).map(([dx,dy])=>[a.x+dx,a.y+dy])
    .filter(([x,y])=>x>=0&&x<width&&y>=0&&y<height);
  // Some pilgrimages have one threshold, others two or three. Branches
  // always begin with a real fight and never cut across the sanctuary.
  const open=nearby(entry).filter(([x,y])=>!all.has(key(x,y)));
  const extra=template==='fork'?2:rand()<.75?1:0;
  for(let i=0;i<extra&&open.length;i++){
    const chosen=pick(open,rand);open.splice(open.indexOf(chosen),1);
    connect(entry,add(...chosen));
  }
  const count=Math.min(width*height,Math.max(spine.length+extra+3,12+Math.floor(rand()*5)));
  while(all.size<count){
    const choices=[];
    for(const p of all.values())if(p!==entry&&p!==last){
      for(const [x,y] of nearby(p)){
        if(all.has(key(x,y)))continue;
        choices.push([p,x,y]);
        // Favour long side walks in a port and short clustered branches in a court.
        if(!budget&&p.links.length===1)choices.push([p,x,y],[p,x,y]);
      }
    }
    if(!choices.length)break;
    const [parent,x,y]=pick(choices,rand);connect(parent,add(x,y));
  }
  const links=[];
  for(const p of all.values())if(p!==entry&&p!==last){
    for(const [x,y] of nearby(p)){
      const q=all.get(key(x,y));
      if(q&&q!==last&&q!==entry&&key(p.x,p.y)<key(x,y)&&!q.links.includes(p))links.push([p,q]);
    }
  }
  for(let i=0;i<budget&&links.length;i++)connect(...links.splice(Math.floor(rand()*links.length),1)[0]);
  const ids=Array.from({length:14},(_,i)=>i+1);
  for(const p of all.values())p.id=p===entry?0:p===last?15:ids.splice(Math.floor(rand()*ids.length),1)[0];
  const positions=new Map(),graph=new Map();
  for(const p of all.values()){
    graph.set(p.id,p.links.map(q=>q.id));
    positions.set(p.id,{x:reverse?width-1-p.x:p.x,y:p.y});
  }
  const distance=new Map([[0,0]]),queue=[0];
  for(const id of queue)for(const n of graph.get(id)){
    if(!distance.has(n)){distance.set(n,distance.get(id)+1);queue.push(n)}
  }
  return {grid:{width,height,template},positions,graph,spine:spine.map(p=>p.id),distance};
}
export function gridPoint(map,room){
  return map.grid?{x:room.x,y:room.y}:{x:room.id%4,y:Math.floor(room.id/4)};
}
export function validGrid(map){
  if(map.grid===undefined)return true;
  const g=map.grid;
  if(!g||typeof g.template!=='string'||!Object.hasOwn(plans,g.template))return false;
  const [w,h]=plans[g.template];
  if(g.width!==w||g.height!==h)return false;
  const seen=new Set();
  for(const room of map.rooms){
    if(room?.id===16)continue;
    const x=room?.x,y=room?.y,key=x+w*y;
    if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>=w||y>=h||seen.has(key)||(room.id===0&&y!==0))return false;
    seen.add(key);
  }
  return true;
}
