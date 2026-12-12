import {CHURCH_IDS, EVOLUTION, PROMISES, weaponLabels} from './campaign.js';

export const shrine={type:'consecration',label:'진화 제단',x:0,z:-4.68,signHeight:2.22};
const blessings=CHURCH_IDS.flatMap(id=>PROMISES[id]);
export const requiredGift=weapon=>blessings.find(g=>g.id===EVOLUTION[weapon]);
const names={greatsword:'철장의 쌍염',bow:'백석의 교차 사격',scales:'새벽 별의 메아리',wand:'생명책의 행렬'};
const hues={greatsword:'#ff996d',bow:'#85ecff',scales:'#c9a3ff',wand:'#91f2bc'};
export const evolvedName=weapon=>names[weapon]||'진화 제단';
export const evolutionLight=weapon=>hues[weapon]||'#ffe2a0';

// One small relief for each promise. The twelve points on the rim count
// collected blessings, in the order of the letters, regardless of draw order.
const motifs={
  fruit:'M0 -8 Q-12 -17 -15 -4 C-17 6 -7 19 0 14 C7 19 17 6 15 -4 Q12 -17 0 -8 M0 -8 Q-1 -15 -6 -18 M0 -10 Q1 -22 13 -19 Q12 -11 0 -10 M-10 0 Q-9 6 -6 7',
  crown:'M-13 9 L-17 -10 -8 -3 0 -16 8 -3 17 -10 13 9 Z M-12 13 H12 M0 -5 L3 0 0 5 -3 0 Z',
  second_life:'M0 8 C-10 -9 -15 16 -4 14 C9 12 10 -13 1 -14 C-8 -15 -13 -4 -7 2 M-12 -14 L-5 -15 -7 -8 M9 -5 L17 2 9 9',
  manna:'M-17 0 Q-10 20 0 15 Q10 20 17 0 Q0 -6 -17 0 Z M-12 2 Q0 6 12 2 M0 -19 L2 -13 7 -11 2 -9 0 -4 -2 -9 -7 -11 -2 -13 Z M-14 -10 h2 M12 -10 h2',
  white_stone:'M-17 0 L-11 -12 6 -16 16 -7 17 4 6 15 -8 13 Z M-17 0 L-7 3 4 -8 16 -7 M-7 3 L-8 13 M-7 3 L7 6 17 4 M7 6 L6 15 M4 -8 L6 -16',
  iron_rod:'M-14 10 L6 -10 10 -6 -10 14 Z M3 -13 L12 -17 17 -12 13 -3 Z M-16 8 L-8 16 M-8 -8 L-14 -14 M-14 -3 H-19 M-3 -14 V-19',
  morning_star:'M0 -20 L3 -7 13 -13 7 -3 19 0 7 3 13 13 3 7 0 20 -3 7 -13 13 -7 3 -19 0 -7 -3 -13 -13 -3 -7 Z M0 -4 L3 0 0 4 -3 0 Z',
  white_robe:'M-6 -16 Q0 -9 6 -16 L13 -12 18 2 12 5 8 -4 12 15 H-12 L-8 -4 -12 5 -18 2 -13 -12 Z M-6 -16 L4 -3 -2 15 M8 -15 L0 -8 M-8 -1 H8',
  life_book:'M0 -10 Q-9 -17 -18 -13 V12 Q-9 8 0 15 Q9 8 18 12 V-13 Q9 -17 0 -10 V15 M-13 -7 L-5 -5 M-13 0 L-5 2 M10 -8 V5 M6 -4 H14',
  pillar:'M-14 -16 H14 V-11 H-14 Z M-10 -7 H10 M-8 -7 V9 M8 -7 V9 M-3 -4 V7 M3 -4 V7 M-11 10 H11 M-14 14 H14',
  seal:'M-12 -6 L0 -14 12 -6 V7 L0 15 -12 7 Z M0 -8 L4 -2 0 3 -4 -2 Z M-7 0 L-4 5 -7 9 -10 5 Z M7 0 L10 5 7 9 4 5 Z',
  throne:'M-12 0 V-13 L0 -18 12 -13 V0 M-12 4 H12 V-1 H17 V11 H-17 V-1 H-12 Z M-13 11 V16 M13 11 V16 M0 -12 V-3 M-4 -9 H4'
};
function node(tag,cls,text){
  const el=document.createElement(tag);el.className=cls;
  if(text)el.textContent=text;
  return el;
}
function medallion(gift,owned){
  const el=node('div','promise-seal');
  const svg=(tag,attrs)=>{
    const item=document.createElementNS('http://www.w3.org/2000/svg',tag);
    for(const [k,v] of Object.entries(attrs))item.setAttribute(k,v);
    return item;
  };
  const face=svg('svg',{viewBox:'-61 -61 122 122','aria-hidden':true,fill:'none',stroke:'currentColor'});
  for(const [r,w] of [[53,.45],[43,.65],[35,.35]])face.append(svg('circle',{r,'stroke-width':w}));
  const stars=svg('g',{class:'promise-stars'});
  blessings.forEach(({id},i)=>{
    const turn='rotate('+i*30+')',lit=owned.includes(id);
    stars.append(svg('path',{d:'M0 -55 L3.5 -48 0 -41 -3.5 -48 Z',transform:turn,fill:lit?'currentColor':'#233141',opacity:lit?1:.54,'stroke-width':.85}));
    stars.append(svg('path',{d:'M0 -52 V-45 M0 -40 V-37',transform:'rotate('+(i*30+15)+')','stroke-width':.6}));
  });
  face.append(stars,svg('path',{d:motifs[gift?.id]||motifs.morning_star,'stroke-linecap':'round','stroke-linejoin':'round','stroke-width':1.55,transform:'scale(1.37)'}));
  el.append(face);return el;
}
export function showPromise(root,state,gift,{label,detail,note,weapon,celebrate=false}){
  const sheet=node('section','promise-sheet'+(celebrate?' bestowed':''));
  sheet.style.setProperty('--sigil',evolutionLight(weapon));
  const copy=node('div','promise-copy');
  copy.append(node('small','',label),node('strong','',detail),node('p','',note));
  sheet.append(medallion(gift,state.promises),copy);root.append(sheet);
}
export function showAltar(root,state,description){
  const {weapon,evolved}=state.run,gift=requiredGift(weapon);
  if(!gift){
    const list=node('div','promise-paths');
    for(const w of Object.keys(EVOLUTION)){
      const g=requiredGift(w),held=state.promises.includes(g.id);
      const card=node('div','promise-path');
      card.style.setProperty('--sigil',evolutionLight(w));
      card.append(medallion(g,state.promises),node('strong','',weaponLabels[w]),node('small','',(held?'✓ ':'')+g.label));
      list.append(card);
    }
    root.append(list,node('p','promise-note','교회 두 곳을 정화하고 전직한 뒤, 무기에 맞는 복을 얻어 이곳으로 돌아오세요.'));
    return;
  }
  const owned=state.promises.includes(gift.id);
  showPromise(root,state,gift,{weapon,label:weaponLabels[weapon]+' · '+gift.label+' '+(owned?'보유':'미보유')+'　'+gift.reference,detail:description,
    note:evolved?'이 무기는 이번 순례에서 이미 진화했습니다.':!owned?'아무 교회나 정화하면 아직 모으지 못한 복 중 하나를 얻습니다.':
      state.run.map?'진행 중인 순례를 마치고 돌아오세요.':'복은 그대로 남고, 진화는 이번 순례가 끝날 때까지 이어집니다.'});
}
