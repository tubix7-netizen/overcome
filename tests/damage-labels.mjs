import assert from 'node:assert/strict';
import {drawFx} from '../effects.js';

const view={x:0,y:.74,halfWidth:8,halfHeight:4,pixel:8/320};
const label=(text,options={})=>({type:'text',text,progress:.06,x:0,z:0,target:1,...options});
function sample(labels,reduced=false){
  const runs=[];
  let active;
  const damageLabels={
    viewport:view,
    push(){active={colors:new Set(),triangles:0};runs.push(active)},
    pop(){active=null},
    scale(x,y){active.width=x;active.height=y},
    translate(x,y,z){active.anchor??=[x,y,z]},
    rotateX(){},rotateY(){},rotateZ(t){active.tilt=t},
    mesh(pos,normals,indices,colors){
      assert(pos.every(Number.isFinite));
      assert(indices.every(index=>index*3<pos.length));
      for(const c of colors){
        const hex=((c&255)<<16)|(c&0xff00)|(c>>16);
        active.colors.add('#'+hex.toString(16).padStart(6,'0'));
      }
      active.triangles+=indices.length/3;
    },
    tri(points,color){
      assert(points.flat().every(Number.isFinite));
      active.colors.add(color);active.triangles++;
    }
  };
  drawFx({damageLabels},labels,0,false,reduced);
  return runs;
}
const [normal,critical,heavy,reflect]=sample([label('56'),label('84',{critical:true}),label('459',{heavy:true}),label('17',{reflected:true})]);
assert(normal.height>.5&&critical.height>heavy.height&&heavy.height>normal.height);
assert([normal,critical,heavy,reflect].every(run=>run.colors.has('#100d21')));
assert(critical.colors.has('#ffc033')&&heavy.colors.has('#ffac50')&&reflect.colors.has('#a1fff0'));
assert.equal(new Set([normal,critical,heavy,reflect].map(run=>run.anchor.join())).size,4);
assert.deepEqual(sample([label('52')],true),sample([label('52',{progress:.97})],true));
assert(sample([label('52',{progress:.5})])[0].height<normal.height);
const spray=Array.from({length:100},()=>({type:'spark',x:0,z:0}));
assert.equal(sample([label('86'),...spray]).length,1);
const far=sample([label('302',{x:-24,z:12})]);
assert.equal(far.length,0);
const [atTop]=sample([label('88',{x:-1.85,z:-3.2,critical:true})]);
const [x,y,z]=atTop.anchor;
assert(.737*y-.676*(.502*x+.865*z)+atTop.height<view.y+view.halfHeight);
// A number on the far left stays below the extra line for gear/combos.
// At the same projected depth on the opposite side, that space is free.
function nearTop(side){
  const [run]=sample([label('88',{x:side*4*.865-1.85,z:-side*4*.502-3.2,heavy:true})]);
  const [x,y,z]=run.anchor;
  return (view.y+view.halfHeight-(.737*y-.676*(.502*x+.865*z)+run.height))/view.pixel;
}
assert(nearTop(-1)>100);
assert(nearTop(1)<nearTop(-1)-35);
const crowd=sample(Array.from({length:12},(_,i)=>label('888',{target:i,x:(i%4-2)*1.3,z:Math.floor(i/4)-1})));
assert.equal(crowd.length,12);
assert(crowd.reduce((sum,run)=>sum+run.triangles,0)<2200);
for(const kind of [{},{critical:true},{heavy:true},{reflected:true}]){
  const stamp=seconds=>sample([label('0123456789',{...kind,duration:.82,progress:seconds/.82})])[0];
  const squash=stamp(0),pop=stamp(.05),recoil=stamp(.113),settle=stamp(.33);
  assert(pop.height>settle.height*1.3&&pop.height>squash.height*1.55);
  assert(recoil.height<settle.height&&recoil.width>settle.width);
  assert(Math.abs(pop.tilt)>.05);
  assert(stamp(.73).anchor[1]>settle.anchor[1]);
}
console.log('Damage label contrast, impact animation, viewport bounds, stacking and reduced motion passed.');
