import assert from 'node:assert/strict';
import {showInventory,showSkillReference} from '../inventory-menu.js';
import {newGame} from '../journey.js';
import {rollFieldGear,claimFieldGear,equipItem} from '../equipment.js';
import {weaveEffects,weaveTriggers} from '../weave.js';

// Render the actual codex controls without a browser, including the spell SVGs.
function element(tag){
  return {tag,dataset:{},style:{setProperty(){}},attrs:{},children:[],classList:{add(){}},
    setAttribute(key,value){this.attrs[key]=value},
    get firstChild(){return this.children[0]},
    append(...parts){this.children.push(...parts);for(const part of parts)if(typeof part==='object')part.parent=this},
    after(...parts){this.parent.children.splice(this.parent.children.indexOf(this)+1,0,...parts)},
    replaceWith(node){const p=this.parent;p.children[p.children.indexOf(this)]=node;node.parent=p},
    querySelector(selector){return walk(this).find(node=>'.'+node.className===selector)},
    focus(){},
    prepend(...parts){this.children.unshift(...parts)},
    replaceChildren(...parts){this.children=parts},
    click(){if(!this.disabled)this.onclick()},
    scrollIntoView(){},closest(){return null}
  };
}
globalThis.document={getElementById(){},createElement:element,createElementNS:(_,tag)=>element(tag)};
const state=newGame(),{run}=state,root=element('root');
const walk=node=>[node,...(node.children||[]).flatMap(walk)];
const all=cls=>walk(root).filter(node=>node.className===cls);
const effect=id=>all('weave-effect').find(node=>node.dataset.family===id);
const trigger=id=>all('weave-start').find(node=>node.dataset.trigger===id);
const pressed=node=>node.attrs['aria-pressed']==='true';
const edit=(canWeave=true)=>showSkillReference(root,state,run,[],{
  openWeave:true,canWeave,onWeave(value){assert(canWeave);run.weave=value;return true}
});

edit();
assert.equal(all('build-tab').length,5);
assert.equal(all('weave-start').length,Object.keys(weaveTriggers).length);
assert.equal(all('weave-slot').length,2);
assert.equal(all('weave-effect').length,Object.keys(weaveEffects).length);
assert.ok(pressed(effect('basic')));
assert.ok(effect('watchman').disabled);
function put(family,slot){
  const item=rollFieldGear(state,()=>.35,{family,slot,quality:'rare'});
  assert.ok(claimFieldGear(state,item));
  assert.ok(equipItem(state,item.id));
  return item.id;
}
put('watchman','armor');put('watchman','helm');
const scout=put('scout','boots');
edit();
assert.equal(all('weave-bonus active').length,1);
assert.ok(!effect('scout').disabled);
trigger('charge').click();
effect('scout').click();
all('weave-slot')[1].click();
effect('watchman').click();
assert.deepEqual(run.weave,{trigger:'charge',slots:['scout','watchman','auto']});
edit(false);
all('weave-slot')[1].click();
assert.ok(pressed(effect('watchman')));
assert.ok(effect('scout').disabled&&trigger('evade').disabled&&all('weave-reset')[0].disabled);
assert.ok(equipItem(state,scout));
edit();
assert.ok(pressed(effect('watchman')));
trigger('evade').click();
assert.equal(run.weave.slots[0],'scout'); // temporary fallback must not replace the preference
assert.ok(equipItem(state,scout));
edit();
assert.ok(pressed(effect('scout')));
run.weapon='scales';
run.spells=['fire','spirit','frost'].map((element,role)=>({element,role}));
edit();
assert.equal(all('weave-slot').length,3);
all('weave-slot')[2].click();effect('basic').click();
assert.deepEqual(run.weave,{trigger:'evade',slots:['scout','watchman','basic']});
all('weave-reset')[0].click();
assert.equal(run.weave,null);
assert.ok(pressed(trigger('rhythm')));
let page;
showInventory(root,state,{locked:()=>false,openSkills:view=>page=view});
all('kit-link weave-open')[0].click();
assert.equal(page,'weave');
all('kit-cell').find(node=>node.dataset.item===scout).click();
assert.equal(all('weave-item').length,1);
assert.ok(all('weave-change').some(el=>el.textContent.includes(weaveEffects.scout.name)));
assert.equal(run.equipment.boots,scout); // reading a preview never unequips
console.log('Gear links: campaign and mage slots, pair bonuses, combat lock, fallback and automatic reset passed.');
