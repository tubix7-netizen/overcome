import assert from 'node:assert/strict';
import {honors,selectHonor,honorTitle,heroHonors,normalizeHonors} from '../pilgrim-honors.js';
import {newGame,newRun,normalizeState} from '../journey.js';
import {equipmentWeapons,gearAppearance} from '../gear-appearance.js';
import {drawModel} from '../models.js';
import {Rig} from './motion-rig.mjs';

const state=newGame();
state.totalKills=99;
state.bossKills=2;
state.honors={title:'lantern',look:'tide',unlocked:true};
assert.equal(honorTitle(state),'');
assert.deepEqual(heroHonors(state),{honorLook:null});
assert.deepEqual(normalizeState(structuredClone(state)).honors,{title:null,look:null});
assert.deepEqual(normalizeHonors(state),{title:null,look:null});
for(const id of ['lantern','tide','unknown','__proto__'])assert(!selectHonor(state,id));

state.run.kills=1;
state.bossKills++;
assert(selectHonor(state,'lantern'));
assert(selectHonor(state,'tide'));
assert.equal(honorTitle(state),'등불지기');
assert.deepEqual(heroHonors(state),{honorLook:'tide'});
assert(!selectHonor(state,'pathfinder'));
assert(!selectHonor(state,'dawn'));
assert.equal(honors(state).filter(entry=>entry.selected).length,2);

// The final screen still has the previous run's kills, now already banked.
state.totalKills=499;
state.run.kills=400;
state.run.phase='defeat';
assert(!selectHonor(state,'pathfinder'));
assert(newRun(state));
assert.equal(honorTitle(state),'등불지기');
assert.equal(heroHonors(state).honorLook,'tide');
state.run.kills=1;
state.bossKills=10;
const gameplay=structuredClone(state.run);
assert(selectHonor(state,'pathfinder'));
assert(selectHonor(state,'dawn'));
assert.deepEqual(normalizeState(JSON.parse(JSON.stringify(state))).honors,{title:'pathfinder',look:'dawn'});
assert.equal(honorTitle(state),'길을 여는 자');
assert.equal(heroHonors(state).honorLook,'dawn');
assert(selectHonor(state,'dawn'));
assert.deepEqual(heroHonors(state),{honorLook:null});
assert.equal(honorTitle(state),'길을 여는 자');
assert(selectHonor(state,'pathfinder'));
assert.equal(honorTitle(state),'');
assert.deepEqual(state.run,gameplay);

class CapeRig extends Rig{
  mesh(positions,normals,indices,color,finish){
    super.mesh(positions);
    if(finish==='satin'&&typeof color==='string'&&positions.length===720){
      assert(positions.every(Number.isFinite));
      this.hem={color,indices:Array.from(indices),shape:Array.from(positions)};
    }
  }
}
function render(hero,honorLook){
  const rig=new CapeRig();
  drawModel(rig,{...hero,honorLook},.9);
  assert.equal(rig.stack.length,0);
  return rig.hem;
}
for(const gender of ['male','female'])for(const mounted of [false,true])for(const weapon of equipmentWeapons){
  const armor=gearAppearance('armor',weapon,{slot:'armor',rar:'legend',legend:'mantle'});
  for(const look of [{},{armor}]){
    const hero={gender,mounted,weapon,look,role:'hero',angle:0,hp:100,x:0,z:0,move:.7,phase:.32};
    const ordinary=render(hero,null),tide=render(hero,'tide'),dawn=render(hero,'dawn');
    assert(tide&&dawn);
    assert.notEqual(tide.color,dawn.color);
    assert.notDeepEqual(tide.indices,dawn.indices);
    assert.notDeepEqual(tide.shape,dawn.shape);
    assert.notEqual(tide.color,ordinary?.color);
    assert.notEqual(dawn.color,ordinary?.color);
    assert.deepEqual(render(hero,'invalid'),ordinary);
  }
}
console.log('Pilgrim honors: milestones, restart, save checks and 40 hero outfit combinations passed.');
