// Stations are [north/south depth, west edge, east edge] in metres. Repeated
// depths form right-angled corners. At the four exits a level shoulder at
// least 4.8 m wide accommodates the portal, its lanterns and the return path.
const plan=(name,width,depth,banks,options={})=>({name,width,depth,banks,...options});
export const passagePlans={
  nave:plan('긴 등불길',5.2,17,[
    [-17,-3,3],[-14,-3,3],[-12,-4.7,4.7],[-8,-4.7,4.7],[-7,-2.75,2.75],[-3.6,-2.75,2.75],
    [-2.6,-5.2,5.2],[2.6,-5.2,5.2],[3.6,-2.75,2.75],[8,-2.75,2.75],[9,-4.7,4.7],[13,-4.7,4.7],[17,-3,3]
  ],{limit:3}),
  bridge:plan('벼랑 잔교',17.8,6.2,[
    [-6.2,-3.2,3.2],
    [-5,-4.4,4.4],[-5,-14,14],[-3,-17.8,17.8],[3,-17.8,17.8],[5,-14,14],[5,-4.4,4.4],[6.2,-3.2,3.2]
  ],{limit:3,voids:[[-8,4.28,6.6,1.32],[8,-4.28,6.6,1.32]]}),
  hourglass:plan('쌍둥이 광장',11,14,[
    [-14,-6,6],[-12,-10.3,10.3],[-7.8,-10.3,10.3],[-5.6,-2.7,2.7],[-2.6,-2.7,2.7],
    [-2.6,-11,11],[2.6,-11,11],[2.6,-2.7,2.7],[5.6,-2.7,2.7],[7.8,-10.3,10.3],[12,-10.3,10.3],[14,-6,6]
  ],{limit:5,guardian:true,sites:[[6.1,-10],[6.1,10]]}),
  switchback:plan('굽이치는 협곡',10,15,[
    [-15,-4,4],[-12.5,-4,4],[-12.5,-9,4],[-9,-9,4],[-9,-9,-2.5],[-5,-9,-2.5],[-2.6,-10,3.4],
    [-2.6,-10,10],[2.6,-10,10],[2.6,-3.4,10],[5,2.5,9],[9,2.5,9],[9,-4,9],[12.5,-4,9],[12.5,-4,4],[15,-4,4]
  ],{limit:3}),
  crossing:plan('네 바람의 교차로',14,13,[
    [-13,-4,4],[-5.6,-4,4],[-3.4,-6.2,6.2],[-3.4,-14,14],[3.4,-14,14],[3.4,-6.2,6.2],[5.6,-4,4],[13,-4,4]
  ],{limit:4,guardian:true}),
  cistern:plan('갈라진 수로',10.5,12.5,[
    [-12.5,-7,7],[-10,-10.5,10.5],[10,-10.5,10.5],[12.5,-7,7]
  ],{voids:[[0,0,9.4,13.6]],limit:3,spawn:[0,9.25]}),
  wings:plan('엇갈린 성벽',13,11,[
    [-11,-11,3],[-9,-12,3],[-4.2,-12,3],[-4.2,-5,3],[-2.6,-5,4],[-2.6,-13,13],
    [2.6,-13,13],[2.6,-4,5],[4.2,-3,5],[4.2,-3,12],[9,-3,12],[11,-3,11]
  ],{limit:5,guardian:true,sites:[[-7.9,-7.7],[7.9,7.7]]}),
  causeways:plan('세 갈래 나루',12.5,11.5,[
    [-11.5,-5,5],[-9,-12.5,12.5],[9,-12.5,12.5],[11.5,-5,5]
  ],{limit:3,voids:[[-5,0,4.6,11.5],[5,0,4.6,11.5]]})
};
export const passageName=id=>Object.hasOwn(passagePlans,id)?passagePlans[id].name:'';
export function assignPassages(rooms,random){
  const used=new Map(),byId=new Map(rooms.map(r=>[r.id,r]));
  // A separately seeded deck keeps the loot and event rolls stable. Offer
  // an axial corridor and a room with a turn or a split at the opening fork.
  const axial=['nave','bridge'],others=['switchback','cistern','wings','causeways'];
  const opening=byId.get(0).neighbors,first=opening[random()<.5?0:1];
  const keys=[...Object.keys(passagePlans),'district'];
  for(const room of rooms){
    if(!['normal','elite','mid'].includes(room.kind))continue;
    const neighbors=room.neighbors.map(id=>byId.get(id)?.passage);
    let pool=keys.filter(k=>!neighbors.includes(k));
    if(opening.includes(room.id))pool=pool.filter(k=>(room.id===first?axial:others).includes(k));
    else if(room.kind!=='normal'){
      const roomy=pool.filter(k=>k==='district'||passagePlans[k].guardian);
      if(roomy.length)pool=roomy;
    }
    const least=Math.min(...pool.map(k=>used.get(k)||0));
    const options=pool.filter(k=>(used.get(k)||0)===least);
    const choice=options[Math.floor(random()*options.length)];
    room.passage=choice;
    used.set(choice,least+1);
  }
}

// The preview is cut from the very same banks as the floor. Show permanent
// gaps but omit loose furnishings that may be culled during path validation.
export function passageIcon(id,variant=0){
  const layout=Object.hasOwn(passagePlans,id)?passagePlans[id]:null;
  if(!layout)return null;
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','-19 -19 38 38');
  svg.setAttribute('aria-hidden','true');
  svg.setAttribute('class','passage-icon');
  const edge=document.createElementNS(svg.namespaceURI,'path');
  const points=layout.banks.map(([z,l])=>[l,z]).concat(layout.banks.map(([z,,r])=>[r,z]).reverse());
  const path='M'+points.map(pair=>pair.join(' ')).join('L')+'Z';
  const gaps=(layout.voids||[]).map(([x,z,w,d])=>'M'+(x-w/2)+' '+(z-d/2)+'h'+w+'v'+d+'h'+(-w)+'Z').join('');
  edge.setAttribute('d',path+gaps);
  edge.setAttribute('fill-rule','evenodd');
  if(variant&1)edge.setAttribute('transform','scale(-1 1)');
  svg.append(edge);return svg;
}
