// Fired enamel, segmented brass and sunlight share the ruling of each court.
// All ornament is baked into the static buffer. The shallow bands sit between
// the processional runners and the hazard grates, below active combat cues.
const glass={
  ephesus:     {count:7, ink:'#174f5d',glaze:'#2f9599',ivory:'#ffdda0',sky:'#8adfff'},
  smyrna:      {count:8, ink:'#163b64',glaze:'#368cad',ivory:'#dbedc4',sky:'#73f5ff'},
  pergamum:    {count:4, ink:'#692542',glaze:'#c35d49',ivory:'#ffdfae',sky:'#ffc28f'},
  thyatira:    {count:8, ink:'#67264d',glaze:'#c45874',ivory:'#ffcb8a',sky:'#ffadc9'},
  sardis:      {count:4, ink:'#184f48',glaze:'#5e9e78',ivory:'#f8df8c',sky:'#b3ffcf'},
  philadelphia:{count:6, ink:'#482f64',glaze:'#886792',ivory:'#ffdb83',sky:'#ffdf94'},
  laodicea:    {count:12,ink:'#224d67',glaze:'#4da9a4',ivory:'#ffc999',sky:'#aaf7f2'}
};
const TAU=Math.PI*2,brass='#b5894c',bronze='#7a5939';
function rosette(g,w,{count,ink,glaze,ivory}){
  const radius=w.court.inlayRadius;
  const edge=radius+(w.kind==='normal'||w.kind==='entry'?.08:.56);
  // Test the complete fan including its outer finials. A narrow crossing
  // may have water on both sides of a complete central medallion.
  const reach=count===4?1.66:count===12?.96:1.35;
  const at=(a,r,h=.043)=>[Math.sin(a)*r,h,Math.cos(a)*r];
  // Both halves reflect the same sky. Reverse the mirrored winding.
  const pane=(a,b,c,tint)=>{
    const facing=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);
    if(Math.abs(facing)>1e-6)g.tri(facing>0?[a,b,c]:[a,c,b],tint);
  };
  const tile=(a,b,c,d,tint)=>{pane(a,b,d,tint);pane(b,c,d,tint)};
  const water=w.church==='smyrna'||w.church==='laodicea';
  const cloth=w.church==='thyatira';
  const leaf=w.church==='sardis'||w.church==='ephesus';
  for(let i=0;i<count;i++){
    const angle=TAU*i/count,span=TAU/count;
    const point=(u,v,h)=>at(angle+u*span,edge+v*reach,h);
    const [x,,z]=point(0,.65);
    if(w.isPit(x,z,.89)||!w.court.contains(x,z))continue;
    if(water){
      // Scrolls in two interlocking glazes follow the current.
      const crest=w.church==='laodicea'&&i%2===0?'#d58961':glaze;
      const p=point;
      tile(p(-.5,.23),p(-.24,.39),p(.1,.82),p(-.35,.53),crest);
      tile(p(.1,.82),p(.29,.74),p(.42,.36),p(.05,.44),ink);
      pane(p(-.35,.53,.05),p(.14,.83,.05),p(.09,.72,.05),ivory);
      pane(p(.09,.72,.05),p(.39,.51,.05),p(.22,.77,.05),brass);
      pane(p(-.18,.17),p(.01,.38),p(.19,.21),brass);
      continue;
    }
    for(const side of [-1,1]){
      const p=(u,v,h)=>point(side*u,v,h);
      const gold=side<0?ivory:brass;
      if(cloth){
        tile(p(0,.08),p(.39,.36),p(.39,.53),p(0,.28),side<0?ink:glaze);
        tile(p(0,.4),p(.36,.66),p(.36,.74),p(0,.49),gold);
        tile(p(0,.65),p(.25,.81),p(.25,.96),p(0,.82),side<0?glaze:ink);
      }else if(leaf){
        const width=count===4?.15:.24;
        const bend=count===4?.65:.52;
        tile(p(0,.02),p(width,.23),p(width*.96,bend),p(0,.93),side<0?glaze:ink);
        pane(p(width,.23,.05),p(0,.32,.05),p(0,.88,.05),side<0?ink:glaze);
        pane(p(0,.03,.06),p(.045,.24,.06),p(0,.96,.06),gold);
        pane(p(width,.3,.06),p(width*1.08,bend,.06),p(0,.93,.06),gold);
        pane(p(width*1.06,.24),p(.39,.22),p(width*1.15,.51),side<0?brass:glaze);
      }else{
        pane(p(0,.04),p(.26,.30),p(0,.94),side<0?glaze:ink);
        pane(p(0,.29,.051),p(.19,.34,.051),p(0,.8,.051),side<0?ink:glaze);
        pane(p(0,.24,.057),p(.047,.38,.057),p(0,1,.057),gold);
        tile(p(.258,.295,.05),p(.285,.30,.05),p(.013,.926,.05),p(0,.94,.05),side<0?brass:bronze);
        pane(p(.288,.061),p(.43,.097),p(.391,.36),side<0?brass:glaze);
      }
      pane(p(0,1.05),p(.05,1.16),p(0,1.29),gold);
    }
  }
  const n=count*8;
  for(let i=0;i<n;i++){
    const a=i*TAU/n,b=a+TAU/n*.96;
    const [x,,z]=at((a+b)*.5,edge+reach*.75);
    if(w.isPit(x,z,.58))continue;
    const band=(r,d,col)=>tile(at(a,r,.036),at(b,r,.036),at(b,r+d,.036),at(a,r+d,.036),col);
    band(edge+.02,.052,i%4===0?ivory:brass);
    if(i%8!==0&&i%8!==7)band(edge+reach*.68,.055,i%3?brass:glaze);
  }
}

export function dressSanctuary(g,w){
  const style=glass[w.church];
  if(!style||!w.court?.inlayRadius)return;
  rosette(g,w,style);
  // Gilded lamp crowns sit on the actual column capitals. No extra pillars
  // are added to quiet galleries, and the existing fade protects the hero.
  if(!w.court.columns)return;
  g.markCombatOccluder?.(true);
  for(const {x,z,height:h} of w.court.columns){
    g.taper(x,.55,z,.38,.36,.075,brass,12);
    g.taper(x,h-.105,z,.355,.364,.125,style.ink,12);
    g.taper(x,h-.033,z,.372,.39,.06,brass,12);
    g.taper(x,h+.28,z,.20,.37,.14,bronze,10);
    g.taper(x,h+.37,z,.39,.4,.062,brass,10);
    g.taper(x,h+.405,z,.29,.29,.018,style.ivory,10);
  }
  g.markCombatOccluder?.(false);
}

function wick(sb,x,y,z,t,scale,lit){
  const sway=.037*Math.sin(t*3.5+z+x),pulse=1+.06*Math.sin(t*5+z-x*.85);
  sb.billboard(x,y,z,2.9*scale*pulse,'glow',lit('#ff8a35',.38));
  sb.billboard(x+sway,y+.16*scale,z,.32*scale,'flame',lit('#ffad47',.98),sway*2,1.88*pulse);
  sb.billboard(x,y+.05*scale,z,.29*scale,'orb',lit('#ffdf90',.97));
}

export function lightSanctuary(sb,w,t,scene,lit){
  const style=glass[w.church];
  if(!style||!w.court?.inlayRadius)return;
  const {inView,hero}=scene;
  for(const {x,y,z} of w.court.pendantLights||[]){
    if(inView&&!inView(x,z,1,y))continue;
    wick(sb,x,y,z,t,.79,lit);
  }
  for(const {x,z,height:h} of w.court.columns||[]){
    if(inView&&!inView(x,z,2.2,h))continue;
    sb.decal(x,.095,z,4.24,'glow',lit('#ff9e4d',.29));
    if(hero&&Math.hypot(x-hero.x-1,z-hero.z-1.4)<1.44)continue;
    wick(sb,x,h+.47,z,t,1.1,lit);
  }
  for(const l of w.lights||[]){
    if(l.extinguished||!l.brazier||inView&&!inView(l.x,l.z,2.4,.45))continue;
    sb.decal(l.x,.093,l.z,4.9,'glow',lit('#ff913d',.32));
  }
  // Slanted skylight aligned with the renderer's chamber key. Separate
  // panes leave a break in the light over the centre of the fighting area.
  const tint=w.wrath?'#ff9972':style.sky;
  const low=scene.quality<.7;
  for(const side of [-1,1]){
    const x=side*2.86,z=-side*1.46;
    if(w.isPit(x,z,.32)||inView&&!inView(x-1.8,z+1.4,5.4,3))continue;
    const power=side===1?.19:.16;
    sb.decal(x,.1,z,4.4,'glow',lit(tint,power),-.93,6);
    sb.plane(x-2.17,3.52,z+1.64,-2.17,3.5,1.64,1.22,0,1.62,'glow',lit(tint,power*.52));
    if(low)continue;
    for(let i=0;i<3;i++){
      const offset=i===0?-.76:i===1?-.28:.6;
      sb.plane(x-2.17+.6*offset,3.52,z+1.64+.8*offset,-2.17,3.5,1.64,.28,0,.37,'glow',lit(tint,power*.52));
    }
  }
}
