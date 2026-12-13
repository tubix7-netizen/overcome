// A private practice fight drives the mannequin. The player, input queue,
// equipment, RNG for rewards and the saved journey never enter this scene.
import {createRenderer} from './renderer.js';
import {createFight} from './fight.js';
import {drawModel} from './models.js';
import {setPilgrimPortraitImage} from './portrait.js';

const step=1/60;
export function motionTake(setup,kind){
  const hero={...structuredClone(setup),x:0,z:0,angle:0,role:'hero',hp:5000,maxHp:5000,maxMana:200,mana:200};
  const fight=createFight({hero,kind:'normal',training:true,room:{canWalk:()=>true,practiceDrill:true}});
  for(let i=0;i<28;i++)fight.update(step);
  const dummy=fight.actors[1];
  if(dummy)Object.assign(dummy,{hp:1e6,maxHp:1e6,x:0,z:1.8,anchor:true,kitStunUntil:30});
  let frame=0;
  const duration=kind==='combo'?232:kind==='skill'?160:Infinity;
  return {
    hero,duration,
    get frame(){return frame},
    advance(){
      if(frame===8){
        if(kind==='combo')fight.attackDown();
        if(kind==='skill')fight.useSkill(0);
        if(kind==='run')fight.move(0,1);
      }
      if(kind==='combo'&&frame===182)fight.attackUp();
      if(kind==='run'&&dummy)dummy.z=hero.z+7;
      if(kind!=='idle')fight.update(step);
      frame++;
    }
  };
}

let stage,renderer,request;
export function closeMotion(){
  if(request!==undefined)cancelAnimationFrame(request);
  request=undefined;
}

function pedestal(g){
  g.taper(0,-.094,0,1.38,1.34,.12,'#32384a',64);
  g.taper(0,-.042,0,1.35,1.35,.026,'#c59e61',64);
  g.taper(0,-.022,0,1.32,1.31,.024,'#3c4c60',64);
  g.taper(0,-.009,0,1.09,1.09,.009,'#a28966',64);
  g.taper(0,-.004,0,1.07,1.07,.008,'#354051',64);
}

export function openMotion(root,setup,gender,caption,reduce){
  closeMotion();
  const el=(tag,cls,text)=>{
    const n=document.createElement(tag);n.className=cls;
    if(text)n.textContent=text;return n;
  };
  const layout=el('div','motion-layout'),view=el('div','motion-view'),tools=el('div','motion-tools');
  layout.append(view,tools);root.append(layout);
  tools.append(el('strong','motion-title',caption));
  const switcher=(choices,initial,change)=>{
    const row=el('div','motion-row');tools.append(row);
    for(const [value,label] of choices){
      const b=el('button','secondary',label);b.type='button';row.append(b);
      b.setAttribute('aria-pressed',String(value===initial));
      b.onclick=()=>{
        for(const other of row.children)other.setAttribute('aria-pressed',String(other===b));
        change(value);
      };
    }
  };
  const who=[['male','형제'],['female','자매']];
  stage??=el('canvas','motion-stage');
  stage.setAttribute('aria-label','순례자 3D 동작 미리보기');
  view.append(stage);
  try{renderer??=createRenderer(stage)}catch{
    const img=el('img','motion-portrait');img.alt='순례자 모습';view.replaceChildren(img);
    const show=g=>setPilgrimPortraitImage(img,g,{});
    show(gender);switcher(who,gender,show);
    tools.append(el('p','motion-help','이 브라우저에서는 3D를 열 수 없어 순례자 초상화를 표시합니다.'));
    return;
  }
  let angle=-.47,close=false,kind='idle',take=motionTake(setup,kind),speed=1,playing=!reduce;
  let last=0,lag=0,dirty=true,drag;
  function start(next){
    kind=next;take=motionTake(setup,next);lag=0;dirty=true;
    playing=true;sync();
  }
  switcher(who,gender,g=>{gender=g;dirty=true});
  switcher([['full','전신'],['face','얼굴']], 'full',value=>{close=value==='face';dirty=true});
  switcher([['idle','대기'],['run','달리기'],['combo','연속 공격'],['skill','첫 기술']],kind,start);
  const controls=el('div','motion-row'),play=el('button','secondary'),slow=el('button','secondary','느리게');
  play.type=slow.type='button';controls.append(play,slow);tools.append(controls);
  const sync=()=>{play.textContent=playing?'멈춤':'재생';slow.setAttribute('aria-pressed',String(speed!==1))};
  play.onclick=()=>{playing=!playing;sync()};
  slow.onclick=()=>{speed=speed===1?.4:1;sync()};
  sync();
  const rotate=el('input','motion-angle');
  rotate.type='range';rotate.min=-180;rotate.max=180;rotate.value=-27;
  rotate.setAttribute('aria-label','순례자 회전');
  rotate.oninput=()=>{angle=Number(rotate.value)*Math.PI/180;dirty=true};
  tools.append(rotate,el('p','motion-help','그림을 좌우로 밀어 회전'));
  stage.onpointerdown=e=>{
    if(!e.isPrimary)return;
    stage.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX};
  };
  stage.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return;
    angle+=(e.clientX-drag.x)*Math.PI*2/stage.clientWidth;drag.x=e.clientX;
    angle=Math.atan2(Math.sin(angle),Math.cos(angle));rotate.value=Math.round(angle*180/Math.PI);dirty=true;
  };
  stage.onlostpointercapture=()=>{drag=null};
  let w,h;
  function render(time){
    if(!layout.isConnected)return;
    const dt=last?Math.min(.09,(time-last)/1000):0;last=time;
    if(playing&&!document.hidden){
      lag+=dt*speed;
      while(lag>=step){
        if(take.frame>=take.duration)take=motionTake(setup,kind);
        take.advance();lag-=step;dirty=true;
      }
    }
    if(dirty||w!==stage.clientWidth||h!==stage.clientHeight){
      w=stage.clientWidth;h=stage.clientHeight;dirty=false;
      const actor={...take.hero,x:0,z:0,gender,detail:'portrait',modelDetail:'portrait',
        peaceful:kind==='idle',reducedMotion:reduce&&kind==='idle'};
      const action=kind==='combo'||kind==='skill';
      const size=close?.88:action?Math.max(3.12,4.6*h/Math.max(1,w)):2.65;
      renderer.render({size,y:close?1.87:1.13,direction:[.15,.18,1],clear:[.058,.088,.14],setting:0},
        'motion-stage',pedestal,g=>{
          g.push();g.rotateY(angle);
          drawModel(g,actor,take.frame*step+.7);g.pop();
          g.contactShadow(0,0,.47,.39,angle,.58);
        });
    }
    request=requestAnimationFrame(render);
  }
  request=requestAnimationFrame(render);
}
