import assert from 'node:assert/strict';
import {motionTake} from '../motion-stage.js';
import {secretChoices} from '../secrets.js';
import {drawWorkshopHead} from '../wao-character-runtime.js';
import {characterMeshData} from '../wao-character-meshes.js';
let calls=0,depth=0,vertices=0;
const g={push(){depth++},pop(){assert.ok(--depth>=0)},translate(){},scale(){},rotateX(){},unink(draw){draw()},
  mesh(pos,normals,indices,paint){
    assert.equal(pos.length,normals.length);
    assert.ok(pos.every(Number.isFinite)&&normals.every(Number.isFinite));
    assert.ok(indices.every(i=>i*3<pos.length));
    if(typeof paint!=='string')assert.equal(paint.length,pos.length/3);
    vertices+=pos.length/3;calls++;
  }
};
for(const modelId of Object.keys(characterMeshData)){
  for(const detail of ['field','portrait']){
    assert.ok(drawWorkshopHead(g,{modelId,turn:.8},{detail,blink:.3,sway:.045}));
    assert.equal(depth,0);
  }
}
assert.equal(Object.keys(characterMeshData).length,46);
for(const weapon of ['sword','greatsword','bow','scales','wand']){
  const setup={weapon,secret:weapon==='sword'?'fourth-bell':secretChoices(weapon)[0].id,lab:true,
    techniques:{first:'origin',second:'origin'},artTraining:{},labSummons:['origin'],
    artUnlocks:{first:true,second:true},swordAttackOrigin:true,swordUtilityOrigin:true};
  const source=structuredClone(setup);
  for(const kind of ['combo','skill','run','idle']){
    const take=motionTake(setup,kind);
    let strike=false,last=0;
    for(let i=0;i<Math.min(240,take.duration);i++){
      take.advance();
      assert.ok(Number.isFinite(take.hero.angle));
      if(take.hero.attackStage==='strike')strike=true;
      last=Math.max(last,take.hero.combo||0);
    }
    assert.equal(strike,kind==='combo'||kind==='skill');
    if(weapon==='sword'&&kind==='combo')assert.equal(last,4);
    if(kind==='run')assert.ok(take.hero.move>.8);
    assert.deepEqual(setup,source);
  }
}
console.log('Workshop cast, two levels of detail and 20 motion takes passed.',{calls,vertices});
