import assert from 'node:assert/strict';
import {test} from 'node:test';
import {CHURCH_IDS,allBlessings,churchBlessings} from '../campaign.js';
import {newGame,startChurch,clearRoom,claimPromise,rewardOptions,normalizeState,newRun} from '../journey.js';
import {growthHero} from '../growth.js';
import {createBlessings} from '../blessings.js';
import {createFight} from '../fight.js';

function clearBoss(state,area='smyrna',roll=.217){
  assert(startChurch(state,area,()=>roll));
  const map=state.run.map;
  map.current=map.rooms.find(q=>q.kind==='boss').id;
  state.run.phase='combat';
  assert(clearRoom(state,54));
  assert.equal(rewardOptions(state).length,1);
  return rewardOptions(state)[0];
}

test('one seeded draw per church, independent of the scriptural source and stable on reload',()=>{
  assert.equal(allBlessings.length,12);
  assert(allBlessings.every(g=>g.rar==='legend'&&g.effect&&g.reference&&g.church));
  const outcomes=new Set();
  for(let n=0;n<120;n++){
    const state=newGame();
    const gift=clearBoss(state,'smyrna',n/120);
    outcomes.add(gift.id);
    const saved=normalizeState(structuredClone(state));
    assert.deepEqual(rewardOptions(saved),[gift]);
    assert(!claimPromise(saved,allBlessings.find(g=>g.id!==gift.id).id));
    assert(claimPromise(saved,gift.id));
    assert(!claimPromise(saved,gift.id));
    assert.deepEqual(saved.blessingChurches,['smyrna']);
    assert(!normalizeState(saved).scriptureChapters.includes('ephesians6'));
  }
  assert.equal(outcomes.size,12);
});

test('the same church across journeys grants 12 unique gifts before replay compensation',()=>{
  const state=newGame();
  for(let n=0;n<13;n++){
    const prev=state.lastBlessing;
    const gift=clearBoss(state);
    assert.notEqual(gift.id,prev);
    if(n<12)assert(!state.promises.includes(gift.id));
    else assert.equal(gift.repeatTalents,8);
    const balance=state.talents;
    assert(claimPromise(state,gift.id));
    assert.equal(churchBlessings(state).length,Math.min(n+1,12));
    assert.equal(state.talents,balance+(gift.repeatTalents||0));
    state.run.phase='defeat';assert(newRun(state));
    assert.equal(state.run.maxHp,100);
    assert.equal(state.run.attackBonus,0);
  }
  assert.deepEqual(state.blessingChurches,['smyrna']);
  assert(!state.scriptureChapters.includes('samuel17'));
  state.run.clearedChurches=[...CHURCH_IDS];
  const finalGift=clearBoss(state,'inner');
  assert.equal(finalGift.id,'new_person');
  assert.equal(finalGift.rar,undefined);
  assert(claimPromise(state,finalGift.id));
  assert.equal(state.run.maxHp,115);
});

function harness(){
  const hero={x:0,z:0,hp:40,maxHp:100,blessings:allBlessings.map(g=>g.id)};
  const foe={x:0,z:1,hp:1000,maxHp:1000,boss:true};
  const low={...foe,boss:false};
  const skills=[6,7,8],summons={one:4,two:12},zones=[],protection=[];
  let clock=0,mana=0;
  const kit=createBlessings({hero,enemies:[foe,low],time:()=>clock,skillReady:skills,summonClocks:()=>summons,
    recoverMana:n=>{mana=Math.min(100,mana+n)},protect:s=>protection.push(s),effect(){},ring(){},flourish(){},cue(){},
    zone:(...args)=>zones.push(args),later:(_,run)=>run(),gracePower:()=>30,nearestFoe:()=>foe,freeLine:()=>true});
  return {kit,hero,foe,low,skills,summons,zones,protection,now:n=>clock=n,mana:()=>mana};
}

test('crown, robe, pillar and resurrection have separate windows',()=>{
  const {kit,hero,now,protection}=harness();
  kit.evade();assert(kit.crowned());
  assert(kit.block());assert(!kit.block());
  assert(!kit.braced());now(1.1);kit.step();assert(kit.braced());
  hero.z+=1;kit.step();assert(!kit.braced());
  now(2.1);assert(!kit.crowned());
  now(12.1);assert(kit.block());
  hero.hp=0;assert(kit.revive());assert.equal(hero.hp,50);assert(!kit.revive());
  assert.deepEqual(protection,[1,1,3]);
});

test('fruit binds common enemies, iron shockwaves, three stars, opening hit and throne respect thresholds',()=>{
  const {kit,hero,low,foe,zones}=harness();
  assert.equal(kit.opening(foe),2);
  foe.heldDamage=1;
  assert.equal(kit.opening(foe),1,'damage awaiting the boss signature already counts as a hit');
  assert.equal(kit.hit(foe,true),0);
  assert.equal(hero.hp,60);
  assert.equal(low.kitStunUntil,2);assert(!foe.kitStunUntil);
  assert.equal(zones[0].at(-1).poiseBonus,30);
  for(let n=2;n<=8;n++)assert.equal(kit.hit(foe,true),n===5?30:0);
  assert.equal(zones.length,4);
  assert(zones.every(z=>z.at(-1).gearEffect));
});

test('book and three names affect all three spell slots and benched summons, manna restores resources',()=>{
  const {kit,skills,summons,mana}=harness();
  kit.kill();
  assert.deepEqual(skills,[5.2,6.2,7.2]);
  assert.equal(summons.one,3.2);assert.equal(mana(),4);
  for(const a of ['basic','basic','skill'])kit.action(a);
  assert(skills[0]>0);
  kit.action('charge');assert.deepEqual(skills,[0,0,0]);assert.equal(summons.two,0);assert.equal(mana(),34);
  kit.clear();assert.equal(mana(),100);
  const state=newGame();state.promises=['manna'];
  clearBoss(state);
  assert.equal(state.run.hp,64);
});

const tick=(sim,frames)=>{for(let n=0;n<frames;n++)sim.update(1/60)};
test('real combat consumes the regional resurrection before the journey talent',()=>{
  const state=newGame();state.promises=['second_life'];state.upgrades.hope=1;
  assert(startChurch(state,'ephesus'));
  const hero={...growthHero(state),hp:1,maxHp:100,x:0,z:0};
  const sim=createFight({hero,kind:'normal',room:{canWalk:()=>true,hazards:[{x:0,z:0,r:3}]},
    onRevive:({blessing})=>{assert.equal(blessing,'second_life');state.run.map.secondLifeUsed=true}});
  tick(sim,60);
  assert.equal(hero.hp,50);assert(hero.reviveAvailable);
  assert(growthHero(normalizeState(structuredClone(state))).secondLifeUsed);
});

test('a real charged strike triggers the rod and completes all three names',()=>{
  const hero={x:0,z:0,hp:100,maxHp:100,weapon:'sword',blessings:['seal','iron_rod'],artUnlocks:{first:true,second:true}};
  const sim=createFight({hero,kind:'normal',room:{canWalk:()=>true}});
  tick(sim,30);
  sim.actors.slice(1).forEach((e,i)=>Object.assign(e,{x:i?20:0,z:i?22:1.5,anchor:true,ward:false,hp:2000,maxHp:2000}));
  assert(sim.useSkill(0));tick(sim,32);assert(sim.hud().skillCooldowns[0]>0);
  sim.attackDown();sim.attackUp();tick(sim,32);
  assert(sim.restoreAttackCharge({weapon:'sword',strike:sim.hud().chargeStrike,progress:1}));
  sim.attackUp();tick(sim,24);
  assert.equal(sim.hud().skillCooldowns[0],0);
  assert(sim.fx.some(f=>f.kit==='slam'&&f.radius===2.65));
});
