// node tests/pace59.mjs
// A stuttering phone gets a lighter picture; a capped screen keeps its full one.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makePace} from '../frame-pace.js';
function play(pace,seconds,cost){const seen=[];for(let t=0;t<seconds;){const f=cost(pace.level,t);pace.step(f);seen.push(pace.level);t+=f}return seen}
// 40 frames a second at full size used to be left alone.
const gpu=[.026,.0215,.0166,.0166],p=makePace(4);play(p,8,l=>gpu[l]);
assert.equal(p.level,2);
// It may try the finer picture again, but must not keep flickering between two.
const seen=play(p,90,l=>gpu[l]);let swaps=0;for(let i=1;i<seen.length;i++)if(seen[i]!==seen[i-1])swaps++;
assert(swaps<=16,'swaps '+swaps);assert(seen.filter(l=>l>=2).length>seen.length*.85);
// Low-power mode caps the screen at 30: lowering the picture cannot help.
const saver=makePace(4);play(saver,12,()=>1/30);assert.equal(saver.level,0);assert(saver.capped);
play(saver,6,()=>.060);assert(saver.level>0,'a capped phone can still struggle');
const smooth=makePace(4);play(smooth,20,()=>1/60);assert.equal(smooth.level,0);
const awful=makePace(4);play(awful,1.2,()=>.09);assert(awful.level>=2,'answers a crawl at once');
play(awful,60,()=>1/60);assert.equal(awful.level,0,'and recovers');
const hitch=makePace(4);play(hitch,3,()=>1/60);hitch.step(.4);play(hitch,3,()=>1/60);assert.equal(hitch.level,0);
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const frame=read('app.js').match(/^function redraw\(dt\)\{[^]*?^\}/m)[0]+read('renderer.js').match(/^  function render\(cam,key[^]*?^  \}/m)[0];
assert.doesNotMatch(frame,/clientWidth|clientHeight|getBoundingClientRect|offsetWidth/,'a frame never forces page layout');
console.log('Pace: lowers at 40 fps, keeps a 30 fps cap sharp, recovers without flicker; frames force no layout.');
