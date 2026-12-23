// node tests/talents59.mjs
// Rooms pay talents at once, the stall keeps what it sold through death, and the road answers.
import assert from 'node:assert/strict';
import * as journey from '../journey.js';
import {buyTalent,normalizeTalentShop,payRoom,roomTalents,settleTalents,talentGoods,talentOffers,talentProvisions,talentRankOf,talentStats} from '../talents.js';
import {gleanFoe,normalizeGleaning,sheafSize} from '../gleaning.js';
const fight=(s,kind)=>{const run=s.run,room=run.map.rooms.find(q=>!q.cleared&&(kind?q.kind===kind:q.kind==='normal'));run.map.current=room.id;run.phase='combat';return room};
const s=journey.newGame();assert.equal(s.talents,0);
assert(journey.startChurch(s,'ephesus',()=>.42));
let room=fight(s),paid=0;
for(let n=1;n<=5;n++){room=fight(s,n<5?undefined:undefined)||room;const before=s.talents;assert(journey.clearRoom(s,s.run.hp));assert(s.talents>before,'every room pays');assert.equal(room.talents.won,s.talents-before);if(n===5)assert(room.talents.bonus>0,'the fifth room pays more');paid=s.talents;if(s.run.gracePending)s.run.gracePending=0}
assert.equal(s.run.roomTalents,paid);
// Going back into a cleared room pays nothing twice.
s.run.phase='combat';journey.clearRoom(s,s.run.hp);assert.equal(s.talents,paid);
s.run.phase='combat';journey.die(s);
assert(s.talents>=paid&&s.run.earnedTalents>=paid);
// Buying where the pilgrim fell; it survives the new journey and a reload.
s.talents=2000;
const blessed=JSON.stringify([s.promises,s.blessingMisses]);
const hp=s.run.maxHp,fresh=(()=>{const o=structuredClone(s);journey.newRun(o);return o.run.maxHp})();
for(const g of talentGoods)for(let i=0;i<g.prices.length;i++){const had=s.talents;assert(buyTalent(s,g.id),g.id);assert.equal(had-s.talents,g.prices[i])}
assert(!buyTalent(s,'rock'));
assert.equal(JSON.stringify([s.promises,s.blessingMisses]),blessed,'blessings are not for sale');
assert.equal(s.run.maxHp,hp+40);
assert(journey.newRun(s));
assert.equal(s.run.maxHp,fresh+40);assert.equal(s.run.hp,s.run.maxHp);
assert.equal(settleTalents(s),0,'counted once');
const saved=journey.normalizeState(JSON.parse(JSON.stringify(s)));
assert.deepEqual(saved.talentShop,s.talentShop);assert.equal(saved.run.maxHp,s.run.maxHp);
const gold=s.run.gold,oil=s.run.potions;
assert(journey.startChurch(s,'smyrna',()=>.3));
assert.equal(s.run.gold,gold+180);assert.equal(s.run.potions,oil+3);assert.match(s.run.departureGift,/골드 180/);
assert.equal(talentProvisions(s),'','provisions come once');
s.run.phase='combat';assert(!buyTalent(s,'rock'));assert(talentOffers(s).every(o=>!o.canBuy),'closed during a fight');
const full=talentStats(s);assert.equal(full.dashes,2);assert(full.revive);s.run.talentRiseUsed=true;assert(!talentStats(s).revive);
// Strength is answered: foes live nearly as much longer and hit nearly as much harder.
assert(full.answer.life>1+(full.damage-1)*.6&&full.answer.damage>1.12);
assert.deepEqual(talentStats({run:{}}),{damage:1,mana:0,dashes:1,revive:false,answer:{life:1,damage:1}});
// Broken or older records.
for(const raw of [undefined,null,[],{rock:99,blade:-1,step:'x',nope:3}]){const o={talentShop:raw,run:{}};normalizeTalentShop(o);assert(talentRankOf(o,'rock')<=5&&!talentRankOf(o,'blade')&&!talentRankOf(o,'nope'))}
const old={talents:3,run:{battleWins:7}};payRoom(old,{kind:'boss'});assert.equal(old.talents,7);assert.equal(roomTalents({run:{battleWins:10}},{kind:'normal'}).bonus,2);
// Gleaning hands: faster, never fractional loss.
const slow=normalizeGleaning({}) ,count=q=>{const run={};normalizeGleaning(run);let n=0;for(let i=0;i<2200;i++)if(gleanFoe(run,{},'normal',0,q))n++;return n};
assert.equal(count(0),2200/sheafSize);assert(Math.abs(count(.48)/count(0)-1.48)<.03);void slow;
console.log('Talents: paid per room, kept through death, answered by foes, blessings untouched.');
