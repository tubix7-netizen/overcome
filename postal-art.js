// Closed set of foreground illustrations. No paint-server IDs, so a gift can
// appear in the letter, the ledger and a notification at the same time.
const ink='332136',brown='894126',gold='f5ad3e',sun='ffe78b',cream='fff7d5',white='fffef3';
const edge=(c,w)=>w?' stroke="#'+c+'" stroke-width="'+w+'"':'';
const path=(c,d,w,line=ink)=>'<path fill="#'+c+'" d="'+d+'"'+edge(line,w)+'/>';
const line=(c,d,w=2)=>'<path fill="none" d="'+d+'"'+edge(c,w)+'/>';
const dot=(c,x,y,r,w)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="#'+c+'"'+edge(ink,w)+'/>';
const group=(transform,s)=>'<g transform="'+transform+'">'+s+'</g>';
const pair=f=>f+group('translate(80) scale(-1 1)',f);
const gleam=(x,y,r=1)=>group('translate('+x+' '+y+') scale('+r+')',path(cream,'M0-7Q1-1 6 0Q1 1 0 7Q-1 1-6 0Q-1-1 0-7'));
const tilt=(a,s)=>group('rotate('+a+' 40 40)',s);

function loaf(){
  const strand=path('c96324','M0 8C-4 2-3-3-1-11C3-24 16-23 17-15C21-5 9 5 0 8Z',1.8,brown)+
    path('ffaa34','M0 4Q-2-5 1-12C4-19 12-22 15-15Q18-9 11-5Z')+
    path(sun,'M1-6Q1-18 12-18Q5-16 1-6')+line(cream,'M6-11l1-1M9-7l2-1',1.6);
  return tilt(-31,
    path('a4491d','M1 41Q1 28 13 26Q17 15 29 19Q37 12 47 18Q60 13 66 26C79 26 83 49 69 53Q63 64 52 60Q42 68 33 61Q20 65 14 54Q2 54 1 41Z',3.2)+
    path(gold,'M3 41Q4 27 17 28L68 28C78 28 78 48 69 49L12 51Q3 48 3 41')+
    line(sun,'M6 38Q8 32 13 32M69 31Q74 34 73 39',2.6)+
    [12,29,46].map(x=>group('translate('+x+' 40)',strand)).join('')+
    [54,37,20].map(x=>group('translate('+x+' 42) scale(1 -1)',strand)).join(''));
}

function flask(){
  return tilt(13,
    path('ae633c','M31 18L29 6Q40 2 51 6L49 18Z',3)+line(gold,'M33 8l1 6M38 8v3')+
    path('224989','M31 16V25C31 31 14 32 14 49C14 64 24 73 40 73S66 64 66 49C66 32 49 31 49 25V16Z',3.2)+
    path('338ed6','M34 20H46V26C46 33 60 32 63 45C51 51 31 41 17 52Q16 39 28 34Q35 31 34 26Z')+
    path('69e5ee','M34 22H38V28C37 36 24 35 20 45C21 35 34 35 34 27M21 60Q38 73 61 56Q46 78 21 60')+
    path(gold,'M27 14Q40 11 53 14V21Q40 23 27 21ZM25 69Q40 72 55 69L57 74H23Z',2.5)+
    line(cream,'M30 16h9M29 72h8')+line('de9132','M20 39Q40 56 60 39',3)+
    path('f5ba40','M40 31C39 37 29 44 29 51A11 11 0 0 0 51 51C51 44 41 37 40 31Z',2)+
    path('c56128','M40 39C48 51 48 57 40 57C33 57 33 51 40 39Z')+
    path(sun,'M39 42Q34 52 42 53Q35 58 36 50Z')+dot(cream,39,48,2)+gleam(22,38)+dot(white,22,49,2));
}

function vine(){
  const berry=dot('58337f',0,0,10.2,2.4)+dot('9762c0',-1.6,-2,7.6)+
    path('e6b1ec','M-8-1Q-7-9 2-9Q-5-6-8-1')+dot(white,-3,-4,1.7);
  return line(ink,'M40 29Q46 13 57 8',7)+line(gold,'M40 29Q46 13 57 8',3.2)+
    line(gold,'M45 19C71 4 80 31 65 29Q57 26 64 22',2.6)+
    [[39,64],[31,51],[48,52],[54,36],[43,26],[25,42],[24,30],[41,40]].map(([x,y])=>group('translate('+x+' '+y+')',berry)).join('')+
    path('3d8255','M44 20Q41 3 19 5L24 11L7 14L14 19L5 32L22 29L21 35Q37 35 44 20Z',2.7)+
    path('90bb59','M41 19Q36 9 24 8L30 14L14 15L19 20L10 28Q21 18 41 19')+
    line('f1e28b','M42 20Q28 14 14 26M30 18L26 26')+gleam(57,35,.8);
}

function bell(){
  return tilt(16,
    dot(gold,40,11,8,3)+dot(ink,40,11,3.7)+dot(gold,40,65,9,3)+dot('bc6128',42,65,5)+
    path(gold,'M11 57C28 46 12 15 40 15C68 15 52 46 69 57L71 63H9Z',3.1)+
    path('b85b24','M45 18C61 26 49 44 58 54L66 57Q58 48 57 36Q56 19 45 18')+
    path(sun,'M24 50Q22 26 34 21L32 51Z')+
    path('065750','M21 42Q40 38 59 42L61 50Q40 46 19 50Z',1.6,brown)+
    line('7ccbb2','M24 44L33 43')+path(cream,'M40 34L46 44L40 53L34 44Z',2,brown)+
    dot('33877c',40,44,2.8)+path(gold,'M10 57Q40 51 70 57L71 63Q40 66 9 63Z',2.3,brown)+
    line(cream,'M13 59Q26 56 48 57',2.5)+gleam(30,27,1.1));
}

function shell(){
  return path('b85866','M26 55Q15 73 29 71L40 67L51 71Q65 73 54 55Z',2.7)+
    [57,-57,38,-38,19,-19,0].map(a=>group('rotate('+a+' 40 67) translate(0 67) scale(.91 '+(1-Math.abs(a)*.0067)+') translate(0 -67)',
      path('d87973','M40 67Q28 25 30 17C31 4 49 4 50 17Q52 25 40 67Z',2,'803953')+
      path('ffb88d','M40 62C40 51 28 19 34 13C40 7 54 12 47 34L44 30Z')+
      path(cream,'M39 45Q25 6 42 12Q35 15 39 45'))).join('')+
    dot('86a2c4',40,54,12,2.4)+dot('e4e3ed',39,52,9.5)+dot(white,36,49,4)+gleam(48,46,.85);
}

// Keep the old 'quill' letter ID for saves. A hollow reed and a cut
// writing tip share the same ochre and green glaze as the shelf model.
function reedPen(){
  return path('204062','M17 42H41V48L51 54V69L43 75H14L6 69V54L17 48Z',3)+
    path('287681','M9 55L18 50H39L48 55L42 58H15ZM14 58H41V71H14Z')+
    path('76cbbe','M9 57L14 59V71L9 68ZM19 51H36L14 56H11Z')+
    path(gold,'M14 40H44V47H14ZM27 56L33 64L27 72L21 64Z',2)+
    line('fff5a6','M17 43H25')+dot(ink,27,64,2.5)+
    group('translate(28 52) rotate(39)',
      path('c97834','M-6-55Q0-59 6-55L5-13L0 1L-5-8Z',3.1)+
      path('ffdb79','M-4-54H2V-13L-4-9Z')+
      path('fff3c2','M-3-52H-1V-15L-3-13Z')+
      path('f4bb55','M-6-55C-6-60 6-60 6-55C6-51-6-51-6-55Z',2.4)+
      line(brown,'M-2-55H2M-6-40Q0-37 6-40M-6-37Q0-34 6-37',1.9)+
      path('eebc6a','M-5-8L5-13L0 1Z',1.7)+
      path(ink,'M-3-3L2-6L0-10L0 1Z')+line(ink,'M0 0V-7',1.6))+
    gleam(15,51,.7)+gleam(37,18,1.07);
}

function star(){
  return dot(gold,40,10,7,3)+dot(ink,40,10,3)+
    path('c96c32','M40 12L50 30L72 33L57 49L60 71L40 61L20 71L23 49L8 33L30 30Z',3.1)+
    path('ffcd56','M40 14L40 43L30 32L11 34L24 48L40 43L21 69L40 59L40 43L59 69L56 48L40 43L69 34L50 32Z')+
    path(sun,'M40 21L47 35L63 37L52 48L54 63L40 56L26 63L28 48L17 37L33 35Z',2,'a8522c')+
    path('f58b20','M40 28L45 38L56 39L48 47L50 57L40 52L30 57L32 47L24 39L35 38Z')+
    dot('ffce54',40,44,8)+gleam(40,44,2.1)+dot(white,40,44,3.5)+gleam(18,17,.7)+gleam(64,26,.6)+gleam(68,55,.84);
}

function mail(){
  return tilt(-23,
    path('db9a5c','M11 22H67C80 22 80 56 67 56H11C-1 56-1 22 11 22Z',3.3)+
    path('ffe4a4','M11 24H67C62 27 62 42 65 48H11Z')+
    line(cream,'M18 29H58',3)+line('b67737','M11 47H64',1.8)+
    path('f4bd6c','M11 22C22 22 22 56 11 56C0 56 0 22 11 22Z',2.3)+
    path('985338','M9 44Q12 49 13 41C15 28 6 24 6 39Q7 52 13 52Q20 48 17 29L18 46Q16 56 10 55Q4 54 4 37Q4 27 11 27Q20 29 15 46Z')+
    path('b32e3c','M35 22H45V55L49 69L42 67L38 71L34 57V48Z',2.1)+
    dot('b62d40',40,43,12,2.4)+dot('eb5144',39,42,10)+dot('bb2736',40,43,8)+
    path('ffc467','M40 35Q41 42 47 43Q41 44 40 51Q39 44 33 43Q39 42 40 35')+
    line(cream,'M31 40Q32 35 37 34')+gleam(22,23,.84));
}

function cat(fur,stripe,scarf,iris,tint){
  const eye=dot('211b31',26,39,6.7,1.4)+path(iris,'M21 40Q26 45 31 40Q26 49 21 40')+
    dot(white,24,36.5,2.35)+dot(white,29,39,.85);
  return path(scarf,'M55 55Q72 56 74 68L65 66L62 72L51 61Z',2.8)+
    path(scarf,'M16 50Q40 42 64 50L62 63Q40 73 18 63Z',3)+
    line('ffdc99','M22 62Q40 69 58 62',1.5)+
    path(fur,'M11 31Q6 16 10 6Q19 5 30 16Q40 14 50 16Q61 5 70 6Q74 16 69 31C82 51 61 61 40 61S-2 51 11 31Z',3.2)+
    pair(path('fa978c','M14 26Q12 16 14 11Q20 13 24 19Z',1.7,stripe)+
      path(stripe,'M25 18Q29 25 34 27L31 17M10 37L19 34L11 32M9 43L18 42L9 40')+
      path('f68b80','M14 48Q17 43 22 47Q21 51 14 48'))+
    path(stripe,'M36 16Q40 38 44 16Z')+path(tint,'M16 31Q19 25 25 25L25 27Z')+
    path('fff1d6','M20 52Q22 42 40 43Q58 42 60 52Q56 60 40 60Q24 60 20 52')+
    pair(eye+line(tint,'M17 46L5 44M18 49L7 52',1.6))+
    line(ink,'M33 49Q36 54 40 48Q44 54 47 49')+
    path('eb7976','M36 45Q40 43 44 45L40 49Z',1.7)+
    dot(gold,40,67,8.1,2.7)+dot(sun,38,65,5.2)+dot(white,36,63,1.9)+dot(brown,40,68,2.3)+line(brown,'M40 68V74');
}
const pictures={loaf,flask,vine,bell,shell,quill:reedPen,star,mail,
  ginger:()=>cat('ef9745','a95029','177874','bcad52','ffe8ae'),
  snow:()=>cat('f3eddc','9ca9c4','bf473e','64a1bc','aa744f'),
  night:()=>cat('3c4462','20253e','dc5a77','f1bf61','b2bcd6')
};

export function postalArt(id){
  const draw=typeof id==='string'&&Object.hasOwn(pictures,id)?pictures[id]:mail;
  return '<svg xmlns="http://www.w3.org/2000/svg" class="postal-art" viewBox="0 0 80 80" width="100%" height="100%" aria-hidden="true" stroke="none" stroke-linejoin="round" stroke-linecap="round">'+draw()+'</svg>';
}
