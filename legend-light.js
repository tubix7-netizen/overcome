import {hexColor,packColor} from './sprite-batch.js';

// Jewel, inlay, raised edge and recessed metal are separate even at night.
const jewel=(kind,hue,core,trim,shadow)=>({kind,hue,core,trim,shadow});
const palette={
  tide:jewel('tide','#22e4ff','#e9fffc','#ffdb7e','#0c456f'),
  ember:jewel('ember','#ff571d','#ffef99','#ffd986','#782242'),
  star:jewel('star','#ac6dff','#fff3ff','#ffda91','#40206d'),
  leaf:jewel('leaf','#4af6ad','#eeffd6','#ffcf6b','#0e514c'),
  sun:jewel('sun','#ffa80c','#fffcdc','#ffdb6e','#863725'),
  frost:jewel('frost','#4fa4ff','#f3fcff','#b2e4ff','#27396c'),
  dawn:jewel('dawn','#ffce30','#fffbdc','#ffe392','#833e24'),
  lampblade:jewel('ember','#ff8928','#fff8b1','#ffe29f','#6c2836'),
  twinDawn:jewel('dawn','#ff8972','#fff6d7','#ffe277','#733363'),
  violetOrbit:jewel('star','#f06fff','#fff4ff','#e0c6ff','#4a2278'),
  almondBough:jewel('leaf','#a6f956','#fffbd8','#ffd684','#2c5d50'),
  transcend:jewel('ember','#ff2953','#fff0c0','#ffaf64','#651534'),
  origin:jewel('star','#52eeff','#ffffff','#f4dcff','#482f9e')
};
const motifs={
  lampblade:'lampblade',twinDawn:'twinDawn',quakingSun:'sun',seaWing:'frost',almondBough:'almondBough',violetOrbit:'violetOrbit',
  tideBell:'tide',kilnTooth:'ember',starNet:'star',oliveStaff:'leaf',sundial:'dawn',
  flint:'frost',brazier:'ember',psalm:'dawn',hail:'frost',star:'star',reed:'leaf',kiln:'ember',spirit:'star',balm:'leaf'
};
const derived=new Map();
export function legendPalette(piece){
  if(!piece)return null;
  if(piece.rar==='transcend'||piece.rar==='origin')return palette[piece.rar];
  if(piece.rar!=='legend'&&piece.rar!=='epic')return null;
  const id=piece.unique||piece.legend;
  const base=palette[Object.hasOwn(motifs,id)?motifs[id]:piece.motif||'dawn']||palette.dawn;
  if(piece.rar==='legend'&&Object.hasOwn(motifs,id))return base;
  const key=[piece.rar,id,piece.motif,piece.metal,piece.trim,piece.accent].join(':');
  if(!derived.has(key))derived.set(key,{...base,heroic:piece.rar==='epic',hue:piece.accent||base.hue,core:piece.rar==='epic'?piece.trim||base.trim:base.core,trim:piece.trim||base.trim,shadow:piece.metal||base.shadow});
  return derived.get(key);
}

const lit=(hex,power)=>{
  const [r,g,b]=hexColor(hex);
  return packColor(r*power,g*power,b*power);
};
const motes={tide:'bubble',ember:'flame',star:'spark4',leaf:'petal',sun:'shard',frost:'snow',dawn:'spark6'};
const between=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);

// One socket and a short history per renderer. Ignore ghost and shadow batches.
// The model supplies points in weapon space, after steering and grip rotations.
export function createLegendLight(){
  let frame=null,last=null;
  const trail=[];
  function capture(actor,root,tip,other){
    const piece=actor.look?.weapon,tone=legendPalette(piece);
    if(!tone||actor.role!=='hero'||actor.peaceful||actor.unarmed)return;
    frame={actor,tone,root:this.worldPoint(...root),tip:this.worldPoint(...tip),other:this.worldPoint(...other)};
  }
  function draw(sb,time,scene,quality=1){
    if(!frame)return;
    const {actor:a,tone,root,tip,other}=frame;
    const {hue,core,kind}=tone,shape=a.weapon;
    const reduced=!!a.reducedMotion,t=reduced?0:time;
    const bow=shape==='bow',scales=shape==='scales',twin=bow||scales,wand=shape==='wand';
    const s=a.modelScale||1;
    const striking=a.attackStage==='strike'||a.attackStage==='recover'&&a.attackPhase<.2;
    const charge=Math.max(0,Math.min(1,a.charge||0));
    const pulse=reduced?1:.92+.08*Math.cos(t*3.6);
    const strength=(a.showcase?.72:1)*pulse*(.95+(a.look.weapon.level||0)*.022+charge*.33+(striking?.23:0));
    if(tone.heroic){
      const p=tip.map((v,i)=>v+sb.forward[i]*.065*s);
      sb.billboard(...p,.37*s,'glow',lit(hue,.38*strength));
      sb.billboard(...p,.16*s,'spark4',lit(core,.48*strength));
      trail.length=0;last=null;return;
    }
    const glow=lit(hue,strength*.58),hot=lit(core,strength*.87);
    // A shallow bias keeps the lit inlay on the visible face of the jewel.
    const face=p=>p.map((v,i)=>v+sb.forward[i]*.078*s);
    const flare=(pos,scale,offset)=>{
      const p=face(pos);
      sb.billboard(...p,.87*s*scale,'glow',glow);
      sb.billboard(...p,.22*s*scale,'orb',hot);
      const twinkle=reduced?.72:.48+.52*Math.max(0,Math.cos(t*4+offset))**6;
      sb.billboard(...p,s*scale*(.32+.29*twinkle),'spark4',lit(core,twinkle*(a.showcase?.57:.95)),.38+Math.sin(t*1.7+offset)*.29);
    };
    if(!bow)flare(root,scales?1.03:.62,2);
    flare(tip,twin?.72:wand?1.03:.9,0);
    if(twin)flare(other,.72,3);
    const near=face(root),far=face(tip);
    if(!twin){
      const delta=far.map((v,i)=>v-near[i]);
      const centre=between(near,far,.55);
      sb.axial(...centre,...delta,distance(near,far)*.66,s*(wand?.13:.205),'streak',lit(hue,.77*strength));
      if(!wand)sb.axial(...centre,...delta,distance(near,far)*.58,.052*s,'streak',lit(core,.88*strength));
    }
    const head=scales?root:tip;
    if(scales||wand||!bow&&(kind==='sun'||kind==='star')){
      const centre=face(twin||wand?head:between(root,tip,.26));
      sb.billboard(...centre,(twin||wand?.64:.49)*s,kind==='star'?'hex':'halo',lit(hue,.65*strength),t*.84);
    }
    if(!reduced){
      // One moving glint and a few small sparks, always inside the weapon's reach.
      const sweep=(t*.82)%1;
      const branches=twin?[tip,other]:[tip];
      for(const end of branches){
        const p=between(near,face(end),.12+.88*sweep);
        sb.billboard(...p,.34*s,'spark6',lit(core,Math.sin(Math.PI*sweep)*.92),t);
      }
      const count=quality<.7?2:charge>.2?7:4;
      for(let i=0;i<count;i++){
        const u=(t*.94+.237*i)%1,theta=2.4*i+t*1.51;
        const p=between(root,branches[i%branches.length],.43+.54*((i*.618+.47)%1));
        const r=(.09+.16*u)*s;
        p[0]+=Math.cos(theta)*r;p[1]+=(u*u*.39+.06)*s;p[2]+=Math.sin(theta)*r;
        sb.billboard(...p,(kind==='ember'?.25:.17)*s,motes[kind],lit(i%3?hue:core,Math.sin(u*Math.PI)*.91),theta*.6);
      }
    }

    if(!last||reduced||last.scene!==scene||last.tone!==tone||last.weapon!==shape||
       t<last.time||t-last.time>.14||distance(last.root,root)>1.3)trail.length=0;
    const edge=wand?between(root,tip,.7):tip;
    if(!reduced&&striking&&last&&last.scene===scene&&last.tone===tone&&last.weapon===shape&&
       t>last.time&&t-last.time<=.14&&distance(last.root,root)<=1.3){
      if(!trail.length)trail.push(last);
      trail.push({edge,other,time:t});
    }
    last={edge,other,root,time:t,scene,tone,weapon:shape};
    const life=.135;
    while(trail.length&&(t-trail[0].time>=life||trail.length>10))trail.shift();
    if(trail.length>1){
      for(const key of twin?['edge','other']:['edge']){
        const path=trail.map(v=>v[key]);
        const fade=trail.map(v=>Math.max(0,1-(t-v.time)/life));
        sb.ribbon(path,fade.map(f=>s*f*(twin?.12:.245)),fade.map(f=>lit(hue,f*.82)),'trail');
        if(quality>=.7)sb.ribbon(path,.053*s,fade.map(f=>lit(core,.74*f)),'trail');
      }
    }
  }
  return {capture,draw,get active(){return !!frame},begin(){frame=null},clear(){last=frame=null;trail.length=0}};
}
