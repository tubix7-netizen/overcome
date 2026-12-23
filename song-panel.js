import {quietField} from './touch-input.js';
import {attuneText,attunedRanks,compileSong,maxPieceRank,nameSong,ownedPieces,pieceCount,pieceRank,pieceSteps,pieceWords,piecesOf,setPiece,songKinds,songLore,songName,songPiece,songSeats,songSentence,songStage,songStages,songStore,sungRank,verseStrength} from './songs.js';
import {closeSongStage,openSongStage} from './song-stage.js';
const make=(tag,className,text)=>{const n=document.createElement(tag);if(className)n.className=className;if(text!==undefined)n.textContent=text;return n};
const NS='http://www.w3.org/2000/svg';
export function songGlyph(id,className='song-glyph'){
  const svg=document.createElementNS(NS,'svg'),path=document.createElementNS(NS,'path');
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('class',className);svg.setAttribute('aria-hidden','true');
  path.setAttribute('d',songPiece(id)?.icon||'M12 5v14M5 12h14');svg.append(path);return svg;
}
export const hueColor=id=>songPiece(id)?.color||'#cbb98b';
const pips=(rank,extra=0)=>{
  const row=make('span','song-pips');
  for(let i=0;i<maxPieceRank+Math.max(0,rank+extra-maxPieceRank);i++){const p=make('i');if(i<rank)p.className='on';else if(i<rank+extra)p.className='gear';row.append(p)}
  return row;
};
const openAt=['','교회 하나를 지나면 열립니다','교회 셋을 지나면 열립니다'];

export function showSongs(root,state,{items,canEdit,onChange,setup,still=false}){
  const songs=songStore(state);
  songs.seen=true;
  let index=Math.max(0,songs.list.findIndex((s,i)=>i<songs.opened&&!(s.when&&s.hue&&s.form)));
  if(songs.opened===1)index=0;
  let seat=songs.list[index].when?songs.list[index].hue?songs.list[index].form?2:2:1:0,looking=null,naming=false;
  const board=make('section','song-board'),list=make('nav','song-list'),desk=make('div','song-desk'),side=make('aside','song-side');
  list.setAttribute('aria-label','노래 목록');
  const view=make('div','song-view'),words=make('div','song-words');words.setAttribute('aria-live','polite');
  side.append(view,words);board.append(list,desk,side);root.append(board);
  const stage=openSongStage(view,setup(),still);
  if(!stage)view.hidden=true;
  let heard='';
  const ranks=()=>attunedRanks(items());
  function rehearse(voice){
    const key=voice?JSON.stringify([voice.form,voice.hue,voice.how,voice.stage,voice.count]):'';
    if(key===heard)return;heard=key;stage?.sing(voice);
  }
  function edit(kind,id){
    if(!canEdit())return;
    const song=songs.list[index],same=kind==='add'?song.add[seat-3]===id:false;
    if(!setPiece(state,index,seat,same?null:id))return;
    onChange?.();
    // Move on to the next empty seat, so a new song is written in one breath.
    const row=[song.when,song.hue,song.form,song.add[0]],empty=row.findIndex(v=>!v);
    if(!same&&empty>=0&&empty<4)seat=empty;
    looking=null;refresh();
  }
  function drawList(){
    list.replaceChildren(...songs.list.map((song,i)=>{
      const open=i<songs.opened,b=make('button','song-card');b.type='button';b.disabled=!open;b.style.setProperty('--hue',hueColor(song.hue));
      b.setAttribute('aria-pressed',String(open&&i===index));
      const disc=make('span','song-disc');disc.append(songGlyph(song.form));
      const copy=make('span','song-card-copy'),at=songStage(song.xp),next=songStages[at+1];
      copy.append(make('strong','',open?songName(song):(i+1)+'번째 노래'));
      if(!open)copy.append(make('small','',openAt[i]));
      else{
        copy.append(make('small','',songStages[at].name+(next?' · '+song.xp+' / '+next.at:' · 다 자람')));
        const bar=make('i','song-bar');bar.style.setProperty('--full',next?(song.xp-songStages[at].at)/(next.at-songStages[at].at):1);copy.append(bar);
      }
      b.dataset.stage=at;b.append(disc,copy);
      b.onclick=()=>{index=i;naming=false;looking=null;const s=songs.list[i];seat=!s.when?0:!s.hue?1:2;refresh()};
      return b;
    }));
  }
  function drawDesk(){
    const song=songs.list[index],held=ranks(),seats=[song.when,song.hue,song.form,...song.add],editable=canEdit();
    const line=make('div','song-line');line.setAttribute('role','tablist');line.setAttribute('aria-label','노래 문장');
    songSeats.forEach(([kind,ask],i)=>{
      const id=seats[i],p=songPiece(id),shut=i===4&&songStage(song.xp)<1,b=make('button','song-seat');
      b.type='button';b.setAttribute('role','tab');b.setAttribute('aria-selected',String(i===seat));b.dataset.kind=kind;b.disabled=shut;
      b.style.setProperty('--hue',kind==='hue'||kind==='form'?hueColor(song.hue):'#e8c983');b.toggleAttribute('data-empty',!p);
      b.append(make('small','',songKinds[kind]),songGlyph(id),make('strong','',p?p.name:shut?'화음 단계':i>2?'비어 있음':ask));
      b.setAttribute('aria-label',songKinds[kind]+' · '+(p?p.name:shut?'노래가 화음 단계로 자라면 열립니다':'비어 있음'));
      b.onclick=()=>{seat=i;looking=null;refresh()};line.append(b);
    });
    const [kind]=songSeats[seat],all=piecesOf(kind),owned=ownedPieces(state,kind),tray=make('div','song-tray');tray.dataset.kind=kind;
    const head=make('p','song-tray-head');head.append(make('strong','',songKinds[kind]+' 조각'),make('span','',owned.length+' / '+all.length));
    // Found pieces first; the unfound keep a place so the book feels finite.
    for(const p of [...owned,...all.filter(p=>!owned.includes(p))]){
      const have=pieceCount(state,p.id),b=make('button','song-piece'),elsewhere=(kind==='when'||kind==='form')?songs.list.findIndex((s,i)=>i!==index&&i<songs.opened&&s[kind]===p.id):-1;
      b.type='button';b.dataset.state=have?'owned':'missing';b.style.setProperty('--hue',p.color||(kind==='form'?hueColor(song.hue):'#e8c983'));
      b.setAttribute('aria-pressed',String(seats[seat]===p.id));b.toggleAttribute('data-looking',looking===p.id);
      b.append(songGlyph(p.id),make('strong','',p.name));
      if(have){const rank=pieceRank(state,p.id);b.append(pips(rank,sungRank(state,p.id,held)-rank))}
      else b.append(make('small','','미발견'));
      if(elsewhere>=0)b.append(make('em','song-tag',(elsewhere+1)+'번'));
      else if(kind==='add'&&song.add.includes(p.id)&&seats[seat]!==p.id)b.append(make('em','song-tag','사용 중'));
      else if(songs.fresh.includes(p.id))b.append(make('em','song-tag fresh','새'));
      b.setAttribute('aria-label',p.name+(have?' · '+pieceRank(state,p.id)+'단계':' · 아직 찾지 못함'));
      b.onclick=()=>{
        songs.fresh=songs.fresh.filter(id=>id!==p.id);
        if(have&&editable)edit(kind,p.id);
        if(!have||!editable){looking=looking===p.id?null:p.id;refresh()}
      };
      tray.append(b);
    }
    const shown=songPiece(looking||seats[seat]),note=make('p','song-note');
    if(shown){
      const n=pieceCount(state,shown.id),rank=pieceRank(state,shown.id),next=pieceSteps[rank],extra=(held[shown.id]||0);
      note.append(make('strong','',shown.name+(rank>0?' '+sungRank(state,shown.id,held)+'단계':'')),' ',pieceWords(shown.id,sungRank(state,shown.id,held)||1));
      if(n&&next)note.append(' ',make('small','','같은 조각 '+n+' / '+next));
      if(n&&extra)note.append(' ',make('small','song-gear','장비 울림 +'+extra));
      if(!n)note.append(' ',make('small','','곡식 단·정예·보스에게서 찾습니다.'));
    }else note.append(make('strong','',{when:'언제 부를지',hue:'어떤 빛깔일지',form:'무엇이 나올지',add:'어떻게 부를지'}[kind]+' 고르세요.'),' ',{when:'어떤 순간에 노래가 나올지 정합니다.',hue:'맞은 적에게 남는 힘을 정합니다.',form:'눈앞에 펼쳐질 모양을 정합니다.',add:'가락이 어떻게 변할지 더합니다. 비워 두어도 됩니다.'}[kind]);
    const scroll=desk.querySelector('.song-tray')?.dataset.kind===kind?desk.querySelector('.song-tray').scrollTop:0;
    desk.replaceChildren(line,head,tray,note);tray.scrollTop=scroll;
  }
  function drawWords(){
    const song=songs.list[index],voice=compileSong(state,song,ranks()),at=songStage(song.xp),editable=canEdit(),nodes=[];
    const title=make('div','song-title');
    if(naming){
      const input=make('input','song-name');input.type='text';input.maxLength=12;input.value=song.title;input.placeholder='노래 이름';input.setAttribute('aria-label','노래 이름');
      const done=()=>{if(!naming)return;naming=false;nameSong(state,index,input.value);onChange?.();refresh()};
      input.onblur=done;input.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter'){e.preventDefault();done()}if(e.key==='Escape'){naming=false;refresh()}};
      title.append(input);quietField(input);queueMicrotask(()=>input.focus());
    }else{
      title.append(make('strong','',songName(song)));
      if(voice&&editable){const b=make('button','song-rename','이름 짓기');b.type='button';b.onclick=()=>{naming=true;refresh()};title.append(b)}
    }
    nodes.push(title,make('p','song-sentence',songSentence(song)));
    if(voice){
      const facts=make('dl','song-facts'),fact=(k,v)=>{const row=make('div');row.append(make('dt','',k),make('dd','',v));facts.append(row)};
      fact('위력',Math.round(verseStrength(voice)*100)+'%');fact('쉼',Number(voice.gap.toFixed(1))+'초');
      fact('후렴',voice.chorus?voice.chorus+'번째마다':'아직');nodes.push(facts);
    }
    const next=songStages[at+1];
    nodes.push(make('p','song-growth',next?'노래로 적을 맞힐수록 자랍니다. 다음 '+next.name+' · '+next.words:'다 자란 노래입니다. '+songStages[at].words));
    if(!editable)nodes.push(make('p','song-growth','전투 중에는 살펴보기만 할 수 있습니다.'));
    words.replaceChildren(...nodes);
    rehearse(voice);
  }
  function refresh(){drawList();drawDesk();drawWords()}
  refresh();
  return {close:closeSongStage};
}
export {attuneText,songLore};

// The songs on the battle screen: what each one waits for, and when it sings.
export function createSongHud(parent,open){
  const bar=make('button','song-hud');bar.type='button';bar.setAttribute('aria-label','새 노래 열기');bar.hidden=true;parent.append(bar);
  bar.onclick=()=>open?.();
  const cells=[0,1,2].map(()=>{
    const cell=make('span','song-orb'),dots=make('span','song-dots');cell.append(songGlyph(null),dots);bar.append(cell);
    return {cell,dots,form:null,hue:null,fill:-1,chorus:-1};
  });
  return (list,busy)=>{
    const any=!!list?.some(Boolean);
    if(bar.disabled!==!!busy)bar.disabled=!!busy;
    if(bar.hidden===any)bar.hidden=!any;
    if(!any)return;
    cells.forEach((c,i)=>{
      const v=list[i];
      if(c.cell.hidden===!!v)c.cell.hidden=!v;
      if(!v)return;
      if(c.form!==v.form){c.form=v.form;c.cell.firstChild.replaceWith(songGlyph(v.form))}
      if(c.hue!==v.hue){c.hue=v.hue;c.cell.style.setProperty('--hue',hueColor(v.hue))}
      // While resting the rim refills; afterwards it counts toward the moment.
      const resting=v.wait>0,share=resting?1-v.wait/Math.max(.1,v.gap):v.need>1?v.count/v.need:1,fill=Math.round(Math.max(0,Math.min(1,share))*24);
      if(c.fill!==fill){c.fill=fill;c.cell.style.setProperty('--fill',fill*15+'deg')}
      c.cell.toggleAttribute('data-rest',resting);c.cell.toggleAttribute('data-sung',v.sung);c.cell.toggleAttribute('data-grand',v.grand);
      if(c.chorus!==v.chorusIn){c.chorus=v.chorusIn;c.dots.replaceChildren(...Array.from({length:Math.max(0,v.chorusIn-1)},()=>make('i')))}
      c.cell.toggleAttribute('data-next',v.chorusIn===1);
    });
  };
}
