// node tests/stones56.mjs
// 열두 기초석: collecting, seats from worn gear, four gates and old records.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createFight} from '../fight.js';
import {gearStats,rollFieldGear,claimFieldGear,equipItem,compareGear,settleStones,inventoryItems} from '../equipment.js';
import {newGame,normalizeState} from '../journey.js';
import {arrangeStones,cityGates,foundationStones,gainStone,gateSides,gearSeats,litStones,normalizeFoundation,openGates,
  placeStone,roomStone,seatCount,stoneCount,stoneRank,stoneText,wholeStone} from '../foundation.js';

const seeded=n=>{let v=n>>>0;return ()=>((v=(Math.imul(v,1664525)+1013904223)>>>0)/4294967296)};
{ // Twelve stones in the order of the wall, three to a side.
  assert.deepEqual(foundationStones.map(s=>s.name),['벽옥','남보석','옥수','녹보석','홍마노','홍보석','황옥','녹옥','담황옥','비취옥','청옥','자정']);
  for(const side of gateSides)assert.equal(foundationStones.filter(s=>s.side===side).length,3);
  for(const s of foundationStones){assert.equal(s.values.length,3);assert(s.values[0]<s.values[1]&&s.values[1]<s.values[2]);assert(s.format(s.values[0]))}
  for(const gate of Object.values(cityGates))assert(gate.effect&&gate.verse&&/계 21:\d+/.test(gate.ref));
}
{ // Finding: new colours first, growth in three steps, then 정금.
  const s=newGame('sword'),random=seeded(4);let finds=0,dust=0;
  while(foundationStones.some(x=>stoneCount(s,x.id)<wholeStone)){const got=gainStone(s,random);finds++;assert(!got.dust,'no waste before the wall is whole');assert(stoneText(got).includes(got.name));assert(finds<200)}
  assert.equal(finds,108);
  dust=s.run.goldDust||0;assert(gainStone(s,random).dust>0);assert(s.run.goldDust>dust);
  const room={kind:'boss'};assert(roomStone(s,room,random));assert.equal(roomStone(s,room,random),null,'one room pays once');
  assert.equal(roomStone(s,{kind:'normal'},()=>0),null);assert.equal(roomStone(s,{kind:'elite'},()=>.99),null);
}
{ // Seats follow worn gear. Swapping gear dims stones but never loses them.
  const s=newGame('sword'),random=seeded(9);
  assert.equal(gearStats(s).seats,0);
  s.foundation={stones:{jasper:9,sapphire:9,chalcedony:9,chrysoprase:3},set:['jasper','sapphire','chalcedony','chrysoprase']};
  const bare=gearStats(s);assert.equal(bare.gates,null);assert.equal(bare.critChance,0);
  const helm=claimFieldGear(s,rollFieldGear(s,random,{quality:'legend',slot:'helm'})),boots=claimFieldGear(s,rollFieldGear(s,random,{quality:'legend',slot:'boots'}));
  assert.equal(gearSeats(helm),2);
  equipItem(s,helm.id);assert.equal(gearStats(s).seats,2);assert.equal(gearStats(s).gates,null);
  const change=compareGear(s,boots);assert(change.some(c=>c.key==='seats'&&c.up)&&change.some(c=>c.key==='gate-east'&&c.up),'a comparison names the opening gate');
  const before=s.run.maxHp-gearStats(s).maxHpBonus;
  equipItem(s,boots.id);const full=gearStats(s);
  assert.equal(full.seats,4);assert.deepEqual(full.gates,{east:true});
  assert.equal(s.run.maxHp-full.maxHpBonus,before,'life from 비취옥 is settled with the gear');
  equipItem(s,helm.id);assert.equal(gearStats(s).gates,null);assert.equal(s.foundation.set.length,4);
  equipItem(s,helm.id);assert.deepEqual(gearStats(s).gates,{east:true});
  assert(placeStone(s,'chrysoprase',4));settleStones(s);assert.equal(s.run.maxHp-gearStats(s).maxHpBonus,before);
  assert(inventoryItems(s).every(item=>item.seats===2));
  assert(seatCount(Array(6).fill({rar:'origin'}))===12&&seatCount([{rar:'common'}])===0);
}
{ // Placing is a choice with limits; arranging completes whole gates first.
  const s=newGame('bow');s.foundation={stones:{jasper:1,sapphire:1,chalcedony:1,emerald:9,beryl:9,topaz:3},set:[]};
  assert.equal(placeStone(s,'amethyst',5),false);assert.equal(placeStone(s,'jasper',0),false);
  assert(placeStone(s,'emerald',1));assert.equal(placeStone(s,'beryl',1),false);
  assert.deepEqual(arrangeStones(s,4,['east','north','south','west']).slice(0,3),['jasper','sapphire','chalcedony']);
  assert.deepEqual(openGates(s,4),{east:true});assert.equal(openGates(s,2),null);
  assert.equal(litStones(s,4).length,4);assert.equal(stoneRank(s,'topaz'),2);
  s.foundation={stones:Object.fromEntries(foundationStones.map(x=>[x.id,1])),set:foundationStones.map(x=>x.id)};
  assert(openGates(s,12).city);assert(!openGates(s,11)?.city);
}
{ // Records.
  const s=newGame('sword');delete s.foundation;
  assert.deepEqual(normalizeState(JSON.parse(JSON.stringify(s))).foundation,{stones:{},set:[]});
  for(const bad of [null,3,[],{stones:{jasper:999,none:4,beryl:-2,topaz:'x'},set:['jasper','jasper','none','topaz',null]}]){
    const t={run:{},foundation:bad};normalizeFoundation(t);
    assert(Object.values(t.foundation.stones).every(n=>n>0&&n<=wholeStone));assert(t.foundation.set.every(id=>t.foundation.stones[id]));
  }
}
// Combat ---------------------------------------------------------------------
function fight(gates,{weapon='greatsword',hp=100,crit=0,foes=1}={}){
  const hero={x:0,z:0,hp,maxHp:100,weapon,secret:'fourth-bell',gates,critChance:crit,mana:60};
  const room={canWalk:()=>true,practiceDrill:foes===1,hazards:[]},hits=[],texts=new Set(),links=new Set();
  const sim=createFight({hero,room,kind:'normal',onHit:h=>hits.push(h)});
  const tick=n=>{for(let i=0;i<n;i++){sim.update(1/60);for(const f of sim.fx){if(f.text)texts.add(f.text);if(f.type==='shock'&&f.color==='#fff0b0')links.add(f)}}};
  tick(30);
  sim.actors.slice(1).filter(a=>a.role!=='familiar').forEach((foe,i)=>Object.assign(foe,{hp:1e6,maxHp:1e6,x:i<foes?i*.6:60+i,z:1.75,anchor:true,kitStunUntil:1e9}));
  return {hero,sim,room,hits,texts,links,tick,press(n,rest=60){sim.attackDown();tick(n);sim.attackUp();tick(rest)}};
}
const sum=f=>f.hits.reduce((n,h)=>n+h.damage,0);
{
  const act=(gates,options,run)=>{const f=fight(gates,options);run(f);return f};
  const heavy=f=>f.press(130,70),cast=f=>{f.sim.useSkill(0);f.tick(80)},cut=f=>f.press(3,50);
  assert.deepEqual(act(undefined,{},heavy).hits.map(h=>h.damage),act(null,{},heavy).hits.map(h=>h.damage));
  assert(sum(act({south:true},{},heavy))>sum(act(null,{},heavy)));
  assert(sum(act({north:true},{},cast))>sum(act(null,{},cast)));
  const dawn=act({east:true},{crit:1,foes:3,weapon:'sword'},cut);
  assert.equal(dawn.links.size,2,'light leaps to two other foes');
  assert(act({east:true},{crit:1,weapon:'sword'},cut).links.size===1);
  assert.equal(act({east:true},{crit:0,weapon:'sword'},cut).links.size,0);
  const west=fight({west:true},{hp:42});west.room.hazards=[{x:0,z:0,type:'thorns',r:2}];
  for(let i=0;i<240&&![...west.texts].some(t=>t.startsWith('닫히지 않는 문'));i++)west.tick(1);
  assert([...west.texts].some(t=>t.startsWith('닫히지 않는 문'))&&west.hero.hp>42);
}
const page=readFileSync(new URL('../index.source.html',import.meta.url),'utf8');
assert(page.includes('href="foundation.css"')&&page.includes('id="ico-gem"'));
console.log('기초석: 12 stones, seats, four gates, records and combat verified');
