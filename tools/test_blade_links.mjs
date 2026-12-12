import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createFight} from '../fight.js';
import {skillCost} from '../combat-builds.js';
import {drawSkillFx} from '../skill-fx.js';

function practice({weapon='greatsword',first='origin',second='origin',rank=0,room={canWalk:()=>true},extras={}}={}){
  const hero={x:0,z:0,hp:500,maxHp:500,mana:120,maxMana:120,weapon,artUnlocks:{first:true,second:true},
    techniques:{first,second},learnedTechniques:[first,second],artTraining:{['mastery:'+weapon+':0']:rank,['mastery:'+weapon+':1']:rank},
    ...extras};
  const hits=[],shots=new Map(),cues=[],effects=[];
  const fight=createFight({hero,room,kind:'normal',onHit:hit=>{if(hit.who==='enemy')hits.push(hit)},onCue:cue=>cues.push(cue)});
  function tick(frames){
    for(let i=0;i<frames;i++){
      fight.update(1/60);
      for(const f of fight.fx){
        if(f.shot&&f.side==='hero'&&f.followUp)shots.set(f.id,f);
        if(f.side==='hero'&&f.kit&&!effects.includes(f))effects.push(f);
      }
    }
  }
  tick(30);
  const enemies=fight.actors.filter(a=>a!==hero&&!a.ally);
  enemies.forEach((e,i)=>Object.assign(e,{x:i===0?0:i===1?.45:12+i,z:i<2?2:14,hp:9000,maxHp:9000,ward:false,
    windLeft:0,recover:80,vx:0,vz:0,anchor:true}));
  const tap=()=>{assert(fight.attackDown());assert(fight.attackUp())};
  const charge=()=>{
    assert(fight.restoreAttackCharge({weapon,strike:3,progress:1}));
    assert(fight.attackUp());tick(47);
  };
  return {hero,fight,tick,hits,shots,tap,charge,enemies,cues,effects};
}

for(const first of ['origin','skyfall-leap']){
  test(first+' supports three buffered taps at the cost of one, and never a fourth',()=>{
    const {fight,tick,hero,cues}=practice({first,rank:2});
    hero.mana=skillCost(hero,0);
    for(let i=0;i<3;i++)assert(fight.useSkill(0));
    assert(!fight.useSkill(0));
    tick(9);
    assert.equal(fight.hud().bladeStep.number,2);
    const cooldown=fight.hud().skillCooldowns[0];
    assert(hero.mana<1);
    tick(60);
    assert.equal(fight.hud().bladeStep,null);
    assert(cues.some(c=>c.self&&c.attack==='finisher'));
    assert(Math.abs(cooldown-fight.hud().skillCooldowns[0]-1)<.01);
    assert(!fight.useSkill(0));
    assert(hero.mana>1);
  });
  test(first+' lets a basic attack fit between manual taps; an expired window cannot cast',()=>{
    const {fight,tick,tap}=practice({first});
    assert(fight.useSkill(0));tick(52);
    tap();tick(26);
    assert(fight.useSkill(0));tick(12);
    assert.equal(fight.hud().bladeStep.number,3);
    tick(100);
    assert.equal(fight.hud().bladeStep,null);
    assert(!fight.useSkill(0));
  });
}

test('two skill taps can branch into an immediate charged third swing',()=>{
  const {fight,tick,shots}=practice();
  assert(fight.useSkill(0));tick(25);
  assert(fight.useSkill(0));tick(9);
  assert.equal(fight.hud().nextStrike,3);
  assert.equal(fight.hud().bladeStock,1);
  assert(fight.attackDown());tick(68);
  assert.equal(fight.hud().charge,3);
  assert(fight.attackUp());tick(25);
  assert.equal(shots.size,1);
  assert.equal(fight.hud().bladeStock,0);
  assert(!fight.useSkill(0));
});

test('the greatsword banks once per sweep across a crowd, then fires only its stored blades',()=>{
  const {fight,tick,tap,charge,shots}=practice();
  tap();tick(25);
  assert.equal(fight.hud().bladeStock,1);
  tap();tick(29);
  assert.equal(fight.hud().bladeStock,2);
  const stock=fight.fx.find(f=>f.kit==='edgeStock');
  assert.equal(stock.count,2);
  const rays=[];
  drawSkillFx({axial:(...args)=>rays.push(args),billboard:()=>{}},stock,1.2);
  assert.equal(rays.length,6);
  assert(rays.every(args=>args.slice(0,8).every(Number.isFinite)));
  charge();
  assert.equal(shots.size,2);
  assert.equal(fight.hud().bladeStock,0);
  assert(!fight.fx.some(f=>f.kit==='edgeStock'));
  charge();
  assert.equal(shots.size,2);
});

test('the pillar rush lands before walls, deposits an edge and never cuts through the wall',()=>{
  const {fight,tick,hero,hits}=practice({rank:4,room:{canWalk:(_x,z)=>z<1.2||z>1.6}});
  fight.move(0,1);
  assert(fight.useSkill(1));
  tick(5);fight.move(0,0);tick(35);
  assert(hero.z>.4&&hero.z<1.2);
  assert.equal(fight.hud().bladeStock,1);
  assert(fight.fx.some(f=>f.kit==='pillar'&&f.z<1.2));
  assert.equal(hits.length,0);
});

test('the three sword schools teach different finishers, with a cross cut on beat two',()=>{
  for(const [first,count] of [['origin',1],['flash-thrust',0],['host-blades',2]]){
    const {tap,tick,shots,hits,effects}=practice({weapon:'sword',first,rank:2});
    tap();tick(22);tap();tick(24);
    assert(hits.some(hit=>hit.kind==='skill'),first);
    tap();tick(45);
    assert.equal(shots.size,count,first);
    if(first==='flash-thrust')assert(effects.some(f=>f.kit==='thrust'));
  }
});

test('the full light fan requires the final mastery rank; training never bypasses a sealed slot',()=>{
  for(const [rank,open,expected] of [[3,true,0],[4,true,3],[4,false,0]]){
    const {charge,shots}=practice({weapon:'sword',rank,extras:{artUnlocks:{first:open}}});
    charge();assert.equal(shots.size,expected);
  }
});

test('cyclone caps stored cuts at three and mastery opens an immediate charged finisher',()=>{
  const {fight,tick}=practice({first:'cyclone',rank:4});
  assert(fight.useSkill(0));tick(155);
  assert.equal(fight.hud().bladeStep,null);
  assert.equal(fight.hud().bladeStock,3);
  assert.equal(fight.hud().nextStrike,3);
  assert(fight.attackDown());tick(68);
  assert.equal(fight.hud().charge,3);
});

test('the mobile guard steps back before its counter, still reaching the original attackers',()=>{
  const {fight,tick,hero,hits}=practice({second:'iron-stance'});
  assert(fight.useSkill(1));tick(34);
  assert(hero.z<-1.9);
  tick(57);
  assert(hits.some(h=>h.kind==='skill'));
});
