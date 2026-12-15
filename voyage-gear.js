// Each voyage piece carries its own trigger in addition to the slot power.
// Weapons change shape with a promotion, including the ten heroic designs.
export const voyageGear={
  tideBell:{name:'밀물의 종',slot:'weapon',shape:'sword',rar:'legend',family:'cantor',
    effect:'2단계 이상 모아치기 후 3초 안에 기술을 쓰면 앞뒤로 파도가 퍼져 적을 냉각합니다. 기술 종류와 관계없이 모아치기당 한 번 발동합니다.',
    aff:{atk:.15,finisher:.14,manaCapacity:10},finish:['#166384','#d2fafb','#62edf5']},
  kilnTooth:{name:'가마의 송곳니',slot:'weapon',shape:'greatsword',rar:'legend',family:'kindler',
    effect:'최대 모아치기를 내지른 자리에 불씨를 남깁니다. 3초 안에 대시하면 불씨와 착지점이 차례로 터집니다.',
    aff:{atk:.17,finisher:.18,nova:.09},finish:['#802328','#ffe6a1','#ff7047']},
  starNet:{name:'별을 낚는 그물',slot:'weapon',shape:'bow',rar:'legend',family:'scout',
    effect:'첫째 기술과 둘째 기술을 4초 안에 잇거나 거꾸로 쓰면 적에게 별빛 세 줄기가 모여듭니다. 재발동 4초.',
    aff:{atk:.15,cdr:.08,skill:.12},finish:['#423487','#fff7c6','#bea6ff']},
  oliveStaff:{name:'비둘기의 감람가지',slot:'weapon',shape:'wand',rar:'legend',family:'wayfarer',
    effect:'2단계 이상 모아치기 적중 후 3초 안에 대시하면 출발점에 꽃이 피고 최대 생명의 5%와 마나 8을 회복합니다. 재발동 6초.',
    aff:{skill:.14,atk:.13,manaRegen:.5},finish:['#357344','#fbffba','#acfa75']},
  sundial:{name:'그림자를 되감는 해시계',slot:'weapon',shape:'scales',rar:'legend',family:'watchman',
    effect:'무기 공격 네 번마다 재사용 시간이 가장 많이 남은 기술을 1.4초 앞당깁니다. 재발동 2초.',
    aff:{atk:.14,aspd:.11,manaCapacity:10},finish:['#8d493a','#fff0c9','#ffa05f']},
  beacon:{name:'등대지기의 관',slot:'helm',shape:'helm',rar:'legend',family:'cantor',
    effect:'대시 후 2초 안에 기술을 쓰면 가장 가까운 적에게 빛이 떨어져 2초 동안 약점을 노출합니다. 재발동 4초.',
    aff:{hp:30,cdr:.07,skill:.1},finish:['#3f598b','#fff0c4','#6accff']},
  reefMail:{name:'산호초 흉갑',slot:'armor',shape:'armor',rar:'legend',family:'warder',
    effect:'피격 후 4초 안에 무기 공격을 하면 발밑에서 산호가 솟습니다. 적중 시 최대 생명의 4%를 회복합니다. 재발동 5초.',
    aff:{hp:40,dr:.065,nova:.08},finish:['#962d53','#ffd8cd','#ff7994']},
  compass:{name:'길을 묻는 나침반',slot:'belt',shape:'belt',rar:'legend',family:'scout',
    effect:'둘째 기술 후 4초 안에 2단계 이상 모아치기를 맞히면 첫째 기술을 2초 앞당기고 마나 10을 회복합니다. 재발동 4초.',
    aff:{manaCapacity:12,crit:.05,finisher:.14},finish:['#14646e','#ffeeb4','#4addc5']},
  cloudRunner:{name:'구름길을 여는 신',slot:'boots',shape:'boots',rar:'legend',family:'wayfarer',
    effect:'대시 경로에 세 번 벼락이 내립니다. 적마다 한 번 피해를 주고 일반 적을 0.7초간 기절시킵니다. 재발동 3초.',
    aff:{spd:.085,cdr:.06,rushSpeed:.14},finish:['#616ca4','#ffefd4','#aebdff']},
  harbor:{name:'고요한 항구',slot:'shield',shape:'shield',rar:'legend',family:'warder',
    effect:'피격 후 3초 안에 둘째 기술을 쓰면 주위에 서리 파동이 퍼지고 최대 생명의 7%를 회복합니다. 재발동 8초.',
    aff:{dr:.068,hp:36,manaCapacity:8},finish:['#18518a','#ffd39e','#6ee4ff']},
  foamBlade:{name:'물거품 칼날',slot:'weapon',shape:'sword',rar:'epic',family:'wayfarer',
    effect:'대시 후 1.5초 안에 무기 공격을 하면 전방에 물방울이 터져 적을 냉각합니다. 재발동 3초.',
    aff:{atk:.12,spd:.06},finish:['#217a96','#edffff','#83fff2']},
  anchor:{name:'닻을 올리는 자',slot:'weapon',shape:'greatsword',rar:'epic',family:'warder',
    effect:'2단계 이상 모아치기를 하면 전방에 닻이 떨어져 일반 적을 0.8초간 기절시킵니다. 재발동 3초.',
    aff:{atk:.12,poisePower:.12},finish:['#4a5863','#edc493','#f1b06b']},
  gull:{name:'흰갈매기의 활',slot:'weapon',shape:'bow',rar:'epic',family:'scout',
    effect:'무기 공격 다섯 번마다 가장 가까운 적에게 약점을 1.4초 노출하는 깃을 날립니다.',
    aff:{atk:.11,aspd:.075},finish:['#506995','#f2fdff','#a3d4ff']},
  rainReed:{name:'비를 부르는 갈대',slot:'weapon',shape:'wand',rar:'epic',family:'cantor',
    effect:'첫째 기술 후 3초 안에 무기 공격을 하면 마나를 7 회복하고 적에게 물방울 한 발을 쏩니다. 재발동 4초.',
    aff:{skill:.13,manaRegen:.4},finish:['#2e6252','#fff8b7','#58e8a6']},
  ebbScale:{name:'썰물의 저울',slot:'weapon',shape:'scales',rar:'epic',family:'kindler',
    effect:'기술 사용 후 4초 안에 2단계 이상 모아치기를 적중시키면 가까운 적의 발밑에서 불꽃이 터집니다. 재발동 3초.',
    aff:{atk:.1,finisher:.14},finish:['#943d4f','#ffc28f','#ff957b']},
  chartHood:{name:'별지기의 두건',slot:'helm',shape:'helm',rar:'epic',family:'watchman',
    effect:'대시를 두 번 할 때마다 첫째 기술을 0.8초 앞당깁니다.',
    aff:{hp:20,cdr:.05},finish:['#66387b','#ffedbb','#e3a0ff']},
  sail:{name:'돛을 기운 겉옷',slot:'armor',shape:'armor',rar:'epic',family:'wayfarer',
    effect:'생명이 절반 이하일 때 대시하면 1초 뒤 최대 생명의 5%를 회복합니다. 재발동 8초.',
    aff:{hp:24,dr:.06},finish:['#357278','#fffbd8','#77e5e0']},
  rope:{name:'세 겹 밧줄',slot:'belt',shape:'belt',rar:'epic',family:'cantor',
    effect:'무기 공격 세 번마다 마나를 4 회복합니다. 재발동 1.5초.',
    aff:{aspd:.07,manaCapacity:10},finish:['#9d5631','#fee1a8','#ffbe5b']},
  embersoles:{name:'불씨를 쫓는 장화',slot:'boots',shape:'boots',rar:'epic',family:'kindler',
    effect:'첫째 기술 후 3초 안에 대시하면 착지점에 불길을 일으킵니다. 재발동 3초.',
    aff:{spd:.07,skill:.08},finish:['#8a3339','#ffe1af','#ff8c55']},
  breakwater:{name:'파도를 가르는 방패',slot:'shield',shape:'shield',rar:'epic',family:'warder',
    effect:'피격 후 3초 안에 대시하면 출발점에서 서리가 터져 근처 적을 냉각합니다. 재발동 5초.',
    aff:{dr:.058,hp:20},finish:['#4a468e','#fff1d5','#a6a8ff']}
};

// The primed state lives only for this fight. Both halves of a link require
// its named piece, and each armed link can be spent once, even in a crowd.
export function createVoyagePowers({hero,now,active,skillReady,gracePower,recoverMana,
  nearestFoe,ring,zone,frost,later,offset,dart,heal,wears,trigger}){
  const count={},until={};
  let furnace,cloudStart,lastSpell;
  const color=id=>voyageGear[id].finish[2];
  function arm(id,span){
    if(!wears(id))return;
    until[id]=now()+span;
  }
  function proc(id,delay,where=hero,kit='nova'){
    return trigger(id,delay,where,color(id),kit);
  }
  function spend(id,delay,where=hero,kit='fusion'){
    if(!(until[id]>now())||!proc(id,delay,where,kit))return false;
    until[id]=0;
    return true;
  }
  function every(id,n,delay){
    if(!wears(id))return false;
    count[id]=(count[id]||0)+1;
    if(count[id]<n||!proc(id,delay))return false;
    count[id]=0;return true;
  }
  function burst(id,at,radius,multiplier,delay,onContact,group){
    zone(at,radius,gracePower()*multiplier,delay,color(id),null,false,group,
      {gearEffect:true,slotPower:voyageGear[id].slot,onContact});
  }
  function expose(enemy,duration){
    enemy.exposedUntil=Math.max(enemy.exposedUntil||0,now()+duration);
  }
  function stun(enemy,duration){
    if(!enemy.boss)enemy.kitStunUntil=Math.max(enemy.kitStunUntil||0,now()+duration);
  }
  function shorten(index,by){
    skillReady[index]=Math.max(now(),skillReady[index]-by);
  }
  return {
    strike(level,angle){
      if(!active())return;
      if(level>=2)arm('tideBell',3);
      if(level===3&&wears('kilnTooth')){
        furnace={x:hero.x,z:hero.z};
        arm('kilnTooth',3);ring(furnace,.82,color('kilnTooth'),3,'hero');
      }
      if(level>=2&&proc('anchor',3,hero,'slam'))burst('anchor',offset(angle,2),1.75,.55,.18,e=>stun(e,.8));
      if(every('sundial',4,2))shorten(skillReady.indexOf(Math.max(...skillReady)),1.4);
      if(every('rope',3,1.5))recoverMana(4);
      if(spend('reefMail',5,hero,'slam')){
        let healed=false;
        burst('reefMail',hero,2.75,.76,.17,()=>{
          if(!healed)heal(.04,color('reefMail'));
          healed=true;
        });
      }
      if(spend('foamBlade',3)){
        const point=offset(angle,1.55);
        frost(point,1.72,1);burst('foamBlade',point,1.72,.38,.12);
      }
      if(every('gull',5,0)){
        const foe=nearestFoe(null,10);
        if(foe)dart({x:hero.x,z:hero.z},foe,gracePower()*.44,color('gull'),'crescent').kitOnHit=e=>expose(e,1.4);
      }
      if(spend('rainReed',4)){
        recoverMana(7);
        const foe=nearestFoe(null,10);
        if(foe)dart({x:hero.x,z:hero.z},foe,gracePower()*.48,color('rainReed'),'bolt');
      }
    },
    skill(index){
      if(!active())return;
      arm('ebbScale',4);
      if(index===0){arm('rainReed',3);arm('embersoles',3)}
      if(index===1){
        arm('compass',4);
        if(spend('harbor',8)){
          frost(hero,3.35,1);heal(.07,color('harbor'));
        }
      }
      if(spend('tideBell',0)){
        const group=new Set();
        for(const side of [0,Math.PI]){
          const point=offset(hero.angle+side,1.84);
          frost(point,1.76,1);
          burst('tideBell',point,1.76,.86,.14,undefined,group);
        }
      }
      if(wears('starNet')&&index<2){
        const foe=nearestFoe(null,9);
        if(foe&&lastSpell!==index&&spend('starNet',4,foe)){
          const aim=Math.atan2(foe.x-hero.x,foe.z-hero.z);
          for(const side of [-1,0,1]){
            const point=offset(aim+side*Math.PI*.5,side?1.36:0);
            dart(point,foe,gracePower()*.42,color('starNet'),'bolt');
          }
        }else{arm('starNet',4);lastSpell=index}
      }
      if(wears('beacon')){
        const foe=nearestFoe(null,10);
        if(foe&&spend('beacon',4,foe))burst('beacon',foe,1.68,.57,.14,e=>expose(e,2));
      }
    },
    chargedHit(){
      if(!active())return;
      arm('oliveStaff',3);
      if(spend('compass',4)){shorten(0,2);recoverMana(10)}
      if(wears('ebbScale')){
        const foe=nearestFoe(null,12);
        if(foe&&spend('ebbScale',3,foe,'flameRing'))burst('ebbScale',foe,2,.64,.18);
      }
    },
    dashStart(){
      if(!active())return;
      if(wears('cloudRunner'))cloudStart={x:hero.x,z:hero.z};
      if(every('chartHood',2,0))shorten(0,.8);
      if(hero.hp<=hero.maxHp*.5&&proc('sail',8))later(1,()=>{
        if(active()&&wears('sail'))heal(.05,color('sail'));
      });
      if(spend('oliveStaff',6)){heal(.05,color('oliveStaff'));recoverMana(8)}
      if(spend('breakwater',5)){
        frost(hero,2.75,1);burst('breakwater',hero,2.75,.39,.1);
      }
    },
    dashEnd(){
      if(!active())return;
      arm('beacon',2);arm('foamBlade',1.5);
      if(furnace&&spend('kilnTooth',0,furnace,'flameRing')){
        burst('kilnTooth',furnace,2.16,.7,.1);
        burst('kilnTooth',hero,2.16,.7,.32);
      }
      if(spend('embersoles',3,hero,'flameRing'))burst('embersoles',hero,2.18,.62,.12);
      if(cloudStart&&proc('cloudRunner',3,hero,'thunder')){
        const group=new Set();
        for(const f of [0,.5,1]){
          const at={x:cloudStart.x+(hero.x-cloudStart.x)*f,z:cloudStart.z+(hero.z-cloudStart.z)*f};
          burst('cloudRunner',at,1.4,.62,.08+.32*f,e=>stun(e,.7),group);
        }
      }
    },
    wound(){
      if(!active())return;
      arm('reefMail',4);arm('breakwater',3);arm('harbor',3);
    }
  };
}
