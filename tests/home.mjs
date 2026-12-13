// node tests/home.mjs
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {newGame,newRun,normalizeState,saveSlot,loadSlot} from '../journey.js';
import {makeHome,homeRecord,furnish,textiles,furnishings,homeAction} from '../hearth.js';
import {makeWorld} from '../world.js';
import {createFight} from '../fight.js';
import {CHURCH_IDS} from '../campaign.js?v=krv1961';
import {townGoal,promenade,destinations} from '../village-streets.js';
import {villageServiceOptions,prepareInVillage} from '../village-care.js';
import {potionCount} from '../potions.js';
const v=makeWorld(),s=newGame(),start=homeRecord(s);
const house=makeHome(s),entry=townGoal(v,'home');
assert.deepEqual(start,{fabric:'cedar',display:'garden',lit:[]});
assert.deepEqual(homeRecord({homeDecor:{display:'bad',fabric:'bad',lit:[null,'not-a-church']}}),start);
assert(!furnish(s,'lit','garden'));assert(!furnish(s,'display','not a style'));
assert(v.canWalk(entry.x,entry.z));
assert.deepEqual(promenade(house,4),[]);assert.deepEqual(promenade(v,4,true),[]);
for(const key of Object.keys(destinations)){
  const p=townGoal(v,key);
  assert(p&&v.findPath(v.spawn.x,v.spawn.z,p.x,p.z).length,key);
}
for(let i=0;i<1300;i++){
  const walkers=promenade(v,i/16);
  assert.equal(walkers.length,5);
  assert(walkers.every(p=>v.canWalk(p.x,p.z,.22)&&Number.isFinite(p.angle)),'walking through a wall');
}
const {spawn}=house;
const hero={...spawn,weapon:'sword',hp:91,maxHp:100,modelScale:.78};
const sim=createFight({kind:'safe',hero,room:house});
for(const station of house.objects){
  assert(house.canWalk(station.x,station.z)&&homeAction(station.type));
  Object.assign(hero,spawn);
  for(let i=0;i<150;i++){
    const dx=station.x-hero.x,dz=station.z-hero.z;
    if(Math.hypot(dx,dz)<.56)break;
    sim.move(dx,dz);sim.update(1/60);
  }
  assert(Math.hypot(station.x-hero.x,station.z-hero.z)<.62,station.type);
  assert(!sim.locked);
}
assert(!house.canWalk(-4,-2)&&!house.canWalk(6,0)&&!house.canWalk(4.7,-1));
const op=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
const storage=new Map();
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{setItem:(k,v)=>storage.set(k,v),getItem:k=>storage.get(k)??null}});
try{
  for(const f of textiles)for(const item of furnishings){
    assert(furnish(s,'fabric',f.id)&&furnish(s,'display',item.id));
    const r=makeHome(s);
    let depth=0,draws=0;
    const g=new Proxy({push(){depth++},pop(){depth--}}, {get(obj,key){return obj[key]||((...args)=>{
      assert(args.every(x=>typeof x!=='number'||Number.isFinite(x)));draws++;
    })}});
    r.draw(g);r.drawDynamic(g,1.7,false,1.7,false);r.drawDynamic(g,2,false,2,true);
    assert(!depth&&draws>200);
    assert(saveSlot(2,s));
    assert.deepEqual(homeRecord(loadSlot(2)),{fabric:f.id,display:item.id,lit:[]});
  }
  s.run.clearedChurches=CHURCH_IDS.slice(0,2);
  s.homeDecor=homeRecord(s);s.run.phase='defeat';assert(newRun(s));assert.equal(s.run.clearedChurches.length,0);
  assert.deepEqual(homeRecord(normalizeState(s)).lit,CHURCH_IDS.slice(0,2));
  assert(saveSlot(1,newGame()));assert.deepEqual(homeRecord(loadSlot(1)),start);
}finally{if(op)Object.defineProperty(globalThis,'localStorage',op);else delete globalThis.localStorage}

// Exercise actual door, vendor and home handlers. Use in-memory controls,
// never calling a real browser's storage or changing the user's progress.
const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');
const buttons=[],state=newGame(),run=state.run;
run.gold=70;run.hp=25;
const ctx={world:v,village:v,place:'village',mode:'world',hero:{hp:25,mana:0},s:state,r:()=>run,transitionAction:null,
  homeRecord,homeAction,townGoal,makeHome,pilgrimName:()=>'돌',maxMana:()=>100,
  potionCount,prepareInVillage,villageServiceOptions,furnish,sound(){},toast(){},save(){},rememberCombatResources(){},
  panel(){ctx.mode='panel';buttons.length=0},action(text,fn){const b={text,fn};buttons.push(b);return b},
  fade:f=>f(),returnWorld(){ctx.mode='world'},scene(w,where,kind,pos){ctx.world=w;assert.equal(kind,'safe');assert(w.canWalk(pos.x,pos.z))}};
runInNewContext(app.slice(app.indexOf('function enterHome()'),app.indexOf('function nearbyAction(o)')),ctx);
ctx.enterHome();assert.equal(ctx.world.interior,'home');ctx.leaveHome();assert.equal(ctx.world,v);
for(const [id,potion,price] of [['spices','heal',14],['vineyard','ward',20]]){
  const before=potionCount(run,potion),gold=run.gold;
  ctx.villageStall(townGoal(v,id));assert(!buttons[0].disabled);
  buttons[0].fn();assert.equal(run.gold,gold-price);assert.equal(potionCount(run,potion),before+1);
}
run.vows={fasting:true};ctx.villageStall(townGoal(v,'spices'));assert(buttons[0].disabled);
run.vows={};ctx.villageStall(townGoal(v,'bakery'));buttons[0].fn();assert.equal(ctx.hero.hp,run.maxHp);
buttons[1].fn();assert.equal(homeRecord(state).display,'table');
console.log('Home, 9 decor combinations, slot retention, merchants, 13 town routes, five walkers and 4 indoor interactions passed.');
