// node tests/field-motion.mjs
import assert from 'node:assert/strict';
import {distance,sample} from './motion-rig.mjs';
import {createFight} from '../fight.js';
import {stepEnemyPose,impactPose} from '../enemy-motion.js';
import {drawWorkshopOutfit} from '../wao-character-runtime.js';

const jobs=['sword','greatsword','bow','wand','scales'];
const base={role:'hero',x:0,z:0,angle:0,detail:'field'};
let frames=0;
for(const weapon of jobs)for(const gender of ['male','female']){
  const actor={...base,weapon,gender};
  const at=overrides=>sample({...actor,...overrides},.45);
  const contact=at({attack:1,attackStage:'strike',attackPhase:0,skillPose:1});
  // Casting used to cross the shins and bring both boots under one knee.
  assert(contact.feet[0][2]-contact.feet[1][2]>.46);
  const stance=at({});
  const landed=at({dashLand:.74});
  assert(stance.wrists[1][1]-landed.wrists[1][1]>.08);
  const hit=(side,reducedMotion)=>at({hit:.75,hitAngle:side*Math.PI/2,hitWeight:1,reducedMotion});
  const shift=quiet=>distance(hit(1,quiet).wrists[0],hit(-1,quiet).wrists[0]);
  assert(shift(false)>.27&&shift(true)<shift(false)*.62);
  const step={move:1,gaitMove:1,strideWeight:1,strideLength:3.4,phase:0};
  const right=at({...step,travelX:1}),left=at({...step,travelX:-1});
  assert(right.feet[0][0]-left.feet[0][0]>.34);
  assert(at({...step,travelZ:1}).feet[0][2]-at({...step,travelZ:-1}).feet[0][2]>.9);
  for(const hz of [30,60,120])for(const skillPose of [1,2]){
    let last;
    const side=gender==='female'?1:-1;
    for(let i=0;i<=Math.ceil(.356*hz);i++){
      const t=i/hz,attackStage=t<.104?'gather':t<.159?'strike':'recover';
      const phase=t<.104?t/.104:t<.159?(t-.104)/.055:(t-.159)/.197;
      const g=at({...step,travelX:side,phase:t*2.3,attack:1,skillPose,attackStage,attackPhase:Math.min(phase,1)});
      if(last)for(let j=0;j<2;j++){
        assert(distance(g.feet[j],last.feet[j])*hz<14,'plant discontinuity');
        assert(distance(g.elbows[j],last.elbows[j])*hz<16,'elbow discontinuity');
        assert(distance(g.wrists[j],last.wrists[j])*hz<18,'hand discontinuity');
      }
      if(weapon==='greatsword'){
        const axis=g.tip.map((v,j)=>v-g.grip[j]);
        const onHilt=d=>g.grip.map((v,j)=>v-axis[j]*d/Math.hypot(...axis));
        assert(distance(g.wrists[0],onHilt(.207))<.045);
        assert(distance(g.wrists[1],onHilt(.061))<.04);
      }
      if(g.arrow)assert(distance(g.arrow,g.wrists[1])<.015);
      frames++;last=g;
    }
  }
}

// Check all starting phases, including where the toe is already moving
// forward at the instant acceleration is applied.
for(const modelScale of [.78,1]){
  const hero={...base,weapon:'sword',hp:100,maxHp:100,modelScale};
  const sim=createFight({hero,kind:'safe',room:{canWalk:()=>true}});
  sim.move(0,1);
  const poses=[{...hero}];
  for(let i=0;i<10;i++){sim.update(1/60);poses.push({...hero})}
  for(let k=0;k<20;k++){
    let prev;
    for(const h of poses){
      const g=sample({...h,phase:((h.phase||0)+k/20)%1},0);
      if(prev)for(let side=0;side<2;side++)assert(distance(prev.feet[side],g.feet[side])<.265);
      prev=g;
    }
  }
}

// Cloth normals must stay finite during a sharp directional reversal.
// The mesh cache must not leak the previous bend into another pilgrim.
for(const layer of ['skirt','mantle']){
  function outfit(sign){
    const vertices=[];
    const rig={push(){},translate(){},pop(){},scale(){},mesh(p,n){
      assert(p.every(Number.isFinite)&&n.every(Number.isFinite));
      vertices.push(...p);
    }};
    assert(drawWorkshopOutfit(rig,{...base,gender:'female'},layer,{hemSpread:layer==='skirt'?1.46:0,
      flutter:{side:.15*sign,back:.82,drag:-.09,lift:.13,bank:.18*sign,rake:.21}}));
    return vertices;
  }
  const first=outfit(-1),other=outfit(1);
  assert(first.some((x,i)=>Math.abs(x-other[i])>.023));
  assert.deepEqual(first,outfit(-1));
}

const enemy={x:0,z:0,angle:0,hp:50,role:'shade'};
const after=hz=>{
  const a={...enemy};stepEnemyPose(a,1/hz);
  a.angle=1;a.stunned=true;
  for(let i=0;i<hz/10;i++)stepEnemyPose(a,1/hz);
  return a.bodyPose;
};
for(const key of ['heading','stun'])assert(Math.abs(after(30)[key]-after(120)[key])<1e-6);
const flinch=hitWeight=>impactPose({...enemy,hitTime:.17,squash:1,hitAngle:Math.PI/2,hitWeight});
assert(flinch(1).side>.34&&flinch(.22).side<.19);
console.log('Field motion passed',frames,'cast frames at 30 / 60 / 120 Hz, 40 stride starts, cloth and contact checks.');
