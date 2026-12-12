import assert from 'node:assert/strict';
import {test} from 'node:test';
import {arcaneSecrets} from '../arcane-secrets.js';
import {createFight} from '../fight.js';
import {currentSecret,missingElements} from '../secrets.js';

// Put both awakenings on the utility tool. None of the test rotations uses
// that tool, so its own procs cannot be mistaken for a branch of the secret.
const cards={fire:'flare-step',frost:'frost-step',storm:'thunder-step',
  light:'sanctuary-step',spirit:'mirror-step',wind:'haste-step'};
function arena(secret,elements=[],extra={},kind='normal'){
  const weapon=arcaneSecrets.scales.some(s=>s.id===secret)?'scales':'wand';
  const hero={weapon,secret,x:0,z:0,hp:300,maxHp:500,mana:500,maxMana:500,
    artTraining:Object.fromEntries(elements.map(key=>['aug:'+cards[key],1])),
    artUnlocks:{first:true,second:true},summonHost:[{id:'flock-sheep',hp:20}],
    spells:[{element:'water',role:1},{element:'light',role:1},{element:'earth',role:1}],...extra};
  const hits=[],fx=new Set();
  const fight=createFight({hero,room:{canWalk:()=>true},kind,church:kind==='boss'?'inner':'ephesus',onHit:h=>{if(h.who==='enemy')hits.push(h)}});
  function step(n){
    for(let i=0;i<n;i++){
      fight.update(1/60);
      for(const f of fight.fx)if(f.kit)fx.add(f);
    }
  }
  step(30);
  const foes=fight.actors.filter(a=>a!==hero&&!a.ally);
  foes.forEach((e,i)=>Object.assign(e,{x:i*30,z:4.5,hp:20000,maxHp:20000,speed:0,anchor:true,
    recover:60,windLeft:0,vx:0,vz:0,ward:false}));
  function swing(charged=false){
    const strike=fight.hud().chargeStrike;
    if(charged&&strike)assert(fight.restoreAttackCharge({weapon,strike,progress:0}));
    else assert(fight.attackDown());
    if(charged)step(72);
    assert(fight.attackUp());
    step(35);
  }
  function cast(slot){assert(fight.useSkill(slot));step(30)}
  function dash(){assert.equal(fight.mobilityDown(),true);fight.mobilityUp();step(20)}
  const count=kit=>[...fx].filter(f=>f.kit===kit).length;
  const shown=kit=>fight.fx.filter(f=>f.kit===kit);
  return {fight,hero,foe:foes[0],other:foes[1],step,swing,cast,dash,count,shown,hits,fx};
}

test('arcane schools each offer three distinct paths and use each element once',()=>{
  const ids=new Set();
  for(const [weapon,choices] of Object.entries(arcaneSecrets)){
    assert.equal(choices.length,3);
    assert.deepEqual(choices.flatMap(s=>s.nodes.map(([el])=>el)).sort(),Object.keys(cards).sort());
    for(const choice of choices){
      assert.match(choice.id,/^[a-z]+(-[a-z]+)+$/);
      assert.equal(choice.nodes.length,2);
      assert.equal(currentSecret({weapon,secret:choice.id}),choice);
      ids.add(choice.id);
    }
  }
  assert.equal(ids.size,6);
});

const scenarios={
  'dawn-prism'({cast,shown,swing,step,count,foe,fx},has){
    cast(2);
    assert.equal(shown('wisp').length,1);
    assert.equal(shown('wisp')[0].color,'#e7af7e');
    fx.clear();
    const before=foe.hp;
    swing();step(15);
    assert.equal(shown('wisp').length,0);
    assert.equal(count('beam'),has('light')?2:1);
    assert.equal(count('flameRing'),has('fire')?1:0);
    assert.equal(foe.kitBurn?.source==='dawn-prism',has('fire'));
    assert(before-foe.hp>20);
  },
  'sky-clock'({swing,shown,step,dash,count,foe,hits},has){
    for(let i=0;i<3;i++)swing();
    assert.equal(shown('orbit')[0].count,3);
    hits.length=0;
    dash();step(44);
    assert.equal(shown('orbit').length,0);
    assert.equal(count('shatter'),1);
    assert.equal(count('ripple'),2);
    assert.equal(count('thunder'),has('storm')?2:0);
    assert.equal(foe.kitRootUntil>0,has('frost'));
    assert.equal(hits.filter(h=>h.kind==='skill').length,3+Number(has('frost'))+2*Number(has('storm')));
  },
  'living-whorl'({hero,foe,other,step,swing,shown,cast,count},has){
    swing(true);
    assert.equal(shown('cyclone').length,1);
    step(12); // Let the base charged strike finish pulling before testing the wind branch.
    Object.assign(other,{x:3.35,z:foe.z,anchor:false});
    step(38);
    assert.equal(other.x<3.3,has('wind'));
    const before=hero.hp;
    cast(2);
    assert(count('ripple')>0);
    assert.equal(hero.hp>before,has('spirit'));
    step(220);
    assert.equal(shown('cyclone').length,0);
  },
  'ranks-of-dawn'({swing,count,hits},has){
    swing();swing();
    assert.equal(count('thrust'),0);
    swing();
    assert.equal(count('thrust'),has('wind')?2:1);
    assert.equal(count('thunder'),has('storm')?1:0);
    assert.equal(hits.filter(h=>h.kind==='skill').length,1+Number(has('wind'))+Number(has('storm')));
  },
  'flock-refuge'({fight,step,dash,swing,count,shown,foe},has){
    const sheep=fight.actors.find(a=>a.summonId);
    const before=sheep.hp;
    dash();
    assert(sheep.hp>before);
    assert.equal(sheep.guardUntil>0,has('light'));
    assert.equal(shown('lantern').length,1);
    swing();
    assert.equal(count('beam'),1);
    assert.equal(foe.chill>0,has('frost'));
    step(205);
    assert.equal(shown('lantern').length,0);
  },
  'censer-relay'({fight,cast,step,swing,count,shown},has){
    assert.equal(fight.summonAction('origin'),'고무');
    cast(0);
    assert.equal(shown('wisp').length,1);
    swing(true);step(65);
    assert.equal(shown('wisp').length,0);
    assert.equal(count('flameRing'),has('fire')?2:1);
    assert.equal(fight.actors.some(a=>a.kind==='spirit'),has('spirit'));
    assert.deepEqual(fight.summonCapacity,{used:10,max:10});
    assert.equal(fight.summonHost().length,2);
  }
};

for(const choice of Object.values(arcaneSecrets).flat()){
  for(const mask of [0,1,2,3]){
    const keys=choice.nodes.map(([el])=>el);
    const held=keys.filter((_,i)=>mask&(1<<i));
    const has=el=>held.includes(el);
    test(choice.id+' / '+(held.join('+')||'base'),()=>{
      const extra=choice.id==='censer-relay'?{summonHost:[{id:'origin'},{id:'origin'}]}:{};
      const result=arena(choice.id,held,extra);
      assert.deepEqual(missingElements(result.hero),keys.filter(el=>!has(el)));
      scenarios[choice.id](result,has);
      for(const hit of result.hits)assert(Number.isFinite(hit.damage));
    });
  }
}

test('three different spells bank three colors, spend them once and retarget between rays',()=>{
  const {cast,shown,foe,other,swing,count,step}=arena('dawn-prism');
  for(const slot of [2,1,0])cast(slot);
  assert.equal(new Set(shown('wisp').map(f=>f.color)).size,3);
  Object.assign(other,{x:3,z:6});
  foe.hp=1;
  swing();step(20);
  assert.equal(foe.hp,0);
  assert(other.hp<other.maxHp);
  assert.equal(count('beam'),3);
  swing();
  assert.equal(count('beam'),3);
});

test('changing a path clears its stored visuals and cancels pending follow-up rays',()=>{
  const {cast,shown,hero,fight,step,count}=arena('dawn-prism',['light']);
  cast(2);
  hero.secret='sky-clock';step(2);
  assert.equal(shown('wisp').length,0);
  hero.secret='dawn-prism';cast(0);
  fight.attackDown();fight.attackUp();step(10);
  assert.equal(count('beam'),1);
  hero.secret='living-whorl';step(40);
  assert.equal(count('beam'),1);
});

test('each full path works against a lone boss without a kill or a second target',()=>{
  const rotation={
    'dawn-prism':f=>{f.cast(2);f.swing();assert.equal(f.count('beam'),2)},
    'sky-clock':f=>{f.swing();f.swing();f.swing();f.dash();f.step(42);
      assert.equal(f.count('thunder'),2);assert(!f.foe.kitRootUntil)},
    'living-whorl':f=>{f.swing(true);f.cast(2);assert(f.foe.kitSlow>0);assert(f.hero.hp>300)},
    'ranks-of-dawn':f=>{f.swing();f.swing();f.swing();assert.equal(f.count('thunder'),1)},
    'flock-refuge':f=>{f.dash();f.swing();assert(f.foe.chill>0);assert.equal(f.count('beam'),1)},
    'censer-relay':f=>{f.cast(0);f.swing(true);f.step(55);assert.equal(f.count('flameRing'),2)}
  };
  for(const choice of Object.values(arcaneSecrets).flat()){
    const f=arena(choice.id,choice.nodes.map(([el])=>el),{},'boss');
    assert(f.foe.boss&&!f.other);
    rotation[choice.id](f);
    assert(f.hits.some(h=>h.kind==='skill'&&h.damage>0),choice.id);
  }
});

test('a missed release keeps the banked crystal, mounting ends the active path',()=>{
  const {fight,foe,cast,swing,shown,step}=arena('dawn-prism',[],{mountUnlocked:true,mountCharge:100});
  cast(2);
  foe.x=50;
  swing();
  assert.equal(shown('wisp').length,1);
  assert(fight.activateMount());
  step(2);
  assert.equal(shown('wisp').length,0);
});
