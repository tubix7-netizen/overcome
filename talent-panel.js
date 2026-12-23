import {treeIcon} from './tree-panel.js';
import {buyTalent,everyRooms,talentLore,talentOffers} from './talents.js';
const make=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n};
export function showTalentShop(root,state,{onBuy,engrave}={}){
  let held='';
  function draw(receipt=''){
    const offers=talentOffers(state),at=root.querySelector('.talent-goods')?.scrollTop||0;
    const desk=make('div','talent-shop'),side=make('aside','talent-purse');
    const sum=make('div','talent-sum');sum.append(make('small','','가진 달란트'),make('strong','',state.talents));
    const verse=make('blockquote','talent-verse');verse.append(make('p','','“'+talentLore.verse+'”'),make('cite','',talentLore.ref+' · 개역한글'));
    const words=make('p','talent-note',receipt||'전투방을 이길 때마다 달란트를 받고, '+everyRooms+'번째 방마다 더 받습니다. 여기서 산 것은 쓰러져도 남습니다. 힘이 자라면 적도 함께 거세집니다.');
    words.setAttribute('role','status');if(receipt)words.dataset.receipt='yes';
    side.append(sum,verse,words);
    if(engrave){const b=make('button','talent-engrave','장비 각인하러 가기');b.type='button';b.onclick=engrave;side.append(b)}
    const goods=make('div','talent-goods');
    for(const o of offers){
      const b=make('button','talent-good');b.type='button';b.dataset.id=o.id;b.dataset.state=o.price===null?'full':o.canBuy?'open':'short';
      const pips=make('span','talent-pips');for(let i=0;i<o.max;i++)pips.append(make('i',i<o.rank?'on':''));
      const copy=make('span','talent-copy');
      copy.append(make('strong','',o.name),make('span','talent-now',o.price===null?o.now:o.next));
      const tag=make('span','talent-price',o.price===null?'다 배움':String(o.price));
      b.append(treeIcon(o.icon),copy,pips,tag);
      b.setAttribute('aria-label',o.name+' '+o.rank+'/'+o.max+'단계. '+(o.price===null?o.now:o.next+'. 달란트 '+o.price+'개'));
      b.setAttribute('aria-disabled',String(!o.canBuy));
      b.onclick=()=>{
        if(!o.canBuy){draw(o.price===null?o.name+' · 더 배울 것이 없습니다.':'달란트가 '+(o.price-state.talents)+'개 모자랍니다.');return}
        // The first touch shows, the second pays: a slip of the thumb costs nothing.
        if(held!==o.id){held=o.id;draw(o.name+' · 달란트 '+o.price+'개. 한 번 더 누르면 삽니다.');return}
        held='';if(buyTalent(state,o.id)){onBuy?.(o.id);draw(o.name+' '+(o.rank+1)+'단계를 배웠습니다. '+o.next+'.')}
      };
      if(held===o.id)b.dataset.held='yes';
      goods.append(b);
    }
    desk.append(side,goods);root.replaceChildren(desk);goods.scrollTop=at;
  }
  draw();
}
