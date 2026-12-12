import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createFight} from '../fight.js';
import {churchPowers} from '../church-powers.js';
import {EVOLUTION} from '../campaign.js';
import {newGame,chooseClass,normalizeState,startChurch,clearRoom,abandonChurch,canEvolve,evolveAtAltar} from '../journey.js';

test('each evolution requires its own gift and an explicit village rite, including after reload',()=>{
  for(const [weapon,gift] of Object.entries(EVOLUTION)){
    const s=newGame();
    s.run.phase='class';
    s.run.clearedChurches=['ephesus','smyrna','thyatira'];
    s.promises=[gift];
    assert(!canEvolve(s));
    assert(chooseClass(s,weapon));
    const saved=normalizeState(structuredClone(s));
    assert(!saved.run.evolved);
    assert(canEvolve(saved));
    saved.promises=['white_robe'];
    assert(!evolveAtAltar(saved));
    saved.promises=[gift];
    assert(startChurch(saved,'sardis',()=>.21));
    assert(!evolveAtAltar(saved));
    saved.run.visitingVillage=true;
    assert(evolveAtAltar(saved));
    assert(!evolveAtAltar(saved));
    const restored=normalizeState(saved);
    assert(restored.run.evolved);
    assert(abandonChurch(restored));
    assert(restored.run.evolved);
    restored.promises=[];
    assert(!normalizeState(restored).run.evolved);
  }
});

test('hidden manna restores a percentage of maximum life after battle',()=>{
  const state=newGame(),{run}=state;
  state.promises=['manna'];
  assert(startChurch(state,'sardis',()=>.03));
  run.map.current=run.map.rooms.find(room=>room.kind==='normal').id;
  run.phase='combat';
  run.maxHp=170;
  assert(clearRoom(state,32));
  assert.equal(run.hp,66);
});

test('ward, revival, damage, charge and evasion gifts each have independent conditions',()=>{
  const hero={hp:80,maxHp:100,mana:0,charge:0,churchPowers:['white_robe','life_book','second_life','crown','pillar','white_stone','throne']};
  let t=1,revives=0;
  const skillReady=[10,12,14];
  const effects=[];
  const noop=()=>{};
  const powers=churchPowers({hero,now:()=>t,active:()=>true,skillReady,ring:noop,effect:noop,cue:noop,flourish:noop,
    protect:duration=>effects.push(duration),recoverMana:n=>hero.mana=Math.min(75,hero.mana+n),
    onRevive:()=>revives++});
  const foe={boss:true,hp:100,maxHp:100};
  assert.equal(powers.damageScale(foe),3);
  assert.equal(powers.damageScale(foe),1.5);
  hero.hp=20;foe.hp=45;
  assert.equal(powers.damageScale(foe),1.5);
  t+=6;
  assert.equal(powers.damageScale(foe),3);
  assert(powers.blocks());
  assert(!powers.blocks());
  t+=12;
  assert(powers.blocks());
  assert(!powers.braces());
  hero.charge=.5;
  assert(powers.braces());
  skillReady.fill(t+6);
  powers.evade();
  assert.deepEqual(skillReady,[t+3,t+3,t+3]);
  assert.equal(hero.mana,30);
  hero.hp=0;
  assert(powers.revive());
  assert.equal(hero.hp,100);
  assert.equal(hero.mana,75);
  assert(!powers.revive());
  assert.equal(revives,1);
  assert.deepEqual(effects,[1.5,1.5,3]);
});

function room(weapon,extra={}){
  const hero={x:0,z:0,weapon,hp:60,maxHp:100,mana:150,maxMana:150,artUnlocks:{first:true,second:true},...extra};
  const f=createFight({hero,room:{canWalk:()=>true},kind:'normal'});
  const tick=count=>{for(let i=0;i<count;i++)f.update(1/60)};
  tick(25);
  const foes=f.actors.slice(1);
  foes.forEach((e,i)=>Object.assign(e,{x:i?20+i:0,z:i?20:1.7,hp:5000,maxHp:5000,anchor:true,recover:99,ward:false}));
  return {hero,f,tick,foe:foes[0]};
}

test('fruit and iron rod trigger on maximum charge, with crossed flames for an evolved greatsword',()=>{
  const {hero,f,tick,foe}=room('greatsword',{evolved:true,churchPowers:['fruit','iron_rod']});
  assert(f.restoreAttackCharge({weapon:'greatsword',strike:3,progress:1}));
  assert(f.attackUp());tick(19);
  assert.equal(hero.hp,70);
  assert(f.fx.some(x=>x.kit==='slam'));
  assert.equal(f.fx.filter(x=>x.shot&&x.evolved&&x.type==='crescent').length,2);
  tick(16);
  assert(foe.hp<foe.maxHp);
});
test('a bow dash leaves three piercing arrows behind after evolution',()=>{
  const {f,tick}=room('bow',{evolved:true});
  assert(f.mobilityDown());tick(25);
  assert.equal(f.fx.filter(x=>x.shot&&x.evolved&&x.type==='arrow').length,3);
});
test('evolved wand brings guards outside the persistent summon budget',()=>{
  const {f,tick}=room('wand',{evolved:true});
  assert(f.restoreAttackCharge({weapon:'wand',strike:2,progress:1}));
  assert(f.attackUp());tick(23);
  assert.equal(f.actors.filter(a=>a.ally).length,2);
  assert.equal(f.summonCapacity.used,0);
  assert.deepEqual(f.summonHost(),[]);
});
test('three different spells trigger the evolved scales, with the seal and morning star stacking',()=>{
  const spells=['fire','water','frost'].map(element=>({element,role:0}));
  const {f,tick,hero}=room('scales',{evolved:true,spells,churchPowers:['seal','morning_star']});
  for(const index of [1,0,2]){
    assert(f.useSkill(index));tick(26);
    if(index===1)assert(f.fx.some(x=>x.type==='starfall'&&x.strikeAt===.32));
  }
  assert.deepEqual(f.hud().skillCooldowns,[0,0,0]);
  assert(hero.mana>=145);
  assert(f.fx.some(x=>x.text==='세 별의 합일'));
  const stars=new Set();
  for(let i=0;i<100;i++){
    tick(1);
    for(const x of f.fx)if(x.type==='starfall'&&x.strikeAt===.32&&x.radius===1.3)stars.add(x.color);
  }
  assert.equal(stars.size,3);
});
