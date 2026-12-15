// node tests/class-balance.mjs
// Exercise actual class rotations with the lab clock and regular mana recovery.
// Fixed targets do not capture mobility, defense, control or time spent chasing.
import assert from 'node:assert/strict';
import {createFight} from '../fight.js';
import {createLabMeter} from '../lab-meter.js';
import {bellRoles} from '../bell-trial.js';
import {churchPowers} from '../church-powers.js';
import {spellEvolutionCooldown} from '../spellbook.js';
import {summonCost} from '../summons.js';

const callings=Object.keys(bellRoles);
const spells=['fire','frost','storm'].map((element,role)=>({element,role}));
function trial(weapon,targets,style,{range=1.65,trained=false,gear=false,rank=2,seed=731,evolved=false,dash=false,school,host=0,summon='origin'}={}){
  const [,secret,legend]=bellRoles[weapon];
  const artTraining=trained?{focus:3,['mastery:'+weapon+':0']:rank,['mastery:'+weapon+':1']:rank,
    ...(weapon==='wand'?{'summon:might':rank-host,'summon:host':host}:{}),
    ...(weapon==='scales'?{'mastery:scales:2':rank}:{})}:{};
  if(trained&&weapon==='bow'&&style==='quick'){delete artTraining.focus;artTraining.flurry=3}
  const selected=school===undefined?secret:school;
  const spawn={x:0,z:0},labMeter=createLabMeter(targets,weapon,selected);
  const room={lab:true,practiceDrill:true,canWalk:()=>true,spawn,labMeter};
  const hero={...spawn,weapon,hp:180,maxHp:180,maxMana:90,angle:Math.PI,attackBonus:7,
    artUnlocks:{first:true,second:true,tempo:true},spells:weapon==='scales'?spells:undefined,
    artTraining,evolved,secret:selected,uniquePowers:gear?[legend]:[],
    ...(weapon==='wand'?{techniques:{first:summon,second:'origin'},learnedTechniques:[summon]}:{})};
  const saved=Math.random;
  Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/2**32);
  try{
    const sim=createFight({hero,room,training:true,kind:'normal'});
    sim.update(1/60);
    const foes=sim.actors.slice(1);
    assert.equal(foes.length,targets);
    for(const e of foes)e.z=-range;
    let next=0,drawing=false,summoning=false,nextDash=0,dashes=0,arrows=0;
    const skills=style==='rotation'||style==='quick'||style==='volley';
    const casts=[0,0,0];
    // Simulate one press every 200 ms or holding a charge through the combo.
    // Re-approach after a movement skill rather than teleporting into range.
    for(let frame=0;frame<1500&&!labMeter.done;frame++){
      const h=sim.hud();
      const distance=Math.hypot(hero.x,hero.z+range);
      if(distance>range+.4)sim.move(-hero.x/distance,(-range-hero.z)/distance);
      else if(range>5&&distance>0&&distance<range-.4)sim.move(hero.x/distance,(range+hero.z)/distance);
      else sim.move(0,0);
      if(frame>=next){
        if(summoning){sim.summonRelease();summoning=false;next=frame+6}
        else if(drawing){
          if(h.charge===3){
            assert(sim.attackUp());drawing=false;next=frame+12;
            if(style==='volley')arrows=2;
          }
        }else{
          let used=false;
          if(dash&&frame>=nextDash&&h.dashCharges){
            if(range>5)sim.move(hero.x>0?-1:1,0);
            else sim.move(0,hero.z>-range?-1:1);
            if(sim.mobilityDown()){sim.mobilityUp();dashes++;nextDash=frame+162;used=true}
          }
          if(skills&&!used){
            for(let slot=0;slot<h.skillCooldowns.length;slot++){
              if(slot===0&&weapon==='wand'){
                if(sim.summonCapacity.used+summonCost(summon)>sim.summonCapacity.max||h.skillCooldowns[0]>.1||h.mana<h.skillCosts[0])continue;
                summoning=sim.summonPress();used=summoning;
              }else used=sim.useSkill(slot);
              if(used){casts[slot]++;break}
            }
          }
          if(used)next=frame+(summoning?21:12);
          else if(style==='tap'||style==='quick'||arrows){
            if(sim.attackDown()){
              const released=sim.attackUp();
              if(released&&arrows)arrows--;
            }
            next=frame+12;
          }else drawing=sim.attackDown();
        }
      }
      sim.update(1/60);
    }
    if(weapon==='bow'&&range>=7&&style==='full'){assert.equal(labMeter.score.total,0);return {dps:0}}
    assert(labMeter.done,weapon+' '+style);
    const {score}=labMeter;
    assert.equal(score.total,foes.reduce((n,e)=>n+e.maxHp-e.hp,0));
    const pets=sim.summonHost().length,escorts=sim.actors.filter(a=>a.escort).length;
    return {dps:score.total/score.seconds,dashes,casts,pets,escorts,damage:score.damage};
  }finally{Math.random=saved}
}

// Reuse the same bell school and its covenant power at every stage. Isolate
// the power itself from the weapon's randomly rolled stats.
const trained={trained:true},geared={...trained,gear:true};
const mastered={...geared,rank:4},evolved={...mastered,evolved:true};
const distribution={1:[],3:[]};
console.log('20 s at 1.65 m. DPS for tap, hold, tap + skills, hold + skills, rank 2 + focus 3, add gear, rank 4, evolve');
for(const w of callings)for(const n of [1,3]){
  const [tap,full,quick,rotation]=['tap','full','quick','rotation'].map(style=>trial(w,n,style));
  const investments=[trained,geared,mastered,evolved].map(stats=>trial(w,n,'rotation',stats));
  const [practice,gear,master,final]=investments;
  const label=w+' x '+n;
  console.log(label,[tap,full,quick,rotation,...investments].map(t=>t.dps).join(' / '));
  assert(quick.dps>tap.dps&&rotation.dps>full.dps,label+' skill use pays off');
  assert(rotation.damage.charge>0&&rotation.casts[0]>0&&rotation.casts[1]>0,label);
  assert(practice.dps>rotation.dps&&gear.damage.gear>0&&gear.dps>practice.dps,label+' practice and gear');
  assert(master.dps>gear.dps&&final.dps>master.dps,label+' mastery and evolution');
  if(w==='wand'){
    assert.equal(rotation.pets,2);
    assert.equal(final.escorts,2);
    assert(final.damage.summon>rotation.damage.summon&&rotation.damage.summon>0);
  }
  if(w==='scales'){
    assert(rotation.casts[2]>0);
    const count=t=>t.casts.reduce((a,b)=>a+b,0);
    assert(count(final)>count(master)&&count(final)<2*count(master),'a bonus trine cannot keep refunding itself');
  }
  // A charged bow trades damage for space. Check its gear and mark links
  // above, then compare the archer's sustained fire at equal training cost.
  if(w==='bow'){
    const sustained=[quick,...[trained,geared,mastered,evolved].map(stats=>trial(w,n,'quick',stats))];
    assert(sustained[1].dps>quick.dps&&sustained.at(-1).dps>sustained[3].dps);
    console.log('Sustained bow x '+n,sustained.map(row=>row.dps).join(' / '));
    distribution[n].push(sustained);
  }else distribution[n].push([rotation,...investments]);
}
// A broad regression guard for runaway stacking, not a DPS target.
for(const group of Object.values(distribution)){
  for(let column=0;column<group[0].length;column++){
    const dps=group.map(row=>row[column].dps);
    assert(Math.max(...dps)<2.5*Math.min(...dps),'check class gap '+dps);
  }
}

for(const n of [1,3]){
  // The two other sword styles use dashes and planted roses respectively.
  const moving={...evolved,dash:true};
  const none=trial('sword',n,'rotation',{...moving,school:null});
  const cross=trial('sword',n,'rotation',{...moving,school:'jordan-crossing'});
  const thorn=trial('sword',n,'rotation',{...moving,school:'thorn-wreath'});
  const bell=trial('sword',n,'rotation',evolved);
  assert(cross.dashes>1&&cross.dps>none.dps&&thorn.dps>none.dps);
  assert(Math.min(cross.dps,thorn.dps)>bell.dps*.8);
  const rift=trial('greatsword',n,'rotation',moving);
  assert(rift.dashes>1&&rift.dps>trial('greatsword',n,'rotation',{...moving,school:null}).dps);
  console.log('Cross / thorn / bell / dashing rift x '+n,[cross,thorn,bell,rift].map(t=>t.dps).join(' / '));

  const host=trial('wand',n,'rotation',{...evolved,host:4});
  assert.equal(host.pets,4);
  assert.equal(host.escorts,2);
  const kinds=['origin','soul-swarm','plague-field','hail-cloud','archangel'];
  const armies=kinds.map(summon=>{
    const t=trial('wand',n,'rotation',{...evolved,summon});
    assert.equal(t.pets,Math.floor(12/summonCost(summon)),summon);
    assert.equal(t.escorts,2);
    assert(t.damage.summon>0);
    return t.dps;
  });
  assert(Math.max(...armies)<2*Math.min(...armies));
  console.log('Host / swarm / frogs / hail / archangel x '+n,armies.join(' / '));
}

// Long shots should reward kiting, Eagle Wing and the two normal
// follow-ups that complete Polaris. Close releases still use the shockwave.
for(const range of [7,10]){
  const run=(style,options={})=>trial('bow',1,style,{range,...options});
  const [tap,quick,full,rotation,volley]=['tap','quick','full','rotation','volley'].map(s=>run(s));
  assert(quick.dps>tap.dps&&tap.dps>full.dps*1.7&&volley.dps>rotation.dps);
  const mobile=run('volley',{...evolved,dash:true});
  assert(mobile.dashes>1&&mobile.dps>run('volley',{...mastered,dash:true}).dps);
  console.log(range+' m bow, tap / quick / full / rotation / Polaris / evolved mobile',
    [tap,quick,full,rotation,volley,mobile].map(t=>t.dps).join(' / '));
}

// Check the exact reset boundary without relying on the benchmark's cadence.
// A free cycle cast during lockout must not pre-fill the next three slots.
{
  let clock=0,mana=0,stars=0;
  const skillReady=[4,8,6];
  const powers=churchPowers({hero:{weapon:'scales',evolved:true},now:()=>clock,active:()=>true,skillReady,
    recoverMana:n=>{mana+=n},later:()=>{stars++},effect(){},ring(){}});
  const cast=(...slots)=>slots.forEach(slot=>powers.skill(slot,false));
  cast(0,0,1);
  assert.equal(mana,0);
  cast(2);
  assert.deepEqual(skillReady,[0,0,0]);
  assert.equal(mana,30);
  skillReady.fill(16);
  clock=spellEvolutionCooldown-.01;
  cast(0,1,2,0,1);
  assert.deepEqual(skillReady,[16,16,16]);
  clock=spellEvolutionCooldown;
  cast(2,0);
  assert.equal(mana,30);
  cast(1);
  assert.equal(mana,60);
  assert.equal(stars,6);
}

// A hit on a practice dummy does not grant kill rewards. Release it for the
// final test strike to distinguish the command's mana from a normal hit.
function commandScene(rank=0){
  const hero={x:0,z:0,weapon:'wand',angle:Math.PI,hp:500,maxHp:500,maxMana:100,attackBonus:7,
    artTraining:{'aug:shepherd-edge':rank}};
  const hits=[];
  const sim=createFight({hero,training:true,kind:'normal',room:{canWalk:()=>true,practiceDrill:true},
    onHit:h=>{if(h.who==='enemy'&&h.passive)hits.push(h.damage)}});
  const tick=n=>{for(let i=0;i<n;i++)sim.update(1/60)};
  tick(30);
  const target=sim.actors[1];
  Object.assign(target,{x:0,z:-1.65,anchor:true,hp:1e7,maxHp:1e7,kitStunUntil:1e3});
  return {hero,sim,tick,hits,target};
}
function manaOnKill(rank,wait){
  const {hero,sim,tick,target}=commandScene(rank);
  assert(sim.attackDown()&&sim.attackUp());
  tick(wait);
  Object.assign(target,{anchor:false,hp:1});
  hero.mana=0;
  assert(sim.attackDown()&&sim.attackUp());
  tick(20);
  assert.equal(target.hp,0);
  return hero.mana;
}
assert.equal(Math.round(manaOnKill(3,60)-manaOnKill(2,60)),6);
assert.equal(manaOnKill(3,360),manaOnKill(2,360));

{
  const {sim,tick,hits,target}=commandScene();
  assert(sim.summonPress());tick(24);sim.summonRelease();tick(40);
  const pet=sim.actors.find(a=>a.summonId);
  assert(sim.attackDown());
  for(let i=0;i<180&&sim.hud().charge<3;i++)tick(1);
  assert.equal(sim.hud().charge,3);
  pet.ready=1.2;
  hits.length=0;
  assert(sim.attackUp());tick(16);
  assert.equal(hits.length,1,'one instant hit without resetting the normal attack timer');
  assert(pet.ready>.5);
  assert(Math.abs((target.whipUntil-target.kitSlowUntil)-2)<1e-6);
  tick(45);
  const strong=hits.at(-1);
  // Keep pointing at the same foe. The +40% order and +25% vulnerability
  // must lapse even while the ordinary +25% command and rally remain.
  for(let i=0;i<20;i++){if(sim.attackDown())sim.attackUp();tick(20)}
  assert(sim.elapsed>target.whipUntil&&sim.elapsed<pet.whipUntil);
  assert(Math.abs(strong/hits.at(-1)-1.65/1.25)<.04);
}

// 갈림가지 adds a second fly or frog on a manual call, subject to capacity.
function branchScene(id,aspect='split',training={}){
  const hero={weapon:'wand',x:0,z:0,hp:500,maxHp:500,maxMana:100,aspect,
    artTraining:training,techniques:{first:id,second:'origin'},learnedTechniques:[id]};
  const sim=createFight({hero,training:true,kind:'normal',room:{canWalk:()=>true,practiceDrill:true}});
  const tick=n=>{for(let i=0;i<n;i++)sim.update(1/60)};
  tick(30);
  const target=sim.actors[1];
  Object.assign(target,{x:0,z:-1.65,anchor:true,hp:1e7,maxHp:1e7,kitStunUntil:1e3});
  const call=()=>{assert(sim.summonPress());tick(24);sim.summonRelease();tick(30)};
  return {sim,call,tick,target};
}
for(const id of ['soul-swarm','plague-field']){
  const base=branchScene(id,'origin'),split=branchScene(id);
  base.call();split.call();
  assert.equal(base.sim.summonHost().length,1);
  assert.equal(split.sim.summonHost().length,2);
  assert(split.sim.hud().skillCooldowns[0]>base.sim.hud().skillCooldowns[0]);
  for(const expected of [4,5,5]){
    split.tick(140);split.call();
    assert.equal(split.sim.summonHost().length,expected);
    assert.equal(split.sim.summonCapacity.used,2*expected);
  }
}
for(const id of ['origin','hail-cloud','flock-sheep','archangel']){
  const {sim,call}=branchScene(id);
  call();assert.equal(sim.summonHost().length,1);
}
{
  const {sim,call,tick}=branchScene('soul-swarm','split',{'aug:swarm-art':3,'mastery:wand:1':3});
  const saved=Math.random;
  try{
    Math.random=()=>.01;
    assert(sim.useSkill(1));tick(36);
    assert.equal(sim.summonHost().length,1,'a free utility summon is single');
    call();
    assert.equal(sim.summonHost().length,4,'independent aspect and awakening');
  }finally{Math.random=saved}
}
{
  const {sim,call,tick,target}=branchScene('soul-swarm','split',{'mastery:wand:0':4});
  call();
  assert.equal(sim.summonHost().length,2);
  target.hp=1;
  tick(70);
  assert.equal(target.hp,0);
  assert.equal(sim.summonHost().length,3,'a locust kill summons just one');
}
