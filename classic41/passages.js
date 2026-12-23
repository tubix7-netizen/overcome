import {CHURCH_IDS} from './campaign.js';

// A single walkable terrace on the far bank. Keep the first door directly
// in line with the bridge, and put the next churches on alternating sides.
export function terraceGates({east,bridgeZ}){
  const lanes=[0,-1,1,-2,2,-3,3];
  return CHURCH_IDS.map((target,i)=>({
    target,x:east+4.9,z:bridgeZ+3.72*lanes[i],number:i+1
  }));
}

export function suggestedGate(run){
  if(!run||run.phase==='complete')return null;
  if(run.map)return CHURCH_IDS.includes(run.church)?run.church:'finale';
  return CHURCH_IDS.find(id=>!run.clearedChurches.includes(id))||'finale';
}

// A gate can be crossed in a single dash. Measure the lateral position at
// the sill, not just at the end of the frame. A stationary tap, a slide
// along the wall, a recoil or a dash back out cannot trigger a transition.
export function walkedDoor(doors,fromX,fromZ,actor,[vx,vz]){
  for(const door of doors){
    if(door.waypoint||door.sealed)continue;
    const {x,z,dx,dz}=door;
    const mx=actor.x-fromX,mz=actor.z-fromZ;
    const along=mx*dx+mz*dz;
    if(along<=1e-5||vx*dx+vz*dz<=.15)continue;
    const start=(fromX-x)*dx+(fromZ-z)*dz;
    const sill=door.floorSeal?-.74:door.churchGate?-.30:-.48;
    if(start+along<sill||start>1.1)continue;
    const f=Math.max(0,(sill-start)/along);
    const across=(fromX+mx*f-x)*dz-(fromZ+mz*f-z)*dx;
    if(Math.abs(across)<=(door.floorSeal?1.18:door.churchGate?1.09:.85))return door;
  }
  return null;
}
