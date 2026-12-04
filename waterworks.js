import {roomRandom} from './pilgrimage-economy.js';
import {potions} from './potions.js';
import {relicIcon} from './reward-icons.js';

const north=0,east=1,south=2,west=3;
const gateCount=3;
const sideNames=['위','오른쪽','아래','왼쪽'];
const sideKeys=['north','east','south','west'];

export function normalizeWaterworksTurns(values){
  if(!Array.isArray(values)||values.length!==gateCount)return null;
  const turns=Array.from(values);
  return turns.every(turn=>Number.isInteger(turn)&&turn>=0&&turn<4)?turns:null;
}

export function waterworksProgress(room,seed=room?.layoutSeed){
  const turns=normalizeWaterworksTurns(room?.waterworksTurns)??[0,0,0];
  const random=roomRandom(seed,'waterworks channel');
  const inlet=random()<.5?north:south,outlet=random()<.5?north:south;
  const paths=[[inlet,east],[west,east],[west,outlet]];
  const offsets=[1+Math.floor(random()*3),random()<.5?1:3,1+Math.floor(random()*3)];
  let flow=true;
  const gates=paths.map(([entry,exit],index)=>{
    const ports=[entry,exit].map(port=>(port+offsets[index]+turns[index])%4);
    const wet=flow&&ports.includes(entry);
    flow=wet&&ports.includes(exit);
    return {ports,wet,connected:flow};
  });
  return {seed,turns,gates,inlet,outlet,connected:gates.filter(gate=>gate.connected).length,complete:flow};
}

export function turnWaterworks(progress,index){
  if(!progress||progress.complete||!Number.isInteger(index)||index<0||index>=gateCount)return null;
  const turns=normalizeWaterworksTurns(progress.turns);
  if(!turns)return null;
  turns[index]=(turns[index]+1)%4;
  return waterworksProgress({waterworksTurns:turns},progress.seed);
}

export function waterworksReward(maxHp,choice){
  const health=Number.isFinite(maxHp)?Math.max(0,maxHp):0;
  if(choice==='replenish')return {heal:Math.ceil(health*.40),potions:2,wards:0,dust:0};
  if(choice==='supply')return {heal:0,potions:0,wards:2,dust:3};
  return null;
}

function element(tag,className,text){
  const el=document.createElement(tag);
  if(className)el.className=className;
  if(text)el.textContent=text;
  return el;
}

export function showWaterworks(root,{progress,maxHp,damage=0,onTurn,onClaim}){
  const layout=element('section','waterworks');
  const board=element('div','waterworks-board');
  board.setAttribute('role','group');
  board.setAttribute('aria-label','수문 연결 · 수원은 첫 수문의 '+sideNames[progress.inlet]+', 출구는 마지막 수문의 '+sideNames[progress.outlet]);
  const status=element('p','waterworks-status');
  status.setAttribute('role','status');
  function terminal(className,label,side){
    const node=element('div','waterworks-terminal '+className);
    node.dataset.side=sideKeys[side];
    node.append(element('span','waterworks-basin'),element('span','waterworks-terminal-label',label));
    return node;
  }
  const inlet=terminal('waterworks-inlet','수원',progress.inlet);
  const outlet=terminal('waterworks-outlet','출구',progress.outlet);
  const gates=progress.gates.map((gate,index)=>{
    const button=element('button','waterworks-gate');
    button.type='button';
    button.dataset.gate=String(index);
    button.style.gridColumn=String(index+1);
    const ports=sideKeys.map(side=>{
      const port=element('span','waterworks-port');
      port.dataset.side=side;
      return port;
    });
    const cap=element('span','waterworks-cap','↻');
    cap.setAttribute('aria-hidden','true');
    button.append(...ports,cap);
    button.onclick=()=>{
      const updated=onTurn(index);
      if(!updated)return;
      const focusReward=updated.complete&&document.activeElement===button;
      progress=updated;draw();
      if(focusReward)picks[0].focus({preventScroll:true});
    };
    return {button,ports,cap};
  });
  board.append(inlet,...gates.map(gate=>gate.button),outlet);
  const options=element('div','waterworks-rewards');
  options.setAttribute('role','group');
  options.setAttribute('aria-label','수로 보상');
  const picks=[['replenish','회복 물자'],['supply','방어 보급']].map(([choice,title])=>{
    const reward=waterworksReward(maxHp,choice);
    const potion=reward.potions?'heal':'ward';
    const button=element('button','waterworks-option');
    button.type='button';
    button.dataset.reward=choice;
    const notes=[potions[potion].name+' '+(reward.potions||reward.wards)+'개'];
    if(reward.heal&&damage>0)notes.unshift('생명 '+Math.min(damage,reward.heal)+' 회복');
    if(reward.dust)notes.push('정금 '+reward.dust+'개');
    const copy=element('span','waterworks-option-copy');
    copy.append(element('strong','',title),element('small','',notes.join(' · ')));
    button.append(relicIcon('potion-'+potion),copy);
    button.onclick=()=>{if(progress.complete)onClaim(choice)};
    options.append(button);
    return button;
  });
  function draw(){
    layout.dataset.complete=String(progress.complete);
    status.textContent=progress.complete?'물이 이어졌습니다. 보상을 고르세요.':
      '수문을 눌러 물길을 이으세요. '+progress.connected+' / '+gateCount+' 연결';
    for(const [index,{button,ports,cap}] of gates.entries()){
      const gate=progress.gates[index];
      button.dataset.wet=String(gate.wet);
      button.dataset.connected=String(gate.connected);
      button.disabled=progress.complete;
      button.setAttribute('aria-label','수문 '+(index+1)+' · '+gate.ports.map(port=>sideNames[port]).join(', ')+' 연결');
      cap.textContent=progress.complete?'✓':'↻';
      for(const [port,line] of ports.entries())line.hidden=!gate.ports.includes(port);
    }
    for(const pick of picks)pick.disabled=!progress.complete;
  }
  layout.append(board,status,options);
  root.append(layout);
  draw();
}
