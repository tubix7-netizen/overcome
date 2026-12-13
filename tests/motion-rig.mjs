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
  elbows=[];
  pans=[];
  arrow=false;
  vertices=0;
  push(){this.stack.push(this.m.slice())}
  pop(){this.m=this.stack.pop();assert(this.m)}
  worldPoint(x,y,z){
    return [0,1,2].map(i=>this.m[i]*x+this.m[i+3]*y+this.m[i+6]*z+this.m[i+9]);
  }
  translate(x,y,z){
    this.m.splice(9,3,...this.worldPoint(x,y,z));
    if(y===-.226&&z===.016)this.elbows.push(this.worldPoint(0,0,0));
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
    if(y===.54&&z===-.109){
      this.bowTip=this.worldPoint(x,y,z);
      this.string=this.worldPoint(x2,y2,z2);
      this.bowGrip=this.worldPoint(0,0,0);
    }
    if(y===.365&&z===0&&Math.abs(x-x2-.088)<1e-6)this.pans.push([x2-x,y2-y,z2-z]);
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

export {Rig,distance,sample,practice};
