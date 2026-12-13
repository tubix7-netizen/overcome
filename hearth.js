// Home decor belongs to the pilgrim's save slot, never to the current run.
import {CHURCH_IDS,CAMPAIGN} from './campaign.js?v=krv1961';
import {keepsakeShelf} from './keepsake-display.js';
import {clayJar,waterAmphora} from './visual-meshes.js';

export const textiles=[
  {id:'cedar',name:'석류와 삼나무',cloth:'#963d38',trim:'#e19251',glaze:'#3b787a',wood:'#88472b'},
  {id:'sea',name:'갈릴리의 아침',cloth:'#226878',trim:'#83c4bc',glaze:'#b85c37',wood:'#824d36'},
  {id:'vine',name:'포도원의 저녁',cloth:'#594475',trim:'#cc91a0',glaze:'#597249',wood:'#603f34'}
];
export const furnishings=[
  {id:'garden',name:'올리브 화분'},{id:'scrolls',name:'두루마리 서가'},{id:'table',name:'빵과 열매'}
];
export function homeRecord(s){
  const saved=s.homeDecor;
  const lit=new Set([...(Array.isArray(saved?.lit)?saved.lit:[]),...(s.run?.clearedChurches||[])]);
  return {fabric:textiles.find(v=>v.id===saved?.fabric)?.id||'cedar',
    display:furnishings.find(v=>v.id===saved?.display)?.id||'garden',lit:CHURCH_IDS.filter(id=>lit.has(id))};
}
export function furnish(s,key,id){
  if(!(key==='fabric'?textiles:key==='display'?furnishings:[]).some(entry=>entry.id===id))return false;
  s.homeDecor={...homeRecord(s),[key]:id};
  return true;
}
export function homeMemories(root,s){
  const {lit}=homeRecord(s);
  const row=document.createElement('div');row.className='hearth-lamps';
  for(const id of CHURCH_IDS){
    const cell=document.createElement('div'),flame=document.createElement('i');
    cell.dataset.lit=String(lit.includes(id));
    cell.append(flame,CAMPAIGN[id].name.replace(' 교회',''));
    cell.setAttribute('aria-label',CAMPAIGN[id].name+(lit.includes(id)?' · 점등':' · 미점등'));
    row.append(cell);
  }
  root.append(row);
}
export function homeEditor(root,s,apply){
  const selected=homeRecord(s);
  for(const [key,label,items] of [['fabric','직물과 도자기',textiles],['display','탁자 장식',furnishings]]){
    const row=document.createElement('fieldset'),legend=document.createElement('legend');
    row.className='hearth-picker';legend.textContent=label;row.append(legend);
    for(const v of items){
      const b=document.createElement('button');b.type='button';b.className='secondary';
      b.setAttribute('aria-pressed',String(selected[key]===v.id));
      if(v.cloth){
        const sample=document.createElement('i');
        sample.style.background='linear-gradient(125deg,'+v.glaze+' 0 29%,'+v.trim+' 30% 39%,'+v.cloth+' 40% 71%,'+v.trim+' 72% 79%,'+v.wood+' 80%)';
        b.append(sample);
      }
      b.append(v.name);
      b.onclick=()=>{
        if(selected[key]===v.id)return;
        if(!apply(key,v.id))return;
        selected[key]=v.id;
        for(const peer of row.querySelectorAll('button'))peer.setAttribute('aria-pressed',String(peer===b));
      };
      row.append(b);
    }
    root.append(row);
  }
}
const oak='#643923',dark='#382937',brass='#daa956',cream='#f2d6a5',stone='#c79568';
const actions={
  home:'들어가기',homeRest:'푹 쉬기',homeDecor:'꾸미기',homeLights:'기록 보기',homeExit:'나가기'
};
export function homeAction(type){return Object.hasOwn(actions,type)?actions[type]:null}

export function makeHome(s){
  const setting=homeRecord(s),p=textiles.find(v=>v.id===setting.fabric);
  const objects=[
    {type:'homeRest',label:'침대',x:-2.73,z:-.64,signHeight:1.35},
    {type:'homeLights',label:'기억의 등잔',x:.27,z:-2.35,signHeight:1.88},
    {type:'homeDecor',label:'직물대',x:3.62,z:.02,signHeight:1.45},
    {type:'homeExit',label:'마을로',x:0,z:3.25,signHeight:1.1}
  ];
  const bounds={halfX:5.3,halfZ:3.95},spawn={x:.16,z:1.54};
  const lights=[{x:3.35,z:-3.24,y:.54,radius:4.9},{x:-2.78,z:-3.16,y:1.10,radius:3.1},
    {x:4.57,z:1.54,y:1.27,radius:2.8}];
  const shelf=keepsakeShelf(s.postbag?.claimed,p);
  if(shelf)lights.push(...shelf.lights);
  const sites=CHURCH_IDS.map((id,i)=>({id,x:(i-3)*.48+.21,z:-3.35,lit:setting.lit.includes(id)}));
  const solids=[[-4.17,-1.81,1.88,3.32],[-2.75,-3.28,.81,1.04],[.21,-3.46,3.96,.82],
    [3.42,-3.28,2.68,1.35],[4.78,-.68,.96,2.37],[4.60,1.54,.78,.81],
    [-4.22,2.27,1.96,1.45],[-4.76,.55,.60,.60],[2.92,3.13,1.64,.85]];
  function canWalk(x,z,r=.35){
    if(Math.abs(x)+r>5.13||Math.abs(z)+r>3.84)return false;
    return !solids.some(([a,b,w,d])=>Math.max(0,Math.abs(x-a)-w/2)**2+Math.max(0,Math.abs(z-b)-d/2)**2<=r*r);
  }
  function draw(g){
    const box=(...args)=>g.box(...args);
    const at=(x,y,z,a,draw)=>{g.push();g.translate(x,y,z);g.rotateY(a);draw();g.pop()};
    function vessel(x,y,z,sz,col,shape=clayJar){
      at(x,y,z,0,()=>{g.scale(sz,sz,sz);g.mesh(shape.positions,shape.normals,shape.indices,col,'stone')});
    }
    function leaves(x,y,z,scale){
      vessel(x,y,z,.82*scale,p.glaze);
      for(let i=0;i<10;i++){
        const a=i*2.40,dx=.24*Math.sin(a)*scale,dz=.24*Math.cos(a)*scale,h=(.8+(i%4)*.19)*scale;
        g.beam(x,y+.27*scale,z,x+dx,y+h,z+dz,.014*scale,'#705035');
        at(x+dx,y+h,z+dz,a,()=>{g.rotateX(.72);g.ball(0,0,0,.11*scale,.082*scale,.28*scale,['#547442','#849755','#43705b'][i%3])});
      }
    }
    function table(x,z,w,d,h){
      box(x,h,z,w,.12,d,p.wood);box(x,h-.105,z,w-.07,.095,d-.08,oak);
      for(const a of [-1,1])for(const b of [-1,1])box(x+a*(w/2-.12),h*.5,z+b*(d/2-.12),.12,h,.12,oak);
      box(x,h-.115,z+d/2-.03,w-.16,.024,.026,brass);
    }
    // Framed plank floor and a hand-woven central medallion.
    box(0,-.235,0,10.8,.38,8.05,oak);
    for(let i=0;i<20;i++){
      const z=(i-9.5)*.398,seam=(i%3-1)*2.95;
      for(const [a,b] of [[-5.34,seam],[seam,5.34]])box((a+b)/2,-.049,z,b-a-.015,.089,.388,['#b4784d','#b57c51','#ae7047','#bd8354'][(i+(a> -5?1:0))%4]);
    }
    for(const side of [-1,1]){
      box(5.29*side,.036,0,.16,.22,8.10,oak);
      box(0,.04,3.95*side,10.69,.20,.13,oak);
      box(0,.145,3.95*side,10.53,.02,.085,brass);
    }
    for(const [y,w,d,col] of [[.005,4.96,3.59,dark],[.013,4.88,3.51,p.trim],[.021,4.70,3.35,p.cloth],
      [.026,4.36,3.01,brass],[.031,4.26,2.92,p.cloth]])box(0,y,.17,w,.01,d,col);
    for(let i=-8;i<=8;i++)for(const sign of [-1,1])box(sign*2.52,.013,.17+i*.19,.17,.022,.058,cream);
    for(let i=-2;i<=2;i++){
      at(i*.83,.042,.17,Math.PI/4,()=>{for(const [j,w,col] of [[0,.53,p.trim],[1,.42,dark],[2,.286,brass],[3,.164,p.cloth]])
        box(0,j*.005,0,w,.006,w,col)});
      for(const side of [-1,1])at(i*.83,.044,.17+side*.95,Math.PI/4,()=>box(0,0,0,.22,.009,.22,p.trim));
    }
    // Two cutaway walls. The front rail stays below the player.
    box(0,1.52,-3.98,10.74,3.04,.22,'#d5ac7e');
    box(-5.32,1.49,0,.21,2.98,7.88,'#c99570');
    for(const y of [.26,2.87,3.07]){
      box(0,y,-3.84,10.82,.136,.22,oak);box(-5.18,y,0,.22,.136,8,oak);
    }
    for(const x of [-5.14,-2.28,2.26,5.16])box(x,1.57,-3.76,.18,3.08,.24,p.wood);
    for(const z of [-.12,3.68])box(-5.18,1.55,z,.22,3.12,.20,oak);
    for(const x of [-3.8,.2]){
      const width=x<0?1.53:2.60;
      box(x,1.97,-3.752,width+.24,1.58,.11,oak);
      for(let i=0;i<5;i++)box(x,2.52-i*.275,-3.675,width,.28,.05,['#497891','#71a2ac','#9ccac5','#edcd95','#738558'][i]);
      g.ball(x+.18,2.26,-3.62,.184,.184,.038,'#ffe9a8');
      for(const sx of [-.34,0,.34])box(x+sx*width,1.97,-3.57,.047,1.44,.07,oak);
      box(x,1.9,-3.56,width,.052,.08,oak);
      for(const side of [-1,1]){
        const cx=x+side*(width*.48);
        for(let i=0;i<4;i++)box(cx+i*.054,1.99,-3.45+(.036*(i%2)),.074,1.7-i*.042,.08,i%2?p.cloth:p.trim);
        box(cx+.08,1.88,-3.36,.275,.056,.072,brass);
      }
    }
    shelf?.draw(g);
    // Quilted bed, cushion, side lamp.
    table(-4.17,-1.80,1.84,3.14,.39);
    box(-4.17,.61,-1.80,1.73,.35,3.06,cream);
    box(-4.17,.796,-1.32,1.79,.09,1.93,p.cloth);
    for(const z of [-2.21,-.77,-.61])box(-4.17,.851,z,1.79,.02,.085,p.trim);
    for(const x of [-4.62,-3.82])g.ball(x,.855,-2.86,.382,.141,.31,'#fff0d0');
    table(-2.78,-3.17,.74,.68,.78);g.taper(-2.78,.96,-3.16,.11,.164,.26,brass,12);
    // The shelf lights accumulate across runs in this slot.
    table(.21,-3.37,3.89,.80,.76);
    for(const {x,z,lit} of sites){
      g.taper(x,.89,z,.144,.071,.16,lit?brass:oak,10);
      g.taper(x,1.045,z,.075,.175,.16,lit?brass:'#87634e',12);
      if(lit)g.ball(x,1.12,z,.14,.035,.14,'#ffbc60');
    }
    // Mantel, stacked stone surround, logs and a simmering pot.
    box(3.44,1.59,-3.61,1.66,3.18,.45,'#96654e');
    box(3.44,.65,-3.31,1.75,1.33,.49,dark);
    for(let i=0;i<5;i++)for(const side of [-1,1])box(3.44+side*.9,.14+i*.27,-3.31,.37,.255,.77,i%2?stone:'#aa7557');
    box(3.44,1.43,-3.28,2.34,.20,.95,oak);box(3.44,.097,-3.21,2.24,.19,1.16,stone);
    for(let i=0;i<4;i++)at(3.4,.29+i*.069,-3.12,.35*(i%2?1:-1),()=>box(0,0,0,1.14,.139,.165,'#683328'));
    vessel(2.77,1.55,-3.25,.6,p.glaze);vessel(3.98,1.55,-3.21,.55,'#bd693e',waterAmphora);
    // Dye table and rolled cloth.
    table(4.80,-.69,.93,2.31,.74);
    for(const [i,c] of [p.cloth,cream,p.glaze,p.trim,p.wood].entries()){
      at(4.75,.934,-1.48+.326*i,0,()=>{g.rotateZ(Math.PI*.5);g.taper(0,0,0,.139,.139,.85,c,16);g.taper(0,.436,0,.075,.075,.029,oak,14)});
    }
    box(4.62,.6,1.55,.16,1.2,.16,oak);g.taper(4.62,1.21,1.55,.11,.225,.14,brass,12);
    table(-4.22,2.27,1.89,1.28,.69);
    if(setting.display==='garden'){
      leaves(-4.25,.765,2.31,1.09);vessel(-3.67,.765,2.70,.46,cream);
    }else if(setting.display==='scrolls'){
      for(let i=0;i<3;i++)for(let j=0;j<4-i;j++)
        at(-4.64+j*.29+i*.14,.91+i*.217,2.29,.033*i,()=>{g.rotateX(1.57);g.taper(0,0,0,.137,.137,.92,cream,12);g.taper(0,0,0,.145,.145,.12,p.cloth,12)});
    }else{
      g.taper(-4.02,.862,2.44,.272,.405,.178,p.glaze,16);
      for(let i=0;i<7;i++)g.ball(-4.02+.20*Math.sin(i*2),1+i*.018,2.44+.21*Math.cos(i*2),.132,.128,.124,i%2?'#bf4933':'#dc9c37');
      g.ball(-4.72,.912,2.18,.34,.149,.43,'#dc9652');
    }
    leaves(-4.76,.03,.55,.90);
    box(2.96,.34,3.16,1.58,.68,.78,p.wood);box(2.96,.73,3.16,1.66,.14,.85,oak);
    for(const x of [2.46,3.46])box(x,.46,3.16,.084,.73,.90,brass);
    box(0,.017,3.41,1.98,.045,.83,p.cloth);
    for(const s of [-1,1])g.beam(s*.27,.065,3.33,0,.066,3.57,.038,cream);
  }
  function drawDynamic(g,t,locked,elapsed,reduced){
    const time=reduced?0:t;
    for(const {x,z,lit} of sites)if(lit){
      const f=.11+Math.sin(time*4+x)*.017;
      g.ball(x,1.21,z,.072,f,.072,'#ff9e33');g.ball(x,1.20,z+.02,.05,f*.84,.054,'#fffbc5');
    }
    for(let i=0;i<7;i++){
      const h=.17+.128*(1+Math.sin(time*5.5+i*1.3)),x=2.94+.166*i;
      g.ball(x,.445+h*.37,-3.10+.09*(i%2),.108,h,.105,i%2?'#fb7837':'#ec511e');
      g.ball(x,.498,-3.04,.079,h*.62,.082,'#ffe285');
    }
  }
  return {kind:'village',interior:'home',church:'village',id:'home',bounds,spawn,lights,objects,doors:[],folk:[],hazards:[],
    props:[],surfaces:[],enemySpawns:[],waterBasins:[],dyeVats:[],brokenProps:[],canWalk,isPit:()=>false,
    isReachable:canWalk,draw,drawDynamic};
}
