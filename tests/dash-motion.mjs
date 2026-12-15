// node tests/dash-motion.mjs
import assert from 'node:assert/strict';
import {practice,sample} from './motion-rig.mjs';
import {SpriteBatch} from '../sprite-batch.js';
import {resetFx,stepFx,drawFx,drawFxSprites,screenFlash} from '../effects.js';

const weapons=['sword','greatsword','bow','scales','wand'];
// Compare the actual boot transforms at a fixed stride, without equipment,
// tint or the hero's displacement contributing to the measured differences.
for(const gender of ['male','female']){
  const peaks={},landings={},quiet=new Set();
  for(const weapon of weapons){
    const {hero}=practice(weapon);
    const boots=(dash,dashLand,reducedMotion=false)=>sample({...hero,gender,angle:0,poseTurn:0,
      dash,dashBlend:dash,dashLand,move:0,phase:.42,reducedMotion},.4).feet;
    const [a,b]=boots(1,0);
    peaks[weapon]={width:b[0]-a[0],reach:a[2]-b[2],lift:b[1]-a[1]};
    const steps=Array.from({length:51},(_,i)=>{
      const [left,right]=boots(0,1-i/50);
      return left[2]-right[2];
    });
    landings[weapon]=steps.indexOf(Math.max(...steps));
    quiet.add(JSON.stringify([boots(1,0,true),boots(0,.67,true)]));
  }
  assert(peaks.sword.reach>peaks.bow.reach&&peaks.bow.reach>peaks.greatsword.reach);
  assert(peaks.greatsword.width>peaks.scales.width&&peaks.scales.width>peaks.wand.width);
  assert(peaks.bow.lift>peaks.wand.lift&&peaks.wand.lift>peaks.greatsword.lift);
  assert(landings.sword<landings.wand&&landings.wand<landings.bow&&
    landings.bow<landings.scales&&landings.scales<landings.greatsword);
  assert.equal(quiet.size,1,'reduced motion must keep the common footwork');
}

const sb=new SpriteBatch();
sb.setCamera([.865,0,-.502],[-.34,.737,-.585],[.37,.676,.638]);
function render(hero,events,time,quality,inView){
  stepFx(events,time,hero,[hero],quality);
  sb.reset();drawFxSprites(sb,events,time,hero,[hero],inView);
  const xyz=[];
  for(let i=0;i<sb.n*24;i+=6)xyz.push(sb.data[i],sb.data[i+1],sb.data[i+2]);
  assert(xyz.every(Number.isFinite));
  return xyz;
}
for(const rate of [30,60,120])for(const quality of [.5,1]){
  const shapes=new Set();
  for(const weapon of weapons){
    const h={role:'hero',weapon,x:0,z:0,hp:100};
    resetFx();render(h,[],0,quality);
    h.dash=1;
    let points;
    for(let i=1;i<=Math.round(rate*.15);i++){
      h.x=i*14/rate;points=render(h,[],i/rate,quality);
      assert(sb.n<=(quality===1?67:21));
    }
    assert(points.length);
    // Ignore UV and packed color. Changing only the texture or palette fails.
    shapes.add(points.join(','));
  }
  assert.equal(shapes.size,5);
}

// A real incoming swing inside the dodge window earns the mark. The final
// guarded frames after that window remain damage-free but earn nothing.
function swing(weapon,rate,frames){
  const {hero,sim}=practice(weapon);
  Object.assign(sim.actors[1],{kitStunUntil:0,anchor:false,windDuration:.45,windLeft:(frames-.5)/rate,
    pattern:'swing',projectiles:[],swingReach:6,aim:Math.PI,profile:{sweep:Math.PI}});
  sim.move(0,-1);assert.equal(sim.mobilityDown(),true);sim.mobilityUp();
  for(let i=0;i<frames;i++)sim.update(1/rate);
  assert(sim.fx.some(f=>f.type==='slash'));
  const marks=sim.fx.filter(f=>f.type==='text'&&f.text==='완벽 회피');
  assert.equal(marks.length,Number(frames/rate<=.21));
  assert.equal(hero.hp===100,frames/rate<.245);
  return marks[0];
}
for(const weapon of weapons)for(const hz of [30,60,120])swing(weapon,hz,hz/5);
swing('sword',60,13);
swing('sword',60,16);
const mark=swing('sword',60,4);
drawFx({push(){assert.fail('dodge must never draw the boss crown')}},[mark]);
const h={role:'hero',weapon:'sword',hp:100,x:mark.x+3,z:mark.z};
function glyph(p,quality=1,inView){
  resetFx();
  const a=render(h,[{...mark,progress:p}],1,quality,inView);
  assert.equal(screenFlash()[3],0);
  for(let i=0;i<a.length;i+=3){
    assert(Math.abs(a[i]-h.x)<1.25&&Math.abs(a[i+2]-h.z)<1.25);
    assert(a[i+1]>.3&&a[i+1]<1.6,'leave the floor and number lanes open');
  }
  return a;
}
const start=glyph(0);
assert.equal(sb.n,6);
assert.notDeepEqual(glyph(.5),start);
assert.equal(glyph(1).length,0);
assert.equal(glyph(.5,1,()=>false).length,0);
glyph(.2,.5);assert.equal(sb.n,2);
h.reducedMotion=true;
assert.deepEqual(glyph(.1),glyph(.75));
assert.equal(sb.n,2);
console.log('Five dash silhouettes, contact timing, wake geometry and perfect dodge feedback passed at 30/60/120 Hz.');
