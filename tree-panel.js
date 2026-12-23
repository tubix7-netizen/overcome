import {paintedIcon,paintedRelic} from './item-art.js';
import {CAMPAIGN} from './campaign.js';
import {boughs,carryFruit,fruitCapacity,fruitSlots,fruits,heldFruits,limbs,nodeRank,nodeStatus,
  pourLot,resetTree,treeOffers,treeNode,treeWater,trunkNodes} from './tree.js';
import {paintTree,startMotes} from './tree-view.js';

const motifs={id:'skill-motifs',columns:5,rows:5,keys:[
  'fire','frost','light','lightning','burst','pierce','split','unlock','control','tempo',
  'focus','saddle','heart','chalice','river','branch','dash','shield','echo','weapon',
  'pomegranate','grapes','oliveWreath','vellum','wheatsheaf']};
const awakenings={id:'skill-awakenings',columns:4,rows:3,keys:[
  'major-rift','major-gravity','major-stars','major-reprisal','link-fault','link-orbit','link-refuge','link-collapse',
  'link-escort','link-scatter','discipline-script','discipline-counter']};
const relics={id:'relics',columns:6,rows:6,keys:[
  'echo','cinder','dove','clay','sling','flint','mannaJar','lampOil','pitcher','balm','almond','hyssop','staff','pearl','linen','plumb',
  'sandal','lampstand','brazier','mantle','jaw','psalm','hail','crown','reed','mace','star','spirit','gold','prism','locks','chest',
  'trumpet','ramHorn','lamp','saddle']};
const callings={sword:'검사',greatsword:'전사',bow:'궁수',scales:'마법사',wand:'소환술사'};
export function treeIcon(source){
  const [kind,key]=source.split(':');
  return (kind==='skill'?paintedIcon(motifs,key,'reward-icon ability-art'):kind==='awaken'?paintedIcon(awakenings,key,'reward-icon ability-art'):paintedIcon(relics,key)||paintedRelic(key))||paintedRelic('light');
}
const churchName=id=>CAMPAIGN[id]?.name||'';
const make=(tag,className,text)=>{const n=document.createElement(tag);if(className)n.className=className;if(text)n.textContent=text;return n};
const drop=()=>{const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 16 20');svg.setAttribute('class','tree-drop');svg.setAttribute('aria-hidden','true');
  svg.innerHTML='<path d="M8 1Q14 9 14 13A6 6 0 0 1 2 13Q2 9 8 1Z" fill="#58cfe8" stroke="#dffaff" stroke-width="1.3"/><path d="M5 13q0 3 3 4" fill="none" stroke="#f4ffff" stroke-width="1.4" stroke-linecap="round"/>';return svg};

const sections=[['fruits','열두 열매'],['bough','직업 가지'],['trunk','뿌리와 줄기']];

export function showTree(root,state,{canEdit,onChange,still=false,open}={}){
  let picked=null,view=boughs[state.run.weapon]?state.run.weapon:'sword',confirming=false;
  const board=make('section','tree-board'),stage=make('div','tree-stage'),scroll=make('div','tree-scroll'),paper=make('div','tree-paper');
  const canvas=make('canvas','tree-paint'),air=make('canvas','tree-air'),nav=make('nav','tree-nav');
  canvas.setAttribute('aria-hidden','true');air.setAttribute('aria-hidden','true');
  nav.setAttribute('aria-label','생명나무의 구역');
  const info=make('aside','tree-info');info.setAttribute('aria-live','polite');
  const floors={};
  paper.append(canvas);
  const tabs=sections.map(([id,label])=>{
    const floor=floors[id]=make('div','tree-floor');floor.dataset.floor=id;floor.setAttribute('role','group');floor.setAttribute('aria-label',label);paper.append(floor);
    const tab=make('button','tree-tab',label);tab.type='button';tab.dataset.floor=id;tab.onclick=()=>go(id,true);nav.append(tab);return tab;
  });
  scroll.append(paper);stage.append(scroll,air,nav);board.append(stage,info);root.append(board);
  const motes=startMotes(air,still);
  const go=(id,smooth)=>scroll.scrollTo({top:sections.findIndex(([key])=>key===id)*scroll.clientHeight,behavior:smooth&&!still?'smooth':'instant'});
  const here=()=>sections[Math.max(0,Math.min(2,Math.round(scroll.scrollTop/Math.max(1,scroll.clientHeight))))][0];
  const mark=()=>{const id=here();for(const tab of tabs)tab.setAttribute('aria-current',String(tab.dataset.floor===id))};
  scroll.onscroll=mark;

  const buttons=new Map();
  function place(floor,key,at,icon,label,pick){
    const b=make('button','tree-node');b.type='button';b.style.left=at[0]+'%';b.style.bottom=at[1]+'%';
    const disc=make('span','tree-disc');disc.append(treeIcon(icon));
    b.append(disc,make('span','tree-pips'),make('span','tree-label',label));
    b.onclick=pick;floor.append(b);buttons.set(key,b);return b;
  }
  function build(){
    buttons.clear();for(const floor of Object.values(floors))floor.replaceChildren();
    for(const [id,limb] of Object.entries(limbs)){
      const crest=make('span','tree-crest',limb.name);crest.append(make('small','',limb.hint));
      crest.style.left=(limb.nodes[0].at[0])+'%';crest.style.setProperty('--sap',limb.color);crest.dataset.limb=id;floors.trunk.append(crest);
      for(const n of limb.nodes)place(floors.trunk,n.id,n.at,n.icon,n.name,()=>select('node',n.id)).style.setProperty('--sap',limb.color);
    }
    const shown=boughs[view];
    const strip=make('div','tree-callings');
    for(const [weapon,name] of Object.entries(callings)){
      const chip=make('button','tree-calling',name);chip.type='button';chip.setAttribute('aria-pressed',String(weapon===view));
      if(weapon===state.run.weapon)chip.dataset.own='';
      chip.onclick=()=>{view=weapon;picked=null;build();refresh()};strip.append(chip);
    }
    floors.bough.append(strip);
    for(const n of shown.nodes)place(floors.bough,n.id,n.at,n.icon,n.name,()=>select('node',n.id)).style.setProperty('--sap',shown.color);
    for(const f of fruits)place(floors.fruits,'fruit:'+f.id,f.at,f.icon,f.name,()=>select('fruit',f.id)).classList.add('tree-fruit');
    floors.fruits.append(make('div','tree-basket'));
  }
  function select(kind,id){picked={kind,id};confirming=false;refresh(false)}
  function paint(){
    const width=scroll.clientWidth,inner=floors.trunk.clientWidth,height=scroll.clientHeight;
    if(!width||!height)return;
    const own=view===state.run.weapon;
    paintTree(canvas,{width,inner,height,weapon:view,ratio:Math.min(2,globalThis.devicePixelRatio||1),
      rank:id=>trunkNodes.includes(treeNode(id))||own?nodeRank(state,id):0,held:heldFruits(state),owned:state.promises});
  }
  function refresh(repaint=true){
    const held=heldFruits(state),slots=fruitCapacity(state),offers=treeOffers(state);
    for(const [key,b] of buttons){
      if(key.startsWith('fruit:')){
        const id=key.slice(6),owned=state.promises.includes(id);
        b.dataset.state=held.includes(id)?'grown':owned?'ready':'locked';b.disabled=false;
        b.setAttribute('aria-pressed',String(picked?.kind==='fruit'&&picked.id===id));
        b.setAttribute('aria-label',fruits.find(f=>f.id===id).name+(held.includes(id)?' · 품음':owned?' · 받음':' · 아직 받지 못함'));
        continue;
      }
      const status=nodeStatus(state,key),{node:n,rank,max}=status;
      b.dataset.state=rank>=max?'full':rank?'grown':offers.includes(key)?'ready':'locked';
      b.classList.toggle('tree-offered',offers.includes(key));
      if(status.rival)b.dataset.state='closed';
      b.classList.toggle('tree-crown',!!n.crown);
      b.setAttribute('aria-pressed',String(picked?.kind==='node'&&picked.id===key));
      b.setAttribute('aria-label',n.name+' '+rank+' / '+max);
      b.querySelector('.tree-pips').replaceChildren(...Array.from({length:max},(_,i)=>{const pip=make('i');if(i<rank)pip.className='on';return pip}));
    }
    const basket=floors.fruits.querySelector('.tree-basket');
    basket.replaceChildren(make('strong','','품은 열매 '+held.length+' / '+slots));
    fruitSlots.forEach((need,i)=>{
      const cup=make('span','tree-cup');const f=fruits.find(entry=>entry.id===held[i]);
      if(f){cup.append(treeIcon(f.icon));cup.dataset.filled=''}else if(i<slots)cup.textContent='＋';else{cup.textContent=need;cup.dataset.sealed='';cup.title='생명수 '+need+' 이상 부으면 열립니다'}
      basket.append(cup);
    });
    describe();mark();
    if(repaint)paint();
  }
  function command(label,run,className='tree-pour',disabled=false){
    const b=make('button',className,label);b.type='button';b.disabled=disabled;b.onclick=run;return b;
  }
  function changed(key,color){
    onChange?.();confirming=false;refresh();
    const b=buttons.get(key);
    if(b&&color){
      const a=b.getBoundingClientRect(),o=air.getBoundingClientRect();
      const sx=air.clientWidth/(o.width||1);motes.splash((a.left+a.width/2-o.left)*sx,(a.top+a.height*.36-o.top)*sx,color);
      b.classList.remove('tree-bloom');void b.offsetWidth;b.classList.add('tree-bloom');
    }
  }
  function describe(){
    const water=treeWater(state),purse=make('div','tree-purse');
    purse.append(drop(),make('strong','',String(water.left)),make('span','','남은 생명수'),make('small','','부은 물 '+water.used+' / '+water.total));
    const editable=canEdit();
    const body=make('div','tree-detail'),foot=make('div','tree-actions');
    if(!picked)overview(body,water);
    else if(picked.kind==='fruit')fruitDetail(body,foot,editable);
    else nodeDetail(body,foot,editable);
    if(!editable)foot.append(make('p','tree-note','전투 중에는 살펴보기만 할 수 있습니다.'));
    else if(!picked&&water.used){
      if(!confirming)foot.append(command('부은 생명수 모두 거두기',()=>{confirming=true;describe()},'tree-draw'));
      else foot.append(make('p','tree-note','생명수는 그대로 돌아옵니다. 모두 거둘까요?'),
        command('모두 거두기',()=>{resetTree(state);changed()},'tree-pour'),command('그대로 두기',()=>{confirming=false;describe()},'tree-draw'));
    }
    info.replaceChildren(purse,body,foot);
  }
  function overview(body,water){
    const lines=water.total?[]:['교회의 보스를 이기면 생명수를 얻습니다. 처음 정화한 교회에서는 셋, 다시 찾은 교회와 마지막 순례에서는 둘을 얻습니다.'];
    const verse=make('blockquote','tree-verse');
    verse.append(make('p','','“길 가운데로 흐르더라 강 좌우에 생명나무가 있어 열 두가지 실과를 맺히되 달마다 그 실과를 맺히고”'),make('cite','','계 22:2'));
    body.append(verse);
    for(const line of lines)body.append(make('p','',line));
    const offers=canEdit()?treeOffers(state):[];
    if(offers.length){
      const lot=make('div','tree-lot');lot.append(make('strong','','제비로 나온 가지'));
      for(const id of offers){
        const n=treeNode(id),b=make('button','tree-offer');b.type='button';b.dataset.offer=id;
        b.style.setProperty('--sap',(Object.values(limbs).find(l=>l.nodes.includes(n))||boughs[state.run.weapon]).color);
        b.append(treeIcon(n.icon),make('span','',n.name),make('small','',n.lines[nodeRank(state,id)]));
        b.onclick=()=>{go(trunkNodes.includes(n)?'trunk':'bough',true);if(!trunkNodes.includes(n)&&view!==state.run.weapon){view=state.run.weapon;build()}select('node',id);refresh()};lot.append(b);
      }
      body.append(lot);
    }
    const list=make('dl','tree-sum');
    const poured=nodes=>nodes.reduce((sum,n)=>sum+nodeRank(state,n.id)*n.cost,0);
    for(const [name,nodes,color] of [...Object.values(limbs).map(l=>[l.name,l.nodes,l.color]),[boughs[state.run.weapon].name,boughs[state.run.weapon].nodes,boughs[state.run.weapon].color]]){
      const row=make('div');row.style.setProperty('--sap',color);row.append(make('dt','',name),make('dd','',String(poured(nodes))));list.append(row);
    }
    body.append(list,make('p','tree-tip',water.left?treeOffers(state).length?'부을 때마다 제비로 새 가지 셋이 나옵니다.':'생명수가 하나 더 있어야 다음 가지에 부을 수 있습니다.':water.total>=water.full?'나무가 다 자랐습니다. 앞으로 얻는 생명수는 달란트가 됩니다.':'마디를 누르면 효과를 볼 수 있습니다.'));
  }
  function heading(body,icon,name,sub,color){
    const head=make('header','tree-head');head.style.setProperty('--sap',color);
    const words=make('div');words.append(make('strong','',name),make('small','',sub));
    head.append(treeIcon(icon),words);body.append(head);
  }
  function verse(body,text,ref){
    const q=make('blockquote','tree-verse');q.append(make('p','','“'+text+'”'),make('cite','',ref));body.append(q);
  }
  function nodeDetail(body,foot,editable){
    const status=nodeStatus(state,picked.id),{node:n,rank,max,cost}=status;
    const home=Object.values(limbs).find(l=>l.nodes.includes(n))||Object.values(boughs).find(b=>b.nodes.includes(n));
    heading(body,n.icon,n.name,home.name+(n.crown?' · 열매 가지':'')+(max>1?' · '+rank+' / '+max:''),home.color);
    const list=make('ol','tree-ranks');
    n.lines.forEach((line,i)=>{const row=make('li','',line);row.dataset.on=String(i<rank);if(i===rank)row.dataset.next='';list.append(row)});
    body.append(list);
    if(n.rival){
      const other=treeNode(n.rival);
      const row=make('p','tree-rival','둘 중 하나만 · '+other.name);row.append(make('small','',other.lines[0]));body.append(row);
    }
    verse(body,n.verse,n.ref);
    if(status.reason)foot.append(make('p','tree-note',status.reason));
    if(!editable||status.other)return;
    const row=make('div','tree-pair');
    const offered=treeOffers(state).includes(n.id);
    if(rank<max)row.append(command('생명수 '+cost+' 붓기',()=>{if(pourLot(state,n.id)){picked=null;changed(n.id,home.color)}},'tree-pour',!offered));
    if(rank<max&&!offered&&!status.reason)foot.append(make('p','tree-note','이번 제비에 나온 가지가 아닙니다. 빛나는 가지 가운데 하나에 부을 수 있습니다.'));
    foot.append(row);
  }
  function fruitDetail(body,foot,editable){
    const f=fruits.find(entry=>entry.id===picked.id),owned=state.promises.includes(f.id),held=heldFruits(state),slots=fruitCapacity(state);
    heading(body,f.icon,f.name,churchName(f.church)+' · '+f.ref,'#ffe292');
    const list=make('ol','tree-ranks'),row=make('li','',f.line);row.dataset.on=String(held.includes(f.id));list.append(row);body.append(list);
    body.append(make('p','tree-tip',f.verse));
    if(!owned){foot.append(make('p','tree-note',churchName(f.church)+' 교회의 보스가 남기는 복입니다. 받으면 이 열매가 열립니다.'));return}
    if(!editable)return;
    if(held.includes(f.id))foot.append(command('내려놓기',()=>{carryFruit(state,f.id);changed('fruit:'+f.id)},'tree-draw'));
    else{
      const full=held.length>=slots,next=fruitSlots[slots];
      if(full)foot.append(make('p','tree-note',slots<fruitSlots.length?'빈자리가 없습니다. 생명수를 모두 '+next+' 부으면 자리가 하나 더 열립니다.':'세 자리가 모두 찼습니다. 하나를 내려놓고 고르세요.'));
      foot.append(command('열매 품기',()=>{if(carryFruit(state,f.id))changed('fruit:'+f.id,'#ffe292')},'tree-pour',full));
    }
  }
  build();
  const settle=()=>{if(!scroll.clientHeight){requestAnimationFrame(settle);return}go(open||'trunk',false);refresh()};
  settle();
  if(typeof ResizeObserver==='function'){
    let size='';
    const watch=new ResizeObserver(()=>{
      if(!board.isConnected){watch.disconnect();return}
      const now=scroll.clientWidth+'x'+scroll.clientHeight;if(now===size)return;
      const keep=here();size=now;go(keep,false);paint();
    });
    watch.observe(scroll);
  }
}
