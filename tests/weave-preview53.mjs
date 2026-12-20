import assert from 'node:assert/strict';
import {showInventory,showSkillReference} from '../inventory-menu.js';
import {newGame} from '../journey.js';
import {rollFieldGear,claimFieldGear,equipItem,gearStats} from '../equipment.js';
import {weavePlan} from '../weave.js';
import {finishers,fusionFor} from '../weave-paths.js';
import {skillCost} from '../combat-builds.js';

// Use the live inventory renderer with a small in-memory DOM. Hidden panes
// must never be counted as available choices.
function element(tag){
  return {tag,dataset:{},style:{setProperty(){}},classList:{add(){}},children:[],
    setAttribute(){},closest(){return null},scrollIntoView(){},focus(){},
    get firstChild(){return this.children[0]},
    set textContent(value){this.children=[value]},
    get textContent(){return this.children.map(n=>n.textContent??n).join(' ')},
    append(...parts){
      this.children.push(...parts);
      for(const child of parts)if(typeof child==='object')child.parent=this;
    },
    after(...parts){this.parent.children.splice(this.parent.children.indexOf(this)+1,0,...parts)},
    prepend(...parts){this.children.unshift(...parts)},
    replaceChildren(...parts){this.children=[];this.append(...parts)},
    replaceWith(n){const p=this.parent;p.children[p.children.indexOf(this)]=n;n.parent=p},
    querySelector(selector){return visible(this).find(n=>'.'+n.className===selector)},
    click(){assert.ok(!this.disabled);this.onclick()}
  };
}
globalThis.document={createElement:element,createElementNS:(_,tag)=>element(tag),getElementById(){}};
const root=element('root'),state=newGame(),{run}=state;
const visible=n=>!n||n.hidden||typeof n==='string'?[]:[n,...n.children.flatMap(visible)];
const all=cls=>visible(root).filter(n=>n.className===cls);
const copy=cls=>all(cls).map(n=>n.textContent).join(' ');
function preview(attackMode='chain'){
  showSkillReference(root,state,run,[],{attackMode,openWeave:true,canWeave:false,
    onWeave(){assert.fail('preview changed a saved link')}});
  assert.equal(all('weave-path').length,0);
  all('weave-toggle')[0].click();
  assert.equal(all('weave-effect').length,0);
}
function equip(family,slot){
  const item=rollFieldGear(state,()=>.4,{family,slot,quality:'rare'});
  assert.ok(claimFieldGear(state,item)&&equipItem(state,item.id));
  return item.id;
}

preview();
assert.match(copy('weave-locked'),/첫 전투방.*두 번째 교회/);
assert.match(copy('weave-note'),/숨 고르기/);
assert.ok(copy('weave-path').includes(finishers.basic.description));
run.artUnlocks.first=true;
const families=Object.keys(finishers).filter(id=>id!=='basic');
const ids=families.map((family,i)=>equip(family,['armor','boots','helm','shield','belt','weapon'][i]));
run.weave={trigger:'charge',slots:['scout','watchman','cantor']};
preview('rapid');
assert.equal(all('weave-path').length,1);
assert.match(copy('weave-input'),/평타 3회/);
all('weave-toggle')[0].click();
assert.match(copy('weave-instruction'),/집중 대신 연타/);
assert.equal(run.weave.trigger,'charge');
run.artUnlocks.second=true;
for(const a of families)for(const b of families){
  const saved=run.weave={trigger:'rhythm',slots:[a,b,'auto']};
  preview();
  assert.match(copy('weave-input'),/2단계/);
  assert.equal(all('weave-path').length,a===b?1:2);
  assert.ok(copy('weave-path').includes(finishers[a].description));
  all('weave-slot')[1].click();
  assert.ok(copy('weave-path').includes(finishers[b].description));
  if(a!==b){
    assert.ok(copy('weave-path').includes(fusionFor(b,a).description));
    assert.ok(copy('weave-input').includes('마나 '+skillCost(run,0)));
  }
  assert.deepEqual(saved.slots,[a,b,'auto']);
}

// Three spell slots can spend the same window in two different ways.
run.weapon='scales';
run.spells=['fire','spirit','frost'].map((element,role)=>({element,role}));
run.weave={trigger:'rhythm',slots:['scout','watchman','cantor']};
preview();
assert.equal(all('weave-path').length,3);
assert.match(copy('weave-input'),/주문 L.*주문 O/);
all('weave-toggle')[0].click();
const alternate=all('weave-effect').find(n=>n.dataset.family==='warder');
assert.ok(alternate.textContent.includes(fusionFor('warder','watchman').name));
assert.ok(alternate.textContent.includes(fusionFor('warder','cantor').name));
assert.equal(run.weave.slots[0],'scout');
const scout=ids[families.indexOf('scout')];
showInventory(root,state,{locked:()=>false});
all('kit-cell').find(n=>n.dataset.item===scout).click();
assert.match(copy('weave-change'),/U 마무리.*U＋L 합동기.*U＋O 합동기/);
assert.doesNotMatch(copy('weave-change'),/L＋O 합동기/);
assert.ok(Object.values(run.equipment).includes(scout));
assert.ok(equipItem(state,scout));
const [fallback]=weavePlan({...gearStats(state),weave:run.weave}).slots;
assert.notEqual(fallback,'scout');
preview();
assert.ok(copy('weave-path').includes(finishers[fallback].description));
assert.equal(run.weave.slots[0],'scout');
console.log('Finisher and fusion previews, locks, rapid mode, all family orders, spell pair comparisons and fallback passed.');
