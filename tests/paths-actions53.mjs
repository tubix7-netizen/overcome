import assert from 'node:assert/strict';
import {createFollowActions} from '../weave-actions.js';
import {createFollow,finishers,fusionFor} from '../weave-paths.js';

const families=Object.keys(finishers).filter(k=>k!=='basic');
const recipes=new Map();
for(const a of families)for(const b of families){
  const combo=fusionFor(a,b);
  assert.equal(combo,fusionFor(b,a));
  if(a===b){assert.equal(combo,null);continue}
  recipes.set(combo.id,combo);
}
assert.equal(recipes.size,15);
assert.equal(fusionFor('basic','kindler'),null);
assert.equal(fusionFor('constructor','scout'),null);
const follow=createFollow(['watchman','scout','watchman'],false);
follow.open(10,0);
assert(!follow.contact(11,1)&&!follow.contact(11)&&!follow.cast(11,2));
assert(!follow.cast(14,1));
follow.open(16,0);
assert(follow.contact(19.99,2)&&!follow.cast(19.99,1));
assert.equal(follow.hud(20).result.name,finishers.watchman.name);
follow.open(22,1);
follow.clear();assert(!follow.cast(22,0));

// Exercise conditional effects independently of the normal skill that also
// fires. A queue allows movement, changes of status and impact timing.
function arena(id,options={}){
  let time=10;
  const hero={x:0,z:0},target={x:1,z:0,hp:200,...options.foe};
  const enemies=[target,...(options.extra||[])];
  const shots=options.shots||[],hits=[],protects=[],arrows=[],cold=[],mana=[],pulls=[],refunds=[];
  const queue=[],skillReady=[12,18];
  const ctx={hero,enemies,shots,ring(){},flourish(){},skillReady,gracePower:()=>100,now:()=>time,
    schedule(dt,fn){queue.push({time:time+dt,fn})},protect:t=>protects.push(t),refundDash:()=>refunds.push(time),
    recoverMana:n=>mana.push(n),nearestFoe:()=>target,freeLine:(a,b)=>!b.hidden,drawToImpact:e=>pulls.push(e),
    frost(a,r){cold.push(r)},shoot(){const shot={};arrows.push(shot);return shot},
    damageEnemy(e,power,angle,push,echo,kind,charged,move){
      hits.push({e,power,...move});
    },
    blast(a,r,power,color,push,element,special,group,move){
      for(const e of enemies){
        if(!e.hp||e.hidden||Math.hypot(e.x-a.x,e.z-a.z)>r||group?.has(e))continue;
        group?.add(e);
        hits.push({e,power,element,...move});
        move.onContact?.(e);
      }
    }};
  const actions=createFollowActions(ctx);
  actions.play({move:recipes.get(id)||finishers[id],slot:1},target,!!finishers[id]);
  function tick(dt){
    const end=time+dt;
    while(queue.length){
      queue.sort((a,b)=>a.time-b.time);
      if(queue[0].time>end)break;
      const work=queue.shift();time=work.time;work.fn();
    }
    time=end;
    for(const hit of [...hits,...arrows.map(a=>a.maneuver)])assert(hit.gearEffect&&hit.slotPower==='weave');
  }
  return {hero,target,shots,skillReady,hits,protects,arrows,cold,mana,pulls,refunds,actions,tick};
}
const basic=arena('basic');
assert.deepEqual(basic.skillReady,[12,17]);assert.deepEqual(basic.mana,[5]);
assert.deepEqual(arena('watchman').protects,[.8]);
assert.equal(arena('scout').target.exposedUntil,11.6);
assert.equal(arena('cantor',{foe:{chill:1}}).hits[0].element,'shock');
assert.equal(arena('cantor').hits.length,0);
assert(arena('warder',{foe:{poiseBreakUntil:11}}).hits[0].power>arena('warder').hits[0].power);
assert(arena('kindler',{foe:{scorchedUntil:11}}).hits[0].power>arena('kindler').hits[0].power);
assert.equal(arena('wayfarer').refunds.length,1);
for(const id of ['cover','bastion']){
  const f=arena(id);
  f.actions.block();f.actions.block();f.tick(2);
  if(id==='cover')assert.equal(f.arrows.length,3);
  else assert.deepEqual(f.hits.map(h=>h.poiseBonus),[36]);
  const late=arena(id);late.tick(1);late.actions.block();late.tick(1);
  assert.equal(late.arrows.length+late.hits.length,0);
}
const missile={x:1,z:0,side:'enemy'};
const protectedShots=[{cast:{beat:{counterOnly:true}}},{lane:{}},{hinge:{}},{side:'hero'},{x:9},{hidden:true}].map(o=>({...missile,...o}));
const wall=arena('wall',{shots:[...protectedShots,...Array(6).fill(missile)]});
assert.deepEqual(wall.shots,[...protectedShots,missile]);assert.deepEqual(wall.mana,[15]);
for(const move of [false,true]){
  const altar=arena('altar'),pin=arena('pin');
  if(move){altar.hero.x=4;pin.target.x=4}
  altar.tick(1);pin.tick(1);
  assert.equal(altar.protects.length,move?0:1);
  assert.equal(pin.hits.length,move?0:1);
  if(!move){assert(pin.target.exposedUntil>11);assert.equal(pin.hits[0].poiseBonus,26)}
}
const pack=Array.from({length:5},()=>({x:1,z:.5,hp:200}));
const hail=arena('hail',{foe:{chill:1},extra:pack});
assert.equal(hail.arrows.length,3);
assert.equal(hail.arrows[0].maneuver.element,'shock');
assert(hail.arrows[1].chillOnHit);
hail.tick(1);assert.equal(hail.arrows.length,3);
const lone=arena('hail');
lone.tick(.40);assert.equal(lone.arrows.length,1);
lone.target.chill=1;lone.tick(.04);
assert.equal(lone.arrows[1].maneuver.element,'shock');
for(const flag of [{hidden:true},{hp:0}]){
  const escaped=arena('hail');
  Object.assign(escaped.target,flag);escaped.tick(.6);
  assert.equal(escaped.arrows.length,1);
}
const hunt=arena('hunt',{foe:{scorchedUntil:12}});hunt.tick(1);assert.equal(hunt.hits.length,3);
assert(hunt.hits[2].power>hunt.hits[1].power);
assert(Math.abs(hunt.target.exposedUntil-11.53)<.001);
const neighbor={x:1,z:.2,hp:200};
const splash=arena('hunt',{foe:{scorchedUntil:12},extra:[neighbor]});
splash.tick(1);assert(!neighbor.exposedUntil);
const ignite=arena('hunt');ignite.tick(.1);ignite.target.scorchedUntil=12;
ignite.tick(1);assert(ignite.target.exposedUntil>11.5&&ignite.hits.length===2);
const coldHunt=arena('hunt');coldHunt.tick(1);assert.equal(coldHunt.hits.length,2);assert(!coldHunt.target.exposedUntil);
const ice=arena('glacier',{extra:[{x:1,z:1,hp:200,boss:true}]});
ice.tick(.54);assert(!ice.hits.length);ice.tick(.02);
assert(ice.target.kitStunUntil>10.56&&!ice.hits[1].e.kitStunUntil);
for(const count of [0,1,2,5]){
  const extra=pack.slice(0,count).map(e=>({...e}));
  const f=arena('thaw',{extra:[...extra,{x:1,z:0,hp:100,hidden:true}]});
  f.tick(.66);assert.equal(f.hits.length,0);
  if(count===1)extra[0].z=6;
  f.tick(.1);
  assert.equal(f.hits[0].power,count<2?72:172);
}
const kiln=arena('kiln',{foe:{stagger:1}});kiln.tick(1);
assert.equal(kiln.hits.length,3);
for(const id of ['crossfire','shelter','blizzard','breach','trail']){
  const f=arena(id);
  assert(f.actions.dashTime===3&&f.refunds.length===1);
  f.actions.dash();f.actions.dash();f.hero.x=2;f.tick(2);
  if(id==='crossfire')assert.equal(f.arrows.length,2);
  if(id==='shelter'){assert.deepEqual(f.mana,[8]);assert.deepEqual(f.protects,[1])}
  if(id==='blizzard')assert.equal(f.pulls.length,2);
  if(id==='breach')assert(f.target.exposedUntil>11&&f.hits[0].poiseBonus===24);
  if(id==='trail')assert.equal(f.hits.length,2,'one hit per pass even at overlapping points');
  const late=arena(id);
  late.tick(3);late.actions.dash();late.tick(1);
  assert.equal(late.hits.length+late.protects.length+late.arrows.length+late.cold.length,0);
}
console.log('7 finishers, 15 fusions, timing, guarded projectiles, crowd scaling and single-use reactions passed.');
