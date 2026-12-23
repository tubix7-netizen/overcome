import assert from 'node:assert/strict';
import {beginBells,bellRoles,bellOffers,pickBell,clearBell,freshBellStage} from '../bell-trial.js';
import {beginSanctuaries,clearSanctuary,sanctuaryOffers,chooseBlessing,recordSanctuaries,
  sanctuaryRecords,sanctuaryStats} from '../sanctuary-run.js';
import {covenantGear} from '../covenant-gear.js';
import {createLabMeter} from '../lab-meter.js';
import {showClassSelection} from '../journey-panels.js';
import {firstGuides,discoverGuide} from '../first-guide.js';

const board={};
for(const [weapon,[,gear]] of Object.entries(bellRoles)){
  assert.equal(covenantGear[gear].slot,'weapon');
  const daily=beginBells(weapon,'2026-12-19');
  assert.equal(daily.trials.weapon,gear);
  assert.ok(!Object.hasOwn(daily,'secret'));
  for(const stage of daily.route){
    clearBell(daily,freshBellStage(stage),10,180);
    const options=bellOffers(daily);
    if(stage.kind==='boss')assert.equal(options.length,0);
    else{
      assert.equal(options.length,3);
      assert.ok(pickBell(daily,options[0]));
      assert.ok(!pickBell(daily,options[1]));
    }
  }
  // Take the left card on every floor, then repeat with the right cards.
  for(const column of [0,1]){
    const run=beginSanctuaries(weapon);
    assert.equal(run.trials.weapon,gear);
    assert.ok(!Object.hasOwn(run,'secret'));
    for(const stage of run.route){
      const stats=sanctuaryStats(run);
      assert.equal(stats.maxHp,run.maxHp);
      assert.ok(clearSanctuary(run,freshBellStage(stage),11,stats));
      const options=sanctuaryOffers(run);
      if(stage.round===6)assert.equal(options.length,0);
      else{
        assert.equal(options.length,2);
        assert.ok(options.every(card=>card.label&&card.effect&&!card.effect.includes('제단')));
        assert.ok(chooseBlessing(run,options[column].id));
        assert.ok(!chooseBlessing(run,options[1-column].id));
      }
    }
    assert.equal(run.maxHp,column?195:232);
    assert.equal(sanctuaryStats(run).attackBonus,column?15:7);
    assert.equal(recordSanctuaries(board,run),column===0);
  }
  const meter=createLabMeter(3,weapon);
  meter.record(2,150,'weapon',false,true);
  meter.record(22,50,'skill',false,false);
  assert.equal(meter.score.total,150);
  assert.ok(meter.done&&!Object.hasOwn(meter.score,'secret'));
}

// Keep earned best times when loading an old result. Ignore its retired choice.
const old=structuredClone(board);
old.bow.secret='bow-polaris';
assert.deepEqual(sanctuaryRecords(JSON.stringify(old)),board);
assert.deepEqual(sanctuaryRecords('{"sword":{"ms":9,"perfect":1,"wounds":0}}'),{});
assert.throws(()=>beginSanctuaries('missing'),RangeError);
assert.equal(discoverGuide({},'mission-lamps'),false);
assert.doesNotMatch(Object.values(firstGuides).flat().join(' '),/비전|영구 강화|불씨 옮기기/);
// The class screen previews an immediate payout, including shared cards.
const labels=[],buttons=[];
globalThis.document={getElementById(){},createElement(tag){
  const element={
    dataset:{},style:{setProperty(){}},classList:{add(){}},
    append(){},replaceChildren(){},setAttribute(){},set textContent(text){labels.push(text)}
  };
  if(tag==='button')buttons.push(element);
  return element;
}};
const options=Object.entries(bellRoles).map(([weapon,[label]])=>({weapon,label}));
let selected;
showClassSelection({append(){}},options,weapon=>{selected=weapon},{talents:7});
const choices=buttons.filter(button=>button.dataset.weapon);
const confirm=buttons.find(button=>button.className.includes('calling-confirm'));
assert.equal(choices.length,4);
assert.equal(confirm.disabled,true);
for(const choice of choices){
  assert.notEqual(choice.dataset.weapon,'sword');
  choice.onclick();
  assert.equal(confirm.disabled,false);
  confirm.onclick();
  assert.equal(selected,choice.dataset.weapon);
}
delete globalThis.document;
assert.match(labels.join(' '),/공통 카드.*초기화.*장비 유지/);
assert.match(labels.join(' '),/즉시 달란트 \+7.*달란트 상점/);
assert.doesNotMatch(labels.join(' '),/교체 카드|공통 카드 유지/);
assert.match(firstGuides.calling[1],/공통 카드.*한 장당 달란트 1개/);
console.log('Four promotions with immediate talent payouts. Five classes passed daily equipment drafts, sanctuary cards and records, and lab meters.');
