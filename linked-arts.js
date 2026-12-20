// A cast creates a short opportunity that can be spent by the next input.
// No extra action button, independent cooldown or persistent save state.
export const linkedArts=[
  {weapon:'sword',slot:0,id:'dawn-thread',name:'여명의 실',style:'귀환 베기',art:'dawn-reprisal',cost:21,cooldown:5,
    icon:'M3 6h17L5 20m0-7v7h7',
    description:'직선으로 베고 1초 뒤 검기가 내 위치로 돌아옵니다. 그 전에 옆으로 대시하면 새 경로를 따라 더욱 강하게 벱니다.',
    ranks:['사거리가 2m 늘고 돌아오는 검기가 넓어집니다.','첫 베기가 적을 1.5초간 늦춥니다.','대시로 꺾은 검기가 일반 적을 0.7초간 기절시킵니다.','꺾은 검기가 돌아올 때 내 주위를 한 바퀴 벱니다.']},
  {weapon:'sword',slot:1,id:'watch-seal',name:'파수의 인',style:'방어 · 발도',art:'grounding',cost:14,cooldown:9,instant:true,
    icon:'M12 2 3 6l9 16 9-16zM8 9h8m-4 0v8',
    description:'0.45초간 피해를 막습니다. 4초 안에 모아치기를 놓으면 인장이 검기로 변합니다. 3단계에서는 세 방향으로 갈라집니다.',
    ranks:['방어 시간이 0.2초 늘어납니다.','검기가 적을 1초간 45% 늦춥니다.','2단계부터 세 갈래 검기를 날립니다.','최대로 모으면 대시가 한 번 충전됩니다.']},
  {weapon:'greatsword',slot:0,id:'furnace',name:'풀무의 심장',style:'폭발 조율',art:'fault-hammer',cost:24,cooldown:7,
    icon:'M5 5l14 14M4 10l6-6 4 4-6 6zM2 22h20',
    description:'적의 발밑을 내려쳐 불씨를 심습니다. 3초 뒤 터지기 전에 2단계 이상 모아치기로 불씨를 폭발시키면 위력이 커집니다.',
    ranks:['처음 내리칠 때 검기를 하나 모읍니다.','불씨 위에 있는 일반 적의 발을 1초간 묶습니다.','모아치기로 터뜨리면 폭발 반경이 1m 늘어납니다.','모아치기로 터뜨린 자리에 3초 동안 용암이 남습니다.']},
  {weapon:'greatsword',slot:1,id:'living-rock',name:'움직이는 반석',style:'수비 · 진격',art:'anchor',cost:15,cooldown:9,instant:true,
    icon:'M2 19 8 5h8l6 14zM8 13h8m-4-4 4 4-4 4',
    description:'검기 하나를 모으고 4초간 반석을 두릅니다. 다음 대시 끝에 충격파를 남기고 평타 두 번을 건너뛰어 3타를 모을 수 있습니다.',
    ranks:['시전 즉시 대시를 한 번 충전합니다.','충격파에 맞은 일반 적이 1초간 기절합니다.','시전 시 검기를 두 개 모읍니다.','충격파가 지나간 뒤 0.4초 만에 여진이 일어납니다.']},
  {weapon:'bow',slot:0,id:'split-flight',name:'갈래깃',style:'방향 전환',art:'crosswind-volley',cost:21,cooldown:6,
    icon:'M12 22V3m-4 4 4-4 4 4M2 9l10 10 10-10M2 14V9h5m10 0h5v5',
    description:'세 갈래로 화살을 쏩니다. 2초 안에 대시하면 이동이 끝난 위치에서 표적을 다시 조준해 두 번째 일제 사격을 합니다.',
    ranks:['첫 사격이 깃 하나씩을 새깁니다.','두 번째 사격은 다섯 갈래로 나갑니다.','두 번째 사격이 한 명 더 관통합니다.','두 번째 사격의 가운데 화살은 깃 둘을 새깁니다.']},
  {weapon:'bow',slot:1,id:'dew-post',name:'이슬 초소',style:'교차 사격',art:'trail-mark',cost:15,cooldown:10,
    icon:'M12 3 3 19h18zM12 7v14M6 14h12',
    description:'현재 자리에 5초간 초소를 세웁니다. 순례자가 공격할 때마다 초소가 가까운 적에게 지원 사격합니다. 모아치기에는 관통 화살을 쏩니다. 최대 세 번.',
    ranks:['초소가 2초 더 유지됩니다.','지원 사격이 깃 하나를 새깁니다.','초소에서 네 번까지 쏩니다.','모아치기에 맞춰 쏜 화살은 일반 적을 0.8초간 기절시킵니다.']},
  {weapon:'wand',slot:1,id:'answering-choir',name:'응답의 합창',style:'소환수 협공',art:'relay',cost:16,cooldown:9,
    icon:'M12 2v14m0-13 7 2v6m-7 4a4 3 0 1 1-8 2 4 3 0 1 1 8-2',
    description:'소환수가 없으면 하나를 부릅니다. 6m 안에 역량 3 이하 소환수가 있으면 생명을 3% 회복합니다(양이 있으면 5%). 5초 안에 2단계 이상 모아치기로 전투 소환수 셋까지 함께 빛살을 쏩니다.',
    ranks:['합창을 준비할 때 소환수의 생명을 15% 회복합니다.','합창의 빛살이 적을 2초간 늦춥니다.','전투 소환수 다섯까지 합창합니다.','3단계로 모으면 빛살이 모인 곳에서 폭발이 일어납니다.']}
];

export function createLinkedArts({api,now,spawn,burst,visual,drop,area,line,nearest,slow,shot,quickCut,
    groundTarget,bankEdge,lavaPool,edenAttackElement}){
  const {hero,allies}=api;
  const gold='#ffdb85',ice='#91e7ed',fire='#ff9256',green='#b1ffe6';
  const point=p=>({x:p.x,z:p.z});
  const angle=(p,q)=>Math.atan2(q.x-p.x,q.z-p.z);
  const gap=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
  const slots=[null,null];
  function arm(slot,id,seconds,view,hint,callbacks){
    const start=now(),until=start+seconds;
    const prev=slots[slot];if(prev)prev.clear();
    const flag={kind:hero.weapon,technique:id,start,until,color:view.color};
    const state={...callbacks,until,clear(){
      if(slots[slot]!==state)return;
      slots[slot]=null;drop(view);
      if(hero.utility===flag)hero.utility=null;
    }};
    slots[slot]=state;
    if(slot)hero.utility=flag;
    api.noteTechnique(hint,1.65);
    spawn({step(){
      if(slots[slot]!==state)return false;
      if(now()>=until){
        state.clear();
        state.expire?.();
        return false;
      }
      view.progress=(now()-start)/seconds;
      state.update?.(view);
      return true;
    }});
  }
  function afterDash(fn){
    const due=now()+.18;
    spawn({step(){if(now()+1e-7<due)return true;fn();return false}});
  }
  const casts={
    'dawn-thread'(A,r){
      const from=point(hero),to=api.step(from,hero.angle,r>=1?10:8,.16,true);
      const element=edenAttackElement(),tint=element?fire:gold;
      const option={id:'dawn-thread',slot:0,impact:'slash',tint,element};
      burst('thrust',from.x,from.z,1,.32,tint,{toX:to.x,toZ:to.z,angle:hero.angle});
      line(from,to,.78,A*.78,{...option,onHit:e=>{if(r>=2)slow(e,.42,1.5)}});
      const recall=dashed=>{
        const end=api.step(to,angle(to,hero),gap(to,hero),.16,true);
        burst('beam',to.x,to.z,1,.32,tint,{toX:end.x,toZ:end.z});
        line(to,end,r>=1?1.12:.84,A*(dashed?1.32:.85),{...option,heavy:dashed,stun:dashed&&r>=3?.7:0});
        if(dashed&&r>=4)quickCut(hero,hero.angle,2.7,Math.PI*2,A*.55,option);
      };
      arm(0,option.id,1,visual('lane',{...to,toX:hero.x,toZ:hero.z,color:tint,radius:.23}),'여명의 실 · 옆으로 대시',{
        update(f){f.toX=hero.x;f.toZ=hero.z},
        dash(){this.clear();afterDash(()=>recall(true))},expire(){recall(false)}
      });
    },
    'watch-seal'(A,r){
      api.protect(r>=1?.65:.45);
      const id='watch-seal';
      arm(1,id,4,visual('shield',{radius:1.4,color:gold}),'파수의 인 · 모아치기로 발도',{
        update(f){Object.assign(f,point(hero))},
        strike(level,a){
          if(!level)return;
          this.clear();
          const split=level>=(r>=3?2:3);
          for(const off of split?[-.38,0,.38]:[0]){
            const s=shot(a+off,17,A*(off?.48:.88),10,gold,'crescent',.52,{id,slot:1,pierce:7,element:edenAttackElement()});
            s.art='sword';s.charged=false;s.charge=0;
            if(r>=2)s.kitOnHit=e=>slow(e,.45,1);
          }
          if(level===3&&r>=4)api.dash.add();
        }
      });
    },
    furnace(A,r){
      const p=point(groundTarget(9)),opt={id:'furnace',slot:0,tint:fire,impact:'force',element:'fire'};
      burst('slam',p.x,p.z,2.4,.43,fire);
      area(p,2.4,A*.82,{...opt,onHit:e=>{if(r>=2&&!e.boss)e.kitRootUntil=Math.max(now()+1,e.kitRootUntil||0)}});
      if(r>=1)bankEdge();
      const explode=early=>{
        const radius=early&&r>=3?3.7:2.7;
        burst('flameRing',p.x,p.z,radius,.5,fire);
        area(p,radius,A*(early?1.66:.60),{...opt,heavy:true,poise:10,push:.8});
        if(early&&r>=4)lavaPool(p,A*.22,3,0);
      };
      arm(0,opt.id,3,visual('target',{...p,color:fire,radius:2.7}),'풀무 · 2단계 모아치기로 폭발',{
        strike(level){if(level>=2){this.clear();explode(true)}},expire(){explode(false)}
      });
    },
    'living-rock'(A,r){
      const id='living-rock';
      bankEdge(r>=3?2:1);
      if(r>=1)api.dash.add();
      arm(1,id,4,visual('rage',{color:fire}),'반석 · 대시 후 3타 모아치기',{
        update(f){Object.assign(f,point(hero))},
        dash(){
          this.clear();afterDash(()=>{
            const p=point(hero),opt={id,slot:1,tint:fire,impact:'force'};
            burst('slam',p.x,p.z,2.8,.44,fire);
            area(p,2.8,A*.83,{...opt,stun:r>=2?1:0,heavy:true});
            api.readyFinisher();
            if(r>=4)spawn({due:now()+.4,step(){
              if(now()<this.due)return true;
              burst('crack',p.x,p.z,2.8,.5,fire,{angle:hero.angle});
              area(p,2.8,A*.54,opt);return false;
            }});
          });
        }
      });
    },
    'split-flight'(A,r){
      const id='split-flight';
      function volley(second){
        const e=nearest(hero,16),a=second&&e?angle(hero,e):hero.angle;
        const n=second&&r>=2?2:1;
        burst('fan',hero.x,hero.z,2.2,.26,ice,{spread:n*.39,angle:a});
        for(let i=-n;i<=n;i++){
          const s=shot(a+.195*i,21,A*(i?.28:second?1.04:.92),16,ice,'arrow',.26,{id,slot:0,pierce:second&&r>=3?1:0});
          s.charged=false;s.charge=0;
          if(!second&&r>=1)s.featherCount=1;
          if(second&&!i&&r>=4)s.featherCount=2;
        }
      }
      volley(false);
      arm(0,id,2,visual('pinions',{color:ice,count:3,angle:hero.angle}),'갈래깃 · 대시로 다시 사격',{
        update(f){Object.assign(f,point(hero),{angle:hero.angle})},
        dash(){this.clear();afterDash(()=>volley(true))}
      });
    },
    'dew-post'(A,r){
      const p=point(hero),id='dew-post';
      let count=r>=3?4:3;
      arm(1,id,r>=1?7:5,visual('lantern',{...p,color:ice,radius:1.1}),'초소 · 공격에 맞춰 지원 사격',{
        strike(level){
          const e=nearest(p,13);if(!e)return;
          const s=shot(angle(p,e),20,A*(level?.58:.39),13,ice,'arrow',.25,{id,slot:1,from:p,pierce:level?6:0});
          if(r>=2)s.featherCount=1;
          if(level&&r>=4)s.kitOnHit=foe=>{if(!foe.boss)foe.kitStunUntil=Math.max(now()+.8,foe.kitStunUntil||0)};
          if(!--count)this.clear();
        }
      });
    },
    'answering-choir'(A,r){
      const id='answering-choir';
      const living=()=>allies.filter(a=>a.role==='familiar'&&a.hp>0);
      if(!living().length)api.summonCreatures(undefined,{single:true,kitSlot:1});
      // Light voices lend support at the start of the chorus. One heal
      // per call, regardless of group size. Sheep remain non-combatants.
      const small=living().filter(a=>['sheep','frog','fly','hail'].includes(a.kind)&&gap(a,hero)<=6);
      if(small.length&&hero.hp<hero.maxHp){
        const percent=small.some(a=>a.kind==='sheep') ? .05 : .03;
        const restored=Math.min(hero.maxHp-hero.hp,Math.ceil(hero.maxHp*percent));
        hero.hp+=restored;
        api.effect('text',hero.x,hero.z,1,.6,'#9cffb6',{text:'+'+restored});
      }
      if(r>=1)for(const a of living())a.hp=Math.min(a.maxHp,a.hp+Math.ceil(a.maxHp*.15));
      arm(1,id,5,visual('zone',{color:green,radius:1.4}),'합창 · 2단계 이상 모아치기',{
        update(f){Object.assign(f,point(hero))},
        strike(level){
          if(level<2)return;
          const target=nearest(hero,12);if(!target)return;
          this.clear();
          const p=point(target),sources=living().filter(a=>a.kind!=='sheep'&&gap(a,p)<14&&api.freeLine(a,p)).slice(0,r>=3?5:3);
          const opt={id,slot:1,tint:green,impact:'spirit'};
          for(const a of [hero,...sources]){
            burst('beam',a.x,a.z,.58,.42,green,{toX:p.x,toZ:p.z});
            line(a,p,.45,A*(a===hero?.67:.32),{...opt,onHit:e=>{if(r>=2)slow(e,.4,2)}});
          }
          if(level===3&&r>=4){
            burst('nova',p.x,p.z,2,.42,green);
            area(p,2,A*.76,opt);
          }
        }
      });
    }
  };
  return {
    casts,
    dash(){for(const state of slots)if(state?.until>now())state.dash?.()},
    strike(level,a){for(const state of slots)if(state?.until>now())state.strike?.(level,a)},
    reset(){for(const state of slots)state?.clear()}
  };
}
