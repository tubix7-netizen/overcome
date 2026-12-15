// node tests/legend-gallery.mjs
import assert from 'node:assert/strict';
import {showLegends} from '../legend-gallery.js';
import {uniqueGear,lanternLegends} from '../unique-gear.js';
import {covenantGear} from '../covenant-gear.js';
import {voyageGear} from '../voyage-gear.js';
import {gearIcon} from '../reward-icons.js';
import {equipmentWeapons} from '../gear-appearance.js';

class Node{
  dataset={};attrs={};children=[];className='';textContent='';
  classList={add:c=>{this.className+=' '+c}};
  style={setProperty(k,v){this[k]=v}};
  setAttribute(k,v){this.attrs[k]=v}
  append(...children){this.children.push(...children)}
  replaceChildren(...children){this.children=children}
  all(name){return this.children.flatMap(child=>[...child.className.split(' ').includes(name)?[child]:[],...child.all(name)])}
  get text(){return this.textContent+this.children.map(c=>c.text).join('')}
}
globalThis.document={createElement:()=>new Node(),getElementById:()=>null};
const old=['lampblade','thunderCrown','pilgrimCoat','patientGirdle','stormSandals','dawnMirror',
  'splitEdge','dewHood','reedMail','cinderKnot','swiftSoles','stoneGate'];
for(const [n,unique] of old.entries()){
  const {slot,rar}=uniqueGear[unique],legacy=gearIcon(slot,'sword',{slot,rar,unique});
  assert.equal(legacy.dataset.artCollection,'unique-gear');
  assert.equal(legacy.style.backgroundPosition,(n%4*100/3)+'% '+(Math.floor(n/4)*50)+'%');
}
const drawings=new Set();
for(const id of [...lanternLegends,...Object.keys(voyageGear),...Object.keys(covenantGear)]){
  const {slot,rar}=uniqueGear[id];
  for(const weapon of slot==='weapon'?equipmentWeapons:['sword']){
    const shape=slot==='weapon'?weapon:slot;
    const icon=gearIcon(slot,weapon,{unique:id,slot,rar,motifWeapon:weapon,level:5});
    assert.equal(icon.dataset.artKey,id+'/'+shape);
    assert.equal(icon.dataset.gearUnique,id);
    assert.equal(icon.style['--gear-forge'],'100%');
    const uri=icon.style.backgroundImage;
    assert(uri.startsWith('url("data:image/svg+xml;'));
    const svg=decodeURIComponent(uri.split(',')[1].slice(0,-2));
    assert(svg.startsWith('<svg ')&&svg.endsWith('</svg>'));
    assert(!/(?:href=|<script|undefined|NaN|onload=)/i.test(svg));
    for(const [,name] of svg.matchAll(/url\(#(\w+)\)/g))assert(svg.includes('id="'+name+'"'));
    drawings.add(svg);
  }
}
assert.equal(drawings.size,190);
const legends=Object.keys(uniqueGear).filter(id=>uniqueGear[id].rar==='legend');
const state={run:{weapon:'bow',equipment:{weapon:'w'},inventory:[
  {unique:'twinDawn',id:'w2',level:5,rar:'legend',slot:'weapon'},
  {unique:'twinDawn',id:'w',level:3,rar:'legend',slot:'weapon'},
  {unique:'ribbonOath',id:'a',level:5,rar:'legend',slot:'belt'},
  {unique:'wellCrown',id:'bad',level:5,rar:'legend',slot:'shield'}
]}};
for(const preview of [undefined,null,state]){
  const original=JSON.stringify(preview);
  const root=new Node();showLegends(root,preview);
  const cells=root.all('lg-cell');
  assert.equal(cells.length,legends.length);assert.equal(legends.length,56);
  assert.equal(root.all('lg-new').length,preview?0:1);
  if(preview){
    const dawn=cells.find(cell=>cell.dataset.design==='twinDawn');
    assert.equal(dawn.dataset.owned,'equipped');
    assert.equal(cells.filter(t=>t.dataset.owned==='bag').length,1);
    assert(root.text.includes('2 / 56')&&root.text.includes('착용 중')&&root.text.includes(' +3'));
    const toggle=root.all('lg-switch')[0];
    toggle.onclick();assert.equal(dawn.children[0].dataset.artKey,'twinDawn/bow');
    assert.equal(root.all('lg-halo')[0].children[0].dataset.artKey,'twinDawn/bow');
    toggle.onclick();assert.equal(dawn.children[0].dataset.artKey,'twinDawn/sword');
    assert(root.all('lg-power')[0].text.includes('재발동 4초'));
  }else{
    assert(!root.all('lg-switch').length);
    assert(!root.all('lg-owner').length);
    assert(!root.text.includes('미보유'));
    assert(root.all('lg-link')[0].text.includes('각성 2개'));
  }
  for(const [i,count] of [56,46].entries()){
    root.all('lg-tab')[i].onclick();
    const current=root.all('lg-cell');
    assert.equal(current.length,count);
    for(const cell of current){
      cell.onclick();
      const spec=uniqueGear[cell.dataset.design];
      assert.equal(spec.rar,i?'epic':'legend');
      assert(root.text.includes(spec.name)&&root.text.includes(spec.effect));
      assert.equal(current.filter(c=>c.attrs['aria-pressed']==='true').length,1);
      assert.equal(root.all('lg-new').length,Number(Object.hasOwn(voyageGear,cell.dataset.design)||Object.hasOwn(covenantGear,cell.dataset.design)));
    }
  }
  const search=root.all('lg-input')[0],slot=root.all('lg-slot')[0],owner=root.all('lg-owner')[0];
  const query=s=>{search.value=s;search.oninput()};
  const ids=()=>root.all('lg-cell').map(cell=>cell.dataset.design);
  const choose=(control,value)=>{control.value=value;control.onchange()};
  // Korean IME input is normalized without replacing the search field.
  query('생명의 가 지'.normalize('NFD'));
  assert.equal(search,root.all('lg-input')[0]);
  assert.deepEqual(ids(),['covenantL4']);
  assert.equal(root.all('lg-tab')[0].attrs['aria-pressed'],'true');
  assert(root.all('lg-link')[0].text.includes('달무리'));
  query('달무리');
  assert.deepEqual(ids().sort(),legends.filter(id=>uniqueGear[id].slot==='weapon').sort());
  choose(slot,'armor');
  assert.equal(ids().length,0);
  root.all('lg-reset')[0].onclick();
  assert.equal(search.value,'');assert.equal(slot.value,'all');
  assert.equal(ids().length,legends.length);
  if(preview){
    choose(owner,'held');
    assert.deepEqual(ids().sort(),['ribbonOath','twinDawn']);
    choose(owner,'equipped');
    assert.deepEqual(ids(),['twinDawn']);
    choose(owner,'none');
    assert.equal(ids().length,legends.length-2);
    choose(slot,'weapon');
    assert(ids().length>1&&ids().every(id=>id!=='twinDawn'&&uniqueGear[id].slot==='weapon'));
    const detail=root.all('lg-detail')[0];
    detail.scrollTop=85;
    root.all('lg-cell')[1].onclick();
    assert.equal(detail.scrollTop,0);
  }
  assert.equal(JSON.stringify(preview),original);
}
console.log('Legend gallery passed: 12 atlas positions, 190 SVG illustrations, 102 entries, class preview, search, awakening, ownership and title filters.');
