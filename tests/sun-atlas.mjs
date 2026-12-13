// node tests/sun-atlas.mjs
import assert from 'node:assert/strict';
import {createRenderer} from '../renderer.js';

// Replay the WebGL 1 state contract. A failed optional depth attachment must
// leave both the static floor and all indexed actors on the default canvas.
globalThis.window={devicePixelRatio:1};
globalThis.Image=class{};
function fixture(indexed=true,ready=true){
  let fb=null,program=null,depth=true,texUnit=0,viewport=null;
  const uniforms=new Map(),pages=new Map(),shaders=[],calls=[],freed=[];
  const gl=new Proxy({
    FRAMEBUFFER_COMPLETE:36053,COLOR_BUFFER_BIT:1,DEPTH_BUFFER_BIT:2,
    getExtension:()=>indexed?{}:null,getProgramParameter:()=>true,getShaderParameter:()=>true,
    shaderSource:(_,source)=>shaders.push(source),
    getUniformLocation:(_,name)=>name,getAttribLocation:(_,name)=>['aPos','aColor','aNormal','aGrain'].indexOf(name),
    useProgram:p=>program=p,
    bindFramebuffer:(_,page)=>fb=page,
    depthMask:on=>depth=on,
    activeTexture:unit=>texUnit=unit,
    viewport:(x,y,w,h)=>viewport=[w,h],
    texImage2D(...args){pages.set(texUnit,args[3])},
    deleteFramebuffer:o=>freed.push(o),deleteRenderbuffer:o=>freed.push(o),deleteTexture:o=>freed.push(o),
    checkFramebufferStatus:()=>ready?36053:36054,
    drawArrays:(_,start,n)=>calls.push({indexed:false,fb,depth,program,viewport,start,n}),
    drawElements:(_,n,type,offset)=>calls.push({indexed:true,fb,depth,program,viewport,start:offset/4,n})
  },{get(obj,k){
    if(k in obj)return obj[k];
    if(/^[A-Z]/.test(k))return k;
    if(k.startsWith('create'))return ()=>({});
    if(k.startsWith('uniform'))return (name,...values)=>uniforms.set(name,values);
    return ()=>{};
  }});
  const canvas={getContext:()=>gl,clientWidth:640,clientHeight:360};
  const engine=createRenderer(canvas);
  const render=(key,opt={},actor=true)=>{
    calls.length=0;
    const camera={setting:2,region:'smyrna',size:10,reducedMotion:true,...opt};
    engine.render(camera,key,g=>g.box(0,0,0,2,.2,2,'#326'),g=>{
      if(actor){
        g.contactShadow(.4,0,.3,.4);
        g.silhouette(true,()=>g.ink(()=>g.ball(.4,1,0,.4,.4,.4,'#fe8')));
      }
    },null,g=>g.box(-1,.2,.3,2,.2,.2,'#f54'));
    assert.equal(fb,null);
    assert(depth);
    const visible=calls.filter(c=>!c.fb);
    assert.equal(visible.length,actor?6:2);
    for(const call of visible)assert.deepEqual(call.viewport,[canvas.width,canvas.height]);
    assert.equal(visible[0].indexed,false);
    if(actor)assert.equal(visible.at(-2).indexed,indexed);
    for(const call of calls.filter(c=>c.fb))assert(call.depth&&call.program!==visible[0].program);
    return calls.filter(c=>c.fb).map(c=>c.viewport[0]);
  };
  return {render,pages,freed,uniforms};
}
for(const indexed of [false,true]){
  const {render,pages,uniforms}=fixture(indexed);
  assert.deepEqual(render(1,{setting:0}),[]);
  assert(!pages.has('TEXTURE4'));assert(!pages.has('TEXTURE5'));assert(!pages.has('TEXTURE6'));
  assert.deepEqual(render(2),[1024,512]);
  assert.equal(pages.get('TEXTURE4'),1024);assert.equal(pages.get('TEXTURE5'),512);assert.equal(pages.get('TEXTURE6'),256);
  assert.deepEqual(uniforms.get('seconds'),[0]);
  assert.deepEqual(render(2,{x:1}),[512]);
  assert.deepEqual(render(2,{},false),[]);
  assert.deepEqual(uniforms.get('movingBox'),[0,0,0,0]);
  assert.deepEqual(render(2,{pixelScale:.88}),[512]);
  assert.deepEqual(render(2,{pixelScale:.64}),[]);
  assert.deepEqual(uniforms.get('fullLight'),[0]);
  assert.deepEqual(render(3,{pixelScale:.75}),[1024]);
  assert.deepEqual(render(3,{outdoors:true}),[1024,512]);
  assert.deepEqual(render(4,{setting:0}),[]);
  assert.deepEqual(uniforms.get('fixedBox'),[0,0,0,0]);
}
const failed=fixture(true,false);
assert.deepEqual(failed.render(1),[]);
assert.deepEqual(failed.render(2),[]);
assert.equal(failed.freed.length,3);
console.log('Sun atlas passed: static cache, moving silhouettes, reduced effects, indexed and plain actors, attachment fallback.');
