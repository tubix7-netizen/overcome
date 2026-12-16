import {lampArt} from './lamp-art.js';
import {lamps,lampRank,nextFlame,hasLamp,trials} from './lamp-journey.js';

function node(tag,cls,text){
  const el=document.createElement(tag);
  el.className=cls;
  if(text)el.textContent=text;
  return el;
}
function button(cls,text,onclick){
  const el=node('button',cls,text);
  el.type='button';el.onclick=onclick;return el;
}
const levels=['','Ⅰ','Ⅱ','Ⅲ'];
export function lampDraft(root,{name,selected,chosen,change,enter,chime}){
  const deck=node('div','lamp-deck'),detail=node('div','lamp-detail'),bar=node('div','lamp-bar');
  const cards=[];
  const focus=id=>{
    selected=id;
    for(const card of cards)card.setAttribute('aria-pressed',String(card.dataset.lamp===id));
    const lamp=lamps[id];
    root.style.setProperty('--lamp-ink',lamp.color);
    detail.replaceChildren(node('span','lamp-action',lamp.action),
      node('span','lamp-growth','Ⅱ  '+lamp.ranks[0]+'　 ·　 Ⅲ  '+lamp.ranks[1]));
  };
  for(const [id,item] of Object.entries(lamps)){
    const card=button('lamp-card','',()=>{focus(id);chime(item.sound)});
    card.style.setProperty('--light',item.color);
    card.dataset.lamp=id;
    const frame=node('span','lamp-image');frame.append(lampArt(id));
    card.append(frame,node('strong','lamp-name',item.name),node('small','lamp-style',item.style));
    cards.push(card);deck.append(card);
  }
  detail.setAttribute('aria-live','polite');
  const changeReadings=button('lamp-readings','말씀 '+chosen.length+' / 3  ·  편성',()=>change(selected));
  const start=button('lamp-embark',name+' 출발  ›',()=>enter(selected));
  const note=node('span','lamp-note','Ⅱ  불씨 2개 또는 교회 1곳\nⅢ  불씨 5개 또는 교회 3곳');
  bar.append(note,changeReadings,start);
  root.append(deck,detail,bar);focus(selected);
}

export function appendLampSummary(root,run){
  if(!hasLamp(run))return;
  const rank=lampRank(run),lamp=lamps[run.lamp];
  const panel=node('div','lamp-summary'),copy=node('div','lamp-text');
  copy.append(node('strong','',lamp.name+' '+levels[rank]+'  ·  불씨 '+run.lampTrials+'개'),
    node('span','',lamp.action),node('small','',rank===3?'불씨 3개마다 은혜 다시 뽑기 +1회':nextFlame(run)+' → '+lamp.ranks[rank-1]));
  panel.append(lampArt(run.lamp),copy);root.append(panel);
}

export function lampInstruments(hud,launch){
  const meter=node('div','lamp-meter'),seal=node('div','lamp-seal'),caption=node('span','lamp-caption');
  const quick=button('lamp-quick','',launch);
  const banner=node('div','victory-ribbon'),heading=node('strong','victory-title'),sub=node('span','victory-sub');
  banner.append(heading,sub);
  banner.setAttribute('role','status');
  meter.append(seal,caption);meter.hidden=quick.hidden=banner.hidden=true;
  hud.querySelector('.navigation').append(meter);
  hud.querySelector('#guidance').prepend(quick);
  hud.append(banner);
  let lastId,until=0;
  const update=(active,run,launchLabel,time)=>{
    quick.hidden=!launchLabel;
    if(launchLabel&&quick.textContent!==launchLabel)quick.textContent=launchLabel;
    if(!banner.hidden&&time>=until)banner.hidden=true;
    meter.hidden=!active;
    if(!active)return;
    if(active.id!==lastId){
      lastId=active.id;seal.replaceChildren(lampArt(lastId));
      meter.style.setProperty('--light',lamps[lastId].color);
    }
    const text=levels[lampRank(run)]+' · '+active.hint;
    if(caption.textContent!==text)caption.textContent=text;
    meter.dataset.ready=String(active.ready);
    meter.style.setProperty('--fill',Math.round(active.ratio*360)+'deg');
  };
  function victory(title,line,kind,now,duration){
    until=now+duration;
    heading.textContent=title;sub.textContent=line;
    banner.dataset.grade=kind;banner.hidden=false;
    banner.style.setProperty('--time',duration+'s');
  }
  function ignite(){
    if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
      seal.animate?.([{filter:'brightness(2.2)',transform:'scale(1.18)'},{filter:'brightness(1)',transform:'scale(1)'}],{duration:350});
  }
  return {update,ignite,victory,reset(){banner.hidden=meter.hidden=quick.hidden=true}};
}

// Rings are drawn on the floor itself so their perimeter matches the
// simulation even when a moving target shifts the camera.
function circle(g,p,r,y,segments,phase,color,weight,filled=segments){
  for(let i=0;i<segments;i++){
    const a=phase+2*Math.PI*i/segments,b=a+2*Math.PI/segments;
    g.beam(p.x+r*Math.sin(a),y,p.z+r*Math.cos(a),p.x+r*Math.sin(b),y,p.z+r*Math.cos(b),
      weight,i<filled?color:'#8a7356');
  }
}
export function drawTrial(g,t,time,hero){
  if(!t||t.id==='rush'||t.won)return;
  const path=t.id==='path',p=t.stations[path?t.step:0],radius=trials[t.id].radius;
  const fire='#fff0ac',gold='#ffba48',inside=Math.hypot(hero.x-p.x,hero.z-p.z)<=radius;
  const gap=Math.hypot(hero.x-p.x,hero.z-p.z);
  if(gap>radius+1){
    const x=(p.x-hero.x)/gap,z=(p.z-hero.z)/gap;
    for(let j=0;j<2;j++){
      const d=1.17+j*.36;
      for(const sign of [-1,1])g.beam(hero.x+x*d+sign*z*.15,.11,hero.z+z*d-sign*x*.15,
        hero.x+x*(d+.17),.11,hero.z+z*(d+.17),.044,j?fire:gold);
    }
  }
  if(!g.inView(p.x,p.z,radius+.5,1.5))return;
  circle(g,p,radius,.10,28,0,inside?'#fff7d1':gold,.047);
  if(!path)circle(g,p,radius-.13,.12,32,Math.PI,fire,.079,Math.round(8*t.step));
  for(let i=0;i<6;i++){
    const a=time*.48+Math.PI*i/3;
    const x=p.x+Math.sin(a)*radius,z=p.z+Math.cos(a)*radius;
    g.ball(x,.17+.045*Math.sin(time*4+i),z,.049,.095,.049,fire);
  }
  if(path){
    const h=.68+.1*Math.sin(time*3);
    g.taper(p.x,h,p.z,.20,.005,.51,gold,6);
    g.taper(p.x,h-.36,p.z,.015,.20,.23,fire,6);
    g.ball(p.x,h-.09,p.z,.13,.22,.13,fire);
  }
}
export function drawVictory(g,point,age,major){
  if(age<0||age>1.1||!g.inView(point.x,point.z,4,2))return;
  const k=age/1.1,fade=1-k;
  if(k<.72)circle(g,point,(major?3.5:2)*(1-(1-k)**4),.10,30,0,major?'#ffdc83':'#89eddd',.056*fade);
  const n=major?19:9;
  for(let i=0;i<n;i++){
    const a=i*2.4,r=(.35+.37*(i%6))*(1-fade**3),s=.048*fade;
    const x=point.x+Math.cos(a)*r,z=point.z+Math.sin(a)*r,y=.2+k*(1.6+i%4*.51);
    g.beam(x,y,z,x,y+(.12+.10*(i%3))*fade,z,s,i%3?'#ffedaa':'#94fbe2');
  }
}

// Only offer visible neighbouring doors. The main route is the same one
// marked on the minimap. Side rooms keep their identity until discovered.
export function forkButtons(root,options,go){
  root.replaceChildren();
  for(const {door,task,title,detail} of options){
    const route=button('route-choice','',()=>go(door));
    route.dataset.path=task?'ember':'road';
    route.append(node('small','',title),node('span','',detail+'  ›'));
    root.append(route);
  }
}
