// node tests/stride.mjs
import assert from 'node:assert/strict';
import {createFight} from '../fight.js';
import {drawModel} from '../models.js';
import {pilgrimBootSole} from '../visual-meshes.js';
import {Rig,distance} from './motion-rig.mjs';

// An ankle can move over a planted foot. Track the actual lowest point
// on each sole and measure the same vertex again on the next frame.
class FootRig extends Rig{
  mesh(vertices){
    assert(this.m.every(Number.isFinite));
    if(vertices!==pilgrimBootSole.positions)return;
    const points=[];
    for(let i=0;i<vertices.length;i+=3)points.push(this.worldPoint(vertices[i],vertices[i+1],vertices[i+2]));
    const low=points.reduce((k,v,i)=>v[1]<points[k][1]?i:k,0);
    this.feet.push({points,low,sole:points[low],ankle:this.worldPoint(0,0,0)});
  }
}
for(const [input,sprint,gender,modelScale] of [
  [.18,false,'male',.78],[.4,false,'female',.78],[1,false,'male',.78],[1,true,'female',.78],[1,false,'female',1]
]){
  const hero={x:0,z:0,hp:100,maxHp:100,gender,modelScale,weapon:'sword'};
  let blocked=false;
  const sim=createFight({hero,kind:'safe',room:{canWalk:()=>!blocked}});
  sim.move(.6*input,.8*input);
  if(sprint)sim.mobilityDown();
  const tick=()=>{
    sim.update(1/60);
    const g=new FootRig();
    drawModel(g,hero,sim.elapsed);
    assert.equal(g.feet.length,2);
    assert.equal(g.stack.length,0);
    return g.feet;
  };
  for(let i=0;i<80;i++)sim.update(1/60);
  let prev=tick(),steps=0,slip=0,ground=0,maxJump=0,maxHeight=0;
  const floor=.014*modelScale;
  for(let i=0;i<120;i++){
    const next=tick();
    for(let j=0;j<2;j++){
      const a=prev[j],b=next[j];
      assert(b.sole[1]>=floor-.001,'sole penetrated the floor');
      maxHeight=Math.max(maxHeight,b.sole[1]);
      maxJump=Math.max(maxJump,distance(b.ankle,a.ankle));
      const landed=b.sole[1]<floor+.001,wasDown=a.sole[1]<floor+.001;
      if(landed&&!wasDown)steps++;
      if(landed&&wasDown){
        ground++;
        slip+=distance(a.sole,b.points[a.low]);
      }
    }
    prev=next;
  }
  assert(steps>=4&&steps<=12,'expected alternating steps at a human pace');
  assert(ground>=40,'expected a support phase on each stride');
  assert(slip/ground<.0015,'sole skated during stance');
  assert(maxHeight>.045,'trailing foot must clear the ground');
  assert(maxJump<.27,'ankle jumped between frames');

  // Include continued pressure against an obstacle as well as stick release.
  if(input===.4)blocked=true;
  else sim.move(0,0);
  sim.mobilityUp();
  for(let i=0;i<42;i++){
    const next=tick();
    next.forEach((b,j)=>{
      const delta=distance(b.ankle,prev[j].ankle);
      assert(delta<.18,'ankle snapped while stopping');
      if(i>32){
        assert(Math.abs(b.sole[1]-floor)<.001,'idle sole off the floor');
        assert(delta<.0002,'idle sway moved the boots');
      }
    });
    prev=next;
  }
  blocked=false;
  sim.move(.6*input,.8*input);
  for(let i=0;i<12;i++){
    const next=tick();
    next.forEach((b,j)=>assert(distance(b.ankle,prev[j].ankle)<.28,'ankle snapped on restart'));
    prev=next;
  }
}
