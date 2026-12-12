import {summonFor} from './summons.js';

const FIRE='#ff9e60',FROST='#9fe6ff',STORM='#d9c2ff',WIND='#bdf5e6',LIGHT='#ffe08a',SPIRIT='#a5f4c8';

export const arcaneSecrets={
  scales:[
    {id:'dawn-prism',name:'여명의 굴절',color:'#ffd698',
      description:'주문마다 그 빛깔의 결정을 셋까지 띄웁니다. 평타나 1단계 모아치기로 한꺼번에 쏘면 광선이 적을 꿰뚫습니다.',
      nodes:[['fire','마지막 광선이 표적 주위를 불태웁니다.'],['light','광선이 내게 되돌아오며 한 번 더 꿰뚫습니다.']]},
    {id:'sky-clock',name:'멈춘 시계탑',color:'#abcbff',
      description:'평타나 1단계 모아치기를 맞혀 시곗바늘을 셋까지 모으세요. 대시하면 바늘이 차례로 적을 추적해 내리꽂힙니다.',
      nodes:[['frost','첫 바늘이 주변을 냉각하고 일반 적의 발을 묶습니다.'],['storm','세 바늘을 쓰면 표적을 따라 낙뢰가 두 번 더 떨어집니다.']]},
    {id:'living-whorl',name:'숨 쉬는 회오리',color:'#80efcf',
      description:'2단계 이상 모아치기로 적을 쫓는 회오리를 엽니다. 4초 안에 주문을 쓸 때마다 회오리에서 충격파가 퍼집니다.',
      nodes:[['wind','회오리가 주변 적을 끌어당기고 보스를 느리게 합니다.'],['spirit','충격파에서 혼령이 날아가 적의 생명을 흡수합니다.']]}
  ],
  wand:[
    {id:'ranks-of-dawn',name:'진군의 북소리',color:'#cfc1ff',
      description:'적을 향해 평타나 1단계 모아치기로 세 번 지휘하면 전투 소환수 최대 다섯이 표적을 향해 차례로 관통창을 던집니다. 양은 지휘에 참여하지 않습니다.',
      nodes:[['storm','마지막 창에 맞은 적들에게 벼락이 떨어집니다.'],['wind','첫 창이 지나간 자리를 칼바람이 거슬러 옵니다.']]},
    {id:'flock-refuge',name:'푸른 초장',color:'#a1f5e2',
      description:'대시하면 가장 약한 소환수가 4초간 치유의 초장을 두릅니다. 그동안 지팡이를 휘두를 때마다 초장에서 적에게 빛살을 쏩니다.',
      nodes:[['frost','빛살이 닿은 곳에 냉각 파동을 일으킵니다.'],['light','초장에 직접 들어가면 잠시 무적이 되고 소환수들이 보호막을 얻습니다.']]},
    {id:'censer-relay',name:'향로의 불씨',color:'#ffab83',
      description:'소환 버튼을 길게 눌러 소환수를 부르거나 고무할 때마다 불씨를 하나씩 모읍니다(최대 셋). 2단계 이상 모아치기로 불씨를 쏟아 연쇄 폭발을 일으킵니다.',
      nodes:[['fire','불씨마다 다음 소환수 공격이 적 주변에 화염을 터뜨립니다.'],['spirit','불씨마다 역량을 쓰지 않는 영혼이 잠시 합류합니다.']]}
  ]
};

const facing=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const point=({x,z})=>({x,z});
const live=a=>a.hp>0&&a.hp>(a.heldDamage||0);
const crew=a=>a.summonId&&live(a);

// Each fight owns the stored charges, temporary familiars and active fields.
// Delay follow-ups through the kit clock, so pause and room changes are safe.
export function arcaneRuntime(ctx){
  const {api,id,hero,allies,enemies,now,burst,spawn,visual,drop,has,notify,strike,nearest,burn,slow}=ctx;
  const color=arcaneSecrets[hero.weapon]?.find(s=>s.id===id)?.color;
  const target=(from,foe,reach=16)=>foe&&live(foe)&&gap(from,foe)<=reach&&api.freeLine(from,foe)
    ?foe:nearest(from,reach,{filter:live});
  const pulse=(kind,p,r,c)=>burst(kind,p.x,p.z,r,.38,c,{small:true});
  function later(seconds,action){
    const at=now()+seconds;
    spawn({step(){
      if(now()<at)return true;
      if(hero.hp>0&&!hero.mounted)action();
      return false;
    }});
  }
  function wave(at,radius,power,tint,impact='force',onHit){
    for(const e of enemies){
      if(!live(e)||gap(at,e)>radius+(e.hurtRadius??.4)||!api.freeLine(at,e))continue;
      if(strike(e,power,facing(at,e),.06,{tint,impact,tick:true}))onHit?.(e);
    }
  }
  // Use precisely the same segment for the light ribbon and its collision.
  function ray(a,b,power,tint,kind='beam',onHit){
    const angle=facing(a,b),length=gap(a,b),dx=Math.sin(angle),dz=Math.cos(angle);
    burst(kind,a.x,a.z,.32,.28,tint,{toX:b.x,toZ:b.z});
    for(const e of enemies){
      if(!live(e))continue;
      const u=Math.max(0,Math.min(length,(e.x-a.x)*dx+(e.z-a.z)*dz));
      if(Math.hypot(a.x+u*dx-e.x,a.z+u*dz-e.z)>.48+(e.hurtRadius??.4)||!api.freeLine(a,e))continue;
      if(strike(e,power,angle,.04,{tint,impact:'pierce'}))onHit?.(e);
    }
  }
  function through(from,foe){
    return api.step(from,facing(from,foe),gap(from,foe)+3,.1);
  }
  // Floating lights are visual only. They never occupy summoning capacity.
  const lights=[];
  function store(amount,tint){
    if(lights.length===3)drop(lights.shift().view);
    lights.push({amount,tint,view:visual('wisp',{color:tint})});
    orbit();
    return lights.length;
  }
  function orbit(){
    lights.forEach(({view},i)=>{
      const angle=id==='censer-relay'?hero.angle+Math.PI+(i-(lights.length-1)*.5)*.85:now()*1.8+i*2*Math.PI/lights.length;
      Object.assign(view,{x:hero.x+Math.sin(angle)*1.1,z:hero.z+Math.cos(angle)*1.1,angle});
    });
  }
  function release(fn){
    const stock=lights.splice(0);
    stock.forEach(({amount,tint,view},i)=>{
      const from=api.freeLine(hero,view)?point(view):point(hero);
      drop(view);
      later(i*.18,()=>fn(from,amount,tint,i,stock.length));
    });
  }

  if(id==='dawn-prism')return {
    step:orbit,
    onCast(slot,amount,from,spell){
      const count=store(amount,spell?.color||color);
      notify('결정 '+count+'/3 · 평타로 광선 발사');
    },
    onStrike({level,foe}){
      if(level>=2||!lights.length||!target(hero,foe))return;
      notify('여명의 굴절 · 광선 '+lights.length+'줄기',1);
      release((from,power,tint,i,n)=>{
        const aim=target(from,foe);
        if(!aim)return;
        const end=through(from,aim);
        ray(from,end,power*.72,tint);
        if(has('fire')&&i===n-1){
          const at=point(aim);
          later(.16,()=>{
            pulse('flameRing',at,2.1,FIRE);
            wave(at,2.1,power*.32,FIRE,'fire',e=>burn(e,power*.12,2,id));
          });
        }
        if(has('light'))later(.28,()=>ray(end,point(hero),power*.36,LIGHT));
      });
    }
  };

  if(id==='sky-clock'){
    let hands=null;
    return {
      step(){
        if(hands)Object.assign(hands,{x:hero.x,z:hero.z,spin:now()*2});
      },
      onHit(e,kind,move){
        if(kind!=='weapon'||move?.level>=2||move?.shot?.familiar||move?.familiarArt||hands?.count===3)return;
        if(move?.gearEffect||move?.shot?.gearEffect)return;
        hands??=visual('orbit',{count:0,radius:1.2,color,spin:now()*2,progress:.5});
        notify('시곗바늘 '+(++hands.count)+'/3 · 대시로 투하');
      },
      onDash(){
        if(!hands)return;
        let tracked=target(hero);
        if(!tracked)return;
        const {count,spin}=hands;
        const power=(14+(+hero.attackBonus||0))*(hero.damageMultiplier||1);
        drop(hands);hands=null;
        notify('멈춘 시계탑 · '+count+'연타',1);
        for(let i=0;i<count;i++){
          const from=api.step(hero,spin+i*2*Math.PI/count,1.2,.1);
          later(i*.18,()=>{
            const aim=tracked=target(hero,tracked);
            if(!aim)return;
            burst('bolt',from.x,from.z,.3,.25,color,{toX:aim.x,toZ:aim.z});
            pulse(i===count-1?'shatter':'ripple',aim,1.2,color);
            wave(aim,1.35,power*.88,color,'pierce');
            if(!i&&has('frost')){
              pulse('frostWave',aim,2.7,FROST);
              wave(aim,2.7,power*.36,FROST,'frost',e=>{
                api.chill(e,2);
                if(!e.boss)e.kitRootUntil=Math.max(e.kitRootUntil||0,now()+1.3);
              });
            }
            if(i===2&&has('storm'))for(const t of [.24,.55])later(t,()=>{
              const e=target(hero,tracked);
              if(!e)return;
              pulse('thunder',e,1.12,STORM);
              wave(e,1.6,power*.58,STORM,'shock');
            });
          });
        }
      }
    };
  }

  if(id==='living-whorl'){
    let wind=null;
    return {
      onStrike({level,amount,foe}){
        if(level<2)return;
        const aim=target(hero,foe);
        if(!aim)return;
        if(wind)drop(wind.view);
        wind={aim,until:now()+4,tick:now(),power:amount,view:visual('cyclone',{...point(aim),radius:1.52,color})};
        notify('회오리 · 4초 안에 주문으로 충격파',3);
      },
      step(dt){
        if(!wind)return;
        const {view,until,power}=wind;
        if(now()>=until||hero.mounted){drop(view);wind=null;return}
        view.progress=1-(until-now())/4;
        const aim=wind.aim=target(view,wind.aim,7);
        if(aim&&gap(view,aim)>.04){
          Object.assign(view,api.step(view,facing(view,aim),Math.min(gap(view,aim),dt*5),.1));
        }
        if(now()<wind.tick)return;
        wind.tick+=.5;
        wave(view,1.65,power*.16,color,'slash');
        if(has('wind'))for(const e of enemies){
          const d=gap(e,view);
          if(!live(e)||d>3.9||!api.freeLine(view,e))continue;
          if(e.boss)slow(e,.4,.75);
          else if(!e.anchor&&d>=.55)api.impulse(e,facing(e,view),Math.min(6,d*2));
        }
      },
      onCast(slot,amount,from,spell){
        if(!wind||now()>=wind.until)return;
        const at=point(wind.view),tint=spell?.color||color;
        pulse('ripple',at,3.2,tint);
        wave(at,3.2,amount*.7,tint,'force');
        if(has('spirit'))later(.23,()=>{
          const e=target(at,null,9);
          if(!e)return;
          burst('bolt',at.x,at.z,.24,.28,SPIRIT,{toX:e.x,toZ:e.z});
          if(strike(e,amount*.34,facing(at,e),0,{tint:SPIRIT,impact:'spirit'})){
            burst('beam',e.x,e.z,.18,.4,SPIRIT,{toX:hero.x,toZ:hero.z});
            hero.hp=Math.min(hero.maxHp,hero.hp+Math.ceil(hero.maxHp*.025));
          }
        });
      }
    };
  }

  if(id==='ranks-of-dawn'){
    let beat=0;
    return {
      onStrike({level,foe,amount}){
        if(level>=2)return;
        const aim=target(hero,foe,10);
        const host=allies.filter(a=>crew(a)&&!summonFor(a.summonId).support&&gap(a,hero)<=14).slice(0,5);
        if(!aim||!host.length)return;
        if(++beat<3){notify('진군의 북소리 '+beat+'/3 · 평타로 지휘');return}
        beat=0;
        notify('관통창 · '+host.length+'기 일제 투척',1);
        // More bodies widen the formation without multiplying a ten-fly
        // host's damage tenfold. Even a lone archangel can lead the volley.
        const power=amount*(1.35+1.25/host.length)/Math.sqrt(host.length);
        host.forEach((a,i)=>later(.13*i,()=>{
          if(!allies.includes(a)||!crew(a))return;
          const e=target(a,aim,18);
          if(!e)return;
          const from=point(a),end=through(from,e);
          ray(from,end,power,color,'thrust',victim=>{
            if(i!==host.length-1||!has('storm'))return;
            later(.22,()=>{
              if(!live(victim))return;
              pulse('thunder',victim,1.1,STORM);
              strike(victim,amount*.95,0,0,{tint:STORM,impact:'shock',element:'shock'});
            });
          });
          if(!i&&has('wind'))later(.26,()=>ray(end,from,amount*.95,WIND,'thrust'));
        }));
      }
    };
  }

  if(id==='flock-refuge'){
    let field=null;
    return {
      onDash(){
        const weakest=allies.filter(crew).sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0];
        if(!weakest)return;
        if(field)drop(field.view);
        field={carrier:weakest,until:now()+4,tick:now(),view:visual('lantern',{...point(weakest),radius:3.15,color})};
        notify('푸른 초장 · 지팡이로 빛살 발사',3);
      },
      step(){
        if(!field)return;
        const {view,carrier,until}=field;
        if(now()>=until||hero.mounted){drop(view);field=null;return}
        if(crew(carrier)&&allies.includes(carrier))Object.assign(view,point(carrier));
        view.progress=1-(until-now())/4;
        view.covered=gap(hero,view)<=view.radius&&api.freeLine(view,hero);
        if(view.covered&&!field.blessed&&has('light')){
          field.blessed=true;
          api.protect(.7);
          pulse('nova',hero,1.2,LIGHT);
          for(const a of allies)if(crew(a)){
            a.guardUntil=Math.max(a.guardUntil||0,now()+2);
            a.guardScale=Math.min(a.guardScale||1,.55);
            api.ring(a,.9,LIGHT,.45,'hero');
          }
        }
        if(now()<field.tick)return;
        field.tick+=1;
        for(const a of allies)if(crew(a)&&gap(a,view)<=view.radius&&api.freeLine(view,a)){
          a.hp=Math.min(a.maxHp,a.hp+a.maxHp*.05);
        }
      },
      onStrike({foe,amount}){
        if(!field||now()>=field.until)return;
        const {view}=field,aim=target(view,foe);
        if(!aim)return;
        ray(view,aim,amount*.92,color);
        if(has('frost')){
          pulse('frostWave',aim,1.9,FROST);
          wave(aim,1.9,amount*.26,FROST,'frost',e=>api.chill(e,1.5));
        }
      }
    };
  }

  if(id==='censer-relay'){
    const torches=[];
    return {
      step:orbit,
      onCast(slot,amount){
        if(slot!==0)return;
        const count=store(amount,color);
        notify('향로의 불씨 '+count+'/3 · 모아치기로 폭발');
      },
      onStrike({level,foe}){
        if(level<2||!lights.length||!target(hero,foe))return;
        notify('향로의 불씨 · '+lights.length+'회 폭발',1);
        release((from,power,tint)=>{
          const aim=target(hero,foe);
          if(!aim)return;
          const at=point(aim);
          burst('thrust',from.x,from.z,.3,.25,tint,{toX:at.x,toZ:at.z});
          pulse('flameRing',at,2.35,tint);
          wave(at,2.35,power*1.22,tint,'fire');
          if(has('spirit'))api.summon(1,1,1,{at,lifeScale:.5,familiarArt:true,kitSlot:0});
          if(has('fire')){
            if(torches.length===3)torches.shift();
            torches.push(power);
          }
        });
      },
      onHit(e,kind,move){
        if(!torches.length||!(move?.familiarArt||move?.shot?.familiar))return;
        const at=point(e),power=torches.shift();
        // Resolve after the pet's original hit and any kill credit.
        later(.12,()=>{
          pulse('flameRing',at,1.8,FIRE);
          wave(at,1.8,power*.56,FIRE,'fire',foe=>burn(foe,power*.1,2,id));
        });
      }
    };
  }
  return {};
}
