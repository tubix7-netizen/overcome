// Map marks, pedestrian routes and the golden trail use the very same
// service points as the 3D scene. No second list of vendor coordinates.
export const destinations={
  mailbox:'편지 탁자',home:'내 집',guide:'길잡이 에스라',villageRest:'쉼터',villageSupply:'보급소',villageProvision:'장비 각인',talentShop:'달란트 상점',forge:'대장간',
  spices:'향료 시장',bakery:'새벽 빵집',vineyard:'포도원',training:'수련장',journal:'여정 기록',
  lifeTree:'생명나무',ladder:'야곱의 사다리',prophecyBook:'예언서',journey:'동쪽 다리',finale:'마지막 문'
};
export function townGoal(w,key){
  if(!key||w?.interior||w?.kind!=='village')return null;
  return w.objects.find(p=>(p.service||p.type)===key)||w.doors.find(d=>d.target===key)||null;
}
export function townSelector(root,w,key,choose){
  const nav=document.createElement('nav');nav.className='street-selector';
  nav.setAttribute('aria-label','마을 길찾기');
  for(const [id,label] of Object.entries(destinations)){
    if(!townGoal(w,id))continue;
    const b=document.createElement('button');b.type='button';b.className='secondary';
    b.setAttribute('aria-pressed',String(key===id));b.textContent=label;
    b.onclick=()=>choose(id===key?null:id);
    nav.append(b);
  }
  root.append(nav);
}
const itineraries=[
  ['traveller','guide','journey',.84,0],
  ['merchant','bakery','forge',.78,6.2],
  ['reader','journal','vineyard',.74,2.7],
  ['traveller','villageSupply','home',.88,8.4],
  ['artisan','spices','villageProvision',.73,4.8]
];
const paths=new WeakMap();
const dist=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
function route(world,a,b){
  const path=[a,...world.findPath(a.x,a.z,b.x,b.z)];
  const points=[];
  let length=0;
  for(const p of path){
    if(points.length){
      const d=dist(p,points[points.length-1]);
      if(d<.01)continue;
      length+=d;
    }
    points.push({x:p.x,z:p.z,at:length});
  }
  return {points,length};
}
function walk(route,d){
  const {points,length}=route;
  d=Math.min(length,Math.max(0,d));
  let i=1;
  while(i<points.length-1&&d>points[i].at)i++;
  const a=points[i-1],b=points[i],k=(d-a.at)/(b.at-a.at);
  return {x:a.x+(b.x-a.x)*k,z:a.z+(b.z-a.z)*k};
}
export function promenade(w,time,reduced=false){
  if(reduced||!w?.canal)return [];
  if(!paths.has(w))paths.set(w,itineraries.map(([appearance,from,to,speed,delay])=>{
    const a=townGoal(w,from),b=townGoal(w,to);
    if(!a||!b)return null;
    const path=route(w,a,b);
    if(path.length<3)return null;
    return {appearance,speed,delay,path};
  }).filter(Boolean));
  return paths.get(w).map(({appearance,speed,delay,path})=>{
    const duration=(path.length-2.5)/speed,pause=2.9,period=duration+pause;
    const t=(time+delay)%(period*2),back=t>=period,clock=t%period;
    const step=Math.min(duration,clock),flip=Math.max(0,Math.min(1,(clock-duration-.76)/1.28));
    const turn=flip*flip*(3-2*flip);
    const d=1.25+speed*(back?duration-step:step);
    const here=walk(path,d),front=walk(path,d+.46),rear=walk(path,d-.46);
    const angle=Math.atan2(front.x-rear.x,front.z-rear.z)+(back?1:0)*Math.PI+turn*Math.PI;
    return {...here,angle,move:.64*Math.max(0,Math.min(1,clock*4,(duration-clock)*4)),
      phase:(speed*step*.89)%1,appearance};
  });
}
