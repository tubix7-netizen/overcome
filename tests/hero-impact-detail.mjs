// node tests/hero-impact-detail.mjs
import assert from 'node:assert/strict';
import {createFight} from '../fight.js';
import {drawContacts} from '../skill-vfx.js';
import {SpriteBatch} from '../sprite-batch.js';
import {equipTechnique,unlockTechnique} from '../techniques.js';

function incoming(mode){
  const hero={x:0,z:0,hp:100,maxHp:100,lab:true,weapon:'sword',mana:100,maxMana:100,
    artUnlocks:{first:true,second:true},swordUtilityOrigin:true,faithShield:mode==='block'};
  const sim=createFight({hero,kind:'normal',training:true,room:{canWalk:()=>true,practiceDrill:true}});
  for(let i=0;i<54;i++)sim.update(1/60);
  const foe=sim.actors[1],bolt=['deflect','block'].includes(mode);
  Object.assign(foe,{x:0,z:1.6,hp:1e5,maxHp:1e5,anchor:false,windLeft:mode==='parry'?.19:.01,damage:mode==='heavy'?40:8,
    pattern:bolt?'bolt':'swing',aim:Math.PI,swingReach:4,recovery:9,
    projectiles:bolt?[{angle:Math.PI,speed:8,range:9,damage:8,radius:.18}]:[]});
  if(mode==='deflect'||mode==='evade'){
    sim.move(0,bolt?1:-1);
    assert(sim.mobilityDown());sim.mobilityUp();
  }else if(mode==='parry'){
    assert(unlockTechnique(hero,1,'parry')&&equipTechnique(hero,1,'parry'));
    assert(sim.useSkill(1));
  }
  for(let i=0;i<30;i++){
    sim.update(1/60);
    const hit=sim.fx.find(f=>f.heroHit||f.type==='heroDefense');
    if(hit){
      assert.equal(hero.hp<100,!!hit.heroHit);
      assert.equal(!!hit.defense,!hit.heroHit);
      assert(Math.cos(hit.angle)<-.98,'preserve incoming heading before reflection');
      return hit;
    }
  }
  assert.fail(mode);
}
const sb=new SpriteBatch(64);
function render(events,reducedMotion=false){
  sb.reset();
  drawContacts(sb,events,{reducedMotion});
  const vertices=[];
  for(let i=0;i<sb.n*24;i+=6)vertices.push(...sb.data.subarray(i,i+3));
  assert(vertices.every(Number.isFinite));
  return vertices;
}
const modes=new Set();
for(const mode of ['block','evade','parry','deflect']){
  const mark=incoming(mode);
  assert.equal(mark.defense,mode==='deflect'?'parry':mode);
  const frame={...mark,x:0,z:0,impactOwner:null,angle:Math.PI/2,progress:.16};
  const normal=render([frame]);
  assert(sb.n>0&&sb.n<=12);
  assert.deepEqual(normal,render([frame]));
  modes.add(normal.join(','));
  assert.deepEqual(render([frame],true),render([{...frame,progress:.55}],true));
  assert(sb.n<=6);
  assert.equal(render([{...frame,progress:.95}]).length,0);
}
assert.equal(modes.size,3);
const hit=incoming('heavy'),guard=incoming('block');
assert.equal(hit.heavyHit,true);
assert.equal(incoming('swing').heavyHit,false);
assert.notDeepEqual(render([hit]),render([{...hit,heavyHit:false}]));
assert.deepEqual(render([hit,guard]),render([hit]),'damage takes priority over a simultaneous block');
const spike={...hit,impactForm:'pierce',projectile:false};
assert.notDeepEqual(render([spike]),render([{...spike,projectile:true}]));
console.log('Incoming heavy hits, ground spikes, blocks, evasions, parries and returned projectiles passed.');
