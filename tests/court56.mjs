// node tests/court56.mjs
// Raised walls, wall torches, foe tones: they must never hide or hinder a fight.
import assert from 'node:assert/strict';
import {makeWorld} from '../world.js';
import {churchCourt} from '../church-geometry.js';
import {courtSkies,kindle,mayRise} from '../court-dress.js';
import {accents,guardTone,houndTone,mingle,seerTone,tone} from '../foe-dress.js';

const churches=['ephesus','smyrna','pergamum','thyatira','sardis','philadelphia','laodicea','inner','babylon','spirit'];
const doors=[{dx:0,dz:-1,id:91,kind:'normal'},{dx:1,dz:0,id:92,kind:'elite'}];
let raisedTorches=0;
for(const church of churches)for(const kind of ['normal','elite','boss','rest'])for(const id of [3,4]){
  const world=makeWorld({kind,church,id,layoutSeed:31+id,neighbors:doors});
  assert.equal(world.air,courtSkies[church],`${church} has its own air`);
  assert(world.glows.length<=Math.max(7,world.lights.length),`${church} ${kind}: ${world.glows.length} lights`);
  for(const l of world.lights)assert(world.glows.includes(l),'the braziers always stay lit');
  for(const t of world.torches){
    raisedTorches++;
    assert(t.torch&&t.y>.5&&t.radius>0);
    // A torch hangs on a far wall: no walkable floor lies in the shadow behind it.
    for(let far=.9;far<2;far+=.3)assert(!world.contains?.(t.x-.5017*far,t.z-.8650*far),`${church} ${kind}: floor behind a torch`);
  }
}
assert(raisedTorches>60,'most courts have torches');
{ // The dark phase puts the torches out together with the braziers.
  const lights=[{x:0,z:0,extinguished:false}],torches=[{x:3,z:3},{x:9,z:9}],lit=kindle(lights,torches,2);
  assert.deepEqual(lit,[lights[0],torches[1]],'the farthest torch comes first');
  assert.equal(torches[0].extinguished,false);lights[0].extinguished=true;assert(torches.every(t=>t.extinguished));
}
{ // A wall in front of open floor is never raised.
  const open={contains:()=>true},shut={contains:()=>false};
  assert.equal(mayRise(open,0,0,2,0),false);assert.equal(mayRise(shut,0,0,2,0),true);
  assert.equal(typeof churchCourt,'function');
}
{ // Every foe has a dark tone, a light tone and an accent clear of both.
  const light=c=>[1,3,5].reduce((n,i,k)=>n+parseInt(c.slice(i,i+2),16)*[.3,.55,.15][k],0);
  assert.equal(tone('#808080',.5),'#404040');assert.equal(mingle('#000000','#ffffff',.5),'#808080');
  for(const church of churches){
    assert.match(accents[church],/^#[0-9a-f]{6}$/);
    const [coat,back,chest]=houndTone(['#585269','#74657b','#a17c8c','#292734','#e9b97b']);
    assert(light(back)<light(coat)*.7&&light(chest)>light(coat)*1.4);
    const g=guardTone({rock:'#526176',shell:'#6c8290',alloy:'#b39771',lit:'#eac892',dark:'#303a4b'},church);
    assert(light(g.shell)>light(g.rock)*1.6);
    const s=seerTone({coat:'#654d67',sleeve:'#a08296',mantle:'#654456',cloth:'#a37577',gold:'#b98f55'},church);
    assert(light(s.sleeve)>light(s.coat)*1.8&&s.scarf===accents[church]);
  }
}
console.log('court56 ok');
