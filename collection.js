import {potions} from './potions.js';
import {spoils} from './spoils.js';
import {cedarChest,chestBrass,vaultedLid,lidBrass,carvedChestStand} from './visual-meshes.js';
// Short world-space bursts and coin flight follow the hero independently of combat effects.
import {drawRelicModel,gearRelicMotif,gearWeaponShape} from './biblical-loot.js';
import {uniqueGearDesign} from './unique-gear.js';
const gold='#ffd683',cream='#fff5ce';
export function coinsAt(anchor, amount){
  const count=Math.min(12,amount);
  return Array.from({length:count},(_,i)=>{
    const angle=i*2.39996,spread=.42+(i%4)*.17;
    return {x:anchor.x+Math.sin(angle)*spread,z:anchor.z+Math.cos(angle)*spread,age:0,delay:i*.026};
  });
}
export function updateCoins(coins,hero,dt){
  for(const coin of coins){
    coin.age+=dt;
    const t=Math.max(0,coin.age-coin.delay-.24),accel=1-Math.exp(-dt*(6+12*t));
    if(t>0){
      coin.x+=(hero.x-coin.x)*accel;coin.z+=(hero.z-coin.z)*accel;
      if(t>.12&&Math.hypot(hero.x-coin.x,hero.z-coin.z)<.38)coin.caught=true;
    }
  }
  return coins.filter(coin=>!coin.caught);
}
const fieldGoldRange=3.4;
export function pullFieldGold(gold,hero,dt){
  const dx=hero.x-gold.x,dz=hero.z-gold.z,distance=Math.hypot(dx,dz);
  if(!gold.pulling&&distance>fieldGoldRange)return null;
  const speed=9+(1-Math.min(1,distance/fieldGoldRange))*9;
  const step=Math.min(1,dt*speed/Math.max(.01,distance));
  return {x:gold.x+dx*step,z:gold.z+dz*step,pulling:true,caught:distance*(1-step)<=.34};
}
export function drawCoins(g,coins){
  for(const {x,z,age,delay} of coins){
    const t=Math.max(0,age-delay),y=.21+.77*Math.sin(Math.PI*Math.min(1,t/.48));
    g.push();g.translate(x,y,z);g.rotateY(age*8);
    g.box(0,0,0,.18,.19,.065,gold);
    g.box(0,.012,0,.095,.10,.073,cream);g.pop();
  }
}
export function drawGear(g,drop,t){
  const item=drop.gear??drop.item??drop,finish=uniqueGearDesign(item)?.finish;
  const rar=drop.rar||item.rar,slot=drop.slot||item.slot,legend=rar==='legend',special=legend||rar==='epic';
  const color=finish?.[2]||{legend:'#ffbe6a',epic:'#d6b3f2',rare:'#a7e9fa',set:'#b6e7a6',transcend:'#ff5d5d',origin:'#a6f6ff'}[rar]||'#e4dfc2';
  const trim=finish?.[1]||(rar==='epic'?'#f6e5ff':'#ffe5b4'),dark=finish?.[0]||(rar==='epic'?'#584373':'#82605b');
  const gem=legend?'#ffb439':'#c885fb';
  g.push();
  if(special){
    // A diamond of amethyst or a brass sun. Face the field camera so a
    // blade, a belt or a bow never disappears edge-on, even at rest.
    const n=legend?10:4,size=legend?1.58:1.39;
    g.translate(drop.x,0,drop.z);g.rotateY(.525);
    g.taper(0,.054,0,.56,.51,.08,legend?'#714326':'#47325b',n);
    g.taper(0,.106,0,.51,.49,.035,gem,n);
    g.taper(0,.133,0,.44,.41,.032,legend?'#472b2b':'#30203e',n);
    g.translate(0,.86+.075*Math.sin(t*1.95),0);
    g.rotateY(.48*Math.sin(t*1.1));g.rotateX(-.49);
    g.scale(size,size,size);
  }else{
    g.taper(drop.x,.052,drop.z,.41,.38,.069,'#463c42',8);
    g.translate(drop.x,.68+Math.sin(t*2.5)*.12,drop.z);g.rotateY(t*1.4);
  }
  const motif=gearRelicMotif(item);
  if(motif&&drawRelicModel(g,motif)){g.pop();return}
  const weapon=gearWeaponShape(item,drop.weapon);
  if(slot==='helm'){
    g.ball(0,.04,0,.20,.23,.165,color);
    g.box(0,-.055,.14,.31,.067,.105,dark);
    for(const side of [-1,1])g.box(side*.13,-.15,.06,.09,.17,.22,color);
    if(special){
      g.box(0,.02,.161,.35,.044,.05,trim);
      g.taper(0,.238,0,.077,.008,.19,gem,4);
    }
  }else if(slot==='armor'){
    g.box(0,0,0,.29,.37,.14,color);
    for(const side of [-1,1])g.box(side*.175,.11,0,.12,.13,.17,color);
    g.box(0,-.10,.078,.29,.035,.03,trim);
    if(special)for(const side of [-1,1])g.beam(side*.20,.155,.09,0,-.02,.09,.022,trim);
  }else if(slot==='boots'){
    for(const x of [-.11,.11]){
      g.box(x,-.06,0,.13,.25,.14,color);
      g.box(x,-.18,.055,.14,.095,.25,dark);
      g.box(x,.066,0,.14,.043,.15,trim);
      if(special)g.box(x,-.105,.08,.14,.04,.035,gem);
    }
  }else if(slot==='belt'){
    g.box(0,0,0,.45,.10,.213,color);
    g.box(0,0,.122,.14,.145,.05,trim);g.box(0,0,.15,.068,.06,.026,dark);
    if(special){g.rotateZ(Math.PI/4);g.box(0,0,.18,.064,.064,.036,gem)}
  }else if(slot==='shield'){
    g.taper(0,-.22,0,.06,.19,.31,color,5);
    g.box(0,.08,0,.34,.14,.115,color);
    g.ball(0,0,.14,.072,.072,.031,trim);
    if(rar==='set'){
      g.beam(0,-.142,.142,0,.122,.142,.024,'#ffebbc');
      g.beam(-.126,.035,.143,.126,.035,.143,.023,'#ffebbc');
    }
    if(special)for(const side of [-1,1])g.beam(side*.157,.145,.075,0,-.27,.12,.022,trim);
  }else if(weapon==='wand'){
    g.beam(0,-.24,0,0,.17,0,.031,dark);g.taper(0,.16,0,.05,.006,.15,color,5);
  }else if(weapon==='bow'){
    g.beam(-.10,-.25,0,.09,-.13,0,.024,color);g.beam(.09,-.13,0,.11,.13,0,.024,color);
    g.beam(.11,.13,0,-.10,.25,0,.024,color);g.beam(-.10,-.25,0,-.10,.25,0,.006,trim);
  }else if(weapon==='scales'){
    g.beam(0,-.20,0,0,.21,0,.030,color);g.beam(-.19,.09,0,.19,.09,0,.023,trim);
    for(const x of [-.17,.17]){g.beam(x,.07,0,x,-.06,0,.008,trim);g.taper(x,-.12,0,.065,.10,.065,color,6)}
  }else{
    const width=weapon==='greatsword'?.115:.062;
    g.box(0,.093,0,width,.31,.048,color);g.taper(0,.25,0,width*.55,0,.10,color,4);
    g.box(0,-.075,0,width+.13,.045,.065,trim);g.box(0,-.16,0,.047,.145,.045,dark);
    if(special)g.box(0,.06,.026,.016,.26,.01,trim);
  }
  g.pop();
}

// A curved parchment sheet between two rolled edges, with a wax seal.
const scrollPage=(()=>{
  const positions=[],normals=[],indices=[];
  for(let i=0;i<=8;i++){
    const x=(i-4)*.069,z=.038-.66*x*x;
    for(const y of [-.207,.207]){
      positions.push(x,y,z);normals.push(1.32*x,0,1);
    }
    if(i>0){const left=(i-1)*2;indices.push(left,left+2,left+1,left+1,left+2,left+3)}
  }
  return [new Float32Array(positions),new Float32Array(normals),new Uint16Array(indices)];
})();
function drawScriptureScroll(g){
  g.rotateX(-.54);
  g.rotateZ(-.13);
  g.mesh(...scrollPage,'#efe0b1','cloth');
  for(const side of [-1,1]){
    const x=side*.264;
    g.taper(x,0,0,.051,.049,.417,'#d4b787',10);
    for(const y of [-.221,.221]){
      g.taper(x,y,0,.039,.039,.046,'#805641',10);
      g.ball(x,y*1.06,0,.040,.026,.040,gold);
    }
  }
  for(const [y,reach] of [[.113,.16],[.052,.184],[-.009,.142]]){
    g.beam(-.168,y,.030,.002,y,.047,.008,'#8e654f');
    g.beam(.026,y,.047,reach,y,.031,.008,'#8e654f');
  }
  g.beam(.058,-.053,.045,.123,-.121,.049,.012,'#6c4466');
  g.ball(.123,-.121,.060,.059,.058,.019,'#925371');
  g.ball(.123,-.121,.080,.029,.029,.007,'#e0a7a2');
}

const spoilTint={common:'#b49a78',rare:'#a9dcef',epic:'#d4b2f2',legend:'#ffd27a'};
// A tied sack of plunder, its knot set with a stone in the colour of its worth.
function drawSpoil(g,drop,t){
  const grade=spoils[drop.spoil]?.grade||'common',tint=spoilTint[grade];
  g.taper(drop.x,.049,drop.z,.34,.30,.063,'#40373d',8);
  g.push();g.translate(drop.x,.30+.05*Math.sin(t*2.4+drop.z),drop.z);
  g.rotateY(t*.9+drop.x);
  g.taper(0,-.02,0,.17,.12,.20,'#8d6b48',8);
  g.taper(0,.11,0,.09,.05,.08,'#a5825c',8);
  g.box(0,.155,0,.12,.025,.12,'#5f4630');
  g.ball(0,.04,.165,.045,.045,.03,tint);
  if(grade!=='common')g.ball(0,.21,0,.05,.05,.05,tint);
  g.pop();
}
export function drawFieldLoot(g,drop,t,age=9){
  // Fresh spoils spring out of the fallen foe and bounce once.
  if(age<.62&&!drop.pulling){
    const k=age<.42?age/.42:(age-.42)/.20,y=(age<.42?1.75:.34)*4*k*(1-k);
    g.push();g.translate(0,Math.max(0,y),0);drawFieldLoot(g,drop,t+age*6);g.pop();return;
  }
  if(drop.type==='fieldGear'){drawGear(g,drop,t);return}
  if(drop.type==='fieldSpoil'){drawSpoil(g,drop,t);return}
  const potion=drop.type==='fieldPotion',saddle=drop.type==='fieldSaddle',money=drop.type==='fieldGold',scripture=drop.type==='fieldScripture';
  const tint=potion&&potions[drop.potion]?.color;
  const pale=potion?tint?'#fff7da':(drop.potion==='ward'?'#ace8e2':'#fcaaa1'):cream;
  const accent=potion?tint||(drop.potion==='ward'?'#3c9da8':'#bc455b'):gold;
  g.taper(drop.x,.049,drop.z,money?.28:.40,money?.25:.36,.063,'#40373d',8);
  g.push();g.translate(drop.x,(money?.30:.58)+.075*Math.sin(t*2.65+drop.x),drop.z);
  g.rotateY(scripture?.46+.54*Math.sin(t*1.28):t*1.48);
  if(scripture)drawScriptureScroll(g);
  else if(potion){
    g.taper(0,-.065,0,.13,.16,.20,accent,10);
    g.taper(0,.075,0,.16,.085,.096,pale,10);
    g.box(0,.143,0,.115,.055,.115,'#ae805c');
    g.box(0,-.058,.155,.098,.025,.015,pale);
    g.box(0,-.058,.155,.025,.082,.015,pale);
  }else if(saddle){
    const leather='#806e61',stitch='#e9d3a0';
    g.box(0,.015,0,.43,.11,.24,leather);
    g.taper(0,.102,0,.20,.16,.095,'#f2e7d4',8);
    g.box(0,.032,-.105,.36,.082,.04,stitch);
    for(const side of [-1,1]){
      g.beam(side*.12,.02,-.08,side*.22,-.10,-.105,.039,stitch);
      g.beam(side*.22,-.10,-.105,side*.22,-.21,-.105,.026,leather);
      g.box(side*.22,-.23,-.105,.125,.039,.084,gold);
      g.box(side*.22,-.19,-.105,.03,.095,.10,stitch);
    }
    g.ball(0,.18,-.086,.077,.056,.053,pale);
  }else if(money){
    for(let i=0;i<Math.min(3,drop.amount);i++){
      const x=(i-1)*.095,y=i*.048,z=i%2===0?.044:-.041;
      g.taper(x,y,z,.105,.105,.027,gold,9);
      g.taper(x,y+.018,z,.064,.064,.013,cream,8);
    }
  }else if(!drawRelicModel(g,drop.relic)){
    g.taper(0,-.079,0,.012,.17,.20,'#b3a6ea',5);
    g.taper(0,.101,0,.17,.025,.15,pale,5);
  }
  g.pop();
}
function drawSupplyChest(g,x,z,opening){
  const wood='#9d7754',darkWood='#59402c',iron='#586469',rivet='#9aa6a7';
  g.push();g.translate(x,0,z);
  g.box(0,.088,0,1.04,.075,.65,darkWood);
  for(const side of [-1,1]){
    g.box(side*.37,.038,0,.14,.071,.68,darkWood);
    g.box(0,.168,side*.31,1.04,.102,.065,wood);
    g.box(0,.27,side*.31,1.04,.094,.065,'#b08a63');
    g.box(side*.486,.204,0,.082,.22,.56,'#876448');
    g.box(side*.528,.184,0,.03,.035,.19,iron);
    for(const end of [-1,1]){
      g.box(side*.425,.212,end*.348,.082,.242,.024,iron);
      g.box(side*.431,.268,end*.363,.025,.026,.011,rivet);
      g.box(side*.431,.149,end*.363,.025,.026,.011,rivet);
    }
  }
  if(opening>0){
    g.ball(-.18,.16,.005,.17,.10,.14,'#b8a882');
    g.ball(.13,.165,-.04,.13,.12,.13,'#899d84');
    g.box(.24,.16,.1,.13,.10,.107,'#c9a477');
  }
  g.translate(0,.321,-.344);
  g.rotateX(-opening*1.42);
  g.box(0,.019,.344,1.12,.047,.711,darkWood);
  for(const z of [.121,.344,.567])g.box(0,.05,z,1.09,.038,.216,wood);
  for(const side of [-1,1])g.box(side*.425,.069,.344,.081,.026,.717,iron);
  g.box(0,.008,.708,.13,.051,.032,iron);
  g.pop();
}

export function drawChest(g,{x,z,type,chestId},opening=0){
  if(chestId==='supply'){drawSupplyChest(g,x,z,opening);return}
  const gold=chestId==='gold';
  const stand=gold||type==='treasure'?.26:0;
  const mesh=(part,color,material)=>g.mesh(part.positions,part.normals,part.indices,color,material);
  g.push();g.translate(x,0,z);
  if(stand)mesh(carvedChestStand,gold?'#74694d':'#52666c','cloth');
  g.translate(0,stand,0);
  mesh(cedarChest,gold?'#d5a23f':'#945943',gold?'metal':'leather');
  mesh(chestBrass,gold?'#fae293':'#c6a05d','metal');
  for(const side of [-1,1]){
    for(const height of [.157,.275,.38]){
      g.ball(side*.484,height,.392,.020,.019,.010,'#f1d48b');
    }
    if(gold){
      g.ball(side*.265,.29,.392,.064,.068,.031,'#85333a');
      g.ball(side*.265,.30,.418,.035,.039,.014,'#d6816a');
    }
  }
  if(opening>0){
    g.taper(-.17,.15,.09,.17,.14,.067,'#ecbb62',12);
    g.taper(.17,.16,-.04,.14,.11,.09,'#edc872',12);
    g.ball(.105,.215,.045,.076,.06,.095,'#7dd5be');
  }
  g.translate(0,.444,-.365);
  g.rotateX(-opening*1.48);
  mesh(vaultedLid,gold?'#e5b75f':'#a76b4e',gold?'metal':'leather');
  mesh(lidBrass,gold?'#fff1b0':'#cfaa64','metal');
  if(opening<.1){
    g.ball(0,0,.799,gold?.073:.051,gold?.077:.052,.020,gold?'#d37767':'#61b5b1');
    g.box(0,0,.816,.016,.035,.010,gold?'#572c30':'#18383c');
  }
  g.pop();
}
