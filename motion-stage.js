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
  // A continuous press on a bow or scales prepares a different attack.
  // Play the actual tap string for those weapons, including the fourth spell.
  const taps=hero.weapon==='bow'?3:hero.weapon==='scales'?4:0;
  let frame=0,remaining=taps,held=false,started=false;
  let duration=kind==='idle'?Infinity:kind==='run'?178:240;
  return {
    hero,
    get duration(){return duration},
    get frame(){return frame},
    advance(){
      const {x,z,angle}=hero;
      if(frame===8){
        if(kind==='combo'&&!taps)held=fight.attackDown();
        if(kind==='skill')fight.useSkill(0);
        if(kind==='run')fight.move(0,1);
      }
      if(kind==='combo'&&frame>=8){
        if(remaining&&!hero.attackStage){
          fight.attackDown();fight.attackUp();remaining--;
        }
        if(held&&(hero.charge>=1||hero.combo===4&&hero.attackStage==='recover')){
          fight.attackUp();held=false;
        }
      }
      if(kind==='run'){
        if(dummy)dummy.z=hero.z+7;
        if(frame===48)fight.mobilityDown();
        if(frame===128)fight.mobilityUp();
        if(frame===144)fight.move(0,0);
      }
      if(kind!=='idle')fight.update(step);
      frame++;
      if(kind==='skill'||kind==='combo'&&!held&&!remaining){
        // A skill may still be spinning or airborne after attackStage ends.
        const moving=kind==='skill'&&(hero.dash||hero.y>.001||Math.hypot(hero.x-x,hero.z-z,hero.angle-angle)>.015);
        if(hero.attackStage||moving){started=true;duration=240}
        else if(started)duration=Math.min(duration,frame+19);
      }
    }
  };
}

// Cache only the selected take. Pausing, stepping backwards and repeating a
// finisher never reissue input or require another simulation on the render loop.
export function motionClip(setup,kind){
  const take=motionTake(setup,kind),frames=[];
  let x=0,z=0;
  function record(){
    const h=take.hero;
    // Follow the root with a short lag so a lunge reads against the base.
    // Running stays centered and teleports stay inside the viewing volume.
    if(kind!=='run'){
      x+=(h.x-x)*.2;z+=(h.z-z)*.2;
    }
    const follow=kind==='run'?0:.4*Math.min(1,(take.duration-take.frame)/12);
    frames.push({...h,x:follow*Math.tanh((h.x-x)/.4),z:follow*Math.tanh((h.z-z)/.4),
      utility:h.utility&&{...h.utility}});
  }
  record();
  return {
    get end(){return kind==='idle'?0:take.duration},
    at(index){
      while(take.frame<Math.min(index,this.end)){take.advance();record()}
      return frames[Math.min(index,this.end)];
    },
    prepare(){
      // Skip long synchronous work on a phone when changing actions.
      const until=performance.now()+2;
      while(take.frame<this.end&&performance.now()<until)this.at(take.frame+1);
    }
  };
}

// Sword headings and bow aim are in world space. Rotate the eye, never the
// model's parent transform, so the grip follows the same path from every side.
export function motionCamera(angle,elevation,close,action,aspect,height=0){
  const size=close?1.03:action?Math.max(3.14+height,4.35/aspect):Math.max(2.72,2.42/aspect);
  return {size,y:close?1.80+height:1.13+height*.5,direction:[-Math.sin(angle),elevation,Math.cos(angle)],
    clear:[.058,.088,.14],setting:0};
}

function motionLabel(kind,a){
  if(kind==='run')return a.dash?'돌진':a.sprint?'질주':a.move>.1?'달리기':'대기';
  if(kind==='skill')return a.attackStage||a.dash||a.y>.001||a.angle>1?'첫 기술':'대기';
  if(a.charge)return '모으기';
  if(!a.attackStage)return '대기';
  if(a.strikeCharge)return a.combo+'타 모아치기';
  return a.weapon==='bow'?'사격':a.combo+'타';
}

let stage,renderer,request;
export function closeMotion(){
  if(request!==undefined)cancelAnimationFrame(request);
  request=undefined;
  if(stage)stage.onkeydown=stage.onpointerdown=stage.onpointermove=stage.onlostpointercapture=null;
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
  let angle=-.62,elevation=.19,close=false,kind='idle',clip=motionClip(setup,kind);
  let last=0,lag=0,frame=0,clock=0,speed=1,playing=!reduce,dirty=true,drag;
  function start(next){
    kind=next;clip=motionClip(setup,next);frame=lag=last=0;dirty=true;
    playing=true;sync();
  }
  switcher(who,gender,g=>{gender=g;dirty=true});
  switcher([['full','전신'],['face','얼굴']], 'full',value=>{close=value==='face';dirty=true});
  switcher([['idle','대기'],['run','달리기'],['combo','연속 공격'],['skill','첫 기술']],kind,start);
  const controls=el('div','motion-row'),play=el('button','secondary'),slow=el('button','secondary','0.4배속');
  play.type=slow.type='button';controls.append(play,slow);tools.append(controls);
  const seek=el('input','motion-seek'),readout=el('span','motion-readout');
  seek.type='range';seek.min=0;seek.step=1;seek.value=0;
  seek.setAttribute('aria-label','동작 위치 · 움직이면 일시 정지');
  tools.append(seek,el('p','motion-help','좌우로 회전 · 위아래로 시점 조절'));
  view.append(readout);
  function sync(){
    play.textContent=playing?'일시 정지':'재생';
    slow.setAttribute('aria-pressed',String(speed!==1));
    seek.hidden=readout.hidden=kind==='idle';
  }
  play.onclick=()=>{playing=!playing;last=0;sync()};
  slow.onclick=()=>{speed=speed===1?.4:1;sync()};
  seek.oninput=()=>{
    playing=false;sync();
    const target=Number(seek.value);
    clip.at(target);
    const next=Math.min(target,clip.end);
    clock+=next-frame;frame=next;lag=0;dirty=true;
  };
  sync();
  function orbit(dx,dy){
    angle+=dx;
    elevation=Math.max(-.06,Math.min(.85,elevation+dy));
    dirty=true;
  }
  stage.tabIndex=0;
  stage.setAttribute('aria-label','순례자 3D 동작 · 방향키로 시점 조절');
  stage.onkeydown=e=>{
    const shift={ArrowLeft:[-.15,0],ArrowRight:[.15,0],ArrowUp:[0,.075],ArrowDown:[0,-.075]}[e.key];
    if(shift){e.preventDefault();orbit(...shift)}
  };
  stage.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    stage.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY};
  };
  stage.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return;
    orbit((e.clientX-drag.x)*Math.PI*1.4/Math.max(240,stage.clientWidth),
      (drag.y-e.clientY)/Math.max(200,stage.clientHeight));
    drag.x=e.clientX;drag.y=e.clientY;
  };
  stage.onlostpointercapture=()=>{drag=null};
  let w,h;
  function render(time){
    if(!layout.isConnected){closeMotion();return}
    const dt=last?Math.min(.06,(time-last)/1000):0;last=time;
    if(!document.hidden){
      clip.prepare();
      if(playing){
        lag+=dt*speed;
        while(lag>=step){
          frame=frame>=clip.end?0:frame+1;
          clock++;lag-=step;dirty=true;
        }
      }
    }
    if(dirty||w!==stage.clientWidth||h!==stage.clientHeight){
      w=stage.clientWidth;h=stage.clientHeight;dirty=false;
      const actor={...clip.at(frame),gender,detail:'portrait',modelDetail:'portrait',
        peaceful:kind==='idle'&&!setup.look?.weapon,reducedMotion:reduce&&kind==='idle'};
      if(kind!=='idle'){
        seek.max=clip.end;seek.value=frame;
        const stamp=(frame*step).toFixed(2)+'초';
        readout.textContent=motionLabel(kind,actor)+' · '+stamp;
      }
      // Reframe after spinning skills so the next repetition starts facing
      // the viewer, without modifying any simulated heading.
      const settle=kind==='skill'?Math.max(0,1-(clip.end-frame)/19):0;
      const yaw=angle-Math.atan2(Math.sin(actor.angle),Math.cos(actor.angle))*settle*settle*(3-2*settle);
      const camera=motionCamera(yaw,elevation,close,kind==='combo'||kind==='skill',Math.max(1,w)/Math.max(1,h),actor.y);
      renderer.render(camera,'motion-stage',pedestal,g=>{
        drawModel(g,actor,clock*step+.7);
        g.contactShadow(actor.x,actor.z,.47,.39,actor.angle,.58/(1+actor.y));
      },null,null,{legendTime:frame*step+(kind==='idle'?clock*step:0),bloom:.52});
    }
    request=requestAnimationFrame(render);
  }
  request=requestAnimationFrame(render);
}
