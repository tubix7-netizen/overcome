// node tests/mastery62.mjs
// 단련, 날아가는 적, 뛰어들기.
import assert from 'node:assert/strict';
import * as M from '../mastery.js';
import {createFight} from '../fight.js';
import {throwOf,hopHeight} from '../fling.js';
import {newGame} from '../journey.js';
{ // Points come from foes, are never lost and never invented.
  const run={};M.normalizeMastery(run);assert.equal(M.freePoints(run),0);assert(!M.raiseMastery(run,'strike'));
  let kills=0;while(!M.temper(run,{},'normal'))kills++;assert(kills<8,'the first point falls in the first room');
  while(run.mastery.level<M.maxPoints)M.temper(run,{boss:true},'boss');
  assert.equal(M.temper(run,{boss:true},'boss'),0);assert.equal(M.freePoints(run),50);
  for(const {id} of M.masterySkills)for(let i=0;i<12;i++)assert.equal(M.raiseMastery(run,id),i<10);
  assert.equal(M.freePoints(run),0);assert(M.resetMastery(run));assert.equal(M.freePoints(run),50);
  assert(!M.chooseFork(run,'dash',0,'wake'));for(let i=0;i<3;i++)M.raiseMastery(run,'dash');
  assert(!M.chooseFork(run,'dash',0,'land'));assert(M.chooseFork(run,'dash',0,'wake'));assert(M.chooseFork(run,'dash',0,'light'));
  assert.deepEqual(M.masteryBuild(run).perks,{light:true});M.resetMastery(run);assert.equal(M.masteryBuild(run),null);
}
{ // Broken or greedy records are cut back to what was earned.
  const run={mastery:{level:4,xp:999,ranks:{strike:9,dash:9,evil:3},forks:{strike0:'land',dash0:'wake'}}};M.normalizeMastery(run);
  assert.equal(M.spentPoints(run),4);assert.deepEqual(run.mastery.ranks,{strike:4});assert.deepEqual(run.mastery.forks,{dash0:'wake'});
  for(const bad of [null,3,[],{ranks:7,level:'x'}]){const r={mastery:bad};M.normalizeMastery(r);assert.equal(r.mastery.level,0)}
  const old={kills:120};M.normalizeMastery(old);assert(old.mastery.level>5&&old.mastery.level<20);
  const s=newGame();assert.equal(s.promises.length,0);assert.equal(s.run.mastery?.level??0,0);
}
{ // Gear names its tools once and for all, plain gear names none.
  assert.deepEqual(M.gearMastery({id:'a',rar:'common',slot:'helm'}),[]);
  const seen=new Set();
  for(let i=0;i<200;i++){const item={id:'gear-'+i,rar:'origin',slot:'helm'},a=M.gearMastery(item);
    assert.deepEqual(a,M.gearMastery({...item}));assert.equal(a.length,2);assert.notEqual(a[0].id,a[1].id);a.forEach(x=>seen.add(x.id))}
  assert.equal(seen.size,5);
  assert.equal(M.rankOf({mastery:{ranks:{strike:10}}},'strike',{strike:9}),M.gearCap);
}
assert.equal(new Set(M.masterySkills.flatMap(s=>s.tiers.flat().map(p=>p.id))).size,20);
{const c=M.createSweepCount();assert.deepEqual([1,1.1,1.2,1.3,2].map(t=>c.add(t)),[1,2,3,4,1]);assert.deepEqual([1,2,3,4].map(M.sweepBonus),[0,0,2,1])}
// The road answers every point.
for(const n of [5,20,40]){const a=M.masteryAnswer(n,4);assert(a.life>1&&a.damage>1&&a.life<1.5)}

{ // Cards by lot: three different ones, the same after a reload, one kept, never past their caps.
  const run={graceSeed:'lot',rerolls:1};M.normalizeMastery(run);assert.deepEqual(M.lotOptions(run),[]);assert.equal(M.chooseLot(run,'wave'),null);
  M.dealLot(run);const first=M.lotOptions(run);assert.equal(first.length,3);assert.equal(new Set(first.map(c=>c.id)).size,3);
  const again=JSON.parse(JSON.stringify(run));M.normalizeMastery(again);assert.deepEqual(M.lotOptions(again),first);
  assert(M.redrawLot(run));assert(!M.redrawLot(run));assert.notDeepEqual(M.lotOptions(run),first);
  const grades=[0,0,0,0];let sameTool=0;
  for(let j=0;j<400;j++){
    const q={graceSeed:'s'+j};M.normalizeMastery(q);q.mastery.level=3;for(let i=0;i<3;i++)M.raiseMastery(q,'charge');
    M.dealLot(q);const cards=M.lotOptions(q);assert(cards.some(c=>c.grade));cards.forEach(c=>grades[c.grade]++);
    if(cards[0].perk||cards[0].gives[0][0]==='charge')sameTool++;
    assert(M.chooseLot(q,cards[j%3].id));assert(!M.lotDue(q));assert(M.masteryBuild(q));
  }
  assert(grades[0]>grades[2]&&grades[1]>grades[2]&&grades[2]>grades[3]&&grades[3]>0,grades.join());assert.equal(sameTool,400);
  let n=0;while(M.dealLot(run)&&n<200){const c=M.lotOptions(run);assert(c.length);M.chooseLot(run,c[n++%c.length].id)}
  assert(n<60);for(const {id} of M.masterySkills)assert(M.lotRank(run,id)<=6);assert(run.mastery.lots.perks.length<=6);
  M.resetMastery(run);assert(M.lotRank(run,'strike')>0,'cards stay when points are taken back');
}
const dash=1/60;
function stage(extra={},foes=[[0,2]]){
  const hero={weapon:'sword',x:0,z:0,hp:1e4,maxHp:1e4,mana:200,maxMana:200,critChance:0,...extra},hits=[],kills=[];
  const sim=createFight({hero,kind:'normal',rank:4,room:{spawn:{x:0,z:0},canWalk:()=>true},onHit:h=>hits.push(h),onKill:e=>kills.push(e)});
  const tick=(n=1)=>{for(let i=0;i<n;i++)sim.update(dash)};
  tick(90);
  const all=sim.actors.filter(a=>a!==hero&&!a.ally);
  all.forEach((e,i)=>{const p=foes[i];Object.assign(e,{x:p?p[0]:40+i,z:p?p[1]:40,vx:0,vz:0,kitStunUntil:1e4,hp:p?.[2]??1e6,maxHp:1e6})});
  hero.x=hero.z=0;hero.angle=0;
  return {hero,sim,tick,hits,kills,foes:all,tap(){sim.attackDown();sim.attackUp()}};
}
{ // A felled foe leaves the ground, hits the next one, comes down and is gone.
  const f=stage({},[[0,2,1],[0,3.6]]);f.tap();
  let top=0,frames=0;const [a,b]=f.foes,before=b.hp,x=a.z;
  while(!f.kills.length&&frames++<30)f.tick();assert.equal(f.kills.length,1);
  for(let i=0;i<80;i++){f.tick();top=Math.max(top,a.y||0)}
  assert(top>.25,'it flies: '+top);assert(a.z>x+.8);assert(b.hp<before,'and bowls over the next');assert(!f.sim.actors.includes(a));
  assert.equal(f.kills.length,1);
}
{const light=throwOf({weight:.4}),big=throwOf({heavy:true,weight:1});assert(big.speed>light.speed&&big.lift>light.lift);assert(throwOf({heavy:true},3).speed<big.speed);
  assert.equal(hopHeight({},5),0);assert(hopHeight({hopAt:5,hopTop:.4},5.13)>.39)}
{ // Steering at a foe just out of reach closes the gap; standing still does not.
  for(const [steer,hit] of [[1,true],[0,false],[-1,false]]){
    const f=stage({},[[0,5]]);f.sim.move(0,steer);f.tap();f.tick(14);assert.equal(f.hits.some(h=>h.who==='enemy'),hit,'steer '+steer);
  }
}
{ // Every fork can be used by every calling without a stray number.
  for(const weapon of ['sword','greatsword','bow','scales','wand'])for(const side of [0,1]){
    const ranks={},perks={};for(const s of M.masterySkills){ranks[s.id]=12;s.tiers.forEach(t=>perks[t[side].id]=true)}
    const f=stage({weapon,critChance:.5,mastery:{ranks,perks,answer:M.masteryAnswer(60,10)}},[[0,2,60],[.8,2.6],[-.8,2.6]]);
    for(let i=0;i<360;i++){
      if(i%20===0)f.tap();if(i%90===30)f.sim.mobilityDown();if(i%90===34)f.sim.mobilityUp();
      if(i%80===50)f.sim.cast?.(0);if(i%80===70)f.sim.cast?.(1);
      if(i===200)f.sim.attackDown();if(i===290)f.sim.attackUp();
      f.tick();
    }
    f.sim.temper();f.sim.herald('한 번에 셋');f.tick(5);
    assert(Number.isFinite(f.hero.hp)&&Number.isFinite(f.hero.mana)&&Number.isFinite(f.hero.x),weapon);
    assert(f.foes[1].hp<1e6&&f.foes.every(e=>Number.isFinite(e.hp)&&Number.isFinite(e.x)),weapon);
  }
}
{ // Twelve ranks of 평타 hit harder by exactly what the panel says.
  const one=m=>{const f=stage({mastery:m,attackBonus:400,damage:400,attack:400});f.tap();f.tick(16);return f.hits[0].damage};
  assert(Math.abs(one({ranks:{strike:12},perks:{},answer:{life:1,damage:1}})/one(null)-1.3)<.06);
}
console.log('Mastery: points, forks, gear, thrown foes and the leaping cut.');
