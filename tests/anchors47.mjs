import assert from 'node:assert/strict';
import {enemyBarHeight} from '../enemy-labels.js';
import {drawHealth} from '../direction.js';
import {drawFx} from '../effects.js';
import {createFight} from '../fight.js';
import {midBosses} from '../mid-bosses.js';
import {drawModel} from '../models.js';
import {Rig} from './motion-rig.mjs';

// A label must clear the actual mesh but stay near its head. Test the
// model transforms as rendered, including enlarged guardian versions.
class Bounds extends Rig{
  top=0;
  mesh(vertices){
    const m=this.m;
    for(let i=0;i<vertices.length;i+=3)
      this.top=Math.max(this.top,m[1]*vertices[i]+m[4]*vertices[i+1]+m[7]*vertices[i+2]+m[10]);
  }
}
function origin(draw){
  const rig=new Rig();
  let point;
  rig.translate=(...xyz)=>{point??=xyz};
  draw(rig);
  assert.ok(point);
  return point;
}
const roles=['chain_hound','abyss_lantern','warden',...Object.keys(midBosses)];
for(const role of roles){
  const hero={x:0,z:0,weapon:'sword',critChance:0};
  const room={canWalk:()=>true,bellStage:{waves:[[role]]}};
  const sim=createFight({hero,room,training:true,kind:role==='warden'?'boss':'normal',church:'sardis'});
  const tick=()=>sim.update(1/60);
  for(let i=0;i<25;i++)tick();
  const enemy=sim.actors[1];
  assert.equal(enemy.role,role);
  Object.assign(enemy,{x:0,z:1.9,angle:Math.PI,hp:201,maxHp:300,vx:0,vz:0,kitStunUntil:10});
  if(enemy.phaseAnswered!==undefined)enemy.phaseAnswered=true;
  const bounds=new Bounds();
  for(let i=0;i<8;i++)drawModel(bounds,{...enemy,phase:i/8},i/8);
  const lift=enemyBarHeight(enemy),gap=(lift-bounds.top)/enemy.modelScale;
  assert.ok(gap>.04&&gap<.6,role+' head gap '+gap);
  assert(sim.attackDown());assert(sim.attackUp());
  for(let i=0;i<28&&enemy.hp===201;i++)tick();
  const labels=sim.fx.filter(f=>f.numberOwner===enemy);
  const digits=labels.find(f=>f.target===enemy.id);
  assert.ok(digits,role);
  assert.equal(Number(digits.text),201-enemy.hp);
  if(enemy.boss)assert.ok(labels.some(f=>f.bossPhase),role+' changed phase');
  for(const label of labels)assert.equal(label.healthHeight,lift);
  // Drawing the same hit after recoil must keep it over the new position.
  for(let i=0;i<2;i++){
    const bar=origin(g=>drawHealth(g,enemy,sim.elapsed));
    const number=origin(g=>drawFx(g,[digits]));
    assert.deepEqual(bar,[enemy.x,lift,enemy.z]);
    assert.deepEqual(number,[enemy.x,lift+.18,enemy.z]);
    for(let n=0;n<5;n++)tick();
  }
}
for(const [role,modelScale,height] of [['shade',1,1.26],['wisp',.8,.86],['seer',1,2.53],['warden',1,2.53]])
  assert.equal(enemyBarHeight({role,modelScale}),height);
for(const role of ['nicolas','fallen_angel','dragon'])
  assert.equal(enemyBarHeight({role,boss:true,modelScale:1.38}),3.47*1.38);
console.log('Verified health bars, damage numbers and phase markers against '+roles.length+' enemy rigs.');
