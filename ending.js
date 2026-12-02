// Two playable-story epilogues. All scenery shares the game's lighting and camera.
import {drawModel} from './models.js';
import {scripture} from './scripture.js';

const tau=Math.PI*2;
const bounded=(n,lo=0,hi=1)=>Math.max(lo,Math.min(hi,n));
function ring(g,x,y,z,r,col,thick,sides=32){
  for(let i=0;i<sides;i++){
    const a=tau*i/sides,b=tau*(i+1)/sides;
    g.beam(x+r*Math.sin(a),y,z+r*Math.cos(a),x+r*Math.sin(b),y,z+r*Math.cos(b),thick,col);
  }
}
function chasm(g){
  g.box(0,-4,0,100,.6,100,'#171c2a');
  for(let i=0;i<38;i++){
    const a=i*2.4,r=5.6+(i%7)*1.2,x=r*Math.sin(a),z=r*Math.cos(a),h=3+.9*Math.sin(i*15);
    g.taper(x,-1.3,z,2.2,.7+(i%4)*.23,h,'#4e4a59',5);
  }
  for(let i=0;i<3;i++)ring(g,0,-.72-i*.51,0,3.9-i*.3,i===0?'#a3845c':'#594963',.1,16);
}
function city(g){
  g.box(0,-.25,0,110,.45,110,'#a3b8ac');
  g.box(0,-.015,0,7,.1,74,'#75a4ab');
  for(const side of [-1,1])for(let i=0;i<13;i++){
    const z=-25+i*3.7,x=side*(7.1+(i%3)*.75),h=4.6+(i%4)*.7;
    g.box(x,h*.5,z,2.1,h,2.4,'#d0c7ad');g.taper(x,h+.4,z,1.8,.02,1.6,'#bb9d6c',6);
    g.box(side*4.6,.12,z,2.3,.22,3.6,'#e1d1a5');
  }
  for(let j=0;j<7;j++){
    const x=(j-3)*2.8,z=-13-Math.cos(j*.8)*1.1,h=8-Math.abs(j-3)*.85;
    g.taper(x,h/2,z,.92,.73,h,'#fff0ce',8);g.taper(x,h+.65,z,1,.01,1.3,'#eec680',8);
  }
  g.box(0,.14,3,10,.35,1.55,'#e9d8a6');
}
function page(g,x,y,z,s,t){
  g.push();g.translate(x,y,z);g.scale(s,s,s);
  for(const hand of [-1,1]){
    g.push();g.rotateZ(-hand*.14);g.box(hand*.66,0,0,1.32,.12,1.65,'#937245');g.box(hand*.64,.09,0,1.25,.08,1.55,'#fff0cb');
    for(let i=0;i<6;i++)g.box(hand*.65,.139,-.52+i*.21,.70+(i%2)*.2,.013,.025,i===4&&t>2?'#d39138':'#a5997c');g.pop();
  }g.pop();
}
export const endingLength=18;
export function renderEnding(gl,t,truth){
  const cityShot=truth&&t>=6;
  const local=cityShot?t-6:t;
  const cam=cityShot?{x:0,z:4-local*.34,y:2.2,size:local<6?4.2+local*.65:8+(local-6)*.75,direction:[.53,.59,1]}:
    {x:0,z:0,y:-.3,size:6.5+bounded(t/14)*5,direction:[.5-t*.013,.84,1]};
  gl.render(cam,'ending-'+cityShot,cityShot?city:chasm,g=>{
    if(cityShot){
      drawModel(g,{role:'hero',weapon:'sword',angle:Math.PI,x:-.77,z:3.2,move:0,phase:t*.1},t);
      page(g,.6,1.17,2.6,.85,local);
      for(let i=0;i<25;i++){const a=i*2.4+t*.17;g.ball(Math.sin(a)*(1.8+i%6),.8+(i*.37+t*.27)%4.8,Math.cos(a)*(2+i%5),.035,.064,.035,'#fff1b2');}
    }else{
      const sink=bounded(t/6)*2.5;
      for(let i=0;i<21;i++){const a=t*.22+i*.34,r=1.25+.057*i,h=.65+i*.022-sink;
        g.ball(Math.cos(a)*r,h,Math.sin(a)*r,.37,.28,.39,i%4===0?'#b96958':'#753645');
      }
      for(let arm=0;arm<4;arm++)for(let i=0;i<13;i++){
        const a=arm*Math.PI*.5+.3,r=1.35+i*.32;
        g.push();g.translate(Math.cos(a)*r,-.55+(i/12)*1.4-bounded(t/9)*.18,Math.sin(a)*r);
        g.rotateY(-a);if(i%2)g.rotateX(1.02);
        g.beam(-.19,0,-.09,.19,0,-.09,.039,'#c2a377');g.beam(-.19,0,.09,.19,0,.09,.039,'#c2a377');g.beam(-.19,0,-.09,-.19,0,.09,.045,'#936e54');g.beam(.19,0,-.09,.19,0,.09,.045,'#936e54');g.pop();
      }
    }
  });
  if(!cityShot){
    if(truth)return {speaker:'마지막 심판',...scripture.finalJudgment};
    if(t<8)return {speaker:'무저갱',...scripture.serpentBound};
    return {speaker:'무저갱',text:'곡과 마곡이 남아 있습니다. 성도는 등불을 다시 듭니다.'};
  }
  if(local<6)return {speaker:'새 하늘과 새 땅',...scripture.waterOfLife};
  return {speaker:'생명책',text:'펼쳐진 생명책에, 이름 없던 성도의 이름이 있습니다.'};
}
