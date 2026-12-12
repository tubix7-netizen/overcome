import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createFight} from '../fight.js';

function practice(extra={},range=3){
  const hero={x:0,z:0,hp:999,maxHp:999,mana:100,maxMana:100,weapon:'bow',critChance:0,
    artUnlocks:{first:true,second:true},...extra};
  const fight=createFight({hero,room:{canWalk:()=>true},kind:'normal'});
  function step(n){for(let i=0;i<n;i++)fight.update(1/60)}
  const tap=()=>{assert(fight.attackDown());assert(fight.attackUp());step(18)};
  step(30);
  const foes=fight.actors.filter(e=>e!==hero&&!e.ally);
  foes.forEach((e,i)=>Object.assign(e,{x:i?30:0,z:range,hp:5000,maxHp:5000,anchor:true,ward:false,recover:90,windLeft:0}));
  return {fight,hero,step,tap,target:foes[0],other:foes[1]};
}

test('three rapid hits rupture the feather seal and leave no stale marker',()=>{
  const {tap,step,fight,target}=practice();
  tap();const first=5000-target.hp;
  assert(first>0);assert.equal(target.feathers,1);
  tap();const before=target.hp;
  assert(fight.fx.some(f=>f.kit==='pinions'&&f.count===2));
  tap();
  assert(before-target.hp>1.5*first);
  assert(fight.hud().linkHint.includes('깃 파열'));
  assert(!fight.fx.some(f=>f.kit==='pinions'));
  tap();step(190);
  assert(!fight.fx.some(f=>f.kit==='pinions'),'stale marks expire');
});

test('a full wave primes point-blank shots and a trained rupture ricochets',()=>{
  const {fight,tap,step,target,other,hero}=practice({artTraining:{'calling:bow':2}},2.4);
  other.x=4;
  fight.attackDown();step(70);fight.attackUp();step(26);
  assert.equal(target.feathers,2);
  assert.equal(hero.z,0);
  tap();step(20);
  assert(other.hp<5000);
  assert.equal(target.featherUntil,0);
});

test('a lateral dash primes two feathers even while moving away',()=>{
  const {fight,target,step}=practice();
  fight.move(1,0);fight.mobilityDown();step(12);fight.mobilityUp();
  fight.attackDown();fight.attackUp();fight.move(0,0);step(26);
  assert.equal(target.feathers,2);
});

test('trained rain and eagle landing set up the next attack',()=>{
  for(const slot of [0,1]){
    const {fight,target,step}=practice({artTraining:{['mastery:bow:'+slot]:2},
      learnedTechniques:['arrow-rain'],techniques:{first:'arrow-rain'}});
    assert(fight.useSkill(slot));step(65);
    assert.equal(target.feathers,2);
  }
});

test('the marksman spends two feathers to amplify the piercing beam',()=>{
  function damage(primed){
    const {fight,target,tap,step}=practice({learnedTechniques:['sky-piercer'],techniques:{first:'sky-piercer'}});
    if(primed){tap();tap()}
    const start=target.hp;
    assert(fight.useSkill(0));step(45);
    assert(!(target.featherUntil>fight.elapsed));
    return start-target.hp;
  }
  assert(damage(true)>1.5*damage(false));
});

test('the center of a volley leads both wings symmetrically so feather damage is repeatable',()=>{
  const {fight,step}=practice({},9);
  assert(fight.useSkill(0));
  step(12);
  const fan=fight.fx.filter(f=>f.shot&&f.type==='arrow').sort((a,b)=>a.angle-b.angle);
  assert.equal(fan.length,7);
  const travel=fan.map(f=>Math.hypot(f.x,f.z));
  for(let i=0;i<3;i++){
    assert(travel[i]<travel[i+1]);
    assert(Math.abs(travel[i]-travel[6-i])<1e-8);
  }
});
