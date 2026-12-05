import assert from 'node:assert/strict';
import {createFight} from '../fight.js';
import {drawModel} from '../models.js';
import {drawFxSprites,resetFx} from '../skill-vfx.js';

const life=500;
const restoreAt=[0,.32,.66,1];
const approx=(actual,expected)=>Math.abs(actual-expected)<1e-6;
const enemyPosition=(blade,radius)=>({
  x:blade.x+Math.sin(blade.angle)*radius,
  z:blade.z+Math.cos(blade.angle)*radius
});
const heroBlade=effect=>effect.type==='slash'&&effect.side==='hero'&&effect.blade;
function arena(heroOptions={}){
  const hero={x:0,z:0,angle:0,weapon:'sword',hp:100,maxHp:100,mana:100,maxMana:100,
    artUnlocks:{first:true,second:true},critChance:0,attackBonus:48,...heroOptions};
  const hits=[];
  const fight=createFight({hero,kind:'normal',room:{canWalk:()=>true,enemySpawns:[{x:0,z:6}]},
    onHit:hit=>{if(hit.who==='enemy')hits.push(hit)}});
  const step=count=>{for(let i=0;i<count;i++)fight.update(1/60)};
  function waitFor(find){
    for(let i=0;i<180;i++){
      const found=find();
      if(found)return found;
      step(1);
    }
    assert.fail('Combat fixture timed out');
  }
  step(27);
  const targets=fight.actors.filter(actor=>actor!==hero&&!actor.ally);
  assert(targets.length>=2);
  function hideTargets(){
    targets.forEach((foe,index)=>Object.assign(foe,{x:20+index,z:22,hp:life,maxHp:life,ward:false,
      recover:90,windLeft:0,vx:0,vz:0,hurtRadius:.12,anchor:true,speed:0}));
  }
  hideTargets();
  const [near,far]=targets;
  function ignite(){
    assert(fight.useSkill(1));
    waitFor(()=>fight.hud().utilityTime>0);
    assert.equal(hero.utility.bladeReachScale,1.30);
  }
  let lastSweepId=0;
  function swing(tier=0,{third=false,beforeContact}={}){
    if(tier||third)assert(fight.restoreAttackCharge({weapon:'sword',strike:3,progress:restoreAt[tier]}));
    else assert(fight.attackDown());
    assert.equal(fight.hud().charge,tier);
    assert(fight.attackUp());
    beforeContact?.();
    const blade=waitFor(()=>fight.fx.find(effect=>heroBlade(effect)&&effect.sweepId>lastSweepId));
    lastSweepId=blade.sweepId;
    return blade;
  }
  return {hero,fight,hits,near,far,step,waitFor,ignite,swing,hideTargets};
}

function renderedRadius(blade){
  resetFx();
  const distances=[];
  drawFxSprites({band(outer){distances.push(...outer.map(([x,,z])=>Math.hypot(x-blade.x,z-blade.z)))},
    ribbon(){},axial(){},billboard(){},plane(){},decal(){}},[{...blade,progress:.32}]);
  assert(distances.length,'A live slash must emit a visible ribbon');
  return Math.max(...distances);
}

function modeledBladeLength({hero,fight},edenBlade){
  let length;
  const paint=draw=>draw(),skip=()=>{};
  const methods={illustrated:paint,ink:paint,unink:paint,worldPoint:(x,y,z)=>[x,y,z]};
  const renderer=new Proxy(methods,{get:(available,key)=>available[key]||skip});
  drawModel(renderer,{...hero,role:'hero',detail:'field',edenBlade,captureBlade(_renderer,_actor,guard,tip){
    length=tip-guard;
  }},fight.elapsed);
  assert(length>0,'The character model must render its held blade');
  return length;
}

function strikeAtMidrange({armed=false,tier=0,distance=1.84,third=false}={}){
  const fixture=arena();
  if(armed)fixture.ignite();
  const blade=fixture.swing(tier,{third});
  Object.assign(fixture.near,enemyPosition(blade,distance));
  fixture.step(27);
  return {...fixture,blade,contact:fixture.hits.find(hit=>hit.sweepId===blade.sweepId)};
}

const ordinary=strikeAtMidrange();
assert(ordinary.contact,'An ordinary tap hits its central footprint');
assert.equal(ordinary.contact.kind,'weapon');

const empowered=strikeAtMidrange({armed:true});
assert(empowered.contact);
assert(approx(ordinary.blade.radius,2.5));
assert(approx(empowered.blade.radius,3.25),'Eden extends the actual sword sweep by 30%');
assert.equal(empowered.blade.imbueElement,'fire');
assert(!empowered.blade.imbueFinale);
assert(Math.abs(empowered.contact.damage-ordinary.contact.damage*1.06)<=1,'An active basic hit gains damage along with its increased reach');
assert(empowered.near.scorchedUntil>empowered.fight.elapsed,'The fire blade applies its element on direct basic contact');
assert(approx(renderedRadius(empowered.blade),empowered.blade.radius),
  'The visible blade ribbon and contact sector reach the same world distance');

{
  const fixture=arena();
  fixture.ignite();
  const blade=fixture.swing();
  const inside=blade.radius-.20,outside=blade.radius+.29;
  assert(inside>ordinary.blade.radius+fixture.near.hurtRadius);
  Object.assign(fixture.near,enemyPosition(blade,inside));
  Object.assign(fixture.far,enemyPosition({...blade,angle:blade.angle+.40},outside));
  fixture.step(25);
  assert(fixture.near.hp<life,'The visible longer blade hits beyond the ordinary sword');
  assert.equal(fixture.far.hp,life,'The visible edge does not damage beyond its radius');
  assert(fixture.fight.hud().utilityTime>0,'An ordinary hit leaves the flame blade equipped');
}

{
  const fixture=arena();
  const bladeLength=modeledBladeLength(fixture);
  fixture.ignite();
  assert(approx(modeledBladeLength(fixture),bladeLength*1.30),'The held blade model extends as much as the attack');
  const duration=fixture.fight.hud().utilityTime;
  assert(Math.abs(duration-8)<1/60,'The timer starts with eight seconds after the ignition animation');
  fixture.step(Math.floor((duration-.55)*60));
  const late=fixture.swing();
  assert.equal(late.imbueElement,'fire','A single cast still empowers a cut near the end of its timer');
  assert(approx(late.radius,empowered.blade.radius));
  fixture.step(Math.floor(fixture.fight.hud().utilityTime*60)-2);
  assert(fixture.fight.hud().utilityTime>0,'The late basic cut does not end the timer early');
  fixture.step(4);
  assert.equal(fixture.fight.hud().utilityTime,0,'The utility expires on schedule without a full charge');
  assert.equal(fixture.hero.utility,null);
  assert(approx(modeledBladeLength(fixture),bladeLength));
  const expired=fixture.swing();
  assert(approx(expired.radius,ordinary.blade.radius));
  assert(!expired.imbueElement);
}

const empoweredThird=strikeAtMidrange({armed:true,third:true});
for(const tier of [1,2]){
  const fixture=strikeAtMidrange({armed:true,tier});
  assert.equal(fixture.blade.charge,0,'The shortened charge releases a basic attack');
  assert(approx(fixture.blade.radius,empowered.blade.radius));
  assert(fixture.contact?.kind==='weapon'&&!fixture.contact.charged,'Partial Eden charges use basic-hit rules');
  assert.equal(fixture.contact.chargeLevel,0);
  assert.equal(fixture.contact.damage,empoweredThird.contact.damage,'Compare the same combo beat');
  assert(fixture.fight.hud().utilityTime>0,'Partial Eden charges cannot consume the utility');
}

{
  const fixture=arena({legendPowers:['flint']});
  fixture.ignite();
  for(let beat=1;beat<=5;beat++){
    fixture.swing(beat%2===0?1:2);
    const extras=fixture.fight.fx.filter(effect=>effect.shot&&effect.side==='hero');
    assert.equal(extras.length,beat===5?1:0,'Both partial tiers count toward the five-basic-hit item');
    fixture.step(4);
  }
  assert(fixture.fight.hud().utilityTime>0);
}

{
  const fixture=arena();
  fixture.ignite();
  const strikes=new Map();
  assert(fixture.fight.attackDown());
  fixture.waitFor(()=>{
    for(const blade of fixture.fight.fx.filter(heroBlade))strikes.set(blade.sweepId,blade);
    return fixture.fight.hud().charge===3;
  });
  assert.deepEqual([...strikes.values()].map(blade=>[blade.combo,blade.charge,blade.imbueElement]),
    [[1,0,'fire'],[2,0,'fire']],'Holding really walks through two long basic beats before charging');
  assert(fixture.fight.hud().utilityTime>0);
  assert(fixture.fight.attackUp());
  const finale=fixture.waitFor(()=>fixture.fight.fx.find(effect=>heroBlade(effect)&&effect.imbueFinale));
  assert.equal(finale.combo,3);
  assert.equal(fixture.fight.hud().utilityTime,0);
}

const ordinaryCharge=strikeAtMidrange({tier:3});
const empoweredCharge=strikeAtMidrange({armed:true,tier:3});
assert.equal(empoweredCharge.blade.charge,3);
assert.equal(empoweredCharge.blade.imbueFinale,true);
assert.equal(empoweredCharge.blade.imbueElement,'fire');
assert(approx(empoweredCharge.blade.radius,4.966));
assert(approx(renderedRadius(empoweredCharge.blade),empoweredCharge.blade.radius));
assert(empoweredCharge.contact?.kind==='weapon'&&empoweredCharge.contact.charged);
assert(Math.abs(empoweredCharge.contact.damage-ordinaryCharge.contact.damage*1.96)<=2,
  'The full-charge fire cut is substantially stronger than the same unbuffed charge');

{
  const fixture=arena();
  const bladeLength=modeledBladeLength(fixture);
  fixture.ignite();
  const blade=fixture.swing(3,{beforeContact(){
    assert(fixture.fight.hud().utilityTime>0,'Releasing the button does not consume before the actual cut');
  }});
  assert(blade.imbueFinale);
  assert.equal(fixture.fight.hud().utilityTime,0,'The full cut consumes Eden without requiring a target');
  const finishVisual={frost:blade.imbueElement==='frost',bladeReachScale:blade.bladeReachScale};
  assert(approx(modeledBladeLength(fixture,finishVisual),bladeLength*1.30),'The finishing animation can retain its flame after the timer ends');
  assert.equal(fixture.fight.fx.filter(effect=>heroBlade(effect)&&effect.imbueFinale).length,1);
  fixture.step(34);
  assert.equal(fixture.hits.length,0,'This full-powered cut truly missed');
  assert(approx(modeledBladeLength(fixture),bladeLength),'The held blade returns to ordinary after the strike');
  const next=fixture.swing();
  assert(approx(next.radius,ordinary.blade.radius),'The next swing has normal range after a missed finisher');
  assert(!next.imbueElement&&!next.imbueFinale);
}

// A crescent cast during the live utility shares its visible and actual element.
for(const rank of [0,3]){
  for(const armed of [false,true]){
    const fixture=arena({artTraining:{'mastery:sword:0':rank}});
    const {hero,fight,near,hits,step}=fixture;
    if(armed)fixture.ignite();
    Object.assign(near,{x:hero.x,z:hero.z+3,chill:4});
    assert(fight.useSkill(0));
    const crescents=new Map();
    for(let frame=0;frame<60;frame++){
      for(const effect of fight.fx.filter(effect=>effect.shot&&effect.type==='crescent'))crescents.set(effect.id,effect);
      step(1);
    }
    assert(hits.length>0);
    assert.equal(crescents.size,rank>=3?2:1);
    assert([...crescents.values()].every(effect=>(effect.imbueElement??null)===(armed?'fire':null)));
    if(armed){
      assert.equal(near.chill,0);
      assert(near.scorchedUntil>fight.elapsed&&near.exposedUntil>fight.elapsed);
      assert(fight.hud().utilityTime>0);
    }else assert(near.chill>0);
  }
}
