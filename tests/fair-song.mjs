import assert from 'node:assert/strict';
import {playFairSong} from '../fair-song.js';

// Deterministic exercise of the mounted controls, including an interrupted
// demonstration. A single game panel is reused when the user goes back.
const notes=[],swings=[];
let wins=0,timer;
function element(tag){
  return {tag,children:[],dataset:{},isConnected:true,
    setAttribute(name,value){this[name]=value},
    append(...nodes){this.children.push(...nodes)},
    replaceChildren(...nodes){for(const child of this.children)child.isConnected=false;this.children=nodes},
    closest(){return this.hidden?this:null},
    firstElementChild:{animate(){swings.push(tag)}}};
}
const root=element('div');
const saved={document:globalThis.document,setTimeout,clearTimeout};
const random=Math.random;
try{
  globalThis.document={createElement:element,hidden:false};
  globalThis.setTimeout=cb=>{assert(!timer);timer=cb;return cb};
  globalThis.clearTimeout=id=>{if(timer===id)timer=null};
  const tick=()=>{const cb=timer;timer=null;cb()};
  const mount=(reduced=false)=>{
    playFairSong(root,{ring:i=>notes.push(i),onWin:()=>wins++,reduced});
    const [stage]=root.children,[score,listen,rack,feedback]=stage.children;
    const tune=score.children.map(n=>n.dataset.bell),buttons=rack.children;
    assert.deepEqual(new Set(tune),new Set([0,1,2]));
    assert.equal(tune.length,5);assert.equal(buttons.length,3);
    assert.equal(feedback.role,'status');
    assert(buttons.every(b=>b['aria-label']&&b.innerHTML.includes('<svg')));
    return {stage,score,tune,listen,buttons,feedback};
  };
  for(let n=0;n<4;n++){
    Math.random=()=>(n+.5)/4;
    const reduced=n%2===0;
    const {tune,score,listen,buttons,feedback}=mount(reduced);
    notes.length=swings.length=0;
    buttons[tune[0]].onclick();
    buttons[(tune[1]+1)%3].onclick();
    assert.match(feedback.textContent,/1 \/ 5.*괜찮아요/);
    assert.equal(score.children[0].dataset.state,'done');
    assert.equal(score.children[1].dataset.state,'next');
    notes.length=0;
    listen.onclick();
    for(const [j,i] of tune.entries()){
      assert.equal(score.children[j].dataset.state,'playing');
      assert(buttons[i].dataset.playing);
      tick();
    }
    assert.deepEqual(notes,tune);
    assert.equal(score.children[1].dataset.state,'next');
    assert(!timer);
    assert.equal(swings.length,reduced?0:7);
    listen.onclick();listen.onclick();assert(!timer);
    listen.onclick();buttons[tune[1]].onclick();assert(!timer);
    for(const i of tune.slice(2))buttons[i].onclick();
    assert(buttons.every(b=>b.disabled));assert(listen.disabled);
    for(const b of buttons)b.onclick();
    listen.onclick();assert(!timer);
    assert.equal(wins,n+1);
  }
  for(const hide of [()=>root.replaceChildren(),s=>s.hidden=true,()=>document.hidden=true]){
    const {stage,listen,buttons}=mount();
    listen.onclick();const count=notes.length;
    hide(stage);tick();buttons[0].onclick();
    assert(!timer);assert.equal(notes.length,count);
  }
  assert.equal(wins,4);
  console.log('All four bell phrases passed, including retry, replay, reduced motion, interruption and panel exit.');
}finally{
  Object.assign(globalThis,saved);
  Math.random=random;
}
