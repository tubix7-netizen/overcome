// node tests/actor-motion.mjs
import assert from 'node:assert/strict';
import {createFight} from '../fight.js';
import {drawModel} from '../models.js';
import {pilgrimBootSole} from '../visual-meshes.js';

// Run the actual model hierarchy with the renderer's affine transform
// convention. Record geometry landmarks instead of uploading a GL buffer.
class Rig{
  m=[1,0,0,0,1,0,0,0,1,0,0,0];
  stack=[];
  feet=[];
  wrists=[];
  arrow=false;
  vertices=0;
  push(){this.stack.push(this.m.slice())}
  pop(){this.m=this.stack.pop();assert(this.m)}
  worldPoint(x,y,z){
    return [0,1,2].map(i=>this.m[i]*x+this.m[i+3]*y+this.m[i+6]*z+this.m[i+9]);
  }
  translate(x,y,z){
    this.m.splice(9,3,...this.worldPoint(x,y,z));
    if(y===-.217&&z===.008)this.wrists.push(this.worldPoint(0,-.035,.009));
  }
  scale(x,y,z){for(let i=0;i<3;i++){this.m[i]*=x;this.m[i+3]*=y;this.m[i+6]*=z}}
  rotate(a,b,angle){
    const c=Math.cos(angle),s=Math.sin(angle);
    for(let i=0;i<3;i++){
      const x=this.m[a+i],y=this.m[b+i];
      this.m[a+i]=x*c+y*s;
      this.m[b+i]=y*c-x*s;
    }
  }
  rotateX(t){this.rotate(3,6,t)}
  rotateY(t){this.rotate(6,0,t)}
  rotateZ(t){this.rotate(0,3,t)}
  mesh(vertices){
    assert(this.m.every(Number.isFinite));
    this.vertices+=vertices.length/3;
    if(vertices===pilgrimBootSole.positions)this.feet.push(this.worldPoint(0,0,0));
  }
  beam(x,y,z,x2,y2,z2){
    if(y===.004&&y2===.004&&z<-.11&&z2===.34)this.arrow=this.worldPoint(x,y,z);
  }
  ball(){}
  box(){}
  taper(){}
  tri(){}
}
const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
function sample(actor,t){
  const g=new Rig();
  drawModel(g,{...actor,captureBlade(b,a,base,tip){
    g.grip=b.worldPoint(0,base,0);
    g.tip=b.worldPoint(0,tip,0);
  }},t);
  assert.equal(g.stack.length,0);
  assert(g.vertices>100);
  return g;
}
function practice(weapon,secret){
  const hero={weapon,secret,x:0,z:0,hp:100,maxHp:100};
  const sim=createFight({hero,training:true,kind:'normal',room:{practiceDrill:true,canWalk:()=>true}});
  for(let i=0;i<27;i++)sim.update(1/60);
  Object.assign(sim.actors[1],{x:0,z:1.7,hp:100000,maxHp:100000,kitStunUntil:60,anchor:true});
  return {hero,sim};
}

// The visible blade must cross the same arc that resolves damage. Capture
// the real hold sequence, including the full turn back to the ready pose.
{
  const {hero,sim}=practice('sword','fourth-bell');
  const hits=new Map();
  let prev,frames=0;
  assert(sim.attackDown());
  for(let i=0;i<115;i++){
    sim.update(1/60);
    const {grip,tip}=sample(hero,sim.elapsed);
    if(hero.attackStage==='strike'){
      const expected=hero.bladeAngle+hero.bladeDirection*(hero.bladeProgress-.5)*hero.bladeSweep;
      const error=Math.atan2(tip[0]-grip[0],tip[2]-grip[2])-expected;
      assert(Math.abs(Math.atan2(Math.sin(error),Math.cos(error)))<.001);
      hits.set(hero.combo,hero.strikeCharge);
    }
    if(hero.combo===4&&hero.attackStage==='recover'){
      // Wrapping to the opposite side of the ready pose used to move
      // the tip by three metres in a single 60 Hz frame.
      assert(distance(prev,tip)<1.8);
      frames++;
    }
    prev=tip;
  }
  assert.deepEqual([...hits],[[1,0],[2,0],[3,0],[4,3]]);
  assert(frames>5);
}
{
  const {hero,sim}=practice('bow');
  assert(sim.attackDown());sim.update(1/60);assert(sim.attackUp());
  let drawn=false,released=false;
  for(let i=0;i<24;i++){
    sim.update(1/120);
    const g=sample(hero,sim.elapsed);
    if(hero.attackStage==='gather'&&g.arrow){
      drawn=true;
      assert(distance(g.wrists[1],g.arrow)<.05,'fingers must reach the nock');
    }
    if(hero.attackStage==='recover'){assert(!g.arrow);released=true}
  }
  assert(drawn&&released);
}

// Check stance continuity through phase wrap and the toe-off transition,
// with both body variants, on foot and in the saddle.
for(const weapon of ['sword','greatsword','bow','scales','wand']){
  for(const gender of ['male','female']){
    const actor={x:0,z:0,angle:.21,role:'hero',weapon,gender,detail:'field',move:1,gaitMove:1};
    for(const sprintBlend of [0,.5,1]){
      let last;
      for(let i=0;i<=40;i++){
        const {feet}=sample({...actor,sprintBlend,phase:i%40/40},i/60);
        assert.equal(feet.length,2);
        if(last)for(let j=0;j<2;j++)assert(distance(feet[j],last[j])<.25,weapon+' gait');
        last=feet;
      }
    }
    for(const mounted of [true,false])for(const skillPose of [0,1,2]){
      for(const attackStage of ['gather','strike','recover']){
        sample({...actor,mounted,attackStage,attackPhase:.43,skillPose,attack:.6,phase:.43},.4);
      }
    }
  }
}
