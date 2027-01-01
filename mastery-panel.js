import {replayClass} from './quiet-dom.js';
import {treeIcon} from './tree-panel.js';
import {bondLore,burdenCost,cardName,cardRank,cardRankCap,chooseLot,gearCap,gearRanks,hasBond,lotGolden,lotGrades,lotLore,lotOptions,
  masteryBond,masteryBonds,masteryLine,masteryLore,masteryPerk,masteryProgress,masterySkill,masterySkills,maxPerkLevel,shortLine,perkLevel,perkWords,rankOf,
  redrawLot,bondsOf,twinsOf,verseChange} from './mastery.js';
const make=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n};
const depth=(level,cls)=>{const row=make('span',cls);for(let i=0;i<maxPerkLevel;i++)row.append(make('i',i<level?'on':''));return row};

// 내 스킬: what the cards have made so far. Nothing here can be bought or
// chosen; it shows what is held, what may still come, and which pairs bind.
export function showMastery(root,run,{items=[]}={}){
  const extra=gearRanks(items),state=masteryProgress(run);
  const desk=make('div','mastery-desk'),head=make('header','mastery-head'),count=make('div','mastery-points');
  count.append(make('strong','',state.drawn),make('span','','뽑은 카드'));
  const words=make('p','mastery-note','스킬은 싸움을 이기고 뽑는 카드로만 자랍니다. 능력을 누르면 설명이 나옵니다.');words.setAttribute('role','status');
  const bar=make('div','mastery-xp'),fill=make('i','');fill.style.width=(state.golden?100:100*state.xp/state.goal)+'%';
  if(state.golden)bar.dataset.golden='yes';
  bar.append(fill,make('small','',state.golden?'다음은 정금 카드':'정금 카드까지 '+(state.goal-state.xp)));
  head.append(count,words,bar);
  let chosen=null;
  const tell=(b,text)=>{chosen?.removeAttribute('data-told');chosen=b;b.dataset.told='yes';words.textContent=text};
  const list=make('div','mastery-list');
  for(const s of masterySkills){
    const own=cardRank(run,s.id),bonus=extra[s.id]||0,rank=rankOf(run,s.id,extra),card=make('section','mastery-card');
    card.style.setProperty('--tool',s.color);card.dataset.id=s.id;
    const top=make('div','mastery-raise'),title=make('span','mastery-name'),count=make('b','',own+(bonus?'+'+bonus:'')),face=make('span','mastery-face'),pips=make('span','mastery-pips');
    title.append(make('strong','',s.name));face.append(treeIcon(s.icon),count);if(bonus)count.dataset.gear='yes';
    for(let i=0;i<cardRankCap;i++)pips.append(make('i',i<own?'on':i<rank?'gear':''));
    pips.setAttribute('role','img');pips.setAttribute('aria-label','카드 '+own+'단계'+(bonus?', 장비 '+bonus+'단계':''));
    const line=make('span','mastery-line',rank?shortLine(s.id,rank):'아직 뽑은 카드 없음');if(!rank)line.dataset.dim='yes';
    top.append(face,title,pips,line);card.append(top);
    const grid=make('div','mastery-powers');
    for(const p of s.perks){
      const level=perkLevel(run,p.id),b=make('button','mastery-perk');b.type='button';b.dataset.on=String(level>0);b.dataset.perk=p.id;
      b.append(treeIcon(p.icon),make('strong','',p.name),depth(level,'mastery-depth'));
      const said=p.name+(level?' '+level+'단계':' · 아직 뽑지 못함')+' · '+perkWords(p.id,level||1)+' (짝: '+twinsOf(p.id).map(t=>masteryPerk(t).name).join(', ')+')';
      b.setAttribute('aria-label',said);b.onclick=()=>tell(b,said);grid.append(b);
    }
    card.append(grid);list.append(card);
  }
  const bonds=make('div','mastery-bonds');bonds.append(make('small','',bondLore.name));
  // Twenty bonds do not fit one row: show the ones already within reach.
  const near=masteryBonds.filter(b=>hasBond(run,b.id)||b.pair.some(p=>perkLevel(run,p)));
  bonds.firstChild.textContent=bondLore.name+' '+masteryBonds.filter(b=>hasBond(run,b.id)).length+' / '+masteryBonds.length+(near.length?'':' · 짝이 되는 능력 둘을 모으면 맺을 수 있습니다');
  for(const b of near){
    const held=b.pair.filter(p=>perkLevel(run,p)).length,on=hasBond(run,b.id),chip=make('button','mastery-bond');chip.type='button';
    chip.style.setProperty('--tool',b.color);chip.dataset.state=on?'on':held===2?'ready':held?'half':'far';chip.dataset.bond=b.id;
    chip.append(treeIcon(b.icon),make('span','',b.name));
    const said=b.name+' · '+b.words+' '+(on?'':'('+b.pair.map(p=>masteryPerk(p).name+(perkLevel(run,p)?' ✓':'')).join(' + ')+(held===2?' · 카드로 나올 수 있습니다)':')'));
    chip.setAttribute('aria-label',said);chip.onclick=()=>tell(chip,said);bonds.append(chip);
  }
  if(run.mastery.burden)bonds.append(make('span','mastery-burden','좁은 문 '+run.mastery.burden+' · 받는 피해 +'+Math.round(100*burdenCost*run.mastery.burden)+'%'));
  desk.append(head,list,bonds);root.replaceChildren(desk);
}

// Three cards drawn by lot, one to keep.
export function showLot(root,run,{items=[],onTake,onRedraw}={}){
  const extra=gearRanks(items),row=make('div','lot-row'),golden=lotGolden(run);
  lotOptions(run).forEach((card,i)=>{
    const perk=card.perk&&masteryPerk(card.perk),bond=card.bond&&masteryBond(card.bond),name=cardName(run,card);
    const tool=perk?masterySkill(perk.tool):card.gives?masterySkill(card.gives[0][0]):null;
    const b=make('button','lot-card');b.type='button';b.dataset.grade=card.grade;b.dataset.kind=card.kind;b.dataset.lot=card.id;
    b.style.setProperty('--tool',bond?bond.color:tool?tool.color:'#c9a4ff');b.style.setProperty('--turn',i);
    const face=make('span','lot-face'),sub=make('span','lot-tool'),text=make('p','');
    if(perk){
      face.append(treeIcon(perk.icon));
      sub.textContent=tool.name+(card.level>1?' · '+(card.level-1)+' → '+card.level+'단계':' · 새 능력');
      text.textContent=perkWords(perk.id,card.level);
      if(card.level===1){
        const open=bondsOf(perk.id).filter(b=>b.pair.every(p=>p===perk.id||perkLevel(run,p)));
        const hint=make('span','lot-bond',open.length?open.map(b=>'‘'+b.name+'’').join(' · ')+' 맺음이 열립니다':'짝 · '+twinsOf(perk.id).map(t=>masteryPerk(t).name).join(', '));
        if(open.length)hint.dataset.ready='yes';text.append(hint);
      }
    }else if(bond){
      face.append(...bond.pair.map(p=>treeIcon(masteryPerk(p).icon)));
      sub.textContent=bondLore.name+' · '+bond.pair.map(p=>masteryPerk(p).name).join(' + ');text.textContent=bond.words;
    }else if(card.kind==='verse'){
      face.append(treeIcon(['skill:weapon','skill:shield','skill:control'][card.role]));sub.textContent='주문을 새로 씁니다';text.textContent=verseChange(run,card);
    }else{
      face.append(...card.gives.map(([id])=>treeIcon(masterySkill(id).icon)));
      sub.textContent=card.kind==='narrow'?'좁은 문 · 마 7:13':'바로 강해집니다';
      for(const [id,n] of card.gives){
        const from=rankOf(run,id,extra),to=Math.min(gearCap,from+n),line=masteryLine(id,to);
        text.append(make('span','lot-line',from?masteryLine(id,from)+' → '+line.match(/[+−]?\d+%/)[0]:line));
      }
      if(card.kind==='narrow')text.append(make('span','lot-cost','대신 받는 피해 +'+Math.round(100*burdenCost)+'%'));
    }
    const title=make('strong','');
    if(card.kind==='pair')title.append(...name.split(' · ').map(line=>make('span','',line)));else title.textContent=name;
    b.append(make('small','lot-grade',lotGrades[card.grade]),face,title,sub,text);
    b.onclick=()=>{const won=chooseLot(run,card.id);if(won)onTake?.(won,name)};
    row.append(b);
  });
  const again=make('button','mastery-reset lot-again','제비로 다시 뽑기 · '+(run.rerolls||0)+'개');again.type='button';again.disabled=!(run.rerolls>0);
  again.onclick=()=>{if(redrawLot(run))onRedraw?.()};
  const foot=make('div','lot-foot');foot.append(make('span','',golden?'“'+masteryLore.verse+'” '+masteryLore.ref:'“'+lotLore.verse+'” '+lotLore.ref),again);
  const desk=make('div','mastery-desk lot-desk');if(golden)desk.dataset.golden='yes';
  desk.append(row,foot);root.replaceChildren(desk);
}

// The bar along the foot of the screen: full, it turns the next draw to gold.
export function createMasteryHud(hud){
  const bar=make('div','mastery-meter');bar.setAttribute('role','meter');bar.setAttribute('aria-label','정금 카드까지');bar.setAttribute('aria-valuemin','0');
  const fill=make('i','');bar.append(fill);bar.hidden=true;hud.append(bar);
  let seen='';
  return {
    meter:bar,
    update(run,visible){
      if(bar.hidden===visible)bar.hidden=!visible;
      if(!visible)return;
      const p=masteryProgress(run),key=p.filled+'/'+p.xp+'/'+p.golden;
      if(key===seen)return;
      const rose=seen&&Number(seen.split('/')[0])<p.filled;seen=key;
      fill.style.transform='scaleX('+(p.golden?1:p.xp/p.goal)+')';
      bar.toggleAttribute('data-golden',p.golden>0);
      bar.setAttribute('aria-valuemax',String(p.goal));bar.setAttribute('aria-valuenow',String(p.golden?p.goal:p.xp));
      if(rose)replayClass(bar,'rose');
    }
  };
}
export const masteryKicker=masteryLore.ref+' · “'+masteryLore.verse+'”';
