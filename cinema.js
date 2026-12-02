import {drawModel} from './models.js';
import {drawScenery} from './scenery.js';
import {scripture} from './scripture.js';

const lampGold='#dba550',amber='#ffca68',white='#fff3c5';
const figure=(g,role,x,z,angle,time,extra={})=>drawModel(g,{role,x,z,angle,move:0,phase:(time*.24)%1,attack:0,hit:0,dash:0,windup:0,weapon:'sword',...extra},time);
function flame(g,x,y,z,t){
  const h=.32+Math.sin(t*6+x)*.045;g.taper(x,y+h*.5,z,.115,0,h,'#ed9038',6);g.taper(x,y+h*.35,z+.015,.064,0,h*.7,white,6)
}
const unit=t=>Math.max(0,Math.min(1,t));
const ease=t=>{t=unit(t);return t*t*(3-2*t)};
const lerp=(a,b,t)=>a+(b-a)*t;
const tri=(g,a,b,c,tint)=>g.tri([...a,...b,...c],tint);
function rand(seed){let n=seed;return()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)}
function shoreStack(g,x,z,h,rx,rz,r){
  const sides=7+Math.floor(r()*4),low=[],high=[];
  for(let i=0;i<sides;i++){
    const a=i*2*Math.PI/sides,scale=.70+r()*.4;
    low.push([x+Math.sin(a)*rx*scale,-1.60,z+Math.cos(a)*rz*scale]);
    high.push([x+.28+Math.sin(a)*rx*scale*.65,-1.60+h*(.66+.30*r()),z+Math.cos(a)*rz*scale*.62]);
  }
  for(let i=0;i<sides;i++){
    const j=(i+1)%sides,col=['#384e5a','#4d6169','#667379'][i%3];
    tri(g,low[i],low[j],high[j],col);tri(g,low[i],high[j],high[i],col);
    tri(g,high[i],high[j],[x+.17,-1.60+h,z+.04],'#788787');
  }
}
function coast(g){
  g.box(0,-2.10,0,175,1,175,'#27495a');
  const r=rand(32159);
  // Each cross section belongs to one contiguous shelf. Two jagged rims continue
  // down into banded rock and a submerged talus, joining the headland to the island.
  const width=[[-50,-8.6,16],[-38,-6.7,13],[-26,-8.2,12.7],[-19,-4.9,11.9],
    [-15,-3.8,9.1],[-10,-4.86,7.8],[-7.2,-3.65,7.3],[-5.4,-4.25,5.42],
    [-3.6,-3.15,4.75],[-2.3,-3.58,4.05],[-.6,-3.20,4.27],[1.06,-2.88,3.70],
    [2.42,-2.18,3.13],[3.24,-2.46,2.48],[4.08,-1.52,2.04],[4.88,-1.11,1.34],[5.42,-.36,.57]];
  const bands=['#505e62','#66736f','#8e8f80','#545e66','#3c535f'];
  const tops=['#7a847f','#828981','#8b9084','#73807d'];
  const rows=width.map(([x,a,b])=>{
    const middle=.018+(x<-5?Math.min(3,(-x-5)*.10):0);
    const cap=Array.from({length:6},(_,i)=>{
      const f=i/5,edge=i===0||i===5;
      return [x+(edge?0:(r()-.5)*.64),middle+(edge?.06+r()*.16:.015*r()),lerp(a,b,f)];
    });
    const cliff=(z,sign)=>[
      [x,cap[sign<0?0:5][1],z],[x+.02,middle-.35-r()*.26,z+sign*.10],
      [x+.13,middle-.61-r()*.16,z+sign*.25],[x+.04,middle-.76-r()*.20,z+sign*.31],
      [x-.02,middle-1.12-r()*.18,z+sign*.49],[x+.10,-1.64,z+sign*(.76+r()*.25)]
    ];
    return {cap,rims:[cliff(a,-1),cliff(b,1)]};
  });
  for(let j=1;j<rows.length;j++){
    const A=rows[j-1],B=rows[j];
    for(let i=1;i<6;i++){
      const c=tops[Math.floor(r()*tops.length)];
      tri(g,A.cap[i-1],A.cap[i],B.cap[i-1],c);tri(g,A.cap[i],B.cap[i],B.cap[i-1],c);
    }
    for(let side=0;side<2;side++)for(let i=1;i<6;i++){
      const a=A.rims[side],b=B.rims[side];
      tri(g,a[i-1],b[i-1],b[i],bands[i-1]);tri(g,a[i-1],b[i],a[i],bands[i-1]);
    }
  }
  const tip=rows[rows.length-1].rims;
  for(let i=1;i<6;i++){
    tri(g,tip[0][i-1],tip[1][i-1],tip[1][i],bands[i-1]);tri(g,tip[0][i-1],tip[1][i],tip[0][i],bands[i-1]);
  }
  for(const [x,z,h,rx,rz] of [[3,-5.6,1.7,1.4,1.0],[4.8,-7.0,1.18,1.24,.64],[6.8,.8,.82,1.14,.67],
    [1.8,5.95,.61,.93,.76],[-6.7,-8.4,2.34,2.28,1.39],[-11.3,-9.0,1.87,1.76,.76],[-4.1,8.1,.57,.93,.69],
    [-17,-24,3.5,6.4,2.8],[1,-30,3.1,7.9,3.0],[17,-36,2.4,5.8,2.9]]){
    shoreStack(g,x,z,h,rx,rz,r);
    for(let i=0;i<5;i++){
      const a=r()*6.28,u=x+Math.sin(a)*rx*1.22,v=z+Math.cos(a)*rz*1.22;
      g.tri([u-.6,-1.575,v,u+.69,-1.575,v+.044,u+.2,-1.575,v+.095],'#8aa7a8');
    }
  }
  // Pine scrub and coastal grasses cling to the landward edge, away from the actor.
  for(const [x,z] of [[-7.4,3.8],[-11.3,4.3],[-9.8,-.8],[-15,5.3],[-16,3.3]]){
    const y=.05+(-x-5)*.1,h=1.85+r()*.7;
    g.taper(x,y+h*.31,z,.14,.09,h*.65,'#635c50',6);
    for(let i=0;i<3;i++)g.ball(x-.36+i*.35,y+h*.75+(i%2)*.24,z-i*.08,.71,.36,.56,['#395d59','#517469','#496959'][i]);
  }
  for(let i=0;i<27;i++){
    const x=-4+r()*7,z=i%2?-1.17-r()*.9:1.28+r()*.74;
    const tone=i%2?'#7a8468':'#829274';
    for(let j=0;j<4;j++){
      const u=x+(r()-.5)*.22,v=z+(r()-.5)*.12;
      g.tri([u-.025,.066,v,u+.04,.23+r()*.16,v-.04,u+.026,.066,v+.01],tone);
    }
  }
  for(let i=0;i<68;i++){
    const x=(r()-.35)*60,z=(r()-.58)*66;
    if(x<6&&z>-5.5&&z<6)continue;
    const len=.39+r()*1.1;
    g.tri([x,-1.57,z,x+len,-1.57,z+.058,x+len*.45,-1.57,z+.092],i%4?'#517887':'#91a5a0');
  }
}
function sanctuary(g){
  g.box(0,-.4,0,34,.7,30,'#243442');g.taper(0,-.05,0,5.4,5.4,.18,'#65727a',16);g.taper(0,.075,0,4.9,4.9,.12,'#374b59',16);
  for(let i=0;i<7;i++){
    const a=(i-3)*.52,x=Math.sin(a)*3.9,z=-Math.cos(a)*3.6+.4;
    g.taper(x,.27,z,.46,.31,.35,lampGold);g.taper(x,1.0,z,.15,.085,1.2,'#ba8745');g.ball(x,1.48,z,.26,.17,.26,lampGold);g.taper(x,1.77,z,.18,.38,.26,'#e9ba72')
  }
  for(let i=-5;i<=5;i++){g.taper(i*3.8,3.3,-7,.53,.37,6.7,'#344557');g.taper(i*3.8,6.7,-7,.7,.62,.4,'#55606b')}
}
function scroll(g,x,y,z,angle,size=1){
  g.push();g.translate(x,y,z);g.rotateY(angle);g.scale(size,size,size);g.rotateX(-.24);
  g.box(0,0,0,1.2,.05,.75,'#e7ce92');
  for(const side of [-1,1])g.beam(side*.58,-.01,-.42,side*.58,-.01,.42,.07,'#c89958');
  for(let i=0;i<4;i++)g.box(0,.032,-.2+i*.13,.77-(i%2)*.17,.012,.022,'#795940');g.pop()
}
const subtitles=[
 {speaker:'밧모섬 · 요한',...scripture.patmos},
 {speaker:'일곱 금 촛대',...scripture.lampstands},
 {speaker:'일곱 교회에 보낸 편지',...scripture.sendLetters},
 {speaker:'이름 없는 성도',text:'교회에서 편지를 들은 당신은 말씀을 지키기 위해 마을에서 순례의 길에 오릅니다.'}
];
export const introLength=32;
export function renderIntro(renderer,time,village){
  const shot=time<7?0:time<15?1:time<22?2:3,local=time-[0,7,15,22][shot];
  const cam=shot===0?{x:-.2,y:1.25,z:.1,size:11-local*.73,direction:[.95-local*.05,.5,1]}:
    shot===1?{x:.25,y:1.35,z:-.4,size:8-local*.25,direction:[-.75+local*.11,.53,1]}:
    shot===2?{x:.4,y:1.04,z:.55,size:3.3-local*.13,direction:[.85,.73,1]}:
    {x:lerp(-.55,.44,ease(local/8)),y:1.05,z:lerp(4.38,5.1,ease((local-5)/5)),
      size:5.4-.78*ease((local-2)/3)+2.22*ease((local-7)/3),direction:[.65+local*.018,.55+local*.016,1],setting:1,lights:village.lights};
  renderer.render(cam,'film-'+shot,shot===0?coast:shot===1?sanctuary:shot===2?g=>{coast(g);g.box(.4,.72,.55,2.4,.19,1.32,'#76563f');g.box(.4,.32,.55,.82,.7,.64,'#483f39')}:g=>{village.draw(g,0,false);drawScenery(g,village)},g=>{
    if(shot===0){
      const arrive=ease(local/3.85),turn=ease((local-3.95)/2.15);
      const gait=Math.sin(unit(local/3.85)*Math.PI)*.91;
      const x=lerp(-2.84,.10,arrive),z=lerp(.65,-.22,arrive),face=lerp(1.85,-.72,turn);
      // Slow crossing; the first horn interrupts his walk. He turns toward the sea.
      g.taper(x+.035,.052,z-.04,.39,.38,.024,'#4b5859',10);
      figure(g,'john',x,z,face,time,{move:gait,phase:local*1.7,y:.045});
      for(let i=0;i<18;i++){
        const z=((i*2.39+time*.34)%32)-16,x=5.8+Math.sin(i*2.89)*6.1;
        if(x<5.8&&z>-5.5&&z<5.5)continue;
        const glint=.42+.66*(.5+.5*Math.sin(time*1.1+i));
        g.tri([x,-1.49,z,x+glint,-1.49,z+.025,x+glint*.3,-1.49,z+.07],'#b0bfba');
      }
    }else if(shot===1){
      figure(g,'radiant',0,-1.3,.15,time);figure(g,'john',1.7,2,-2.55,time);
      for(let i=0;i<7;i++){const a=(i-3)*.52;flame(g,Math.sin(a)*3.9,1.93,-Math.cos(a)*3.6+.4,time)}
      for(let i=0;i<34;i++){const a=i*2.4+time*.12,d=.8+(i%9)*.24;g.ball(Math.sin(a)*d,((i*.19+time*.23)%3.9)+.2,-1.2+Math.cos(a)*d,.026,.05,.026,white)}
    }else if(shot===2){
      figure(g,'john',.4,-.47,.12,time);scroll(g,.42,.86,.64,0);
      const x=.19+.12*local+.08*Math.sin(time*7),z=.46+.06*Math.cos(time*7);g.beam(x,.92,z,x+.18,1.39,z-.13,.025,'#e7d9bb')
    }else{
      village.drawDynamic?.(g,time,false);
      const walk=ease(local/3),gift=ease((local-3.6)/1.5),step=ease((local-7.25)/2.65);
      const hx=lerp(-1.62,-.26,walk)+step*1.08,hz=lerp(6.45,4.73,walk)+step*1.03;
      const ex=lerp(.92,.30,ease(local/2.1)),ez=lerp(3.25,4.10,ease(local/2.1));
      const heroFace=lerp(2.48,.82,ease((local-6.28)/1.23));
      const elderFace=lerp(-.64,-.85,ease(local/2.1));
      const walkPose=Math.sin(unit(local/3)*Math.PI)*.90+Math.sin(unit((local-7.25)/2.65)*Math.PI)*.86;
      const receive=ease((local-2.1)/1.55)*(1-ease((local-5.5)/1.7));
      for(const [x,z] of [[hx,hz],[ex,ez],[-1.56,4.72],[1.64,5.35]])g.taper(x+.04,.079,z-.07,.34,.34,.018,'#535e57',10);
      figure(g,'hero',hx,hz,heroFace,time,{move:walkPose,phase:local*1.62,peaceful:true,receive});
      figure(g,'elder',ex,ez,elderFace,time,{move:Math.sin(unit(local/2.1)*Math.PI)*.72,phase:local*1.44,peaceful:true,receive});
      const meet=ease((local-2.3)/1.25)*(1-gift),reach=.22+meet*.16;
      const sourceX=ex+Math.sin(elderFace)*reach,sourceZ=ez+Math.cos(elderFace)*reach;
      const takeX=hx+Math.sin(heroFace)*.27,takeZ=hz+Math.cos(heroFace)*.27;
      scroll(g,lerp(sourceX,takeX,gift),1.17+.05*Math.sin(gift*Math.PI),lerp(sourceZ,takeZ,gift),lerp(-.55,heroFace-.2,gift),.47);
      figure(g,'villager',-1.56,4.72,lerp(1.67,1.40,ease(local/4)),time);
      figure(g,'smith',1.64,5.35,-2.08,time)
    }
  });
  const vision = shot === 1 ? ease((local - .6)/.9)*ease((8 - local)/1.0) : 0;
  return {...subtitles[shot],shot,vision}
}
