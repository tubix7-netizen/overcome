import assert from 'node:assert/strict';
import {applyTrainingCard,combatDiscipline,weaponDeck} from '../arts.js';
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
  assert.equal(mounted.mountDuration,9.6);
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
  assert(fight.hud().mountCharge>=12,'successful deflection charges the ultimate');
  assert(hero.mana>=8);
}

{
  const branches=new Set();
  for(let seed=0;seed<120;seed++){
    const run={weapon:'sword',level:4,gracePending:1,graceSeed:'route'+seed,hp:100,maxHp:100};
    const options=graceOptions({run});
    assert.equal(new Set(options.map(card=>card.id)).size,3);
    for(const option of options)if(option.art?.path.startsWith('discipline-'))branches.add(option.art.path);
  }
  assert.equal(branches.size,3,'all three disciplines appear as options');
  const run={weapon:'bow',artTraining:{'discipline-counter':3}};
  const switchCard=weaponDeck(run).find(card=>card.path==='discipline-script');
  assert(switchCard.switchLabel);
  applyTrainingCard(run,switchCard);
  assert.equal(combatDiscipline(run).rank,1,'switching branches explicitly starts its first rank');
  assert.equal(run.artTraining['discipline-counter'],undefined);
  const rays=artTraining=>{
    const {fight}=fixture('sword',{artTraining});
    assert(fight.useSkill(1));tick(fight,27);
    assert(fight.useSkill(0));tick(fight,8);
    return fight.fx.filter(f=>f.shot&&f.type==='crescent').length;
  };
  assert.equal(rays({}),1);
  assert.equal(rays({'discipline-script':2}),4,'utility primes an extra piercing salvo');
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
console.log('Mana commitment, four timed ultimates, combat-earned charge, three draft disciplines, and ten distinct seeded encounter types passed.');
