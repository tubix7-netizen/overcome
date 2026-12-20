// N=10 node tests/stacks54.mjs
// Same gear, reaction rolls and Laodicea boss. Compare ignoring every
// telegraph with using the regular dodge and skill inputs.
import assert from 'node:assert/strict';
import {fight,forge} from './combat47.mjs';
import {lifeStealPerSecond} from '../gear-builds.js';
import {rollFieldGear,claimFieldGear,compareGear,equipItem,gearStats} from '../equipment.js';
import {newGame} from '../journey.js';

const check=process.argv.includes('--check');
const count=check?2:Number(process.env.N||10),first=check?101:Number(process.env.SEED||101);
assert(Number.isSafeInteger(count)&&count>0&&Number.isSafeInteger(first));
if(check){
  const state=newGame();
  const piece=rollFieldGear(state,()=>.31,{quality:'epic',slot:'armor',family:'warder'});
  piece.aff=[{k:'ls',v:.02},{k:'hp',v:20}];
  assert(claimFieldGear(state,piece));
  const preview=compareGear(state,piece).find(r=>r.key==='lifeStealPerSecond');
  assert(equipItem(state,piece.id));
  assert.equal(preview.after,lifeStealPerSecond(state.run.maxHp,gearStats(state).lifeSteal));
  assert.equal(preview.after,.36);
  assert.equal(lifeStealPerSecond(300,0),0);
  assert.equal(lifeStealPerSecond(300,.10),2.4);
}
function trial(seed,family,react){
  const bow=family==='scout',weapon=bow?'bow':'greatsword';
  const plan={families:Array(6).fill(family),picks:bow?1:4,grade:'epic',
    noDash:!react,kite:react,controls:bow?{attackMode:'draw'}:undefined,
    pilot(sim,hero){
      let holding=false,bossFrames=0,openFrames=0,heldFrames=0;
      const draw=()=>{
        const h=sim.hud();
        if(holding){
          if(h.charge===3){sim.attackUp();holding=false}
          else if(react&&!h.charging&&!h.autoChaining)holding=false;
        }else if(react&&h.weave?.ready&&sim.useSkill(0))return true;
        else if(react&&h.weave?.follow&&sim.useSkill(1))return true;
        else if(!(sim.queuedControls&1))holding=sim.attackDown();
        return true;
      };
      return {
        cast:bow?draw:null,
        frame(){
          const boss=sim.actors.find(e=>e.boss&&e.hp>0);
          if(!boss)return;
          bossFrames++;
          if(boss.exposedUntil>sim.elapsed)openFrames++;
          if(boss.heldDamage>0)heldFrames++;
        },
        summary(){
          assert(bossFrames>0);
          return {exposure:openFrames/bossFrames,waiting:heldFrames/60,ls:hero.lifeSteal};
        }
      };
    }};
  if(bow&&react)plan.weave={trigger:'charge',slots:['scout','scout','basic']};
  const row=fight(6,seed,forge[6],{weapon,kind:'boss',id:5,plan});
  assert(row.hits>0&&row.time>0);
  if(!react&&check){
    // A defensive build can still win with timely inputs. Skipping dodges
    // cannot heal through an entire late boss, or keep it permanently open.
    assert.equal(row.win,0);
    assert(row.wounds>0);
    if(bow)assert(row.exposure<.67&&row.waiting<6);
    else assert(row.hurt<row.max*(1.2+.012*row.time));
  }
  if(!react&&!bow&&check)assert(row.ls>.03);
  if(!react&&bow)assert.equal(row.skills,0);
  return {...row,weapon,react};
}

const rows=[];
for(const family of ['watchman','scout'])for(const react of [false,true]){
  const group=Array.from({length:count},(_,i)=>trial(first+i,family,react));
  rows.push(...group);
  const mean=fn=>group.reduce((total,row)=>total+fn(row),0)/count;
  if(!process.env.JSON)console.log(family,{react,count,wins:mean(r=>r.win)*count,
    hp:mean(r=>100*r.hp/r.max),exposure:mean(r=>100*r.exposure),waiting:mean(r=>r.waiting),
    wounds:mean(r=>r.wounds),skills:mean(r=>r.skills)});
}
if(process.env.JSON)console.log(JSON.stringify(rows));
