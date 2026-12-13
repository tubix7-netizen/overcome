// Map knowledge belongs to this particular pilgrimage. Older saves already
// tell us which rooms were cleared. An interrupted fight can be remembered
// separately, without turning its room into a checkpoint or fast-travel stop.
export function explored(map,room){
  return !!room&&(room.cleared===true||room.visited===true||room.id===map?.current);
}

// Give an unexplored side room exactly the same sign as an unexplored fight.
// A seal/locked gate is needed for progression. A survey, a hunt contract
// and the witness passage are explicit discoveries the player has earned.
export function doorKind(map,room){
  if(!room)return null;
  if(explored(map,room)||room.kind==='boss'||room.id===map?.sealRoomId||
    room.kind==='antipasTrial'&&map?.antipas?.discovered||
    room.kind==='normal'&&(room.surveyedCache||map?.hunt?.targets?.includes(room.id)))return room.kind;
  return 'unknown';
}

// A visited room contributes its exits, never the exits beyond them.
// Contract and survey pins may appear in the fog, with no corridor attached.
export function chartedRooms(map){
  const pins=new Set();
  for(const room of map.rooms){
    if(explored(map,room)){
      pins.add(room.id);
      for(const id of room.neighbors)pins.add(id);
    }else if(room.surveyedCache||map.hunt?.targets?.includes(room.id))pins.add(room.id);
  }
  return pins;
}

export function pathToService(map,kind){
  if(!map||!['rest','shop','workshop'].includes(kind))return null;
  return findRoute(map,room=>room.kind===kind&&room.cleared&&(kind!=='rest'||room.offeringAvailable));
}

// Guide the player toward the seal or sanctuary, but stop drawing at the
// first unentered door. Equal costs beyond that door keep the choice of
// route from disclosing which branches avoid a fight.
export function pathToObjective(map){
  if(!map)return null;
  const seal=map.rooms.find(room=>room.id===map.sealRoomId);
  const objective=seal&&!seal.cleared?seal:map.rooms.find(room=>room.kind==='boss'&&!room.cleared);
  if(!objective)return null;
  const route=findRoute(map,room=>room===objective,objective.id);
  if(!route)return null;
  const visited=new Set(map.rooms.filter(room=>explored(map,room)).map(room=>room.id));
  const end=route.path.findIndex(id=>!visited.has(id));
  const path=end<0?route.path:route.path.slice(0,end+1);
  return {path,id:path.at(-1)};
}

function findRoute(map,arrived,objectiveId){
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
      if(!next||seen.has(id)||(next.kind==='boss'&&next.id!==objectiveId))continue;
      // Facilities may only use corridors the player has actually opened.
      if(objectiveId==null&&!next.cleared)continue;
      open.push({id,path:[...route.path,id],fights:route.fights+Number(!next.cleared)});
    }
  }
  return null;
}
