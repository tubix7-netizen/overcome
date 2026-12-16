import assert from 'node:assert/strict';
import {newGame,startChurch,abandonChurch,saveSlot,loadSlot,normalizeState,die,newRun} from '../journey.js';
import {writeProphecy,restoreProphecy} from '../prophecy.js';
import {consumePotion,consumeQuickPotion} from '../growth.js';
import {oilHealing,oilUpgrade,potionDescription} from '../potions.js';
import {prepareInVillage,villageServiceOptions} from '../village-care.js';
import {shopOffers} from '../equipment.js';
import {relics} from '../treasures.js';

const options=run=>villageServiceOptions(run,'supplies',{});
const offer=run=>options(run).find(option=>option.oil);
const attempt=(run,roll,quote=offer(run).id)=>prepareInVillage(run,'supplies',quote,{},()=>{
  assert.ok(Number.isFinite(roll),'a guaranteed or rejected upgrade should not roll');
  return roll;
});
const progress=run=>[run.oilRank,run.oilFailures,run.gold];

// Heal the same amount with starter health, a late build or a different combat HP.
for(const maxHp of [100,400]){
  const state=newGame(),r=state.run;
  Object.assign(r,{hp:maxHp,maxHp,potions:3});
  assert.equal(consumePotion(state),0);
  assert.equal(consumePotion(state,0),0);
  assert.equal(r.potions,3);
  assert.equal(consumeQuickPotion(state,10,true),'heal');
  assert.equal(r.hp,45);
  r.items=['pitcher'];
  assert.match(relics.pitcher[1],/10/);
  assert.equal(consumePotion(state),45);
  assert.equal(consumePotion(state,maxHp-2),2);
  assert.equal(r.hp,maxHp);
  assert.equal(consumePotion(state,1),0);
  assert.equal(r.potions,0);
}

{
  const s=newGame(),r=s.run;
  r.gold=29;
  assert.match(offer(r).reason,/1 골드 부족/);
  assert.equal(attempt(r),'');
  assert.deepEqual(progress(r),[0,0,29]);
  r.gold=30;
  r.vows={fasting:true};
  assert.equal(attempt(r),'');
  assert.equal(consumePotion(s,1),0);
  assert.equal(r.potions,1);
  r.vows={};
  assert.equal(startChurch(s,'ephesus',()=>.1),true);
  assert.equal(attempt(r),'');
  r.phase='combat';
  assert.equal(attempt(r),'');
  assert.deepEqual(progress(r),[0,0,30]);
}

// Check each price, both sides of each roll threshold, stale taps and the cap.
{
  const r=newGame().run;
  r.gold=1000;
  const prices=[30,50,75,105,140],odds=[100,85,70,55,40];
  for(let i=0;i<prices.length;i++){
    const {id,oil,count}=offer(r);
    assert.deepEqual([oil.rank,oil.price,oil.chance,oil.current,oil.next,count],
      [i,prices[i],odds[i],35+10*i,45+10*i,1]);
    if(i){
      const before=r.gold;
      assert.match(attempt(r,odds[i]/100),/강화 실패/);
      assert.equal(attempt(r,undefined,id),'');
      assert.deepEqual(progress(r),[i,1,before-prices[i]]);
      assert.equal(offer(r).oil.chance,odds[i]);
    }
    const fresh=offer(r),before=r.gold;
    assert.match(attempt(r,i?odds[i]/100-.001:undefined),/강화 성공/);
    assert.equal(attempt(r,undefined,fresh.id),'');
    assert.deepEqual(progress(r),[i+1,0,before-prices[i]]);
    assert.equal(r.potions,1);
    assert.equal(oilHealing(r),oil.next);
  }
  const cap=offer(r);
  assert.equal(cap.disabled,true);
  assert.deepEqual([cap.oil.maxed,cap.oil.next,cap.oil.chance,cap.price],[true,null,null,null]);
  assert.equal(attempt(r),'');
  assert.deepEqual(progress(r),[5,0,230]);
}

// An upgrade affects future purchases, the merchant, and an equipped relic.
{
  const s=newGame(),r=s.run;
  Object.assign(r,{gold:44,potions:0,items:['pitcher']});
  assert.deepEqual([oilUpgrade(r).current,oilUpgrade(r).next],[45,55]);
  assert.match(attempt(r),/55 회복/);
  assert.equal(r.potions,0);
  assert.ok(prepareInVillage(r,'supplies','heal',{}));
  assert.equal(r.gold,0);
  assert.equal(r.potions,1);
  const description=potionDescription(r,'heal');
  assert.match(description,/생명 55 회복/);
  assert.equal(options(r).find(o=>o.id==='heal').description,description);
  assert.ok(startChurch(s,'ephesus',()=>.1));
  r.map.current=r.map.rooms.find(room=>room.kind==='shop').id;
  assert.equal(shopOffers(s).find(o=>o.id==='potion').description,description);
  assert.equal(consumePotion(s,5),55);
  assert.equal(r.hp,60);
}

// Retreating normally preserves exactly what the pilgrim had at departure.
{
  const s=newGame(),r=s.run;
  r.gold=150;
  assert.ok(attempt(r));
  assert.match(attempt(r,.99),/실패/);
  assert.ok(startChurch(s,'ephesus',()=>.1));
  r.gold+=60;
  r.items=['pitcher'];
  assert.ok(abandonChurch(s));
  assert.deepEqual(progress(s.run),[1,1,70]);
  assert.equal(oilHealing(s.run),45);
}

// Older saves may still have a village visit during a church journey.
// Keep each attempt together with its payment even after a retreat.
{
  let s=newGame(),r=s.run;
  r.gold=200;
  assert.ok(startChurch(s,'ephesus',()=>.1));
  r.visitingVillage=true;
  r.gold+=100;
  assert.ok(prepareInVillage(r,'supplies','heal',{}));
  assert.ok(attempt(r));
  for(let i=0;i<2;i++)assert.match(attempt(r,.99),/실패/);
  assert.deepEqual(progress(r),[1,2,156]);
  assert.deepEqual(progress(r.entryLoadout),[1,2,70]);
  const snapshot=writeProphecy(s,'두 번 실패',42);
  saveSlot(1,s);
  s=loadSlot(1);r=s.run;
  assert.ok(r.visitingVillage);
  assert.deepEqual(progress(r),[1,2,156]);
  assert.equal(offer(r).oil.guaranteed,true);
  assert.equal(offer(r).oil.chance,100);
  assert.ok(attempt(r));
  assert.deepEqual(progress(r),[2,0,106]);
  assert.ok(restoreProphecy(s,snapshot.id));
  assert.deepEqual(progress(s.run),[1,2,156]);
  assert.ok(abandonChurch(s));
  assert.deepEqual(progress(s.run),[1,2,70]);
  assert.equal(s.run.potions,1);
  assert.ok(attempt(s.run));
  assert.deepEqual(progress(s.run),[2,0,20]);
  assert.ok(startChurch(s,'ephesus',()=>.1));
  die(s);
  assert.ok(newRun(s));
  assert.deepEqual(progress(s.run),[2,0,0]);
  assert.equal(oilHealing(s.run),55);
}
{
  const s=newGame(),r=s.run;
  r.gold=10;
  assert.ok(startChurch(s,'ephesus',()=>.1));
  r.visitingVillage=true;
  r.gold+=50;
  assert.ok(attempt(r));
  assert.equal(r.gold,30);
  assert.ok(abandonChurch(s));
  assert.deepEqual(progress(s.run),[1,0,0]);
}

// Existing ranks stay fully active when migrating a live save. A new
// journey keeps the bottle, without keeping its relics, stock or gold.
for(const outcome of ['defeat','complete']){
  let s=newGame();
  Object.assign(s.run,{oilRank:5,potions:8,items:['pitcher'],gold:71});
  delete s.run.oilInherited;
  s=normalizeState(s);
  assert.equal(oilHealing(s.run),95);
  if(outcome==='complete')s.run.phase=outcome;
  else{
    assert.ok(startChurch(s,'ephesus',()=>.1));
    die(s);
  }
  assert.ok(newRun(s));
  assert.deepEqual(progress(s.run),[5,0,0]);
  assert.equal(s.run.potions,1);
  assert.equal(offer(s.run).oil.active,2);
  assert.equal(offer(s.run).oil.maxed,true);
  assert.match(potionDescription(s.run,'heal'),/55 회복 · 2\/5강/);
  assert.equal(consumePotion(s,1),55);
  for(const [id,expected] of [['ephesus',65],['ephesus',65],['smyrna',75],['pergamum',85],['sardis',85]]){
    s.run.clearedChurches.push(id);
    assert.equal(oilHealing(s.run),expected);
    s=normalizeState(s);
    assert.equal(oilHealing(s.run),expected);
  }
}

// Failure protection survives death. A new upgrade applies immediately,
// even before previously earned ranks have all reactivated.
{
  let s=newGame();
  Object.assign(s.run,{gold:1000,oilRank:4});
  assert.match(attempt(s.run,.9),/실패/);
  assert.match(attempt(s.run,.9),/실패/);
  assert.ok(startChurch(s,'ephesus',()=>.1));
  die(s);
  s=normalizeState(s);
  assert.ok(newRun(s));
  s.run.gold=140;
  const snapshot=writeProphecy(s,'다음 강화 확정',77);
  const quote=offer(s.run).oil;
  assert.deepEqual([quote.rank,quote.active,quote.current,quote.next,quote.chance],[4,2,55,65,100]);
  assert.ok(startChurch(s,'ephesus',()=>.1));
  s.run.visitingVillage=true;
  assert.match(attempt(s.run),/5강 · 생명 65 회복/);
  saveSlot(1,s);s=loadSlot(1);
  assert.equal(oilHealing(s.run),65);
  assert.ok(abandonChurch(s));
  assert.deepEqual(progress(s.run),[5,0,0]);
  assert.equal(oilHealing(s.run),65);
  assert.ok(restoreProphecy(s,snapshot.id));
  assert.deepEqual(progress(s.run),[4,2,140]);
  assert.equal(oilHealing(s.run),55);
  assert.ok(attempt(s.run));
  s.run.clearedChurches.push('ephesus','smyrna');
  assert.equal(oilHealing(s.run),85);
  s.run.phase='complete';
  assert.ok(newRun(s));
  assert.equal(oilHealing(s.run),55);
}

// Saves from before oil upgrades and invalid ranks have safe defaults.
{
  const s=newGame();
  assert.ok(startChurch(s,'ephesus',()=>.1));
  for(const run of [s.run,s.run.entryLoadout]){delete run.oilRank;delete run.oilFailures}
  const loaded=normalizeState(s);
  assert.deepEqual(progress(loaded.run),[0,0,0]);
  assert.deepEqual(progress(loaded.run.entryLoadout),[0,0,0]);
  for(const [rank,misses,normalized] of [[-1,2,[0,0,0]],[99,50,[5,0,0]],[1,9,[1,2,0]],['2',1,[0,0,0]]]){
    Object.assign(s.run,{oilRank:rank,oilFailures:misses});
    assert.deepEqual(progress(normalizeState(s).run),normalized);
  }
}
console.log('Fixed oil healing, upgrades, inheritance, pity, merchant, rollback and saves passed.');
