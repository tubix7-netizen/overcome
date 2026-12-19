// Run from npm run check:classic on the assembled historical module tree.
import assert from 'node:assert/strict';
import {readFileSync,copyFileSync,mkdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const root=process.argv[2];
const moduleURL=name=>new URL(name,root);
const {startChurch,visitRoom,clearRoom,newGame,saveSlot,loadSlot,deleteSlot,die,newRun}=await import(moduleURL('journey.js'));
const {migrateLegacySlots}=await import(moduleURL('legacy.js'));
const {mountDuration,mountCooldown}=await import(moduleURL('combat-builds.js'));
const {createFight}=await import(moduleURL('fight.js'));
const app=readFileSync(moduleURL('app.js'),'utf8');
assert.doesNotMatch(app,/lampDraft|lampTrial|flowDemo|showClear|lamp-journey|title-modes|flow-demo|world\.victory/);
assert.match(app,/showScriptureSelection/);
assert.equal(mountCooldown({}),200);
assert.equal(mountDuration({}),30);
assert.equal(readFileSync(moduleURL('wao-web.js'),'utf8').match(/\blocalStorage\b/g)?.length,3);
const {setPilgrim}=await import(moduleURL('journey.js'));
const player=newGame();
assert.equal(setPilgrim(player,{gender:'male',name:'빛07'}),false);
assert(setPilgrim(player,{gender:'female',name:'소망'}));
assert.equal(player.pilgrim.name,'소망');
const seed=new Map([['wao.pilgrimage.slot.1','current'],['wao_slot1','legacy'],['wao-sound','off'],['wao-active','3'],['wao.firstLight.wao-title-mode','campaign']]);
const data=new Map(seed);
const audit=key=>assert.ok(key.startsWith('wao.classic41.'),'cross-edition access: '+key);
globalThis.localStorage={
  getItem(k){audit(k);return data.get(k)??null},
  setItem(k,v){audit(k);data.set(k,String(v))},
  removeItem(k){audit(k);data.delete(k)}
};
migrateLegacySlots();
for(const slot of [1,2,3]){
  assert.equal(loadSlot(slot),null);
  const s=newGame();
  assert.ok(startChurch(s,'ephesus',()=>.2,[]));
  assert.equal(s.run.lamp,undefined);
  const first=s.run.map.rooms.find(q=>q.neighbors.includes(0)&&q.kind==='normal');
  assert.ok(visitRoom(s,first.id));
  assert.ok(saveSlot(slot,s));
  assert.equal(loadSlot(slot).run.phase,'map');
  assert.ok(clearRoom(s,s.run.hp));
  assert.equal(s.run.battleWins,1);
  assert.ok(saveSlot(slot,s));
  const saved=loadSlot(slot);
  assert.equal(saved.run.battleWins,1);
  die(saved);
  assert.ok(newRun(saved));
  assert.equal(saved.run.phase,'hub');
  assert.equal(saved.runRecords[0].rooms,1);
  assert.ok(deleteSlot(slot));
  assert.equal(loadSlot(slot),null);
}
for(const [k,v] of seed)assert.equal(data.get(k),v);
for(const weapon of ['sword','bow','scales','greatsword','wand']){
  const hero={x:0,z:0,weapon};
  const sim=createFight({hero,room:{canWalk:()=>true},kind:'normal'});
  for(let i=0;i<45;i++)sim.update(1/60);
  assert.equal(sim.hud().lamp,false,'the old sanctuary candle is inactive in normal rooms');
  assert.ok(sim.attackDown());
  sim.attackUp();
  for(let i=0;i<30;i++)sim.update(1/60);
  assert.ok(sim.actors.length>1);
}
mkdirSync(moduleURL('tests/'));
for(const test of ['impact-art.mjs','combat-ribbons.mjs','soft-light.mjs']){
  const target=moduleURL('tests/'+test);
  copyFileSync(new URL(test,import.meta.url),target);
  execFileSync(process.execPath,[fileURLToPath(target)],{stdio:'inherit'});
}
console.log('Classic 41: three isolated slots, resume, death, reset, promotion-era combat, five weapons and mount rules passed.');
