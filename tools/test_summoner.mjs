import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createFight} from '../fight.js';
import {summonCapacity,summonCost,summonKinds,summonPlan} from '../summons.js';
import {weaponDeck,applyTrainingCard} from '../arts.js';
import {techniqueChoices,migrateLegacyTechniques} from '../techniques.js';

const arena={canWalk:()=>true};
const tick=(fight,frames)=>{for(let i=0;i<frames;i++)fight.update(1/60)};
const all=['soul-swarm','plague-field','flock-sheep','hail-cloud','archangel'];

function room(extra={}){
  const hero={x:0,z:0,weapon:'wand',hp:900,maxHp:900,mana:999,maxMana:999,artUnlocks:{first:true,second:true},learnedTechniques:all,...extra};
  const fight=createFight({hero,room:arena,kind:'normal'});
  tick(fight,30);
  const foes=fight.actors.filter(a=>!a.ally&&a!==hero);
  foes.forEach((foe,i)=>Object.assign(foe,{x:2+i*.3,z:2,hp:5000,maxHp:5000,anchor:true,recover:60,windLeft:0}));
  return {hero,fight,foes};
}
const creatures=(fight,kind)=>fight.actors.filter(a=>a.ally&&a.kind===kind);
function hold(fight,hero){
  hero.mana=999;
  assert(fight.summonPress());
  tick(fight,24);
  assert.equal(fight.summonRelease(),null,'a hold calls instead of switching');
  tick(fight,40);
}

test('the wand attack slot offers six summon kinds', ()=>{
  const ids=techniqueChoices('wand',0).map(entry=>entry.id);
  assert.deepEqual(ids,Object.keys(summonKinds));
});

test('a tap switches kind, a hold summons the chosen kind', ()=>{
  const {hero,fight}=room();
  assert(fight.summonPress());tick(fight,4);
  assert.equal(fight.summonRelease(),'soul-swarm');
  hold(fight,hero);
  assert.equal(creatures(fight,'fly').length,1,'one creature per call');
  assert(fight.summonPress());tick(fight,4);
  assert.equal(fight.summonRelease(),'plague-field');
  hold(fight,hero);
  assert.equal(creatures(fight,'frog').length,1);
  assert.equal(creatures(fight,'fly').length,1,'other kinds stay');
});

test('creatures share the summoner capacity: weak ones take little, strong ones much', ()=>{
  assert.equal(summonCapacity({}),10);
  assert.deepEqual(Object.fromEntries(Object.entries(summonKinds).map(([id])=>[id,summonCost(id)])),
    {origin:5,'soul-swarm':2,'plague-field':2,'hail-cloud':3,'flock-sheep':3,archangel:10});
  const {hero,fight}=room();
  for(let i=0;i<4;i++){hold(fight,hero);tick(fight,320)}
  assert.equal(creatures(fight,'host').length,2,'two soldiers of the host fill a capacity of 10');
  assert.deepEqual(fight.summonCapacity,{used:10,max:10});
  assert(fight.summonPress());tick(fight,4);fight.summonRelease();
  hero.mana=999;assert(fight.summonPress());tick(fight,24);fight.summonRelease();tick(fight,40);
  assert.deepEqual(fight.summonHost().map(a=>a.id),['origin','soul-swarm'],'one soldier steps aside when the swarm arrives');
  assert.deepEqual(fight.summonCapacity,{used:7,max:10});
  // Training, the evolved wand and relics raise capacity, never past 20.
  assert.equal(summonCapacity({artTraining:{'summon:host':2}}),14);
  assert.equal(summonCapacity({artTraining:{'summon:host':4},evolved:true,items:['almond','staff'],fruit:{patience:3}}),20);
});

test('replacement chooses the closest fit, then fewer and more wounded allies, never temporary spirits',()=>{
  const mob=(summonId,hp=100)=>({summonId,hp,maxHp:100});
  const old=mob('origin'),fly=mob('soul-swarm'),sheep=mob('flock-sheep'),temporary=mob(null);
  const list=[temporary,old,fly,sheep];
  assert.deepEqual(summonPlan({},list,'plague-field').recall,[fly]);
  assert.deepEqual(summonPlan({},list,'origin').recall,[fly,sheep]);
  assert.deepEqual(summonPlan({},list,'archangel').recall,[old,fly,sheep]);
  const hurt=mob('origin',30);
  assert.deepEqual(summonPlan({},[old,hurt],'plague-field').recall,[hurt]);
  assert.equal(summonPlan({},[old,hurt],'origin').mend,hurt);
  assert.deepEqual(summonPlan({artTraining:{'summon:host':1}},list,'plague-field').recall,[]);
});

test('manual recall and input cancellation cost nothing and skip expiry effects',()=>{
  const {hero,fight}=room({summonHost:[{id:'origin',hp:45},{id:'origin',hp:5}],artTraining:{'mastery:wand:0':4}});
  const mana=hero.mana;
  assert.equal(fight.summonAction,'보호');
  fight.summonPress();fight.summonRelease('cancel');
  assert.equal(fight.summonHost().length,2);
  fight.summonPress();fight.summonRelease('recall');
  assert.equal(fight.summonAction,'소환');
  assert.equal(fight.summonHost().length,1);
  assert(fight.summonHost()[0].hp>=45);
  assert(fight.fx.some(f=>f.technique==='recall'));
  assert(fight.recallSummon());
  assert(!fight.recallSummon());
  assert.equal(hero.mana,mana);
  fight.summonPress();fight.cancelInput();tick(fight,55);
  assert.deepEqual(fight.summonHost(),[]);
});

test('a utility mend or rejected cast cannot evict an ally, a deliberate call can',()=>{
  const {hero,fight}=room({techniques:{first:'archangel'},summonHost:[{id:'origin',hp:8},{id:'origin',hp:22}],artTraining:{'mastery:wand:1':3}});
  assert.equal(fight.summonAction,'교대');
  hero.mana=0;
  assert(!fight.useSkill(0));
  assert.equal(fight.summonHost().length,2);
  hero.mana=999;
  assert(fight.useSkill(1));tick(fight,40);
  assert.deepEqual(fight.summonHost().map(a=>a.id),['origin','origin']);
  assert(fight.summonHost()[0].hp>60);
  hold(fight,hero);
  assert.deepEqual(fight.summonHost().map(a=>a.id),['archangel']);
  assert.deepEqual(fight.summonCapacity,{used:10,max:10});
});

test('split aspect calls a pair only when there is room, return preserves the active squad',()=>{
  const {hero,fight}=room({aspect:'split',techniques:{first:'plague-field'}});
  hold(fight,hero);
  assert.equal(creatures(fight,'frog').length,2);
  assert(fight.recallSummon());
  const next=room({summonHost:fight.summonHost()});
  assert.equal(creatures(next.fight,'frog').length,1);
});

test('evolution adds a timed pillar to an order and heals the host',()=>{
  for(const evolved of [false,true]){
    const {fight}=room({evolved,summonHost:[{id:'origin',hp:1}]});
    const host=creatures(fight,'host')[0];
    assert(fight.restoreAttackCharge({weapon:'wand',strike:fight.hud().chargeStrike,progress:0}));
    tick(fight,72);fight.attackUp();tick(fight,42);
    assert.equal(fight.fx.some(f=>f.kit==='booklight'),evolved);
    assert.equal(host.hp/host.maxHp>.33,evolved);
    assert(fight.restoreAttackCharge({weapon:'wand',strike:fight.hud().chargeStrike,progress:0}));
    tick(fight,72);fight.attackUp();tick(fight,42);
    assert(!fight.fx.some(f=>f.kit==='booklight'),'the seal cannot repeat for six seconds');
  }
});

test('summon mastery is a choice between host and might', ()=>{
  const run={weapon:'wand',artUnlocks:{first:true,second:true},artTraining:{}};
  const cards=weaponDeck(run).filter(card=>card.summonFocus);
  assert.deepEqual(cards.map(card=>card.summonFocus),['host','might']);
  assert(cards.every(card=>card.description.includes('경직')),'each choice shows the next action');
  applyTrainingCard(run,cards[1]);
  assert.equal(run.artTraining['summon:might'],1);
  assert.equal(run.artTraining['mastery:wand:0'],1);
  for(let i=0;i<3;i++)applyTrainingCard(run,weaponDeck(run).find(card=>card.summonFocus==='host'));
  assert.equal(weaponDeck(run).filter(card=>card.summonFocus).length,0,'four steps in total');
});

test('creatures fight and the charged whip rouses them and humbles foes', ()=>{
  for(const id of Object.keys(summonKinds)){
    if(summonKinds[id].support)continue;
    const {hero,fight,foes}=room({techniques:{first:id}});
    hold(fight,hero);
    const before=foes[0].hp;
    tick(fight,240);
    assert(foes[0].hp<before,id+' creatures deal damage');
  }
  const {hero,fight,foes}=room();
  hold(fight,hero);
  assert(fight.restoreAttackCharge({weapon:'wand',strike:fight.hud().chargeStrike,progress:0}));
  tick(fight,70);fight.attackUp();tick(fight,30);
  assert(foes[0].whipUntil>fight.elapsed,'struck foe is humbled');
  assert(creatures(fight,'host').some(a=>a.whipUntil>fight.elapsed),'summons are roused');
});

test('creatures have health, stay without a timer, and follow into the next room', ()=>{
  const {hero,fight,foes}=room({techniques:{first:'hail-cloud'}});
  hold(fight,hero);
  const [serpent]=creatures(fight,'hail');
  assert(serpent.maxHp>1&&serpent.hp===serpent.maxHp,'a creature has real health');
  foes.forEach(foe=>Object.assign(foe,{x:40,z:40}));
  tick(fight,60*40);
  assert.equal(creatures(fight,'hail').length,1,'no life timer');
  const host=fight.summonHost();
  assert.deepEqual(host.map(entry=>entry.id),['hail-cloud']);
  host[0].hp=7;
  const next={x:0,z:0,weapon:'wand',hp:900,maxHp:900,mana:99,artUnlocks:{first:true,second:true},summonHost:host};
  const after=createFight({hero:next,room:arena,kind:'safe'});
  after.update(1/60);
  const [carried]=after.actors.filter(a=>a.ally&&a.kind==='hail');
  assert(carried,'the host walks in');
  assert(carried.hp>=7&&carried.hp<carried.maxHp,'wounds carry over');
});

test('foe blows wound creatures and a creature at zero falls', ()=>{
  const {hero,fight,foes}=room({techniques:{first:'plague-field'}});
  hold(fight,hero);
  const [frog]=creatures(fight,'frog');
  frog.hp=1;
  const foe=foes[0];
  Object.assign(foe,{anchor:false,x:frog.x+.9,z:frog.z,recover:0,windLeft:0});
  hero.x=frog.x-3.2;hero.z=frog.z;
  for(const other of foes.slice(1))Object.assign(other,{x:-40,z:-40});
  tick(fight,60*4);
  assert.equal(creatures(fight,'frog').length,0,'the frog was struck down');
});

test('the wand basic attack never fires a projectile', ()=>{
  const {hero,fight}=room({evolved:true});
  const before=fight.fx.filter(p=>p.side==='hero').length;
  for(let i=0;i<6;i++){fight.attackDown();tick(fight,2);fight.attackUp();tick(fight,24)}
  assert.equal(fight.fx.filter(p=>p.side==='hero'&&p.type==='bolt').length,0);
});

test('charge training strengthens the whip blessing on the host', ()=>{
  const roused=extra=>{
    const {hero,fight}=room({artTraining:{focus:2,...extra}});
    hold(fight,hero);
    assert(fight.restoreAttackCharge({weapon:'wand',strike:fight.hud().chargeStrike,progress:0}));
    tick(fight,70);fight.attackUp();tick(fight,30);
    return creatures(fight,'host')[0];
  };
  const plain=roused({focus:0}),trained=roused({});
  assert(trained.whipPower>plain.whipPower,'more focus, stronger blessing');
  assert(trained.whipUntil>plain.whipUntil,'and it lasts longer');
});

test('flies and hail strike from afar, frogs and the host close in', ()=>{
  const gap=id=>{
    const {hero,fight,foes}=room({techniques:{first:id}});
    foes.forEach((foe,i)=>Object.assign(foe,{x:5+i*.3,z:5}));
    hold(fight,hero);tick(fight,200);
    const [a]=fight.actors.filter(x=>x.ally&&x.summonId===id);
    return Math.min(...foes.map(f=>Math.hypot(f.x-a.x,f.z-a.z)));
  };
  assert(gap('soul-swarm')>2.5,'flies sting from a distance');
  assert(gap('hail-cloud')>3,'the hail cloud shells from afar');
  assert(gap('plague-field')<2,'frogs leap in');
  assert(gap('origin')<2.2,'the host fights in close');
});

test('trained creatures take new forms: the host rides out as cavalry', ()=>{
  const {hero,fight,foes}=room({artTraining:{'mastery:wand:0':3,'summon:might':3}});
  foes.forEach((foe,i)=>Object.assign(foe,{x:5+i*.3,z:0}));
  hold(fight,hero);
  const [rider]=creatures(fight,'host');
  assert(rider.upgraded&&rider.formName==='천군 기마병');
  tick(fight,60);
  assert(rider.rushAt>0,'the cavalry charges');
});

test('the archangel takes the whole base capacity and uses its arts', ()=>{
  const {hero,fight,foes}=room({techniques:{first:'archangel'}});
  hold(fight,hero);
  assert.equal(creatures(fight,'archangel').length,1);
  assert.deepEqual(fight.summonCapacity,{used:10,max:10});
  const before=foes.reduce((sum,f)=>sum+f.hp,0);
  tick(fight,60*5);
  assert(foes.reduce((sum,f)=>sum+f.hp,0)<before-40,'sword, spear and judgment wound the foes');
});

test('the sheep never attacks but blesses the pilgrim and the host', ()=>{
  const {hero,fight,foes}=room({techniques:{first:'flock-sheep'}});
  hold(fight,hero);
  const [lamb]=creatures(fight,'sheep');
  assert(lamb,'a sheep comes');
  const before=foes.reduce((sum,f)=>sum+f.hp,0);
  tick(fight,60*4);
  assert.equal(foes.reduce((sum,f)=>sum+f.hp,0),before,'the sheep does not strike');
  assert(Math.hypot(lamb.x-hero.x,lamb.z-hero.z)<2.5,'it stays at the pilgrim side');
  // A frog beside the sheep hits harder than one alone.
  const bite=withSheep=>{
    const {hero,fight,foes}=room({techniques:{first:'plague-field'},learnedTechniques:['plague-field','flock-sheep']});
    foes.forEach((foe,i)=>Object.assign(foe,{x:1+i*.3,z:1}));
    if(withSheep){hero.techniques={first:'flock-sheep'};hold(fight,hero);tick(fight,200);hero.techniques={first:'plague-field'}}
    hold(fight,hero);
    const start=foes.reduce((sum,f)=>sum+f.hp,0);
    tick(fight,60*4);
    return start-foes.reduce((sum,f)=>sum+f.hp,0);
  };
  assert(bite(true)>bite(false)*1.08,'the flock blesses the frogs');
});

test('an old save with the staff serpent gets the sheep instead', ()=>{
  const run={weapon:'wand',learnedTechniques:['staff-serpent'],techniques:{first:'staff-serpent'}};
  migrateLegacyTechniques(run);
  assert(run.learnedTechniques.includes('flock-sheep'));
  assert.equal(run.techniques.first,'flock-sheep');
});
