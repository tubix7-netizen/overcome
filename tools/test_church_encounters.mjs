import assert from 'node:assert/strict';
import {CHURCH_IDS, PROMISES} from '../campaign.js';
import {isFifthChurch} from '../encounters.js';
import {createFight} from '../fight.js';
import {newGame,startChurch,clearRoom,rewardOptions,claimPromise} from '../journey.js';
import {makeWorld} from '../world.js';

const arena={
  enemySpawns:[{x:0,z:3.2},{x:2.8,z:3.3},{x:-2.6,z:3.6}],
  canWalk:(x,z,r)=>Math.abs(x)+r<12&&Math.abs(z)+r<12
};
const pilgrim=()=>({x:0,z:0,hp:20000,maxHp:20000,weapon:'scales',attackBonus:100000});
const priorFour=church=>CHURCH_IDS.filter(id=>id!==church).slice(0,4);
const bossWaveCount=options=>createFight({kind:'boss',room:arena,hero:pilgrim(),...options}).hud().waves;
const tick=fight=>fight.update(1/60);
function attack(fight,frame){
  if(frame%14===0){fight.attackDown();fight.attackUp()}
  fight.useSkill(0);
  fight.useSkill(1);
}

// Saved lists can contain duplicates or old finale IDs. Rank is a scaling input.
for(const church of CHURCH_IDS){
  const four=priorFour(church),base=bossWaveCount({church});
  for(const clearedChurches of [four,[four[2],...four,'inner','unknown']]){
    assert(isFifthChurch(church,clearedChurches));
    assert.equal(bossWaveCount({church,clearedChurches,rank:0}),base+1);
  }
  for(const clearedChurches of [[],four.slice(1),[...four.slice(1),four[1]],[church,...four.slice(1)],[...four,church],CHURCH_IDS.filter(id=>id!==church)]){
    assert(!isFifthChurch(church,clearedChurches));
    assert.equal(bossWaveCount({church,clearedChurches,rank:4}),base);
  }
  assert.equal(bossWaveCount({church,clearedChurches:four,training:true}),base);
  assert.equal(bossWaveCount({church,clearedChurches:four,room:{...arena,cleared:true}}),base);
  for(const kind of ['safe','normal','elite','mid'])
    assert.equal(bossWaveCount({kind,church,clearedChurches:four}),bossWaveCount({kind,church}));
}

let weak;
for(const church of CHURCH_IDS){
  const state=newGame(),run=state.run;
  run.clearedChurches=priorFour(church);
  assert(startChurch(state,church,()=>.37));
  const room=run.map.rooms.find(q=>q.kind==='boss');
  const sanctuary=makeWorld({kind:'boss',id:room.id,church,wrath:true,layoutSeed:1903,
    neighbors:[{id:14,dx:-1,dz:0}]});
  run.map.current=room.id;
  run.phase='combat';
  const ordinary=bossWaveCount({church});
  const waveNumbers=new Set(),kills=new Set();
  let reveals=0,wins=0,incarnation,seal;
  const fight=createFight({
    hero:{...pilgrim(),...sanctuary.spawn},room:sanctuary,church,kind:'boss',rank:4,clearedChurches:run.clearedChurches,wrath:true,
    onEncounter({id,speaker,line}){
      assert.equal(id,'falseIncarnation');
      assert(speaker&&line);
      assert.equal(++reveals,1);
      assert(fight.locked&&fight.betweenWaves);
      assert.equal(waveNumbers.size,ordinary);
      assert.deepEqual(rewardOptions(state),[]);
      seal=fight.fx.find(f=>f.type==='summonSeal');
      assert(seal);
    },
    onKill(e){
      assert(!kills.has(e.rewardKey));
      kills.add(e.rewardKey);
      waveNumbers.add(Number(e.rewardKey.split('/')[0]));
      assert.equal(Boolean(e.falseIncarnation),reveals===1);
    },
    onWin({hp}){
      assert.equal(++wins,1);
      assert.equal(incarnation.hp,0);
      assert(incarnation.completedPatterns.size>=2);
      assert(clearRoom(state,hp));
    }
  });
  for(let frame=0;fight.locked&&frame<60*120;frame++){
    const enemy=fight.actors.find(e=>e.falseIncarnation);
    if(enemy&&!incarnation){
      assert.equal(reveals,1);
      assert.equal(fight.hud().wave,ordinary+1);
      assert.equal(fight.hud().bossName,enemy.variantName);
      assert.equal(fight.hud().bossMax,enemy.maxHp);
      assert.equal(enemy.role,'sin');
      assert(Math.hypot(enemy.x-seal.x,enemy.z-seal.z)<1);
      incarnation=enemy;
    }
    attack(fight,frame);
    tick(fight);
  }
  for(let frame=0;frame<90;frame++)tick(fight);
  assert.equal(wins,1,church+' victory');
  assert.equal(reveals,1);
  assert.equal(run.phase,'reward');
  assert.equal(run.battleWins,1);
  const gifts=rewardOptions(state);
  assert.equal(gifts.length,1);
  assert(CHURCH_IDS.some(id=>PROMISES[id].some(gift=>gift.id===gifts[0].id)));
  assert(claimPromise(state,gifts[0].id));
  assert(!claimPromise(state,gifts[0].id));
  assert.equal(new Set(run.clearedChurches).size,5);
  assert.equal(run.ending,null);
  weak=incarnation;
}

for(const difficulty of ['normal','hard','truth']){
  const bosses=new Map(),stages=[];
  let wins=0;
  const fight=createFight({
    hero:pilgrim(),room:arena,rank:4,church:'spirit',kind:'boss',difficulty,clearedChurches:priorFour('spirit'),
    onEncounter({id,stageBoss}){
      assert.equal(id,undefined,'the church-only revelation must not appear in spirit');
      assert(stageBoss);
      stages.push(stageBoss);
    },onWin(){wins++}
  });
  for(let frame=0;fight.locked&&frame<60*120;frame++){
    for(const e of fight.actors)if(e.boss){
      assert(!e.falseIncarnation);
      bosses.set(e.role,e);
    }
    attack(fight,frame);
    tick(fight);
  }
  const expected=['fallen_angel','dragon','serpent'];
  if(difficulty==='truth'){
    expected.push('sin');
    const sin=bosses.get('sin');
    assert(sin.maxHp>weak.maxHp*4&&sin.damage>weak.damage*2);
    // The collapse joins the rotation once the source of sin reaches its second stage.
    assert.deepEqual(sin.rotation.slice(0,3),['circle','rain','rush']);
    assert(sin.rotation.slice(3).every(key=>key==='collapse'));
  }
  assert.deepEqual([...bosses.keys()],expected);
  assert.deepEqual(stages,expected.slice(1),'later stages announce their actual boss in sequence');
  assert.equal(wins,1);
}

// Keep the first and last waves alive long enough to see the warnings and releases.
const wrath=createFight({hero:pilgrim(),room:arena,church:'ephesus',kind:'normal',difficulty:'truth',wrath:true});
const specials=new Map(),released=new Set();
for(let frame=0;frame<60*100&&wrath.locked;frame++){
  const wave=wrath.hud().wave;
  for(const e of wrath.actors.filter(e=>e.role!=='hero'&&e.hp>0)){
    assert(e.wrath&&e.tint);
    if(e.windLeft>0&&!specials.has(e.role)){
      if(e.role==='shade'&&e.pattern==='rush')specials.set(e.role,e);
      if(e.role==='seer'&&e.pattern==='fan'&&e.projectiles.length===5)specials.set(e.role,e);
      if(e.role==='wisp'&&e.pattern==='bolt')specials.set(e.role,e);
      if(e.role==='warden'&&e.pattern==='rain'&&e.blastSites.length===2){
        for(const p of e.blastSites)assert(wrath.fx.some(f=>f.type==='dangerZone'&&f.x===p.x&&f.z===p.z&&f.radius===1.9));
        specials.set(e.role,e);
      }
    }
    if(specials.get(e.role)===e&&e.swingTime>0&&e.windLeft===0)released.add(e.role);
  }
  const ready=wave===1?released.size>=3:wave===2||released.has('warden');
  if(ready&&!wrath.betweenWaves){
    // Direct hits clear wave 2 without leaving a bolt that can kill the next warden on spawn.
    if(wave===2)wrath.useSkill(0);
    else attack(wrath,frame);
  }
  tick(wrath);
}
assert.deepEqual([...released].sort(),['seer','shade','warden','wisp']);
assert(!wrath.locked);
console.log('All seven fifth-church victories, promise claims, spirit finales and four wrath attacks passed.');
