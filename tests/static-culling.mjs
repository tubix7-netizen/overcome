// node tests/static-culling.mjs
import assert from 'node:assert/strict';
import {createRenderer} from '../renderer.js';
import {makeWorld} from '../world.js';
import {drawScenery} from '../scenery.js';
import {fieldSize} from '../field-camera.js';

globalThis.window={devicePixelRatio:1};
globalThis.Image=class{};

// Capture the real matrix, vertex buffer and submitted ranges without a GPU.
function fixture(multi){
  let fb=null,vertices,view,bakes=0,batches=0;
  const draws=[],shadows=[];
  const collect=(_,start,n)=>(fb?shadows:draws).push([start,n]);
  const extension={multiDrawArraysWEBGL(mode,starts,i,sizes,j,runs){
    batches++;
    for(let k=0;k<runs;k++)collect(mode,starts[i+k],sizes[j+k]);
  }};
  const gl=new Proxy({
    FRAMEBUFFER_COMPLETE:36053,COLOR_BUFFER_BIT:1,DEPTH_BUFFER_BIT:2,
    getExtension:name=>multi&&name==='WEBGL_multi_draw'?extension:null,
    getProgramParameter:()=>true,getShaderParameter:()=>true,
    getUniformLocation:(_,name)=>name,
    getAttribLocation:(_,name)=>['aPos','aColor','aNormal','aGrain'].indexOf(name),
    uniformMatrix4fv(name,_,m){if(name==='view')view=m},
    bindFramebuffer:(_,page)=>fb=page,checkFramebufferStatus:()=>36053,
    drawArrays:collect,
    bufferData(target,data,usage){
      if(target==='ARRAY_BUFFER'&&usage==='STATIC_DRAW')vertices=new Float32Array(data.slice().buffer);
    }
  },{get(obj,key){
    if(key in obj)return obj[key];
    if(/^[A-Z]/.test(key))return key;
    if(key.startsWith('create'))return ()=>({});
    return ()=>{};
  }});
  const canvas={getContext:()=>gl,clientWidth:640,clientHeight:360};
  const engine=createRenderer(canvas);
  return (world,x,z,width,changed)=>{
    canvas.clientWidth=width;
    draws.length=shadows.length=batches=0;
    const before=bakes,kind=world.kind;
    const camera={x,y:.95,z,setting:kind==='village'?1:2,outdoors:kind==='village',
      size:fieldSize(kind,width/canvas.clientHeight),reducedMotion:true};
    engine.render(camera,world,g=>{bakes++;world.draw(g);drawScenery(g,world)},()=>{});
    const count=vertices.length/6;
    assert.equal(bakes-before,Number(changed));
    assert.deepEqual(shadows,changed?[[0,count]]:[],'offscreen architecture must still cast shadows');
    if(multi)assert.equal(batches,Number(draws.length>1));
    let end=0,submitted=0;
    for(const [start,n] of draws){
      assert(start>=end&&n>0&&start%3===0&&n%3===0&&start+n<=count);
      verifySkipped(vertices,view,end,start);
      end=start+n;submitted+=n;
    }
    verifySkipped(vertices,view,end,count);
    if(changed){
      assert(submitted>0&&submitted<count);
      console.log(kind,multi?'multi':'fallback',submitted/3,'of',count/3,'static triangles at spawn');
    }
  };
}

// For every omitted triangle, all three vertices must be outside the same
// clip plane. Merely checking each vertex is offscreen misses large polygons.
function verifySkipped(a,m,start,end){
  for(let v=start;v<end;v+=3){
    let outside=15;
    for(let i=v*6;i<(v+3)*6;i+=6){
      const x=m[0]*a[i]+m[4]*a[i+1]+m[8]*a[i+2]+m[12];
      const y=m[1]*a[i]+m[5]*a[i+1]+m[9]*a[i+2]+m[13];
      outside&=(x< -1?1:x>1?2:0)|(y< -1?4:y>1?8:0);
    }
    assert(outside,'a culled triangle may intersect the viewport');
  }
}
for(const multi of [true,false]){
  const render=fixture(multi);
  for(const world of [makeWorld(),makeWorld({kind:'normal',church:'ephesus',id:4,layoutEdition:1})]){
    render(world,world.spawn.x,world.spawn.z,640,true);
    render(world,0,0,780,false);
    render(world,-7,5,480,false);
    render(world,1000,1000,640,false);
  }
}
