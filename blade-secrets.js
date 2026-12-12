// Each school has one distinct input sequence. The two elements extend it
// independently, so any of the four combinations is a playable build.
const WIND='#bdf5e6',SPIRIT='#a5f4c8',FIRE='#ff9e60',GOLD='#ffe08a',FROST='#9fe6ff',STORM='#d9c2ff';
export const bladeSecrets={
  sword:[
    {id:'jordan-crossing',name:'요단의 쌍섬',color:WIND,
      description:'대시 후 3초 안에 공격하면 출발점과 내 자리에서 같은 적을 향해 교차로 벱니다.',
      nodes:[['wind','교차 베기가 적중하면 대시 1회를 돌려받습니다(3초마다).'],['spirit','잔영이 적의 등 뒤에서 되돌아오며 한 번 더 벱니다.']]},
    {id:'thorn-wreath',name:'광야의 장미',color:GOLD,
      description:'평타 1·2타가 닿은 곳에 6초간 장미를 심습니다(최대 셋). 3타나 공격 고유기로 한꺼번에 터뜨립니다.',
      nodes:[['fire','마지막 장미가 터진 자리에 세 번 타오르는 불길을 남깁니다.'],['light','유틸기로 발밑에 장미를 하나 더 심고 적을 끌어당깁니다.']]},
    {id:'fourth-bell',name:'네 번째 종',color:FROST,
      description:'평타 3타 후 1.4초 안에 다시 공격하면 적 둘레를 돌아가며 세 번 벱니다.',
      nodes:[['frost','첫 두 번의 칼날이 적을 얼리고 마지막 칼날이 얼음을 깨뜨립니다.'],['storm','모아치기로도 종을 울리고 마지막 칼날에 벼락이 내립니다.']]}
  ],
  greatsword:[
    {id:'rift-return',name:'갈라진 홍해',color:FIRE,
      description:'모아치기로 땅에 균열을 새깁니다. 5초 안에 대시하면 균열부터 도착점까지 지면이 솟구칩니다.',
      nodes:[['fire','도착점에서 불길이 균열 쪽으로 되짚어 갑니다.'],['wind','지면이 솟기 전 회오리가 적을 균열로 끌어당깁니다.']]},
    {id:'twin-anvils',name:'두 개의 모루',color:STORM,
      description:'공격 고유기로 망치 둘을 깨웁니다. 다음 평타마다 하나씩 적을 내리치며 모아치기에는 남은 망치가 함께 떨어집니다.',
      nodes:[['frost','망치가 서리 인장을 남깁니다. 다음 망치가 인장을 깨뜨려 주위를 얼립니다.'],['storm','망치가 내려친 자리에 0.4초 뒤 벼락이 떨어집니다.']]},
    {id:'watch-gate',name:'파수꾼의 문',color:SPIRIT,
      description:'유틸기로 7초간 문을 엽니다. 평타마다 문에서 검기가 날아가며 모아치기로 문을 닫아 적을 덮칩니다.',
      nodes:[['spirit','공격 고유기를 쓰면 문에서도 파수꾼이 나타나 크게 휘두릅니다.'],['light','문을 닫으면 빛의 고리가 퍼지고 1초간 보호받습니다.']]}
  ]
};

const TAU=Math.PI*2;
const point=({x,z})=>({x,z});
const dist=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z);
const facing=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
const size=e=>e.hurtRadius??e.radius??.4;

export function bladeRuntime(ctx){
  const {id,api,hero,enemies,now,has,notify,spawn,visual,drop,burst,strike,nearest}=ctx;
  // A phantom blade is a separate hit. Never feed a critical hit, a boss
  // multiplier or a charged weapon multiplier back through damageEnemy.
  const edge=()=>(16+(hero.attackBonus||0))*(hero.damageMultiplier||1);
  const step=(at,a,d)=>api.step(at,a,d,.16,true);
  const visible=(a,b)=>api.freeLine(a,b,.08,true);
  const target=(foe,range)=>foe?.hp>0&&dist(hero,foe)<=range&&visible(hero,foe)?
    foe:nearest(hero,range,{filter:e=>visible(hero,e)});
  function later(delay,run){
    const time=now()+delay;
    spawn({step(){
      if(now()<time)return true;
      if(!hero.mounted&&hero.hp>0)run();
      return false;
    }});
  }
  function pulse(kit,p,radius,color,more={}){
    burst(kit,p.x,p.z,radius,.4,color,{secret:id,...more});
  }
  function circle(at,r,power,tint,{impact='slash',element,stun=0,push=0,group,each}={}){
    for(const e of enemies){
      if(!(e.hp>0)||group?.has(e)||dist(at,e)>r+size(e)||!visible(at,e))continue;
      group?.add(e);
      if(strike(e,power,facing(at,e),e.boss?0:push,{tint,impact,element,stun}))each?.(e);
    }
  }
  function sweep(at,r,angle,color,direction){
    api.effect('slash',at.x,at.z,r,.27,color,{angle,direction,sweep:TAU,combo:direction===1?1:2,
      weapon:hero.weapon,skill:1,secret:id,side:'hero',contactInstant:true,weight:.75,modelScale:1});
  }
  function phantom(at,angle){
    if(hero.reducedMotion)return;
    const ghost={...hero,...point(at),angle,attackStage:'strike',attackPhase:.55,attack:.75,
      bladeProgress:.6,skillPose:0,strikeCharge:0,utility:null,dash:0};
    const view=visual('mirror',{...point(at),color:SPIRIT,ghost,ghostLife:.5,secret:id});
    const until=now()+.5;
    spawn({step(){
      if(now()<until)return true;
      drop(view);return false;
    }});
  }
  // Use the exact displayed segment for contact. An anchored echo cannot
  // reach through a corner even if a second target stands near the line.
  function cut(from,to,power,tint,width=.54){
    if(!visible(from,to))return false;
    const angle=facing(from,to),end=step(from,angle,dist(from,to)+.95);
    const dx=end.x-from.x,dz=end.z-from.z,len2=dx*dx+dz*dz;
    if(len2<.001)return false;
    pulse('thrust',from,width,tint,{angle,toX:end.x,toZ:end.z});
    let hit=false;
    for(const e of enemies){
      if(!(e.hp>0))continue;
      const x=e.x-from.x,z=e.z-from.z,t=Math.min(1,Math.max(0,(x*dx+z*dz)/len2));
      if(Math.hypot(x-t*dx,z-t*dz)>width+size(e)||!visible(from,e))continue;
      if(strike(e,power,angle,.06,{tint,impact:'slash'}))hit=true;
    }
    return hit;
  }

  if(id==='jordan-crossing'){
    let echo,until=0,refundAt=0;
    function clear(){if(echo)drop(echo);echo=null}
    return {
      onDash(){
        clear();
        echo=visual('mirror',{...point(hero),color:WIND,secret:id});
        until=now()+3;
        notify('쌍섬 · 공격으로 잔영과 협공',3);
      },
      step(){
        if(!echo)return;
        if(hero.mounted||now()>=until)clear();
        else echo.progress=1-(until-now())/3;
      },
      onStrike({foe,angle}){
        if(!echo||now()>=until)return;
        const at=point(echo),enemy=target(foe,7);
        const aim=enemy?point(enemy):step(hero,angle,4.5);
        clear();
        phantom(at,facing(at,aim));
        const first=cut(at,aim,edge()*.48,WIND);
        const second=cut(hero,aim,edge()*.48,GOLD);
        if((first||second)&&has('wind')&&now()>=refundAt){
          api.dash.add(1);refundAt=now()+3;
          notify('쌍섬 적중 · 대시 회복',.9);
        }
        if(has('spirit')){
          const behind=step(aim,facing(hero,aim),1.6);
          later(.23,()=>{
            phantom(behind,facing(behind,aim));
            pulse('echo',behind,1,SPIRIT);
            cut(behind,aim,edge()*.55,SPIRIT,.83);
          });
        }
      }
    };
  }

  if(id==='thorn-wreath'){
    let lastSweep;
    const roses=[];
    function plant(at){
      if(roses.length===3)drop(roses.shift().view);
      // Stagger consecutive roses on a stationary boss so both remain legible.
      const spot=roses.some(({view})=>dist(view,at)<.7)?step(at,hero.angle+TAU/4,1):at;
      const view=visual('trap',{...point(spot),color:GOLD,armed:true,secret:id});
      roses.push({view,until:now()+6});
      notify('장미 '+roses.length+'/3 · 3타 또는 공격 고유기',1.6);
    }
    function bloom(){
      for(const {view} of roses){
        drop(view);
        const at=point(view);
        pulse('fusion',at,2.2,GOLD,{second:'#ff8f93'});
        circle(at,2.2,edge()*.34,GOLD,{impact:'pierce'});
        if(view===roses.at(-1).view&&has('fire')){
          for(let j=0;j<3;j++)later(.12+j*.35,()=>{
            pulse('flameRing',at,1.9,FIRE);
            circle(at,1.9,edge()*.12,FIRE,{impact:'fire',element:'fire'});
          });
        }
      }
      if(roses.length)api.cue('slash',.66,hero);
      roses.length=0;
    }
    return {
      step(){while(roses[0]?.until<=now())drop(roses.shift().view)},
      onHit(e,kind,move){
        if(kind!=='weapon'||!move?.blade||move.level||move.blade.combo===3||move.blade.sweepId===lastSweep)return;
        lastSweep=move.blade.sweepId;
        plant(e);
      },
      onStrike(){if(hero.combo===3)bloom()},
      onCast(slot){
        if(slot===0)bloom();
        else if(slot===1&&has('light')){
          plant(hero);
          pulse('ripple',hero,4,GOLD);
          for(const e of enemies)if(e.hp>0&&!e.boss&&!e.anchor&&dist(e,hero)<4&&visible(hero,e))
            api.impulse(e,facing(e,hero),6);
        }
      }
    };
  }

  if(id==='fourth-bell'){
    let until=0;
    return {
      onStrike({foe,angle,level}){
        if(now()<until){
          until=0;
          const lock=target(foe,5);
          let at=lock?point(lock):step(hero,angle,1.9);
          for(let i=0;i<3;i++)later(.06+i*.125,()=>{
            if(lock?.hp>0&&visible(hero,lock)&&dist(hero,lock)<6)at=point(lock);
            const facingAngle=angle+i*TAU/3;
            const start=step(at,facingAngle,1.8);
            sweep(at,2.15,facingAngle,i===2?GOLD:FROST,i===1?-1:1);
            pulse('thrust',start,.58,FROST,{angle:facing(start,at),toX:at.x,toZ:at.z});
            const freeze=i<2&&has('frost');
            circle(at,2.15,edge()*.29,FROST,{stun:freeze?.5:0,each:e=>{if(freeze)api.chill(e,1.5)}});
            if(i!==2)return;
            if(has('frost')){
              pulse('shatter',at,2.45,FROST);
              circle(at,2.45,edge()*.26,FROST,{impact:'frost',element:'frost'});
            }
            if(has('storm')){
              pulse('thunder',at,1.48,STORM);
              circle(at,1.48,edge()*.37,STORM,{impact:'shock',element:'shock'});
            }
            api.cue('slash',.67,at,angle);
          });
        }else if(hero.combo===3&&(!level||has('storm'))){
          until=now()+1.4;
          pulse('ripple',hero,2.6,FROST);
          notify('네 번째 종 · 한 번 더 공격',1.4);
        }
      }
    };
  }

  if(id==='rift-return'){
    let fault,until=0;
    function clear(){if(fault)drop(fault);fault=null}
    return {
      onStrike({angle,foe,level}){
        if(!level)return;
        clear();
        const spot=step(hero,angle,foe?Math.min(2.8,dist(hero,foe)):2.8);
        fault=visual('target',{...spot,color:FIRE,radius:1.75,secret:id});
        until=now()+5;
        pulse('crack',spot,1.75,FIRE,{angle});
        notify('홍해 · 대시로 균열 분쇄',3);
      },
      step(){if(fault&&(hero.mounted||now()>=until))clear()},
      onDash(){
        if(!fault||now()>=until)return;
        const from=point(fault);
        clear();
        if(has('wind')){
          pulse('fusion',from,3.8,WIND,{second:FIRE});
          for(const e of enemies){
            if(e.hp<=0||dist(e,from)>3.8+size(e)||!visible(from,e))continue;
            if(!e.anchor&&!e.boss)api.impulse(e,facing(e,from),6);
            strike(e,edge()*.27,facing(e,from),0,{tint:WIND,impact:'force'});
          }
        }
        // Sample the actual dash endpoint after collision resolution.
        later(.2,()=>{
          const angle=facing(from,hero),length=Math.min(9,dist(from,hero));
          const count=Math.max(1,Math.ceil(length/1.3)),out=new Set(),back=new Set();
          const points=[from];
          for(let i=1;i<=count;i++){
            const at=step(from,angle,length*i/count);
            if(dist(points.at(-1),at)>.35)points.push(at);
          }
          points.forEach((at,i)=>{
            later(.07*i,()=>{
              pulse('slam',at,1.75,FIRE);
              circle(at,1.75,edge()*1.46,FIRE,{group:out,stun:.55,push:.55,impact:'force'});
              if(!i)api.cue('impact',.9,at,angle);
            });
            if(has('fire'))later(.07*(2*points.length-i),()=>{
              pulse('flameRing',at,1.75,FIRE);
              circle(at,1.75,edge()*.72,FIRE,{group:back,impact:'fire',element:'fire'});
            });
          });
        });
      }
    };
  }

  if(id==='twin-anvils'){
    let hammers=0;
    const marks=new WeakMap();
    function hammer(foe,angle){
      const enemy=target(foe,7);
      const at=enemy?point(enemy):step(hero,angle,2.3);
      pulse('slam',at,2.02,STORM);
      api.cue('impact',.7,at,angle);
      let shatter=false;
      circle(at,2.02,edge()*.98,STORM,{impact:'force',stun:.22,each:e=>{
        if(!has('frost')||e.hp<=0)return;
        const old=marks.get(e);
        if(old&&old.until>now()){
          shatter=true;marks.delete(e);drop(old.view);
        }else{
          if(old)drop(old.view);
          const mark={until:now()+5,view:visual('brand',{...point(e),color:FROST,height:e.boss?3.6:2.25,secret:id})};
          marks.set(e,mark);
          spawn({step(){
            if(marks.get(e)!==mark)return false;
            if(now()>=mark.until||e.hp<=0){drop(mark.view);marks.delete(e);return false}
            Object.assign(mark.view,point(e));
            return true;
          }});
        }
      }});
      if(shatter){
        pulse('shatter',at,2.7,FROST);
        circle(at,2.7,edge()*.75,FROST,{impact:'frost',stun:1,each:e=>api.chill(e,2)});
      }
      if(has('storm'))later(.4,()=>{
        pulse('thunder',at,1.8,STORM);
        circle(at,1.8,edge()*.42,STORM,{impact:'shock',element:'shock'});
      });
    }
    return {
      onCast(slot){
        if(slot!==0)return;
        hammers=2;
        pulse('mastery',hero,1.35,STORM,{rank:2});
        notify('망치 2개 · 평타 또는 모아치기',3);
      },
      onStrike({foe,angle,level}){
        if(!hammers)return;
        const count=level?hammers:1;
        hammers-=count;
        for(let i=0;i<count;i++)later(.08+.19*i,()=>hammer(foe,angle));
        if(hammers)notify('망치 하나 남음 · 다시 공격',2);
      }
    };
  }

  if(id==='watch-gate'){
    let gate,until=0;
    function clear(){if(gate)drop(gate);gate=null}
    return {
      onCast(slot,amount,from){
        if(slot===1){
          clear();
          gate=visual('lantern',{...point(from),radius:1.8,color:SPIRIT,secret:id});
          until=now()+7;
          notify('파수꾼 · 평타로 사격, 모아쳐 닫기',3);
        }else if(gate&&slot===0&&has('spirit')){
          phantom(gate,hero.angle);
          sweep(gate,4,hero.angle,GOLD,1);
          circle(gate,4,edge()*1.25,SPIRIT,{stun:.44});
        }
      },
      step(){
        if(!gate)return;
        if(hero.mounted||now()>=until)clear();
        else gate.progress=1-(until-now())/7;
      },
      onStrike({foe,angle,level}){
        if(!gate||now()>=until)return;
        const enemy=target(foe,10),at=enemy?point(enemy):step(hero,angle,6);
        const aim=visible(gate,at)?at:step(gate,facing(gate,at),Math.min(10,dist(gate,at)));
        cut(gate,aim,edge()*(level?.86:.43),SPIRIT,level?1.15:.58);
        if(!level)return;
        clear();
        pulse('echo',aim,2.7,SPIRIT);
        circle(aim,2.7,edge()*1.15,SPIRIT,{impact:'spirit',stun:.65,push:.5});
        if(has('light')){
          api.protect(1);
          pulse('nova',hero,2.95,GOLD);
          circle(hero,2.95,edge()*.56,GOLD,{impact:'force',push:.5});
        }
      }
    };
  }
  return {};
}
