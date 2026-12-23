// node tests/steady60.mjs
// Refreshing the readings must not restyle or lay out the whole screen.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {quiet,replayClass} from '../quiet-dom.js';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
// A tiny element that counts what a browser would have to answer for.
class Text{constructor(d){this.nodeType=3;this.value=d;this.writes=0}get data(){return this.value}set data(v){this.value=v;this.writes++}}
class Base{
  constructor(){this.childNodes=[];this.swaps=0;this.flips=0;this.off=false}
  get firstChild(){return this.childNodes[0]||null}
  get textContent(){return this.childNodes.map(n=>n.data??n.textContent).join('')}
  set textContent(v){this.swaps++;this.childNodes=v?[new Text(String(v))]:[]}
  get hidden(){return this.off}
  set hidden(v){this.flips++;this.off=!!v}
}
class Node_ extends Base{}
{
  const e=quiet(new Node_());
  e.textContent='파도 1';assert.equal(e.swaps,1);const node=e.firstChild;
  e.textContent='파도 1';assert.equal(node.writes,0,'an equal reading writes nothing');
  e.textContent='파도 2';assert.equal(e.textContent,'파도 2');assert(e.firstChild===node&&e.swaps===1,'the text node stays');
  e.textContent=7;assert.equal(e.textContent,'7');
  e.textContent='';e.textContent='';e.textContent=null;assert.equal(e.textContent,'');assert.equal(e.swaps,2);
  e.hidden=false;assert.equal(e.flips,0);e.hidden=true;e.hidden=true;assert.equal(e.flips,1);assert(e.hidden);
  const mixed=quiet(new Node_());mixed.childNodes=[new Text('a'),new Base()];mixed.textContent='b';assert.equal(mixed.textContent,'b');assert.equal(mixed.childNodes.length,1);
}
{ // A short class animation starts again without a forced layout.
  const has=new Set(),e={classList:{contains:c=>has.has(c),add:c=>has.add(c),remove:c=>has.delete(c)}};
  replayClass(e,'grew');assert(has.has('grew'));
  let next;globalThis.requestAnimationFrame=f=>{next=f};replayClass(e,'grew');assert(!has.has('grew'));next();assert(has.has('grew'));
  delete globalThis.requestAnimationFrame;
}
// Every press used to restyle all of the screen through one of these.
const sheets=[...read('index.source.html').matchAll(/rel="stylesheet" href="([^"]+)"/g)].map(m=>m[1]);
for(const file of sheets){
  const css=read(file).replace(/\/\*[^]*?\*\//g,'');
  assert.doesNotMatch(css,/#game:has\(/,file+': the whole screen must not depend on what it holds');
  assert.doesNotMatch(css,/(?:^|[{}]\s*|[\w\])]\s+)(?<!and\s|or\s):has\(/m,file+': :has needs an element to hang on');
  assert.doesNotMatch(css,/:has\((#criticalHp|\.charge-rim|\.chest-label|#mount)/,file+': a fight state is a class');
}
const app=read('app.js'),hud=app.match(/^function updateHUD\(\)\{[^]*?^\}/m)[0]+read('gleaning-hud.js');
assert.doesNotMatch(hud,/offsetWidth|offsetHeight|clientWidth|clientHeight|getBoundingClientRect/);
const written=new Set([...hud.matchAll(/(?:^|[;{\s])\$\('(\w+)'\)\.(?:textContent|hidden)=/g)].map(m=>m[1]));
const quieted=app.match(/for\(const id of \[([^\]]+)\]\)quiet\(/)[1];
for(const id of written)assert(quieted.includes("'"+id+"'"),id+' is written every beat and must be quiet');
console.log('Steady: equal readings write nothing, states are classes, no layout is forced.');
