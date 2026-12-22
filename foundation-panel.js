import {paintedIcon} from './item-art.js';
import {arrangeStones,cityBlessing,cityGates,foundationStone,foundationStones,gateSides,litStones,openGates,placeStone,
  rankFor,stoneCount,stoneRanks,stoneSteps,wholeStone} from './foundation.js';
import {startMotes} from './tree-view.js';

const atlas={id:'foundation-stones',columns:4,rows:3,keys:foundationStones.map(s=>s.id)};
export const stoneIcon=(id,className='reward-icon')=>paintedIcon(atlas,id,className);
const make=(tag,className,text)=>{const n=document.createElement(tag);if(className)n.className=className;if(text!==undefined)n.textContent=text;return n};
// The wall is a square with three stones to a side, as the city is measured.
const wall={north:[[32,11],[50,11],[68,11]],south:[[32,87.5],[50,87.5],[68,87.5]],west:[[9,22],[9,49],[9,76]],east:[[91,22],[91,49],[91,76]]};
const mouth={north:[50,27],south:[50,73.5],west:[27.5,49],east:[72.5,49]};
const favourites={sword:'east',bow:'east',greatsword:'south',scales:'north',wand:'north'};

export function showFoundation(root,state,{seats,canEdit,onChange,weapon,still=false}){
  let picked=null;
  const board=make('section','tree-board foundation-board'),stage=make('div','tree-stage foundation-stage');
  const paint=make('canvas','foundation-lines'),city=make('div','foundation-city'),air=make('canvas','tree-air');
  for(const c of [paint,air])c.setAttribute('aria-hidden','true');
  const info=make('aside','tree-info');info.setAttribute('aria-live','polite');
  stage.append(paint,city);
  const buttons=new Map(),plates=new Map();
  for(const side of gateSides){
    const gate=cityGates[side],plate=make('button','foundation-gate');
    plate.type='button';plate.dataset.side=side;plate.style.setProperty('--gem',gate.color);
    plate.append(make('strong','',gate.name),make('span','',gate.title));
    plate.onclick=()=>{picked={side};refresh()};stage.append(plate);plates.set(side,plate);
    foundationStones.filter(s=>s.side===side).forEach((s,i)=>{
      const [x,y]=wall[side][i],b=make('button','foundation-stone');
      b.type='button';b.dataset.side=side;b.style.left=x+'%';b.style.top=y+'%';b.style.setProperty('--gem',s.color);
      const disc=make('span','foundation-disc');disc.append(stoneIcon(s.id));
      b.append(disc,make('span','foundation-label',s.name));
      b.onclick=()=>{picked={id:s.id};refresh()};stage.append(b);buttons.set(s.id,b);
    });
  }
  stage.append(air);board.append(stage,info);root.append(board);
  const motes=startMotes(air,still);

  function lines(){
    const w=stage.clientWidth,h=stage.clientHeight,ratio=Math.min(2,globalThis.devicePixelRatio||1);
    if(!w||!h)return;
    paint.width=w*ratio;paint.height=h*ratio;
    const g=paint.getContext('2d'),lit=new Set(litStones(state,seats())),gates=openGates(state,seats())||{};
    g.setTransform(ratio,0,0,ratio,0,0);g.clearRect(0,0,w,h);
    const at=([x,y])=>[w*x/100,h*y/100];
    // Foundation courses: a gold square with one bay behind every stone.
    const [l,t]=at([9,9.5]),[r,b]=at([91,86]);
    g.lineJoin='round';
    for(const [grow,width,color] of [[0,13,'#07131f'],[0,9,'#2f3b46'],[0,6.5,'#1c2a36']]){g.strokeStyle=color;g.lineWidth=width;g.strokeRect(l-grow,t-grow,r-l+grow*2,b-t+grow*2)}
    for(const off of [-5,5]){g.strokeStyle='#b89458';g.lineWidth=1;g.strokeRect(l-off,t-off,r-l+off*2,b-t+off*2)}
    g.fillStyle='#98835a';
    for(let i=0;i<=22;i++)for(const y of [t,b])g.fillRect(l+(r-l)*i/22-.5,y-4.5,1,9);
    for(let i=0;i<=14;i++)for(const x of [l,r])g.fillRect(x-4.5,t+(b-t)*i/14-.5,9,1);
    g.lineCap='round';
    for(const side of gateSides){
      const end=at(mouth[side]),open=!!gates[side];
      foundationStones.filter(s=>s.side===side).forEach((s,i)=>{
        const [x,y]=at(wall[side][i]),on=lit.has(s.id),vertical=side==='north'||side==='south';
        const curve=()=>{g.beginPath();g.moveTo(x,y);if(vertical)g.bezierCurveTo(x,(y+end[1])/2,end[0],(y+end[1])/2,end[0],end[1]);else g.bezierCurveTo((x+end[0])/2,y,(x+end[0])/2,end[1],end[0],end[1])};
        curve();g.strokeStyle='#081420';g.lineWidth=7;g.globalAlpha=.8;g.stroke();
        curve();g.strokeStyle=on?s.color:'#4a5864';g.lineWidth=on?3.2:2;g.globalAlpha=on?.85:.7;
        if(on){g.shadowColor=s.color;g.shadowBlur=13}g.stroke();g.shadowBlur=0;
        if(on){curve();g.strokeStyle='#fffdf0';g.lineWidth=1;g.globalAlpha=open?1:.65;g.stroke()}
        g.globalAlpha=1;
      });
    }
  }
  const command=(label,run,className='tree-pour',disabled=false)=>{const b=make('button',className,label);b.type='button';b.disabled=disabled;b.onclick=run;return b};
  const sideStones=side=>foundationStones.filter(s=>s.side===side);
  function changed(id){
    onChange?.();refresh();
    const b=id&&buttons.get(id);
    if(b){
      const a=b.querySelector('.foundation-disc').getBoundingClientRect(),o=air.getBoundingClientRect(),k=air.clientWidth/(o.width||1);
      motes.splash((a.left+a.width/2-o.left)*k,(a.top+a.height/2-o.top)*k,foundationStone(id).color);
      b.classList.remove('tree-bloom');void b.offsetWidth;b.classList.add('tree-bloom');
    }
  }
  function refresh(){
    const capacity=seats(),lit=litStones(state,capacity),set=new Set(lit),gates=openGates(state,capacity)||{};
    for(const s of foundationStones){
      const b=buttons.get(s.id),count=stoneCount(state,s.id),rank=rankFor(count);
      b.dataset.state=set.has(s.id)?'lit':count?'owned':'missing';b.dataset.rank=rank;
      b.setAttribute('aria-pressed',String(picked?.id===s.id));
      b.setAttribute('aria-label',s.name+(count?' · '+stoneRanks[rank-1]+(set.has(s.id)?' · 성벽에 놓임':' · 보관 중'):' · 아직 찾지 못함'));
    }
    for(const [side,plate] of plates){
      const on=sideStones(side).filter(s=>set.has(s.id)).length;
      plate.toggleAttribute('data-open',!!gates[side]);plate.setAttribute('aria-pressed',String(picked?.side===side));
      plate.setAttribute('aria-label',cityGates[side].name+' '+cityGates[side].title+' · '+(gates[side]?'열림':on+' / 3'));
    }
    city.dataset.gates=gateSides.filter(side=>gates[side]).length;
    lines();describe(capacity,lit,gates);
  }
  function verse(body,text,ref){const q=make('blockquote','tree-verse');q.append(make('p','','“'+text+'”'),make('cite','',ref));body.append(q)}
  function describe(capacity,lit,gates){
    const purse=make('div','tree-purse foundation-purse'),body=make('div','tree-detail'),foot=make('div','tree-actions'),editable=canEdit();
    purse.append(make('strong','',lit.length+' / '+capacity),make('span','','기초석 자리'),make('small','','착용 장비가 엽니다'));
    if(picked?.id)stoneDetail(body,foot,editable,capacity,lit,gates);
    else if(picked?.side)gateDetail(body,gates,new Set(lit));
    else overview(body,foot,editable,capacity,lit,gates);
    if(!editable)foot.append(make('p','tree-note','전투 중에는 살펴보기만 할 수 있습니다.'));
    info.replaceChildren(purse,body,foot);
  }
  function overview(body,foot,editable,capacity,lit,gates){
    const set=new Set(lit),owned=foundationStones.filter(s=>stoneCount(state,s.id));
    if(!owned.length)verse(body,'그 성의 성곽의 기초석은 각색 보석으로 꾸몄는데','계 21:19');
    const list=make('div','foundation-gates');
    for(const side of gateSides){
      const gate=cityGates[side],row=make('button','foundation-row');row.type='button';row.style.setProperty('--gem',gate.color);row.toggleAttribute('data-open',!!gates[side]);
      const dots=make('span','foundation-dots');
      for(const s of sideStones(side)){const dot=make('i');dot.style.setProperty('--gem',s.color);if(set.has(s.id))dot.className='on';dots.append(dot)}
      row.append(make('strong','',gate.name),dots,make('span','',gate.effect));row.onclick=()=>{picked={side};refresh()};list.append(row);
    }
    body.append(list);
    if(gates.city)body.append(make('p','tree-rival',cityBlessing.title+' · '+cityBlessing.effect));
    body.append(make('p','tree-tip',!owned.length?'정예와 보스가 기초석을 남깁니다. 한 번 얻은 돌은 다음 여정에도 남습니다.':
      capacity?'한쪽 문의 돌 셋을 모두 올리면 그 문이 열립니다.':'희귀 이상 장비를 착용하면 자리가 열립니다. 희귀·영웅 1곳, 전설·세트·초월 2곳, 태초 3곳입니다.'));
    if(editable&&owned.length&&capacity)foot.append(command('알맞게 놓기',()=>{
      const first=favourites[weapon]||'east';arrangeStones(state,capacity,[first,...gateSides.filter(side=>side!==first)]);changed();
    }));
  }
  function heading(body,icon,name,sub,color){
    const head=make('header','tree-head');head.style.setProperty('--sap',color);
    const words=make('div');words.append(make('strong','',name),make('small','',sub));if(icon)head.append(icon);head.append(words);body.append(head);
  }
  function gateDetail(body,gates,set){
    const gate=cityGates[picked.side],open=!!gates[picked.side];
    heading(body,null,gate.name+' · '+gate.title,open?'열림':'돌 셋을 올리면 열립니다',gate.color);
    const list=make('ol','tree-ranks'),line=make('li','',gate.effect);line.dataset.on=String(open);list.append(line);body.append(list);
    const row=make('div','foundation-trio');
    for(const s of sideStones(picked.side)){
      const b=make('button','');b.type='button';b.style.setProperty('--gem',s.color);b.dataset.state=set.has(s.id)?'lit':stoneCount(state,s.id)?'owned':'missing';
      b.append(stoneIcon(s.id),make('span','',s.name));b.onclick=()=>{picked={id:s.id};refresh()};row.append(b);
    }
    body.append(row);
    verse(body,gate.verse,gate.ref);
    body.append(make('p',gates.city?'tree-rival':'tree-tip','네 문이 모두 열리면 · '+cityBlessing.effect));
  }
  function stoneDetail(body,foot,editable,capacity,lit,gates){
    const s=foundationStone(picked.id),count=stoneCount(state,s.id),rank=rankFor(count),on=lit.includes(s.id),gate=cityGates[s.side];
    const order=foundationStones.indexOf(s)+1;
    heading(body,stoneIcon(s.id),s.name,'기초석 '+order+' · '+gate.name+(rank?' · '+stoneRanks[rank-1]:''),s.color);
    const list=make('ol','tree-ranks');
    s.values.forEach((value,i)=>{
      const row=make('li','',stoneRanks[i]+' · '+s.label+' +'+s.format(value));row.dataset.on=String(on&&i===rank-1);if(i===rank)row.dataset.next='';
      if(i>=rank)row.append(make('small','',' ('+count+' / '+stoneSteps[i]+')'));list.append(row);
    });
    body.append(list);
    const meter=make('div','foundation-meter');meter.style.setProperty('--gem',s.color);meter.setAttribute('aria-label','모은 수 '+count+' / '+wholeStone);
    for(let i=0;i<wholeStone;i++){const pip=make('i',i<count?'on':'');if(stoneSteps.includes(i+1))pip.dataset.step='';meter.append(pip)}
    body.append(meter);
    const link=make('p','tree-rival',gate.name+' · '+gate.title+(gates[s.side]?' · 열림':''));link.append(make('small','',gate.effect));body.append(link);
    if(!count){foot.append(make('p','tree-note','정예와 보스가 남깁니다. 아직 없는 돌이 조금 더 자주 나옵니다.'));return}
    if(!editable)return;
    if(on)foot.append(command('성벽에서 내리기',()=>{if(placeStone(state,s.id,capacity))changed()},'tree-draw'));
    else{
      const full=lit.length>=capacity;
      if(full)foot.append(make('p','tree-note',capacity?'빈자리가 없습니다. 다른 돌을 내리거나 등급이 높은 장비를 착용하세요.':'희귀 이상 장비를 착용하면 자리가 열립니다.'));
      foot.append(command('성벽에 올리기',()=>{if(placeStone(state,s.id,capacity))changed(s.id)},'tree-pour',full));
    }
  }
  const settle=()=>{if(!stage.clientHeight){requestAnimationFrame(settle);return}refresh()};
  settle();
  if(typeof ResizeObserver==='function'){
    const watch=new ResizeObserver(()=>{if(!board.isConnected){watch.disconnect();return}lines()});watch.observe(stage);
  }
}
