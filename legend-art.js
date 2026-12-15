import {covenantGear} from './covenant-gear.js';
import {voyageGear} from './voyage-gear.js';
// Each drawing is a self-contained image. Gradients belong to its SVG document
// and are safe to reuse on the same page, including the single-file edition.
const ink='#281a29',bronze='#734525',lit='#fff5c5',gold='url(#g)',steel='url(#s)',jewel='url(#j)',pearl='url(#p)';
const palettes={
  twinDawn:['592448','dc536f','ffaf9a','fff3da'],
  quakingSun:['63241e','d84119','ff9b22','fffaa5'],
  seaWing:['113456','087e98','48dcec','defcff'],
  almondBough:['183c39','347641','aee169','ffffe3'],
  violetOrbit:['302269','7137a4','ce7ffe','ffdefd'],
  wellCrown:['05353d','0e8882','51e3d6','e9fff4'],
  cedarMail:['122b2d','246457','73bea3','efffd4'],
  ribbonOath:['63122b','bb1e35','ff6952','ffdc9e'],
  mistSteps:['19274d','3658a6','80c8fd','e1ffff'],
  pearlWall:['151c39','303674','7584d3','bccbff']
};
for(const [id,{finish}] of Object.entries({...voyageGear,...covenantGear})){
  const [metal,trim,accent]=finish.map(code=>code.slice(1));
  palettes[id]=['16172c',metal,accent,trim];
}
function shades(colors){
  const gradient=(tag,id,colors,dir)=>'<'+tag+'Gradient id="'+id+'" '+dir+'>'+
    colors.map((c,i)=>'<stop offset="'+Math.round(100*i/(colors.length-1))+'%" stop-color="#'+c+'"/>').join('')+'</'+tag+'Gradient>';
  const linear=(id,colors)=>gradient('linear',id,colors,'x1=".12" y1="0" x2=".77" y2="1"');
  const [dark,mid,light,glint]=colors;
  return '<defs>'+linear('g',['985131','ffd576','fff2b5','cf8231','75401c','fdb849','ffebb1'])+
    linear('s',[dark,mid,light,glint,light,mid,dark])+
    gradient('radial','j',[glint,light,mid,dark],'cx=".36" cy=".33" r=".68"')+
    gradient('radial','p',['fffffe','ffe7eb','bad4ef','7872a2','feeab6'],'cx=".36" cy=".27" r=".75"')+'</defs>';
}
const group=(tr,s)=>'<g transform="'+tr+'">'+s+'</g>';
const at=(x,y,s,k=1)=>group('translate('+x+' '+y+') scale('+k+')',s);
const pair=s=>s+group('scale(-1 1)',s);
const path=(fill,d,stroke=ink,w=1.5)=>'<path fill="'+fill+'" d="'+d+'"'+(stroke?' stroke="'+stroke+'" stroke-width="'+w+'"':'')+'/>';
const fill=(c,d)=>path(c,d,null),line=(c,d,w=1.5)=>path('none',d,c,w);
const dot=(x,y,r,c,edge=ink,w=1.5)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="'+edge+'" stroke-width="'+w+'"/>';
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const wheel=(n,s)=>repeat(n,i=>group('rotate('+360*i/n+')',s));
const gleam=(x,y,k=1)=>at(x,y,fill('#fffbdf','M0-7Q.7-1 6 0Q.7 1 0 7Q-.7 1-6 0Q-.7-1 0-7'),k);
const drop=(x,y,r)=>at(x,y,path(jewel,'M0-10Q13 3 0 9Q-13 3 0-10Z',lit,1.2)+line('#fff','M-3 1L-1-4',1.4),r);
// Voyage seals share the same gold setting as the festival pieces.
const seals={
  tideBell:'M-8 5Q-5 2-5-4Q0-12 5-4Q5 2 8 5ZM-2 8H2',
  kilnTooth:'M-7-7Q7-10 7-4L1 9-1-1Z',
  starNet:'M0-10L2-3 10 0 2 3 0 10-2 3-10 0-2-3Z',
  oliveStaff:'M-6 7L6-7M-1 1Q-8 0-6-6Q-1-5-1 1M0 4Q5-2 8 2Q6 7 0 4',
  sundial:'M-5-8H5L-5 8H5ZM-9 0H-6M6 0H9',
  beacon:'M-4 8L-2-6H2L4 8ZM-8-2L-5-3M5-3L8-2',
  reefMail:'M0 9V-6M0 3Q-7 3-7-5M0-1Q6-1 6-7',
  compass:'M-6 7L-3-3 6-7 3 3ZM-2-2L2 2',
  cloudRunner:'M6-9L-6 0H0L-5 9 7-1H1Z',
  harbor:'M-8 1Q0 15 8 1ZM0 0V-8L7-2Z',
  foamBlade:'M-5 8Q-5-4 7-6Q1 1 8 1Q-2 1-5 8Z',
  anchor:'M0-8V8M-7 0Q-7 5 0 8Q7 5 7 0M-4-5H4',
  gull:'M-9-3Q-2-4 0 3Q2-4 9-3Q2 0 0 6Q-2 0-9-3Z',
  rainReed:'M0-9Q12 6 0 8Q-12 6 0-9Z',
  ebbScale:'M0 7V-7M-6-3H6M-9 2L-6-3-3 2ZM3 2L6-3 9 2Z',
  chartHood:'M-8 4L-4-4 4 4 8-5M-6-4H-2M2 4H6',
  sail:'M-7 3L2-8V3ZM5-3L8 3H5ZM-5 6H5',
  rope:'M-5 6Q4 4 5-6M0 8Q9 4 7-3M-7 3Q-9-4 0-8',
  embersoles:'M0 9Q-10 5-5-4L-2 1 2-9Q11 3 0 9Z',
  breakwater:'M-7-4L0-7 7-4V1L0 8-7 1ZM-4-1L0 3 4-1'
};
function sigil(id){
  const design=covenantGear[id];
  if(design){
    const n=2+(Number(id.match(/\d+$/)?.[0])||0)%7;
    return wheel(n,path(jewel,'M0-13L3-5 0-1-3-5Z',lit,.8))+dot(0,0,5,pearl,lit,.8);
  }
  if(Object.hasOwn(seals,id))return path(jewel,seals[id],lit,1.85);
  if(id==='twinDawn')return pair(at(4,0,path(jewel,'M0-10L4 0L0 10-4 0Z',lit,1.45)+gleam(0,-3,.6)));
  if(id==='quakingSun')return wheel(8,fill(lit,'M0-14L2-7H-2Z'))+dot(0,0,7,jewel,lit)+line(lit,'M2-7L-2 0H2L-2 7',1.7);
  if(id==='seaWing')return pair(path(jewel,'M1 7Q1-9 11-8L8-1 4 0 7 1Z',lit,1.4))+gleam(0,1);
  if(id==='almondBough')return wheel(5,path(pearl,'M0-1Q-9-10 0-12Q9-10 0-1Z',bronze,.76))+dot(0,0,4,gold,bronze,1);
  return dot(0,0,9,jewel,lit)+group('rotate(-31)',line(lit,'M-9-4C-27 8 29 4 8-4',1.6))+gleam(-2,-4,.8);
}
const center=(x,y,id,k=1)=>at(x,y,dot(0,0,14,gold)+dot(0,0,11.7,ink,lit,.65)+sigil(id),k);
const grip=path(jewel,'M-3 17H3V50H-3Z')+repeat(6,i=>line(gold,'M-3.7 '+(26+4*i)+'l7.4 2',2.8))+
  path(gold,'M0 44L7 51 0 60-7 51Z')+dot(0,51,3.7,jewel,lit,.7);
const turn=s=>at(50,50,group('rotate(42)',s));
function sword(id){
  return turn(grip+path(steel,'M0-61L8-37 7-2 11 12 4 22H-4L-11 12-7-2-8-37Z')+
    '<g opacity=".6">'+fill('#fff','M0-59V11L-6 0-7-36Z')+'</g>'+pair(line(lit,'M0-58L7-35 5 0',1.4)+
      path(gold,'M3 12L12-5 11 8 24 3 18 15 9 19 0 23Z')+line(lit,'M4 13L11 10 21 6',1.2))+
    line(bronze,'M0-42V16',2)+path(jewel,'M0-27L4-10 0 2-4-10Z',lit,1)+
    center(0,17,id,.89)+gleam(-6,-33,.87)+gleam(19,9,.84));
}
function greatsword(id){
  return turn(grip+path(steel,'M-5-56L16-41 13-28 9-25 15-22 13 12 0 23-15 13-15-27-11-33Z')+
    '<g opacity=".43">'+fill(lit,'M-5-55L-1-48 0 15-11 10-12-27Z')+'</g>'+line(lit,'M-13 11L-14-27-10-33-5-54 14-41',2)+
    path(ink,'M-4-43L9-20 4-17 7 9-7-16-3-18Z',lit,1)+fill('#fff6a8','M-3-32L4-18 1-16 4-1-3-16 0-18Z')+
    pair(path(gold,'M3 10L12 4 22 0 22 15 14 13 10 20 6 25H0Z')+path(jewel,'M11 10L19 5 16 10Z',bronze,1))+
    pair(repeat(3,i=>at(0,i*4,line(lit,'M9-14L11-16',1))))+
    center(0,16,id,1)+gleam(-11,-32)+gleam(20,5,.8));
}
function bow(id){
  const half=path(steel,'M-9 5C-29-20-7-36 10-40Q17-42 14-53Q32-40 9-32Q-4-27-1-16L2-9Z')+
    line(lit,'M-14-9C-20-34 21-39 17-47',1.9)+path(gold,'M-14-7L-25-23-13-18-15-30-4-23 0-9Z')+
    path(jewel,'M-13-12L-20-19-6-15-10-22-2-17-1-8Z',lit,1)+
    path(gold,'M5-32Q25-40 15-52Q29-39 8-30Z')+gleam(-16,-21,.8);
  return at(47,50,group('rotate(41)',line(lit,'M17-46V46',1.55)+half+group('scale(1 -1)',half)+
    line(bronze,'M-36 0H46',4.2)+line(lit,'M-36-1H46',1.4)+
    path(gold,'M-52 0L-30-10-36 0-30 10Z')+path(steel,'M30 0L43-8H53L45 0 53 8H43Z')+
    center(-7,0,id,.78)+gleam(-39,-2,.82)));
}
function wand(id){
  return turn(path(gold,'M-5-19Q2 4-5 36L0 59 4 38Q1 19 7-22Z')+line(lit,'M-3 43Q2 4-2-15',1.9)+
    line(ink,'M1 38L2 16',1.5)+drop(0,45,.51)+
    pair(path(gold,'M0-6Q-37-27-16-47Q-23-26-3-23L0-44Z')+
      path(steel,'M-4-11Q-24-8-27-3Q-28-24-4-18Z')+
      line(lit,'M-24-6L-14-15-4-15',1.1)+at(-14,-41,sigil(id),.68))+
    at(0,-50,sigil(id),.86)+center(0,-28,id,1.23)+gleam(23,-21,.9)+gleam(-16,-6));
}
function scales(id){
  const wing=line(lit,'M-30-13L-45 15H-15L-30-13V14',1.3)+dot(-30,4,8,jewel,lit)+
    path(steel,'M-46 12Q-30 17-14 12Q-19 27-30 28Q-41 27-46 12Z')+line(gold,'M-46 12Q-30 17-14 12',3)+
    path(gold,'M2-24Q-16-26-25-18Q-39-9-42-25Q-44-1-27-7Q-9-15-3-12Z')+dot(-30,-12,4,jewel,lit,1)+gleam(-33,2,.82);
  return at(50,50,path(gold,'M0-46L7-34 3-7 5 26 19 38 0 45-19 38-5 26-3-7-7-34Z')+
    line(lit,'M-2 29V-27',1.8)+repeat(3,i=>line(bronze,'M-4 '+(12+i*4)+'l8 1',1.5))+drop(0,-34,.62)+pair(wing)+center(0,-17,id,.9)+center(0,32,id,.67));
}
function crown(){
  return at(50,50,path(jewel,'M-43-9Q0-48 43-9L37 29Q0 51-37 29Z')+
    pair(path(steel,'M0 28Q-18 12-30 28L-37 39-40 11-45-32-31-16-22-25-7-8 0 4Z')+
      path(gold,'M0 22Q-14 8-32 19L-45-31Q-31 2-14 1L-21-22 0-1Z')+
      line(lit,'M-32 18L-38-10M-13 0L-19-16',1.6)+drop(-26,4,.75)+
      path(gold,'M0 27L-31 24-36 37-37 20Q-20 12 0 22Z'))+
    path(gold,'M0-46Q-9-28-17-7L0 41 17-7Q9-28 0-46Z')+drop(0,-9,2.05)+
    gleam(-7,-12,1.21)+dot(0,22,4,pearl,bronze,1)+gleam(-37,-9,.92));
}
function mail(){
  const plate=path(steel,'M0-18L-30-34-20 19-23 34-10 37 0 43Z')+
    repeat(4,i=>at(0,i*9,path(steel,'M0-4L-24-16-20-2 0 11Z',bronze,1)+line(gold,'M-23-14L0-3',2.1)))+
    path(gold,'M0-29L-17-39-31-28-9 5 0 10Z')+path(steel,'M0-23L-18-32-23-27-5 1 0 1Z')+
    repeat(3,i=>at(0,-i*7,path(steel,'M-46 8L-41-9-26-19-18-6-26-1-28 5Z')+line(gold,'M-45 6L-28 3-24-4-18-6',2.7)))+
    dot(-35,-16,3.5,gold);
  return at(50,50,path(ink,'M-19-43Q0-33 19-43V-5H-19Z',gold,3)+pair(plate)+
    path(gold,'M0-27L13-7 0 13-13-7Z')+path('#ce661c','M0-20L8-7 0 7-8-7Z',lit,1.55)+
    fill('#ffce66','M0-18V5L-7-7Z')+gleam(-3,-10)+gleam(32,-24));
}
function belt(){
  const knot=path(jewel,'M-12-4Q-37 2-36 39L-27 32-19 40Q-20 11-6 10Z')+
    line(lit,'M-32 32Q-28 0-9 1',1.2)+line(gold,'M-35 23L-26 20-19 25',3.3)+
    path(steel,'M-2-2C-35-36-34 23-4 2L-9 10C-53 21-36-38-7-14Z')+
    line(lit,'M-28 1C-35-17-17-22-7-7',1.4);
  return at(50,49,path(jewel,'M-43-14C-41-42 41-42 43-14L41 7H-42Z',gold,3)+
    path(steel,'M-45-16Q-38 1 0-6Q38 1 45-16L44 8Q0 29-44 8Z')+
    pair(path(gold,'M-45-17L-38-11-33 16-45 9Z')+line(lit,'M-44-13L-41 7',1.4))+
    pair(knot)+pair(line(gold,'M-10-8Q-21-23-25-10Q-29 0-12 1',1.45)+line(lit,'M-16-11Q-26-8-21-4',1.2))+dot(0,2,14,gold)+drop(0,2,1.12)+gleam(-6,-1));
}
function boots(){
  const one=path(steel,'M-9-24Q2-16 19-25L15 4 20 23 6 26-24 27Q-36 25-29 15L-10 3Z')+
    path(gold,'M-30 20Q-16 24 18 17L19 26-24 29Q-31 28-30 20Z')+path(jewel,'M-29 14L-17 7-10 19Q-26 25-29 14Z',lit)+
    path(gold,'M-15-30Q0-19 20-30L19-20-7-9Z')+line(lit,'M-10-23L5-19',1.6)+
    repeat(3,i=>at(0,i*7,line(gold,'M-8-13L8-7',3.7)+line(lit,'M-7-14L7-8',1.3)))+
    repeat(3,i=>group('rotate('+(-14*i)+' 10 2)',path(pearl,'M8 5Q6-4 37-20Q36-8 12 7Z',bronze,1)))+
    line(bronze,'M8 5L31-14M8 5L26-18',1.1)+dot(8,3,7,gold)+dot(8,3,4,jewel,lit,1.1)+gleam(7,0,.86);
  return at(29,43,one,.82)+at(59,63,one,1.02);
}
function shield(){
  return at(50,50,path(gold,'M0-47L40-31 37 4Q33 32 0 47Q-33 32-37 4L-40-31Z')+
    path(jewel,'M0-41L35-26 31 3Q26 29 0 40Q-26 29-31 3L-35-26Z')+
    pair(path(steel,'M-31-22L-24 8 0 34 0-37Z',lit,1.2)+path(gold,'M-35-29L-16-10-34 3-21 3-27 18 1-4Z')+
      line(lit,'M-36-29L-30 9-19 23',1.3)+dot(-28,-24,3.8,pearl))+
    wheel(4,path(gold,'M0-32L7-13 0-3-7-13Z')+line(lit,'M0-29L0-18',1.5))+pair(repeat(3,i=>dot(-21+i*6,15+i*6,1.8,pearl,bronze,.9)))+dot(0,0,18,gold)+dot(0,0,15,pearl,bronze)+
    gleam(-5,-5,1.37)+gleam(24,-30));
}
const shapes={sword,greatsword,bow,wand,scales,helm:crown,armor:mail,belt,boots,shield};
const cache=new Map();
export function legendArt(id,shape){
  if(!Object.hasOwn(palettes,id)||!Object.hasOwn(shapes,shape))return null;
  const key=id+'/'+shape;
  if(!cache.has(key)){
    const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" stroke-linecap="round" stroke-linejoin="round">'+
      shades(palettes[id])+shapes[shape](id)+
      ((Object.hasOwn(seals,id)||Object.hasOwn(covenantGear,id))&&shape!=='sword'&&shape!=='greatsword'&&shape!=='bow'&&shape!=='wand'&&shape!=='scales'?center(shape==='boots'?68:50,shape==='helm'?52:50,id,shape==='boots'?.73:1):'')+'</svg>';
    cache.set(key,'url("data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)+'")');
  }
  const badge=document.createElement('span');
  badge.className='reward-icon painted-icon';badge.setAttribute('aria-hidden','true');
  badge.dataset.artCollection='lantern-legends';badge.dataset.artKey=key;
  badge.style.backgroundImage=cache.get(key);
  badge.style.backgroundSize='contain';
  return badge;
}
