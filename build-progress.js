// Keep the draft, its confirmation and combat buttons on the same four tracks.
import {augmentSlots,heldInSlot,elements,fusionFor,fusionBonuses,fusionBonusFor} from './augments.js';
import {hasSpells,spellLabel} from './spellbook.js';

function node(tag,cls,copy){
  const el=document.createElement(tag);el.className=cls;
  if(copy)el.textContent=copy;
  return el;
}

export function draftTrack(run){
  const strip=node('div','draft-track');
  strip.setAttribute('role','group');strip.setAttribute('aria-label','내 각성과 융합');
  for(const [slot,meta] of Object.entries(augmentSlots)){
    const held=heldInSlot(run,slot),fusion=fusionFor(run,slot),completed=fusionBonusFor(run,slot);
    const name=hasSpells(run)?({first:'첫째 주문',second:'둘째 주문'}[slot]||meta.label):meta.label;
    const block=node('div','growth-channel');
    block.dataset.slot=slot;
    const armed=slot==='basic'||slot==='charge'||run.artUnlocks?.[slot]!==false;
    const caption=completed?.name||fusion?.name||held[0]?.name||(armed?'미각성':'잠김');
    const ranks=held.map(a=>a.name+' '+a.rank+'단계');
    const detail=[name,...ranks,fusion?.name,completed?.name].filter(Boolean).join(' · ');
    block.title=detail;
    block.setAttribute('aria-label',held.length?detail:name+' '+caption);
    block.dataset.state=completed?'complete':fusion?'paired':held.length?'lit':'empty';
    block.append(node('small','growth-kind',name),node('strong','growth-current',caption));
    const rail=node('span','growth-rail');rail.setAttribute('aria-hidden','true');
    for(let i=0;i<2;i++){
      const card=held[i],group=node('span','growth-rank');
      if(card)group.style.setProperty('--stone',elements[card.element].color);
      for(let n=1;n<=3;n++)group.append(node('i',card?.rank>=n?'lit':''));
      rail.append(group);
    }
    block.append(rail);strip.append(block);
  }
  return strip;
}

export function milestone(run,card){
  if(!card?.augment)return null;
  const slot=card.augmentSlot;
  const other=heldInSlot(run,slot).find(a=>a.id!==card.augmentId);
  const bonus=fusionBonuses[slot];
  if(!other||!bonus)return null;
  const remaining=6-card.rank-other.rank;
  return {name:bonus.name,remaining,partner:other.name,
    effect:hasSpells(run)?spellLabel(bonus.effect):bonus.effect};
}

export function describeUpgrade(button,card,run){
  if(!card.augment)return;
  const goal=milestone(run,card);
  button.dataset.path=card.augmentSlot;
  const tier=button.querySelector('.art-rank');
  if(goal&&!goal.remaining){
    button.dataset.completes='true';
    tier.textContent='융합 완성';
    button.append(node('small','art-synergy ready final-move',goal.name+' · '+goal.effect));
  }else if(goal&&!card.fusion){
    button.append(node('small','art-synergy bonus-progress',goal.partner+' 연계 · '+goal.remaining+'단계 더 올리면 '+goal.name));
  }
  if(goal)button.title+='\n두 각성 모두 3단계 · '+goal.name+' · '+goal.effect;
}

// A gem fills as an awakening grows. It becomes gold-rimmed on the last rank.
export function showAwakenings(actor,byId){
  const marks={attack:['basic','charge'],skill1:['first'],skill2:['second']};
  for(const [id,slots] of Object.entries(marks)){
    const button=byId(id);
    let gems=button.querySelector('.aug-gems');
    const held=slots.flatMap(slot=>heldInSlot(actor,slot));
    const key=held.map(a=>a.id+'/'+a.rank).join(',');
    if((gems?.dataset.key??'')===key)continue;
    if(!gems){
      gems=node('span','aug-gems');gems.setAttribute('aria-hidden','true');button.append(gems);
    }
    gems.dataset.key=key;
    gems.replaceChildren(...held.map(a=>{
      const gem=node('i','');gem.dataset.element=a.element;gem.dataset.rank=a.rank;
      if(a.rank===3&&held.some(b=>b!==a&&b.slot===a.slot&&b.rank===3))gem.className='complete';
      return gem;
    }));
  }
}
