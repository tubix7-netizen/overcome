// Small illuminated relics. Each design lives on the same 128-unit grid, so
// the amber, sea-glass and amethyst lamps can share a place in the HUD.
const lamps={
  echo:{light:'#ffec99',glow:'#ff851e',core:'#de3220',dark:'#6f1329',draw:sun},
  tide:{light:'#befffa',glow:'#20ffe0',core:'#0db8da',dark:'#123b79',draw:sea},
  star:{light:'#fff0ff',glow:'#ef72ff',core:'#9350ff',dark:'#331579',draw:sky}
};
const ink='#1a1024',honey='#f8b948',glint='#fff7bc',white='#ffffed';
const brass=['#7f3623','#eda343','#fff1a1','#c67d37','#784025','#4d2325','#bd6533','#fee093','#9f5026'];
const pewter=['#16405e','#76babd','#efffe4','#93d9d6','#295d7a','#143057','#5ec6b9','#c8f7d3','#447d97'];
const disk=(x,y,r)=>'M'+(x-r)+' '+y+'a'+r+' '+r+' 0 1 0 '+2*r+' 0a'+r+' '+r+' 0 1 0 '+(-2*r)+' 0';

function atelier(c,p){
  const path=(d,fill,edge,w=1)=>{
    const shape=new Path2D(d);
    if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke(shape)}
    if(fill){c.fillStyle=fill;c.fill(shape)}
  };
  const line=(d,edge,w)=>path(d,null,edge,w);
  const ramp=(gradient,inks)=>{
    inks.forEach((color,i)=>gradient.addColorStop(i/(inks.length-1),color));
    return gradient;
  };
  const shine=(x,y,u,v,inks=brass)=>ramp(c.createLinearGradient(x,y,u,v),inks);
  const glow=(x,y,r,inks)=>ramp(c.createRadialGradient(x,y,0,x,y,r),inks);
  const aura=(x,y,r,color,alpha='85')=>path(disk(x,y,r),glow(x,y,r,[color+alpha,color+'00']));
  const pair=fn=>{
    fn();c.save();c.translate(128,0);c.scale(-1,1);fn();c.restore();
  };
  const star=(x,y,r,tint=p.light)=>{
    aura(x,y,r*1.6,p.glow);
    c.save();c.translate(x,y);c.scale(r,r);
    path('M0-1 .13-.16 .84 0 .13.16 0 1-.13.16-.84 0-.13-.16Z',tint);
    c.restore();c.fillStyle=white;c.fillRect(x-1,y-1,2,2);
  };
  const jewel=(x,y,r)=>{
    c.save();c.translate(x,y);c.scale(r,r);
    path('M0-1.32 .85 0 0 1.32-.85 0Z',shine(0,-1,0,1,[p.core,p.dark,p.glow]),glint,.3);
    path('M0-1.14 0 0-.72 0Z',p.light);
    path('M.72 0 0 0 0 1.14Z',p.glow);
    c.restore();
  };
  const ring=(x,y,r,w)=>{
    line(disk(x,y,r),ink,w+2);
    line(disk(x,y,r),shine(x-r,y-r,x+r,y+r),w);
    line(disk(x,y,r-w/2),'#ffd682',.9);
  };
  const rim=(d,width=3,metal=brass)=>{
    line(d,ink,width+2);line(d,shine(38,18,70,85,metal),width);
  };
  return {c,p,path,line,glow,shine,pair,star,jewel,aura,ring,rim};
}

function nimbus({c,p,path,line,aura,star}){
  aura(64,64,64,p.core,'bd');aura(64,64,48,p.glow,'72');
  line(disk(64,64,52),p.glow+'55',.8);
  line(disk(64,64,46),p.light+'53',.7);
  c.save();c.translate(64,64);
  for(let i=0;i<40;i++){
    c.rotate(Math.PI/20);
    if(i%5===4)path('M0 37 2 49 0 61-2 49Z',p.glow+'73');
    else line(i%2?'M0 47V55':'M0 49V52',p.light+'8c',1);
  }
  c.restore();
  for(const [x,y,r] of [[15,36,4],[91,15,3],[118,77,4],[28,100,3],[39,113,2],[102,105,4]])star(x,y,r);
  for(const [x,y] of [[24,29],[27,18],[87,8],[102,25],[108,98],[8,67],[113,90],[119,51],[23,86],[13,89],[97,111]]){
    c.fillStyle=p.light;c.fillRect(x,y,1.5,1.5);
  }
}

// A red sun in a phoenix brazier. The hammered wings overlap the ruby lampshade.
function sun({c,p,path,line,glow,shine,pair,star,jewel,aura,ring,rim}){
  c.save();c.translate(64,62);
  for(let i=0;i<16;i++){
    c.rotate(Math.PI/8);
    path('M-6-29 0-52 6-29Z','#c64d21',ink,2);
    path('M-6-29 0-52 0-31Z',shine(0,-51,0,-29,[glint,honey,'#be3923']));
  }
  c.restore();
  ring(64,62,36,4);
  ring(64,16,10,4);
  const glass='M64 27Q95 27 95 65Q94 89 64 96Q34 89 33 65Q33 27 64 27Z';
  path(glass,glow(64,61,35,[white,'#ffdc35','#ff8221','#cc2712','#64142e']),ink,4);
  line('M38 70Q32 48 48 36M87 43Q94 57 90 67','#ff9641',2);
  line('M42 44 38 53M39 46 37 51','#ffebae',2);
  path('M53 85Q33 75 46 55L48 65C48 52 65 49 61 36Q74 42 72 58L80 49Q84 56 81 62L87 59Q91 80 67 87Z','#ffba19');
  path('M57 82Q42 76 50 63L53 69C52 55 69 54 65 42Q75 55 67 67Q76 63 78 56Q90 74 69 83Z','#fff551');
  path('M64 82C56 80 52 72 60 62Q59 69 63 68L70 55Q69 68 73 69L78 65Q78 81 64 82Z',white);
  aura(64,66,35,'#ffef5e','88');
  pair(()=>{
    path('M64 87Q34 86 18 44L20 62 14 56Q15 81 41 92L26 90Q37 103 64 101Z',shine(18,56,43,100),ink,3);
    path('M19 48Q31 81 56 89Q26 85 19 48Z',glint);
    path('M16 60Q29 83 44 89Q22 83 16 60Z','#9e3c16');
    path('M17 63Q19 81 47 91Q22 85 17 63Z',honey);
    line('M30 93Q41 97 58 97','#fff49a',1.7);
    rim('M52 30Q18 57 55 90',3);
    line('M49 34Q30 54 43 74',glint);
  });
  path('M64 13 71 22 84 28 92 28 86 37 64 32 42 37 36 28 44 28 57 22Z',shine(39,26,90,30),ink,3);
  line('M38 29 48 30 64 25 80 30 90 29',glint,2);
  jewel(64,29,6);
  path('M46 96Q64 101 82 96L79 105 88 112 64 117 40 112 49 105Z',shine(41,108,87,108),ink,3);
  line('M44 111Q64 106 84 111',ink,2);
  line('M43 112Q64 108 85 112',glint,2);
  path('M40 86 55 88 64 81 73 88 88 86 81 97 64 105 47 97Z',shine(40,87,88,98),ink,3);
  line('M43 88 55 91 64 84 73 91 85 88',glint,2);
  jewel(64,94,7);
  star(43,29,7);star(89,75,7);star(25,77,3);star(77,112,4);
}

// A cut crystal drop hanging from the crest of two silver waves.
function sea({p,path,line,glow,shine,pair,star,jewel,aura,ring,rim}){
  ring(64,14,9,3);
  pair(()=>{
    rim('M64 19Q39 27 28 49Q16 73 42 91',4,pewter);
    path('M60 22 53 13 52 24 36 19 45 31 41 41 58 30 64 34 64 21Z',shine(37,18,67,38,pewter),ink,2);
    line('M39 21 50 29 57 27 64 31',glint,2);
  });
  jewel(64,24,7);
  const drop='M64 31 86 54 90 71 79 91 64 98 49 91 38 71 42 54Z';
  path(drop,glow(64,55,39,[white,p.glow,'#009ecc','#194d92']),ink,5);
  line(drop,p.light,2);
  path('M64 32 61 48 42 54Z','#8afff4');
  path('M64 33 70 50 85 54Z','#0c7fab');
  path('M64 33 74 52 67 70 55 51Z','#e1fffb');
  path('M42 55 55 51 48 74Z','#45eede');
  path('M39 70 42 54 50 72 64 96Z','#106499');
  path('M55 52 49 72 66 89 72 70Z','#02d3e2');
  path('M74 52 85 55 79 73 66 89Z','#03f6db');
  path('M65 92 85 56 89 71 76 87Z','#1767b4');
  line('M64 34 55 51 48 73 66 92 79 73 85 55 74 52 65 34M42 55 55 51 74 52M48 73 79 73','#e8ffef9a',1);
  aura(64,64,32,'#06fff3','af');
  path('M64 46 68 61 79 64 68 67 64 82 60 67 49 64 60 61Z',white);
  pair(()=>{
    path('M64 91Q28 87 22 56L13 64Q12 55 18 49C26 39 39 49 32 56L27 54Q32 72 45 74L38 62Q44 67 49 66L58 81 64 84 64 103Q44 100 30 89L19 75 30 78Z',shine(32,43,37,103,[white,p.glow,'#0793c2','#123a82','#071738']),ink,3);
    path('M12 65C9 51 22 35 32 47L37 45 33 51 37 51 31 59 27 53 28 49Q21 48 12 65Z',p.light);
    path('M15 58Q23 43 31 49L27 49 29 51 24 50 22 53 21 52Z','#30babb');
    path(disk(32,41,1.45)+disk(28,38,1)+disk(19,44,1.1),white);
    line('M21 56Q29 82 51 86L46 78 60 89',p.glow,2);
    line('M22 76Q35 92 55 93',p.light,2);
    path('M64 100Q27 100 16 70Q18 97 50 105L64 110Z',shine(14,69,62,111,pewter),ink,2);
    line('M19 79Q28 98 56 100',glint,2);
  });
  path('M36 88Q54 98 64 84Q74 98 92 88L79 104 73 106 81 113 64 118 47 113 55 106 49 104Z',shine(39,98,85,104),ink,3);
  line('M41 92Q52 99 64 87Q76 99 87 92M50 112 64 109 78 112',glint,2);
  jewel(64,99,7);
  star(51,47,7);star(102,65,6);star(36,96,5);
}

// The evening star in a brass armillary sphere, cut across by a comet.
function sky({p,path,line,glow,shine,pair,star,jewel,aura,ring,rim}){
  ring(64,15,9,4);
  ring(64,61,39,4);
  pair(()=>{
    line('M34 30 32 57M25 44 23 82M37 89 37 102',honey,1.5);
    jewel(23,83,3.7);jewel(37,102,2.8);
  });
  const glass=disk(64,61,33);
  path(glass,glow(64,61,33,['#ffddff','#cd68fa','#7732d3','#432791','#1c1247']),ink,4);
  line(glass,'#b587ff',2);
  line('M35 53Q41 35 57 33M79 88Q92 79 94 64','#f6b1ff',2);
  path('M34 60 44 47 49 55 45 67 37 71Z','#d496ff61');
  path('M83 37 93 59 84 65 78 45Z','#6e4cf8');
  path('M64 30 69 49 84 41 76 55 93 60 76 66 84 81 69 72 64 92 59 72 44 81 52 66 35 60 52 55 44 41 59 49Z',shine(49,40,80,84,['#fff6ce','#ffacf7','#c046e8','#ffcf7f']),'#6b2095',2);
  path('M64 29 70 55 90 60 70 66 64 92 58 66 38 60 58 55Z',white);
  path('M64 37 64 60 59 55Z M84 60 64 60 69 56Z M64 85 64 60 69 65Z M44 60 64 60 59 65Z','#ffcb6e');
  aura(64,60,27,'#fffde8','f8');
  path('M46 24 56 22 64 12 72 22 82 24 73 30 64 37 55 30Z',shine(45,25,84,25),ink,3);
  jewel(64,25,6);
  path('M39 86 56 93 64 86 72 93 89 86 79 101 69 105 64 120 59 105 49 101Z',shine(40,86,84,107),ink,3);
  line('M44 90 56 96 64 90 72 96 84 90',glint,1.7);
  jewel(64,101,6);
  const orbit='M31 62C-23 138 148 39 100 38';
  line(orbit,ink,7);
  line(orbit,shine(14,79,112,38),4.6);
  line(orbit,glint,1.3);
  path('M20 90Q65 99 115 40Q68 104 20 90Z','#ff88ff');
  path(disk(27,86,1.6)+disk(97,64,1)+disk(95,68,1.4),p.light);
  star(104,44,13,white);star(39,41,6);star(75,85,4);star(14,75,4);
}

const originals=new Map();
export function lampArt(id){
  const p=Object.hasOwn(lamps,id)?lamps[id]:lamps.echo;
  const canvas=document.createElement('canvas');
  canvas.className='lamp-art';
  canvas.setAttribute('aria-hidden','true');
  canvas.width=canvas.height=112;
  const c=canvas.getContext('2d');
  if(!c)return canvas;
  if(originals.has(p)){c.drawImage(originals.get(p),0,0);return canvas}
  // Keep only the detached original in the cache. Callers may append to
  // short-lived selection panels or resize the returned canvas.
  const source=canvas.cloneNode(),brush=source.getContext('2d');
  if(!brush)return canvas;
  brush.scale(source.width/128,source.height/128);
  brush.lineJoin='round';brush.lineCap='round';
  const tools=atelier(brush,p);
  nimbus(tools);p.draw(tools);
  originals.set(p,source);
  c.drawImage(source,0,0);
  return canvas;
}
