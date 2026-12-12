import {augmentRank,resonances,fusionFor,fusionBonusFor,heldAugments} from './augments.js';

// Runtime for 각성 cards. The skill kit forwards combat events here
// (basic strikes, charged releases, skill casts and hits, kills) and each
// held awakening reshapes what happens next.
const TAU=Math.PI*2;
const FIRE='#ff9e60',FROST='#9fe6ff',STORM='#d9c2ff',LIGHT='#ffe08a',SPIRIT='#a5f4c8',WIND='#bdf5e6';
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const facing=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
const low=e=>!e.boss;

export function createAugmentEngine(ctx){
  const {api,hero,enemies,now,burst,visual,drop,spawn}=ctx;
  const rank=id=>augmentRank(hero,id);
  const mageRank=id=>hero.weapon==='scales'?rank(id):0;
  const resonant=element=>resonances(hero).includes(element);
  const state={surgeUntil:-1,manaWardUntil:-1,fusionHits:0,fusionReady:0,firstFusionReady:false,basicCount:0,graceHits:0,lastCast:[0,0],siphon:0,wardUntil:-1,hasteUntil:-1,hasteCrit:false,
    frostAuraUntil:-1,frostAura:null,sanctum:null,staticReady:0,chainReady:0,souls:0,soulBoost:0,soulBoostUntil:-1,soulGuard:0,soulGuardUntil:-1,dawnHits:0,charges:0,chargedUntil:-1};
  let fusing=null;
  let wings=null;
  const spiritScale=()=>resonant('spirit')?1.3:1;

  // Damage that comes from an awakening never triggers awakenings again.
  function strike(e,amount,angle,push,{tint,element=null,impact='force',stun=0,tick=false}={}){
    if(!(e.hp>0))return false;
    const before=e.hp-(e.heldDamage||0);
    api.damageEnemy(e,amount,angle,push,false,'skill',false,{aug:true,kit:'aug',color:tint,element,impactStyle:impact,kitTick:tick,look:fusing||tintElement[tint]||null});
    const landed=e.hp-(e.heldDamage||0)<before;
    if(landed&&stun>0&&e.hp>0&&low(e))e.kitStunUntil=Math.max(e.kitStunUntil||0,now()+stun);
    return landed;
  }
  // Mastery flair: the deeper an element is trained, the grander every
  // awakening of that element looks, and at the third rank each element adds
  // its own signature move on top (a whirlwind, a lingering flame, ...).
  const tintElement={[FIRE]:'fire',[FROST]:'frost',[STORM]:'storm',[LIGHT]:'light',[SPIRIT]:'spirit',[WIND]:'wind'};
  const flairReady={},signatureReady={};
  function elementMastery(element){
    let best=0;
    for(const entry of heldAugments(hero))if(entry.element===element)best=Math.max(best,entry.rank);
    return best;
  }
  function flair(tint,at,radius,amount=0){
    const element=tintElement[tint];
    if(!element||!at)return;
    const mastery=elementMastery(element),t=now();
    if(mastery<2||(flairReady[element]||0)>t)return;
    flairReady[element]=t+.14;
    const grand=mastery>=3,r=radius*(grand?1.25:1.05),{x,z}=at,angle=hero.angle;
    switch(element){
      case 'fire':burst('flameRing',x,z,r,.45,FIRE);if(grand)api.effect('eruption',x,z,r*.9,.55,FIRE,{side:'hero'});break;
      case 'frost':burst('frostWave',x,z,r,.4,FROST);if(grand)burst('crack',x,z,r*1.1,.6,FROST,{angle});break;
      case 'storm':burst('thunder',x,z,r*.8,.4,STORM,{small:!grand});if(grand)burst('nova',x,z,r*.9,.3,STORM);break;
      case 'light':burst('nova',x,z,r,.45,LIGHT);if(grand)api.effect('radiance',x,z,r,.6,LIGHT,{side:'hero'});break;
      case 'spirit':burst('echo',x,z,r,.45,SPIRIT);if(grand)burst('nova',x,z,r*.8,.4,SPIRIT);break;
      case 'wind':burst('feathers',x,z,r,.4,WIND);if(grand)burst('fan',x,z,r*1.2,.35,WIND,{angle,spread:1.2});break;
    }
    if(resonant(element))burst('fusion',x,z,r*.7,.45,tint,{second:'#ffffff'});
    if(!grand||!(amount>0)||(signatureReady[element]||0)>t)return;
    signatureReady[element]=t+2.6;
    const spot={x,z},P=amount;
    switch(element){
      case 'fire':ctx.lavaPool(spot,P*.12,2.5);break;
      case 'frost':slowArea(spot,r*1.2,.4,2.2);burst('frostWave',x,z,r*1.4,.6,FROST);break;
      case 'storm':{const [first]=nearestFoes(spot,4,1);if(first)chain(first,P*.35,2);break;}
      case 'light':spawn({at:t+.35,step(){
        if(now()<this.at)return true;
        burst('nova',x,z,r*1.15,.4,LIGHT);blast(spot,r*1.15,P*.3,{tint:LIGHT,push:.3,noFlair:true});return false}});break;
      case 'spirit':wisps(spot,2,P*.3,SPIRIT);break;
      case 'wind':gust(spot,P*.4);break;
    }
  }
  // A small whirlwind that drags foes inward: the wind's third-rank signature.
  function gust(at,P){
    const view=visual('cyclone',{x:at.x,z:at.z,radius:1.2,color:WIND});
    const until=now()+1.4,angle=hero.angle,spot={...at};let tick=now();
    spawn({step(dt){
      const nx=spot.x+Math.sin(angle)*2.2*dt,nz=spot.z+Math.cos(angle)*2.2*dt;
      if(api.walkable(nx,nz,.3)){spot.x=nx;spot.z=nz}
      view.x=spot.x;view.z=spot.z;view.progress=1-(until-now())/1.4;
      for(const e of enemies){
        if(!(e.hp>0)||!low(e)||e.anchor)continue;
        const d=dist(e,spot);if(d>2.6||d<.45)continue;
        const pull=Math.min(d-.4,dt*2.2);api.shift(e,(spot.x-e.x)/d*pull,(spot.z-e.z)/d*pull,e.radius??.4);
      }
      if(now()>=tick){tick+=.3;blast(spot,1.3,P*.2,{tint:WIND,impact:'slash',push:0,tick:true,noFlair:true})}
      if(now()<until)return true;
      drop(view);return false;
    }});
  }
  function blast(center,radius,amount,options={}){
    if(!options.tick&&!options.noFlair)flair(options.tint,center,radius,amount);
    api.breakNear(center.x,center.z,radius);
    for(const e of enemies){
      if(!(e.hp>0)||options.skip?.has(e))continue;
      if(dist(e,center)>radius+(e.hurtRadius??e.radius??.4)||!api.freeLine(center,e))continue;
      strike(e,amount,dist(e,center)>.05?facing(center,e):hero.angle,e.boss?.1:options.push??.5,options);
      options.each?.(e);
    }
  }
  function nearestFoes(from,range,count,skip=new Set()){
    return enemies.filter(e=>e.hp>0&&!skip.has(e)&&dist(e,from)<=range&&api.freeLine(from,e))
      .sort((a,b)=>dist(a,from)-dist(b,from)).slice(0,count);
  }
  function chain(from,amount,count,{stun=0,conductive=false}={}){
    const storm=resonant('storm');
    let source=from;const touched=new Set([from]);
    for(let j=0;j<count+(storm?1:0);j++){
      const [next]=nearestFoes(source,5.5,1,touched);
      if(!next)break;
      api.effect('shock',source.x,source.z,.5,.32,STORM,{side:'hero',toX:next.x,toZ:next.z,link:j});
      if(j===0)flair(STORM,next,1.1);
      const hit=strike(next,amount*(storm?1.2:1),facing(source,next),.1,{tint:STORM,element:'shock',impact:'shock',stun});
      if(hit&&conductive)next.kitStormUntil=now()+2;
      touched.add(next);source=next;
    }
  }
  function chill(e,seconds){
    if(!(e.hp>0))return;
    if(api.chill)api.chill(e,seconds);
    else e.chill=Math.max(e.chill||0,seconds);
  }
  function burnScale(){return resonant('fire')?1.4:1}
  function ready(e,key,gap){
    e.kitProc??={};
    if((e.kitProc[key]||0)>now())return false;
    e.kitProc[key]=now()+gap;
    return true;
  }
  function fireBlast(at,radius,amount,{lingering=0}={}){
    burst('nova',at.x,at.z,radius,.45,FIRE);
    api.effect('eruption',at.x,at.z,radius*.8,.5,FIRE,{side:'hero'});
    blast(at,radius,amount,{tint:FIRE,element:'fire',impact:'fire',push:.6});
    if(lingering)ctx.lavaPool(at,amount*.18,lingering);
  }
  function ahead(angle,distance){return api.step(hero,angle,distance,.2,true)}

  // Fusions: two awakenings on one tool create a new move ------------------
  function slowArea(at,radius,amount,seconds){
    for(const e of enemies)if(e.hp>0&&dist(e,at)<=radius+(e.radius??.4)){
      e.kitSlow=Math.max(e.kitSlowUntil>now()?e.kitSlow||0:0,amount);
      e.kitSlowUntil=Math.max(e.kitSlowUntil||0,now()+seconds);
    }
  }
  function wisps(at,count,power,tint){
    for(let i=0;i<count;i++)ctx.launchWisp(at,i*TAU/count+Math.random()*.4,power,0,i,2,{aug:true});
  }
  function fuse(slot,at,P){
    const form=fusionFor(hero,slot);
    if(!form||!at)return;
    const point={x:at.x,z:at.z};
    fusing=form.key;
    try{fuseCast(form,point,P)}finally{fusing=null}
    const bonus=fusionBonusFor(hero,slot);
    if(bonus)completeFusion(slot,bonus,point,at,P);
  }
  // Maxing both cards adds a second beat to the existing combination.
  // Follow-ups are awakening damage, never new weapon or skill triggers.
  function completeFusion(slot,bonus,point,target,P){
    const announce=at=>api.effect('text',at.x,at.z-.65,1,.7,LIGHT,{text:bonus.name});
    if(slot==='basic'){
      for(const side of [-1,1])spawn({at:now()+(side<0?.11:.26),step(){
        if(now()<this.at)return true;
        if(!(target?.hp>0)||!api.freeLine(point,target))[target]=nearestFoes(point,5,1);
        const p=target||point,angle=facing(hero,p);
        if(side<0)announce(p);
        api.effect('slash',p.x,p.z,1.35,.22,LIGHT,{side:'hero',weapon:'sword',direction:side,angle:angle+side*.65,
          combo:1,sweep:2.4,skill:1,weight:.75,modelScale:1,contactInstant:true});
        if(target)strike(target,P*.22,angle,.1,{tint:LIGHT,impact:'slash'});
        return false;
      }});
    }else if(slot==='charge'){
      spawn({at:now()+.25,step(){
        if(now()<this.at)return true;
        announce(point);
        burst('slam',point.x,point.z,3.6,.5,WIND,{echo:true});
        blast(point,3.6,P*.48,{tint:WIND,stun:1,push:.5,noFlair:true});
        api.cue('impact',.7,point);
        return false;
      }});
    }else if(slot==='first'){
      const marker=visual('target',{...point,radius:2.5,color:LIGHT});
      spawn({at:now()+.45,step(){
        marker.progress=1-(this.at-now())/.45;
        if(now()<this.at)return true;
        drop(marker);announce(point);
        burst('thunder',point.x,point.z,2.5,.5,LIGHT,{heavy:true});
        api.effect('radiance',point.x,point.z,2.5,.6,LIGHT,{side:'hero'});
        blast(point,2.5,P*.7,{tint:LIGHT,push:.3,noFlair:true});
        api.recoverMana(8);
        api.cue('impact',.8,point);
        return false;
      }});
    }else if(slot==='second'){
      announce(point);
      api.dash.add(1);
      if(wings)drop(wings.view);
      wings={until:now()+4,view:visual('shield',{...point,radius:1.5,color:LIGHT})};
      burst('feathers',point.x,point.z,1.7,.5,LIGHT,{soft:true});
    }
  }
  function fuseCast(form,point,P){
    burst('fusion',point.x,point.z,1.4,.6,elementColor(form.elements[0]),{second:elementColor(form.elements[1])});
    api.effect('text',point.x,point.z+.3,1,.7,elementColor(form.elements[1]),{text:form.name});
    switch(form.key){
      case 'fire+frost':
        api.effect('steam',point.x,point.z,2.4,.8,'#ffffff',{side:'hero'});
        blast(point,2.4,P*.8,{tint:'#ffffff',impact:'force',push:.4});slowArea(point,2.4,.5,2);break;
      case 'fire+storm':{
        const [first]=nearestFoes(point,4,1);
        if(first){strike(first,P*.5,0,.1,{tint:FIRE,element:'shock',impact:'shock'});ctx.burn(first,P*.15*burnScale(),3,'fusion');chain(first,P*.5,3)}
        for(const e of nearestFoes(point,6,4))ctx.burn(e,P*.15*burnScale(),3,'fusion');
        break;}
      case 'fire+light':fireBlast(point,2.2,P);burst('nova',point.x,point.z,2.2,.45,LIGHT);break;
      case 'fire+spirit':wisps(point,3,P*.45,FIRE);for(const e of nearestFoes(point,5,3))ctx.burn(e,P*.12*burnScale(),3,'fusion');break;
      case 'fire+wind':tornado(point,P);break;
      case 'frost+storm':
        burst('thunder',point.x,point.z,1.6,.45,STORM,{small:true});
        for(const e of nearestFoes(point,2.6,6)){
          if(e.chill>0){burst('frostWave',e.x,e.z,1.2,.35,FROST);strike(e,P*1.1,facing(point,e),.4,{tint:FROST,element:'shock',impact:'frost',stun:.7})}
          else{chill(e,2);strike(e,P*.4,facing(point,e),.2,{tint:STORM,element:'shock',impact:'shock'})}
        }
        break;
      case 'frost+light':
        burst('frostWave',point.x,point.z,2,.45,FROST);
        blast(point,2,P*.6,{tint:FROST,impact:'frost',push:.2,each:e=>chill(e,2)});
        spawn({at:now()+.5,step(){
          if(now()<this.at)return true;
          burst('nova',point.x,point.z,2.2,.4,LIGHT);blast(point,2.2,P*.45,{tint:LIGHT,push:.4});
          return false;}});
        break;
      case 'frost+spirit':wisps(point,2,P*.5,FROST);burst('frostWave',point.x,point.z,2,.4,FROST);for(const e of nearestFoes(point,2.2,8))chill(e,2);break;
      case 'frost+wind':blizzard(point,P);break;
      case 'light+storm':spawn({at:now()+.35,step(){
        if(now()<this.at)return true;
        burst('thunder',point.x,point.z,1.7,.5,LIGHT,{heavy:true});
        blast(point,1.7,P*1.4,{tint:LIGHT,element:'shock',impact:'shock',push:.5});api.cue('impact',.9,point,0,'heavy');
        return false;}});break;
      case 'spirit+storm':{
        const [first]=nearestFoes(point,5,1);
        if(first){
          strike(first,P*.35,0,.1,{tint:STORM,element:'shock',impact:'shock'});chain(first,P*.35,3);
          spawn({at:now()+.5,step(){
            if(now()<this.at)return true;
            if(first.hp>0){burst('echo',first.x,first.z,1,.35,SPIRIT);strike(first,P*.3*spiritScale(),0,.1,{tint:SPIRIT,impact:'spirit'});chain(first,P*.3*spiritScale(),3)}
            return false;}});
        }
        break;}
      case 'storm+wind':{
        const [first]=nearestFoes(point,6,1);
        if(first){strike(first,P*.35,0,.6,{tint:STORM,element:'shock',impact:'shock'});chain(first,P*.35,5)}
        burst('slam',point.x,point.z,2.2,.4,WIND,{echo:true});break;}
      case 'light+spirit':
        hero.hp=Math.min(hero.maxHp,hero.hp+Math.max(1,Math.round(hero.maxHp*.03)));
        burst('nova',point.x,point.z,2,.45,LIGHT);burst('echo',point.x,point.z,1.6,.4,SPIRIT);
        blast(point,2,P*.7*spiritScale(),{tint:LIGHT,impact:'spirit',push:.3});break;
      case 'light+wind':
        burst('slam',point.x,point.z,2.6,.4,LIGHT,{echo:true});
        blast(point,2.6,P*.55,{tint:LIGHT,push:1.2});slowArea(point,2.6,.4,1.5);break;
      case 'spirit+wind':wisps(point,4,P*.38,SPIRIT);break;
      case 'fire+fire':fireBlast(point,2.4,P*1.2,{lingering:2});for(const e of nearestFoes(point,2.6,8))ctx.burn(e,P*.2*burnScale(),3,'fusion');break;
      case 'frost+frost':
        burst('frostWave',point.x,point.z,2.4,.5,FROST);
        blast(point,2.4,P*.6,{tint:FROST,impact:'frost',push:.2,each:e=>{chill(e,2.5);if(low(e))e.kitStunUntil=Math.max(e.kitStunUntil||0,now()+1)}});break;
      case 'storm+storm':
        nearestFoes(point,7,3).forEach((e,i)=>spawn({at:now()+.1+i*.15,step(){
          if(now()<this.at)return true;
          burst('thunder',e.x,e.z,1.2,.4,STORM,{small:true});blast(e,1.2,P*.6,{tint:STORM,element:'shock',impact:'shock',push:.3});
          return false;}}));
        break;
      case 'light+light':
        burst('nova',point.x,point.z,2.8,.5,LIGHT);blast(point,2.8,P*.9,{tint:LIGHT,push:.5});
        hero.hp=Math.min(hero.maxHp,hero.hp+Math.max(1,Math.round(hero.maxHp*.02)));break;
      case 'spirit+spirit':wisps(point,5,P*.32,SPIRIT);break;
      case 'wind+wind':
        burst('slam',point.x,point.z,3,.45,WIND,{echo:true});blast(point,3,P*.7,{tint:WIND,push:1.1});ctx.addSpeed(.25,2);break;
    }
  }
  function elementColor(id){return {fire:FIRE,frost:FROST,storm:STORM,light:LIGHT,spirit:SPIRIT,wind:WIND}[id]||LIGHT}
  function tornado(at,P){
    const view=visual('cyclone',{x:at.x,z:at.z,radius:1.5,color:FIRE});
    const until=now()+1.8,angle=hero.angle,spot={...at};let tick=now();
    spawn({step(dt){
      const nx=spot.x+Math.sin(angle)*1.6*dt,nz=spot.z+Math.cos(angle)*1.6*dt;
      if(api.walkable(nx,nz,.3)){spot.x=nx;spot.z=nz}
      view.x=spot.x;view.z=spot.z;view.progress=1-(until-now())/1.8;
      for(const e of enemies){
        if(!(e.hp>0)||!low(e)||e.anchor)continue;
        const d=dist(e,spot);if(d>3.2||d<.5)continue;
        const pull=Math.min(d-.45,dt*2.6);api.shift(e,(spot.x-e.x)/d*pull,(spot.z-e.z)/d*pull,e.radius??.4);
      }
      if(now()>=tick){tick+=.25;blast(spot,1.6,P*.18,{tint:FIRE,element:'fire',impact:'fire',push:0,tick:true,each:e=>ctx.burn(e,P*.1*burnScale(),2,'fusion')})}
      if(now()<until)return true;
      drop(view);return false;
    }});
  }
  function blizzard(at,P){
    const view=visual('frostAura',{x:at.x,z:at.z,radius:2.4,color:FROST});
    const until=now()+2.5;let tick=now();
    spawn({step(){
      view.progress=1-(until-now())/2.5;
      if(now()>=tick){tick+=.3;blast(at,2.4,P*.15,{tint:FROST,impact:'frost',push:0,tick:true,each:e=>chill(e,1.2)})}
      if(now()<until)return true;
      drop(view);return false;
    }});
  }

  // Basic attacks and charged releases ------------------------------------
  function onStrike({angle,amount,level,foe}){
    if(level===0){
      state.basicCount++;
      const stat=rank('static-edge');
      if(stat>=3&&state.basicCount%3===0&&foe?.hp>0)chain(foe,amount*.6,3);
      return;
    }
    const target=foe?.hp>0&&dist(hero,foe)<8?{x:foe.x,z:foe.z}:ahead(angle,2.6);
    fuse('charge',target,amount*(.5+.15*level));
    const blastRank=rank('blast-charge');
    if(blastRank&&level>=2){
      spawn({at:now()+.12,step(){
        if(now()<this.at)return true;
        fireBlast(target,2.2+(blastRank>=3?.8:0),amount*.7*(blastRank>=3?1.4:1),{lingering:blastRank>=2?3:0});
        api.cue('impact',.7,target);
        return false;
      }});
    }
    const frostRank=rank('frost-charge');
    if(frostRank){
      burst('frostWave',hero.x,hero.z,2.8,.5,FROST);
      for(const e of enemies){
        if(!(e.hp>0)||dist(e,hero)>2.8+(e.radius??.4)||!api.freeLine(hero,e))continue;
        chill(e,2);
        if(frostRank>=2)strike(e,amount*.5,facing(hero,e),.4,{tint:FROST,impact:'frost'});
        if(frostRank>=3&&level>=3&&low(e))e.kitStunUntil=Math.max(e.kitStunUntil||0,now()+1);
      }
    }
    const dash=rank('dash-charge');
    if(dash&&!ctx.buff.motion){
      const length=3+(dash>=3?1.5:0),from={x:hero.x,z:hero.z},hit=new Set();
      ctx.startMotion({angle,length,duration:.15,ease:true,recover:.03,grace:.1,dash:true,
        onStep(a,b){
          if(dash<2)return;
          for(const e of enemies){
            if(!(e.hp>0)||hit.has(e)||dist(e,b)>1.1+(e.radius??.4)||!api.freeLine(b,e))continue;
            hit.add(e);strike(e,amount*.5,angle,.5,{tint:WIND,impact:'slash'});
          }
        },
        onEnd(){
          burst('thrust',from.x,from.z,1,.35,WIND,{toX:hero.x,toZ:hero.z,angle,echo:true});
          if(dash>=3){burst('slam',hero.x,hero.z,2.4,.4,WIND,{echo:true});blast(hero,2.4,amount*.6,{tint:WIND,push:.8})}
        }});
    }
    const swift=rank('swift-charge');
    if(swift&&level>=3){
      api.dash.add(1);
      if(swift>=3)api.invulnerable(.6);
    }
  }

  // Contacts -----------------------------------------------------------------
  function onHit(e,kind,maneuver,points){
    if(maneuver?.aug||!(points>0))return;
    if(kind==='weapon'&&!maneuver?.shot?.familiar){
      const level=maneuver?.level||0;
      if(level===0)onBasicHit(e,points,maneuver);
      else onChargedHit(e,points,level);
    }
    const slot=maneuver?.kitSlot;
    if(slot===0)onArtHit(e,points);
  }
  function onChargedHit(e,points,level){
    const overload=mageRank('overload-charge');
    if(overload&&level>=2&&ready(e,'overload',.8)){
      const times=overload>=2?3:2,power=points*(overload>=3?.8:.5);
      for(let k=1;k<=times;k++)spawn({at:now()+.4*k,step(){
        if(now()<this.at)return true;
        if(!(e.hp>0))return false;
        burst('thunder',e.x,e.z,1.1,.4,STORM,{small:true});
        blast(e,1.1,power,{tint:STORM,element:'shock',impact:'shock',push:.15});
        api.cue('impact',.5,e);
        return false;
      }});
    }
    const soul=rank('soul-charge');
    if(soul>=2&&ready(e,'soul',.2))api.recoverMana(4);
    const current=rank('thunder-charge');
    if(current&&level>=2&&ready(e,'current',.3)){
      const count=level>=3&&current>=3?3:current>=2?2:1;
      const stun=current>=3&&level>=3?.6:0;
      chain(e,points*.45,count,{stun});
      if(stun&&low(e)&&e.hp>0)e.kitStunUntil=Math.max(e.kitStunUntil||0,now()+stun);
    }
    const kiln=rank('meteor-charge');
    if(kiln&&(level>=3||kiln>=3&&level>=2)){
      burst('nova',e.x,e.z,.9,.3,FIRE);
      ctx.burn(e,points*.22*(kiln>=3?1.5:1)*burnScale(),4,'sear');
    }
    const brand=rank('split-charge');
    if(brand&&e.hp>0){
      if(e.kitBrand)drop(e.kitBrand.view);
      e.kitBrand={until:now()+6,power:points*.7*(brand>=3?1.6:1),view:visual('brand',{x:e.x,z:e.z,color:LIGHT,target:e})};
    }
  }
  function onBasicHit(e,points,maneuver){
    const angle=facing(hero,e);
    const arcane=mageRank('arcane-edge');
    if(arcane&&maneuver?.shot){
      e.kitArcane=(e.kitArcaneUntil>now()?e.kitArcane||0:0)+1;e.kitArcaneUntil=now()+4;
      api.effect('impact',e.x,e.z,.5+.15*e.kitArcane,.25,STORM,{side:'hero',height:1.3});
      if(e.kitArcane>=(arcane>=3?2:3)){
        e.kitArcane=0;
        burst('thunder',e.x,e.z,1,.4,STORM,{small:true});
        api.effect('text',e.x,e.z+.3,.8,.5,STORM,{text:'마력 폭발'});
        if(arcane>=2)blast(e,1.6,points*1.2,{tint:STORM,element:'shock',impact:'shock',push:.4});
        else strike(e,points*1.2,angle,.3,{tint:STORM,element:'shock',impact:'shock'});
      }
    }
    const dawn=rank('dawn-edge');
    if(dawn&&++state.dawnHits%3===0){
      const radius=dawn>=3?2:1.4;
      burst('nova',e.x,e.z,radius,.35,LIGHT);
      blast(e,radius,points*.8*(dawn>=3?1.6:1),{tint:LIGHT,push:.35,each:foe=>{if(dawn>=2)foe.kitDawnUntil=now()+3}});
    }
    if(state.charges>0&&state.chargedUntil>now()&&ready(e,'charged',.1)){
      state.charges--;
      chain(e,points*.6,2,{stun:rank('thunder-step')>=3?.5:0});
    }
    const gather=rank('spirit-edge');
    if(gather)state.souls=Math.min(gather>=2?8:5,state.souls+1);
    if(++state.fusionHits%3===0&&now()>=state.fusionReady&&fusionFor(hero,'basic')){
      state.fusionReady=now()+.6;fuse('basic',e,points*2.2);
    }
    const ember=rank('ember-edge');
    if(ember)ctx.burn(e,points*.4*(ember>=3?1.6:1)*burnScale(),3,'ember');
    const frost=rank('frost-edge');
    if(frost){
      if(frost>=2&&e.chill>0&&ready(e,'shard',.35)){
        burst('frostWave',e.x,e.z,1.6,.35,FROST);
        blast(e,1.6,points*.7*(frost>=3?1.5:1),{tint:FROST,impact:'frost',push:.3});
      }
      chill(e,frost>=3?2:1.2);
    }
    const stat=rank('static-edge');
    if(stat&&now()>=state.staticReady&&Math.random()<(stat>=2?.4:.25)){
      state.staticReady=now()+.15;
      chain(e,points*.6,stat>=2?3:2);
    }
    const echo=rank('echo-edge');
    if(echo){
      const power=points*(echo>=2?.65:.45)*spiritScale();
      for(const delay of echo>=3?[.35,.7]:[.35])spawn({at:now()+delay,step(){
        if(now()<this.at)return true;
        if(e.hp>0){burst('echo',e.x,e.z,1,.35,SPIRIT);strike(e,power,angle,.15,{tint:SPIRIT,impact:'spirit'})}
        return false;
      }});
    }
    const grace=rank('grace-edge');
    if(grace){
      api.recoverMana(grace>=2?2.5:1.5);
      if(++state.graceHits%8===0)hero.hp=Math.min(hero.maxHp,hero.hp+(grace>=2?3:2));
      if(grace>=3)api.skillReady[0]=Math.max(now(),api.skillReady[0]-.25);
    }
    const gale=rank('gale-edge');
    if(gale>=3&&low(e))api.impulse(e,angle,2.6);
    if(e.kitMark&&e.kitMark.until>now()){
      const mark=e.kitMark;e.kitMark=null;drop(mark.view);
      burst('nova',e.x,e.z,1.6,.4,SPIRIT);
      strike(e,mark.power,angle,.4,{tint:SPIRIT,impact:'spirit'});
      if(rank('mark-art')>=2)blast(e,1.9,mark.power*.5,{tint:SPIRIT,impact:'spirit',push:.3,skip:new Set([e])});
      api.cue('impact',.7,e);
    }
    if(state.hasteCrit)state.hasteCrit=false;
  }
  function onArtHit(e,points){
    const A=state.lastCast[0]||points;
    if(e.kitBrand&&e.kitBrand.until>now()){
      const mark=e.kitBrand,brand=rank('split-charge');e.kitBrand=null;drop(mark.view);
      burst('nova',e.x,e.z,1.8,.45,LIGHT);
      strike(e,mark.power,facing(hero,e),.4,{tint:LIGHT});
      if(brand>=2)blast(e,2,mark.power*.5,{tint:LIGHT,push:.3,skip:new Set([e])});
      if(brand>=3)api.recoverMana(4);
      api.cue('impact',.7,e);
    }
    // A companion carried into this room can attack before a new cast.
    if(state.firstFusionReady){state.firstFusionReady=false;fuse('first',e,A*.9)}
    const brand=rank('brand-art');
    if(brand)ctx.burn(e,A*.25*(brand>=3?1.6:1)*burnScale(),4,'brand');
    const frost=rank('frost-art');
    if(frost&&ready(e,'frostArt',.4)){
      if(e.chill>0){
        burst('frostWave',e.x,e.z,frost>=2?1.8:1,.4,FROST);
        if(frost>=2)blast(e,1.8,A*.5,{tint:FROST,impact:'frost',push:.3,stun:frost>=3?1:0});
        else strike(e,A*.5,facing(hero,e),.3,{tint:FROST,impact:'frost',stun:frost>=3?1:0});
      }
      chill(e,2.5);
    }
    const storm=rank('storm-art');
    if(storm&&ready(e,'stormArt',.5)){
      chain(e,A*.35,storm>=2?3:2,{conductive:storm>=3});
      if(storm>=3)e.kitStormUntil=now()+2;
    }
    const siphon=rank('siphon-art');
    if(siphon&&state.siphon>0){
      const gain=Math.min(state.siphon,siphon>=2?3:2);
      state.siphon-=gain;api.recoverMana(gain);
    }
    const mark=rank('mark-art');
    if(mark&&e.hp>0){
      if(e.kitMark)drop(e.kitMark.view);
      e.kitMark={until:now()+6,power:A*.6*(mark>=3?1.6:1)*spiritScale(),view:visual('brand',{x:e.x,z:e.z,color:SPIRIT,target:e})};
    }
  }

  // Skill casts --------------------------------------------------------------
  function onCast(slot,A,from){
    state.lastCast[slot]=A;
    if(slot===0){
      const surge=mageRank('surge-art');
      if(surge){state.surgeUntil=now()+(surge>=2?6:4);burst('nova',hero.x,hero.z,1.2,.35,LIGHT)}
      state.siphon=rank('siphon-art')>=2?18:12;state.firstFusionReady=true;
      if(state.souls>0){
        state.soulBoost=state.souls;state.soulBoostUntil=now()+1.6;
        if(rank('spirit-edge')>=3)api.recoverMana(state.souls*2);
        burst('echo',hero.x,hero.z,1+.1*state.souls,.4,SPIRIT);
        state.souls=0;
      }
      const echo=rank('echo-art');
      if(echo){
        const at={x:hero.x,z:hero.z};
        for(const delay of echo>=3?[.8,1.6]:[.8])spawn({at:now()+delay,step(){
          if(now()<this.at)return true;
          burst('echo',at.x,at.z,2.6,.5,SPIRIT);
          blast(at,2.6,A*.7*(echo>=2?1.4:1)*spiritScale(),{tint:SPIRIT,impact:'spirit',push:.5});
          api.cue('impact',.6,at);
          return false;
        }});
      }
      const ward=rank('ward-art');
      if(ward){
        state.wardUntil=now()+(ward>=2?3:2);
        burst('frostWave',hero.x,hero.z,1.4,.35,FROST);
        if(ward>=3){burst('frostWave',hero.x,hero.z,2.6,.45,FROST);blast(hero,2.6,A*.3,{tint:FROST,impact:'frost',push:1,each:e=>chill(e,2)})}
      }
      return;
    }
    fuse('second',{x:hero.x,z:hero.z},A*.9);
    const leap=mageRank('mana-step');
    if(leap){
      api.recoverMana(leap>=2?25:15);state.manaWardUntil=now()+2;
      burst('thunder',from.x,from.z,1,.35,STORM,{small:true});
      if(leap>=3)blast(from,2.4,A*.6,{tint:STORM,element:'shock',impact:'shock',push:.9});
    }
    const flare=rank('flare-step');
    if(flare)fireBlast(from,2.4,A*.7,{lingering:flare>=2?3:0});
    const frost=rank('frost-step');
    if(frost){
      burst('frostWave',hero.x,hero.z,3,.5,FROST);
      for(const e of enemies)if(e.hp>0&&dist(e,hero)<=3+(e.radius??.4)){
        chill(e,2);
        if(frost>=3&&low(e)&&ready(e,'freeze',3))e.kitStunUntil=Math.max(e.kitStunUntil||0,now()+1);
      }
      if(frost>=2){
        state.frostAuraUntil=now()+2;
        if(!state.frostAura)state.frostAura=visual('frostAura',{radius:2,color:FROST});
      }
    }
    const charged=rank('thunder-step');
    if(charged){
      state.charges=charged>=2?5:3;state.chargedUntil=now()+8;
      burst('thunder',hero.x,hero.z,1,.35,STORM,{small:true});api.cue('shock',.5,hero);
    }
    const guard=rank('mirror-step');
    if(guard){
      state.soulGuard=guard>=3?2:1;state.soulGuardUntil=now()+4;
      burst('echo',hero.x,hero.z,1.3,.4,SPIRIT);
    }
    const haste=rank('haste-step');
    if(haste){
      const seconds=haste>=2?4:3;
      state.hasteUntil=now()+seconds;state.hasteCrit=haste>=3;
      ctx.addSpeed(.3,seconds);
      burst('feathers',hero.x,hero.z,1.4,.45,WIND,{soft:true});
    }
    const refresh=rank('refresh-step');
    if(refresh){
      api.dash.add(1);
      api.skillReady[0]=Math.max(now(),api.skillReady[0]-(refresh>=2?2.5:1.5));
      if(refresh>=3)api.recoverMana(10);
    }
    const sanctuary=rank('sanctuary-step');
    if(sanctuary){
      api.invulnerable(.8);
      const heal=Math.max(1,Math.round(hero.maxHp*(sanctuary>=2?.05:.03)));
      hero.hp=Math.min(hero.maxHp,hero.hp+heal);
      api.effect('text',hero.x,hero.z,1,.6,'#9cffb6',{text:'+'+heal});
      if(sanctuary>=3){
        if(state.sanctum)drop(state.sanctum.view);
        state.sanctum={x:hero.x,z:hero.z,until:now()+3,view:visual('zone',{x:hero.x,z:hero.z,radius:2.5,color:LIGHT})};
      }
    }
  }
  // Called where a moving utility lands (or right away for one that stays).
  function onArrive(A,from){
    const flare=rank('flare-step');
    if(flare>=3&&dist(from,hero)>1.2)fireBlast(hero,2.4,A*.7);
    const shock=rank('arrival-shock');
    if(shock){
      const radius=2.8+(shock>=3?1:0);
      burst('slam',hero.x,hero.z,radius,.45,WIND,{echo:true});
      blast(hero,radius,A*.8,{tint:WIND,push:.95,stun:shock>=2?.7:0});
      api.cue('impact',.8,hero);
    }
  }

  function onKill(e,kind,maneuver){
    if(e.kitBurn)for(const [source,{dps,until}] of e.kitBurn.sources){
      if(until<now()&&maneuver?.kitSlot!==source)continue;
      if(source==='ember'&&rank('ember-edge')>=2)fireBlast(e,1.8,dps*2.4);
      if(source==='sear'&&rank('meteor-charge')>=2){
        fireBlast(e,2,dps*2);
        for(const other of nearestFoes(e,2.6,3))ctx.burn(other,dps*.6,3,'ember');
      }
      if(source==='brand'&&rank('brand-art')>=2){
        burst('nova',e.x,e.z,1.6,.35,FIRE);
        for(const other of nearestFoes(e,3,2))ctx.burn(other,dps,4,'brand');
      }
    }
    if(e.kitMark)drop(e.kitMark.view);
    if(e.kitBrand){drop(e.kitBrand.view);e.kitBrand=null}
    if(maneuver?.aug)return;
    if(kind==='weapon'&&(maneuver?.level||0)>=1){
      const soul=rank('soul-charge');
      if(soul){
        api.recoverMana(6);
        if(soul>=3)api.skillReady[0]=Math.max(now(),api.skillReady[0]-1);
        burst('echo',e.x,e.z,1,.35,SPIRIT);
        api.effect('shock',e.x,e.z,.4,.3,SPIRIT,{side:'hero',toX:hero.x,toZ:hero.z,link:0});
      }
    }
    if(maneuver?.kitSlot===0){
      const chainRank=rank('chain-art');
      if(chainRank&&now()>=state.chainReady){
        state.chainReady=now()+.3;
        const left=api.skillReady[0]-now();
        if(left>0)api.skillReady[0]=now()+left*(chainRank>=2?.4:.6);
        if(chainRank>=3)api.recoverMana(8);
      }
    }
  }

  return {
    onStrike,onHit,onCast,onArrive,onKill,
    step(){
      const t=now();
      if(wings){
        if(t>=wings.until){drop(wings.view);wings=null}
        else Object.assign(wings.view,{x:hero.x,z:hero.z,progress:1-(wings.until-t)/4});
      }
      if(state.frostAura){
        if(t<state.frostAuraUntil){
          Object.assign(state.frostAura,{x:hero.x,z:hero.z,progress:1-(state.frostAuraUntil-t)/2});
          for(const e of enemies)if(e.hp>0&&dist(e,hero)<=2+(e.radius??.4))chill(e,1);
        }else{drop(state.frostAura);state.frostAura=null}
      }
      if(state.sanctum&&t>=state.sanctum.until){drop(state.sanctum.view);state.sanctum=null}
      for(const e of enemies){
        const brand=e.kitBrand;
        if(brand){
          if(e.hp<=0||t>=brand.until){drop(brand.view);e.kitBrand=null}
          else{brand.view.x=e.x;brand.view.z=e.z;brand.view.height=e.boss?3.4:2.2}
        }
        const mark=e.kitMark;
        if(!mark)continue;
        if(e.hp<=0||t>=mark.until){drop(mark.view);e.kitMark=null;continue}
        mark.view.x=e.x;mark.view.z=e.z;mark.view.height=e.boss?3.4:e.role==='wisp'?1.3:2.2;
      }
    },
    attackHaste(){
      const gale=rank('gale-edge');
      return [0,.15,.25,.35][gale]+(state.hasteUntil>now()?.2:0);
    },
    moveBonus:()=>resonant('wind')?.1:0,
    dashScale:()=>resonant('wind')?.8:1,
    chargeScale(){
      const swift=rank('swift-charge');
      return [1,.75,.65,.55][swift];
    },
    forceCrit:(kind,maneuver)=>kind==='weapon'&&!maneuver?.level&&!maneuver?.shot?.familiar&&state.hasteCrit&&state.hasteUntil>now(),
    // 마력 증폭: extra bolts on the mage's basic attack while it lasts.
    surgeBolts(){
      const surge=mageRank('surge-art');
      return surge&&state.surgeUntil>now()?{count:2,power:.6,pierce:surge>=3?1:0}:null;
    },
    burnScale,
    damageScale(e,kind,maneuver){
      let scale=1;
      if(e.kitStormUntil>now()&&(maneuver?.element==='shock'||kind==='shock'))scale*=1.25;
      if(resonant('frost')&&e.chill>0)scale*=1.15;
      if(resonant('light')&&(maneuver?.kitSlot===0||maneuver?.kitSlot===1)&&!maneuver?.aug)scale*=1.12;
      if(maneuver?.kitSlot===0&&!maneuver?.aug){
        if(state.soulBoostUntil>now())scale*=1+.08*state.soulBoost;
        if(e.kitDawnUntil>now())scale*=1.2;
      }
      return scale;
    },
    blockWithWings(){
      if(!wings||now()>=wings.until)return false;
      drop(wings.view);wings=null;
      burst('feathers',hero.x,hero.z,2,.45,LIGHT);
      api.cue('impact',.6,hero);
      return true;
    },
    incoming(points){
      if(state.soulGuard>0&&state.soulGuardUntil>now()&&points>0){
        const guard=rank('mirror-step'),A=state.lastCast[1]||12;
        state.soulGuard--;
        burst('nova',hero.x,hero.z,2.4,.45,SPIRIT);
        blast(hero,2.4,A*.8*(guard>=3?1.5:1)*spiritScale(),{tint:SPIRIT,impact:'spirit',push:.8,stun:guard>=2?.8:0});
        api.cue('impact',.75,hero);
        return 0;
      }
      if(state.wardUntil>now())points*=.6;
      if(state.manaWardUntil>now())points*=.75;
      if(state.sanctum&&now()<state.sanctum.until&&dist(hero,state.sanctum)<=2.5)points*=.7;
      return points;
    }
  };
}
