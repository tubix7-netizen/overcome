import {secretChoices,secretElements,currentSecret} from './secrets.js';
import {elements,augments} from './augments.js';

const weaponRows=['sword','greatsword','bow','scales','wand'];
const prompts={
  'jordan-crossing':'대시 → 공격','thorn-wreath':'평타 두 번 → 3타 또는 고유기','fourth-bell':'길게 누르면 4타에 최대 모아치기',
  'rift-return':'모아치기 → 대시','twin-anvils':'공격 고유기 → 평타 또는 모아치기','watch-gate':'유틸기 → 평타 → 모아치기',
  'bow-sunwheel':'평타 명중 → 대시 또는 유틸기','bow-polaris':'모아치기 → 평타 두 번','bow-twin-moons':'평타 → 2m 이동 → 평타 2회',
  'dawn-prism':'주문 → 평타','sky-clock':'평타 명중 → 대시','living-whorl':'2단계 이상 모아치기 → 주문',
  'ranks-of-dawn':'전투 소환수 → 평타 3회','flock-refuge':'소환 → 대시 → 공격','censer-relay':'소환 → 2단계 이상 모아치기'
};
export const commandFor=run=>prompts[currentSecret(run)?.id]||'';
function node(tag,cls,text){
  const item=document.createElement(tag);
  item.className=cls;
  if(text)item.textContent=text;
  return item;
}

export function secretPicture(weapon,index){
  const picture=node('span','secret-picture');
  picture.setAttribute('aria-hidden','true');
  picture.style.setProperty('--row',weaponRows.indexOf(weapon));
  picture.style.setProperty('--col',index);
  return picture;
}

// The same picker works for a first unlock, the laboratory and the codex.
// Previewing a card does not spend anything or change a live build.
export function secretDeck(run,{select,lab=false,locked='',preview=run.secret}={}){
  const choices=secretChoices(run.weapon),held=secretElements(run);
  const root=node('section','secrets'),row=node('div','secret-row'),detail=node('div','secret-detail');
  row.setAttribute('role','group');row.setAttribute('aria-label','전투 비전');
  const buttons=choices.map((item,index)=>{
    const card=node('button','secret-card');
    card.type='button';card.dataset.id=item.id;card.style.setProperty('--accent',item.color);
    const art=secretPicture(run.weapon,index);
    const title=node('strong','secret-name',item.name);
    const action=node('span','secret-command',prompts[item.id]);
    card.append(art,title,action);
    if(item.id===run.secret)card.append(node('small','secret-user',lab?'선택':'장착'));
    card.onclick=()=>{if(lab)select(item);else show(index)};
    row.append(card);return card;
  });
  function show(index){
    const item=choices[index];
    for(const [i,b] of buttons.entries())b.setAttribute('aria-pressed',String(i===index));
    detail.style.setProperty('--accent',item.color);
    detail.replaceChildren();
    const copy=node('div','secret-copy');
    copy.append(node('strong','',item.name),node('span','',item.description));
    const nodes=node('div','secret-nodes');
    for(const [element,text] of item.nodes){
      const el=elements[element],active=held.has(element);
      const path=node('div','secret-branch'+(active?' unlocked':''));
      path.style.setProperty('--element',el.color);
      const label=node('b','',el.name+' '+(active?'발동':'각성'));
      path.append(label,node('span','',text));nodes.append(path);
    }
    detail.append(copy,nodes);
    if(!lab){
      const current=item.id===run.secret;
      const choose=node('button',current?'secondary secret-select':'primary secret-select',current?'장착 중':locked||'비전 장착');
      choose.disabled=!!locked||current||!select;
      choose.type='button';
      choose.onclick=()=>select(item);
      detail.append(choose);
    }
  }
  root.append(row,detail);
  show(Math.max(0,choices.findIndex(s=>s.id===preview)));
  return root;
}

// Lab presets combine two compatible awakenings on the same action. This
// immediately demonstrates both branches and the corresponding fusion.
export function labPreset(choice){
  if(!choice)return {};
  return Object.fromEntries(choice.nodes.map(([element])=>{
    const a=augments.find(card=>card.slot==='basic'&&card.element===element&&!card.weapon);
    return [a.id,1];
  }));
}
export function secretProgress(run){
  const secret=currentSecret(run);if(!secret)return '비전 선택';
  const held=secretElements(run);
  return secret.name+'  '+secret.nodes.filter(([key])=>held.has(key)).length+'/2';
}
