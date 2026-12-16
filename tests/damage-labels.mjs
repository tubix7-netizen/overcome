import assert from 'node:assert/strict';
import {drawFx} from '../effects.js';
import {createFight} from '../fight.js';
import {makeSpell} from '../spellbook.js';

const view={x:0,y:.74,halfWidth:8,halfHeight:4,pixel:8/320};
const label=(text,options={})=>({type:'text',text,progress:.06,x:0,z:0,target:1,...options});
function sample(labels,reduced=false){
  const runs=[];
  let active;
  const damageLabels={
    viewport:view,
    push(){active={colors:new Set(),triangles:0};runs.push(active)},
    pop(){active=null},
    labelOpacity(x){active.alpha=x},
    scale(x,y){active.width=x;active.height=y},
    translate(x,y,z){
      if(!active.anchor)active.anchor=[x,y,z];
      else (active.steps??=[]).push([x,y,z]);
    },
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
const styles=[label('56'),label('84',{critical:true}),label('459',{heavy:true}),label('17',{reflected:true})];
const [normal,critical,heavy,reflect]=styles.map(f=>sample([f])[0]);
assert(normal.height===18*view.pixel&&critical.height>heavy.height&&heavy.height>normal.height);
assert([normal,critical,heavy,reflect].every(run=>run.colors.has('#100d21')));
assert(critical.colors.has('#ffc033')&&heavy.colors.has('#ffac50')&&reflect.colors.has('#a1fff0'));
view.y=2;
const stack=sample(styles);
assert.equal(stack.length,4);
assert.deepEqual(stack.at(-1).anchor,reflect.anchor);
for(let i=0;i<stack.length-1;i++){
  const [x,y,z]=stack[i].anchor;
  assert.equal(x,0);assert.equal(z,0);
  assert((y-stack[i+1].anchor[1])*.737>stack[i+1].height);
}
view.y=.74;
const topHits=styles.map(f=>({...f,x:-1.85,z:-3.2}));
assert.deepEqual(sample(topHits),sample(topHits.slice(-1)));
const refreshed=[label('50',{progress:0,duration:.64}),label('23',{progress:.1,duration:.82,critical:true})];
assert.deepEqual(sample(refreshed).at(-1),sample(refreshed.slice(0,1))[0]);
assert.deepEqual(sample([label('52')],true),sample([label('52',{progress:.5})],true));
assert.equal(sample([label('52',{progress:.5})])[0].height,normal.height);
const spray=Array.from({length:100},()=>({type:'spark',x:0,z:0}));
assert.equal(sample([label('86'),...spray]).length,1);
const far=sample([label('302',{x:-24,z:12})]);
assert.equal(far.length,0);
const [atTop]=sample([label('88',{x:-1.85,z:-3.2,critical:true})]);
const [x,y,z]=atTop.anchor;
assert(.737*y-.676*(.502*x+.865*z)+atTop.height<view.y+view.halfHeight);
// The HUD must not pull a hit down onto an unrelated enemy.
function nearTop(side){
  const [run]=sample([label('88',{x:side*4*.865-1.85,z:-side*4*.502-3.2,heavy:true})]);
  const [x,y,z]=run.anchor;
  return (view.y+view.halfHeight-(.737*y-.676*(.502*x+.865*z)+run.height))/view.pixel;
}
assert(nearTop(-1)>0);
assert(Math.abs(nearTop(-1)-nearTop(1))<.01);
for(const healthHeight of [.86,1.26,2.53,3.47]){
  for(const progress of [0,.06,.48,.95]){
    const [run]=sample([label('78',{healthHeight,progress,x:1.2,z:2.1})]);
    const [x,y,z]=run.anchor;
    assert.equal(x,1.2);assert.equal(z,2.1);
    assert(y>healthHeight&&y<healthHeight+.4);
  }
}
// Follow an actual target through recoil and death, even when the
// camera moves. The contact snapshot stops matching on the first tick.
for(const hp of [1,1000]){
  const hero={x:0,z:0,weapon:'sword',hp:100,maxHp:100};
  const sim=createFight({hero,kind:'normal',training:true,room:{canWalk:()=>true,practiceDrill:true}});
  const tick=n=>{for(let i=0;i<n;i++)sim.update(1/60)};
  tick(30);
  const foe=sim.actors[1];
  Object.assign(foe,{x:.32,z:1.45,hp,maxHp:hp,kitStunUntil:20});
  sim.attackDown();sim.attackUp();tick(8);
  assert.equal(foe.hp===0,hp===1);
  for(let i=0;i<4;i++){
    const hit=sim.fx.find(f=>f.type==='text'&&f.target===foe.id);
    assert(hit&&hit.z!==foe.z);
    view.x=.31*i;view.y=.74+.23*i;
    const [{anchor:[x,y,z]}]=sample([hit]);
    assert(Math.abs(x-foe.x)<1e-8&&Math.abs(z-foe.z)<1e-8);
    assert(y>hit.healthHeight&&y<hit.healthHeight+.4);
    tick(5);
  }
  view.x=0;view.y=.74;
}
const crowd=sample(Array.from({length:12},(_,i)=>label('888',{target:i,x:(i%4-2)*1.3,z:Math.floor(i/4)-1})));
assert.equal(crowd.length,12);
assert(crowd.reduce((sum,run)=>sum+run.triangles,0)<2200);
// Three adjacent practice targets: the middle number used to jump an
// extra row at impact. Each new hit should stay on its own health bar.
for(const reduced of [false,true])for(const age of [0,.05,.11,.24,.46]){
  const hits=[1.16,0,-1.16].map((x,i)=>label(i===1?'58':'57',{
    x,target:i+1,healthHeight:1.26,heavy:true,duration:.82,progress:age/.82
  }));
  const ticks=hits.map(f=>({...f,text:'23',heavy:false,duration:.64,progress:age/.64}));
  for(const group of [hits,[...hits,...ticks]]){
    const newest=group.slice(-3),runs=sample(group,reduced).slice(-3);
    assert.equal(runs.length,3);
    for(const [i,run] of runs.entries()){
      const [solo]=sample([newest[i]],reduced);
      assert.deepEqual(run.anchor,solo.anchor);
      assert(run.height>=solo.height*.75);
      assert(run.width<=solo.width);
    }
  }
}
for(const kind of [{},{critical:true},{heavy:true},{reflected:true}]){
  const stamp=seconds=>sample([label('0123456789',{...kind,duration:.82,progress:seconds/.82})])[0];
  const start=stamp(0);
  assert.equal(start.tilt,undefined);
  assert.equal(start.alpha,1);
  for(const seconds of [.05,.113,.183,.33,.54])assert.deepEqual(stamp(seconds),start);
  const fading=stamp(.73);
  assert(fading.alpha>0&&fading.alpha<1);
  assert.deepEqual({...fading,alpha:1},start,'fading must not rescale, tilt or lift any digit');
  assert(stamp(.81).alpha<fading.alpha);
}
// Late refreshes cannot swap rows. Once a number is alone, its baseline
// stays put for the remaining read time instead of dropping into the gap.
for(const reduced of [false,true]){
  const pair=[label('73',{lane:0,duration:.64}),label('18',{lane:1,duration:.82,critical:true})];
  const anchors=events=>sample(events,reduced).map(r=>r.anchor[1]).sort((a,b)=>a-b);
  const pos=anchors(pair);
  assert(pos[1]>pos[0]+.6);
  pair[0].progress=.25;
  assert.deepEqual(anchors(pair),pos);
  assert.equal(anchors(pair.slice(1))[0],pos[1]);
  assert.equal(anchors(pair.slice(0,1))[0],pos[0]);
}
// The three fireballs occupy one steady row. The subsequent burn gets
// another slot, and neither can reset the other's read time indefinitely.
for(const hz of [30,60,120]){
  const hero={x:0,z:0,hp:500,maxHp:500,weapon:'scales',mana:200,maxMana:200,critChance:0,
    lab:true,artUnlocks:{first:true,second:true},spells:['fire','water','light'].map(makeSpell)};
  const hits=[];
  const sim=createFight({hero,kind:'normal',training:true,room:{canWalk:()=>true,practiceDrill:true},
    onHit:h=>{if(h.who==='enemy'&&!h.tick)hits.push(h.damage)}});
  for(let i=0;i<hz/2;i++)sim.update(1/hz);
  Object.assign(sim.actors[1],{x:0,z:1.6,hp:1e6,maxHp:1e6,anchor:true});
  assert(sim.useSkill(0));
  const lanes=new Map();
  let first,peak=0;
  for(let i=0;i<hz*2;i++){
    sim.update(1/hz);
    const rows=sim.fx.filter(f=>f.type==='text'&&f.target!==undefined);
    assert(rows.length<=2);
    assert.equal(new Set(rows.map(f=>f.lane)).size,rows.length);
    peak=Math.max(peak,rows.length);
    for(const row of rows){
      if(!first)first=row;
      if(lanes.has(row))assert.equal(row.lane,lanes.get(row));
      else lanes.set(row,row.lane);
    }
  }
  assert.equal(peak,2);
  assert.equal(hits.length,3);
  assert.equal(+first.text,hits.reduce((sum,n)=>sum+n,0));
}
console.log('Stable damage totals, fixed baselines, alpha fades, bounds, crowd stacking and reduced motion passed.');
