// Sample both contact passes on a phone-sized software viewport. Count each
// high-contrast pixel once, even where many chips and rays overlap.
import assert from 'node:assert/strict';
import {softwareDisplay} from '../flow-display.js';
import {SpriteBatch} from '../sprite-batch.js';
import {drawContacts,resetFx,stepFx} from '../effects.js';
import {drawImpactLight,drawMonsterImpact} from '../hit-vfx.js';

let pixels;
const canvas={clientWidth:240,clientHeight:172,style:{},getContext(){
  return {canvas,createImageData:(width,height)=>({width,height,data:new Uint8ClampedArray(4*width*height)}),
    putImageData(image){pixels=image.data}};
}};
const screen=softwareDisplay(canvas);
const cam={x:0,y:1,z:0,size:6};
function frame(f,reduced=false){
  const floor=g=>g.box(0,-.1,0,30,.2,30,'#474b52');
  screen.render(cam,1,floor,null,null,null,f?{
    sprites:b=>{if(!reduced)drawImpactLight(b,f,true)},
    prioritySprites:b=>drawMonsterImpact(b,f,true,1,reduced),
    bloom:true,contactLight:1
  }:{});
  return pixels;
}
const blank=frame().slice();
function footprint(f,reduced=false){
  const image=frame(f,reduced);
  let count=0;
  for(let i=0;i<image.length;i+=4)
    if(Math.abs(image[i]-blank[i])>=64||Math.abs(image[i+1]-blank[i+1])>=64||
       Math.abs(image[i+2]-blank[i+2])>=64)count++;
  return count;
}
const base={type:'impact',side:'hero',x:0,z:0,angle:Math.PI/2,height:1,weight:.6,impactSeed:.43,
  edgeX:-.4,edgeZ:0,duration:.36,targetId:2};
// Recorded on 7df2639 (49차) with this exact camera, atlas renderer,
// progress samples and contrast threshold. Include recovery, not just peak.
const baseline=[1252,1527,565,4808,5187,11697,5666,1237,1345,3704];
const forms=[
  {weapon:'sword',impactStyle:'slash',edgeAngle:0,direction:1},
  {weapon:'greatsword',impactStyle:'slash',edgeAngle:0,direction:1},
  {weapon:'bow',impactStyle:'pierce',arrowMode:'stick'},
  {weapon:'scales',impactStyle:'shock'},
  {weapon:'wand',impactStyle:'spirit'},
  {weapon:'scales',impactStyle:'fire'},
  {weapon:'scales',impactStyle:'frost'},
  {weapon:'bow',impactStyle:'pierce',arrowMode:'through',duration:.27,shotSpeed:20},
  {weapon:'sword',impactStyle:'counter',edgeAngle:0,direction:1},
  {weapon:'greatsword',impactStyle:'force'}
];
const ratios=forms.map((f,i)=>{
  const probe=[0,.08,.16,.24,.32,.40,.48,.56,.64,.72].map(progress=>footprint({...base,...f,progress}));
  const ratio=probe.reduce((a,b)=>a+b,0)/baseline[i];
  assert.ok(ratio>2.55&&ratio<3.5,f.weapon+' '+f.impactStyle+' footprint '+ratio);
  assert.ok(footprint({...base,...f,progress:.16},true)<probe[2]);
  return ratio;
});

// Only foreground impacts receive a spray. The shared atlas is fixed and
// a fresh burst must neither relight subsequent ticks nor obscure a crowd.
const batch=new SpriteBatch(),bursts=[];
const render=batch.billboard.bind(batch);
batch.billboard=(...args)=>{if(args[4]==='strikeBurst')bursts.push(args);render(...args)};
const hit={...base,...forms[0],progress:.16};
function stamps(events,quality=1,reducedMotion=false){
  resetFx();batch.reset();bursts.length=0;
  stepFx([],0,null,[],quality);
  drawContacts(batch,events,{reducedMotion});
  return bursts.length;
}
const mob=Array.from({length:80},(_,targetId)=>({...hit,targetId}));
assert.equal(stamps(mob),4);
assert.equal(stamps(mob,.5),2);
assert.equal(stamps(mob,1,true),0);
for(const tag of [{tick:true},{periodicHit:true},{allyHit:true},{heroHit:true},{progress:.6}])
  assert.equal(stamps([{...hit,...tag}]),0);
assert.equal(stamps([hit,hit]),1);
const plain=bursts[0];
assert.equal(stamps([{...hit,critical:true}]),1);
assert.ok(bursts[0][3]>plain[3]);
assert.equal(stamps([{...hit,direction:-1}]),1);
assert.ok(Math.cos(bursts[0][6])*Math.cos(plain[6])<0);
console.log('Contact contrast against 49차, 10 samples per form: '+ratios.map(r=>r.toFixed(2)+'×').join(' '));
