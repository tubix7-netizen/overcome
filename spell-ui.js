import {schools,spellKeys,spellForms,spellInfo,spellChainText,resonancePairs} from './elemental-spells.js';

const html=(tag,cls,text)=>{
  const node=document.createElement(tag);
  node.className=cls;
  if(text)node.textContent=text;
  return node;
};
export function spellIcon(element){
  const icon=html('span','spell-icon');
  icon.setAttribute('aria-hidden','true');
  icon.style.setProperty('--tint',schools[element].color);
  const ns='http://www.w3.org/2000/svg';
  const shape=document.createElementNS(ns,'svg'),glyph=document.createElementNS(ns,'path');
  shape.setAttribute('viewBox','0 0 24 24');glyph.setAttribute('d',schools[element].glyph);
  shape.append(glyph);icon.append(shape);
  return icon;
}
export function showSpellButton(button,spell){
  const key=spell?.element||'';
  if(key===(button.dataset.element||''))return;
  const picture=button.firstElementChild;
  button.dataset.element=key;
  if(spell){
    picture.replaceChildren(spellIcon(key));
    button.style.setProperty('--tint',schools[key].color);
  }else{
    picture.replaceChildren();
    button.style.removeProperty('--tint');
  }
}
export function labSpells(setup,section,chip){
  for(const [slot,spell] of setup.spells.entries()){
    const info=spellInfo(spell);
    const row=section(spellKeys[slot]+' · '+info.name+' · '+info.role+' '+spell.rank+'단계',info.description);
    for(const [id,school] of Object.entries(schools)){
      const other=setup.spells.find(s=>s.element===id);
      chip(row,school.label,spell.element===id,()=>{
        if(other)other.element=spell.element;
        spell.element=id;
      });
    }
    for(const [id,role] of Object.entries(spellForms))chip(row,role.name,spell.form===id,()=>{spell.form=id},info[id][0]);
    for(let i=1;i<=3;i++)chip(row,i+'단계',i===spell.rank,()=>{spell.rank=i});
  }
  const row=section('세 빛의 합일',spellChainText);
  chip(row,'새벽 별 진화',setup.evolved,()=>{setup.evolved=!setup.evolved},'첫 주문 재시전');
}
export function spellBook(run,cooldown,cost){
  const root=html('div','build-pane spell-book'),grid=html('div','spell-grid');
  for(const [slot,key] of spellKeys.entries()){
    const spell=run.spells[slot],card=html('article','kit-section');
    grid.append(card);
    if(!spell){card.append(html('h3','',key+' · 빈 주문 칸'),html('p','','속성 카드를 고른 뒤 공격, 방어, 제어 중 하나를 선택하세요.'));continue}
    const info=spellInfo(spell),title=html('h3','kit-heading',key+' · '+info.name);
    title.prepend(spellIcon(info.element));
    card.style.setProperty('--tint',info.color);
    card.append(title,html('small','kit-ready',info.label+' / '+info.role+' · 마나 '+cost(slot)+' · '+cooldown(slot)+'초'));
    info.changes.forEach((text,i)=>card.append(html('p',i>=spell.rank?'spell-next':'',i+1+'단계 · '+text)));
  }
  root.append(grid);
  const combos=html('section','kit-section');
  combos.append(html('h3','kit-heading','세 빛의 합일'),html('p','',spellChainText),
    html('p','kit-meta','주문 버튼을 터치하거나 U / L / O 또는 1 / 2 / 3을 누르세요. 첫 칸은 공격 고유기, 두 번째와 세 번째 칸은 유틸기 장비 효과를 받습니다.'));
  root.append(combos);
  return root;
}
export function spellRecipes(run){
  const root=html('div','build-pane spell-book'),grid=html('div','spell-grid spell-pairs');
  root.append(html('p','','5초 안에 두 속성을 연달아 사용하세요. 순서와 용도는 자유입니다.'),grid);
  for(const [a,b,name,description] of resonancePairs){
    const ready=[a,b].every(id=>run.spells.some(s=>s.element===id));
    const card=html('article','kit-section'),title=html('h3','kit-heading',name);
    title.prepend(spellIcon(a),spellIcon(b));
    card.append(title,html('small','kit-ready',schools[a].label+' + '+schools[b].label+(ready?' · 연계 가능':'')),html('p','',description));
    grid.append(card);
  }
  return root;
}
