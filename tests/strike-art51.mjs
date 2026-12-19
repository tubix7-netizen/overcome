// Draw actual contacts rather than comparing labels. Keep the tap silhouette
// identical, and compare the whole animation, including release and recovery.
import assert from 'node:assert/strict';
import {softwareDisplay} from '../flow-display.js';
import {drawImpactLight,drawMonsterImpact} from '../hit-vfx.js';
import {drawContacts,resetFx,stepFx} from '../skill-vfx.js';
import {SpriteBatch} from '../sprite-batch.js';
const shapes=[
  ['slash','slash'],['cleave','cleave'],['counter','counter'],['wave','slash'],['thrust','slash'],
  ['spin','slash'],['echo','slash'],['moon','slash','moon'],['pierce','pierce'],['volley','pierce'],
  ['rain','pierce'],['arrowBurst','pierce'],['snare','pierce'],['slam','force'],['stone','force','earth'],
  ['whip','force'],['flame','fire'],['frost','frost'],['lightning','shock'],['wind','wind','wind'],
  ['water','water','water'],['poison','force','poison'],['light','light','light'],['summon','spirit'],
  ['spirit','spirit','spirit']
];
let image;
const canvas={clientWidth:168,clientHeight:135,style:{},getContext(){
  return {canvas,createImageData:(w,h)=>({width:w,height:h,data:new Uint8ClampedArray(w*h*4)}),
    putImageData(frame){image=frame.data}};
}};
const screen=softwareDisplay(canvas),cam={x:0,y:1,z:0,size:5.1};
function frame(f){
  const floor=g=>g.box(0,-.1,0,30,.2,30,'#252633');
  screen.render(cam,1,floor,null,null,null,f?{
    sprites:b=>drawImpactLight(b,f,true),prioritySprites:b=>drawMonsterImpact(b,f,true),
    bloom:true,contactLight:1
  }:{});
  return image;
}
const blank=frame().slice(),batch=new SpriteBatch();
function footprint(img){
  let pixels=0;
  for(let i=0;i<img.length;i+=4)
    if(Math.abs(img[i]-blank[i])>=64||Math.abs(img[i+1]-blank[i+1])>=64||
      Math.abs(img[i+2]-blank[i+2])>=64)pixels++;
  return pixels;
}
function vertices(f,reduced=false){
  batch.reset();
  drawMonsterImpact(batch,f,true,1,reduced);
  assert(batch.n>0&&batch.n<185,'unbounded strike geometry '+f.strikeKind+' '+batch.n);
  for(let i=0;i<batch.n*24;i+=6)for(let j=0;j<5;j++)assert(Number.isFinite(batch.data[i+j]));
  return batch.words.slice(0,batch.n*24);
}
const base={type:'impact',side:'hero',x:0,z:0,angle:1.35,height:1,weight:.6,impactSeed:.43,
  edgeX:-.06,edgeZ:0,duration:.36,targetId:2,edgeAngle:0,direction:1,progress:.225};
const masks=new Set();
for(const [strikeKind,impactForm,impactVariant] of shapes){
  const hit={...base,impactForm,impactVariant,impactStyle:impactForm,
    weapon:impactForm==='pierce'?'bow':'sword',arrowMode:strikeKind==='rain'?'rain':impactForm==='pierce'?'through':null};
  const initial={...hit,strikeKind,strikeTier:0},final={...initial,strikeTier:3};
  assert.deepEqual(vertices(initial),vertices(hit));
  assert.deepEqual(vertices(final,true),vertices(hit,true),'keep reduced-motion geometry');
  assert.deepEqual(vertices(final),vertices(final),'drawing a frozen frame must be deterministic');
  // Binary silhouettes discard colour; recolouring the same effect must fail.
  const img=frame(final);
  const mask=Buffer.alloc(img.length/4);
  for(let i=0;i<img.length;i+=4)mask[i/4]=Number(Math.abs(img[i]-blank[i])+Math.abs(img[i+1]-blank[i+1])+Math.abs(img[i+2]-blank[i+2])>=128);
  masks.add(mask.toString('base64'));
  const totals=[0,1,2,3].map(strikeTier=>{
    let sum=0;
    for(const progress of [0,.08,.16,.225,.32,.46,.6,.72]){
      const f={...hit,strikeKind,strikeTier,progress};
      vertices(f);
      sum+=footprint(frame(f));
    }
    return sum;
  });
  assert(totals[3]>totals[2]&&totals[2]>totals[1]&&totals[1]>totals[0],strikeKind+' '+totals);
}
assert.equal(masks.size,shapes.length);
const lead={...base,impactStyle:'slash',strikeSkill:'cyclone',tick:true,strikeLead:true,strikeKind:'spin',strikeTier:3};
const echo={...lead,strikeLead:false,strikeTier:0};
function draw(events,budget=1,reducedMotion=false){
  resetFx();stepFx([],0,null,[],budget);batch.reset();
  drawContacts(batch,events,{reducedMotion});
  return batch.n;
}
assert(draw([lead])>draw([echo])*2);
assert.equal(draw([lead,echo]),draw([lead]));
assert.equal(draw([lead,lead]),draw([lead]));
assert.equal(draw([{...lead,periodicHit:true}]),1);
assert(draw([lead],1,true)<draw([lead]));
const pack=Array.from({length:80},(_,targetId)=>({...lead,targetId}));
assert(draw(pack,.5)<draw(pack,1));
assert(draw(pack,1)<1200);
console.log('25 motion silhouettes, three power levels, unchanged basic attacks, channelled hits and crowd budgets passed.');
