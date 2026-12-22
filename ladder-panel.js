// 야곱의 사다리: setting out, choosing on the landing, Bethel and the descent.
import {abilityIcon} from './reward-icons.js';
import {stoneIcon} from './foundation-panel.js';
import {foundationStone,stoneText} from './foundation.js';
import {weaponLabels} from './campaign.js';
import {bethelEvery,burdenById,burdenOffer,foeName,graceById,graceOffer,graceRanks,headStart,isBethel,ladderRecord,ladderStarts,rungPlan} from './ladder.js';

const make=(tag,className,text)=>{const n=document.createElement(tag);if(className)n.className=className;if(text!==undefined)n.textContent=text;return n};
const icon=(motif,className='ladder-icon')=>{const {image,tone}=abilityIcon({behaviorIcon:motif},'sword'),box=make('span',className);box.dataset.tone=tone;box.append(image);return box};
const percent=v=>Math.round(v*100)+'%';
export const climbTime=s=>Math.floor(s/60)+'분 '+String(Math.floor(s%60)).padStart(2,'0')+'초';
const pips=(rank,max=graceRanks)=>{const p=make('span','ladder-pips');for(let i=0;i<max;i++)p.append(make('i',i<rank?'on':''));return p};
function button(className,run){const b=make('button',className);b.type='button';b.onclick=run;return b}
function quote(text,ref){const q=make('blockquote','ladder-verse');q.append(make('p','','“'+text+'”'),make('cite','',ref));return q}

// What the pilgrim carries on this climb, as one quiet row.
function carried(climb){
  const row=make('div','ladder-held');
  for(const [id,rank] of Object.entries(climb.graces)){const g=graceById[id],chip=icon(g.icon,'ladder-chip');chip.title=g.name+' · '+g.text(rank);chip.setAttribute('aria-label',chip.title);chip.setAttribute('role','img');chip.append(make('b','',String(rank)));row.append(chip)}
  for(const id of climb.burdens){const b=burdenById[id],chip=icon(b.icon,'ladder-chip burden');chip.title=b.name+' · '+b.weight+' · '+b.strength;chip.setAttribute('aria-label',chip.title);chip.setAttribute('role','img');row.append(chip)}
  return row;
}
export function showLadderLobby(root,state,{start}){
  const starts=ladderStarts(state),climb=state.ladder.climb,record=ladderRecord(state);
  let from=starts.at(-1);
  const board=make('section','ladder-board'),art=make('div','ladder-art'),info=make('div','ladder-info');
  // The Bethels already reached stand beside the picture, nearest at the foot.
  const reached=state.ladder.bethel,rail=make('ol','ladder-rail'),low=Math.max(1,reached-1);
  for(let n=low+3;n>=low;n--){
    const item=make('li','');item.dataset.state=n<=reached?'done':n===reached+1?'next':'far';
    item.append(make('strong','',n*bethelEvery+'층'),make('span','',n<=reached?'벧엘 '+n:n===reached+1?'생명수 2 · 기초석 '+(n%2?1:2):'벧엘 '+n));rail.append(item);
  }
  art.append(rail);
  const scores=make('div','ladder-scores');
  scores.append(make('span','','최고'),make('strong','',record?record+'층':'—'));
  for(const [weapon,rung] of Object.entries(state.ladder.best))if(weaponLabels[weapon])scores.append(make('small','',weaponLabels[weapon]+' '+rung));
  const words=make('div','ladder-words');
  words.append(quote('꿈에 본즉 사닥다리가 땅 위에 섰는데 그 꼭대기가 하늘에 닿았고','창 28:12'));
  const rules=make('ul','ladder-rules');
  for(const line of ['지금 장비와 기술 그대로 올라갑니다. 층마다 은혜 하나를 고릅니다.','다섯 층마다 벧엘에서 쉬고, 짐과 그 짐에 담긴 능력을 함께 받습니다.','넘어져도 얻은 것은 모두 남고, 순례 진행은 바뀌지 않습니다.'])rules.append(make('li','',line));
  words.append(rules);
  const foot=make('div','ladder-foot');
  function options(){
    foot.replaceChildren();
    if(climb){
      const row=make('p','ladder-note',climb.rung+'층에서 멈춘 길이 있습니다 · 생명 '+percent(climb.life));foot.append(row,carried(climb));
      const go=button('ladder-go',()=>start('resume'));go.textContent=climb.rung+'층부터 이어 오르기';
      const anew=button('ladder-second',()=>start('new',1));anew.textContent='처음부터 다시';
      foot.append(go,anew);return;
    }
    if(starts.length>1){
      const pick=make('div','ladder-starts');pick.setAttribute('role','group');pick.setAttribute('aria-label','출발할 층');
      for(const rung of starts.slice(-4)){
        const b=button('',()=>{from=rung;options()});b.setAttribute('aria-pressed',String(rung===from));
        b.append(make('strong','',rung+'층'),make('small','',headStart(rung)?'은혜 '+headStart(rung)+'장':'처음부터'));pick.append(b);
      }
      foot.append(pick);
    }
    const go=button('ladder-go',()=>start('new',from));go.textContent=from+'층부터 오르기';foot.append(go);
  }
  options();
  info.append(scores,words,foot);board.append(art,info);root.append(board);
}
function summary(climb,won){
  const line=make('div','ladder-won');
  line.append(make('strong','',won.rung+'층을 올랐습니다'));
  if(won.record)line.append(make('em','','새 기록'));
  line.append(make('span','','생명 '+percent(climb.life)),make('span','','골드 +'+won.gold));
  if(won.dust)line.append(make('span','','정금 +'+won.dust));
  if(won.water)line.append(make('span','water','생명수 +'+won.water));
  if(won.talents)line.append(make('span','','달란트 +'+won.talents));
  for(const award of won.stones){const gem=make('span','ladder-gem');gem.append(stoneIcon(award.id),make('span','',stoneText(award).replace('기초석 ','')));line.append(gem)}
  return line;
}
export function showLadderDraft(root,climb,won,{pick}){
  const board=make('section','ladder-draft');
  if(won)board.append(summary(climb,won));
  const deck=make('div','ladder-deck');
  graceOffer(climb).forEach((g,i)=>{
    const rank=(climb.graces[g.id]||0)+1,card=button('ladder-card',()=>pick(g.id));card.style.setProperty('--i',i);
    card.append(icon(g.icon),make('strong','',g.name),pips(rank),make('p','',g.text(rank)));
    if(rank>1)card.append(make('small','was','지금 · '+g.text(rank-1)));
    card.append(make('small','ref',g.ref));deck.append(card);
  });
  board.append(deck);
  const next=rungPlan(climb.rung+1,climb.seed),foot=make('div','ladder-next');
  foot.append(make('span','','다음 '+next.rung+'층 · '+(isBethel(next.rung)?'벧엘을 지키는 '+foeName(next.church):next.kind==='elite'?'정예':'무리')),carried(climb));
  board.append(foot);root.append(board);
}
export function showBethel(root,climb,won,{pick,rest}){
  const board=make('section','ladder-draft bethel');
  if(won)board.append(summary(climb,won));
  const offer=burdenOffer(climb),deck=make('div','ladder-deck');
  offer.forEach((b,i)=>{
    const card=button('ladder-card burden',()=>pick(b.id));card.style.setProperty('--i',i);
    const top=make('span','ladder-half weight'),low=make('span','ladder-half strength');
    top.append(make('small','','짐'),make('p','',b.weight));low.append(make('small','','능력'),make('p','',b.strength));
    card.append(icon(b.icon),make('strong','',b.name),top,low,make('small','ref',b.ref));deck.append(card);
  });
  if(!offer.length){const go=button('ladder-go',()=>pick());go.textContent='더 오르기';deck.append(go)}
  board.append(deck);
  const foot=make('div','ladder-next'),down=button('ladder-second',rest);down.textContent='여기서 쉬고 내려가기';
  foot.append(quote('내 은혜가 네게 족하도다 이는 내 능력이 약한데서 온전하여짐이라','고후 12:9'),carried(climb),down);
  board.append(foot);root.append(board);
}
export function showLadderEnd(root,state,climb,{fallen}){
  const page=make('section','ladder-close'),board=make('div','ladder-end'),top=climb.stage==='fight'?climb.rung-1:climb.rung;
  const score=make('div','ladder-top');
  score.append(make('strong','',top?top+'층':'첫 층'),make('span','',top>climb.mark?'새 기록':climb.mark?'최고 '+climb.mark+'층':'첫걸음'),make('small','',climbTime(climb.seconds)));
  const gains=make('ul','ladder-gains'),g=climb.gains,stones=new Map();
  for(const id of g.stones)stones.set(id,(stones.get(id)||0)+1);
  const add=(name,value)=>{if(value)gains.append(make('li','',name+' +'+value))};
  add('골드',g.gold);add('정금',g.dust);add('생명수',g.water);
  for(const [id,n] of stones){const li=make('li','ladder-gem'),stone=foundationStone(id);if(!stone)continue;li.append(stoneIcon(id),make('span','',stone.name+(n>1?' ×'+n:'')));gains.append(li)}
  if(!gains.children.length)gains.append(make('li','','다음에는 한 층 더 오를 수 있습니다'));
  board.append(score,make('h3','','가지고 내려온 것'),gains,carried(climb),
    fallen?quote('대저 의인은 일곱번 넘어질찌라도 다시 일어나려니와','잠 24:16'):quote('여호와께서 과연 여기 계시거늘 내가 알지 못하였도다','창 28:16'));
  page.append(board,make('div','ladder-art plain'));root.append(page);
}
