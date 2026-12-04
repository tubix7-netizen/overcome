import assert from 'node:assert/strict';
import {createFight} from '../fight.js';

const arena={canWalk:()=>true,enemySpawns:[]};
const hp=900;
const tick=(fight,frames)=>{for(let i=0;i<frames;i++)fight.update(1/60)};

function setup(weapon,points=[],{kind='normal',room=arena,hero={}}={}){
  const pilgrim={x:0,z:0,weapon,...hero},hits=[];
  const fight=createFight({hero:pilgrim,room,kind,onHit:hit=>hits.push(hit)});
  tick(fight,24);
  const foes=fight.actors.slice(1);
  assert(foes.length>=points.length);
  foes.forEach((foe,i)=>Object.assign(foe,{x:points[i]?.[0]??29+i*2,z:points[i]?.[1]??30,
    hp,maxHp:hp,anchor:true,ward:false,recover:60,windLeft:0,vx:0,vz:0}));
  return {hero:pilgrim,fight,hits,foes:foes.slice(0,points.length)};
}

function release(fight,level){
  const {chargeStrike}=fight.hud();
  if(level&&chargeStrike)assert(fight.restoreAttackCharge({weapon:fight.actors[0].weapon,strike:chargeStrike,progress:0}));
  else assert(fight.attackDown());
  tick(fight,[0,21,45,68][level]);
  assert.equal(fight.hud().charge,level);
  fight.attackUp();
}

function chargeRoom(weapon='sword',stats={}){
  const hero={x:0,z:0,weapon,...stats},cues=[];
  const fight=createFight({hero,room:arena,onCue:cue=>cues.push({...cue,time:fight.elapsed,combo:hero.combo,charge:hero.strikeCharge})});
  return {hero,fight,cues};
}

const attacks=room=>room.cues.filter(cue=>cue.self&&['swing','slash'].includes(cue.kind));
function advanceUntil(fight,condition){
  for(let i=0;i<240;i++){
    if(condition())return;
    tick(fight,1);
  }
  assert.fail('Held sequence did not reach its next beat');
}

function prepareWithTaps(fight){
  const {chargeStrike}=fight.hud();
  for(let i=1;i<chargeStrike;i++){
    assert(fight.attackDown());fight.attackUp();tick(fight,29);
  }
  if(chargeStrike)assert.equal(fight.hud().nextStrike,chargeStrike);
}

for(const [weapon,mounted] of [['sword',false],['greatsword',false],['greatsword',true],['wand',false],['wand',true]]){
  for(const attackSpeed of [0,.60]){
    const room=chargeRoom(weapon,{mountUnlocked:mounted,mountCharge:100,attackSpeed});
    const {hero,fight,cues}=room;
    if(mounted)assert(fight.activateMount());
    const required=weapon==='wand'?2:3;
    assert.equal(fight.hud().chargeStrike,required);
    assert(fight.attackDown());tick(fight,8);
    assert(fight.hud().autoChaining);
    assert.equal(attacks(room).length,0,'holding does not pre-fire inside the tap window');
    assert.equal(fight.hud().charge,0);
    advanceUntil(fight,()=>fight.hud().charging);
    const normal=attacks(room);
    assert.deepEqual(normal.map(cue=>[cue.combo,cue.charge]),required===3?[[1,0],[2,0]]:[[1,0]]);
    if(weapon!=='wand'){
      const tapRoom=chargeRoom(weapon,{mountUnlocked:mounted,mountCharge:100,attackSpeed});
      if(mounted)assert(tapRoom.fight.activateMount());
      advanceUntil(tapRoom.fight,()=>{
        if(attacks(tapRoom).length===2)return true;
        tapRoom.fight.attackDown();tapRoom.fight.attackUp();
        return false;
      });
      const manual=attacks(tapRoom);
      assert(Math.abs((normal[1].time-normal[0].time)-(manual[1].time-manual[0].time))<=1/60+1e-8);
    }
    assert(!cues.some(cue=>cue.kind==='charge'));
    tick(fight,75);
    assert.equal(fight.hud().charge,3);
    assert.equal(fight.hud().nextStrike,required,'a prepared charge holds its combo slot beyond the combo timeout');
    assert.equal(attacks(room).length,required-1,'the last hit waits for release even when fully charged');
    fight.attackUp();fight.attackUp();tick(fight,13);
    assert.equal(hero.combo,required);
    assert.equal(hero.strikeCharge,3);
    assert.equal(fight.hud().nextStrike,1);
    assert.equal(attacks(room).length,required);
  }
}

for(const weapon of ['sword','greatsword','wand']){
  const tap=chargeRoom(weapon);
  assert(tap.fight.attackDown());tick(tap.fight,5);
  assert.equal(attacks(tap).length,0);
  tap.fight.attackUp();tick(tap.fight,90);
  assert.deepEqual(attacks(tap).map(cue=>[cue.combo,cue.charge]),[[1,0]]);

  const released=chargeRoom(weapon);
  assert(released.fight.attackDown());
  advanceUntil(released.fight,()=>released.hero.combo===1);
  assert.equal(attacks(released).length,0);
  released.fight.attackUp();tick(released.fight,90);
  assert.deepEqual(attacks(released).map(cue=>[cue.combo,cue.charge]),[[1,0]],'releasing mid-chain never adds a phantom swing');

  const dash=chargeRoom(weapon);
  assert(dash.fight.attackDown());
  advanceUntil(dash.fight,()=>attacks(dash).length===1);
  dash.fight.move(1,0);dash.fight.mobilityDown();dash.fight.mobilityUp();
  dash.fight.cancelInput();dash.fight.attackUp();tick(dash.fight,90);
  assert.deepEqual(attacks(dash).map(cue=>cue.combo),[1]);
}

{
  const room=chargeRoom('sword'),{fight}=room;
  assert(fight.attackDown());fight.attackUp();tick(fight,5);
  assert(fight.attackDown());fight.attackUp();
  assert(fight.attackDown());
  advanceUntil(fight,()=>fight.hud().charging);
  assert.deepEqual(attacks(room).map(cue=>[cue.combo,cue.charge]),[[1,0],[2,0]],'a queued tap supplies its beat only once');
  tick(fight,68);fight.attackUp();tick(fight,18);
  assert.deepEqual(attacks(room).map(cue=>[cue.combo,cue.charge]),[[1,0],[2,0],[3,3]]);
}

for(const weapon of ['bow','scales']){
  const {fight}=chargeRoom(weapon);
  assert.equal(fight.hud().chargeStrike,0);
  assert(fight.attackDown());tick(fight,68);
  assert.equal(fight.hud().charge,3,'a ranged first attack can charge immediately');
  fight.cancelAttack();
  if(weapon==='scales'){
    assert(fight.attackDown());fight.attackUp();tick(fight,24);
    assert.equal(fight.hud().nextStrike,2);
    assert(fight.attackDown());tick(fight,22);
    assert.equal(fight.hud().charge,1,'a later scales hit can also charge');
  }
}

for(const [weapon,sprint] of [['sword',false],['bow',true],['wand',false]]){
  function travel(held){
    const {hero,fight}=chargeRoom(weapon);
    prepareWithTaps(fight);
    fight.move(0,1);
    if(held)assert(fight.attackDown());
    if(sprint)fight.mobilityDown();
    tick(fight,78);
    if(held)assert.equal(fight.hud().charge,3);
    return hero.z;
  }
  assert.equal(travel(true),travel(false),weapon+' moves at full speed while charging');
}

for(const [weapon,strike] of [['sword',3],['greatsword',3],['wand',2]]){
  const before=chargeRoom(weapon);
  prepareWithTaps(before.fight);
  before.fight.move(1,0);
  assert(before.fight.attackDown());
  tick(before.fight,45);
  assert.equal(before.fight.hud().charge,2);
  const partial=before.hero.charge;
  const carry=before.fight.takeAttackCharge();
  assert.deepEqual(carry,{weapon,strike,progress:partial});
  assert.equal(before.fight.takeAttackCharge(),null);
  assert.equal(before.hero.charge,0);
  const beforeAttacks=before.cues.filter(cue=>['swing','slash'].includes(cue.kind)).length;
  before.fight.attackUp();tick(before.fight,20);
  assert.equal(before.cues.filter(cue=>['swing','slash'].includes(cue.kind)).length,beforeAttacks,
    'leaving a room does not release the old attack');

  const after=chargeRoom(weapon);
  tick(after.fight,19);
  assert(after.fight.restoreAttackCharge(carry));
  assert.equal(after.fight.hud().nextStrike,strike);
  assert.equal(after.hero.charge,partial);
  assert.equal(after.fight.hud().charge,2);
  assert(!after.fight.attackDown(),'a duplicate input cannot restart the transferred hold');
  after.fight.move(0,1);tick(after.fight,34);
  assert(after.hero.z>3);
  assert.equal(after.fight.hud().charge,3);
  assert.deepEqual(after.cues.filter(cue=>cue.kind==='charge').map(cue=>cue.strength),[1],
    'the next tier rings once without replaying the tiers from the previous room');
  assert.equal(after.fight.fx.length,0,'continued holding on arrival does not attack');

  const ready=after.fight.takeAttackCharge(),arrival=chargeRoom(weapon);
  assert.deepEqual(ready,{weapon,strike,progress:1});
  tick(arrival.fight,13);
  assert(arrival.fight.restoreAttackCharge(ready));
  assert.equal(arrival.fight.hud().charge,3);
  arrival.fight.attackUp();arrival.fight.attackUp();tick(arrival.fight,16);
  assert.equal(arrival.cues.filter(cue=>['swing','slash'].includes(cue.kind)).length,1);
  assert.equal(arrival.hero.combo,strike);
  const charged=arrival.fight.fx.find(fx=>fx.weapon===weapon&&fx.charge===3);
  assert(charged);
  if(weapon!=='wand')assert.equal(charged.combo,3);
}

{
  const before=chargeRoom();
  prepareWithTaps(before.fight);
  assert(before.fight.attackDown());
  const fresh=before.fight.takeAttackCharge();
  assert.deepEqual(fresh,{weapon:'sword',strike:3,progress:0},'the start of an eligible hold can also cross a door');
  const next=chargeRoom();
  for(const invalid of [null,undefined,{...fresh,progress:-.1},{...fresh,progress:1.1},{...fresh,progress:NaN},
    {...fresh,strike:1},{...fresh,weapon:'wand'},{...fresh,progress:null}])assert(!next.fight.restoreAttackCharge(invalid));
  assert(next.fight.restoreAttackCharge(fresh));
  assert.equal(next.fight.hud().charge,0);
  next.fight.cancelInput();next.fight.attackUp();tick(next.fight,20);
  assert.equal(next.fight.fx.length,0,'cancelled input cannot make a stray attack after the transition');
}

for(const weapon of ['sword','wand']){
  const before=chargeRoom(weapon);
  assert(before.fight.attackDown());tick(before.fight,4);
  const early=before.fight.takeAttackCharge();
  assert.equal(early.progress,null);
  assert.equal(early.strike,1);
  assert(early.chain.wait>0&&!early.chain.committed);

  const after=chargeRoom(weapon);
  assert(after.fight.restoreAttackCharge(early));
  advanceUntil(after.fight,()=>attacks(after).length===1);
  const enteredAfterStrike=after.fight.takeAttackCharge();
  assert.equal(enteredAfterStrike.strike,2);
  assert(enteredAfterStrike.chain.wait>0&&enteredAfterStrike.chain.committed);
  assert.equal(enteredAfterStrike.progress,null);

  const canceled=chargeRoom(weapon);
  assert(canceled.fight.restoreAttackCharge(enteredAfterStrike));
  canceled.fight.attackUp();tick(canceled.fight,90);
  assert.equal(attacks(canceled).length,0,'release during a fade does not start a pending automatic strike');

  const continued=chargeRoom(weapon);
  assert(continued.fight.restoreAttackCharge(enteredAfterStrike));
  advanceUntil(continued.fight,()=>continued.fight.hud().charging);
  tick(continued.fight,68);continued.fight.attackUp();tick(continued.fight,18);
  assert.deepEqual(attacks(continued).map(cue=>[cue.combo,cue.charge]),weapon==='sword'?[[2,0],[3,3]]:[[2,3]]);
}

{
  const origin=chargeRoom('sword');
  assert(origin.fight.attackDown());
  advanceUntil(origin.fight,()=>attacks(origin).length===2);
  const awaitingThird=origin.fight.takeAttackCharge();
  assert.equal(awaitingThird.strike,3);
  assert.equal(awaitingThird.progress,null);
  assert(awaitingThird.chain.committed);
  const arrival=chargeRoom('sword');
  assert(arrival.fight.restoreAttackCharge(awaitingThird));
  advanceUntil(arrival.fight,()=>arrival.fight.hud().charging);
  assert.equal(attacks(arrival).length,0);
  tick(arrival.fight,68);arrival.fight.attackUp();tick(arrival.fight,18);
  assert.deepEqual(attacks(arrival).map(cue=>[cue.combo,cue.charge]),[[3,3]]);
}

for(const [weapon,damage] of [['sword',41],['greatsword',62]]){
  const {fight,hits,hero}=setup(weapon,[[0,.75]]);
  release(fight,3);tick(fight,24);
  assert.equal(hero.combo,3);
  assert.equal(hits.find(hit=>hit.charged).damage,damage,'the charged third uses its original power without the normal finisher bonus');
}

{
  const {fight,foes}=setup('wand',[[0,1.4],[0,4.1]]);
  release(fight,0);tick(fight,10);
  assert(foes[0].hp<hp);
  assert.equal(foes[1].hp,hp);
  assert.equal(fight.actors.filter(a=>a.ally).length,1);
  assert(fight.fx.some(fx=>fx.type==='wandPulse'));
  assert(!fight.fx.some(fx=>fx.type==='slash'||fx.type==='ring'));
}

for(const level of [2,3]){
  const {fight,foes,hits}=setup('wand',[[0,5.5],[1.7,5.4],[2.65,5.5]]);
  release(fight,level);tick(fight,14);
  const bolt=fight.fx.find(fx=>fx.shot&&fx.weapon==='wand');
  assert.equal(bolt.type,'bolt');assert.equal(bolt.charge,level);
  assert.equal(foes[0].hp,hp,'charged spell must travel before it hits');
  const spirits=fight.actors.filter(actor=>actor.ally);
  assert.equal(spirits.length,2);
  for(const spirit of spirits)spirit.ready=60;
  tick(fight,47);
  assert(foes[0].hp<hp&&foes[1].hp<hp,'the distant impact damages its neighbors');
  assert.equal(foes[2].hp,hp,'the small burst leaves farther targets alone');
  assert.equal(hits.filter(hit=>hit.x===0&&hit.z===5.5).length,1,'the direct target cannot be hit again by its own burst');
  assert(hits.some(hit=>hit.charged&&hit.kind==='weapon'&&hit.chargeLevel===level),
    'a charged spell reports its release tier at impact');
  assert(!fight.fx.some(fx=>fx.type==='slash'||fx.type==='ring'));
}

{
  const room={...arena,canWalk:(_x,z)=>z<=3||z>=3.45};
  const {fight,foes}=setup('wand',[[0,5.5]],{room});
  release(fight,3);tick(fight,14);
  for(const spirit of fight.actors.filter(actor=>actor.ally))spirit.ready=60;
  tick(fight,47);
  assert.equal(foes[0].hp,hp);
  assert(!fight.fx.some(fx=>fx.type==='chargeBurst'),'wall collisions cannot trigger a spell splash through an obstacle');
}

{
  const wand={evolved:true,fruit:{peace:1},artTraining:{'discipline-script':1,'first-light':2,'second-light':1,rune0:5,rune2:1,aurora:1}};
  const {fight}=setup('wand',[],{kind:'safe',hero:wand});
  assert(fight.useSkill(1));tick(fight,28);
  assert(fight.useSkill(0));tick(fight,12);
  assert.equal(fight.actors.filter(a=>a.ally).length,3,'the evolved art summons as before');
  const shots=fight.fx.filter(fx=>fx.shot);
  assert(shots.length>=8&&shots.every(fx=>fx.type==='bolt'),'light, script, fruit and awakening all use wand bolts');
  assert(fight.fx.some(fx=>fx.type==='summonSeal'&&fx.art==='wand'&&fx.spiritCount===3));
  assert(!fight.fx.some(fx=>['slash','bladeWind','crescent'].includes(fx.type)));
}

{
  const {fight}=setup('wand',[],{kind:'safe',hero:{mountUnlocked:true,mountCharge:100,evolved:true}});
  assert(fight.activateMount());
  release(fight,3);tick(fight,13);
  const shots=fight.fx.filter(fx=>fx.shot);
  assert.equal(shots.length,3,'mounted wand keeps its three-bolt charge pattern');
  assert(shots.every(fx=>fx.type==='bolt'&&fx.charge===3));
  assert.equal(fight.actors.filter(a=>a.ally).length,2);
  assert(!fight.fx.some(fx=>['slash','wandPulse','crescent'].includes(fx.type)));
}

for(const level of [0,2,3]){
  const gearOptions=[[{},0],[{familyCounts:{scout:2}},1],[{legendPowers:['reed']},1],
    [{familyCounts:{scout:2},legendPowers:['reed']},2]];
  for(const [hero,bonus] of gearOptions){
    const {fight,foes}=setup('bow',[[0,2.5],[0,4.5],[0,6.6],[0,8.7],[0,10.8]],{hero});
    release(fight,level);tick(fight,65);
    const losses=foes.map(foe=>hp-foe.hp).filter(Boolean);
    assert.equal(losses.length,(level||1)+bonus,'gear pierce adds to the bow charge');
    if(level>=2)assert(losses.slice(1).every((loss,j)=>losses[j]>loss),'extra targets retain charge damage falloff');
  }
}

{
  const {fight,foes}=setup('bow',[[0,2.5],[0,4.5],[0,6.6],[0,8.7],[0,10.8]],
    {hero:{artTraining:{rune0:3},familyCounts:{scout:2}}});
  release(fight,3);tick(fight,65);
  assert(foes.every(foe=>foe.hp<hp),'Needle can still supply a higher pierce count before gear');
}

{
  const room={...arena,surfaces:[{type:'water',x:.8,z:5.6,r:1.40}]};
  const {fight,foes}=setup('scales',[[0,5.5],[1.75,5.9]],{room});
  foes[0].chill=4;
  release(fight,2);tick(fight,39);
  assert.equal(foes[0].chill,0);
  assert(fight.fx.some(fx=>fx.text==='깨뜨림'));
  assert(fight.fx.some(fx=>fx.type==='chargeBurst'&&fx.weapon==='scales'&&fx.charge===2));
  assert(foes[1].hp<hp,'charged scales shot conducts through water even when the bolt misses the neighbor');
}

{
  const lane=[[0,5.5],[1.5,5.5]],shatter={rune1:1,rune3:1};
  function shootScales(level,artTraining,frostStrike=0){
    const {fight,foes,hits}=setup('scales',lane,{hero:{artTraining,frostStrike,critChance:0}});
    foes[0].chill=4;
    release(fight,level);tick(fight,54);
    assert.equal(foes[0].chill,0);
    return {fight,foes,hits};
  }
  const normal=shootScales(2,{}),paired=shootScales(2,shatter),bonus=shootScales(2,shatter,.20);
  assert.equal(paired.foes[0].hp,normal.foes[0].hp,'the rune pair does not replace the lightning reaction');
  assert(paired.fight.fx.some(fx=>fx.text==='깨뜨림'));
  assert(paired.foes[0].stagger>.35,'lightning retains its stagger bonus');
  assert.equal(paired.foes[1].hp,hp,'lightning does not also trigger the rune blast');
  assert.equal(paired.hits.filter(hit=>hit.kind==='weapon').length,1);
  assert(bonus.foes[0].hp<paired.foes[0].hp,'the consuming hit gets the chilled-target damage bonus');
  const basic=shootScales(0,shatter);
  assert(basic.foes[1].hp<hp,'neutral weapon hits still trigger the rune blast');
  assert(!basic.fight.fx.some(fx=>fx.text==='깨뜨림'));
}

for(const weapon of ['sword','greatsword']){
  const {fight,foes}=setup(weapon,[[0,2.15],[1.65,-2.1]],{kind:'boss'});
  release(fight,3);tick(fight,35);
  assert(foes[0].hp<hp||foes[0].heldDamage>0);
  assert.equal(foes[0].poise,weapon==='greatsword'?31:22);
  assert.equal(foes[1].hp<hp,weapon==='sword','the charged sword sweeps across a wider arc');
}

const chargeScripture={scriptureChargeDamage:.12},bossScripture={scriptureBossDamage:.15};
const matchesScale=(actual,base,factor)=>assert(Math.abs(actual-base*factor)<=1.1,`${actual} differs from ${base} × ${factor}`);
function weaponHit(weapon,level,power={},kind='normal',mounted=false){
  const reach=weapon==='wand'&&level<2?1.40:['sword','greatsword'].includes(weapon)?1.85:4.3;
  const hero={attackBonus:125,mountUnlocked:mounted,mountCharge:100,...power};
  const {fight,hits,foes}=setup(weapon,[[0,reach]],{kind,hero});
  if(mounted)assert(fight.activateMount());
  if(kind==='elite'){foes[0].title='지도에 표시되는 정예';foes[0].wrath=true}
  release(fight,level);tick(fight,54);
  return hits.find(hit=>hit.kind==='weapon').damage;
}

for(const weapon of ['sword','greatsword','bow','scales','wand']){
  assert.equal(weaponHit(weapon,0,chargeScripture),weaponHit(weapon,0));
  matchesScale(weaponHit(weapon,3,chargeScripture),weaponHit(weapon,3),1.12);
}
matchesScale(weaponHit('bow',3,chargeScripture,'normal',true),weaponHit('bow',3,{},'normal',true),1.12);
for(const kind of ['normal','elite'])assert.equal(weaponHit('bow',3,bossScripture,kind),weaponHit('bow',3,{},kind));
matchesScale(weaponHit('bow',3,{...chargeScripture,...bossScripture},'boss'),weaponHit('bow',3,{},'boss'),1.12*1.15);

function midbossHit(power){
  const {fight,hits,hero}=setup('bow',[],{kind:'mid',hero:{attackBonus:125,...power}});
  for(let wave=1;wave<3;wave++){
    assert.equal(fight.hud().wave,wave);
    for(const foe of fight.actors)if(!foe.ally&&foe!==hero)foe.hp=0;
    tick(fight,65);
  }
  const warden=fight.actors.find(foe=>foe.boss);
  assert.equal(warden.role,'warden');
  for(const foe of fight.actors)if(foe!==hero)Object.assign(foe,{x:foe===warden?0:28,z:4.3,anchor:true,ward:false});
  release(fight,0);tick(fight,22);
  return hits.find(hit=>hit.kind==='weapon').damage;
}
matchesScale(midbossHit(bossScripture),midbossHit({}),1.15);

function wandImpact(power){
  const {fight,hits}=setup('wand',[[0,5.5],[1.55,5.5]],{hero:{attackBonus:125,...power}});
  release(fight,3);tick(fight,14);
  for(const ally of fight.actors.filter(a=>a.ally))ally.ready=60;
  tick(fight,46);
  return hits.find(hit=>hit.kind==='skill'&&hit.x===1.55).damage;
}
matchesScale(wandImpact(chargeScripture),wandImpact({}),1.12);

function chargedWater(power){
  const room={...arena,surfaces:[{type:'water',x:.8,z:5.6,r:1.40}]};
  const {fight,foes}=setup('scales',[[0,5.5],[1.75,5.9]],{room,hero:power});
  release(fight,2);tick(fight,39);
  return hp-foes[1].hp;
}
assert.equal(chargedWater(chargeScripture),Math.round(7.6*1.12));
assert.equal(chargedWater({}),Math.round(7.6));

function relicEcho(power){
  const {fight,hits}=setup('wand',[[0,1.4],[0,2.52]],{kind:'boss',hero:{items:['echo'],attackBonus:125,...power}});
  release(fight,0);tick(fight,12);
  for(const ally of fight.actors.filter(a=>a.ally))ally.ready=60;
  tick(fight,37);
  const first=hits.filter(hit=>hit.z===1.4).map(hit=>hit.damage);
  const neighbor=hits.filter(hit=>hit.z===2.52).map(hit=>hit.damage);
  assert.equal(first.length,2);assert.equal(neighbor.length,1);
  return {first,neighbor};
}
const ordinaryEcho=relicEcho({}),scriptureEcho=relicEcho(bossScripture);
assert.deepEqual(scriptureEcho.neighbor,ordinaryEcho.neighbor,'boss damage never propagates to a regular foe by echo');
for(let i=0;i<2;i++)matchesScale(scriptureEcho.first[i],ordinaryEcho.first[i],1.15);

console.log('Weapon charge shapes, mounts, bolt impacts, reactions and wand summon visuals passed.');
