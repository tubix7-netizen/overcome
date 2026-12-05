import assert from 'node:assert/strict';
import {createFight} from '../fight.js';
import {drawModel} from '../models.js';
import {drawFxSprites,resetFx,stepFx} from '../skill-vfx.js';
import {learnTechniqueForm} from '../technique-forms.js';
import {equipTechnique,unlockTechnique} from '../techniques.js';

const life=500;
const restoreAt=[0,.32,.66,1];
const approx=(actual,expected)=>Math.abs(actual-expected)<1e-6;
const enemyPosition=(blade,radius)=>({
  x:blade.x+Math.sin(blade.angle)*radius,
  z:blade.z+Math.cos(blade.angle)*radius
});
const heroBlade=effect=>effect.type==='slash'&&effect.side==='hero'&&effect.blade;
function arena(heroOptions={},form){
  const hero={x:0,z:0,angle:0,weapon:'sword',hp:100,maxHp:100,mana:100,maxMana:100,
    artUnlocks:{first:true,second:true},critChance:0,attackBonus:48,...heroOptions};
  if(form)assert(learnTechniqueForm(hero,1,form));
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
    assert.equal(hero.utility.bladeReachScale,1.32);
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
assert(approx(empowered.blade.radius,3.30),'Eden extends the actual sword sweep by 32%');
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
  assert(approx(modeledBladeLength(fixture),bladeLength*1.32),'The held blade model extends as much as the attack');
  const duration=fixture.fight.hud().utilityTime;
  assert(Math.abs(duration-10)<1/60,'The timer starts with ten seconds after the ignition animation');
  fixture.step(Math.floor((duration-.55)*60));
  const late=fixture.swing();
  assert.equal(late.imbueElement,'fire','A single cast still empowers a cut near the end of its timer');
  assert(approx(late.radius,empowered.blade.radius));
  fixture.step(Math.ceil(fixture.fight.hud().utilityTime*60)-1);
  assert(fixture.fight.hud().utilityTime>0,'The late basic cut does not end the timer early');
  fixture.step(2);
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
assert(approx(empoweredCharge.blade.radius,5.0424));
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
  assert(approx(modeledBladeLength(fixture,finishVisual),bladeLength*1.32),'The finishing animation can retain its flame after the timer ends');
  assert.equal(fixture.fight.fx.filter(effect=>heroBlade(effect)&&effect.imbueFinale).length,1);
  fixture.step(34);
  assert.equal(fixture.hits.length,0,'This full-powered cut truly missed');
  assert(approx(modeledBladeLength(fixture),bladeLength),'The held blade returns to ordinary after the strike');
  const next=fixture.swing();
  assert(approx(next.radius,ordinary.blade.radius),'The next swing has normal range after a missed finisher');
  assert(!next.imbueElement&&!next.imbueFinale);
}

{
  const fixture=arena({artTraining:{'second-frost':2}});
  fixture.ignite();
  const blade=fixture.swing(3);
  assert.equal(blade.imbueElement,'frost');
  Object.assign(fixture.near,enemyPosition(blade,blade.radius-.30));
  fixture.step(22);
  assert(fixture.hits.some(hit=>hit.sweepId===blade.sweepId));
  assert(fixture.near.chill>0,'A frost finisher reaches and chills the foe near its tip');
}

for(const form of ['kindled-wave','kindled-cross']){
  const fixture=arena({},form);
  fixture.ignite();
  const tap=fixture.swing();
  Object.assign(fixture.near,enemyPosition(tap,1.6));
  fixture.step(22);
  assert(fixture.near.hp<life);
  assert(fixture.fight.hud().utilityTime>0);
  assert(!fixture.fight.fx.some(effect=>effect.shot&&effect.variant===form),'A tap cannot spend the flame form');
  const finish=fixture.swing(3);
  const after=fixture.hits.length;
  fixture.near.hp=life;
  Object.assign(fixture.near,enemyPosition(finish,3.3));
  fixture.step(20);
  assert(fixture.fight.fx.some(effect=>effect.shot&&effect.variant===form),'The full sweep emits its flame form');
  assert.equal(fixture.hits.slice(after).filter(hit=>hit.sweepId===finish.sweepId).length,1);
  assert.equal(fixture.fight.hud().utilityTime,0);
}

const attackArtFx=effect=>effect.side==='hero'&&(
  (effect.shot&&effect.type==='crescent')||(effect.type==='slash'&&effect.technique==='crosscut')
);

function castAttackArt({technique='origin',form,imbue,spent=false}={}){
  const fixture=arena(imbue==='frost'?{artTraining:{'second-frost':2}}:{});
  const {hero,fight,near,hits,step}=fixture;
  if(technique!=='origin'){
    assert(unlockTechnique(hero,0,technique));
    assert(equipTechnique(hero,0,technique));
  }
  if(form)assert(learnTechniqueForm(hero,0,form));
  if(imbue)fixture.ignite();
  if(spent){fixture.swing(3);step(34)}
  near.z=hero.z+(technique==='crosscut'?1.85:3);
  near.x=hero.x;
  near.chill=imbue==='frost'?0:4;
  assert(fight.useSkill(0));
  const attacks=new Map();
  function collectAttacks(){
    for(const effect of fight.fx.filter(attackArtFx))attacks.set(effect.shot?effect.id:effect,effect);
  }
  const firstHit=fixture.waitFor(()=>{
    collectAttacks();
    return hits[0];
  });
  const melted=near.chill===0&&near.exposedUntil>fight.elapsed&&near.scorchedUntil>fight.elapsed;
  const chilled=near.chill>0;
  for(let frame=0;frame<30;frame++){
    step(1);
    collectAttacks();
  }
  return {attacks:[...attacks.values()],firstHit,melted,chilled,utilityTime:fight.hud().utilityTime};
}

function crescentColors(shot){
  resetFx();
  const colors=[],skip=()=>{};
  const methods={plane(...args){if(args[9]==='crescent')colors.push(args[10])}};
  const batch=new Proxy(methods,{get:(available,key)=>available[key]||skip});
  stepFx([shot],1);
  drawFxSprites(batch,[shot],1);
  assert(colors.length>0,'The traveling skill draws a crescent');
  return colors;
}

for(const [technique,form,count] of [
  ['origin',undefined,1],['origin','fan-blades',3],['origin','echo-blade',2],
  ['crosscut',undefined,2],['dawn-reprisal',undefined,1],
]){
  const normal=castAttackArt({technique,form});
  const fire=castAttackArt({technique,form,imbue:'fire'});
  const label=form||technique;
  assert.equal(normal.attacks.length,count,label);
  assert.equal(fire.attacks.length,count,label);
  assert(normal.attacks.every(effect=>!effect.imbueElement),label+' stays ordinary when Eden is off');
  assert(fire.attacks.every(effect=>effect.imbueElement==='fire'),label+' renders fire on every emitted blade');
  assert.equal(fire.firstHit.kind,normal.firstHit.kind,label+' remains the same kind of attack');
  assert(normal.chilled&&!normal.melted,label+' does not melt with Eden off');
  assert(fire.melted,label+' melts and scorches on its actual hit');
  assert(fire.utilityTime>0,label+' does not spend the utility');
  if(technique==='origin'&&!form){
    const isWarm=color=>(color&255)>((color>>>16)&255);
    assert(!crescentColors(normal.attacks[0]).some(isWarm));
    assert(crescentColors(fire.attacks[0]).every(isWarm),'The fire palette reaches the drawn crescent');
  }
}

const frostArt=castAttackArt({imbue:'frost'});
assert(frostArt.attacks.every(effect=>effect.imbueElement==='frost'));
assert(frostArt.chilled&&!frostArt.melted&&frostArt.utilityTime>0);

const spentArt=castAttackArt({imbue:'fire',spent:true});
assert(spentArt.attacks.every(effect=>!effect.imbueElement));
assert(spentArt.chilled&&!spentArt.melted);
assert.equal(spentArt.utilityTime,0);

for(const [remaining,element] of [[.06,null],[.22,'fire']]){
  const fixture=arena();
  const {hero,fight,near,hits,step,waitFor}=fixture;
  assert(learnTechniqueForm(hero,0,'echo-blade'));
  fixture.ignite();
  step(Math.floor((fight.hud().utilityTime-remaining)*60));
  Object.assign(near,{x:hero.x,z:hero.z+4.7,chill:4});
  assert(fight.hud().utilityTime>0&&fight.useSkill(0));
  const outbound=waitFor(()=>fight.fx.find(attackArtFx));
  assert.equal(outbound.imbueElement??null,element,'The element is fixed at skill release, after windup');
  const echo=waitFor(()=>fight.fx.find(effect=>attackArtFx(effect)&&effect.id!==outbound.id));
  assert.equal(fight.hud().utilityTime,0,'The echo is emitted after the buff runs out');
  assert.equal(echo.imbueElement??null,element,'The scheduled echo preserves the original release element');
  waitFor(()=>hits.length>0);
  assert.equal(Boolean(near.scorchedUntil>fight.elapsed),Boolean(element),'In-flight damage keeps the same element after expiry');
}

const followUps=({fight})=>fight.fx.filter(effect=>effect.shot&&effect.variant==='eden-follow-up');
function readyFollowUp(rank,element='fire'){
  const fixture=arena({artTraining:{'utility-mechanic:sword':rank,...(element==='frost'&&{'second-frost':1})}});
  const {hero,fight,near,step,waitFor}=fixture;
  fixture.ignite();
  Object.assign(near,{x:hero.x,z:hero.z+2.8});
  assert(fight.useSkill(0));
  waitFor(()=>hero.utility?.followReady>fight.elapsed);
  step(26);
  return fixture;
}

{
  const fixture=readyFollowUp(0);
  fixture.swing(1);
  fixture.step(17);
  assert.equal(followUps(fixture).length,0,'Rank zero needs a tap even though partial charge damage counts as a basic hit');
  assert(!fixture.hero.utility.followUsed);
  fixture.swing();
  fixture.waitFor(()=>followUps(fixture).length>0);
  assert(fixture.hero.utility.followUsed);
  assert.equal(followUps(fixture)[0].imbueElement,'fire');
  fixture.step(45);
  fixture.swing();
  fixture.step(17);
  assert.equal(followUps(fixture).length,0,'Only one wave follows each ignition');
}

for(const rank of [1,2]){
  const fixture=readyFollowUp(rank,'frost');
  fixture.swing(2);
  const front=fixture.waitFor(()=>followUps(fixture)[0]);
  assert(fixture.hero.utility.followUsed,'A learned partial charge releases the wave');
  assert.equal(front.imbueElement,'frost');
  const projectiles=new Map([[front.id,front]]);
  for(let frame=0;frame<40;frame++){
    fixture.step(1);
    for(const effect of followUps(fixture))projectiles.set(effect.id,effect);
  }
  assert.equal(projectiles.size,rank===2?2:1);
  if(rank===2){
    const [,back]=projectiles.values();
    assert(Math.abs(Math.cos(front.angle-back.angle)+1)<1e-6,'The returning blade travels in the opposite direction');
  }
  assert(fixture.fight.hud().utilityTime>0);
}

{
  const fixture=readyFollowUp(2);
  fixture.swing(3);
  fixture.step(23);
  assert.equal(followUps(fixture).length,0,'An armed full charge still consumes the flame blade without releasing a follow-up');
  assert.equal(fixture.fight.hud().utilityTime,0);
}

console.log('Eden lasts ten seconds, infuses attack arts, links confirmed hits to follow-up waves and is spent only by the full swing.');
