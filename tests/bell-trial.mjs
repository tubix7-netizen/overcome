// node tests/bell-trial.mjs
import assert from 'node:assert/strict';
import {bellDate,bellCourse,bellRoles,beginBells,bellOffers,pickBell,clearBell,freshBellStage,
  chargeBell,bellRecords,finishBells,bellStats} from '../bell-trial.js';
import {covenantGear} from '../covenant-gear.js';
import {bellReport} from '../bell-menu.js';
import {secretChoices} from '../secrets.js';
import {createFight} from '../fight.js';

const day='2026-12-15';
assert.equal(bellDate(Date.parse(day+'T14:59:59.999Z')),day);
assert.equal(bellDate(Date.parse(day+'T15:00Z')),'2026-12-16');
for(let d=0;d<63;d++){
  const today=bellDate(Date.parse(day)+d*86400000),course=bellCourse(today);
  assert.deepEqual(course,bellCourse(today));
  assert.equal(new Set(course.map(room=>room.church)).size,3);
  assert.equal(course[2].kind,'boss');
  for(const weapon of Object.keys(bellRoles)){
    const [,secret,gear]=bellRoles[weapon];
    assert.equal(covenantGear[gear].shape,weapon);
    assert(secretChoices(weapon).some(choice=>choice.id===secret));
    for(const first of [0,1,2]){
      const run=beginBells(weapon,today);
      assert.deepEqual(bellOffers(run),[]);
      for(const stage of course){
        const state=freshBellStage(stage);
        state.rings=1;state.wounds=stage.limit;
        clearBell(run,state,20,106);
        clearBell(run,state,20,106);
        assert.equal(bellStats(run).hp,151);
        const offers=bellOffers(run);
        if(stage.kind==='boss')assert.equal(offers.length,0);
        else{
          assert.equal(new Set(offers.map(id=>covenantGear[id].slot)).size,3);
          for(const id of offers)assert(!run.trials[covenantGear[id].slot]);
          assert(!pickBell(run,'covenantL1'));
          assert(pickBell(run,offers[first]));
          assert.deepEqual(bellOffers(run),[]);
          assert(!pickBell(run,offers[0]));
        }
      }
      assert.equal(run.clears.length,3);
      assert.equal(Object.keys(run.trials).length,3);
    }
  }
}
const run=beginBells('sword',day),board=bellRecords('{',day);
assert(!finishBells(board,run));
for(const entry of run.route)clearBell(run,{...freshBellStage(entry),rings:1},6.3,180);
assert(finishBells(board,run));assert.deepEqual(board.best.sword,{stars:9,seconds:21});
run.clears[0].seconds=6;assert(finishBells(board,run));
run.clears[0].stars=2;run.clears[0].seconds=1;
assert(!finishBells(board,run));
assert.deepEqual(bellRecords(JSON.stringify(board),day),board);
assert.deepEqual(bellRecords(JSON.stringify(board),'2026-12-16').best,{});
assert.deepEqual(bellRecords('{"date":"2026-12-15","best":{"sword":{"stars":999,"seconds":1}}}',day).best,{});
// A run crossing midnight must leave the next day's board untouched.
const tomorrow=bellRecords(null,'2026-12-16');
assert(!finishBells(tomorrow,run));
assert.deepEqual(tomorrow.best,{});
// A simultaneous knockout never counts as a clear or grants a draft.
const attempt=beginBells('bow',day),firstStage=freshBellStage(attempt.route[0]);
clearBell(attempt,firstStage,13.1,0);
assert.equal(attempt.clears.length,0);
assert.deepEqual(bellOffers(attempt),[]);
clearBell(attempt,firstStage,13.1,151);
assert.equal(attempt.hp,180);
assert.equal(attempt.clears[0].stars,2);
assert(!finishBells(board,attempt));
assert(!board.best.bow);

// Ending a draft is different from entering the next room and dying there.
class Node {
  children=[];textContent='';
  classList={add:cls=>{this.className+=' '+cls}};
  append(...children){this.children.push(...children)}
  setAttribute(){}
  get text(){return this.textContent+this.children.map(child=>child.text).join(' ')}
}
const previousDocument=globalThis.document;
try{
  globalThis.document={createElement:()=>new Node()};
  const churches=Object.fromEntries(attempt.route.map(({church})=>[church,church]));
  const stopped=new Node(),failed=new Node(),best={stars:7,seconds:81};
  bellReport(stopped,attempt,false,false,churches,{stage:firstStage,best});
  assert.doesNotMatch(stopped.text,/도전 실패/);
  assert.equal(stopped.text.match(/미도전/g).length,2);
  assert.match(stopped.text,/오늘 최고 ★ 7\/9 · 81초/);
  const secondStage=freshBellStage(attempt.route[1]);
  secondStage.wounds=4;secondStage.rings=1;
  bellReport(failed,attempt,false,false,churches,{stage:secondStage,elapsed:17.1,best});
  assert.match(failed.text,/도전 실패 18초 · 종 1회 피격 4회/);
  assert.match(failed.text,/보스 미도전/);
  assert.equal(attempt.clears.length,1);
}finally{
  if(previousDocument===undefined)delete globalThis.document;
  else globalThis.document=previousDocument;
}

const state=freshBellStage(run.route[0]);
const direct={who:'enemy',damage:1};
chargeBell(state,direct,1);
chargeBell(state,direct,1);
chargeBell(state,{...direct,passive:true},1.3);
chargeBell(state,{...direct,tick:true},1.6);
assert.equal(state.meter,50);
chargeBell(state,{...direct,charged:true},2);
assert.equal(state.meter,90);
chargeBell(state,{...direct,kind:'skill'},2.3);
assert.equal(state.meter,100);
chargeBell(state,{who:'hero',damage:1},2.4);
assert.equal(state.wounds,1);

const hero={weapon:'sword',x:0,z:0,hp:50,maxHp:180,mana:0};
const room={canWalk:()=>true,bellStage:state,hazards:[]};
const sim=createFight({hero,room,training:true,kind:'normal',onHit:hit=>chargeBell(state,hit,sim.elapsed)});
const tick=n=>{for(let i=0;i<n;i++)sim.update(1/60)};
assert(!sim.ringBell()); // before enemies arrive
tick(32);
const mob=sim.actors[1];
Object.assign(mob,{x:0,z:2,anchor:true,hp:10000,maxHp:10000,kitStunUntil:99});
assert(sim.ringBell());assert.equal(hero.hp,74);assert(hero.mana>=25);assert(mob.hp<10000);
assert.equal(state.meter,0);assert.equal(state.rings,1);
state.meter=100;assert(!sim.ringBell());
tick(301);assert(sim.ringBell());
assert(!createFight({hero:{weapon:'sword',x:0,z:0},room,kind:'normal'}).ringBell());
console.log('Three bells: daily reset, five classes, two drafts, score, cooldown and save isolation passed.');
