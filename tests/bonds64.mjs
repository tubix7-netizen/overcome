// 64차: cards come every second ordinary room, and the ten new bonds act.
import assert from 'node:assert/strict';
import * as M from '../mastery.js';
import {createMasteryPowers} from '../mastery-powers.js';

{ // First ordinary win deals, the second does not; greater fights always do.
  const run={graceSeed:'a',kills:0};M.normalizeMastery(run);
  const dealt=kinds=>kinds.map(k=>{const before=run.mastery.due;M.winLot(run,k);return run.mastery.due-before});
  assert.deepEqual(dealt(['normal','normal','normal','elite','normal','boss','mid','normal']),[1,0,1,1,0,1,1,1]);
  const again=JSON.parse(JSON.stringify(run));M.normalizeMastery(again);assert.equal(again.mastery.wins,run.mastery.wins,'the count survives a save');
}
{ // A plain rank card is worth at least two ranks now.
  let seen=0;
  for(let seed=0;seed<300;seed++){
    const run={graceSeed:'s'+seed,kills:0};M.normalizeMastery(run);M.dealLot(run);
    for(const c of M.lotOptions(run))if(c.kind==='rank'||c.kind==='pair'){seen++;for(const [,n] of c.gives)assert.ok(n>=2,c.id)}
  }
  assert.ok(seen>100);
}
function powers(perks,bonds,extra={}){
  let clock=10;const log=[],hero={x:0,z:0,angle:0,mastery:{ranks:{},perks:Object.fromEntries(perks.map(p=>[p,1])),bonds:Object.fromEntries(bonds.map(b=>[b,true]))}};
  const note=name=>(...a)=>{log.push([name,...a]);return {}};
  const foes=[{x:0,z:3,hp:10},{x:2,z:2,hp:10}];
  const api=createMasteryPowers({hero,enemies:foes,skillReady:[20,20,20],now:()=>clock,active:()=>true,gracePower:()=>100,
    recoverMana:note('mana'),refundDash:note('dash'),nearestFoe:()=>foes[0],ring:note('ring'),flourish:note('flourish'),effect:note('effect'),
    cue:note('cue'),zone:note('zone'),shoot:note('shoot'),cut:note('cut'),later:(t,f)=>f(),techniqueStep:(h,a,d)=>({x:h.x+Math.sin(a)*d,z:h.z+Math.cos(a)*d}),
    impulse:note('impulse'),...extra});
  return {api,log,hero,foes,count:n=>log.filter(l=>l[0]===n).length,pass:t=>{clock+=t}};
}
{ // 세 갈래 바람
  const one=powers(['wave'],[]),three=powers(['wave','storm'],['threefold']);
  for(const f of [one,three])for(let i=0;i<3;i++)f.api.strike(0,0);
  assert.equal(one.count('shoot'),1);assert.equal(three.count('shoot'),3);
}
{ // 덮치는 그림자
  const f=powers(['rush','slip'],['ambush']);
  f.api.dashStart();f.hero.x=2;f.api.dashEnd();
  assert.equal(f.api.haste(),0);assert.equal(f.api.forceCrit('weapon',{}),true);
  assert.ok(Math.abs(f.api.haste()-M.perkValue('rush',1)/10)<1e-9,'ten layers at once');
}
{ // 재가 되는 자리, 함성을 탄 발
  const f=powers(['fell','ember'],['cinderfall']);f.api.kill(f.foes[0],'weapon',{});assert.equal(f.count('zone'),1);
  f.api.kill(f.foes[1],'weapon',{});assert.equal(f.count('zone'),1,'half a second apart');
  const plain=powers(['fell','ember'],[]);plain.api.kill(plain.foes[0],'weapon',{});assert.equal(plain.count('zone'),0);
  const g=powers(['answer','light'],['fleet']);g.api.kill(g.foes[0],'weapon',{level:2});assert.equal(g.count('dash'),1);
}
{ // 사방이 갈라지다, 샘 곁의 숨
  const f=powers(['rift','third'],['quake']);for(let i=0;i<3;i++)f.api.skill(0,false);
  assert.equal(f.count('zone'),1+8);
  const w=powers(['breath','well'],['wellspring']);const before=w.api.chargeScale();
  w.api.skill(0,false);w.api.contact(w.foes[0],'skill',{},false);
  assert.ok(Math.abs(w.api.chargeScale()-before/2)<1e-9);w.pass(3.1);assert.equal(w.api.chargeScale(),before);
}
{ // 꼬리 긴 별, 내려앉는 방패
  const f=powers(['seek','wake'],['comet']);f.api.dashStart();f.hero.x=3;f.api.dashEnd();assert.equal(f.count('shoot'),2);
  const g=powers(['guard','land'],['bulwark']);assert.equal(g.api.incoming(100),100);
  g.api.dashStart();g.hero.x=3;g.api.dashEnd();assert.equal(g.api.incoming(100),100-M.perkValue('guard',1));
  g.pass(2.1);assert.equal(g.api.incoming(100),100);
}
{ // 모여드는 은혜, 벼린 빛
  const f=powers(['haste','burst'],['gathering']);f.api.skill(1,false);
  const pulls=f.log.filter(l=>l[0]==='impulse');assert.ok(pulls.length>0);
  for(const [,e,angle] of pulls)assert.ok(Math.cos(angle-Math.atan2(-e.x,-e.z))>.99,'toward the pilgrim');
  f.pass(4);assert.ok(f.api.haste()>0,'five seconds of haste');f.pass(1.1);assert.equal(f.api.haste(),0);
  const cuts=bonds=>{const g=powers(['gleam','hone'],bonds);g.api.skill(1,false);
    for(let i=0;i<10;i++){g.api.contact(g.foes[0],'weapon',{},true);g.pass(.11)}return g.count('cut')};
  assert.ok(cuts(['whetted'])>=2*cuts([]),'the gleam does not rest');
}
console.log('64차 cards: every second room, doubled ranks and ten new bonds passed');
