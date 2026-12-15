import {covenantGear,covenantHint} from './covenant-gear.js';
// At most one brief reading below the location and vitals. Timers belong to
// the simulation, so pausing or switching rooms cannot leave a stale glow.
const seals={
  weapon:'M20 15A9.5 9.5 0 0 1 9 3a9.5 9.5 0 1 0 11 12ZM17 2v7m-3-3h6',
  helm:'M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5ZM4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
  armor:'M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3M3 11l4-2-1-4M21 13l-4 2 1 4',
  belt:'M12 2C10 6 4 12 5 16c2 8 12 8 14 0 1-4-5-10-7-14zM8 15q0 3 3 3',
  boots:'M2 8h11a3 3 0 1 0-3-3M2 12h16a3 3 0 1 1-3 3M3 16h5a2 2 0 1 1-2 2',
  shield:'M12 2 3 6q0 12 9 16 9-4 9-16zM12 7v10m-4-6h8'
};
const faces=new WeakMap();

function makeReading(face){
  const bar=document.createElement('span'),name=document.createElement('span');
  const art=document.createElementNS('http://www.w3.org/2000/svg','svg');
  const path=document.createElementNS(art.namespaceURI,'path');
  bar.className='gear-flash';
  art.setAttribute('viewBox','0 0 24 24');
  art.setAttribute('aria-hidden','true');
  art.append(path);bar.append(art,name);face.parentElement.append(bar);
  const ui={bar,name,path};
  faces.set(face,ui);
  return ui;
}

export function updateGearHud(hero,elapsed,face,showHints=true){
  let hit,power;
  for(const slot in hero.gearTimers){
    const timer=hero.gearTimers[slot],piece=hero.powers?.[slot];
    if(!piece||piece.name!==timer.name||elapsed<timer.at||elapsed-timer.at>=1.45)continue;
    if(!hit||timer.at>hit.at||(timer.at===hit.at&&timer.linked&&!hit.linked)){
      hit=timer;power=piece;
    }
  }
  const hint=showHints?covenantHint(hero):null;
  if(hint&&(!hit||hint.at>=hit.at)){
    hit=hint;power=covenantGear[hint.id];
  }
  let ui=faces.get(face);
  if(ui?.hit===hit)return;
  if(!hit){
    ui.hit=undefined;
    ui.bar.hidden=true;
    face.removeAttribute('data-gear-link');
    return;
  }
  ui??=makeReading(face);
  ui.hit=hit;
  ui.path.setAttribute('d',seals[power.slot]);
  const next=hit===hint&&power.sequence[hint.n];
  const labels={attack:'공격',charge:'모아치기 Ⅱ+',first:'첫째 기술',second:'둘째 기술',dash:'대시',hurt:'피격'};
  const fired=hit.count>1?' 외 '+(hit.count-1)+'개 발동':' 발동';
  ui.name.textContent=hit===hint?power.name+(next?'  '+hit.n+'/'+power.sequence.length+'  › '+labels[next]:fired):hit.name;
  ui.bar.toggleAttribute('data-next',!!next);
  ui.bar.toggleAttribute('data-grand',power.grand||power.rar==='legend');
  face.toggleAttribute('data-gear-link',hit.linked);
  ui.bar.hidden=false;
}
