// node tests/ladder56.mjs
// 야곱의 사다리: rules, records, landings and every grace and burden in combat.
import assert from 'node:assert/strict';
import {createFight} from '../fight.js';
import {makeWorld} from '../world.js';
import {newGame,normalizeState} from '../journey.js';
import {beginClimb,bethelEvery,burdenOffer,burdens,clearRung,endClimb,graceOffer,graceRanks,graces,headStart,isBethel,ladderFoes,ladderOpen,ladderRecord,ladderStarts,ladderStats,normalizeLadder,rungPlan,takeBurden,takeGrace} from '../ladder.js';
import {ladderSkies,ladderSky,stairHalf} from '../ladder-world.js';

{ // Rungs grow without an end and never step back.
  const last={};
  for(let n=1;n<=60;n++){
    const p=rungPlan(n,7);assert.equal(p.kind==='boss',isBethel(n));
    const force=(1+.115*p.rank)*(1+.15*p.cycle)*p.health;assert(force>=(last[p.kind]||0));last[p.kind]=force;
    assert.deepEqual(p,rungPlan(n,7));
  }
  assert.equal(new Set(Array.from({length:10},(_,i)=>rungPlan((i+1)*bethelEvery).church)).size,10,'ten different keepers');
}
{ // A climb: draft, Bethel, record, rewards, descent.
  const s=newGame('sword');assert(!ladderOpen(s));s.run.clearedChurches=['ephesus'];assert(ladderOpen(s));
  assert.deepEqual(ladderStarts(s),[1]);assert.equal(beginClimb(s,{rung:6}),null);
  const room=JSON.stringify(s.run.map??null),life=s.run.hp,climb=beginClimb(s,{rung:1,seed:42}),gold=s.run.gold||0,water=s.tree.water;
  for(let n=1;n<=12;n++){
    assert.equal(climb.rung,n);const won=clearRung(s,'sword',{life:.5,mana:.2,seconds:20});
    assert.equal(won.rung,n);assert(won.record&&won.gold>0);assert(climb.life>.5&&climb.life<=1);
    assert.equal(clearRung(s,'sword'),null,'one victory pays once');
    if(isBethel(n)){
      assert(won.first&&won.water===2&&won.stones.length===1);assert.equal(climb.mana,1);assert(climb.life>=.9);
      const offer=burdenOffer(climb);assert.equal(offer.length,3);assert.deepEqual(offer,burdenOffer(climb));
      assert(!takeGrace(climb,'edge')&&!takeBurden(climb,'none'));assert(takeBurden(climb,offer[0].id));
    }else{
      const offer=graceOffer(climb);assert.equal(new Set(offer.map(g=>g.id)).size,3);assert.deepEqual(offer,graceOffer(climb));
      assert(!takeGrace(climb,'none'));assert(takeGrace(climb,offer[n%3].id));
    }
  }
  assert.equal(s.tree.water,water+4);assert(s.run.gold>gold);assert.equal(ladderRecord(s),12);assert.equal(s.ladder.bethel,2);
  assert(Object.keys(s.foundation.stones).length>0);assert.equal(s.run.hp,life);assert.equal(JSON.stringify(s.run.map??null),room);
  // The climb survives a reload exactly as it stood.
  const back=normalizeState(JSON.parse(JSON.stringify(s)));assert.deepEqual(back.ladder.climb.graces,climb.graces);assert.equal(back.ladder.climb.rung,13);assert.deepEqual(back.ladder.climb.burdens,climb.burdens);
  assert(endClimb(s)===climb&&s.ladder.climb===null);
  assert.deepEqual(ladderStarts(s),[1,6]);const later=beginClimb(s,{rung:6,seed:5});
  assert.equal(Object.values(later.graces).reduce((a,b)=>a+b,0),headStart(6));
  for(let n=6;n<=10;n++){const won=clearRung(s,'sword');if(isBethel(n))assert(!won.first&&!won.water&&won.dust>0);else takeGrace(later,graceOffer(later)[0].id)}
}
{ // Every offer stays valid when little is left, and bad records are mended.
  const s=newGame('bow');s.run.clearedChurches=['ephesus'];const c=beginClimb(s,{seed:1});
  for(const g of graces)c.graces[g.id]=graceRanks;delete c.graces.edge;c.stage='grace';assert.deepEqual(graceOffer(c).map(g=>g.id),['edge']);
  c.stage='bethel';c.rung=5;c.burdens=burdens.map(b=>b.id);assert(takeBurden(c));assert.equal(c.rung,6);
  for(const bad of [null,5,[],{best:{sword:'x',staff:9},climb:{rung:-1,seed:2}},{climb:{rung:3,seed:1.5}},{climb:{rung:4,seed:9,graces:{edge:99,none:2},burdens:['none','thorn','thorn'],life:7,stage:'?'}}]){
    const t={ladder:bad};normalizeLadder(t);assert(t.ladder.best);
    if(t.ladder.climb){assert.equal(t.ladder.climb.graces.edge,graceRanks);assert.deepEqual(t.ladder.climb.burdens,['thorn']);assert.equal(t.ladder.climb.life,1);assert.equal(t.ladder.climb.stage,'fight')}
  }
}
{ // Landings: every form is open from the spawn to all foes, inside its own edge.
  for(let form=0;form<5;form++)for(const kind of ['normal','elite','boss']){
    const w=makeWorld({kind,church:'smyrna',id:form+1,layoutSeed:form*31+5,neighbors:[],ladder:{rung:form*5+1,form}});
    assert(w.canWalk(w.spawn.x,w.spawn.z,.4));assert(w.enemySpawns.length>=6,w.court.name);
    for(const p of w.enemySpawns)assert(w.isReachable(p.x,p.z));
    assert(!w.canWalk(0,-w.bounds.halfZ-1)&&w.canWalk(0,-w.bounds.halfZ+1.2,.4),'the stair foot is clear');assert(w.air&&w.sky&&w.region==='ladder');
    assert(w.lights.length>=4&&stairHalf>1.5);
  }
  assert.equal(ladderSkies.length,5);assert.equal(ladderSky(1),ladderSkies[0]);assert.equal(ladderSky(99),ladderSkies[4]);
}
// Combat ---------------------------------------------------------------------
function fight({grace={},burden=[],weapon='greatsword',foes=1,at=1.75,hp=100,rung=1}={}){
  const climb={seed:3,rung,graces:grace,burdens:burden,life:1,mana:1},stats=ladderStats(climb,{maxHp:100,attackBonus:0,speedBonus:0,cooldownReduction:0});
  const hero={x:0,z:0,hp,weapon,secret:'fourth-bell',critChance:0,mana:60,...stats};
  const room={canWalk:()=>true,hazards:[],id:1,layoutSeed:3,ladder:ladderFoes(climb)},hits=[],zones=[];
  const sim=createFight({hero,room,kind:'normal',training:true,rank:room.ladder.rank,church:room.ladder.church,onHit:h=>hits.push(h)});
  const tick=n=>{for(let i=0;i<n;i++)sim.update(1/60)};tick(30);
  const list=sim.actors.slice(1).filter(a=>a.role!=='familiar');
  list.forEach((foe,i)=>Object.assign(foe,{hp:1e6,maxHp:1e6,x:i<foes?i*.6:60+i,z:at,anchor:true,kitStunUntil:1e9}));
  return {hero,sim,room,hits,zones,list,tick,press(n,rest=60){sim.attackDown();tick(n);sim.attackUp();tick(rest)},sum:()=>hits.filter(h=>h.who==='enemy').reduce((n,h)=>n+h.damage,0)};
}
{
  const run=(options,act)=>{const f=fight(options);act(f);return f};
  const cut=f=>f.press(3,50),heavy=f=>f.press(130,80),wait=f=>f.tick(600),base=run({},cut).sum();assert(base>0);
  for(const id of ['edge','wrestle'])assert(run({grace:{[id]:3}},cut).sum()>base,id);
  assert(run({grace:{rock:3}},heavy).sum()>run({},heavy).sum()*1.15,'rock');
  assert.equal(run({},wait).sum(),0);
  for(const id of ['fire','host'])assert(run({grace:{[id]:1}},wait).sum()>0,id);
  assert(run({grace:{sling:3},weapon:'bow',at:7},f=>f.press(3,90)).sum()>run({weapon:'bow',at:7},f=>f.press(3,90)).sum(),'sling');
  assert(run({burden:['night']},cut).sum()>base,'night strengthens the first seconds');
  const night=fight({burden:['night']});night.tick(60*46);assert(night.hero.hp<100&&night.hero.hp>0);
  const neck=fight({burden:['neck']});for(let i=0;i<6;i++)cut(neck);const plain=fight();for(let i=0;i<6;i++)cut(plain);assert(neck.sum()>plain.sum()*1.05,'neck');
  const fire=fight({burden:['furnace']});let marked=false;for(let i=0;i<60*7;i++){fire.tick(1);marked||=fire.sim.warnings?.some?.(c=>String(c.warningGroup).startsWith('ladder:'))??true}
  assert(marked);assert(fire.hero.hp<100,'standing still in the furnace hurts');assert(fire.sum()>0,'and burns the foes near it');
  const sealed=fight({burden:['sealed']});assert(sealed.list.every(e=>e.ward));cut(sealed);assert(!sealed.list[0].ward);assert(sealed.list[0].exposedUntil>0);
  assert(fight({burden:['many']}).list.length===fight().list.length+4);
  const dash=fight({burden:['mire'],at:3.4});dash.sim.move(0,1);dash.sim.mobilityDown();dash.sim.mobilityUp();dash.tick(60);assert(dash.sum()>0,'mire');
  const dew=fight({grace:{dew:3}});dew.hero.mana=10;Object.assign(dew.list[0],{hp:1,anchor:false});cut(dew);const dry=fight();dry.hero.mana=10;Object.assign(dry.list[0],{hp:1,anchor:false});cut(dry);assert(dew.hero.mana>dry.hero.mana+3,'dew');
  const many=fight({burden:['many'],foes:2});Object.assign(many.list[0],{hp:1,anchor:false});cut(many);assert(many.list[1].hp<1e6,'the fallen burst among the many');
  const brook=fight({burden:['brook']}),full=fight();brook.hero.mana=full.hero.mana=0;brook.tick(300);full.tick(300);assert(brook.hero.mana<full.hero.mana*.5);
  const thorn=ladderFoes({seed:3,rung:4,burdens:['thorn','chase']}),mild=ladderFoes({seed:3,rung:4,burdens:[]});assert(thorn.damage>mild.damage&&thorn.haste>1);
  const strong=ladderStats({graces:{life:3,fort:3,voice:3,stride:3},burdens:[]},{maxHp:100});assert(strong.maxHp===125&&strong.incomingDamageMultiplier<.9&&strong.cooldownReduction>0&&strong.speedBonus>0);
}
console.log('야곱의 사다리: climb, landings, 12 graces and 9 burdens verified');
