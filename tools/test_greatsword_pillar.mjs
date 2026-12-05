import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createFight} from '../fight.js';

function arena(rank=0,{canWalk=()=>true}={}){
  const hero={x:0,z:0,angle:0,weapon:'greatsword',hp:100,maxHp:100,mana:160,maxMana:160,
    artUnlocks:{first:true,second:true},critChance:0,attackBonus:42,
    artTraining:{'utility-mechanic:greatsword':rank}};
  const hits=[];
  const fight=createFight({hero,kind:'normal',room:{canWalk,enemySpawns:[{x:0,z:1.2}]},
    onHit:hit=>{if(hit.who==='enemy')hits.push(hit)}});
  const step=(frames=1)=>{for(let i=0;i<frames;i++)fight.update(1/60)};
  function waitFor(find){
    for(let i=0;i<225;i++){
      const found=find();
      if(found)return found;
      step();
    }
    assert.fail(`Combat fixture timed out at ${fight.elapsed}`);
  }
  step(27);
  const foes=fight.actors.filter(actor=>actor!==hero&&!actor.ally);
  foes.forEach((foe,index)=>Object.assign(foe,{x:25+index,z:28,hp:5000,maxHp:5000,ward:false,anchor:true,
    recover:80,windLeft:0,vx:0,vz:0,speed:0,hurtRadius:.24}));
  function cast(){
    assert(fight.useSkill(1));
    waitFor(()=>fight.hud().utilityTime>0);
    assert(Math.abs(fight.hud().utilityTime-1.18)<.02,'the ward keeps its original duration');
  }
  function hold(level){
    assert(fight.attackDown());
    waitFor(()=>fight.hud().charge>=level);
    assert.equal(fight.hud().charge,level);
    assert(fight.attackUp());
  }
  function tap(){
    assert(fight.attackDown());
    assert(fight.attackUp());
  }
  const pillars=()=>fight.fx.filter(effect=>effect.type==='eruption'&&effect.technique==='wilderness-pillar');
  return {fight,foe:foes[0],hits,step,waitFor,cast,hold,tap,pillars};
}

test('a natural level-two charge sends a single directional fire line after the ward ends',()=>{
  const {fight,foe,hits,cast,hold,pillars,waitFor,step}=arena();
  cast();
  Object.assign(foe,{x:0,z:2.52});
  hold(2);
  const [near,far]=waitFor(()=>pillars().length===2&&pillars());
  assert(Math.abs(near.x)<.01&&Math.abs(far.x)<.01&&near.z<far.z&&near.strikeAt<far.strikeAt);
  assert.equal(fight.hud().utilityTime,0);
  step(22);
  assert.equal(hits.filter(hit=>hit.kind==='skill').length,1,'overlapping pillars share a single hit');
  assert(foe.scorchedUntil>fight.elapsed);
  hold(2);step(30);
  assert.equal(pillars().length,0,'the ready window is spent after one release');
});

test('rank one adds two side pillars on a full charge and walls block the outer placements',()=>{
  for(const [level,count] of [[2,2],[3,4]]){
    const {fight,cast,hold,pillars,waitFor}=arena(1);
    cast();hold(level);
    const effects=waitFor(()=>pillars().length===count&&pillars());
    if(level!==3)continue;
    const swing=fight.fx.find(effect=>effect.blade&&effect.charge===3);
    const lateral=point=>(point.x-swing.x)*Math.cos(swing.angle)-(point.z-swing.z)*Math.sin(swing.angle);
    assert(effects.slice(0,2).every(point=>Math.abs(lateral(point))<.01));
    assert(lateral(effects[2])<-1.3&&lateral(effects[3])>1.3);
  }
  const {foe,cast,hold,pillars,waitFor}=arena(1,{canWalk:(x,z,radius)=>z<2.65-radius});
  cast();
  Object.assign(foe,{x:0,z:2.5});
  hold(3);
  const effect=waitFor(()=>pillars().length>0&&pillars());
  assert.equal(effect.length,1);
  assert(effect[0].z<2.65);
});

test('rank two can spend the ready window on a third tap before it expires',()=>{
  for(const [rank,expected] of [[0,0],[2,2]]){
    const {cast,tap,pillars,step}=arena(rank);
    cast();
    for(let i=0;i<2;i++){
      tap();step(35);
      assert.equal(pillars().length,0);
    }
    tap();step(24);
    assert.equal(pillars().length,expected);
  }
  const {cast,hold,pillars,step}=arena(2);
  cast();step(221);
  hold(3);step(35);
  assert.equal(pillars().length,0);
});
