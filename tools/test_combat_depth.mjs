import assert from 'node:assert/strict';
import {augmentRank} from '../augments.js';
import {CAMPAIGN} from '../campaign.js';
import {combatLoadout} from '../combat-builds.js';
import {fieldEnemies,fieldWaves} from '../field-enemies.js';
import {createFight} from '../fight.js';
import {graceOptions} from '../growth.js';

const arena={canWalk:()=>true,enemySpawns:[{x:0,z:2.05}]};
const tick=(fight,frames=1)=>{for(let n=0;n<frames;n++)fight.update(1/60)};
function fixture(weapon,extra={},settings={}){
  const hero={weapon,x:0,z:0,...extra},cues=[];
  const fight=createFight({hero,room:arena,onCue:cue=>cues.push(cue),...settings});
  return {fight,hero,cues};
}

{
  const {fight}=fixture('scales',{items:['dove']},{kind:'normal'});
  tick(fight,26);
  const foes=fight.actors.slice(1);
  assert(foes.length);
  for(const [index,foe] of foes.entries()){
    Object.assign(foe,{x:index*.75,z:1.8,recover:100,speed:0,hp:1400,maxHp:1400});
  }
  fight.move(0,1);fight.mobilityDown();fight.mobilityUp();tick(fight,12);fight.move(0,0);
  assert(foes[0].chill>0,'the frost relic prepares chilled targets');
  assert(fight.useSkill(0));tick(fight,20);
  assert.equal(foes[0].chill,0);
  assert(fight.fx.some(effect=>effect.text==='깨뜨림'),'scales lightning shatters a chilled target');
}

{
  const {fight,hero,cues}=fixture('sword',{mana:0,manaCapacity:12,manaRegen:1.4});
  assert.equal(fight.hud().maxMana,82);
  assert(!fight.useSkill(0));
  tick(fight,60*5);
  const before=fight.hud(),cost=before.skillCosts[0];
  assert(before.mana>=cost);
  assert(fight.useSkill(0));
  fight.mobilityDown();fight.mobilityUp();
  tick(fight,20);
  assert(hero.mana>before.mana,'interrupted windup does not spend mana');
  assert(fight.useSkill(0));
  tick(fight,7);
  assert(cues.some(cue=>cue.kind==='skill'));
  assert(hero.mana<before.mana-cost+4);
  assert(!fight.useSkill(1),'low mana blocks another art');
}
{
  const {fight,hero}=fixture('sword',{manaCapacity:15});
  assert.equal(fight.hud().mana,85);
  hero.manaCapacity=0;
  assert.equal(fight.hud().mana,70,'changing equipment reports the new effective cap before a frame');
  const amount=fight.hud().skillCosts[0];
  assert(fight.useSkill(0));tick(fight,7);
  assert.equal(hero.mana,70-amount,'taking off mana gear leaves no overshoot on the next cast');
}

for(const weapon of ['greatsword','bow','scales','wand']){
  const locked=fixture(weapon,{mountCharge:100});
  assert(!locked.fight.activateMount());
  const {fight,hero}=fixture(weapon,{mountUnlocked:true,mountCharge:100,mana:0,artTraining:{saddle:2}});
  const grounded=fight.hud();
  assert(fight.activateMount());
  const mounted=fight.hud();
  assert.deepEqual(mounted.skillNames,combatLoadout(hero).artNames);
  assert.notDeepEqual(mounted.skillNames,grounded.skillNames);
  assert(mounted.skillCosts.every((cost,i)=>cost<grounded.skillCosts[i]));
  assert.equal(mounted.mountDuration,9);
  assert.equal(mounted.mountCooldown,32);
  assert.equal(mounted.mountCharge,0);
  assert(mounted.mana>0);
  assert(!fight.activateMount());
  fight.attackDown();fight.attackUp();tick(fight,13);
  const fx=fight.fx;
  if(weapon==='greatsword')assert(fx.some(e=>e.type==='slash'&&e.mounted));
  else assert(fx.filter(e=>e.shot).length>=2,weapon+' mounted attack');
  tick(fight,60*10);
  assert.equal(fight.hud().mountTime,0);
  assert(!hero.mounted);
  assert.deepEqual(fight.hud().skillNames,grounded.skillNames);
  assert(!fight.activateMount());

  const sealed={mountUnlocked:true,mountCharge:100,artUnlocks:{first:false,second:false}};
  const primary=fixture(weapon,sealed);
  assert(!primary.fight.useSkill(0));
  assert(primary.fight.activateMount()&&primary.fight.useSkill(0));
  tick(primary.fight,11);
  const attackFx=primary.fight.fx;
  if(weapon==='greatsword')assert(attackFx.some(f=>f.type==='eruption'));
  if(weapon==='bow')assert.equal(attackFx.filter(f=>f.shot&&f.type==='arrow').length,10);
  if(weapon==='scales')assert.equal(attackFx.filter(f=>f.type==='shock').length,3);
  if(weapon==='wand')assert.equal(primary.fight.actors.filter(a=>a.ally).length,2);

  const utility=fixture(weapon,sealed);
  assert(!utility.fight.useSkill(1));
  assert(utility.fight.activateMount()&&utility.fight.useSkill(1));
  tick(utility.fight,12);
  if(weapon==='greatsword')assert(utility.hero.aegisUntil>1.2);
  if(weapon==='bow')assert(utility.fight.fx.some(f=>f.type==='frost'));
  if(weapon==='scales')assert(utility.hero.utility?.radius>4);
  if(weapon==='wand')assert(utility.hero.utility?.haste>.75);
}
assert(!fixture('sword',{mountUnlocked:true,mountCharge:100}).fight.activateMount());

{
  const {fight,hero,cues}=fixture('bow',{mountUnlocked:true,mana:0},{church:'inner',kind:'boss'});
  tick(fight,22);
  const boss=fight.actors.find(a=>a.role==='old_self');
  for(let guard=0;guard<280&&(!boss.cast?.beat||boss.windLeft>0);guard++)tick(fight);
  fight.move(boss.x-hero.x,boss.z-hero.z);fight.mobilityDown();fight.mobilityUp();
  tick(fight,20);
  assert(cues.some(cue=>cue.kind==='parry'));
  assert(Math.abs(fight.hud().mountCharge-fight.elapsed*2.5)<1e-6,'deflection does not accelerate the default ultimate cooldown');
  assert(hero.mana>=8);
}

{
  function afterDeflect({evadeSkill=0,wings=false,legendPowers=[],wait=45}={}){
    const hits=[];
    const {fight,hero,cues}=fixture('bow',{hp:500,maxHp:500,evadeSkill,legendPowers},
      {church:'inner',kind:'boss',onHit:hit=>hits.push(hit)});
    tick(fight,22);
    const boss=fight.actors.find(actor=>actor.role==='old_self');
    for(let n=0;n<280&&(!boss.cast?.beat||boss.windLeft>0);n++)tick(fight);
    fight.move(boss.x-hero.x,boss.z-hero.z);fight.mobilityDown();fight.mobilityUp();tick(fight,20);
    assert(cues.some(cue=>cue.kind==='parry'));
    fight.move(0,0);
    Object.assign(boss,{x:hero.x,z:hero.z+2.5,speed:0,anchor:true,recover:99,cast:null,windLeft:0,ward:false});
    const skillDamage=()=>hits.filter(hit=>hit.who==='enemy'&&hit.kind==='skill').reduce((sum,hit)=>sum+hit.damage,0);
    if(wings)assert(fight.useSkill(1));
    tick(fight,wait);
    const utility=skillDamage();
    hits.length=0;
    Object.assign(boss,{x:hero.x,z:hero.z+2.5});
    assert(fight.useSkill(0));tick(fight,56);
    return {utility,attack:skillDamage()};
  }
  const normal=afterDeflect(),reward=afterDeflect({evadeSkill:.28});
  assert(reward.attack>normal.attack);
  assert.equal(afterDeflect({evadeSkill:.28,wings:true}).attack,reward.attack,'ordinary wings do not spend the reward');
  const expired={wings:true,wait:150};
  assert.equal(afterDeflect({...expired,evadeSkill:.28}).attack,afterDeflect(expired).attack,'the saved reward still expires');
  const gem={wings:true,legendPowers:['mantle']};
  const utility=afterDeflect(gem),rewardedUtility=afterDeflect({...gem,evadeSkill:.28});
  assert(utility.utility>0&&rewardedUtility.utility>utility.utility,'damaging utility receives the reward');
  assert(Math.abs(rewardedUtility.attack-utility.attack)<=1,'damaging utility spends the reward once');
}

{
  function dashRift({dove=false,wet=false,rank=1}={}){
    const hits=[];
    const room={...arena,surfaces:wet?[{type:'water',x:0,z:1.6,r:1.45}]:[]};
    const {fight,hero}=fixture('sword',{artTraining:{'major-rift':rank},items:dove?['dove']:[]},
      {room,kind:'normal',onHit:hit=>hits.push(hit)});
    tick(fight,24);
    const foes=fight.actors.filter(actor=>actor!==hero);
    for(const [index,foe] of foes.entries())Object.assign(foe,{x:index*7,z:1.8,anchor:true,hp:1400,maxHp:1400,speed:0,recover:99,ward:false});
    fight.move(0,1);fight.mobilityDown();tick(fight,12);fight.mobilityUp();fight.move(0,0);
    tick(fight,45);
    return {damage:hits.filter(hit=>hit.who==='enemy').map(hit=>hit.damage),chill:foes[0].chill,fx:fight.fx};
  }
  const plain=dashRift(),frozen=dashRift({dove:true}),wet=dashRift({wet:true});
  assert.equal(plain.damage.length,1);
  assert.equal(frozen.damage.length,1);
  assert(Math.abs(frozen.damage[0]-plain.damage[0]*1.6)<1.5,'shattering applies the lightning damage multiplier');
  assert.equal(frozen.chill,0,'lightning consumes the chill from the dash relic');
  assert(frozen.fx.some(effect=>effect.text==='깨뜨림'));
  assert.equal(dashRift({dove:true,rank:2}).damage.length,2,'each rank-two pulse hits a target at most once');
  assert.deepEqual(wet.damage,plain.damage,'the overlapping rift segments do not chain through water');
  assert(!wet.fx.some(effect=>effect.type==='shock'&&effect.reaction));
}

{
  const {fight,hero}=fixture('bow',{mountUnlocked:true,mountCharge:100});
  assert(fight.activateMount());
  tick(fight,60*7-2);
  assert(hero.mounted);
  assert.equal(fight.hud().mountCharge,0);
  for(let n=0;n<8&&hero.mounted;n++)tick(fight);
  assert(!hero.mounted);
  const at=fight.elapsed,initialCharge=fight.hud().mountCharge;
  for(let n=0;n<6;n++){
    fight.attackDown();fight.attackUp();tick(fight,29);
  }
  assert(Math.abs(fight.hud().mountCharge-initialCharge-(fight.elapsed-at)*2.5)<1e-6);
  while(fight.elapsed-at<39.9)tick(fight);
  assert(!fight.activateMount(), 'the plain cooldown has not ended');
  while(fight.elapsed-at<40.2)tick(fight);
  assert(fight.activateMount(), 'the mount is ready again after its cooldown');
}

{
  const offered=new Map();
  for(let seed=0;seed<120;seed++){
    const run={weapon:'sword',level:4,gracePending:1,graceSeed:'route'+seed,hp:100,maxHp:100};
    const options=graceOptions({run});
    assert.equal(new Set(options.map(card=>card.id)).size,3);
    for(const option of options)if(option.art?.augment)offered.set(option.art.augmentId,option.art.path);
  }
  assert(offered.size>8,'drafts expose a variety of awakenings');
  assert.equal(augmentRank({},offered.keys().next().value),0);
}

{
  const listed=new Set();
  for(const area of Object.keys(CAMPAIGN)){
    const counts=new Set();
    for(let seed=0;seed<48;seed++){
      const room={layoutSeed:seed*185477};
      const waves=fieldWaves(room,area,'normal',0,'hard');
      assert.deepEqual(waves,fieldWaves(room,area,'normal',0,'hard'));
      assert(waves.length===2||waves.length===3);
      counts.add(waves.map(wave=>wave.length).join('/'));
      for(const wave of waves){
        assert(wave.length<=14);
        assert(fieldEnemies[wave[0]]);
        listed.add(wave[0]);
      }
    }
    assert(counts.size>=4,area+' has differently sized squads');
    const room={...arena,layoutSeed:667};
    const {fight}=fixture('bow',{hp:5000,maxHp:5000},{room,church:area,kind:'normal'});
    tick(fight,24);
    const specialist=fight.actors.find(e=>e.profile);
    assert(specialist?.variantName&&specialist.visualRole);
    specialist.recover=0;specialist.x=0;specialist.z=2.9;
    tick(fight);
    assert.equal(specialist.pattern,specialist.role==='mirror_echo'?'fan':specialist.profile.moves[0]);
    if(specialist.role==='spring_archer')assert.equal(specialist.projectiles.length,5);
    if(specialist.role==='abyss_lantern')assert.equal(specialist.projectiles.length,6);
    if(specialist.role==='furnace_keeper')assert.equal(specialist.blastSites.length,3);
    if(specialist.role==='steam_oracle')assert.equal(specialist.blastSites.length,2);
    if(specialist.role==='bell_keeper'){tick(fight,55);assert(fight.actors.some(actor=>actor.ward));}
  }
  assert.equal(listed.size,10);
}
for(const [church,role] of [['ephesus','demetrius'],['inner','elymas']]){
  const offers=[],room={...arena,id:0,layoutSeed:7};
  for(const difficulty of ['normal','hard','truth']){
    const waves=fieldWaves(room,church,'elite',4,difficulty);
    assert.equal(waves.at(-1)[0],role);
    assert.equal(waves.flat().filter(id=>id===role).length,1);
    assert(!fieldWaves(room,church,'normal',4,difficulty).flat().includes(role));
  }
  const {fight,hero}=fixture('sword',{hp:2000,maxHp:2000},{room,church,kind:'elite',onEncounter:event=>offers.push(event)});
  for(let n=0;n<600&&!fight.elite;n++){
    for(const actor of fight.actors)if(actor!==hero)actor.hp=0;
    tick(fight);
  }
  const captain=fight.elite;
  assert.equal(captain?.role,role);
  assert.equal(offers.length,1);
  assert.equal(offers[0].speaker,captain.variantName);
  assert(offers[0].line.includes(captain.profile.memory.reference));
  const guards=fight.actors.filter(actor=>actor!==captain&&actor!==hero&&actor.hp>0);
  for(const [i,guard] of guards.entries()){
    guard.recover=99;guard.x=i<3?2+i:15+i;guard.z=4;
  }
  captain.x=0;captain.z=4;captain.recover=0;
  tick(fight);
  if(role==='demetrius'){
    assert.equal(captain.pattern,'guard');
    tick(fight,60);
    assert.equal(guards.filter(a=>a.rallyUntil>0).length,2);
    assert(guards[0].ward);
    assert(guards[0].rallyUntil&&guards[1].rallyUntil);
    assert(!guards[3].rallyUntil,'distant guards cannot receive his rally');
  }else{
    assert.equal(captain.pattern,'rain');
    assert.equal(captain.blastSites.length,2);
    const targets=captain.blastSites;
    assert(targets.every(p=>Math.hypot(p.x-hero.x,p.z-hero.z)>captain.profile.radius));
    assert(fight.fx.filter(f=>f.type==='dangerZone').length>=2);
    const before=hero.hp;
    tick(fight,60);
    assert.equal(hero.hp,before,'the unmarked middle of the fork is safe');
    captain.actions=0;captain.recover=0;
    tick(fight);
    const mark=captain.blastSites[0];
    hero.x=mark.x;hero.z=mark.z;
    tick(fight,60);
    assert(hero.hp<before&&hero.chill>0,'entering the marked fork takes frost damage');
  }
}
console.log('Two referenced biblical elite encounters and their distinct field tactics passed.');
console.log('Mana commitment, four timed ultimates, elapsed charge cooldown, diverse awakening drafts, and ten distinct seeded encounter types passed.');
{
  // Dashing in answer to a windup slips through the blow; that is called out with an evade cue.
  let evaded=0;
  for(const delay of [0,4,16,30]){
    let pending=-1;const cues=[];
    const {fight}=fixture('sword',{hp:400,maxHp:400},{kind:'normal',difficulty:'hard',
      onCue:cue=>{cues.push(cue);if(['windup','warning'].includes(cue.kind)&&pending<0)pending=delay}});
    for(let frame=0;frame<60*15;frame++){
      if(pending===0){fight.mobilityDown();fight.mobilityUp();pending=-1}else if(pending>0)pending--;
      fight.update(1/60);
    }
    evaded+=cues.filter(cue=>cue.kind==='evade').length;
  }
  assert(evaded>0,'perfect evade raises an evade cue');
}
