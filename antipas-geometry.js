import {antipasEvacuation} from './pergamum-trial.js';

export const antipasPalette={floor:'#373445',tile:'#635768',edge:'#292636',stone:'#a2999a',shade:'#504457',metal:'#b39268',accent:'#755069',roof:'#362b43',glow:'#d2bcff'};

export function carveWitnessTablet(g,x,z,dx,dz){
  g.push();g.translate(x,0,z);g.rotateY(Math.atan2(dx,dz));
  g.box(0,.18,0,1.57,.35,.51,'#403747');
  g.box(0,.91,0,1.22,1.46,.34,'#777080');
  g.taper(0,1.65,0,.46,.24,.27,'#8a7b83',4);
  g.box(0,.98,-.181,1.03,1.23,.022,'#554b61');
  for(const x of [-.48,.48])g.box(x,.99,-.204,.039,1.14,.019,'#a0938a');
  for(const z of [-.21,.21])g.box(0,.29,z,1.50,.048,.046,'#a08b77');
  const gold='#b9a18a',y=1.14,f=-.211;
  g.beam(-.28,y,f,0,y+.22,f,.031,gold);g.beam(.28,y,f,0,y+.22,f,.031,gold);
  g.beam(-.28,y,f,0,y-.24,f,.031,gold);g.beam(.28,y,f,0,y-.24,f,.031,gold);
  g.box(0,y,f-.012,.030,.31,.022,'#d0bec9');g.box(0,y+.027,f-.014,.19,.028,.022,'#d0bec9');
  g.beam(-.36,.56,f,.25,.56,f,.018,'#aa9384');g.beam(-.33,.49,f,.12,.49,f,.013,'#988184');
  g.beam(.40,1.46,f,.31,.88,f,.026,'#3c344c');g.beam(.31,.88,f,.45,.52,f,.022,'#3c344c');
  g.pop();
}

export function buildWitnessRefuge(g,court,tools){
  const {halfX,halfZ}=court;
  const gold='#b38c67',violet='#ac91c5';
  for(const side of [-1,1])for(const end of [-1,1]){
    const x=side*halfX*.59,z=end*halfZ*.47;
    if(!tools.canWalk(x,z,.65))continue;
    g.taper(x,.13,z,.80,.73,.26,'#43384d',8);
    g.taper(x,.31,z,.60,.48,.16,'#886d74',8);
    g.taper(x,1.53,z,.40,.32,2.31,'#65526e',8);
    g.taper(x,2.68,z,.39,.53,.23,'#ad9096',8);
    g.taper(x,2.86,z,.66,.63,.16,'#564560',8);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      g.beam(x+.37*Math.sin(a),.48,z+.37*Math.cos(a),x+.30*Math.sin(a),2.55,z+.30*Math.cos(a),.037,'#826f86');
    }
    tools.disk(x,z,.52);
  }
  for(const side of [-1,1]){
    const x=side*halfX*.82;
    g.taper(x,.08,-halfZ*.58,.57,.45,.16,'#3e324e',7);
    g.taper(x,.46,-halfZ*.58,.40,.34,.66,'#766081',7);
    for(let i=0;i<4;i++)g.taper(x+(i-1.5)*.13,.87,-halfZ*.58,.10,.06,.23,i%2?gold:violet,5);
  }
  // Two staggered galleries flank the evacuation street. Their ends stay
  // open so the pilgrims can head straight across while defenders circle.
  for(const [x,z,length,slope] of [[-2.55,-3.45,3.04,1],[3.40,3.16,3.48,-1]]){
    if(![-1,0,1].every(t=>tools.canWalk(x+t*(length*.5+.24),z,.59)))continue;
    tools.rect(x,z,length,.67);
    g.box(x,.178,z,length,.356,.67,'#483d54');
    g.box(x,.379,z,length+.13,.104,.71,'#857484');
    for(let i=0;i<7;i++){
      const at=x+((i+.5)/7-.5)*length;
      g.box(at,.215,z+slope*.34,length/7*.79,.146,.027,i%2?'#6a5269':'#77637b');
    }
    for(const edge of [-1,1]){
      const at=x+edge*(length*.5-.17);
      g.box(at,.49,z,.32,.14,.68,'#736276');
      g.taper(at,.581,z,.146,.091,.109,gold,6);
    }
  }
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4,x=Math.cos(a)*4.30,z=Math.sin(a)*4.30;
    g.push();g.translate(x,.048,z);g.rotateY(a);
    g.box(0,0,0,.14,.013,.48,'#937780');g.box(0,.003,0,.30,.013,.12,'#ad9099');
    g.pop();
  }
  g.taper(0,.023,0,.89,.89,.046,'#584864',8);
  g.taper(0,.058,0,.68,.68,.026,'#8b6f83',8);
  g.taper(0,.078,0,.50,.50,.019,'#493a5c',8);
  g.box(0,.097,0,.07,.015,.64,'#c9b19a');g.box(0,.098,-.09,.42,.015,.07,'#c9b19a');
  buildEvacuationGate(g);
}

function buildEvacuationGate(g){
  const {start,exit}=antipasEvacuation;
  const gold='#cdbb91',stone='#665870',safe='#8bc4bc';
  for(let i=0;i<20;i++){
    const width=(exit.x-start.x)/20;
    g.box(start.x+(i+.5)*width,.016,exit.z,width*.93,.026,1.31,i%4===0?'#6a8d86':'#4f686b');
  }
  for(let x=start.x+.82;x<exit.x-.92;x+=1.39)for(const side of [-1,1]){
    g.beam(x,.066,exit.z+side*.64,x+.67,.066,exit.z+side*.64,.022,'#587d7a');
  }
  for(const x of [-3.08,-.2,2.66,5.5]){
    for(const side of [-1,1])g.beam(x-.32,.105,exit.z+side*.26,x+.13,.105,exit.z,.034,safe);
  }
  g.push();g.translate(exit.x+.24,0,exit.z);g.rotateY(Math.PI/2);
  g.box(0,.054,0,1.77,.103,1.16,'#567774');
  g.box(0,1.11,.29,1.39,2.09,.10,'#25373a');
  for(const side of [-1,1]){
    g.box(side*.9,.16,0,.42,.29,.79,'#474257');
    g.box(side*.9,1.06,0,.31,1.84,.45,stone);
    g.box(side*.9,1.53,-.232,.12,.64,.026,gold);
    g.taper(side*.91,1.35,-.38,.13,.14,.15,'#96785c',8);
    g.ball(side*.91,1.54,-.38,.073,.151,.070,safe);
    g.beam(side*.9,1.98,-.13,side*.46,2.42,-.13,.24,stone);
  }
  g.box(0,2.45,-.06,1.04,.24,.45,stone);
  g.box(0,2.48,-.294,.72,.062,.029,gold);
  for(const side of [-1,1])g.beam(side*.18,2.59,-.31,0,2.79,-.31,.042,safe);
  g.pop();
}

export function witnessBackdrop(g,world){
  const {halfX,halfZ}=world.bounds;
  for(const end of [-1,1])for(let i=-4;i<=4;i++){
    const z=end*(halfZ+2.7+.53*Math.abs(i)),x=i*2.92;
    const h=3.9+(Math.abs(i)%3)*.92;
    g.box(x,-1.8,z,2.84,2.45,1.64,'#252332');
    g.taper(x,-.48,z,1.10,.94,.96,'#3a3148',6);
    g.taper(x,h*.5-.30,z,.71,.68,h,'#4c3b55',6);
    g.taper(x,h-.16,z,1.02,.75,.38,'#584360',6);
    if(i&&i%2===0){
      g.box(x,1.4,z-end*.67,.88,2.02,.045,'#6b4968');
      g.box(x,2.39,z-end*.70,1.13,.05,.06,'#a27f75');
    }
  }
  for(const side of [-1,1])for(let i=-3;i<=3;i++){
    const z=i*3.24,x=side*(halfX+3.4+.67*Math.abs(i));
    g.taper(x,1.18,z,1.22,1.07,4.67,'#403247',6);
    g.taper(x,3.64,z,1.26,1.08,.29,'#594257',6);
  }
}
