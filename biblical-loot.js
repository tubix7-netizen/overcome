// Props have broad, readable silhouettes at the scale of a ground drop.
const flax='#d6ad74',bronze='#bc8959',dark='#61414a',ivory='#ebdfb5',stone='#bcc6c7';
const collection={
  echo:'horn',cinder:'censer',dove:'olive',clay:'jar',
  sling:'sling',flint:'flintKnife',trumpet:'horn',ramHorn:'horn',mannaJar:'jar',lampOil:'oilFlask',
  pitcher:'oilFlask',balm:'oilFlask',almond:'branch',hyssop:'branch',staff:'staff',pearl:'pearl',
  linen:'linenCloth',plumb:'plumb',sandal:'sandal',lampstand:'lamp',brazier:'censer',
  mantle:'mantle',jaw:'jaw',psalm:'lyre',hail:'hailStaff',watch:'crown',reed:'measuringReed',kiln:'ironRod',
  star:'morningStar',spirit:'sevenStars'
};

export function relicMotif(id){return Object.hasOwn(collection,id)?collection[id]:id;}
export function gearRelicMotif(item){
  const key=item?.motif??item?.legend;
  return key?relicMotif(key):null;
}
export function gearWeaponShape(item,currentWeapon){
  if(item?.rar==='set'||item?.trophy==='sin')return 'sword';
  return item?.motifWeapon||currentWeapon;
}

function carving(g,points,weight,tint){
  for(let i=1;i<points.length;i++)g.beam(...points[i-1],...points[i],weight,tint);
}
function vessel(g,oil){
  const clay=oil?'#728e7b':'#b58762',edge=oil?'#afd1ae':ivory;
  g.taper(0,-.12,0,.13,.19,.21,clay,9);
  g.taper(0,.057,0,.19,oil?.088:.14,.16,clay,9);
  g.taper(0,.15,0,.09,.09,.095,edge,9);
  g.taper(0,.209,0,.074,.090,.042,flax,9);
  g.taper(0,-.07,0,.185,.184,.029,edge,9);
  for(const sign of oil?[1]:[-1,1]){
    carving(g,[[sign*.096,.17,0],[sign*.222,.125,0],[sign*.231,.018,0],[sign*.168,-.068,0]],.029,clay);
  }
}
function facet(g,a,b,c,d,tint){
  g.tri([a,b,c],tint);
  g.tri([a,c,d],tint);
}
export function drawRelicModel(g,id){
  switch(relicMotif(id)){
    case 'sling':
      for(const s of [-1,1])carving(g,[[s*.071,-.056,0],[s*.15,.045,0],[s*.239,.196,-.013],[s*.202,.24,.031]],.024,flax);
      g.taper(0,-.077,0,.12,.17,.084,dark,7);
      g.ball(.005,.025,.02,.105,.095,.084,stone);
      g.ball(.024,.065,.064,.042,.031,.028,ivory);
      break;
    case 'horn': {
      const points=[[-.24,-.098,0],[-.112,-.18,0],[.043,-.17,0],[.177,-.077,0],[.219,.046,0],[.157,.188,0]];
      for(let i=1;i<points.length;i++)g.beam(...points[i-1],...points[i],.027+.012*i,i%2?flax:bronze);
      g.taper(.157,.192,0,.076,.115,.134,ivory,8);
      g.taper(.157,.262,0,.099,.093,.012,dark,8);
      break;
    }
    case 'prism':
      g.taper(0,-.105,0,.02,.145,.21,'#549ca9',5);
      g.taper(0,.105,0,.145,.026,.22,'#9fd8db',5);
      g.beam(-.124,.006,.037,-.026,.197,.012,.015,'#d2ede0');
      g.taper(.138,-.052,.065,.036,.008,.127,'#b3d5e7',4);
      break;
    case 'locks':
      for(let i=0;i<5;i++){
        const x=(i-2)*.082;
        carving(g,[[x,.198,0],[x-.044,.105,-.026],[x-.009,.011,.03],[x+.050,-.093,-.02],[x+.017,-.218,0]],.026,i%2?'#815344':'#664356');
      }
      g.beam(-.162,.197,0,.169,.197,0,.030,flax);
      break;
    case 'jar': case 'oilFlask': vessel(g,relicMotif(id)==='oilFlask');break;
    case 'staff': case 'branch': case 'olive': case 'hailStaff': case 'measuringReed': case 'ironRod': {
      const herb=id==='hyssop';
      const points=[[-.21,-.21,0],[-.06,-.018,.01],[.148,.242,-.013]];
      const motif=relicMotif(id), iron=motif==='ironRod';
      carving(g,points,herb?.026:.049,iron?'#647685':herb||motif==='olive'?'#557b61':bronze);
      if(motif==='staff'){
        carving(g,[[.148,.243,-.013],[.201,.286,-.013],[.271,.277,.005],[.287,.202,0],[.244,.157,0]],.045,flax);
      }else if(motif==='hailStaff'){
        g.taper(.163,.245,0,.075,.023,.12,'#80bfdc',5);
        g.taper(.163,.302,0,.073,0,.087,'#e4f8ef',5);
      }else if(motif==='measuringReed'||iron){
        for(let i=0;i<4;i++){
          const [x,y]=[-.12+i*.082,-.14+i*.104];
          g.beam(x-.037,y+.025,.012,x+.033,y-.022,.018,.016,iron?'#aec3cb':ivory);
        }
      }else{
        for(const s of [-1,1]){
          const branch=[s*.17+.052,.11+s*.032,.04];
          g.beam(.047,.098,0,...branch,.023,'#70a172');
          g.taper(...branch,.055,.008,.144,herb?'#afd594':'#cde5a6',5);
        }
      }
      break;
    }
    case 'pearl':
      g.taper(0,-.125,0,.097,.185,.14,bronze,8);
      for(const s of [-1,1])g.beam(s*.142,-.119,0,s*.21,.016,0,.032,flax);
      g.ball(0,.031,0,.13,.13,.13,'#e6dfef');
      break;
    case 'linenCloth': {
      const a=[-.207,.208,-.015],b=[.195,.209,-.023],c=[.208,-.201,.042],d=[-.171,-.166,.043];
      facet(g,a,b,c,d,ivory);
      carving(g,[a,b,c,d,a],.015,flax);
      facet(g,[-.09,.188,.005],[.021,.185,.014],[.119,-.201,.041],[-.126,-.165,.03],'#b9c5ba');
      break;
    }
    case 'plumb':
      g.beam(0,.08,0,0,.257,0,.014,flax);
      g.beam(-.088,.25,0,.088,.25,0,.019,bronze);
      g.taper(0,.011,0,.089,.05,.133,bronze,6);
      g.taper(0,-.119,0,.015,.089,.13,ivory,5);
      break;
    case 'sandal':
      g.box(0,-.052,0,.23,.076,.39,bronze);
      for(const s of [-1,1]){
        g.beam(s*.102,-.01,-.109,s*.017,.093,.01,.035,flax);
        g.beam(s*.11,-.01,.097,s*.017,.093,.01,.029,dark);
      }
      break;
    case 'lamp':
      g.taper(0,-.158,0,.18,.073,.09,bronze,9);
      g.taper(0,-.008,0,.036,.038,.215,flax,7);
      g.taper(0,.12,0,.112,.18,.062,bronze,8);
      for(const s of [-1,1])carving(g,[[0,-.005,0],[s*.13,.035,0],[s*.189,.103,0]],.026,flax);
      for(const x of [-.18,0,.18])g.taper(x,.168,0,.04,0,.134,x?'#eaaa72':'#ffe3a0',5);
      break;
    case 'censer':
      g.taper(0,-.096,0,.102,.189,.119,bronze,9);
      g.taper(0,-.028,0,.188,.194,.040,flax,9);
      g.taper(0,.026,0,.169,.109,.072,dark,8);
      for(const s of [-1,0,1]){
        g.taper(s*.075,.066,.032,.047,0,.086,s===0?'#ffbd80':'#c07159',5);
        const offset=s===0?.12:.018;
        g.beam(s*.158,-.038,offset,0,.274,0,.011,flax);
      }
      break;
    case 'mantle':
      for(const s of [-1,1]){
        const a=[s*.125,.226,0],b=[s*.048,.188,.015],c=[s*.084,-.204,.057],d=[s*.26,-.177,-.024];
        facet(g,a,b,c,d,s<0?'#815d80':'#a07599');
        carving(g,[a,d,c,b],.024,flax);
        g.beam(s*.13,.151,.007,s*.17,-.13,.036,.014,'#dbabb2');
      }
      g.beam(-.13,.209,0,.13,.209,0,.031,bronze);
      break;
    case 'jaw':
      carving(g,[[-.23,-.12,0],[-.12,-.171,0],[.078,-.133,0],[.208,-.018,0],[.21,.102,0]],.052,ivory);
      for(let i=0;i<5;i++)g.taper(-.12+i*.067,-.111+i*.017,0,.031,.012,.087,flax,5);
      break;
    case 'flintKnife':
      g.beam(-.182,-.174,0,-.05,-.027,0,.061,bronze);
      facet(g,[-.112,-.008,0],[.138,.224,-.01],[.209,.248,0],[.078,-.057,0],'#a6bac3');
      g.tri([[-.112,-.008,0],[.209,.248,0],[.034,-.014,.038]],'#687d94');
      break;
    case 'lyre':
      for(const s of [-1,1])carving(g,[[0,-.14,0],[s*.15,-.105,0],[s*.22,.02,0],[s*.17,.217,0]],.037,bronze);
      g.beam(-.178,.177,0,.178,.177,0,.028,ivory);
      for(const x of [-.086,0,.086])g.beam(x,-.10,.027,x,.17,.019,.010,flax);
      break;
    case 'morningStar': case 'sevenStars': {
      if(relicMotif(id)==='morningStar'){
        g.taper(0,-.08,0,.014,.102,.17,flax,5);
        g.taper(0,.099,0,.102,.006,.20,ivory,5);
        g.beam(-.164,.019,0,.164,.019,0,.034,bronze);
      }else for(let i=0;i<7;i++){
        const a=i*Math.PI*2/7,x=Math.sin(a)*.192,y=Math.cos(a)*.192;
        g.taper(x,y-.03,0,.012,.041,.066,flax,4);
        g.taper(x,y+.028,0,.04,.008,.061,ivory,4);
      }
      break;
    }
    case 'crown':
      g.taper(0,-.086,0,.18,.21,.097,bronze,8);
      g.taper(0,-.023,0,.209,.208,.045,flax,8);
      for(let i=0;i<5;i++){
        const a=i*Math.PI*2/5;
        g.taper(.179*Math.sin(a),.093,.179*Math.cos(a),.056,.006,.22,ivory,5);
      }
      break;
    default:return false;
  }
  return true;
}
