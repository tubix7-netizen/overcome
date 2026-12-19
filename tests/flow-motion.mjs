import assert from 'node:assert/strict';
import {distance,sample} from './motion-rig.mjs';

// Sample actual rig geometry. Kiting must still lift the trailing boot
// and plant the other one, even at maximum upper-body attack weight.
for(const weapon of ['sword','bow','scales']){
  const actor={role:'hero',weapon,angle:0,attack:1,attackStage:'strike',
    combo:1,bladeAngle:0,bladeSweep:2,bladeDirection:1};
  const strike=(phase,extra={})=>sample({...actor,attackPhase:phase,bladeProgress:.18+.82*phase,...extra},.25);
  for(const phase of [.24,.76]){
    const {feet}=strike(.8,{phase,gaitMove:1,move:1});
    const [low,high]=feet.map(v=>v[1]).sort((a,b)=>a-b);
    assert(low<.15&&high>.28,weapon+' running foot clearance');
  }

  const contact=strike(.44),finish=strike(1),recover=strike(0,{attackStage:'recover',bladeProgress:1});
  const hand=g=>g.grip??g.bowGrip??g.wrists[1];
  assert(distance(contact.feet[0],finish.feet[0])<.04,weapon+' front boot moved during contact');
  assert(distance(hand(finish),hand(recover))<.012,weapon+' release snapped at recovery');
  if(weapon==='sword'){
    assert(hand(contact)[1]>hand(finish)[1]+.28);
    assert(hand(contact)[2]>hand(finish)[2]+.19);
  }
}

// A finishing hit from either flank should take the shoulders that way,
// while the hips fold first and at least one boot stays near the floor.
for(const sign of [-1,1]){
  const actor={role:'bell_keeper',hp:0,hitAngle:sign*Math.PI/2,angle:0};
  const start=sample({...actor,fall:.12},0);
  const end=sample({...actor,fall:.86},0);
  const center=g=>(g.wrists[0][0]+g.wrists[1][0])*.5;
  assert(sign*(center(end)-center(start))>.4);
  assert(Math.min(...end.feet.map(v=>Math.abs(v[1])))<.13);
}
