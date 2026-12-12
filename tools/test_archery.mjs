import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createFight} from '../fight.js';
import {drawSkillFx} from '../skill-fx.js';
import {SpriteBatch} from '../sprite-batch.js';
import {augmentCard,heldAugments,findAugment} from '../augments.js';

function arena({points=[[0,5]],stats={},first='origin',second='origin',rank=0,canWalk=()=>true}={}){
  const hero={weapon:'bow',x:0,z:0,hp:500,maxHp:500,mana:150,maxMana:150,critChance:0,
    learnedTechniques:[first,second].filter(id=>id!=='origin'),techniques:{first,second},
    artTraining:{'mastery:bow:0':rank,'mastery:bow:1':rank},...stats};
  const hits=[],release=[];
  const fight=createFight({hero,kind:'normal',room:{canWalk},onHit:h=>hits.push({...h,at:fight.elapsed}),
    onCue:c=>{if(c.self&&c.kind==='swing')release.push(fight.elapsed)}});
  function tick(frames){for(let i=0;i<frames;i++)fight.update(1/60)}
  function tap(frames=22){assert(fight.attackDown());assert(fight.attackUp());tick(frames)}
  function kick(){assert(fight.attackDown());tick(68);assert(fight.attackUp());tick(12)}
  tick(28);
  const foes=fight.actors.slice(1);
  foes.forEach((e,i)=>{
    const [x,z]=points[i]??[30+i,30];
    Object.assign(e,{x,z,hp:5000,maxHp:5000,anchor:true,ward:false,recover:90,windLeft:0,vx:0,vz:0});
  });
  const nocks=()=>fight.fx.filter(f=>f.kit==='nock').map(f=>f.count);
  return {fight,hero,hits,foes,tick,tap,kick,nocks,release};
}

test('retreating taps still aim and a charge never pulls the archer forward',()=>{
  const {hero,fight,tap,tick,foes}=arena();
  fight.move(0,-1);tap(24);
  assert(hero.z<0&&foes[0].hp<5000);
  fight.move(0,0);tick(30);
  for(const points of [[],[[0,4.3]],[[0,1.6]]]){
    const f=arena({points});
    f.kick();
    assert.deepEqual([f.hero.x,f.hero.z],[0,0]);
    assert.equal(f.hits.length,points[0]?.[1]===1.6?1:0);
    assert(!f.fight.fx.some(effect=>effect.shot));
  }
});

test('old wind awakening saves become stationary wind kicks and show the new card',()=>{
  for(const rank of [1,2,3]){
    const f=arena({points:[[0,1.7],[0,6]],stats:{artTraining:{'aug:dash-charge':rank,'aug:blast-charge':1}}});
    f.kick();f.tick(40);
    assert.deepEqual([f.hero.x,f.hero.z],[0,0]);
    assert.equal(f.foes[1].hp,5000);
    assert.equal(heldAugments(f.hero).find(a=>a.id==='dash-charge').name,'깃바람 모아치기');
  }
  assert.equal(augmentCard({weapon:'bow'},findAugment('dash-charge')).name,'깃바람 모아치기');
  assert.equal(augmentCard({weapon:'sword'},findAugment('dash-charge')).name,'돌격 모아치기');
});

test('a third hit pierces, hastens the next volley and then expires',()=>{
  const {fight,hits,foes,tick,tap,nocks,release}=arena({points:[[0,4],[0,7]]});
  tap();assert.deepEqual(nocks(),[1]);
  tap();assert.deepEqual(nocks(),[2]);assert.equal(foes[1].hp,5000);
  tap(27);assert.deepEqual(nocks(),[1]);
  assert(hits[2].damage>=hits[0].damage*1.5);
  assert(foes[1].hp<5000);
  assert.match(fight.hud().linkHint,/속사/);
  tap(2);tap(30);
  assert(release[4]-release[3]<.23);
  tick(200);assert.deepEqual(nocks(),[]);
  tap();assert.deepEqual(nocks(),[1]);
});

test('only evolved third hits produce two crossing, non-recursive arrows',()=>{
  for(const evolved of [false,true]){
    const {fight,tap,tick,hits,nocks}=arena({stats:{evolved}});
    tap();tap();tap(27);
    const shots=fight.fx.filter(f=>f.shot&&f.technique==='white-stone');
    assert.equal(shots.length,evolved?2:0);
    if(evolved)assert(shots[0].angle*shots[1].angle<0);
    tick(40);
    assert.deepEqual(nocks(),[]);
    assert.equal(hits.length,evolved?5:3);
  }
});

test('a kick primes the next tap and wards prevent priming',()=>{
  for(const blocked of [false,true]){
    const {kick,foes,tap,tick,hits,nocks}=arena({points:[[0,2]]});
    foes[0].ward=blocked;kick();
    assert.deepEqual(nocks(),blocked?[]:[2]);
    tick(24);tap();
    assert.deepEqual(nocks(),blocked?[1]:[]);
    assert.equal(hits.length,blocked?1:2);
  }
});

test('wing follow-through is spent once, and a charged kick cannot shoot wing arrows',()=>{
  const {fight,tick,tap,kick}=arena({rank:4,points:[[0,3]]});
  assert(fight.useSkill(1));tick(34);
  tap(5);
  assert.equal(fight.fx.filter(f=>f.shot&&f.followUp).length,1);
  tick(46);tap(5);
  assert.equal(fight.fx.filter(f=>f.shot&&f.followUp).length,0);
  tick(33);kick();
  assert(!fight.fx.some(f=>f.shot));
});

test('scatter gains a follow-up pair, rain primes trapped enemies, marks guide a long shot',()=>{
  for(const rank of [1,2]){
    const {fight,tick}=arena({rank});
    assert(fight.useSkill(0));tick(20);
    assert.equal(fight.fx.filter(f=>f.shot&&f.followUp).length,rank===1?0:2);
  }
  const a=arena({rank:1,first:'arrow-rain',second:'snare',points:[[0,1.3]]});
  assert(a.fight.useSkill(1));a.tick(37);
  assert(a.foes[0].kitRootUntil>a.fight.elapsed);assert.deepEqual(a.nocks(),[1]);
  assert(a.fight.useSkill(0));a.tick(30);
  assert.deepEqual(a.nocks(),[2]);
  const b=arena({rank:2,first:'sky-piercer',second:'hunter-mark',points:[[2.6,0],[0,9]]});
  b.foes[1].maxHp=8000;
  assert(b.fight.useSkill(1));b.tick(25);
  assert.equal(b.hero.utility.target,b.foes[1]);assert.deepEqual(b.nocks(),[2]);
  assert(b.fight.useSkill(0));b.tick(54);
  const prior=b.fight.hud().skillCooldowns[0];
  assert(b.foes[1].hp<5000);
  b.tap(36);assert(b.fight.hud().skillCooldowns[0]<prior-1.5);
});

test('advanced archery cards change follow-up actions',()=>{
  const fan=arena({rank:3});
  assert(fan.fight.useSkill(0));fan.tick(53);fan.tap(11);
  assert(fan.fight.fx.some(f=>f.shot&&f.followUp));
  const hunt=arena({rank:3,second:'hunter-mark',points:[[0,4],[2.5,4]]});
  assert(hunt.fight.useSkill(1));hunt.tick(30);hunt.tap(38);
  assert(hunt.foes[1].hp<5000,'the marked target sends a ricochet sideways');
  assert.deepEqual(hunt.nocks(),[1]);
  const sniper=arena({rank:3,first:'sky-piercer',points:[[0,4],[2.7,4]]});
  sniper.foes[0].hp=45;
  assert(sniper.fight.useSkill(0));sniper.tick(50);
  assert.equal(sniper.foes[0].hp,0);assert(sniper.foes[1].hp<5000);
  const storm=arena({rank:4,first:'arrow-rain'});
  assert(storm.fight.useSkill(0));storm.tick(31);storm.tap();storm.tap(19);
  assert(storm.fight.fx.some(f=>f.type==='arrowfall'&&f.radius===1.55));
  storm.tick(80);assert(storm.foes[0].kitRootUntil>storm.fight.elapsed);
});

test('a wall blocks kicks, trap triggers and rain',()=>{
  const f=arena({rank:4,first:'arrow-rain',second:'snare',points:[[0,1.6]],canWalk:(_x,z)=>z<.85||z>1.25});
  f.kick();f.tick(26);
  assert(f.fight.useSkill(1));f.tick(40);
  assert(f.fight.useSkill(0));f.tick(220);
  assert.equal(f.foes[0].hp,5000);
  assert.equal(f.foes[0].kitRootUntil,undefined);
  assert.equal(f.foes[0].kitSlowUntil,undefined);
});

test('new visuals submit visible finite geometry',()=>{
  const batch=new SpriteBatch();
  for(const kit of ['nock','wingbeat','stringLight']){
    batch.reset();
    drawSkillFx(batch,{kit,x:0,z:0,angle:1.35,radius:1,color:'#9ce8e5',progress:.32,count:2,
      type:kit==='nock'?undefined:'kit'},.9);
    assert(batch.n>0);
    for(let i=0;i<batch.n*24;i++)if(i%6!==5)assert(Number.isFinite(batch.data[i]));
  }
});
