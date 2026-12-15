// node tests/awakened-art.mjs
import assert from 'node:assert/strict';
import {SpriteBatch} from '../sprite-batch.js';
import {drawFxSprites,stepFx,resetFx,screenFlash} from '../effects.js';
import {shotHeight} from '../fx-shape.js';

const sb=new SpriteBatch();
sb.setCamera([.865,0,-.502],[-.34,.737,-.585],[.37,.676,.638]);
const base={role:'hero',weapon:'sword',hp:120,x:0,z:0,angle:.45};
function render(events,hero=null,time=1,quality=1){
  resetFx();stepFx(events,time,hero,[],quality);
  const paint=()=>{
    sb.reset();drawFxSprites(sb,events,time,hero,[]);
    assert(sb.n<sb.limit);
    const positions=[];
    for(let i=0;i<sb.n*24;i+=6){
      for(let k=0;k<5;k++)assert(Number.isFinite(sb.data[i+k]));
      positions.push(sb.data[i],sb.data[i+1],sb.data[i+2]);
    }
    return {n:sb.n,positions,words:sb.words.slice(0,sb.n*24)};
  };
  const first=paint();
  assert.deepEqual(paint().words,first.words,'repeat paint must not advance the effect');
  if(hero?.reducedMotion)assert.equal(screenFlash()[3],0);
  return first;
}

// Ignore colours and textures when comparing class silhouettes.
for(const reducedMotion of [false,true]){
  const shapes=new Set();
  for(const weapon of ['sword','greatsword','bow','scales','wand']){
    assert.equal(render([],{...base,weapon}).n,0);
    for(const mounted of [false,true]){
      const h={...base,weapon,mounted,evolved:!mounted,reducedMotion};
      const a=render([],h);
      assert(a.n>0&&a.n<=20);
      assert.equal(render([],{...h,hp:0}).n,0);
      if(reducedMotion)assert.deepEqual(a.words,render([],h,2).words);
      else assert.notDeepEqual(a.words,render([],h,2).words);
      shapes.add(a.positions.join());
    }
  }
  assert.equal(shapes.size,10);
}
const shot={shot:true,side:'hero',type:'arrow',id:3,weapon:'bow',x:1,z:0,angle:.7};
const heights=[0,1.7,3.4,12].map(travel=>shotHeight({...shot,travel,riding:true}));
assert.equal(heights[0],1.90);
assert(heights[0]>heights[1]&&heights[1]>heights[2]);
assert.equal(heights[2],heights[3]);
assert.equal(heights[3],shotHeight(shot));
const fan={...shot,riding:true,bowFlight:'homing',travel:1.7};
assert(shotHeight({...fan,arc:.16})>shotHeight({...fan,arc:-.16}));
const mage={...shot,type:'bolt',weapon:'scales',awakened:true};
const wand={...mage,weapon:'wand'};
const heads=new Set();
for(const f of [shot,fan,{...shot,bowFlight:'stone'},{...shot,bowFlight:'ricochet'},
  mage,{...mage,riding:true},{...mage,riding:true,wingBolt:true},wand,{...wand,hostVolley:true}]){
  const a=render([f]);
  assert(a.n<=12);
  heads.add(a.positions.join());
}
assert.equal(heads.size,9);
const blade={...shot,type:'crescent',art:'sword',weapon:'sword',radius:.57};
assert(render([{...blade,lifeBlade:true}]).n>render([blade]).n);
assert(render([{...blade,lifeBlade:true,returning:true}]).n>render([{...blade,lifeBlade:true}]).n);
for(const weapon of ['sword','greatsword','wand']){
  const f={type:'slash',weapon,side:'hero',blade:weapon!=='wand',x:0,z:0,angle:.7,radius:2.8,progress:.28};
  const plain=render([f]);
  const full=render([{...f,awakened:true}]);
  assert(full.n>plain.n&&full.n-plain.n<=20);
  assert(render([{...f,awakened:true}],null,1,.5).n<full.n);
}
const blink={type:'blinkCut',side:'hero',x:0,z:0,toX:5,toZ:1,progress:.19};
const cut=render([blink]);
assert(cut.n<26&&cut.n>render([blink],{...base,reducedMotion:true}).n);
assert.notDeepEqual(cut.positions,render([{...blink,toX:-5}]).positions);
assert.equal(render([{...blink,progress:1}]).n,0);
const star={type:'starfall',side:'hero',x:0,z:0,radius:2.1,strikeAt:.23,duration:.56};
for(const progress of [.14,.65]){
  const pull=render([{...star,progress,technique:'night-star'}]).n;
  const normal=render([{...star,progress}]).n;
  assert.equal(pull>normal,progress<star.strikeAt/star.duration);
}
// Simulate the projectile cap on a low-detail frame, then leave the room.
const volley=Array.from({length:64},(_,id)=>({...fan,id}));
assert(render(volley,null,1,.5).n<550);
assert.equal(render([]).n,0);
console.log('Five class mantles, waking blades, mounted flight, blink cuts, star pull and reduced motion passed.');
