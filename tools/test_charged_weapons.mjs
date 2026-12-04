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
  fight.attackDown();
  tick(fight,[0,21,45,68][level]);
  assert.equal(fight.hud().charge,level);
  fight.attackUp();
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

console.log('Weapon charge shapes, mounts, bolt impacts, reactions and wand summon visuals passed.');
