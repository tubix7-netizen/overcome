import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {createVitals} from '../vitals-glass.js';

const app=readFileSync(new URL('../app.js',import.meta.url),'utf8');
const callback=app.match(/^function updateDamageFeedback\(dt\)\{[^]*?^\}/m)[0];

// Record even redundant DOM writes. Simulate raster contents by carrying the
// impact circles forward when a cached pane is copied to the next stage.
export function fixture(hero={hp:100,maxHp:100}){
  const work={writes:0,draws:0,animations:0,cancels:0,canvases:0};
  const watch=obj=>new Proxy(obj,{set(target,key,value){
    work.writes++;
    return Reflect.set(target,key,value);
  }});
  const paths=[],children=[],queue=[],gradient={addColorStop(){}};
  const draw=()=>work.draws++;
  const layer=watch({hidden:true,style:watch({}),
    append(...nodes){work.writes++;children.push(...nodes)},
    insertBefore(node,next){
      assert.ok(children.includes(next));
      work.writes++;
      children.splice(children.indexOf(next),0,node);
    }});
  const label=watch({hidden:true,textContent:'위험'});
  globalThis.requestIdleCallback=fn=>queue.push(fn);
  globalThis.Path2D=class{constructor(path){paths.push(path)}};
  globalThis.document={hidden:false,createElement(tag){
    assert.equal(tag,'canvas');
    work.canvases++;
    const chips=[],axes=[];
    const ctx={save(){},restore(){},scale(){},translate(){},fill:draw,stroke:draw,fillRect:draw,
      createRadialGradient(x,y,r0,x1,y1,r){chips.push([x,y,r]);return gradient},
      createLinearGradient(...points){axes.push(points);return gradient},
      drawImage(from){draw();chips.push(...from.chips)}};
    return {chips,axes,style:watch({}),
      getContext(type){assert.equal(type,'2d');return ctx},
      remove(){work.writes++;assert.ok(children.includes(this));children.splice(children.indexOf(this),1)},
      animate(frames,options){
        work.animations++;
        const owner=this;
        return this.animation={frames,options,cancel(){work.cancels++;owner.animation=null}};
      }};
  }};
  let beats=0;
  const vitals=createVitals(layer,label,()=>beats++);
  const env={hero,mode:'world',document,reducedMotion:{matches:false},damageFlash:0,renderLevel:0,vitals};
  const update=runInNewContext(callback+'\nupdateDamageFeedback',env);
  return {env,layer,label,paths,work,vitals,update,
    warm(){vitals.warm();while(queue.length)queue.shift()({timeRemaining:()=>50})},
    get beats(){return beats},
    get danger(){return children[0]},
    get flash(){return children.at(-1)},
    get glass(){return children.length===3?children[1]:null}};
}
