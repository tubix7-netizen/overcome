// The songs of songs.js, sung in a fight. This module owns every clock and
// contact; song-vfx.js only reads the `fx` views it leaves behind.
const TAU=Math.PI*2;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const facing=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const turnTo=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
const ahead=(p,angle,d)=>({x:p.x+Math.sin(angle)*d,z:p.z+Math.cos(angle)*d});
const row=(list,rank)=>list[clamp(rank,1,list.length)-1];
const tones={fire:'#ff9a4a',frost:'#8fe0ff',storm:'#c9a4ff',light:'#ffe08a',spirit:'#8df5bd',wind:'#a8f3ea'};
// Contact looks and reactions already known to the fight.
const touch={fire:['fire','fire'],frost:['frost',null],storm:['shock','shock'],light:['light',null],spirit:['spirit',null],wind:['slash',null]};
const burnShare=[.09,.12,.15,.18,.21],chillFor=[1.2,1.6,2,2.3,2.6],arcOdds=[.35,.5,.65,.75,.85],
  litShare=[.05,.07,.09,.11,.13],echoShare=[.26,.34,.42,.5,.58],windSpeed=[.08,.11,.14,.17,.2];
export const chorusPower=1.8,chorusSize=1.3;
const maxFx=90;

export function createSongEngine({api,hero,enemies,now,burn,slow,addSpeed}){
  const engaged=api.engaged||(()=>true),power=api.gracePower||(()=>40);
  const fx=[],entities=[];
  const voices=()=>hero.songs||[];
  const states=[0,1,2].map(()=>({ready:0,count:0,casts:0,swell:0,swellUntil:-1,sungAt:-9,grandAt:-9}));
  const earned=[0,0,0];
  let serial=0,wing=null,drained=0,wasEngaged=false;
  const low=e=>!e.boss&&!e.anchor;
  const mighty=e=>!!(e.boss||e.midBoss||e.title||e.elite||e.eliteMoves);
  const reach=e=>e.hurtRadius??e.radius??.4;

  function view(props){
    const f={id:++serial,from:now(),until:now()+1,...props};
    if(fx.length>=maxFx)fx.shift();
    fx.push(f);return f;
  }
  const spawn=step=>{entities.push(step);return step};
  const later=(seconds,run)=>{const at=now()+seconds;spawn(()=>{if(now()<at)return true;run();return false})};
  const foes=(from,range,skip)=>enemies.filter(e=>e.hp>0&&!skip?.has(e)&&dist(e,from)<=range+reach(e)&&api.freeLine(from,e))
    .sort((a,b)=>dist(a,from)-dist(b,from));

  // One contact ---------------------------------------------------------------
  function hit(verse,e,amount,angle,push=.2,{tick=false,poise=0,plain=false}={}){
    if(!(e.hp>0))return false;
    const {voice,index}=verse,{how}=voice;
    if(how.hunt&&mighty(e))amount*=1+how.hunt;
    const sharp=!plain&&how.sharp&&Math.random()<how.sharp;
    if(sharp)amount*=2;
    const [style,element]=touch[voice.hue],before=e.hp-(e.heldDamage||0);
    api.damageEnemy(e,amount,angle,e.boss?push*.15:push*(voice.hue==='wind'?2.1:1),false,'skill',false,
      {aug:true,kit:'song',song:index,gearEffect:true,color:tones[voice.hue],element:tick?null:element,impactStyle:style,kitTick:tick,poiseBonus:poise});
    const landed=e.hp-(e.heldDamage||0)<before;
    if(!landed)return false;
    if(sharp)view({kind:'sharp',hue:voice.hue,x:e.x,z:e.z,angle,until:now()+.3});
    if(!verse.touched){
      verse.touched=true;earned[index]++;
      for(const [i,other] of voices().entries())if(i!==index&&other?.when==='answer')tally(i,1,e,verse.depth+1);
    }
    if(e.hp<=0){
      earned[index]++;
      if(how.spread&&!verse.quiet){
        const at={x:e.x,z:e.z};
        view({kind:'bloom',hue:voice.hue,...at,size:1.9,until:now()+.5});
        later(.08,()=>area({...verse,quiet:true},at,1.9,verse.P*how.spread,{plain:true}));
      }
    }else if(!plain)colour(verse,e,amount,angle);
    if(how.spring&&verse.mana<8){const n=Math.min(how.spring,8-verse.mana);verse.mana+=n;api.recoverMana(n)}
    if(how.linger&&!verse.field&&!plain){verse.field=true;linger(verse,{x:e.x,z:e.z})}
    return true;
  }
  function colour(verse,e,amount,angle){
    const {voice}=verse,r=voice.hueRank,t=now();
    switch(voice.hue){
      case 'fire':burn(e,verse.P*row(burnShare,r),3,'song');break;
      case 'frost':if(!(e.chill>0)||t>=(e.songChill||0)){e.songChill=t+.4;api.chill(e,row(chillFor,r))}break;
      case 'storm':
        if(t>=(e.songArc||0)&&Math.random()<row(arcOdds,r)){
          e.songArc=t+.3;
          const next=foes(e,4.6,new Set([e]))[0];
          if(next){view({kind:'arc',hue:'storm',x:e.x,z:e.z,toX:next.x,toZ:next.z,until:t+.22});
            hit(verse,next,amount*.35,facing(e,next),.05,{plain:true})}
        }break;
      case 'light':e.songLit=row(litShare,r);e.songLitUntil=t+3;break;
      case 'spirit':
        if(t>=(e.songEcho||0)){
          e.songEcho=t+.25;
          later(.5,()=>{if(!(e.hp>0))return;view({kind:'echo',hue:'spirit',x:e.x,z:e.z,size:1.1,until:now()+.4});
            hit(verse,e,amount*row(echoShare,r),angle,.1,{plain:true})});
        }break;
      case 'wind':break;
    }
  }
  function area(verse,center,radius,amount,{push=.35,seen=null,plain=false,tick=false,poise=0,each}={}){
    if(!plain)api.breakNear(center.x,center.z,radius);
    let n=0;
    for(const e of enemies){
      if(!(e.hp>0)||seen?.has(e)||dist(e,center)>radius+reach(e)||!api.freeLine(center,e))continue;
      seen?.add(e);
      if(hit(verse,e,amount,dist(e,center)>.05?facing(center,e):hero.angle,push,{plain,tick,poise})){n++;each?.(e)}
    }
    return n;
  }
  function linger(verse,at){
    const {voice,P}=verse,until=now()+2.4;let next=now()+.4;
    view({kind:'field',hue:voice.hue,...at,size:1.5*Math.min(1.5,1+(voice.how.wide||0)),until});
    spawn(()=>{
      if(now()>=next){next+=.4;area({...verse,field:true,touched:true},at,1.5,P*voice.how.linger,{plain:true,tick:true,push:0})}
      return now()<until;
    });
  }
  function gather(verse,at){
    const until=now()+.32;
    view({kind:'pull',hue:verse.voice.hue,...at,size:4,until});
    let last=now();
    spawn(()=>{
      const dt=now()-last;last=now();
      for(const e of enemies){
        if(!(e.hp>0)||!low(e))continue;
        const d=dist(e,at);if(d>4||d<.7)continue;
        const pull=Math.min(d-.6,dt*9);api.shift(e,(at.x-e.x)/d*pull,(at.z-e.z)/d*pull,e.radius??.4);
      }
      return now()<until;
    });
  }

  // Twelve melodies -----------------------------------------------------------
  // `scale` is the share of power and size a side branch or a repeat keeps.
  const forms={
    lance(v,P,size,at,targets){
      const n=v.voice.count,span=Math.min(.42,2.2/n);
      for(let i=0;i<n;i++){
        const lane=(i-(n-1)/2),side=hero.angle+Math.PI/2,rise=.16+.055*i;
        const l=view({kind:'lance',hue:v.voice.hue,grand:v.grand,stage:v.voice.stage,size,x:hero.x+Math.sin(side)*lane*span,z:hero.z+Math.cos(side)*lane*span,
          y:1.75+.18*Math.cos(lane),angle:hero.angle+lane*.16,held:now()+rise,until:now()+2.2});
        let target=targets[i%targets.length],speed=11;
        spawn(dt=>{
          if(now()<l.held){l.x=hero.x+Math.sin(side)*lane*span;l.z=hero.z+Math.cos(side)*lane*span;
            if(target?.hp>0)l.angle+=clamp(turnTo(facing(l,target),l.angle),-14*dt,14*dt);return true}
          if(!(target?.hp>0))target=foes(l,9)[0];
          if(target)l.angle+=clamp(turnTo(facing(l,target),l.angle),-16*dt,16*dt);
          speed=Math.min(24,speed+46*dt);
          l.x+=Math.sin(l.angle)*speed*dt;l.z+=Math.cos(l.angle)*speed*dt;l.y=Math.max(.8,l.y-2.4*dt);
          const e=enemies.find(e=>e.hp>0&&dist(e,l)<reach(e)+.34*size);
          if(e){
            hit(v,e,P,l.angle,.24);view({kind:'pierce',hue:v.voice.hue,grand:v.grand,x:e.x,z:e.z,angle:l.angle,size,until:now()+.3});
            l.until=0;return false;
          }
          if(!api.walkable(l.x,l.z,.05)||now()>=l.until){l.until=0;view({kind:'spark',hue:v.voice.hue,x:l.x,z:l.z,size:.6,until:now()+.22});return false}
          return true;
        });
      }
    },
    ring(v,P,size,at){
      const center={x:at.x,z:at.z},span=.46,seen=new Set();
      const from=now();view({kind:'ring',hue:v.voice.hue,grand:v.grand,stage:v.voice.stage,...center,size,until:from+span+.22,span});
      spawn(()=>{const p=clamp((now()-from)/span,0,1);area(v,center,size*(1-(1-p)**2),P,{seen,push:.62});return p<1});
    },
    pillar(v,P,size,at,targets){
      const spots=[targets[0]||at],extra=v.voice.how.more?1:0;
      for(const e of targets.slice(1,1+extra))spots.push(e);
      spots.forEach((spot,k)=>{
        const place={x:spot.x,z:spot.z},share=k?.3+.1*v.voice.how.more:1,n=v.voice.count;let done=0;
        const from=now()+.14*k;
        view({kind:'pillar',hue:v.voice.hue,grand:v.grand,stage:v.voice.stage,...place,size:size*(k?.8:1),from,until:from+.3+.3*n});
        spawn(()=>{
          if(now()<from+.2+.3*done)return true;
          area(v,place,size*(k?.8:1),P*share,{push:done?0.04:.12});
          if(!done)api.cue('impact',.5,place);
          return ++done<n;
        });
      });
    },
    blade(v,P,size){
      const until=now()+4.5,n=v.voice.count,touched=new Map(),spin0=Math.random()*TAU;
      const b=view({kind:'blade',hue:v.voice.hue,grand:v.grand,stage:v.voice.stage,x:hero.x,z:hero.z,size,count:n,spin:spin0,until});
      spawn(dt=>{
        b.spin+=dt*4.6;b.x=hero.x;b.z=hero.z;
        for(const e of enemies){
          if(!(e.hp>0)||now()<(touched.get(e)||0))continue;
          const d=dist(e,hero);
          if(Math.abs(d-size*.62)>size*.42+reach(e)||!api.freeLine(hero,e))continue;
          const bearing=facing(hero,e);
          for(let i=0;i<n;i++)if(Math.abs(turnTo(b.spin+i*TAU/n,bearing))<.55){
            touched.set(e,now()+.48);hit(v,e,P,bearing+Math.PI/2,.06);
            view({kind:'nick',hue:v.voice.hue,x:e.x,z:e.z,angle:bearing+Math.PI/2,until:now()+.2});break;
          }
        }
        return now()<until&&hero.hp>0;
      });
    },
    star(v,P,size,at,targets){
      const n=v.voice.count,center=targets[0]||at;
      for(let i=0;i<n;i++)later(.09*i,()=>{
        const live=targets.filter(e=>e.hp>0),aim=i%2===0&&live.length?live[(i/2)%live.length]:null,a=i*2.4+v.serial,d=.7+1.6*((i*.618)%1);
        const place=aim?{x:aim.x,z:aim.z}:{x:(center.x??at.x)+Math.sin(a)*d,z:(center.z??at.z)+Math.cos(a)*d};
        view({kind:'star',hue:v.voice.hue,grand:v.grand,stage:v.voice.stage,...place,size,land:now()+.36,until:now()+.78});
        later(.36,()=>{area(v,place,size,P,{push:.16});if(i%3===0)api.cue('impact',.34,place)});
      });
    },
    wave(v,P,size,at,targets){
      const base=targets[0]?facing(hero,targets[0]):hero.angle,lanes=[[0,1]];
      if(v.voice.how.more)for(const s of [-1,1])lanes.push([s*.62,.3+.1*v.voice.how.more]);
      for(const [off,share] of lanes){
        const angle=base+off,from=now(),seen=new Set(),far=8.5,speed=12.5,start={x:hero.x,z:hero.z};
        const w=view({kind:'wave',hue:v.voice.hue,grand:v.grand,stage:v.voice.stage,...start,angle,size:size*(share<1?.72:1),until:from+far/speed+.25});
        let gone=0;
        spawn(dt=>{
          const step=speed*dt;gone+=step;const next=ahead(w,angle,step);
          if(!api.walkable(next.x,next.z,.1)){w.until=Math.min(w.until,now()+.2);return false}
          w.x=next.x;w.z=next.z;
          for(const e of enemies){
            if(!(e.hp>0)||seen.has(e))continue;
            const dx=e.x-w.x,dz=e.z-w.z,along=dx*Math.sin(angle)+dz*Math.cos(angle),across=Math.abs(dx*Math.cos(angle)-dz*Math.sin(angle));
            if(Math.abs(along)>.55+reach(e)||across>w.size*.5+reach(e))continue;
            seen.add(e);hit(v,e,P*share,angle,.7);
          }
          return gone<far;
        });
      }
    },
    chain(v,P,size,at,targets){
      let source={x:hero.x,z:hero.z},alone=0;const seen=new Set();
      let target=targets[0],left=v.voice.count;
      const leap=()=>{
        if(!(target?.hp>0))target=foes(source,size,seen)[0];
        if(!target)return;
        const e=target;
        view({kind:'arc',thick:true,hue:v.voice.hue,grand:v.grand,x:source.x,z:source.z,toX:e.x,toZ:e.z,until:now()+.34});
        hit(v,e,P*(alone?.82:1),facing(source,e),.08);seen.add(e);source={x:e.x,z:e.z};left--;
        if(left<=0)return;
        target=foes(source,size,seen)[0];
        // With nobody else near, the light comes back to the same foe.
        if(!target&&e.hp>0&&alone<2){alone++;target=e;source={x:e.x+Math.sin(alone*2.1)*1.6,z:e.z+Math.cos(alone*2.1)*1.6}}
        if(target)later(.075,leap);
      };
      leap();
    },
    dove(v,P,size,at,targets){
      const n=v.voice.count;
      for(let i=0;i<n;i++){
        const start=hero.angle+Math.PI+(i-(n-1)/2)*.62,held=now()+.05*i;
        const d=view({kind:'dove',hue:v.voice.hue,grand:v.grand,stage:v.voice.stage,size,x:hero.x,z:hero.z,y:1.1,angle:start,held,phase:i*1.7,until:now()+3.4});
        let target=targets[i%targets.length],speed=7,back=false;
        spawn(dt=>{
          if(now()<held){d.x=hero.x;d.z=hero.z;return true}
          const age=now()-held;
          if(!back&&!(target?.hp>0))target=foes(d,10)[0]||null;
          const goal=back?hero:target;
          if(goal)d.angle+=clamp(turnTo(facing(d,goal),d.angle),-(3+9*Math.min(1,age))*dt,(3+9*Math.min(1,age))*dt);
          speed=Math.min(15,speed+11*dt);
          d.x+=Math.sin(d.angle)*speed*dt;d.z+=Math.cos(d.angle)*speed*dt;d.y=1.15+.55*Math.sin(Math.min(1,age/.7)*Math.PI);
          if(back){
            if(dist(d,hero)<.7){api.recoverMana(1);d.until=0;return false}
          }else{
            const e=enemies.find(e=>e.hp>0&&dist(e,d)<reach(e)+.34);
            if(e){hit(v,e,P,d.angle,.12);view({kind:'spark',hue:v.voice.hue,x:e.x,z:e.z,size:.8,until:now()+.26});back=d.back=true;d.angle+=Math.PI*.8;speed=9}
          }
          if(now()>=d.until){d.until=0;return false}
          return true;
        });
      }
    },
    gale(v,P,size,at,targets){
      const aim=targets[0]?facing(hero,targets[0]):hero.angle,swirls=[[0,1]];
      if(v.voice.how.more)swirls.push([Math.PI*.75,.3+.1*v.voice.how.more]);
      for(const [off,share] of swirls){
        const angle=aim+off,place=ahead(hero,angle,1),until=now()+2.4,every=2.4/v.voice.count;let tick=now()+.12;
        const g=view({kind:'gale',hue:v.voice.hue,grand:v.grand,stage:v.voice.stage,...place,size:size*(share<1?.75:1),until});
        spawn(dt=>{
          const next=ahead(g,angle,2.3*dt);
          if(api.walkable(next.x,next.z,.3)){g.x=next.x;g.z=next.z}
          for(const e of enemies){
            if(!(e.hp>0)||!low(e))continue;
            const d=dist(e,g);if(d>g.size*1.5||d<.45)continue;
            const pull=Math.min(d-.4,dt*2.6);api.shift(e,(g.x-e.x)/d*pull,(g.z-e.z)/d*pull,e.radius??.4);
          }
          if(now()>=tick){tick+=every;area(v,g,g.size,P*share,{push:0,tick:false})}
          return now()<until;
        });
      }
    },
    horn(v,P,size,at,targets){
      const aim=targets[0]?facing(hero,targets[0]):hero.angle,mouths=[[0,1]];
      if(v.voice.how.more)mouths.push([Math.PI,.3+.1*v.voice.how.more]);
      for(const [off,share] of mouths){
        const angle=aim+off,start={x:hero.x,z:hero.z};
        view({kind:'horn',hue:v.voice.hue,grand:v.grand,stage:v.voice.stage,...start,angle,size,until:now()+.55});
        later(.1,()=>{
          for(const e of enemies){
            if(!(e.hp>0)||dist(e,start)>size+reach(e)||Math.abs(turnTo(facing(start,e),angle))>1.0||!api.freeLine(start,e))continue;
            if(hit(v,e,P*share,facing(start,e),.8,{poise:share<1?4:12})&&low(e)&&e.hp>0)e.kitStunUntil=Math.max(e.kitStunUntil||0,now()+.5);
          }
        });
      }
      api.cue('impact',.55,hero);
    },
    wing(v,P,size){
      if(wing)wing.view.until=Math.min(wing.view.until,now()+.1);
      const until=now()+2.5+(v.voice.how.more?.3*v.voice.how.more:0);
      const w=view({kind:'wing',hue:v.voice.hue,grand:v.grand,stage:v.voice.stage,x:hero.x,z:hero.z,size,until});
      const mine=wing={until,view:w};
      spawn(()=>{
        w.x=hero.x;w.z=hero.z;w.angle=hero.angle;
        if(now()<until&&wing===mine)return true;
        if(wing===mine)wing=null;
        view({kind:'ring',hue:v.voice.hue,grand:v.grand,stage:v.voice.stage,x:hero.x,z:hero.z,size,until:now()+.5,span:.3});
        area(v,hero,size,P,{push:.6});api.cue('impact',.5,hero);
        return false;
      });
    },
    vine(v,P,size,at,targets){
      for(const [i,e] of targets.slice(0,v.voice.count).entries()){
        const root={x:hero.x,z:hero.z};
        const vine=view({kind:'vine',hue:v.voice.hue,grand:v.grand,stage:v.voice.stage,x:root.x,z:root.z,toX:e.x,toZ:e.z,phase:i*2.1,grown:now()+.26,until:now()+1.9});
        later(.26,()=>{
          if(!(e.hp>0))return;
          if(low(e))e.kitStunUntil=Math.max(e.kitStunUntil||0,now()+.8);else slow(e,.3,1.4);
          hit(v,e,P,facing(root,e),0);
          for(let k=1;k<=3;k++)later(.4*k,()=>{vine.toX=e.x;vine.toZ=e.z;hit(v,e,P,0,0,{tick:true})});
        });
      }
    }
  };
  const anywhere=new Set(['ring','blade','wing']);
  const range={lance:9,star:8.5,pillar:8.5,chain:7.5,dove:9.5,vine:7,wave:8,gale:7,horn:4.2,ring:4.6,blade:5,wing:9};

  // Returns false when nobody is there to hear it; the moment is then kept.
  function sing(index,at,depth=0){
    const voice=voices()[index],state=states[index];
    if(!voice||!engaged()||hero.hp<=0)return false;
    const targets=foes(hero,range[voice.form]*(1+(voice.how.wide||0)*.5));
    if(!targets.length)return false;
    // Start with the foe that was just touched, when it is in reach.
    if(at?.hp>0){const i=targets.indexOf(at);if(i>0){targets.splice(i,1);targets.unshift(at)}}
    if(voice.how.hunt)targets.sort((a,b)=>mighty(b)-mighty(a));
    const t=now();
    state.casts++;state.ready=t+voice.gap;state.sungAt=t;
    state.swell=voice.how.swell?(state.swellUntil>t?Math.min(5,state.swell+1):0):0;state.swellUntil=t+8;
    const grand=!!voice.chorus&&state.casts%voice.chorus===0;
    const P=power()*voice.power*(1+(voice.how.swell||0)*state.swell)*(grand?chorusPower:1);
    const size=voice.size*(grand&&voice.form!=='chain'?chorusSize:1);
    const verse={voice,index,P,grand,depth,serial:++serial,touched:false,field:false,mana:0};
    if(grand){
      state.grandAt=t;
      view({kind:'chorus',hue:voice.hue,stage:voice.stage,x:hero.x,z:hero.z,size:3.2,until:t+.95,follow:true});
      api.effect('text',hero.x,hero.z-.35,1,.85,tones[voice.hue],{text:'후렴 · '+voice.name});
      if(voice.stage>=3)for(const [i,other] of states.entries())if(i!==index)other.ready-=.8;
    }else view({kind:'staff',hue:voice.hue,stage:voice.stage,x:hero.x,z:hero.z,size:1.5,until:t+.5,follow:true});
    api.cue('song',grand?1:.62,hero,hero.angle,undefined,{song:{index,form:voice.form,hue:voice.hue,grand,stage:voice.stage,step:state.casts}});
    if(voice.hue==='wind')addSpeed(row(windSpeed,voice.hueRank),2);
    if(voice.how.pull)gather(verse,anywhere.has(voice.form)?hero:targets[0]);
    const perform=v=>forms[voice.form](v,v.P,size,hero,targets.filter(e=>e.hp>0).length?targets.filter(e=>e.hp>0):foes(hero,range[voice.form]));
    perform(verse);
    // A branch for the melodies that cannot simply add numbers.
    if(voice.how.more&&voice.form==='ring')later(.26,()=>forms.ring({...verse,grand:false},P*(.3+.1*voice.how.more),size*.86,targets[0]||hero));
    if(voice.how.again)later(.55,()=>{if(engaged()&&hero.hp>0)perform({...verse,P:P*voice.how.again,grand:false,serial:++serial})});
    return true;
  }
  // Verses start on the next step, never inside the blow that called them.
  const pending=[null,null,null];
  function tally(index,n,at,depth=0){
    const voice=voices()[index],state=states[index];
    if(!voice||!engaged())return;
    state.count=Math.min(voice.need,state.count+n);
    if(state.count>=voice.need-1e-6&&now()>=state.ready&&depth<=6)pending[index]??={at,depth};
    if(voice.need===1)state.count=0;
  }
  const happen=(when,n=1,at)=>{for(const [i,voice] of voices().entries())if(voice?.when===when)tally(i,n,at)};

  let lastCharge=-1;
  return {
    fx,states,earned,
    get active(){return voices().some(Boolean)},
    contact(e,kind,maneuver,critical){
      if(maneuver?.aug||maneuver?.gearEffect||maneuver?.shot?.gearEffect||maneuver?.slotPower)return;
      const host=!!(maneuver?.familiarArt||maneuver?.shot?.familiar||maneuver?.familiarOrigin);
      if(kind==='weapon'||host){
        const level=maneuver?.level||0;
        if(!level)happen('strike',host?.34:1,e);
        else if(level>=2&&now()!==lastCharge){lastCharge=now();happen('charge',1,e)}
      }
      if(maneuver?.kitChargeLevel>=2&&now()!==lastCharge){lastCharge=now();happen('charge',1,e)}
      if(critical)happen('crit',1,e);
    },
    bossHurt(e,damage){
      if(!e.boss||!voices().some(v=>v?.when==='fell'))return;
      drained+=damage/e.maxHp;
      while(drained>=.04){drained-=.04;happen('fell',1,e)}
    },
    skill(slot){happen(slot===1?'step':'art')},
    dashEnd(){happen('dash')},
    evade(){happen('evade')},
    kill(e){if(!e.anchor&&!e.ally)happen('fell',1)},
    wounded(){if(hero.hp>0)happen('wound')},
    damageScale(e,maneuver){return e.songLitUntil>now()&&!(maneuver?.kit==='song'&&maneuver.kitTick)?1+e.songLit:1},
    incoming(points){return wing&&now()<wing.until?points*.75:points},
    celebrate(index){
      const v=voices()[index];if(!v)return;
      view({kind:'chorus',hue:v.hue,stage:Math.max(2,v.stage),x:hero.x,z:hero.z,size:3.6,until:now()+1.25,follow:true});
    },
    // Contacts and kills since the last call: they ripen the songs.
    takeEarned(){const list=[...earned];earned.fill(0);return list},
    step(dt){
      const t=now(),live=engaged();
      if(live&&!wasEngaged)for(const [i,s] of states.entries()){const v=voices()[i];s.ready=t+(v?.when==='beat'||v?.when==='low'?1.2:0)}
      wasEngaged=live;
      if(live)for(const [i,voice] of voices().entries()){
        if(!voice||t<states[i].ready)continue;
        if(voice.when==='beat'||voice.when==='low'&&hero.hp<hero.maxHp*.4){if(!sing(i))states[i].ready=t+.25}
        // A finished count waits for the rest to end instead of being lost.
        else if(voice.need>1&&states[i].count>=voice.need-1e-6)tally(i,0);
        const call=pending[i];pending[i]=null;
        if(call&&sing(i,call.at,call.depth))states[i].count=0;
      }else pending.fill(null);
      for(let i=entities.length-1;i>=0;i--){const step=entities[i];if(step(dt)===false){const at=entities.indexOf(step);if(at>=0)entities.splice(at,1)}}
      for(let i=fx.length-1;i>=0;i--){const f=fx[i];if(f.follow){f.x=hero.x;f.z=hero.z}if(t>=f.until)fx.splice(i,1)}
    },
    hud(){
      const t=now();
      return voices().map((voice,i)=>voice&&{index:i,hue:voice.hue,form:voice.form,stage:voice.stage,name:voice.name,when:voice.when,need:voice.need,
        count:states[i].count,wait:Math.max(0,states[i].ready-t),gap:voice.gap,sung:t-states[i].sungAt<.4,grand:t-states[i].grandAt<.6,
        chorusIn:voice.chorus?voice.chorus-states[i].casts%voice.chorus:0});
    },
    reset(){pending.fill(null);entities.length=0;fx.length=0;wing=null}
  };
}
