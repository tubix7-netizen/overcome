// node tests/keep63.mjs
// Heroic gear and above outlasts a fall; engraving is gone; the road answers.
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {newGame,newRun,die,startChurch,abandonChurch,normalizeState} from '../journey.js';
import * as equipment from '../equipment.js';
import {keptAnswer} from '../church-balance.js';
import {roomRandom} from '../pilgrimage-economy.js';
import {saveFit,wearFit} from '../fits.js';
const {rollFieldGear,claimFieldGear,equipItem,upgradeItem,reforgeGear,inventoryItems,salvageGear,lasting}=equipment;
const random=roomRandom(63,'keep');
const give=(s,quality,slot)=>{const {id}=claimFieldGear(s,rollFieldGear(s,random,{quality,slot}));return s.run.inventory.find(i=>i.id===id)};
const reload=s=>normalizeState(JSON.parse(JSON.stringify(s)));
const grades={common:'belt',rare:'helm',epic:'armor',set:'boots',legend:'weapon'};
for(const ending of ['fall','complete']){
  const s=newGame(),had={};s.run.gold=9999;
  for(const [quality,slot] of Object.entries(grades)){had[quality]=give(s,quality,slot).id;assert(equipItem(s,had[quality]))}
  const spare=give(s,'epic','shield').id;
  assert(upgradeItem(s,had.epic));assert(saveFit(s,0));
  if(ending==='fall'){assert(startChurch(s,'ephesus',()=>.2));die(s)}else s.run.phase='complete';
  const next=reload(s);assert(next);if(ending==='fall')assert(newRun(next));else{next.run.phase='complete';assert(newRun(next))}
  const again=reload(next),run=again.run,ids=run.inventory.map(i=>i.id);
  assert.deepEqual(new Set(ids),new Set([had.epic,had.set,had.legend,spare]),ending);
  assert(!run.equipment.belt&&!run.equipment.helm&&!run.equipment.shield);
  assert.equal(run.equipment.armor,had.epic);assert.equal(run.equipment.weapon,had.legend);
  assert.equal(run.inventory.find(i=>i.id===had.epic).level,1,'forge ranks stay');
  assert.equal(run.hp,run.maxHp);assert.equal(run.gold,0);
  assert(run.fits[0].gear.armor===had.epic&&!run.fits[0].gear.belt);
  equipItem(again,had.epic);assert.equal(wearFit(again,0).missing,0);assert.equal(run.equipment.armor,had.epic);
  const fresh=give(again,'epic','helm');assert(!ids.includes(fresh.id),'new finds never reuse an id');
  const old=inventoryItems(again).find(i=>i.id===spare);
  assert(old.lasting&&old.saleValue<60,'old gear is no purse');
  assert(salvageGear(again,spare),'the pilgrim may still melt it');
}
// Turning back at a church keeps what a fall would have kept, once, and unforged.
{
  const s=newGame();s.run.gold=5000;s.run.goldDust=20;
  const old=give(s,'epic','armor');equipItem(s,old.id);
  assert(startChurch(s,'ephesus',()=>.2));
  const found=give(s,'legend','armor'),rare=give(s,'rare','belt');
  assert(equipItem(s,found.id));assert(upgradeItem(s,found.id));
  const index=found.aff.findIndex(a=>!a.greater&&!a.implicit);assert(reforgeGear(s,found.id,index,random));
  const {maxHp}=s.run.entryLoadout;
  assert(abandonChurch(s));
  const run=reload(s).run,home=run.inventory.find(i=>i.id===found.id);
  assert.equal(run.inventory.length,2);assert(home&&home.level===0&&!run.inventory.some(i=>i.id===rare.id));
  assert.equal(run.gold,5000);assert.equal(run.goldDust,18);assert.equal(run.equipment.armor,old.id);assert.equal(run.maxHp,maxHp);
}
// Old saves: talents come back, a missing ark piece returns, and only once.
{
  const s=newGame();s.talents=5;
  const worn=give(s,'legend','boots');worn.covenant='covenant-1';
  const lost={...JSON.parse(JSON.stringify(give(s,'rare','belt'))),covenant:'covenant-2'};
  s.run.inventory=s.run.inventory.filter(i=>i.id!==lost.id);
  s.covenant=[{key:'covenant-1',item:JSON.parse(JSON.stringify(worn))},{key:'covenant-2',item:lost}];s.covenantSerial=2;
  const next=reload(s);
  assert.equal(next.talents,5+12+4);assert.equal(next.arkReturn,16);assert.equal(next.run.inventory.length,2);
  assert(!next.covenant&&!JSON.stringify(next).includes('covenant-'));
  assert.equal(reload(next).talents,21);
}
// The answer: nothing for this journey's finds, more for more, fading with the road.
{
  const hand=(rar,level,kept=true)=>['weapon','armor','helm','shield','boots','belt'].map(slot=>({slot,rar,level,kept}));
  assert.equal(keptAnswer(hand('legend',5,false),0),null);
  assert.equal(keptAnswer(hand('epic',0),4),null);
  const at=(rar,level,rank)=>keptAnswer(hand(rar,level),rank);
  for(const key of ['life','lordLife','damage','lordDamage']){
    assert(at('epic',1,0)[key]>1.5&&at('legend',5,0)[key]>at('epic',1,0)[key]);
    assert(at('legend',5,0)[key]>at('legend',5,3)[key]&&at('legend',5,7)[key]>1);
  }
}
assert(!Object.keys(equipment).some(k=>/engrav/i.test(k)));
for(const file of readdirSync(new URL('..',import.meta.url)).filter(f=>f.endsWith('.js')&&!f.startsWith('wao-')))
  assert(!/장비 각인하|장비 각인 ·|'장비 각인'|언약궤 각인|장비를 각인/.test(readFileSync(new URL('../'+file,import.meta.url),'utf8')),file);
assert(['epic','set','legend','transcend','origin'].every(rar=>lasting({rar}))&&!lasting({rar:'rare'}));
console.log('Heroic gear outlasts a fall, a finish and a retreat; the ark is closed and paid back; the road answers.');
