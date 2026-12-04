import {createRenderer} from './renderer.js';
import {drawChest} from './collection.js';
import {relicIcon,gearIcon} from './reward-icons.js';

let preview,renderer,resize;

function element(tag,className,text=''){
  const node=document.createElement(tag);
  node.className=className;node.textContent=text;
  return node;
}

export function stopChestView(){resize?.disconnect();resize=null;}

export function showChestView(root,{type,opened=false,gear,gold=0,relic,chapter,hasChapters=false,weapon}){
  const layout=element('div','chest-layout');
  const chamber=element('button','chest-chamber');
  chamber.type='button';
  chamber.setAttribute('aria-label',opened?'열린 3D 상자 돌려보기':'봉인된 3D 상자 돌려보기');
  preview??=element('canvas','chest-view');
  preview.setAttribute('aria-hidden','true');
  chamber.append(preview,element('span','chest-turn','눌러 돌려보기'));
  const contents=element('div','chest-contents');
  layout.append(chamber,contents);
  root.append(layout);

  if(opened){
    contents.append(element('h3','chest-contents-title','획득한 보물'));
    const list=element('ul','chest-reward-list');
    function reward(icon,label,detail,rarity){
      const row=element('li','chest-reward');
      if(rarity)row.dataset.rarity=rarity;
      const mark=element('span','chest-reward-icon'),copy=element('div','chest-reward-copy');
      mark.append(icon);
      copy.append(element('strong','',label));
      if(detail)copy.append(element('small','',detail));
      row.append(mark,copy);list.append(row);
    }
    if(chapter)reward(relicIcon('archive'),chapter.name,
      ['태초',chapter.theme,chapter.reference,'영구 '+chapter.description].join(' · '),'primordial');
    if(gear)reward(gearIcon(gear.slot,weapon,gear),gear.name,[gear.rarity,gear.slotName,gear.uniquePower].filter(Boolean).join(' · '),gear.rar);
    if(relic)reward(relicIcon(relic.id),relic.name,relic.description,'rare');
    if(gold)reward(relicIcon('gold'),gold+' 골드');
    contents.append(list);
  }else{
    contents.append(element('h3','chest-contents-title',type==='treasure'?'보물창고':'봉인된 전리품'));
    const description=type==='treasure'?'영웅 이상 장비와 골드가 들어 있습니다. 유물을 모두 모으면 유물 대신 골드를 받습니다.':'유물이나 골드가 들어 있습니다.';
    contents.append(element('p','chest-description',description+(hasChapters?' 낮은 확률로 아직 모으지 않은 태초 말씀이 나옵니다.':'')));
  }

  let angle=.69;
  const render=()=>{
    if(!chamber.isConnected||!renderer)return;
    const camera={y:opened?.79:.54,size:opened?2.05:1.72,clear:[.059,.078,.105],
      direction:[Math.sin(angle),.56,Math.cos(angle)],setting:1,
      lights:[{x:-1.35,y:1.4,z:1.2,radius:3.5},{x:.65,y:.9,z:-.25,radius:2.05}]};
    renderer.render(camera,'chamber',g=>{
      g.box(0,-.095,0,9,.16,9,'#3b4a55');
      g.taper(0,.002,0,1.19,1.19,.039,'#26363e',32);
    },g=>drawChest(g,{x:0,z:0,type},Number(opened)));
  };
  try{renderer??=createRenderer(preview)}catch{
    const fallback=element('div','chest-render-fallback','보물 상자');
    fallback.prepend(relicIcon('chest'));
    chamber.replaceWith(fallback);
    return;
  }
  chamber.onclick=()=>{angle+=Math.PI/4;render()};
  resize=new ResizeObserver(render);
  resize.observe(chamber);
  render();
}
