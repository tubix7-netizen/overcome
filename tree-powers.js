// The Tree of Life in combat. A fight owns every clock here, and a pilgrim who
// has poured no water passes through each hook without a changed number.
const GOLD='#ffda86',WHITE='#f4fcff',MINT='#a5ffd6',EMBER='#ff905a',WATER='#7fe6ff',LEAF='#c5f39a';
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const heading=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
const gear={gearEffect:true};

export function createTreePowers({hero,enemies,allies,skillReady,now,active,training,charging,casting,
    gracePower,recoverMana,refundDash,protect,nearestFoe,ring,flourish,effect,cue,zone,shoot,summon,sweep,cut,
    later,techniqueStep,rouse,manaRatio,onRevive}){
  const rank=id=>hero.tree?.[id]||0;
  const ready={};
  function due(id,seconds){
    if(now()<(ready[id]??0))return false;
    ready[id]=now()+seconds;return true;
  }
  const flare=(name,color,at=hero)=>{
    ring(at,1.35,color,.4,'hero');
    effect('text',at.x,at.z+.42,1,.78,color,{text:name,reaction:true});
  };
  const host=maneuver=>!!(maneuver?.familiarArt||maneuver?.shot?.familiar||maneuver?.familiarOrigin);
  const secondary=maneuver=>!!(maneuver?.gearEffect||maneuver?.shot?.gearEffect||maneuver?.slotPower||maneuver?.shot?.hostVolley);
  const elite=e=>!!(e.boss||e.title||e.eliteMoves);
  const familiars=()=>allies.filter(a=>a.role==='familiar'&&a.hp>0);

  let crowdAt=-1,crowded=false;
  function surrounded(){
    if(now()>=crowdAt){
      crowdAt=now()+.2;
      crowded=enemies.filter(e=>e.hp>0&&!e.anchor&&gap(e,hero)<=5).length>=3;
    }
    return crowded;
  }
  let blows=0,armedCrit=false,answerUntil=-1,critAt=-1;
  let fervorUntil=-1,breathUntil=-1,handCount=0,handUntil=-1;
  let rallyPool=0,rallyStep=0,rallyUntil=-1,faithUntil=-1,veilUntil=-1,fallen=false;
  let focus=null,focusHits=0,lightAt=-1,robeAt=0,casts=0,shout=0,harvest=0,warmth=0;
  let dashFrom=null;
  const lit=new Set(),cord=new Set();let cordUntil=-1;

  function quake(){
    flourish('summonSeal',hero,5.4,GOLD,.8);
    effect('kit',hero.x,hero.z,5.4,.85,EMBER,{kit:'slam',side:'hero'});
    zone(hero,5.4,gracePower()*1.7,.22,EMBER,null,false,undefined,{...gear,poiseBonus:22,
      onContact:e=>{if(!e.boss)e.kitStunUntil=Math.max(e.kitStunUntil||0,now()+1.2)}});
    cue('impact',.95,hero);
    flare('여리고의 함성',GOLD);
  }
  return {
    damageScale(e,kind,maneuver,charged){
      if(!hero.tree)return 1;
      if(host(maneuver)||kind==='companion')return 1+.04*rank('wand1');
      const t=now(),blow=charged||maneuver?.level>0||maneuver?.kitChargeLevel>0;
      let scale=1;
      if(kind==='weapon'){
        scale*=1+.02*rank('edge');
        if(t<breathUntil)scale*=1+.04*rank('sword1');
      }
      if(blow)scale*=1+.04*rank('greatsword1');
      if(e.exposedUntil>t)scale*=1+.03*rank('gap');
      if(rank('gideon')&&surrounded())scale*=1.1;
      if(rank('sling')&&elite(e))scale*=1.06;
      if(rank('greatsword5'))scale*=1+.12*clamp((1-hero.hp/hero.maxHp)/.7,0,1);
      if(rank('bow1')&&gap(e,hero)>5)scale*=1+.03*rank('bow1');
      if(rank('scales5')&&kind==='skill'&&manaRatio()>=.6)scale*=1.06;
      if(e.treeWound>t)scale*=1.05;
      if(rank('fruit:crown')&&hero.hp>=hero.maxHp*.8)scale*=1.05;
      if(rank('fruit:throne')&&e.boss&&e.hp<=e.maxHp*.5)scale*=1.08;
      if(rank('fruit:white_stone')&&!secondary(maneuver)&&!maneuver?.kitTick&&t>=(e.treeStoneAt||0)){
        e.treeStoneAt=t+8;scale*=1.5;ring(e,1.2,WHITE,.32,'hero');
      }
      return scale;
    },
    // One armed cut keeps its edge for everyone that same swing reaches.
    forceCrit(kind,maneuver){
      if(!hero.tree||kind!=='weapon'||host(maneuver)||secondary(maneuver))return false;
      if(now()-critAt<.05)return true;
      if(!armedCrit&&now()>=answerUntil)return false;
      armedCrit=false;answerUntil=-1;critAt=now();blows=0;
      return true;
    },
    contact(e,kind,maneuver,critical){
      if(!hero.tree||host(maneuver)||secondary(maneuver)||maneuver?.kitTick)return;
      const t=now(),weapon=kind==='weapon',skill=kind==='skill';
      if(!weapon&&!skill)return;
      if(rallyPool>0){
        if(t>=rallyUntil)rallyPool=0;
        else if(hero.hp>0&&hero.hp<hero.maxHp){
          const back=Math.min(rallyPool,rallyStep,hero.maxHp-hero.hp);
          hero.hp+=back;rallyPool-=back;
        }
      }
      if(weapon){
        // A volley or a sweep through a crowd is still a single blow.
        if(rank('seventh')&&!armedCrit&&t!==critAt&&due('blow',.16)&&++blows>=7){
          blows=0;armedCrit=true;ring(hero,1.05,GOLD,.34,'hero');
        }
        if(rank('sword6')){handCount=Math.min(8,(t<handUntil?handCount:0)+1);handUntil=t+2}
      }
      if(skill&&rank('brook')&&due('brook',1.5))recoverMana(2*rank('brook'));
      if(critical&&rank('sword4')&&e.hp>0)e.treeWound=t+3;
      if(rank('bow3')&&e.hp>0){
        focusHits=e===focus?focusHits+1:1;focus=e;
        if(focusHits>=6&&t>=(e.treeEyeAt||0)){
          focusHits=0;e.treeEyeAt=t+8;e.exposedUntil=Math.max(e.exposedUntil||0,t+1.5);
          flare('꿰뚫는 눈',MINT,e);
        }
      }
      if(skill&&rank('scales2')){
        if(t>lightAt){lit.clear();lightAt=t+.35}
        lit.add(e.id);
        if(lit.size>=3&&due('scales2',4)){lit.clear();recoverMana(8);ring(hero,1.1,WATER,.32,'hero')}
      }
    },
    kill(){
      if(!hero.tree)return;
      if(rank('fervor'))fervorUntil=now()+3;
      if(rank('bow4')&&active()&&due('bow4',4))refundDash();
    },
    haste(){
      if(!hero.tree)return 0;
      return (now()<fervorUntil?.05*rank('fervor'):0)+(now()<handUntil&&rank('sword6')?.015*handCount:0);
    },
    // The first blow of a fight and one every twenty seconds after it.
    blocks(){
      if(!rank('fruit:white_robe')||now()<robeAt)return false;
      robeAt=now()+20;protect(.8);cue('block',.8,hero);flare('흰 옷',WHITE);
      return true;
    },
    incoming(points,projectile){
      if(!hero.tree)return {points};
      const drawn=charging(),t=now();
      let scale=1-.02*rank('frame');
      if(projectile)scale*=1-.06*rank('oil');
      if(rank('stand')&&(drawn||casting()))scale*=.85;
      if(rank('faith')&&t<faithUntil)scale*=.75;
      if(rank('greatsword2')&&drawn)scale*=.8;
      if(rank('scales4')&&t<veilUntil)scale*=.8;
      if(rank('wand5')&&familiars().length)scale*=.9;
      const steady=!!rank('fruit:pillar')&&drawn;
      if(steady)scale*=.75;
      return {points:points*scale,steady};
    },
    wounded(damage){
      if(!hero.tree)return;
      const t=now();
      if(rank('faith'))faithUntil=t+4;
      if(rank('rally')&&hero.hp>0){
        rallyPool=Math.round(damage*.15*rank('rally'));rallyStep=Math.max(1,Math.ceil(rallyPool/3));rallyUntil=t+4;
      }
      if(hero.hp<=0||!active())return;
      if(rank('scales6')&&due('scales6',8)){
        for(let i=0;i<3;i++)later(.15+i*.45,()=>{
          if(!active())return;
          effect('kit',hero.x,hero.z,2.3,.5,EMBER,{kit:'flameRing',side:'hero',palette:'fire'});
          zone(hero,2.3,gracePower()*.42,.1,EMBER,'fire',false,undefined,gear);
        });
        flare('풀무불 가운데',EMBER);
      }
      if(rank('wand3')&&familiars().length&&due('wand3',8)){
        for(const ally of familiars())rouse(ally,4,1.2,.2);
        flare('지팡이와 막대기',MINT);
      }
    },
    // Called with the pilgrim already at zero. Standing again costs the power
    // for this fight, or for this church in the case of the second promise.
    rescue(){
      if(!hero.tree||training)return false;
      if(rank('rise')&&!fallen){
        fallen=true;hero.hp=1;protect(2);
        flourish('summonSeal',hero,2.6,GOLD,.8);cue('block',.95,hero);flare('다시 일어서는 의인',GOLD);
        return true;
      }
      if(rank('fruit:second_life')&&!hero.treeLifeUsed){
        hero.treeLifeUsed=true;hero.hp=Math.max(1,Math.ceil(hero.maxHp*.3));protect(2);
        flourish('summonSeal',hero,3.3,GOLD,.95);flare('둘째 사망의 해를 면함',GOLD);
        onRevive?.({hp:hero.hp,tree:true});
        return true;
      }
      return false;
    },
    evade(){
      if(!hero.tree||!active())return;
      const t=now();
      if(rank('sword3'))answerUntil=t+4;
      if(rank('elijah')){
        for(const e of enemies)if(e.hp>0&&gap(e,hero)<=5){
          const slow=e.boss?.25:.5;
          e.kitSlow=Math.max(e.kitSlowUntil>t?e.kitSlow||0:0,slow);e.kitSlowUntil=Math.max(e.kitSlowUntil||0,t+2);
        }
        recoverMana(12);effect('kit',hero.x,hero.z,5,.7,WATER,{kit:'ripple',side:'hero'});
      }
      if(rank('fruit:life_book')){
        for(let i=0;i<skillReady.length;i++)skillReady[i]=Math.max(t,skillReady[i]-1);
        recoverMana(8);ring(hero,1.5,MINT,.4,'hero');
      }
    },
    strike(level,combo,angle){
      if(!hero.tree||!active())return;
      if(level===3){
        if(rank('fruit:fruit')&&hero.hp<hero.maxHp&&due('fruit',8)){
          const life=Math.min(hero.maxHp-hero.hp,Math.ceil(hero.maxHp*.04));
          hero.hp+=life;flare('생명나무 +'+life,LEAF);
        }
        if(rank('fruit:iron_rod')&&due('iron_rod',4)){
          effect('kit',hero.x,hero.z,3.2,.55,EMBER,{kit:'slam',side:'hero'});
          zone(hero,3.2,gracePower()*.7,.12,EMBER,null,false,undefined,{...gear,poiseBonus:12});
        }
      }
      if(hero.mounted)return;
      if(rank('sword2')&&!level&&combo===3&&due('sword2',.8)){
        const at={x:hero.x,z:hero.z};
        later(.26,()=>{if(active())sweep({...at,angle,radius:2.7,halfAngle:.85,amount:gracePower()*.34,push:.12,
          direction:-1,color:'#ffe9b0',id:'tree-trace',gearEffect:true})});
      }
      if(level<2)return;
      if(rank('greatsword3')&&due('greatsword3',3)){
        const victims=new Set();
        // Each crack opens at the blade and runs outward. One foe is caught once.
        for(const side of [-.24,.24])for(const [reach,radius,wait] of [[1.45,1.15,.1],[3.3,1.45,.22]]){
          const at=techniqueStep(hero,angle+side,reach,.15,true);
          flourish('eruption',at,radius,EMBER,wait+.42,{strikeAt:wait,angle:angle+side});
          zone(at,radius,gracePower()*.46,wait,EMBER,null,true,victims,{...gear,poiseBonus:8});
        }
      }
      if(rank('greatsword6')&&++shout>=7){shout=0;quake()}
      if(rank('wand6')&&++harvest>=3){
        harvest=0;summon(2,1,.2,{familiarArt:true,ready:.1,lifeScale:.7});
        flourish('summonSeal',hero,1.8,MINT,.6,{art:'wand',spiritCount:2});
      }
    },
    skill(slot,mounted){
      if(!hero.tree||!active())return;
      const t=now();
      if(rank('fruit:seal')&&++casts%5===0){skillReady[slot]=t;flare('세 이름의 인장',GOLD)}
      if(rank('fruit:morning_star')){
        const foe=nearestFoe(null,12);
        if(foe&&due('morning_star',5)){
          flourish('starfall',foe,1.9,GOLD,.6,{strikeAt:.32});
          zone(foe,1.9,gracePower()*.6,.32,GOLD,null,true,undefined,gear);
        }
      }
      if(mounted)return;
      if(rank('scales4'))veilUntil=t+1;
      if(rank('scales3')){
        if(t>=cordUntil)cord.clear();
        cordUntil=t+6;cord.add(slot);
        if(cord.size>=3){
          cord.clear();skillReady[slot]=t+(skillReady[slot]-t)*.7;flare('세 겹 줄',GOLD);
        }
      }
      if(rank('bow5')&&slot===0)for(let i=0;i<3;i++)later(.16+i*.11,()=>{
        const foe=active()&&nearestFoe(null,12);
        if(!foe)return;
        const shot=shoot(hero,heading(hero,foe)+(i-1)*.05,'hero',21,gracePower()*.24,13,'#c9fff2','arrow',.3,1);
        Object.assign(shot,{art:'bow',skill:true,...gear,maneuver:gear});
      });
      if(rank('wand4')&&slot===1)for(const ally of familiars())if(ally.maxHp>1&&ally.hp<ally.maxHp){
        ally.hp=Math.min(ally.maxHp,ally.hp+ally.maxHp*.15);ring(ally,.7,MINT,.36,'hero');
      }
    },
    dashStart(){
      if(!hero.tree)return;
      dashFrom={x:hero.x,z:hero.z};
      if(rank('sword1'))breathUntil=now()+2;
    },
    dashEnd(){
      const from=dashFrom;dashFrom=null;
      if(!hero.tree||!active()||hero.mounted||!from)return;
      const length=gap(from,hero);
      if(rank('sword5')&&length>.6){
        const angle=heading(from,hero),ux=Math.sin(angle),uz=Math.cos(angle);
        const passed=enemies.filter(e=>{
          if(!(e.hp>0))return false;
          const along=clamp((e.x-from.x)*ux+(e.z-from.z)*uz,0,length);
          return Math.hypot(e.x-from.x-ux*along,e.z-from.z-uz*along)<=.95+(e.hurtRadius??e.radius??.4);
        });
        if(passed.length&&due('sword5',2)){
          flourish('trail',from,.7,'#ffe9b0',.32,{angle,toX:hero.x,toZ:hero.z});
          for(const e of passed)cut(e,gracePower()*.62,angle);
        }
      }
      if(rank('bow2')){
        const foe=nearestFoe(null,10);
        if(foe&&due('bow2',2))for(const side of [-.09,.09]){
          const shot=shoot(hero,heading(hero,foe)+side,'hero',20,gracePower()*.24,12,'#c9fff2','arrow',.3,0);
          Object.assign(shot,{art:'bow',...gear,maneuver:gear});
        }
      }
    },
    step(dt){
      if(!rank('wand2')||!active()||hero.hp<=0)return;
      if(familiars().length<3){warmth=0;return}
      if((warmth+=dt)<2)return;
      warmth-=2;
      if(hero.hp<hero.maxHp)hero.hp=Math.min(hero.maxHp,hero.hp+1);
    },
    // 마르지 않는 기름병: life the pilgrim may still pour out in place of mana.
    get reserve(){
      return rank('cruse')?Math.max(0,Math.floor(hero.hp-Math.ceil(hero.maxHp*.25)))*2:0;
    }
  };
}
