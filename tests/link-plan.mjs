// The same 10 Hz player for both sets of paired church trials.
import assert from 'node:assert/strict';
import {gearFamilies} from '../gear-builds.js';
import {fusionFor} from '../weave-paths.js';

export function linkPlan(a,b,layout,kite=false,precise=false){
  const fusion=fusionFor(a,b);
  const families=layout==='mixed'?Object.keys(gearFamilies):layout==='4+2'?[a,a,b,a,b,a]:[a,b,a,b,b,a];
  const weave={trigger:'rhythm',slots:[a,b,'basic']};
  function pilot(sim,hero){
    let lastCommand=0;
    let h,previous,fusions=0,started=0,bossSamples=0,exposed=0;
    assert(hero.familyCounts[a]&&hero.familyCounts[b]);
    function observe(){
      h=sim.hud();
      if(!h.weave)return;
      const {result,used,slots}=h.weave;
      assert(slots[0]===a&&slots[1]===b);
      if(result?.name===fusion.name&&!previous?.result)fusions++;
      if(used&&!previous?.used)started++;
      previous=h.weave;
      for(const e of sim.actors)if(e.boss&&e.hp>0){
        bossSamples++;
        if(e.exposedUntil>sim.elapsed)exposed++;
      }
    }
    function cast(){
      if((hero.weapon==='greatsword'||precise&&hero.weapon==='wand')&&(h.autoChaining||h.charging)){
        if(h.charge>=2)sim.attackUp();
        return true;
      }
      if(!h.weave)return false;
      const ready=i=>h.skillCooldowns[i]<=0&&h.mana>=h.skillCosts[i];
      // In the second policy, leave the next input free during recovery
      // when a continuation, spell or stored charge is ready.
      const command=precise&&hero.weapon==='wand'&&started>lastCommand&&h.weave.wait>0;
      if(sim.queuedControls)return precise;
      if(hero.attackStage)return precise&&!!(h.bladeStep||h.weave.follow&&ready(1)||
        h.weave.ready&&ready(0)||h.bladeStock===3||command);
      if(h.bladeStep&&sim.useSkill(0))return true;
      const use=i=>ready(i)&&sim.useSkill(i);
      if(h.weave.follow)return use(1);
      if(h.weave.ready)return use(0);
      if(command&&sim.attackDown()){lastCommand=started;return true}
      if(h.bladeStock===3)return sim.attackDown();
      if(hero.weapon==='scales'&&h.weave.wait>0)return use(2);
      return false;
    }
    function summary(){
      observe();
      return {started,fusions,bossSamples,exposed,ls:hero.lifeSteal};
    }
    return {observe,cast,summary,guard:()=>!!(h.weave?.followGuard||h.weave?.shield),
      dash:distance=>h.weave?.followDash&&distance<6.5};
  }
  return {families,weave,pilot,kite};
}
