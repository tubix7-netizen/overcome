// node tests/tree56.mjs
// 생명나무: earning and pouring 생명수, older records, and every branch in a fight.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createFight} from '../fight.js';
import {CHURCH_IDS} from '../campaign.js';
import {newGame,normalizeState} from '../journey.js';
import {boughs,carryFruit,drawWater,earnWater,fruitCapacity,fruits,fruitSlots,fullWater,heldFruits,limbs,
  nodeRank,nodeStatus,normalizeTree,pourWater,resetTree,treeBuild,treeNode,treeRoomHeal,treeStats,treeWater,trunkNodes} from '../tree.js';

const weapons=['sword','greatsword','bow','scales','wand'];
const record=(weapon='sword',water=0)=>{const s=newGame(weapon);s.tree.water=water;return s};

// Shape ----------------------------------------------------------------------
{
  const every=[...trunkNodes,...Object.values(boughs).flatMap(b=>b.nodes)];
  assert.equal(new Set(every.map(n=>n.id)).size,18+30);
  for(const n of every){
    assert.equal(n.lines.length,n.max);assert(n.name&&n.verse&&/\d+:\d+/.test(n.ref),n.id);
    for(const need of n.needs)assert(treeNode(need),n.id);
    if(n.rival)assert.equal(treeNode(n.rival).rival,n.id);
  }
  assert.deepEqual(Object.keys(boughs),weapons);
  for(const b of Object.values(boughs))assert.equal(b.nodes.length,6);
  assert.equal(fruits.length,12);
  assert(CHURCH_IDS.every(id=>fruits.some(f=>f.church===id)));
  assert(fruits.every(f=>f.icon&&f.at&&f.line&&f.name&&f.ref&&f.verse));
  // Labels never share a place on one screen of the tree.
  for(const floor of [trunkNodes,...Object.values(boughs).map(b=>b.nodes),fruits])for(const a of floor)for(const b of floor)
    if(a!==b)assert(Math.hypot((a.at[0]-b.at[0])*1.45,a.at[1]-b.at[1])>=19,(a.id+' '+b.id));
}

// Pouring --------------------------------------------------------------------
{
  const s=record('sword',3);
  assert.equal(treeBuild(s),null);
  assert.equal(pourWater(s,'fervor'),false,'a branch needs its limb');
  assert(pourWater(s,'edge'));assert(pourWater(s,'fervor'));
  assert.equal(drawWater(s,'edge'),false,'a limb that carries a branch stays');
  assert(pourWater(s,'edge'));
  assert.equal(treeWater(s).left,0);assert.equal(pourWater(s,'edge'),false);
  assert.equal(nodeStatus(s,'edge').rank,2);
  assert.equal(nodeStatus(s,'bow1').other,true);assert.equal(pourWater(s,'bow1'),false);
  assert(drawWater(s,'fervor'));assert.equal(treeWater(s).left,1);
  resetTree(s);assert.deepEqual(treeWater(s),{total:3,used:0,left:3,full:fullWater});
}
{
  const s=record('sword',fullWater);
  for(const id of ['edge','edge','edge','fervor','fervor','gap','gap','seventh','gideon'])assert(pourWater(s,id),id);
  assert.equal(pourWater(s,'sling'),false,'two crowns never grow together');
  assert(nodeStatus(s,'sling').reason);
  assert(drawWater(s,'gideon'));assert(pourWater(s,'sling'));
  // A tree holds everything one calling can use, with nothing left over.
  for(const {nodes} of Object.values(limbs))for(const n of nodes)while(pourWater(s,n.id));
  for(const n of boughs.sword.nodes)while(pourWater(s,n.id));
  assert.equal(treeWater(s).left,0);assert.equal(treeWater(s).used,fullWater);
  // Another calling keeps the trunk and reads its own bough.
  s.run.weapon='bow';
  assert.equal(nodeRank(s,'edge'),3);assert.equal(nodeRank(s,'bow1'),0);
  const left=treeWater(s).left;assert(left>0);assert(pourWater(s,'bow1'));
  s.run.weapon='sword';assert.equal(nodeRank(s,'sword1'),2);
  assert.deepEqual(treeStats(treeBuild(s)),treeStats(treeBuild(JSON.parse(JSON.stringify(s)))));
}

// Earning --------------------------------------------------------------------
{
  const s=record();
  assert.deepEqual(earnWater(s,'ephesus'),{water:3,talents:0});
  assert.equal(earnWater(s,'ephesus').water,2,'a church is first only once');
  s.tree.water=fullWater;const purse=s.talents;
  const after=earnWater(s,'smyrna');
  assert.equal(after.water,0);assert(after.talents>0);assert.equal(s.talents,purse+after.talents);
  assert.equal(treeWater(s).total,fullWater);
}
// Records from before the tree receive what their victories were worth, once.
{
  const s=newGame('bow');delete s.tree;s.bossKills=5;s.run.clearedChurches=['ephesus','smyrna'];
  const old=normalizeState(JSON.parse(JSON.stringify(s)));
  assert(old.tree.water>=10&&old.tree.water<=fullWater);
  assert.equal(normalizeState(JSON.parse(JSON.stringify(old))).tree.water,old.tree.water);
}
// A damaged or edited record can hold no more than it earned.
{
  const s=record('sword',4);
  s.tree.trunk={edge:9,seventh:1,gideon:1,sling:1,nothing:4,frame:'3'};s.tree.boughs={sword:{sword1:2,sword5:1,sword6:1},other:{}};
  s.tree.fruits=['throne','throne','none',null];
  normalizeTree(s);
  assert(treeWater(s).left>=0);assert.equal(nodeRank(s,'edge'),3);assert.equal(nodeRank(s,'seventh'),0);
  assert.deepEqual(heldFruits(s),[]);
  for(const bad of [null,7,'x',[],{water:-4},{water:NaN},{water:1e9}]){
    const t=record();t.tree=bad;normalizeTree(t);assert(treeWater(t).total>=0&&treeWater(t).total<=fullWater);
  }
}
// Fruit opens from received promises and poured water.
{
  const s=record('sword',fullWater);
  assert.equal(fruitCapacity(s),0);assert.equal(carryFruit(s,'fruit'),false);
  s.promises=['fruit','manna','throne','seal'];
  const order=[...trunkNodes,...boughs.sword.nodes];
  for(const [slots,need] of fruitSlots.entries()){
    while(treeWater(s).used<need){const n=order.find(m=>nodeStatus(s,m.id).canPour);assert(n&&pourWater(s,n.id))}
    assert.equal(fruitCapacity(s),slots+1);
    assert(carryFruit(s,s.promises[slots]));
  }
  assert.equal(carryFruit(s,'seal'),false);assert.equal(carryFruit(s,'pillar'),false,'not yet received');
  assert(treeBuild(s)['fruit:manna']);assert.equal(treeRoomHeal(s,200),10);
  carryFruit(s,'manna');assert.equal(treeRoomHeal(s,200),0);assert(carryFruit(s,'seal'));
}

// Combat ---------------------------------------------------------------------
function fight(tree,{weapon='sword',hp=100,kind='normal',life=1e6,extra={},foes=1,at=[0,1.75]}={}){
  const hero={x:0,z:0,hp,maxHp:100,weapon,secret:'fourth-bell',tree,...extra};
  const room={canWalk:()=>true,practiceDrill:foes===1,hazards:[]};
  const hits=[],texts=new Set(),revived=[],kits=new Set(),shots=new Set();
  const sim=createFight({hero,room,kind,training:false,onHit:h=>hits.push(h),onRevive:x=>revived.push(x)});
  const tick=n=>{for(let i=0;i<n;i++){sim.update(1/60);for(const f of sim.fx){if(f.text)texts.add(f.text);if(f.kit)kits.add(f.kit);if(f.shot)shots.add(f.id)}}};
  tick(30);
  sim.actors.slice(1).filter(a=>a.side!=='hero'&&a.role!=='familiar').forEach((foe,i)=>Object.assign(foe,{hp:life,maxHp:life,x:at[0]+i*.5,z:at[1],anchor:foes===1,kitStunUntil:1e9}));
  const foe=sim.actors.find(a=>a!==hero&&a.maxHp===life);
  assert(foe);
  return {hero,sim,foe,room,hits,texts,kits,shots,revived,tick,
    press(frames,rest=40){sim.attackDown();tick(frames);sim.attackUp();tick(rest)},
    hurt(type='thorns'){room.hazards=[{x:hero.x,z:hero.z,type,r:2}];const before=hero.hp;for(let i=0;i<200&&hero.hp===before;i++)tick(1);room.hazards=[];return before-hero.hp}};
}
const sum=hits=>hits.reduce((n,h)=>n+(h.amount??h.damage??0),0);

{ // An empty tree changes nothing at all.
  const plain=fight(undefined),empty=fight(null);
  for(const f of [plain,empty]){f.press(3);f.press(80);f.sim.useSkill(0);f.tick(60)}
  assert.deepEqual(plain.hits.map(h=>h.damage),empty.hits.map(h=>h.damage));
}
const first=(tree,options)=>{const f=fight(tree,options);f.press(3);const h=f.hits.find(x=>!x.critical);return h.damage};
const near=(value,wanted,slack,what)=>assert(Math.abs(value-wanted)<=slack,what+': '+value+' vs '+wanted);
{ // Damage lines read exactly as their text says.
  const base=first(null,{extra:{damage:20}});
  const line=(tree,ratio,options={})=>near(first(tree,{...options,extra:{damage:20,...options.extra}})/base,ratio,1.01/base,JSON.stringify(tree));
  line({edge:3},1.06);line({'fruit:white_stone':1},1.5);line({'fruit:crown':1},1.05);
  line({greatsword5:1},1.12,{hp:30});line({gideon:1},1.1,{foes:3});line({gideon:1},1,{foes:1});
}
{ // 모아치기 answers.
  const heavy=(tree,options={})=>{const f=fight(tree,{weapon:'greatsword',...options});f.press(130,60);return f};
  const plain=heavy(null),most=f=>Math.max(...f.hits.map(h=>h.damage));
  assert(plain.hits.some(h=>h.chargeLevel===3),'the test holds a full charge');
  assert(most(heavy({greatsword1:2}))>most(plain));
  assert(sum(heavy({greatsword3:1}).hits)>sum(plain.hits));
  assert(sum(heavy({'fruit:iron_rod':1}).hits)>sum(plain.hits));
  const fed=heavy({'fruit:fruit':1},{hp:50});assert.equal(fed.hero.hp,54);
  const seven=fight({greatsword6:1},{weapon:'greatsword'});
  for(let i=0;i<7;i++)seven.press(130,60);
  assert(seven.texts.has('여리고의 함성'));
}
{ // Guarding lines, and a held charge that will not be pushed aside.
  const taken=(tree,charge=false,options={})=>{const f=fight(tree,{weapon:'greatsword',extra:{incomingDamageMultiplier:20},...options});f.hero.hp=f.hero.maxHp=1000;f.tick(20);if(charge){f.sim.attackDown();for(let i=0;i<120&&!f.sim.hud().charging;i++)f.tick(1);assert(f.sim.hud().charging)}return f.hurt()};
  const open=taken(null),held=taken(null,true);

  assert(open>0&&held>0);
  assert(taken({frame:3})<=open);
  assert(taken({greatsword2:1},true)<held&&taken({'fruit:pillar':1},true)<held&&taken({stand:1},true)<held);
}
{ // Standing again.
  const f=fight({rise:1},{hp:1});f.hurt();
  const g=fight({rise:1},{hp:2});g.room.hazards=[{x:0,z:0,type:'thorns',r:2}];g.tick(120);
  assert(g.hero.hp>=1&&g.texts.has('다시 일어서는 의인'));
  const h=fight({'fruit:second_life':1},{hp:2});h.room.hazards=[{x:0,z:0,type:'thorns',r:2}];h.tick(60);
  assert.equal(h.revived.length,1);assert(h.revived[0].tree&&h.hero.treeLifeUsed);
  const spentLife=fight({'fruit:second_life':1},{hp:2,extra:{treeLifeUsed:true}});
  spentLife.room.hazards=[{x:0,z:0,type:'thorns',r:2}];spentLife.tick(200);assert.equal(spentLife.hero.hp,0);
}
{ // 흰 옷 turns the first blow aside, 다시 새 힘을 returns part of the next.
  const f=fight({'fruit:white_robe':1});f.room.hazards=[{x:0,z:0,type:'thorns',r:2}];for(let i=0;i<200&&!f.texts.has('흰 옷')&&f.hero.hp===100;i++)f.tick(1);
  assert.equal(f.hero.hp,100);assert(f.texts.has('흰 옷'));
  const r=fight({rally:2});r.hero.hp=r.hero.maxHp=1000;const lost=r.hurt();assert(lost>2);
  const low=r.hero.hp;for(let i=0;i<4;i++)r.press(3,20);
  assert(r.hero.hp>low&&r.hero.hp-low<=Math.round(lost*.3));
}
{ // 마르지 않는 기름병 pays with life only above a quarter.
  const cast=(tree,hp)=>{const f=fight(tree,{hp,extra:{mana:0}});f.hero.mana=0;const done=f.sim.useSkill(0);f.tick(12);return [done,f]};
  assert.equal(cast(null,100)[0],false);
  const [paid,f]=cast({cruse:1},100);assert(paid&&f.hero.hp<100);
  assert.equal(cast({cruse:1},25)[0],false);
}
{ // Skill answers.
  const f=fight({'fruit:morning_star':1,brook:2});f.sim.useSkill(0);f.tick(90);
  const plain=fight(null);plain.sim.useSkill(0);plain.tick(90);
  assert(sum(f.hits)>sum(plain.hits));
  const bow=fight({bow5:1},{weapon:'bow',at:[0,4]}),bare=fight(null,{weapon:'bow',at:[0,4]});
  for(const b of [bow,bare]){b.sim.useSkill(0);b.tick(110)}
  assert(sum(bow.hits)>sum(bare.hits));
}
{ // Every node and fruit survives a busy fight in its own calling.
  for(const weapon of weapons){
    const all=Object.fromEntries([...trunkNodes,...boughs[weapon].nodes].map(n=>[n.id,n.max]));
    for(const f of fruits)all['fruit:'+f.id]=1;
    const f=fight(all,{weapon,foes:3,kind:'boss',hp:100});
    for(let i=0;i<6;i++){
      f.press(weapon==='wand'?6:3,20);f.press(130,40);f.sim.useSkill(i%2);f.tick(40);
      f.sim.mobilityDown();f.sim.mobilityUp();f.tick(30);if(i%2)f.hurt();
    }
    assert(Number.isFinite(f.hero.hp)&&Number.isFinite(f.hero.mana)&&f.hits.length>0&&f.hits.every(h=>Number.isFinite(h.damage)));
  }
}
// Screens --------------------------------------------------------------------
{
  const page=readFileSync(new URL('../index.source.html',import.meta.url),'utf8');
  assert(page.includes('href="tree.css"')&&page.includes('id="ico-tree"'));
}
console.log('생명나무: 48 branches, 12 fruits, old records and combat verified');
