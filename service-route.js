// The full map is visible. Prefer cleared corridors over crossing another fight.
export function pathToService(map,kind){
  if(!map||!['rest','shop','workshop'].includes(kind))return null;
  return findRoute(map,room=>room.kind===kind&&(kind!=='rest'||!room.cleared||room.offeringAvailable));
}

// Guide the player to the seal before offering a route to the boss chamber.
export function pathToObjective(map){
  if(!map)return null;
  const seal=map.rooms.find(room=>room.id===map.sealRoomId);
  const objective=seal&&!seal.cleared?seal:map.rooms.find(room=>room.kind==='boss'&&!room.cleared);
  return objective?findRoute(map,room=>room===objective,objective.id):null;
}

function findRoute(map,arrived,bossId){
  const rooms=new Map(map.rooms.map(room=>[room.id,room]));
  const open=[{id:map.current,path:[map.current],fights:0}],seen=new Set();
  while(open.length){
    open.sort((a,b)=>a.fights-b.fights||a.path.length-b.path.length);
    const route=open.shift(),room=rooms.get(route.id);
    if(!room||seen.has(room.id))continue;
    seen.add(room.id);
    if(arrived(room))return route;
    for(const id of room.neighbors){
      const next=rooms.get(id);
      if(!next||seen.has(id)||(next.kind==='boss'&&next.id!==bossId))continue;
      const fight=!next.cleared&&['normal','elite','mid'].includes(next.kind);
      open.push({id,path:[...route.path,id],fights:route.fights+Number(fight)});
    }
  }
  return null;
}
