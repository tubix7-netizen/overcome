// West wall. The two groups of three flank a star over the centre post.
// A gift always occupies the same bay, regardless of delivery order.
const brass='#edb85a',edge='#ffdd85',wood='#663722',shadow='#36212b',cream='#fff1c2';

function loaf(g){
  g.taper(0,.04,0,.17,.27,.065,'#54a69a',16);
  g.taper(0,.08,0,.27,.27,.022,edge,16);
  g.push();g.translate(0,.17,0);g.rotateY(.68);
  g.ball(0,0,0,.33,.126,.163,'#b65d28');
  for(let i=-2;i<=2;i++){
    const side=i%2?1:-1,scale=i*i===4?.82:1;
    g.push();g.translate(i*.115,.065,side*.031);g.rotateY(-side*.58);
    g.ball(0,0,0,.083*scale,.093*scale,.169*scale,side===1?'#ffa837':'#ffd06a');
    g.ball(.008,.086*scale,side*.02,.026,.008,.013,cream);g.pop();
  }
  g.pop();
}

function flask(g){
  const blue='#1f86d2';
  g.taper(0,.059,0,.14,.185,.093,brass,12);
  g.ball(0,.237,0,.212,.213,.212,blue);
  g.taper(0,.446,0,.117,.081,.121,'#44c0ee',12);
  g.taper(0,.502,0,.109,.116,.064,edge,12);
  g.taper(0,.579,0,.07,.083,.091,'#c88245',10);
  g.taper(0,.202,0,.211,.217,.043,brass,16);
  g.ball(-.092,.344,.145,.035,.068,.021,'#b3f9ff');
  g.ball(0,.205,.214,.049,.054,.031,edge);
}

function vine(g){
  g.taper(0,.08,0,.167,.113,.12,'#935737',12);
  g.beam(0,.108,0,0,.54,0,.034,'#825636');
  for(let row=0;row<3;row++)for(let j=0;j<=row;j++){
    const x=(j-row*.5)*.176;
    g.ball(x,.192+row*.149,.081,.102,.106,.106,(row+j)%2?'#a064d6':'#784ab5');
    g.ball(x-.023,.237+row*.149,.17,.024,.024,.012,'#dbaff8');
  }
  for(const side of [-1,1]){
    g.push();g.translate(.113*side,.618,0);g.rotateZ(side*.36);
    g.ball(0,0,0,.16,.055,.108,side===1?'#a9cc47':'#4c9e5d');g.pop();
  }
}

function bell(g){
  g.ball(0,.088,0,.076,.069,.076,'#cb7c2a');
  g.taper(0,.161,0,.248,.176,.128,brass,14);
  g.taper(0,.304,0,.178,.149,.185,'#d79031',14);
  g.ball(0,.397,0,.153,.134,.153,edge);
  g.taper(0,.124,0,.253,.253,.038,edge,14);
  g.taper(0,.31,0,.176,.164,.05,'#b52e38',14);
  g.ball(0,.552,0,.069,.053,.039,brass);
  g.ball(0,.548,.006,.036,.03,.04,shadow);
  for(const side of [-1,1]){
    g.push();g.translate(side*.078,.54,.06);g.rotateZ(side*.45);
    g.ball(0,0,0,.089,.044,.032,'#b52e38');g.pop();
  }
  g.ball(0,.54,.078,.043,.038,.032,edge);
}

function shell(g){
  g.taper(0,.065,0,.177,.118,.111,'#388e98',12);
  g.push();g.translate(0,.099,0);g.rotateX(-.51);
  // Fluted fan of nacre with a pearl nestled at its hinge.
  const tip=i=>{
    const a=(i-6)*.146,r=.49-.0027*(i-6)**2;
    return [Math.sin(a)*r,Math.cos(a)*r,i%2?.053:.009];
  };
  for(let i=0;i<12;i++)g.tri([[0,0,0],tip(i+1),tip(i)],i%2?'#ffbfad':'#fff4de');
  g.ball(0,.119,.075,.092,.092,.092,'#ecfafc');g.pop();
}

function quill(g){
  g.taper(-.057,.136,0,.176,.14,.222,'#284d76',8);
  g.taper(-.057,.247,0,.122,.122,.048,brass,10);
  g.push();g.translate(-.057,.23,0);g.rotateX(-.28);g.rotateZ(-.54);
  g.beam(0,0,.014,0,.533,.014,.01,edge);
  for(let i=0;i<6;i++)for(const side of [-1,1]){
    const y=.114+i*.063,w=(.127-.012*(2-i)**2)*side;
    const a=[0,y,0],b=[w,y+.081,0],c=[0,y+.138,0];
    const end=[side*(.106-.013*(1.6-i)**2),y+.13,0];
    if(side>0){g.tri([a,b,c],'#96cdd4');g.tri([c,b,end],'#b8e2e7')}
    else {g.tri([a,c,b],cream);g.tri([c,end,b],'#fffeea')}
  }
  g.pop();
}

function star(g){
  g.taper(0,.062,0,.183,.12,.112,brass,12);
  g.beam(0,.095,0,0,.427,0,.028,brass);
  g.push();g.translate(0,.427,0);g.rotateX(-.47);
  const tip=(i,scale)=>{
    const a=i*Math.PI/8,r=(i%2?.173:i%4?.294:.364)*scale;
    return [Math.sin(a)*r,Math.cos(a)*r,.022*scale];
  };
  for(let i=0;i<16;i++){
    const a=tip(i,1),b=tip(i+1,1),c=tip(i,.78),d=tip(i+1,.78);
    g.tri([a,c,b],brass);g.tri([c,d,b],brass);
    g.tri([[0,0,.12],d,c],i%2?'#ffb642':'#fff798');
  }
  g.ball(0,0,.123,.09,.09,.047,'#fffde2');g.pop();
}

const bays=Object.entries({loaf,flask,vine,star,bell,shell,quill});
const spacing=.914;
export function keepsakeShelf(claimed,paint){
  const gifts=Array.isArray(claimed)?new Set(claimed):new Set();
  const slots=bays.filter(([id])=>gifts.has(id));
  if(!slots.length)return null;
  const full=slots.length===bays.length;
  const lights=[{x:-3.99,y:2.53,z:2.04,radius:3.37},{x:-3.99,y:2.53,z:-2.04,radius:3.37}];
  if(gifts.has('star'))lights.push({x:-4.67,y:2.13,z:0,radius:full?4.5:2.2});
  function draw(g){
    g.push();g.translate(-4.684,1.796,0);
    g.box(-.095,-.068,0,.85,.135,6.48,paint.wood);
    g.box(.335,-.045,0,.027,.037,6.43,brass);
    g.box(-.432,.475,0,.111,.962,6.43,wood);
    g.box(-.37,.955,0,.22,.086,6.49,paint.wood);
    for(let i=-3;i<=3;i+=2){
      const z=i*spacing;
      g.box(-.396,-.28,z,.142,.544,.109,wood);
      g.beam(-.354,-.49,z,.21,-.104,z,.053,paint.wood);
    }
    bays.forEach(([id,item],i)=>{
      const z=(3-i)*spacing,filled=gifts.has(id);
      g.box(-.361,.468,z,.046,.832,.849,filled?'#213036':'#532e24');
      g.taper(0,.006,z,.304,.304,.022,filled?brass:shadow,12);
      g.taper(0,.02,z,.272,.272,.012,filled?paint.cloth:paint.wood,12);
      if(!filled)return;
      g.push();g.translate(0,.026,z);g.rotateY(.534);item(g);g.pop();
    });
    if(full){
      // A pair of scalloped brass chains marks the completed set.
      for(const side of [-1,1]){
        const chain=i=>[.34,-.097-.166*Math.sin(i*Math.PI/8),side*i*.387];
        g.ball(...chain(8),.039,.039,.039,brass);
        if(side===1)g.ball(...chain(0),.039,.039,.039,brass);
        for(let i=0;i<8;i++){
          g.beam(...chain(i),...chain(i+1),.018,brass);
          if(i%2===1)g.ball(...chain(i),.039,.061,.039,edge);
        }
      }
    }
    g.pop();
  }
  return {lights,draw};
}
