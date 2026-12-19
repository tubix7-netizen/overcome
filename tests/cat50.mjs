import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {newGame,normalizeState} from '../journey.js';
import {makeWorld} from '../world.js';
import {townGoal} from '../village-streets.js';
import {atBakery,changeCat,deliver,favor} from '../village-post.js';
import {villageServiceOptions} from '../village-care.js';
import {displayPet,displayPost} from '../post-view.js';

const village=makeWorld({kind:'village'}),bakery=townGoal(village,'bakery'),other=townGoal(village,'spices');
const s=newGame(),bag=s.postbag,actor={x:bakery.x,z:bakery.z};
const first={coat:'ginger',name:'보리',follow:false},next={coat:'night',name:'별빛',follow:true};
assert.ok(!changeCat(s,first,village,actor,bakery));
assert.ok(!deliver(s,'loaf','home',first));
assert.ok(deliver(s,'loaf','bakery'));
for(const name of ['별빛1','보 리','J한','🐾','abcdefghi','가호',null]){
  assert.ok(!deliver(s,'loaf','home',{...first,name}));
  assert.equal(s.talents,0);assert.equal(bag.claimed.length,0);
}
assert.ok(deliver(s,'loaf','home',first));
assert.ok(!deliver(s,'loaf','home',next));
assert.equal(bag.follow,false);
const initial=structuredClone(bag);
for(const args of [[],[village,actor,other],[village,actor,{...bakery}],
  [village,{...actor,z:actor.z+1.41},bakery],[{...village,interior:'home'},actor,bakery]]){
  assert.ok(!changeCat(s,next,...args));
  assert.deepEqual(bag,initial);
}
for(const bad of [{...next,name:'bad?'},{...next,coat:'__proto__'}]){
  assert.ok(!changeCat(s,bad,village,actor,bakery));
}
assert.deepEqual(bag,initial);
assert.ok(changeCat(s,next,village,actor,bakery));
assert.equal(bag.name,'별빛');assert.equal(bag.coat,'night');
assert.equal(bag.follow,false);assert.equal(s.talents,1);
assert.equal(newGame().postbag.catNames.night,'밤이');
const old=structuredClone(s);
delete old.postbag.catNames;
assert.deepEqual(normalizeState(old).postbag,bag);
old.postbag.name='옛날1';
assert.equal(normalizeState(old).postbag.name,'밤이');

// Run the game's actual post, care and merchant callbacks. The DOM and
// renderer are stubs, but selection, routing and state changes are live.
const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');
const functions=['showPet','showPost','villageStall','guideTown'].map(name=>
  app.match(new RegExp('^function '+name+'\\([^]*?^\\}','m'))[0]).join('\n');
function element(tag){
  return {tag,children:[],dataset:{},attributes:{},
    append(...children){this.children.push(...children)},
    setAttribute(k,v){this.attributes[k]=v},
    click(){if(!this.disabled)this.onclick()}
  };
}
function all(node){return [node,...node.children.filter(child=>typeof child==='object').flatMap(all)]}
globalThis.document={createElement:element};
const actions=[],panel=element('panel'),body=element('div'),noop=()=>{};
const ctx={
  s,village,world:village,hero:{...actor,hp:100,mana:70},place:'village',mode:'world',r:()=>s.run,
  companion:{},practice:false,guestLab:false,townRoute:null,doorGrace:0,townGoal,destinationName:()=>bakery.label,
  displayPet,displayPost,favor,changeCat,atBakery,villageServiceOptions,maxMana:()=>70,potionCount:()=>0,$:id=>id==='panel'?panel:body,
  toast:noop,sound:noop,save:noop,petHello:()=>ctx.pats++,pats:0,
  panel(k,t,text,exit,tone){panel.dataset.tone=tone;actions.length=0;body.children=[];ctx.mode='panel'},
  action(label,fn){const button=element('button');button.textContent=label;button.onclick=fn;actions.push(button);return button},
  returnWorld(){ctx.mode='world'}
};
runInNewContext(functions,ctx);
const action=label=>actions.find(a=>a.textContent===label);
const inputs=()=>all(body).filter(el=>el.tag==='input');
const coat=id=>all(body).find(el=>el.dataset.coat===id);
try{
  ctx.world={kind:'village',interior:'home'};
  ctx.showPet();
  assert.equal(inputs().length,0);assert.ok(!coat('night'));
  action('쓰다듬기').click();assert.equal(ctx.pats,1);assert.equal(bag.follow,false);
  ctx.showPet();action('마을 산책하기').click();assert.equal(bag.follow,true);
  ctx.world=village;
  ctx.showPost();action('별빛 돌보기').click();
  assert.equal(inputs().length,0);assert.ok(!coat('ginger'));
  const before={...ctx.hero};
  action('빵집 길 표시').click();
  assert.equal(ctx.townRoute,'bakery');assert.deepEqual(ctx.hero,before);assert.equal(ctx.mode,'world');
  ctx.villageStall(other);assert.ok(!action('고양이 선택과 이름 변경'));
  ctx.villageStall(bakery);action('고양이 선택과 이름 변경').click();
  const [input]=inputs();assert.equal(input.value,'별빛');
  assert.ok(action('이름 바꾸기').disabled);
  input.value='별빛2';input.oninput();assert.ok(action('이름 바꾸기').disabled);
  input.value='새별';input.oninput();assert.ok(!action('이름 바꾸기').disabled);
  ctx.hero.z+=2;action('이름 바꾸기').click();assert.equal(bag.name,'별빛');
  ctx.hero.z=actor.z;
  action('이름 바꾸기').click();assert.equal(bag.name,'새별');
  ctx.villageStall(bakery);action('고양이 선택과 이름 변경').click();
  coat('snow').click();assert.equal(inputs()[0].value,'구름');
  action('취소').click();assert.equal(bag.name,'새별');assert.equal(bag.coat,'night');
  action('고양이 선택과 이름 변경').click();coat('ginger').click();action('새 식구 맞이하기').click();
  assert.equal(bag.name,'보리');assert.equal(bag.coat,'ginger');
  assert.equal(normalizeState(s).postbag.catNames.night,'새별');
  assert.equal(s.talents,1);assert.deepEqual(bag.claimed,['loaf']);
}finally{delete globalThis.document}
console.log('First adoption, home care, physical bakery, name validation, cancellation and saved cat names passed.');
