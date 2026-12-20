import assert from 'node:assert/strict';
import {createFight} from '../fight.js';
import {labWeave,labWeaveStats} from '../lab-weave.js';
import {finishers,fusionFor} from '../weave-paths.js';

function make(tag,className='',textContent=''){
  return {tag,className,textContent,attrs:{},children:[],dataset:{},style:{setProperty(){}},
    setAttribute(k,v){this.attrs[k]=v},append(...items){this.children.push(...items)},
    prepend(item){this.children.unshift(item)},replaceChildren(){this.children=[]},
    click(){if(!this.disabled)this.onclick()}};
}
globalThis.document={createElement:make,getElementById(){}};
const walk=el=>[el,...el.children.flatMap(walk)];
function render(state,attackMode='chain'){
  const root=make('div');
  labWeave(state,{root,make,attackMode,changed(){}});
  const button=name=>walk(root).find(n=>n.tag==='button'&&n.textContent===name);
  return {button,press:name=>button(name).click(),preview:()=>walk(root.children[1]).map(n=>n.textContent).join(' ')};
}
const setup={weapon:'sword'};
assert.deepEqual(labWeaveStats(setup),{});
const tab=render(setup);
assert.deepEqual(labWeaveStats(setup),{},'browsing alone cannot enable link trials');
tab.press('무리전');
const crowd=labWeaveStats(setup);
assert.deepEqual(crowd,{labWeave:true,familyCounts:{cantor:1,kindler:1},weave:{trigger:'rhythm',slots:['cantor','kindler']}});
assert.ok(tab.preview().includes(finishers.cantor.name));
assert.ok(tab.preview().includes(fusionFor('cantor','kindler').name));
tab.press('유틸기');
assert.ok(tab.preview().includes(finishers.kindler.name));
tab.press('성가대');
assert.deepEqual(labWeaveStats(setup).weave.slots,['kindler','cantor']);
assert.deepEqual(crowd.weave.slots,['cantor','kindler'],'an existing actor must retain its own recipe');
tab.press('보스전');
assert.deepEqual(labWeaveStats(setup).weave.slots,['warder','scout']);
tab.press('반격');
assert.equal(labWeaveStats(setup).weave.trigger,'evade');
tab.press('집중');
assert.equal(labWeaveStats(setup).weave.trigger,'charge');
const rapid=render(setup,'rapid');
assert.ok(rapid.button('집중').disabled);
assert.equal(labWeaveStats(setup,'rapid').weave.trigger,'rhythm');
assert.ok(rapid.preview().includes('평타 3회 적중'));
assert.equal(labWeaveStats(setup,'draw').weave.trigger,'charge');
rapid.press('연계 켜짐');
assert.deepEqual(labWeaveStats(setup),{});
const mage={weapon:'scales'},magic=render(mage);
magic.press('무리전');
magic.press('주문 O');
magic.press('성문지기');
assert.deepEqual(labWeaveStats(mage).weave.slots,['cantor','kindler','watchman']);
for(const id of ['cantor','kindler'])assert.ok(magic.preview().includes(fusionFor('watchman',id).name));

// Real practice rooms use both training and practiceDrill. Keep this a lab-only opt-in.
function practice(stats,lab=true){
  const hero={x:0,z:0,weapon:'sword',artUnlocks:{first:true,second:true},...stats};
  const room={lab,practiceDrill:true,canWalk:()=>true};
  const sim=createFight({hero,training:true,kind:'normal',room});
  for(let n=0;n<30;n++)sim.update(1/60);
  return sim.hud().weave;
}
assert.equal(practice({familyCounts:{cantor:1}}),null);
assert.equal(practice(crowd,false),null);
assert.deepEqual(practice(crowd).slots.slice(0,2),crowd.weave.slots);
console.log('Laboratory links: opt-in only, both presets, manual swaps, attack modes, three spells and practice isolation passed.');
