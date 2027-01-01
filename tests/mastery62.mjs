// node tests/mastery62.mjs
// 스킬 카드: 오직 제비로 얻는 스킬. 날아가는 적, 뛰어들기.
import assert from 'node:assert/strict';
import * as M from '../mastery.js';
import {createFight} from '../fight.js';
import {throwOf,hopHeight} from '../fling.js';
import {newGame} from '../journey.js';
import {drawTechniques,openingTechniques,learnOpeningTechnique,techniqueChoices} from '../techniques.js';
import {draftSpells} from '../spellbook.js';
import {earnWater,nodeStatus,normalizeTree,pourLot,treeOffers,treeWater,resetTree} from '../tree.js';
const fresh=(more={})=>{const run={graceSeed:'lot',...more};M.normalizeMastery(run);return run};
{ // Nothing is spent by hand: the module has no such door.
  for(const gone of ['raiseMastery','resetMastery','chooseFork','freePoints','openForks'])assert(!(gone in M),gone);
}
{ // Foes fill the bar; a full bar turns one draw to gold.
  const run=fresh();let n=0;while(!M.temper(run,{},'normal'))n++;
  assert(n>40&&n<70);assert(M.lotGolden(run));assert(M.lotDue(run));assert.equal(run.mastery.due,1);assert.equal(run.mastery.xp,0);
  const cards=M.lotOptions(run);assert.equal(cards.length,3);assert(cards.every(c=>c.grade>0)&&cards.some(c=>c.grade>1));
  M.chooseLot(run,cards[0].id);assert(!M.lotGolden(run));
}
{ // Broken or greedy records are cut back.
  const run={mastery:{xp:1e9,ranks:{strike:99,evil:3},perks:{wave:9,land:-1,evil:2},bonds:['firewind','nothing'],burden:50,due:'x',golden:NaN}};M.normalizeMastery(run);
  assert.deepEqual(run.mastery.ranks,{strike:10});assert.deepEqual(run.mastery.perks,{wave:3});assert.deepEqual(run.mastery.bonds,[]);assert.equal(run.mastery.burden,4);assert.equal(run.mastery.due,0);
  for(const bad of [null,3,[],{ranks:7,perks:'x',bonds:{}}]){const r={mastery:bad};M.normalizeMastery(r);assert.equal(M.masteryBuild(r),null)}
  const old={kills:120};M.normalizeMastery(old);assert.equal(old.mastery.due,3);
  assert.equal(newGame().run.mastery?.due??0,0);
}
{ // Three different cards, the same after a reload, one kept.
  const run=fresh({rerolls:1});assert.deepEqual(M.lotOptions(run),[]);assert.equal(M.chooseLot(run,'wave'),null);
  M.dealLot(run);const first=M.lotOptions(run);assert.equal(first.length,3);assert.equal(new Set(first.map(c=>c.id)).size,3);
  const again=JSON.parse(JSON.stringify(run));M.normalizeMastery(again);assert.deepEqual(M.lotOptions(again),first);
  assert.equal(M.chooseLot(run,'not-offered'),null);
  assert(M.redrawLot(run));assert(!M.redrawLot(run));assert.notDeepEqual(M.lotOptions(run),first);
}
{ // Whole journeys: builds differ, nothing passes its cap, pairs bind only when both halves are held.
  const grades=[0,0,0,0],kinds={},builds=new Set();let bonds=0,powers=0,ranks=0;
  for(let j=0;j<300;j++){
    const run=fresh({graceSeed:'road'+j});
    for(let k=0;k<30;k++){
      if(k%3===2)run.mastery.golden=1;
      M.dealLot(run);const cards=M.lotOptions(run);assert.equal(cards.length,3);assert.equal(new Set(cards.map(c=>c.id)).size,3);assert(cards.some(c=>c.grade));
      for(const c of cards){grades[c.grade]++;kinds[c.kind]=(kinds[c.kind]||0)+1;assert(M.cardName(run,c));
        if(c.bond)assert(M.masteryBond(c.bond).pair.every(p=>M.perkLevel(run,p)));
        if(c.perk)assert(!/[{}]|undefined/.test(M.perkWords(c.perk,c.level)))}
      // A pilgrim who reaches for the finest card.
      const best=cards.reduce((a,b)=>b.grade>a.grade?b:a);assert(M.chooseLot(run,best.id));
    }
    assert(Object.values(run.mastery.ranks).every(n=>n<=10)&&Object.values(run.mastery.perks).every(n=>n<=3)&&run.mastery.burden<=4);
    const before=JSON.parse(JSON.stringify(run.mastery));M.normalizeMastery(run);assert.deepEqual(run.mastery,before,'a build survives its save');
    bonds+=run.mastery.bonds.length;powers+=Object.keys(run.mastery.perks).length;ranks+=Object.values(run.mastery.ranks).reduce((a,b)=>a+b,0);
    builds.add(Object.keys(run.mastery.perks).sort().join()+run.mastery.bonds.join());
  }
  console.log('30 cards: powers '+(powers/300).toFixed(1)+', bonds '+(bonds/300).toFixed(1)+', ranks '+(ranks/300).toFixed(1)+', grades '+grades.map(n=>(n/270).toFixed(0)+'%').join(' ')+' '+JSON.stringify(kinds));
  assert(builds.size>290,'roads hardly ever make the same pilgrim');assert(bonds>300&&powers/300>6);
  // Even an endless road runs out of cards without breaking.
  const run=fresh();let n=0;while(M.dealLot(run)&&n<400){const c=M.lotOptions(run);M.chooseLot(run,c[n++%c.length].id)}
  assert(n<200&&n>60,String(n));
  assert(!M.lotDue(run));for(let i=0;i<400;i++)assert.equal(M.temper(run,{boss:1},'boss'),false);assert(!M.lotDue(run)&&!M.lotGolden(run),'an empty deck never opens an empty table');
  run.mastery.due=3;assert(!M.lotDue(run));
}
{ // A mage's word changes its role only by a card.
  const run=fresh({weapon:'scales',spells:[{element:'fire',role:0},{element:'frost',role:1},{element:'wind',role:2}]});let turned=0;
  for(let i=0;i<120;i++){M.dealLot(run);const c=M.lotOptions(run).find(x=>x.kind==='verse');if(c){const was=run.spells[c.slot].role;assert(M.verseChange(run,c));M.chooseLot(run,c.id);assert.notEqual(run.spells[c.slot].role,was);turned++}else M.redrawLot(Object.assign(run,{rerolls:1}))}
  assert(turned>5);
  const mage={weapon:'scales'},drawn=draftSpells(mage);assert.equal(drawn.length,3);assert.deepEqual(drawn.map(s=>s.role).sort(),[0,1,2]);assert.deepEqual(draftSpells(mage).map(s=>s.id),drawn.map(s=>s.id));
}
{ // First arts come by lot too, and every one of them can come.
  const seen=[new Set(),new Set()];
  for(let i=0;i<80;i++)for(const slot of [0,1]){const run={map:{seed:i},church:'ephesus'},d=drawTechniques(run,slot);assert.equal(new Set(d).size,3);assert.deepEqual(d,drawTechniques(run,slot));d.forEach(t=>seen[slot].add(t.id))}
  for(const slot of [0,1])assert.equal(seen[slot].size,techniqueChoices('sword',slot).length);
  const run={weapon:'sword',map:{seed:4},church:'ephesus',artUnlocks:{first:false}},offered=openingTechniques(run).map(t=>t.id),other=techniqueChoices('sword',0).find(t=>!offered.includes(t.id));
  assert.equal(learnOpeningTechnique(run,other.id),false);assert(learnOpeningTechnique(run,offered[0]));
}
{ // 생명나무 grows by lot: three branches, the same after a reload, no other can be watered.
  const s=newGame();normalizeTree(s);assert.deepEqual(treeOffers(s),[]);
  for(const church of ['ephesus','smyrna','pergamum','thyatira','sardis','philadelphia','laodicea'])earnWater(s,church);
  const first=treeOffers(s);assert.equal(first.length,3);
  const again=JSON.parse(JSON.stringify(s));normalizeTree(again);assert.deepEqual(treeOffers(again),first);
  assert.equal(pourLot(s,['edge','well','frame','sword1'].find(id=>!first.includes(id))),false);
  let n=0;while(treeOffers(s).length){const o=treeOffers(s);assert(o.every(id=>nodeStatus(s,id).canPour));assert(pourLot(s,o[n++%o.length]))}
  assert(treeWater(s).left<2);resetTree(s);assert.deepEqual(treeOffers(s),first,'taking the water back does not draw a new lot');
}
{ // Gear names its tools once and for all, plain gear names none.
  assert.deepEqual(M.gearMastery({id:'a',rar:'common',slot:'helm'}),[]);
  const seen=new Set();
  for(let i=0;i<200;i++){const item={id:'gear-'+i,rar:'origin',slot:'helm'},a=M.gearMastery(item);
    assert.deepEqual(a,M.gearMastery({...item}));assert.equal(a.length,2);assert.notEqual(a[0].id,a[1].id);a.forEach(x=>seen.add(x.id))}
  assert.equal(seen.size,5);
  assert.equal(M.rankOf(fresh({mastery:{ranks:{strike:10}}}),'strike',{strike:9}),M.gearCap);
}
{ // Twenty powers, each in exactly two pairs, and no pair twice.
  const ids=M.masterySkills.flatMap(s=>s.perks.map(p=>p.id));assert.equal(new Set(ids).size,20);
  assert.deepEqual(M.masteryBonds.flatMap(b=>b.pair).sort(),[...ids,...ids].sort());
  assert.equal(new Set(M.masteryBonds.map(b=>[...b.pair].sort().join('+'))).size,20);
  assert.equal(new Set(M.masteryBonds.map(b=>b.id)).size,20);
  for(const id of ids)assert.equal(M.twinsOf(id).length,2);
}
{const c=M.createSweepCount();assert.deepEqual([1,1.1,1.2,1.3,2].map(t=>c.add(t)),[1,2,3,4,1]);assert.deepEqual([1,2,3,4].map(M.sweepBonus),[0,0,2,1])}
// The road answers every card.
for(const n of [5,20,40]){const a=M.masteryAnswer(n,4);assert(a.life>1&&a.damage>1&&a.life<1.6)}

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
  assert(top>.25,'it flies: '+top);assert(a.z>x+.8,'travel '+(a.z-x));assert(b.hp<before,'and bowls over the next');assert(!f.sim.actors.includes(a));
  assert.equal(f.kills.length,1);
}
{const light=throwOf({weight:.4}),big=throwOf({heavy:true,weight:1});assert(big.speed>light.speed&&big.lift>light.lift);assert(throwOf({heavy:true},3).speed<big.speed);
  assert.equal(hopHeight({},5),0);assert(hopHeight({hopAt:5,hopTop:.4},5.13)>.39)}
{ // Steering at a foe just out of reach closes the gap; standing still does not.
  for(const [steer,hit] of [[1,true],[0,false],[-1,false]]){
    const f=stage({},[[0,5]]);f.sim.move(0,steer);f.tap();f.tick(14);assert.equal(f.hits.some(h=>h.who==='enemy'),hit,'steer '+steer);
  }
}
{ // Every power and every bond can be used by every calling without a stray number.
  for(const weapon of ['sword','greatsword','bow','scales','wand'])for(const level of [1,3]){
    const ranks={},perks={},bonds={};for(const s of M.masterySkills){ranks[s.id]=12;s.perks.forEach(p=>perks[p.id]=level)}
    for(const b of M.masteryBonds)bonds[b.id]=true;
    const f=stage({weapon,critChance:.5,mastery:{ranks,perks,bonds,burden:level,answer:M.masteryAnswer(60,20)}},[[0,2,60],[.8,2.6],[-.8,2.6]]);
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
console.log('Skill cards: lots, powers, bonds, tree and first arts by lot, thrown foes and the leaping cut.');
