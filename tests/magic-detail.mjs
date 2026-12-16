// node tests/magic-detail.mjs
import assert from 'node:assert/strict';
import {drawMonsterImpact,drawHeroImpact} from '../hit-vfx.js';
import {SpriteBatch} from '../sprite-batch.js';

const batch=new SpriteBatch(64);
function draw(impactForm,progress,{impactSeed=.15,detail=true,reduced=false,hurt=false}={}){
  const hit={x:0,z:0,angle:Math.PI/2,impactForm,impactSeed,progress,height:1};
  batch.reset();
  if(hurt)drawHeroImpact(batch,hit,reduced,detail);
  else drawMonsterImpact(batch,hit,detail,1,reduced);
  const points=[];
  for(let i=0;i<batch.n*24;i+=6){
    for(let j=0;j<5;j++)assert(Number.isFinite(batch.data[i+j]));
    points.push(...batch.data.subarray(i,i+3));
  }
  return points;
}
for(const form of ['fire','frost','shock','water','light','force','spirit','familiar']){
  const a=draw(form,.15);
  assert.deepEqual(draw(form,.15),a,'paused '+form);
  assert.notDeepEqual(draw(form,.15,{impactSeed:.79}),a,'hit variation '+form);
  assert.deepEqual(draw(form,.12,{reduced:true}),draw(form,.43,{reduced:true}),form);
  for(const impactSeed of [0,.3,.666,.999]){
    for(const t of [0,.03,.17,.33,.51,.78]){
      draw(form,t,{impactSeed});
      assert(batch.n>0&&batch.n<=28,form);
      draw(form,t,{detail:false,impactSeed});
      assert(batch.n>0&&batch.n<=6,form);
      draw(form,t,{hurt:true,impactSeed});
      assert(batch.n>0&&batch.n<=21,form);
    }
  }
}

// Record centers separately from corners to distinguish a falling chip
// from a rotating sprite. A horizontal coal rises before turning down.
function inspect(impactForm,t,angle=Math.PI/2){
  const sprites=[],paths=[];
  const scene={right:batch.right,up:batch.up,forward:batch.forward,
    billboard(x,y,z,size,name,color,angle){sprites.push({x,y,size,name,angle})},
    ribbon(points){paths.push(points)}};
  drawMonsterImpact(scene,{impactForm,x:0,z:0,angle,height:1,progress:t*.79,impactSeed:0},true);
  return {sprites,paths};
}
// The pressure front contracts before release. The main fragments travel
// with the blow while gravity stays down when the caster changes sides.
for(const form of ['fire','frost','shock']){
  const front=t=>inspect(form,t).sprites.find(s=>s.name==='shock').size;
  assert(front(0)>front(.11)&&front(.38)>2*front(0),form+' contraction and release');
}
for(const [form,particle] of [['fire','debris'],['frost','shard']]){
  const chip=angle=>inspect(form,.58,angle).sprites.find(s=>s.name===particle);
  assert(chip(Math.PI/2).x>.52&&chip(-Math.PI/2).x<-.52,form+' directional debris');
}
const coal=t=>inspect('fire',t).sprites.find(s=>s.name==='debris');
assert(coal(.1).y<coal(.4).y&&coal(.4).y>coal(.8).y);
assert(coal(.4).x<coal(.8).x);
assert(inspect('shock',.24).paths.length>inspect('shock',.03).paths.length);
const shards=t=>inspect('frost',t).sprites.filter(s=>s.name==='shard');
const older=shards(.8),earlier=shards(.3);
const spin=older.map((s,i)=>s.angle-earlier[i].angle);
assert(Math.max(...spin)>0&&Math.min(...spin)<0);
assert(inspect('spirit',.4).paths.length>0);
console.log('Elemental variation, sparks, forks, crystal spin, summon trails and sprite budgets passed.');
