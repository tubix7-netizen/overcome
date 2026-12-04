import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fieldEnemies} from '../field-enemies.js';
import {drawModel} from '../models.js';
import {workshopHeadId} from '../wao-character-cast.js';
import {characterGeometry,characterMeshData,characterOutfits,characterPaint} from '../wao-character-meshes.js';

const library=JSON.parse(await readFile(new URL('./npc_art/presets.json',import.meta.url)));
assert.deepEqual(Object.keys(characterMeshData).sort(),library.characters.map(entry=>entry.id).sort());

for(const entry of Object.values(characterMeshData)){
  assert.match(entry.skin,/^#[0-9a-f]{6}$/i);
  for(const detail of ['field','portrait']){
    const parts=entry[detail];
    assert(parts.some(part=>part[3]==='eye'));
    assert(parts.some(part=>part[3]==='neck'));
    for(const [finish,id,paint] of parts){
      assert(['skin','hair','faceDetail'].includes(finish));
      const {vertices,indices}=characterGeometry[id];
      assert.equal(vertices.length%3,0);
      assert.equal(indices.length%3,0);
      assert(indices.every(index=>index<vertices.length/3));
      const tint=characterPaint[paint];
      if(!tint.startsWith('#'))assert.equal(atob(tint).length,vertices.length);
    }
  }
}

for(const [role,appearance,chosen] of [
  ['elder',undefined,'ezra'],['smith',undefined,'uri'],['villager','trainer','hananiah'],
  ['villager','watchman','guard'],['villager','reader','courtyard-reader'],
  ['villager','traveller','travelling-sister'],['villager','merchant','merchant'],
  ['villager','artisan','bezalel'],['hero',undefined,'pilgrim-brother'],
  ['old_self',undefined,'old-self-brother'],['antipas',undefined,'antipas'],
]){
  assert.equal(workshopHeadId({role,appearance}),chosen);
}
assert.equal(workshopHeadId({role:'hero',gender:'female'}),'pilgrim-sister');
assert.equal(workshopHeadId({role:'old_self',gender:'female'}),'old-self-sister');
assert.equal(workshopHeadId({role:'seer',fieldRole:'elymas'}),'elymas');
assert.equal(workshopHeadId({role:'warden',church:'sardis'}),'sardis-watchman');
assert(characterOutfits['pilgrim-brother'].mantle.length);
assert(characterOutfits['pilgrim-sister'].mantle.length);
assert(characterOutfits['pilgrim-sister'].skirt.length);

function render(actor){
  let depth=0,meshCount=0,paintedCount=0;
  const available={
    push:()=>{depth++},
    pop:()=>{assert(depth>0);depth--},
    illustrated:draw=>draw(),
    ink:draw=>draw(),
    unink:draw=>draw(),
    worldPoint:(x,y,z)=>[x,y,z],
    mesh(positions,normals,indices,color){
      assert(positions.length===normals.length&&indices.length%3===0);
      if(color instanceof Uint32Array){
        assert.equal(color.length,positions.length/3);
        paintedCount++;
      }
      meshCount++;
    },
  };
  const scene=new Proxy(available,{get:(target,key)=>target[key]||(()=>{})});
  drawModel(scene,{hp:90,maxHp:100,phase:.41,stage:1,detail:'field',...actor},.84);
  assert.equal(depth,0);
  assert(meshCount>0,actor.role);
  return paintedCount;
}

for(const [role,church] of [
  ['hero'],['old_self'],['elder'],['smith'],['john'],['radiant'],['antipas'],['seer','ephesus'],
  ['nicolas'],['balaam'],['balak'],['jezebel'],['harlot'],['ten_kings'],['eighth_king'],['fallen_angel'],
]){
  assert(render({role,church,gender:'female',weapon:'sword'})>0,role);
}

for(const role of [...Object.keys(fieldEnemies),'shade','wisp','warden','serpent','dragon','sin','congregation','familiar']){
  render({role,church:'smyrna'});
}
console.log('Workshop meshes, animated main cast, all field enemies and creature bosses render with valid geometry.');
