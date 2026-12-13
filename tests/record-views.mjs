// node tests/record-views.mjs
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {CHURCH_IDS,CAMPAIGN} from '../campaign.js';
import {newGame,setPilgrim,saveSlot,loadSlot,deleteSlot,cycleInfo} from '../journey.js';
import {equipmentLook} from '../equipment.js';

// Exercise the shipped handlers against a private in-memory store, including the
// real normalization, legacy deletion markers and storage-error paths.
const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');
const from=app.indexOf('function paintRecord('),to=app.indexOf('function guide(ret)',from);
assert(from>=0&&to>from,'Cannot locate the record view handlers');
const data=new Map([['wao-active','2'],['wao_slot2','legacy'],['unrelated','preserve']]);
let blocked=false,focused,back,notice,started;
const store={
  getItem:key=>data.get(key)??null,
  setItem(key,value){if(blocked)throw Error('storage unavailable');data.set(key,value)},
  removeItem:key=>data.delete(key)
};
class Element {
  children=[];dataset={};className='';textContent='';
  classList={add:cls=>this.className=cls,toggle:(cls,on)=>this.className=on?cls:''};
  append(...items){this.children.push(...items)}
  prepend(...items){this.children.unshift(...items)}
  setAttribute(key,value){this[key]=value}
  focus(){focused=this}
  click(){if(!this.disabled)this.onclick()}
  get text(){return this.textContent+this.children.map(el=>el.text).join('')}
  find(cls){return this.children.find(el=>el.className===cls)}
  querySelector(selector){
    return this.children.find(el=>selector==='.record-card[data-number="'+el.dataset.number+'"]');
  }
}
const actions=new Element(),body=new Element(),panel=new Element();
const button=cls=>actions.find(cls),card=n=>actions.children[n-1];
const ui={
  slot:2,loadSlot,deleteSlot,equipmentLook,CHURCH_IDS,labCallingNames:{sword:'검사'},
  churchNames:Object.fromEntries(CHURCH_IDS.map(id=>[id,CAMPAIGN[id].name])),
  cycleLabel:state=>cycleInfo(state).round+'회차',
  document:{createElement:()=>new Element()},$:id=>({panel,panelBody:body,panelActions:actions})[id],
  startTitle(){},start:(...args)=>started=args,write:store.setItem,toast:text=>notice=text,
  insignia:()=>new Element(),pilgrimScenery(){},setPilgrimPortraitImage:(img,gender)=>img.gender=gender,
  panel(kicker,title,text,ret,tone){
    assert.equal(tone,'slots');back=ret;focused=null;panel.className='';
    actions.children=[];body.children=[];body.textContent=text;
  },
  action(text,onclick,cls){
    const el=Object.assign(new Element(),{textContent:text,onclick,className:cls});
    actions.append(el);return el;
  }
};
runInNewContext(app.slice(from,to),ui,{filename:'record-views.app.js'});

function exercise(){
  ui.selectSlot(true);
  assert.equal(actions.children.length,3);
  assert(actions.children.every(el=>!el.disabled&&el.find('record-plus')));
  card(1).click();assert.deepEqual(started,[1,true]);
  const state=newGame();
  assert(setPilgrim(state,{name:'은혜',gender:'female'}));
  state.run.clearedChurches=['ephesus','pergamum'];state.run.level=7;
  assert(saveSlot(2,state)&&saveSlot(3,newGame()));
  ui.selectSlot(false);
  assert(card(1).disabled&&card(1).find('record-empty-mark'));
  assert.equal(card(2).find('record-portrait').gender,'female');
  assert.equal(card(2).find('record-name').textContent,'은혜');
  assert.equal(card(2).find('record-calling').textContent,'검사 · 레벨 7');
  assert.match(card(2).find('record-location').textContent,/정화 2\/7/);
  const seals=card(2).find('record-seals').children;
  assert.equal(seals.length,7);assert.equal(seals.filter(el=>el.className==='lit').length,2);
  assert(card(2).find('record-latest')&&!card(3).find('record-latest'));
  assert.equal(card(3).find('record-name').textContent,'이름 없는 순례자');
  card(2).click();assert.deepEqual(started,[2,false]);

  assert(saveSlot(1,newGame()));
  ui.selectSlot(true);assert([1,2,3].every(n=>card(n).disabled));
  card(2).click();assert.deepEqual(started,[2,false]);
  button('secondary').click();
  assert.equal(panel.className,'record-manager');
  assert(card(2).find('record-check'));
  const before=new Map(data);
  card(2).click();
  assert.equal(panel.className,'record-confirm');
  assert.equal(body.find('record-card').find('record-name').textContent,'은혜');
  assert.match(body.find('record-loss').text,/복구할 수 없습니다/);
  assert.equal(button('danger').textContent,'기록 2 삭제');
  assert.equal(focused,button('secondary'));assert.equal(focused.textContent,'취소');
  focused.click();assert.equal(focused,card(2));
  card(2).click();back();assert.equal(focused,card(2));
  assert.deepEqual(data,before);
  assert.equal(deleteSlot(4),false);
  blocked=true;card(2).click();button('danger').click();blocked=false;
  assert.match(notice,/지울 수 없습니다/);
  assert.equal(panel.className,'record-confirm');assert.deepEqual(data,before);
  back();

  card(1).click();button('danger').click();
  assert.equal(loadSlot(1),null);assert.equal(ui.slot,2);assert.equal(data.get('wao-active'),'2');
  assert.equal(data.get('wao.pilgrimage.slot.2'),before.get('wao.pilgrimage.slot.2'));
  assert(card(1).disabled);assert.equal(focused,button('secondary'));
  card(1).click();assert.equal(panel.className,'record-manager');
  data.set('wao.pilgrimage.slot.1','malformed');
  assert.equal(loadSlot(1),null);
  card(2).click();button('danger').click();
  assert.equal(loadSlot(2),null);assert(!data.has('wao_slot2'));
  assert.equal(data.get('wao.pilgrimage.slot.2.deleted'),'1');
  assert.equal(data.get('wao.pilgrimage.slot.3'),before.get('wao.pilgrimage.slot.3'));
  assert.equal(data.get('wao-active'),'3');assert.equal(ui.slot,3);assert(card(3).find('record-latest'));
  card(3).click();button('danger').click();
  assert.equal(ui.slot,1);assert.equal(data.get('wao-active'),'1');
  assert.match(body.textContent,/저장된 기록이 없습니다/);
  assert([1,2,3].every(n=>card(n).disabled));
  button('secondary').click();assert(actions.children.every(el=>!el.disabled&&el.find('record-plus')));
  assert.equal(data.get('unrelated'),'preserve');
}
const original=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
Object.defineProperty(globalThis,'localStorage',{value:store,configurable:true});
try{exercise()}finally{
  if(original)Object.defineProperty(globalThis,'localStorage',original);
  else delete globalThis.localStorage;
}
console.log('Record views passed: new, resume, manage, cancel, storage errors, deletion and active-slot fallback.');
