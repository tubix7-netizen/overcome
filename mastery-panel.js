import {replayClass} from './quiet-dom.js';
import {treeIcon} from './tree-panel.js';
import {chooseLot,lotGrades,lotLore,lotOptions,lotPerk,lotRank,masteryPerk,masterySkill,redrawLot,chooseFork,forks,freePoints,gearRanks,masteryLine,masteryLore,masteryProgress,masterySkills,maxRank,openForks,raiseMastery,rankOf,resetMastery,spentPoints} from './mastery.js';
const make=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n};

// One screen, five tools: a touch on a tool spends a point, a touch on a fork
// chooses it. Nothing asks twice, because everything can be taken back.
export function showMastery(root,run,{items=[],locked=false,onChange}={}){
  const extra=gearRanks(items);
  let note='',struck='';
  function draw(){
    const state=masteryProgress(run),desk=make('div','mastery-desk');
    const head=make('header','mastery-head');
    const sum=make('div','mastery-points');sum.dataset.ready=String(state.points>0);
    sum.append(make('strong','',state.points),make('span','','남은 점수'));
    const words=make('p','mastery-note',note||(state.points?'키우고 싶은 스킬을 누르세요. 바로 강해집니다.':'적을 쓰러뜨려 막대를 채우면 점수를 얻습니다. “'+masteryLore.verse+'” ('+masteryLore.ref+')'));
    words.setAttribute('role','status');
    const bar=make('div','mastery-xp'),fill=make('i','');fill.style.width=100*state.xp/state.goal+'%';
    bar.append(fill,make('small','',state.full?'모두 단련했습니다':'다음 점수까지 '+(state.goal-state.xp)));
    const again=make('button','mastery-reset','다시 찍기');again.type='button';again.disabled=locked||!spentPoints(run);
    again.onclick=()=>{if(resetMastery(run)){note='모든 점수를 돌려받았습니다.';struck='';onChange?.('reset');draw()}};
    head.append(sum,words,again,bar);
    const list=make('div','mastery-list');
    for(const s of masterySkills){
      const own=run.mastery.ranks[s.id]||0,bonus=(extra[s.id]||0)+lotRank(run,s.id),rank=rankOf(run,s.id,extra),can=!locked&&state.points>0&&own<maxRank;
      const card=make('section','mastery-card');card.style.setProperty('--tool',s.color);card.dataset.id=s.id;
      const b=make('button','mastery-raise');b.type='button';b.setAttribute('aria-disabled',String(!can));b.dataset.can=String(can);
      const title=make('span','mastery-name');title.append(make('strong','',s.name),make('b','',own+(bonus?' +'+bonus:'')));
      if(bonus)title.lastChild.dataset.gear='yes';
      const pips=make('span','mastery-pips');
      for(let i=0;i<maxRank;i++){const p=make('i',i<own?'on':i<rank?'gear':'');if(forks.includes(i+1))p.classList.add('fork');pips.append(p)}
      const line=make('span','mastery-line',rank?masteryLine(s.id,rank):masteryLine(s.id,1)),next=can&&rank?make('em','','→ '+masteryLine(s.id,rank+1).match(/[+−]?\d+%/)[0]):null;
      if(!rank)line.dataset.dim='yes';if(next)line.append(' ',next);
      b.append(treeIcon(s.icon),title,pips,line,make('span','mastery-plus','+'));
      b.setAttribute('aria-label',s.name+' '+own+'단계'+(bonus?', 장비와 카드로 '+bonus+' 더':'')+'. '+line.textContent+(can?'. 누르면 한 단계 올립니다.':''));
      b.onclick=()=>{
        if(!can){note=locked?'싸움이 끝나면 찍을 수 있습니다.':own>=maxRank?s.name+'은(는) 끝까지 단련했습니다.':'남은 점수가 없습니다.';draw();return}
        if(!raiseMastery(run,s.id))return;
        const now=rankOf(run,s.id,extra),fork=forks.includes(now)&&!run.mastery.forks[s.id+forks.indexOf(now)];
        note=s.name+' '+(own+1)+'단계 · '+masteryLine(s.id,now)+(fork?' · 갈래가 열렸습니다. 하나를 고르세요.':'');
        struck=s.id;onChange?.(fork?'fork':'raise');draw();
      };
      card.append(b);
      s.tiers.forEach((pair,i)=>{
        const open=rank>=forks[i],row=make('div','mastery-fork');row.dataset.open=String(open);
        const pick=run.mastery.forks[s.id+i];if(open&&!pick)row.dataset.wait='yes';
        row.append(make('small','',open?pick?'':'하나를 고르세요':forks[i]+'단계에 열림'));
        for(const p of pair){
          const c=make('button','mastery-perk'),drawn=lotPerk(run,p.id);c.type='button';c.dataset.on=String(drawn||open&&pick===p.id);if(drawn)c.dataset.drawn='yes';c.dataset.perk=p.id;
          c.setAttribute('aria-pressed',c.dataset.on);
          c.append(treeIcon(p.icon),make('strong','',p.name));
          c.setAttribute('aria-label',p.name+'. '+p.words+(open?'':' '+forks[i]+'단계에 열립니다.'));
          c.onclick=()=>{
            note=p.name+' · '+p.words;
            if(drawn)note+=' (카드로 얻음)';
            else if(open&&!locked&&pick!==p.id&&chooseFork(run,s.id,i,p.id,extra)){struck=s.id;onChange?.('fork')}
            else if(!open)note+=' ('+s.name+' '+forks[i]+'단계에 열립니다)';
            draw();
          };
          row.append(c);
        }
        card.append(row);
      });
      if(struck===s.id)replayClass(card,'struck');
      list.append(card);
    }
    const top=root.querySelector('.mastery-list')?.scrollTop||0;
    desk.append(head,list);root.replaceChildren(desk);list.scrollTop=top;
  }
  draw();
}

// The bar along the foot of the screen, and the button that appears with a point.
export function createMasteryHud(hud,open){
  const bar=make('div','mastery-meter');bar.setAttribute('role','meter');bar.setAttribute('aria-label','단련');bar.setAttribute('aria-valuemin','0');
  const fill=make('i','');bar.append(fill);bar.hidden=true;
  const chip=make('button','mastery-chip');chip.type='button';chip.hidden=true;chip.dataset.sfx='none';
  const count=make('b',''),label=make('span','');chip.append(treeIcon('awaken:discipline-counter'),label,count);
  chip.addEventListener('click',e=>{e.stopPropagation();open()});
  hud.append(bar,chip);
  let seen='',shown='';
  return {
    meter:bar,chip,
    update(run,items,visible,fighting){
      if(bar.hidden===visible)bar.hidden=!visible;
      if(!visible){if(!chip.hidden){chip.hidden=true;shown='';hud.classList.remove('has-mastery')}return}
      const p=masteryProgress(run),key=p.level+'/'+p.xp;
      if(key!==seen){
        const rose=seen&&Number(seen.split('/')[0])<p.level;seen=key;
        fill.style.transform='scaleX('+p.xp/p.goal+')';
        bar.setAttribute('aria-valuemax',String(p.goal));bar.setAttribute('aria-valuenow',String(p.xp));
        if(rose)replayClass(bar,'rose');
      }
      const wait=p.points||fighting?0:openForks(run,gearRanks(items())).length;
      const next=(p.points||wait)+(p.points?'p':'f')+(fighting?'x':'');
      if(next===shown)return;
      shown=next;
      const on=!!(p.points||wait)&&!fighting;
      chip.hidden=!on;hud.classList.toggle('has-mastery',on);
      if(!on)return;
      label.textContent=p.points?'스킬 찍기':'갈래 고르기';count.textContent=p.points||wait;
      chip.title='C · 단련';chip.setAttribute('aria-label',(p.points?'단련 점수 ':'고를 수 있는 갈래 ')+(p.points||wait)+'개');
    }
  };
}
// Three cards drawn by lot, one to keep.
export function showLot(root,run,{items=[],onTake,onRedraw}={}){
  const extra=gearRanks(items),row=make('div','lot-row');
  lotOptions(run).forEach((card,i)=>{
    const perk=card.perk&&masteryPerk(card.perk),tool=masterySkill(perk?perk.tool:card.gives[0][0]);
    const b=make('button','lot-card');b.type='button';b.dataset.grade=card.grade;b.dataset.lot=card.id;
    b.style.setProperty('--tool',tool.color);b.style.setProperty('--turn',i);
    b.append(make('small','lot-grade',lotGrades[card.grade]),make('span','lot-face'));
    b.lastChild.append(...(perk?[treeIcon(perk.icon)]:card.gives.map(([id])=>treeIcon(masterySkill(id).icon))));
    if(perk)b.append(make('strong','',perk.name),make('span','lot-tool',tool.name+' 능력'),make('p','',perk.words));
    else{
      b.append(make('strong','',card.gives.map(([id,n])=>masterySkill(id).name+' +'+n).join(' · ')));
      let opens='';const words=make('p','');
      for(const [id,n] of card.gives){
        const from=rankOf(run,id,extra),to=Math.min(15,from+n);
        words.append(make('span','lot-line',(from?masteryLine(id,from)+' → ':'')+(from?masteryLine(id,to).match(/[+−]?\d+%/)[0]:masteryLine(id,to))));
        if(forks.some((at,t)=>from<at&&to>=at&&!run.mastery.forks[id+t]))opens=masterySkill(id).name+' 갈래가 열립니다';
      }
      b.append(make('span','lot-tool',opens||'바로 강해집니다'),words);if(opens)b.dataset.opens='yes';
    }
    b.onclick=()=>{const won=chooseLot(run,card.id);if(won)onTake?.(won,perk?perk.name:b.querySelector('strong').textContent)};
    row.append(b);
  });
  const again=make('button','mastery-reset lot-again','제비로 다시 뽑기 · '+(run.rerolls||0)+'개');again.type='button';again.disabled=!(run.rerolls>0);
  again.onclick=()=>{if(redrawLot(run))onRedraw?.()};
  const foot=make('div','lot-foot');foot.append(make('span','','“'+lotLore.verse+'” '+lotLore.ref),again);
  const desk=make('div','mastery-desk lot-desk');desk.append(row,foot);root.replaceChildren(desk);
}
export const masteryKicker=masteryLore.ref+' · “'+masteryLore.verse+'”';
