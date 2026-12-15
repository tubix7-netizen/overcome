// node tests/elite-patterns.mjs
import assert from 'node:assert/strict';
import {createFight} from '../fight.js';
import {CHURCH_IDS,FINAL_IDS} from '../campaign.js';

function scene(church,{weapon='sword',id=1,ordinary=false,kind='normal',difficulty='normal',wrath=false}={}){
  const hero={weapon,hp:1e5,maxHp:1e5,x:0,z:0};
  const room={id,layoutSeed:1,doorReward:'gear',canWalk:()=>true};
  const fight=createFight({hero,room,church,kind,difficulty,wrath});
  const tick=(n=1)=>{for(let i=0;i<n;i++)fight.update(1/60)};
  for(let i=0;i<400;i++){
    tick();
    const foes=fight.actors.filter(a=>a!==hero&&a.hp>0);
    if(!foes.length)continue;
    const e=ordinary?foes[0]:fight.elite;
    if(!e){for(const a of foes)a.hp=0;continue}
    for(const a of foes)if(a!==e)a.hp=0;
    Object.assign(e,{x:0,z:-2.05,recover:0});
    const cues=()=>fight.fx.filter(f=>f.warningGroup===e.id);
    return {hero,room,fight,tick,e,cues};
  }
  assert.fail('no captain in '+church);
}

// Step live squads, not synthetic enemies. Every captain opens with a pair,
// then leaves a longer recovery after beat two. Each beat has its own tell.
const areas=[...CHURCH_IDS,...FINAL_IDS];
const roles=new Set();
for(const church of areas)for(const weapon of church==='inner'?['bow','sword']:['sword']){
  const {fight,e,tick,cues}=scene(church,{weapon});
  roles.add(e.role);
  assert(!e.boss&&e.title);
  assert.equal(new Set(e.eliteMoves).size,3,e.role);
  if(church==='inner')assert.equal(e.eliteMoves[0],weapon==='bow'?'fan':'rush');
  const casts=[];
  for(let frame=0;frame<440&&casts.length<4;frame++){
    tick();
    if(e.actions===casts.length)continue;
    assert.equal(e.pattern,e.eliteMoves[casts.length%3]);
    assert(e.windLeft>=.60&&e.windLeft===e.windDuration);
    const warnings=cues();
    if(e.pattern!=='guard')assert(warnings.length,e.role+' '+e.pattern);
    if(e.projectiles.length){
      assert.equal(warnings.length,e.projectiles.length);
      for(const [i,p] of e.projectiles.entries()){
        assert.equal(warnings[i].angle,p.angle);
        assert.equal(warnings[i].radius,p.radius+fight.actors[0].radius);
        assert.equal(warnings[i].range,p.range);
      }
    }
    if(e.pattern==='swing')assert.equal(warnings[0].radius,e.swingReach);
    if(e.pattern==='rush')assert(Math.abs(warnings[0].range-e.eliteRushTime*13.6)<1e-6);
    casts.push(fight.elapsed);
  }
  assert.equal(casts.length,4,e.role);
  assert(casts[1]-casts[0]<1.35&&casts[2]-casts[1]>1.45,e.role);
}
assert.equal(roles.size,10);

// The same profile earlier in a marked room still uses the old move,
// startup and projectile size. Named guardians retain their boss score.
{
  const {e,tick,cues}=scene('pergamum',{ordinary:true});
  tick();
  assert(!e.eliteMoves&&!e.title);
  assert.equal(e.pattern,'fan');assert.equal(e.windDuration,.95);
  assert.equal(cues().length,5);
  assert(e.projectiles.every(p=>p.radius===.23&&p.speed===7.3));
  const guardian=scene('ephesus',{kind:'elite'}).e;
  assert(guardian.boss&&guardian.score&&!guardian.eliteMoves);
}

// Stand still in a marked blast and take the hit. A change of direction
// after the prediction must clear both fixed marks with ordinary movement.
for(const reverse of [false,true]){
  const {e,tick,fight,hero,cues}=scene('ephesus');
  Object.assign(e,{z:-5,recover:.18});
  fight.move(1,0);
  for(let i=0;i<25&&!e.windLeft;i++)tick();
  const marks=()=>cues().map(f=>[f.x,f.z,f.radius]);
  const locked=marks();
  assert.equal(locked.length,2);
  assert(locked[0][0]>hero.x+2.5&&Math.abs(locked[1][0]-hero.x)<.01);
  fight.move(reverse?-1:0,0);
  tick(18);assert.deepEqual(marks(),locked);
  tick(30);
  assert.equal(hero.hp===hero.maxHp,reverse);
}

// Predicted and direct lanes are shown before the release, remain fixed
// while steering and both cancel if the caster is stunned.
{
  const {e,tick,fight,hero,cues}=scene('pergamum');
  Object.assign(e,{z:-5,actions:1,recover:.18});
  fight.move(1,0);
  for(let i=0;i<25&&!e.windLeft;i++)tick();
  const rays=cues().map(f=>f.angle);
  assert.equal(rays.length,2);
  assert(Math.abs(rays[1]-Math.atan2(hero.x-e.x,hero.z-e.z))<1e-6);
  fight.move(-1,0);tick(12);
  assert.deepEqual(cues().map(f=>f.angle),rays);
  e.kitStunUntil=fight.elapsed+2;tick(40);
  assert.equal(cues().length,0);
  assert(!fight.fx.some(f=>f.shot&&f.side==='enemy'));
}

// Do not predict a site on the far side of cover. Burning is locked to
// the marked floor location rather than travelling with its owner.
{
  const {e,room,tick,fight,hero}=scene('ephesus',{id:4});
  Object.assign(e,{z:-4,recover:.18});
  room.canWalk=x=>x<2;
  fight.move(1,0);
  for(let i=0;i<25&&!e.windLeft;i++)tick();
  assert.equal(e.impact.x,hero.x);
  assert(e.blastSites.every(p=>p.x<2));
  e.windLeft=0;e.recover=10;e.burnReady=fight.elapsed+.7;
  fight.move(0,0);tick();
  const burn=()=>fight.fx.find(f=>f.warningGroup==='burn:'+e.id);
  const at=burn();assert(at&&at.warningRemaining>.65);
  e.x=-2;tick(8);
  assert.equal(burn().x,at.x);
  tick(36);
  assert(!burn());
}
console.log('All ten elite captain rotations, both mirror styles, fair warnings, evasion and interrupts passed.');
