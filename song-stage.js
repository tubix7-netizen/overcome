import {createRenderer} from './renderer.js';
import {createFight} from './fight.js';
import {drawModel} from './models.js';
import {drawSongs} from './song-vfx.js';
// A private rehearsal: the sentence on the page is sung at once, by the
// pilgrim as they are dressed now, against four patient foes. Nothing here
// touches the journey, its fight or its rewards.
const step=1/60;
const posts=[[0,2.5],[-1.75,1.55],[1.85,1.35],[.5,-2.1]];
export function rehearsal(setup,voice){
  const hero={...setup,x:0,z:0,y:0,angle:0,role:'hero',modelScale:.78,phase:0,hp:9e5,maxHp:9e5,mana:100,maxMana:100,songs:[],companion:null,summonHost:null,mounted:false,mountCharge:0,tree:null,weave:null};
  const fight=createFight({hero,kind:'normal',training:true,room:{lab:true,practiceDrill:true,canWalk:()=>true,canStrike:()=>true}});
  for(let i=0;i<24;i++)fight.update(step);
  const foes=fight.actors.filter(a=>a!==hero&&!a.ally&&a.hp>0).slice(0,posts.length);
  let next=.5;
  const hold=still=>{
    hero.x=hero.z=0;hero.hp=9e5;hero.mana=100;
    foes.forEach((e,i)=>{
      e.maxHp=e.hp=9e5;e.kitStunUntil=1e9;
      if(still||Math.hypot(e.x-posts[i][0],e.z-posts[i][1])>1.6){e.x=posts[i][0];e.z=posts[i][1]}
      else{e.x+=(posts[i][0]-e.x)*.06;e.z+=(posts[i][1]-e.z)*.06}
    });
  };
  hold(true);
  return {
    hero,foes,fight,
    sing(v){voice=v;hero.songs=[v&&{...v,when:'beat',need:1,gap:1e9}];fight.songs.reset();fight.songs.states[0].ready=0;fight.songs.states[0].casts=0;next=fight.elapsed+.15},
    advance(){
      if(voice&&fight.elapsed>=next){
        const wait=['blade','wing','gale'].includes(voice.form)?5.2:2.5;
        next=fight.elapsed+wait;fight.songs.states[0].ready=0;
      }else if(voice)fight.songs.states[0].ready=1e9;
      fight.update(step);hold(false);
    }
  };
}
let canvas,renderer,request;
export function closeSongStage(){if(request!==undefined)cancelAnimationFrame(request);request=undefined}
function floor(g){
  g.taper(0,-.13,0,5.6,5.5,.12,'#1b2536',56);g.taper(0,-.06,0,5.5,5.5,.03,'#b48d55',56);
  g.taper(0,-.035,0,5.38,5.36,.03,'#26364a',56);g.taper(0,-.012,0,3.5,3.5,.012,'#8f7650',56);g.taper(0,-.005,0,3.42,3.42,.008,'#2c4056',56);
}
// Returns {sing(voice)}, or null when a second 3D view cannot open.
export function openSongStage(root,setup,still=false){
  closeSongStage();
  canvas??=document.createElement('canvas');canvas.className='song-canvas';canvas.setAttribute('aria-hidden','true');
  root.append(canvas);
  try{renderer??=createRenderer(canvas)}catch{canvas.remove();return null}
  const play=rehearsal(setup,null);
  let last=0,lag=0,drawn=-1;
  function render(now){
    if(!canvas.isConnected||!root.isConnected){closeSongStage();return}
    request=requestAnimationFrame(render);
    if(document.hidden)return;
    const dt=last?Math.min(.05,(now-last)/1000):step;last=now;lag+=dt;
    while(lag>=step){lag-=step;play.advance()}
    const {fight,hero}=play,t=fight.elapsed;
    if(t===drawn)return;drawn=t;
    const aspect=Math.max(.5,canvas.clientWidth/Math.max(1,canvas.clientHeight));
    renderer.render({x:.1,y:.7,z:.35,size:Math.max(5.4,7.4/aspect),direction:[-.62,.86,-.92],clear:[.045,.07,.11],setting:0},'song-stage',floor,g=>{
      for(const a of [hero,...play.foes]){drawModel(g,a,t);g.contactShadow(a.x,a.z,.44,.36,a.angle||0,.55)}
    },null,null,{legendTime:t,bloom:.62,sprites:b=>drawSongs(b,fight.songs,t,t,null,1,still)});
  }
  request=requestAnimationFrame(render);
  return play;
}
