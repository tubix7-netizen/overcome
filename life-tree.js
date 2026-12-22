import {oliveCrown} from './visual-meshes.js';

const PI=Math.PI;
export const lifeTree={x:-4.35,z:-.35,radius:1.12};
// 계 22:2. A living landmark beside the central avenue. Twelve golden fruits
// hang over a basin that feeds the four small channels at its foot.
export function buildLifeTree(g,p,{disk,objects,lightSpots}){
  const {x,z,radius}=lifeTree;
  const ring=(y,r,h,color,sides=14)=>g.taper(x,y,z,r,r,h,color,sides);
  ring(.045,radius+.34,.09,p.edge);ring(.17,radius,.25,'#c9b088');ring(.305,radius+.05,.05,'#ecd8a9');
  ring(.325,radius-.13,.03,'#1f6f86');ring(.345,radius-.17,.014,'#62cfe0');
  for(let i=0;i<4;i++){
    const a=PI*(.25+i*.5),dx=Math.cos(a),dz=Math.sin(a);
    g.push();g.translate(x+dx*(radius+.17),.1,z+dz*(radius+.17));g.rotateY(-a);
    g.box(0,0,0,.52,.03,.23,'#a98f69');g.box(0,.02,0,.52,.012,.13,'#6fd6e4');g.pop();
    g.box(x+dx*radius*.985,.335,z+dz*radius*.985,.2,.026,.2,'#7fdce6');
  }
  for(let i=0;i<9;i++){
    const a=i*2.399,r=.42+.29*((i*5)%7)/7;
    g.box(x+Math.cos(a)*r,.357,z+Math.sin(a)*r,.13+.05*(i%3),.007,.022,'#e2ffff');
  }
  // Three stems wind into a single living trunk.
  ring(.42,.37,.24,'#5f4a38',9);
  const wood=['#6d5440','#82664a','#594634'];
  g.markCombatOccluder?.(true);
  for(let s=0;s<3;s++){
    let last=null;
    for(let i=0;i<=6;i++){
      const t=i/6,a=s*PI*2/3+t*2.7,r=.2*(1-t*.55)+.03;
      const at=[x+Math.cos(a)*r,.42+t*1.2,z+Math.sin(a)*r];
      if(last)g.beam(...last,...at,.145-.045*t,wood[s]);last=at;
    }
  }
  const boughs=[[-.92,2.05,.34],[.90,2.10,.38],[-.60,2.42,-.52],[.62,2.46,-.48],[.02,2.0,.80],[0,2.86,.02]];
  for(const [dx,y,dz] of boughs)g.beam(x,1.46,z,x+dx*.82,y-.12,z+dz*.82,.075,'#76593f');
  boughs.forEach(([dx,y,dz],i)=>{
    const s=(i===5?1.12:.90+.06*(i%3));
    // Leaves brighten toward the light instead of forming one dark dome.
    for(const [grow,lift,color] of [[1,0,i%2?'#3f7f58':'#37735a'],[.80,.17,i%2?'#66a75c':'#579b5d'],[.55,.34,i%2?'#b2d777':'#93c869']]){
      g.push();g.translate(x+dx,y+lift,z+dz+lift*.2);g.rotateY(i*1.3+lift*5);g.scale(.98*s*grow,.74*s*grow,.94*s*grow);
      g.mesh(oliveCrown.positions,oliveCrown.normals,oliveCrown.indices,color,'cloth');g.pop();
    }
    // Two of the twelve fruits hang on the open face of each cluster.
    for(const [u,v,w] of [[-.46,.10+.16*(i%2),.80],[.52,.34-.18*(i%2),.70]]){
      const px=x+dx+u*s*1.02,py=y+v*s,pz=z+dz+w*s*1.03;
      g.ball(px,py,pz,.12,.13,.12,'#ffc64d');g.ball(px-.03,py+.05,pz+.06,.055,.055,.045,'#fff6c8');
      g.box(px,py+.15,pz-.01,.03,.08,.03,'#5b4a32');
    }
  });
  g.markCombatOccluder?.(false);
  disk(x,z,radius+.06);
  lightSpots.push({x,z:z+.5,y:1.7,radius:4.1,color:'#ffe9a6'});
  objects.push({type:'lifeTree',label:'생명나무',x,z:z+radius+.72,signHeight:1.05});
}
