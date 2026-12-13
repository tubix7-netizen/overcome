// node tests/gear-displays.mjs
import assert from 'node:assert/strict';
import {newGame} from '../journey.js';
import {roomRandom} from '../pilgrimage-economy.js';
import {gearSlotNames,rollFieldGear,claimFieldGear,inventoryItems,equipItem,engraveItem,compareGear,
  buyOffer,shopOffers,sellItem,workshopOffers,upgradeItem,reforgeGear,salvageGear,imprintGear} from '../equipment.js';
import {showBazaar,showWorkshop} from '../pilgrimage-market.js';

// Exercise the actual counter buttons without canvas rendering or a browser.
class Element {
  children=[];dataset={};style={setProperty(){}};className='';textContent='';
  classList={add:cls=>this.className+=' '+cls,replace(){},toggle(){}};
  setAttribute(name,value){this[name]=value}
  toggleAttribute(name,on){this[name]=on}
  getContext(){return null}
  append(...nodes){this.children.push(...nodes)}
  prepend(...nodes){this.children.unshift(...nodes)}
  replaceChildren(...nodes){this.children=nodes}
  click(){if(!this.disabled)this.onclick()}
  all(cls){return this.children.flatMap(node=>[...node.className.split(' ').includes(cls)?[node]:[],...node.all(cls)])}
  querySelector(selector){return this.all(selector.slice(1))[0]}
  querySelectorAll(selector){return this.children.filter(node=>selector.split(',').includes('.'+node.className))}
  get text(){return this.textContent+this.children.map(node=>node.text).join('')}
}
globalThis.document={createElement:()=>new Element(),getElementById:()=>null};
const random=roomRandom(915,'market');
const state=newGame(),run=state.run;
run.gold=100000;run.goldDust=100;state.talents=50;
const gear=(slot,quality)=>rollFieldGear(state,random,{slot,quality});
const held=id=>inventoryItems(state).find(item=>item.id===id);
const locked=claimFieldGear(state,gear('helm','common'));
assert(engraveItem(state,locked.id));
const room={id:1,kind:'shop',layoutSeed:57};
Object.assign(run,{phase:'map',church:'ephesus',map:{rooms:[room],current:1,seed:88}});
function bazaar(stockView,selection){
  const root=new Element();
  showBazaar(root,{weapon:run.weapon,gold:run.gold,inventory:inventoryItems(state),offers:shopOffers(state),stockView,selection});
  return root;
}
function forge(selected){
  const root=new Element();
  showWorkshop(root,{weapon:run.weapon,items:inventoryItems(state),offers:workshopOffers(state),gold:run.gold,
    dust:run.goldDust,selected,patterns:[],onUpgrade:id=>assert(upgradeItem(state,id))});
  return root;
}
assert(!bazaar('sell',locked.id).all('bazaar-commit').length);
assert(!forge(locked.id).all('workshop-salvage').length);
assert(!sellItem(state,locked.id)&&!salvageGear(state,locked.id));
for(const slot of Object.keys(gearSlotNames)){
  const piece=claimFieldGear(state,gear(slot,'epic'));
  assert.equal(piece.link.progress,0);
  const power=forge(piece.id).all('trade-power')[0];
  assert(power.text.includes(piece.link.effect)&&power.text.includes('0/2'));
}

// Preserve item identity and recompute link progress even on buyback.
const offerItem=gear('weapon','legend');
run.gearVendors['ephesus/1']=[offerItem];
run.artTraining={'aug:frost-charge':3};
const stock=shopOffers(state).find(o=>o.kind==='gear');
const start=run.gold;
assert.equal(stock.item.link.progress,1);
assert(bazaar('stock').all('trade-bond')[0].text.includes('1/2'));
assert(buyOffer(state,stock.id));
assert(!buyOffer(state,stock.id));
assert.equal(run.gold,start-stock.cost);
assert(sellItem(state,stock.id));
run.artTraining['aug:blast-charge']=1;
const returned=shopOffers(state).find(o=>o.kind==='buyback');
assert(returned.item.link.active);
assert(returned.comparison.some(c=>c.key==='gear-link-weapon'&&c.up));
assert(bazaar('buyback').all('trade-bond')[0].text.includes('착용 시 자동 발동'));
assert(buyOffer(state,returned.id));
assert.equal(run.gold,start-stock.cost);
assert(equipItem(state,stock.id));
assert(!sellItem(state,stock.id));
assert(compareGear(state,offerItem,{remove:true}).some(c=>c.key==='gear-link-weapon'&&!c.up));
for(let level=1;level<=5;level++){
  const panel=forge(stock.id);
  assert(panel.all('trade-bond')[0].text.includes('2/2'));
  panel.all('workshop-upgrade')[0].click();
  assert.equal(held(stock.id).level,level);
}
const max=forge(stock.id);
assert.equal(max.all('workshop-upgrade').length,0);
assert.equal(max.all('workshop-affix').filter(node=>node.children.length>1).length,
  offerItem.aff.filter(a=>!a.greater&&!a.implicit).length);
assert(!reforgeGear(state,stock.id,offerItem.aff.findIndex(a=>a.implicit)));
assert(reforgeGear(state,stock.id,0,random));
assert(held(stock.id).link.active);
assert(equipItem(state,stock.id)&&salvageGear(state,stock.id));
const epic=inventoryItems(state).find(i=>i.slot==='weapon');
assert(imprintGear(state,epic.id,offerItem.legend));
assert(held(epic.id).link.active&&!held(epic.id).power.grand);
assert(forge(epic.id).text.includes(held(epic.id).imprintLine));
assert(buyOffer(state,'sealed:helm'));
assert(held(room.lastSealed));
assert(!buyOffer(state,'sealed:helm'));
assert(!JSON.stringify(state).includes('"link":'));

run.weapon='scales';
run.spells=['fire','frost','earth'].map((element,role)=>({element,role}));
const item=gear('boots','common');
item.aff=[{k:'cdr',v:.1}];
assert.equal(compareGear(state,item).filter(c=>c.key.startsWith('cooldown')).length,3);
console.log('Gear previews passed: six slots, shop, buyback, workshop, protected gear, sealed bundle and spell cooldowns.');
