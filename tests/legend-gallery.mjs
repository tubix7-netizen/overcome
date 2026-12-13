// node tests/legend-gallery.mjs
import assert from 'node:assert/strict';
import {showLegends} from '../legend-gallery.js';
import {uniqueGear,lanternLegends} from '../unique-gear.js';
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
for(const id of lanternLegends){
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
assert.equal(drawings.size,30);
const legends=Object.keys(uniqueGear).filter(id=>uniqueGear[id].rar==='legend');
const state={run:{weapon:'bow',equipment:{weapon:'w'},inventory:[
  {unique:'twinDawn',id:'w2',level:5,rar:'legend',slot:'weapon'},
  {unique:'twinDawn',id:'w',level:3,rar:'legend',slot:'weapon'},
  {unique:'ribbonOath',id:'a',level:5,rar:'legend',slot:'belt'},
  {unique:'wellCrown',id:'bad',level:5,rar:'legend',slot:'shield'}
]}};
for(const preview of [undefined,state]){
  const original=JSON.stringify(preview);
  const root=new Node();showLegends(root,preview);
  const cells=root.all('lg-cell');
  assert.equal(cells.length,legends.length);assert.equal(legends.length,16);
  assert.equal(root.all('lg-new').length,1);
  if(preview){
    assert.equal(cells[0].dataset.owned,'equipped');
    assert.equal(cells.filter(t=>t.dataset.owned==='bag').length,1);
    assert(root.text.includes('2 / 16')&&root.text.includes('착용 중')&&root.text.includes(' +3'));
    const toggle=root.all('lg-switch')[0];
    toggle.onclick();assert.equal(cells[0].children[0].dataset.artKey,'twinDawn/bow');
    assert.equal(root.all('lg-halo')[0].children[0].dataset.artKey,'twinDawn/bow');
    toggle.onclick();assert.equal(cells[0].children[0].dataset.artKey,'twinDawn/sword');
  }else assert(!root.all('lg-switch').length);
  for(const cell of cells){
    cell.onclick();
    const spec=uniqueGear[cell.dataset.design];
    assert(root.text.includes(spec.name)&&root.text.includes(spec.effect));
    assert.equal(cells.filter(c=>c.attrs['aria-pressed']==='true').length,1);
    assert.equal(root.all('lg-new').length,Number(lanternLegends.includes(cell.dataset.design)));
  }
  assert.equal(JSON.stringify(preview),original);
}
console.log('Legend gallery passed: 12 atlas positions, 30 new illustrations, 16 entries, class preview, equipped and carried pieces.');
