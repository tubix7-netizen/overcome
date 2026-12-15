import assert from 'node:assert/strict';
import {drawModel} from '../models.js';
import {gearAppearance,equipmentWeapons} from '../gear-appearance.js';
import {uniqueGear} from '../unique-gear.js';
import {createLegendLight,legendPalette} from '../legend-light.js';
import {SpriteBatch} from '../sprite-batch.js';
import {Rig} from './motion-rig.mjs';

const sb=new SpriteBatch(),light=createLegendLight();
sb.setCamera([.865,0,-.502],[-.34,.737,-.585],[.37,.676,.638]);
let calls=0;
function show(a,t=0,scene='test',quality=1){
  const g=new Rig();
  calls=0;
  light.begin();
  g.legendSocket=function(...args){calls++;light.capture.call(this,...args)};
  drawModel(g,a,a.reducedMotion?0:t);
  assert.equal(g.stack.length,0);
  sb.reset();
  if(light.active)light.draw(sb,t,scene,quality);
  else light.clear();
  for(let i=0;i<sb.n*24;i+=6)for(let j=0;j<5;j++)assert(Number.isFinite(sb.data[i+j]));
  assert(sb.n<=56);
  return Buffer.from(sb.words.slice(0,sb.n*24).buffer);
}
const hero={role:'hero',hp:100,phase:0,x:0,z:0,weapon:'sword',angle:0};
const looks=Object.entries(uniqueGear).filter(([,g])=>g.rar==='legend'&&g.slot==='weapon');
assert(looks.length>=11);
for(const weapon of equipmentWeapons){
  const styles=new Set();
  for(const [unique,piece] of looks){
    const look={weapon:gearAppearance('weapon',weapon,{...piece,unique})};
    const skin={...hero,weapon,look};
    for(const mounted of [true,false]){
      const rendered=show({...skin,mounted});
      assert.equal(calls,1);assert(rendered.length>0);
      if(!mounted)styles.add(rendered.toString('hex'));
    }
    assert.equal(show({...skin,peaceful:true}).length,0);
    assert.equal(show({...skin,unarmed:true}).length,0);
    const still={...skin,reducedMotion:true};
    assert.deepEqual(show(still),show(still,.26));
  }
  assert.equal(styles.size,looks.length);
  for(const rar of ['common','rare','epic','set','legend','transcend','origin']){
    const look={weapon:gearAppearance('weapon',weapon,{rar,slot:'weapon'})};
    const active=['epic','legend','transcend','origin'].includes(rar);
    assert.equal(!!legendPalette(look.weapon),active);
    assert.equal(show({...hero,weapon,look}).length>0,active);
  }
}
const a={...hero,attackStage:'strike',attackPhase:.22,look:{weapon:{rar:'legend',unique:'tideBell'}}};
const first=show(a,.1);
const slash=show({...a,angle:.8},.13);
assert(slash.length>first.length);
assert.deepEqual(show({...a,angle:.8},.13),slash);
assert.equal(show({...a,x:18},.15).length,first.length);
assert.equal(show(a,.16,'next').length,first.length);
assert.equal(show(a,.17,'next',.5).length<slash.length,true);
assert.equal(show({...a,reducedMotion:true},.19).length<first.length,true);
console.log('Legend sockets, five classes, palettes, mounted, motion reduction and trail resets passed.');
