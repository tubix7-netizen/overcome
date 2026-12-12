// Grounded sword follow-throughs and the greatsword's three-beat sequence.
// Only the opener is a cast. Extra taps have their own beat and cannot proc
// cast rewards, duplicate an equipment echo, or pay for the same skill twice.
const FIRE='#ff9e60',GOLD='#ffdc8f';
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const facing=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
const inArc=(p,angle,half)=>e=>Math.cos(facing(p,e)-angle)>=Math.cos(half);
const point=p=>({x:p.x,z:p.z});

export function createBladeArts(api,{rankOf,shot,area,line,burst,visual,drop,spawn,startMotion,aimAngle,nearest,buff}){
  const {hero,time}=api;
  if(hero.weapon!=='sword'&&hero.weapon!=='greatsword')return null;
  let chain=null,stock=0,stockView=null,lastSweep=null;
  const capacity=()=>rankOf(0)>=2?5:3;
  const enabled=()=>!hero.mounted&&(hero.artUnlocks==null||hero.artUnlocks.first===true);
  function after(delay,fn){
    const at=time()+delay;
    spawn({step(){if(time()<at)return true;if(hero.hp>0)fn();return false}});
  }
  function wave(from,angle,amount,range,width,fire,source){
    const s=shot(angle,17,amount,range,fire?FIRE:GOLD,'crescent',width,
      {id:source,slot:0,from,pierce:12,element:fire?'fire':null});
    Object.assign(s,{art:'sword',technique:source,followUp:true,evolved:hero.evolved,charged:false,charge:0});
    return s;
  }
  // Launch from either shoulder so the two arcs actually cross ahead of the blade.
  function cross(from,angle,amount,fire){
    for(const side of [-1,1]){
      const p=api.step(from,angle+side*Math.PI/2,.88,.15,true);
      wave(p,angle-side*.23,amount,8.6,.68,fire,'crossed-edge');
    }
  }
  function swordStrike({angle,amount,level}){
    const r=rankOf(0),at=point(hero),fire=hero.utility?.kind==='sword';
    if(!r)return;
    const tint=fire?FIRE:GOLD;
    if(!level&&hero.attackFinisher){
      after(.08,()=>wave(at,angle,amount*.52,5.6,.55,fire,'dawn-edge'));
    }
    if(r>=2&&hero.strikeDash){
      const tip=api.step(at,angle,4.8,.18,true);
      burst('thrust',at.x,at.z,.7,.3,tint,{toX:tip.x,toZ:tip.z,angle});
      line(at,tip,.47,amount*.5,{id:'dash-point',slot:0,tint,impact:'slash',push:.2});
    }
    if(r>=3&&!level&&hero.combo===2){
      after(.13,()=>{
        api.effect('slash',at.x,at.z,2.65,.19,tint,{angle,weapon:'sword',side:'hero',sweep:2.9,
          combo:1,direction:1,weight:.52,skill:1,imbueElement:fire?'fire':null});
        area(at,2.65,amount*.48,{id:'return-edge',slot:0,tint,impact:'slash',push:.1,filter:inArc(at,angle,1.45)});
        api.cue('swing',.42,at,angle);
      });
    }
    if(r>=4&&level===3)after(.12,()=>cross(at,angle,amount*.28,fire));
  }
  function strike(args){
    if(!enabled())return;
    if(hero.weapon==='sword')return swordStrike(args);
    const {angle,amount,level}=args,at=point(hero);
    if(rankOf(0)>=1&&hero.strikeDash){
      after(.12,()=>{
        api.effect('slash',at.x,at.z,3.15,.25,FIRE,{angle,weapon:'greatsword',side:'hero',
          sweep:3.3,combo:2,direction:-1,weight:.72,skill:1,imbueElement:'fire'});
        area(at,3.15,amount*.48,{id:'red-reversal',slot:0,tint:FIRE,impact:'slash',push:.15,filter:inArc(at,angle,1.65)});
        api.cue('slash',.56,at,angle);
      });
    }
    if(hero.evolved&&level===3)after(.1,()=>cross(at,angle,amount*.27,true));
    if(hero.attackFinisher||level>=2){
      if(buff.pillar?.r>=3&&buff.pillar.covers(hero))wave(at,angle,amount*.44,7,.62,true,'pillar-edge');
      if(rankOf(0)>=3&&stock>=3)wave(at,angle,amount*.36,6,.57,true,'red-edge');
    }
  }
  function contact(blade){
    // Each connecting sweep earns at most one deposit, even in a crowd.
    if(hero.weapon!=='greatsword'||!enabled()||blade.mounted||blade===lastSweep)return;
    lastSweep=blade;
    if(!blade.finisher&&!blade.charge&&!blade.dash&&blade.combo!==2)return;
    const add=blade.charge>=2?2:1;
    if(stock>=capacity())return;
    stock=Math.min(capacity(),stock+add);
    stockView??=visual('bladeStock',{color:FIRE,radius:1.05});
    Object.assign(stockView,{count:stock,full:stock===capacity(),spin:time()});
    if(stock===capacity())burst('mastery',hero.x,hero.z,.55,.28,FIRE,{rank:1});
  }
  function arm(id,amount){
    const wait=id==='cyclone'?(rankOf(0)>=1?2.35:1.85):id==='skyfall-leap'?.7:.16;
    chain={id,amount,next:id==='origin'?2:3,until:time()+wait+1.15};
  }
  function nextBeat(id){
    return enabled()&&chain?.id===id&&time()<=chain.until?chain.next:0;
  }
  function follow(beat){
    if(!chain||chain.next!==beat||!enabled())return;
    const {amount:A,id}=chain,angle=aimAngle(10);
    hero.angle=angle;
    if(beat===2){
      chain.next=3;chain.until=time()+1.4;
      const foe=nearest(hero,7,{filter:inArc(hero,angle,1.2)}),length=foe?Math.min(2.25,Math.max(0,gap(foe,hero)-1.45)):1.25;
      const to=api.step(hero,angle,length,.35,true);
      if(gap(hero,to)>.12)startMotion({angle,length:gap(hero,to),duration:.115,ease:true,dash:true,grace:.02});
      for(const side of [-1,1]){
        after(side===-1?.035:.135,()=>{
          const arc=angle+side*.26;
          api.slashFx(3.45,.2,side===1?GOLD:FIRE,{angle:arc,sweep:2.85,combo:side===1?1:2,
            direction:side,weight:.73,dash:true,imbueElement:'fire'});
          area(hero,3.45,A*.27,{id,slot:0,tint:FIRE,impact:'slash',push:.09,filter:inArc(hero,arc,1.425)});
          api.cue('slash',.59,hero,arc);
        });
      }
      return;
    }
    chain=null;
    const at=point(hero),count=stock;
    stock=0;
    if(stockView){drop(stockView);stockView=null}
    const sweep=id==='cyclone'?Math.PI*2:3.8;
    api.slashFx(3.6,.32,FIRE,{sweep,combo:3,direction:1,finisher:true,weight:1,charge:2,imbueElement:'fire'});
    area(at,3.6,A*.4,{id,slot:0,tint:FIRE,impact:'slash',push:.46,heavy:true,poise:8,filter:inArc(at,angle,sweep/2)});
    api.cue('slash',1,hero,angle,'finisher');
    wave(at,angle,A*.42,10,.87,true,'red-moon');
    // The first wave is free. Additional banked cuts stagger down the lane
    // so a moving enemy can escape and the player can start the next combo.
    for(let i=0;i<count;i++)after(.075*(i+1),()=>{
      const side=i%2?-1:1,from=api.step(at,angle+side*Math.PI/2,.48,.12,true);
      wave(from,angle-side*.09,A*.23,10,.6,true,'red-moon');
    });
    if(hero.evolved)after(.09,()=>cross(at,angle,A*.28,true));
    if(rankOf(0)>=4&&count===capacity()){
      const end=api.step(at,angle,8,.15,true);
      after(.49,()=>{
        burst('thrust',end.x,end.z,1.3,.35,FIRE,{angle:angle+Math.PI,toX:at.x,toZ:at.z});
        line(end,at,1,A*.68,{id:'returning-moon',slot:0,tint:FIRE,impact:'slash',push:.42,poise:12});
        api.cue('slash',.86,at,angle);
      });
    }
    if(count)api.noteTechnique('홍월참 · 검기 '+count+'개 방출',.95);
  }
  function step(){
    if(chain&&(hero.mounted||time()>chain.until+.1))chain=null;
    if(stockView)Object.assign(stockView,{x:hero.x,z:hero.z,spin:time()*1.7,hidden:hero.mounted});
  }
  function hud(id){
    if(hero.weapon!=='greatsword'||!enabled())return null;
    const beat=nextBeat(id),name=beat===2?'교차 베기':beat===3?'홍월참':'';
    return {stock,capacity:capacity(),beat,name,remaining:beat?Math.min(1,(chain.until-time())/1.15):0};
  }
  return {arm,contact,strike,nextBeat,follow,step,hud};
}
