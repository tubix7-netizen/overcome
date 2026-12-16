const SUN='#ffdc8f',FIRE='#ff9e60',WIND='#bdf5e6',ICE='#9fe6ff',STORM='#d9c2ff',MOON='#a5f4c8',LIGHT='#ffe08a';
export const bowSecrets={bow:[
  {id:'bow-sunwheel',name:'해무리 사수',color:SUN,
    description:'평타를 맞히면 해의 깃이 3개까지 쌓입니다. 대시나 유틸기를 쓰면 깃이 한 발씩 적을 추격합니다.',
    nodes:[['fire','깃이 꽂힌 자리마다 불꽃이 터져 주변 적도 불태웁니다.'],['wind','깃 셋을 대시로 쏘면 대시 한 번을 즉시 돌려받습니다.']]},
  {id:'bow-polaris',name:'북극성의 궤적',color:ICE,
    description:'제자리 모아치기 후 6초간 관통 화살 두 발을 얻습니다. 첫 발로 별을 새기고 다음 발로 모두 터뜨립니다.',
    nodes:[['frost','첫 발이 적을 냉각하고 두 번째 발까지 맞히면 얼음 파편이 퍼집니다.'],['storm','별이 터진 자리에 낙뢰가 떨어져 주변까지 내리칩니다.']]},
  {id:'bow-twin-moons',name:'두 달의 사냥꾼',color:MOON,
    description:'평타로 6초간 달을 남깁니다. 2m 벗어나면 달이 평타 두 발을 함께 쏜 뒤 내 자리로 옮겨옵니다.',
    nodes:[['spirit','첫 협공 직후 달이 적을 다시 조준해 한 발 더 쏩니다.'],['light','마지막 협공이 빛을 터뜨려 주변 적의 약점까지 드러냅니다.']]}
]};

const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const angleTo=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
const alive=e=>e&&e.hp>(e.heldDamage||0);
export function bowRuntime(ctx){
  const {id,hero,enemies,api,now,visual,drop,burst,spawn,strike,has,nearest,notify}=ctx;
  // Echoes are optical traces with their own hit checks. They don't create
  // extra weapon hits, charge the quiver or refresh the normal feather seal.
  function after(seconds,act){
    const at=now()+seconds;
    spawn({step(){
      if(hero.mounted)return false;
      if(now()<at)return true;
      act();return false;
    }});
  }
  const valid=(from,foe,range)=>alive(foe)&&dist(from,foe)<=range&&api.freeLine(from,foe);
  function beam(from,to,tint,width,arrowLine=false){
    if(dist(from,to)>.02)burst('beam',from.x,from.z,width,.24,tint,{toX:to.x,toZ:to.z,arrowLine});
  }
  function blast(at,radius,power,options,each,touched){
    for(const e of enemies){
      if(touched?.has(e)||!valid(at,e,radius+(e.hurtRadius??e.radius??.4)))continue;
      touched?.add(e);
      if(strike(e,power,angleTo(at,e),0,options))each?.(e);
    }
  }
  if(id==='bow-sunwheel'){
    let wheel=null,target=null;
    const plumes=[];
    function loose(dash){
      if(!plumes.length)return;
      // Resolve each feather from the current place on the dash path.
      if(!valid(hero,target,17))target=nearest(hero,17,{filter:alive});
      if(!target)return;
      const shots=plumes.splice(0);
      let prey=target;
      drop(wheel);wheel=null;
      const refund=dash&&shots.length===3&&has('wind');
      if(refund)api.dash.add();
      burst('feathers',hero.x,hero.z,1.35,.46,refund?WIND:SUN);
      notify('해무리 '+shots.length+'연사'+(refund?' · 대시 회복':''));
      shots.forEach((power,i)=>after(.02+i*.09,()=>{
        if(!valid(hero,prey,17))prey=nearest(hero,17,{filter:alive});
        if(!prey)return;
        const angle=angleTo(hero,prey);
        const wing=api.step(hero,angle+(i%2?1:-1)*1.57,.9,.08);
        const from=api.freeLine(wing,prey)?wing:hero;
        beam(from,prey,SUN,.13);
        if(strike(prey,power*.88,angle,0,{tint:SUN,impact:'pierce'})&&has('fire')){
          burst('flameRing',prey.x,prey.z,1.3,.34,FIRE);
          blast(prey,1.6,power*.32,{tint:FIRE,element:'fire',impact:'fire'},e=>ctx.burn(e,power*.14,2,'sunwheel'));
        }
      }));
    }
    return {
      onHit(e,kind,m){
        const shot=m?.shot;
        if(kind!=='weapon'||!shot?.featherCount||shot.sunBanked)return;
        shot.sunBanked=true; // A piercing shot earns just one feather.
        target=e;
        if(plumes.length===3)return;
        plumes.push(shot.damage);
        wheel??=visual('ward',{radius:1.08,color:SUN,spin:0});
        wheel.count=plumes.length;
        notify('해의 깃 '+plumes.length+'/3 · 대시 또는 유틸기');
      },
      step(dt){
        if(wheel)Object.assign(wheel,{x:hero.x,z:hero.z,spin:wheel.spin+dt*3});
      },
      onDash(){loose(true)},
      onCast(slot){if(slot===1)loose(false)}
    };
  }
  if(id==='bow-polaris'){
    let left=0,reach=0,until=0;
    const stars=new Map();
    function clear(){
      for(const view of stars.values())drop(view);
      stars.clear();left=0;
    }
    return {
      step(){
        if(!left)return;
        if(now()>=until){clear();return}
        for(const [e,view] of stars){
          if(!alive(e)){drop(view);stars.delete(e)}
          else Object.assign(view,{x:e.x,z:e.z});
        }
      },
      onStrike({angle,level,amount}){
        if(level){
          clear();left=2;reach=14+level*2;until=now()+6;
          burst('snap',hero.x,hero.z,1,.32,ICE);
          notify('북극성 · 평타 두 발로 관통');return;
        }
        if(!left||now()>=until)return;
        const first=--left===1;
        const end=api.step(hero,angle,reach,.085),length=dist(hero,end);
        beam(hero,end,first?ICE:STORM,first?.19:.29,true);
        const sin=Math.sin(angle),cos=Math.cos(angle);
        // Snapshot before impact. A fatal second shot still detonates the star,
        // and overlapping stars cannot hit a foe twice with the same element.
        const marked=[...stars.keys()].filter(e=>valid(hero,e,reach+3));
        const shards=[];
        for(const e of enemies){
          if(!alive(e))continue;
          const dx=e.x-hero.x,dz=e.z-hero.z,along=dx*sin+dz*cos;
          if(along<0||along>length||Math.abs(dx*cos-dz*sin)>.36+(e.hurtRadius??e.radius??.4)||!api.freeLine(hero,e))continue;
          if(!strike(e,amount*(first?.74:1.06),angle,0,{tint:first?ICE:STORM,impact:'pierce',arrowLine:first?'frost':'shock'}))continue;
          if(first){
            if(has('frost'))api.chill(e,2.6);
            if(alive(e))stars.set(e,visual('brand',{x:e.x,z:e.z,height:e.boss?3.25:2.2,color:ICE}));
          }else if(has('frost')&&stars.has(e))shards.push(e);
        }
        if(first){notify(stars.size?'북극성 · 한 발 더 쏴 별 폭발':'북극성 · 관통 한 발 남음');return}
        const shocked=new Set(),chilled=new Set();
        for(const e of marked){
          burst('nova',e.x,e.z,.86,.32,ICE);
          strike(e,amount*1.36,angleTo(hero,e),0,{tint:ICE,impact:'pierce'});
          if(has('storm')){
            burst('thunder',e.x,e.z,1.5,.4,STORM,{small:true});
            blast(e,1.65,amount*.6,{tint:STORM,impact:'shock',element:'shock'},null,shocked);
          }
        }
        for(const e of shards){
          burst('frostWave',e.x,e.z,1.8,.38,ICE);
          blast(e,1.8,amount*.52,{tint:ICE,impact:'frost'},other=>api.chill(other,1.45),chilled);
        }
        clear();notify(marked.length?'별 폭발 · 모아치기로 재장전':'북극성 · 모아치기로 재장전');
      }
    };
  }
  if(id==='bow-twin-moons'){
    let moon=null,left=0,until=0;
    function plant(){
      if(moon)drop(moon);
      moon=visual('decoy',{x:hero.x,z:hero.z,color:MOON,radius:2});
      until=now()+6;left=2;
      burst('echo',moon.x,moon.z,2,.46,MOON);
      notify('달을 남긴 곳에서 2m 이동');
    }
    function echo(from,prey,power,final=false){
      beam(from,prey,MOON,.17);
      if(strike(prey,power,angleTo(from,prey),0,{tint:MOON,impact:'spirit'})&&final&&has('light')){
        burst('nova',prey.x,prey.z,2,.45,LIGHT);
        blast(prey,2,power*.56,{tint:LIGHT},e=>{e.exposedUntil=Math.max(e.exposedUntil||0,now()+2)});
      }
    }
    return {
      step(){
        if(!moon)return;
        if(now()>=until){drop(moon);moon=null;return}
        moon.progress=1-(until-now())/6;
        if(!moon.ready&&dist(hero,moon)>=2){
          moon.ready=true;
          burst('feathers',moon.x,moon.z,1,.46,MOON);
          notify('쌍월 · 평타 두 번으로 협공');
        }
      },
      onStrike({level,amount,foe}){
        if(level)return;
        if(!moon||now()>=until){plant();return}
        if(!moon.ready)return;
        const from=moon;
        const prey=valid(from,foe,20)?foe:nearest(from,17,{filter:alive});
        if(!prey)return;
        echo(from,prey,amount*.95,--left===0);
        if(!left){plant();return}
        if(has('spirit'))after(.16,()=>{
          const follow=valid(from,prey,20)?prey:nearest(from,17,{filter:alive});
          if(follow)echo(from,follow,amount*.62);
        });
        notify('쌍월 · 한 발 더 쏴 달 옮기기');
      }
    };
  }
  return {};
}
