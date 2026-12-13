// Short three-note phrases. The same notes stay on the stand while the
// player listens, makes a mistake or stops a demonstration mid-phrase.
const phrases=[[0,1,2,1,0],[0,2,1,2,0],[2,0,1,2,0],[1,2,0,1,0]];
const bells=[
  {name:'잎',pitch:'낮은음',colors:['#094043','#56b9a0','#c5ffe4','#358d80','#185855','#082d38','#479984'],
    mark:'M2 16Q0 3 19 1Q21 18 5 18L15 5Z M0 21L4 15L6 17L2 22Z'},
  {name:'해',pitch:'가운데 음',colors:['#804020','#f9b440','#fff1ac','#dc8c2e','#ac5a20','#642c1b','#f6bc5a'],
    mark:'M11 0L13 4L19 3L18 8L22 11L18 14L19 19L13 18L11 22L8 18L3 19L4 14L0 11L4 8L3 3L8 4Z M11 6A5 5 0 1 0 11 16A5 5 0 1 0 11 6 M11 8A3 3 0 1 0 11 14A3 3 0 1 0 11 8'},
  {name:'달',pitch:'높은음',colors:['#531c37','#dd7986','#ffd2ad','#bc4659','#76233e','#400f29','#b85467'],
    mark:'M10 1A10 10 0 1 0 21 13Q6 18 10 1Z M16 1L17 5L21 6L17 7L16 11L15 7L11 6L15 5Z'}
];
function emblem(i){
  return '<svg viewBox="0 0 22 22" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="'+bells[i].mark+'"/></svg>';
}

// Raised brass ribs, coloured bronze and one recessed enamel seal per bell.
function casting(i){
  const id='fair-bell-'+i;
  const paint=key=>'url(#'+id+key+')';
  const gradient=(key,colors)=>'<linearGradient id="'+id+key+'">'+
    colors.map((color,index)=>'<stop offset="'+[0,16,28,47,63,84,100][index]+'%" stop-color="'+color+'"/>').join('')+'</linearGradient>';
  const gild=paint('g');
  return `<svg aria-hidden="true" viewBox="0 0 100 106">
    <defs>
      ${gradient('g',['#b57230','#ffe89f','#fffcdb','#e3aa55','#ffc870','#915023','#ffeaa2'])}
      ${gradient('b',bells[i].colors)}
    </defs>
    <g stroke="#321928" stroke-width="1.5" fill="${gild}">
      <path d="M50 0V18" stroke="#c89254" stroke-width="4"/>
      <circle cx="50" cy="13" r="8"/><circle cx="50" cy="13" r="4" fill="#301e22"/>
      <path d="M47 0H53V10L50 13L47 10Z" stroke-width="1"/>
      <ellipse cx="50" cy="84" rx="42" ry="11" fill="#281523" stroke="#e2a957"/>
      <ellipse cx="50" cy="82" rx="35" ry="9" fill="#100e1f" stroke="#703f2b"/>
      <path d="M47 80H53V90A7 7 0 1 1 47 90Z"/>
      <path d="M9 82C29 63 9 23 48 20H52C91 23 71 63 91 82Q50 93 9 82Z" fill="${paint('b')}"/>
      <path d="M39 19Q50 16 61 19V24Q50 27 39 24Z"/>
      <path d="M26 36Q50 43 74 36L75 40Q50 47 25 40ZM21 68Q50 76 79 68L80 72Q50 81 20 72Z" stroke-width=".75"/>
      <path d="M12 77Q50 87 88 77L94 84Q50 96 6 84Z"/>
      <circle cx="50" cy="58" r="14.5" stroke-width="1"/>
      <circle cx="50" cy="58" r="12.7" fill="${bells[i].colors[5]}"/>
    </g>
    <path d="M24 43L41 45M59 45L76 43M18 74Q50 82 82 74" fill="none" stroke="#ffe49d" stroke-width="1"/>
    <path d="M31 32Q45 26 65 30Q47 23 31 32M29 44Q28 57 23 65Q30 59 32 46Z" fill="#fff6ca" opacity=".68"/>
    <path d="M50 27L54 32L50 37L46 32ZM29 56L32 52L34 56L32 60ZM66 56L68 52L71 56L68 60Z" fill="#fff8c3"/>
    <path transform="translate(40 48) scale(.91)" fill="#ffdf88" fill-rule="evenodd" d="${bells[i].mark}"/>
    <path d="M9 84Q50 95 91 84" stroke="#ffe4a4" stroke-width="1.5" fill="none"/>
  </svg>`;
}

function node(tag,className){
  const el=document.createElement(tag);
  el.className=className;
  if(tag==='button')el.type='button';
  return el;
}

export function playFairSong(root,{onWin,ring,reduced=false}){
  const phrase=phrases[Math.floor(Math.random()*phrases.length)];
  const stage=node('div','fair-song'),score=node('ol','song-score'),rack=node('div','song-rack');
  const listen=node('button','song-listen'),feedback=node('div','song-feedback');
  score.setAttribute('aria-label','종을 울릴 순서');
  feedback.setAttribute('role','status');
  const notes=phrase.map(i=>{
    const bead=node('li','song-note');
    bead.dataset.bell=i;bead.innerHTML=emblem(i)+bells[i].name;
    score.append(bead);return bead;
  });
  const buttons=bells.map(({name,pitch},i)=>{
    const button=node('button','song-bell');
    button.dataset.bell=i;button.setAttribute('aria-label',name+' 종 · '+pitch);
    button.innerHTML=casting(i)+'<span>'+name+'</span>';
    button.onclick=()=>strike(i);
    rack.append(button);return button;
  });
  stage.append(score,listen,rack,feedback);
  root.replaceChildren(stage);

  let step=0,beat=-1,timeout;
  const playable=()=>step<phrase.length&&stage.isConnected&&!stage.closest('[hidden]')&&!document.hidden;
  function paint(hint=''){
    const playing=beat>=0;
    listen.textContent=playing?'멈추기':'곡 듣기';
    listen.dataset.playing=playing;
    for(const [j,bead] of notes.entries()){
      bead.dataset.state=playing?(beat===j?'playing':'rest'):j<step?'done':j===step?'next':'rest';
    }
    for(const [i,button] of buttons.entries())button.dataset.playing=phrase[beat]===i;
    const next=bells[phrase[step]];
    const tip=playing?'불이 들어오는 순서를 살펴보세요.':
      !next?'세 종이 한 곡으로 울렸어요!':hint||(!step?'왼쪽부터 차례로 종을 울려 보세요.':'다음은 '+next.name+' 종이에요.');
    feedback.textContent=step+' / '+phrase.length+'　'+tip;
  }
  function sound(i){
    ring(i);
    const bell=buttons[i].firstElementChild;
    if(!reduced&&bell.animate){
      bell.animate([0,12,-9,5,-2,0].map(deg=>({transform:'rotate('+deg+'deg)'})),{duration:495,easing:'ease-out'});
    }
  }
  function stop(){
    clearTimeout(timeout);beat=-1;
  }
  function demo(){
    if(!playable()||++beat===phrase.length){stop();paint();return}
    paint();sound(phrase[beat]);
    timeout=setTimeout(demo,540);
  }
  listen.onclick=()=>{
    if(beat<0)demo();
    else{stop();paint()}
  };
  function strike(i){
    if(!playable())return;
    stop();sound(i);
    if(i!==phrase[step]){
      paint('괜찮아요. '+bells[phrase[step]].name+' 종부터 이어 보세요.');return;
    }
    step++;paint();
    if(step===phrase.length){
      for(const b of [...buttons,listen])b.disabled=true;
      onWin();
    }
  }
  paint();
}
