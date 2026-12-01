// Y-up, lit triangle meshes. Static level geometry lives in its own GPU buffer.
const identity=()=>[1,0,0,0,1,0,0,0,1,0,0,0];
const palette=new Map(), primitives=new Map();
const norm=(x,y,z)=>{const l=Math.hypot(x,y,z)||1;return [x/l,y/l,z/l]};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
function rgb(hex){
  if(!palette.has(hex)){let s=String(hex||'#ffffff').replace('#','');if(s.length===3)s=s.split('').map(c=>c+c).join('');const n=parseInt(s,16);palette.set(hex,[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255])}return palette.get(hex)
}
function cuboid(){
  const p=[[-.5,-.5,-.5],[.5,-.5,-.5],[.5,.5,-.5],[-.5,.5,-.5],[-.5,-.5,.5],[.5,-.5,.5],[.5,.5,.5],[-.5,.5,.5]];
  return [[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[3,7,6,2],[0,1,5,4]].flatMap(([a,b,c,d])=>[p[a],p[b],p[c],p[a],p[c],p[d]])
}
const cube=cuboid();
function sphere(){
  const p=(j,k)=>{const a=j*Math.PI/4-Math.PI/2,b=k*Math.PI/4;return [Math.cos(a)*Math.sin(b),Math.sin(a),Math.cos(a)*Math.cos(b)]};
  const v=[];for(let j=0;j<4;j++)for(let k=0;k<8;k++){const a=p(j,k),b=p(j,k+1),c=p(j+1,k+1),d=p(j+1,k);if(j>0)v.push(a,b,c);if(j<3)v.push(a,c,d)}return v
}
const globe=sphere();
function frustum(bottom,top,sides){
  const key=[bottom,top,sides].join('/');if(primitives.has(key))return primitives.get(key);
  let v=[];for(let i=0;i<sides;i++){const a=i*2*Math.PI/sides,b=(i+1)*2*Math.PI/sides,p=[Math.sin(a)*bottom,-.5,Math.cos(a)*bottom],q=[Math.sin(b)*bottom,-.5,Math.cos(b)*bottom],r=[Math.sin(b)*top,.5,Math.cos(b)*top],s=[Math.sin(a)*top,.5,Math.cos(a)*top];v.push(p,q,r,p,r,s,[0,.5,0],s,r,[0,-.5,0],q,p)}
  if(primitives.size<512)primitives.set(key,v);return v
}
class Builder{
  constructor(){this.m=identity();this.stack=[];this.a=new Float32Array(16384);this.n=0}
  reset(){this.n=0;this.m=identity();this.stack.length=0}
  // The light pass interpolates intensity, so an edge at zero blends back into the scene.
  glowMesh(points,intensities,color){
    const need=this.n+points.length*6;
    if(need>this.a.length){const next=new Float32Array(Math.max(this.a.length*2,need));next.set(this.a);this.a=next}
    const m=this.m,c=rgb(color),out=this.a;
    let k=this.n;
    for(let i=0;i<points.length;i++){
      const [x,y,z]=points[i],light=intensities[i];
      out[k++]=m[0]*x+m[3]*y+m[6]*z+m[9];
      out[k++]=m[1]*x+m[4]*y+m[7]*z+m[10];
      out[k++]=m[2]*x+m[5]*y+m[8]*z+m[11];
      out[k++]=c[0]*light;out[k++]=c[1]*light;out[k++]=c[2]*light;
    }
    this.n=k;
  }
  push(){this.stack.push(this.m.slice())} pop(){this.m=this.stack.pop()||identity()}
  translate(x,y,z){const m=this.m;for(let i=0;i<3;i++)m[9+i]+=m[i]*x+m[i+3]*y+m[i+6]*z}
  scale(x,y,z){for(let i=0;i<3;i++){this.m[i]*=x;this.m[i+3]*=y;this.m[i+6]*=z}}
  rotate(a,b,t){const m=this.m,c=Math.cos(t),s=Math.sin(t);for(let j=0;j<3;j++){const x=m[a+j],y=m[b+j];m[a+j]=x*c+y*s;m[b+j]=y*c-x*s}}
  rotateX(t){this.rotate(3,6,t)}rotateY(t){this.rotate(6,0,t)}rotateZ(t){this.rotate(0,3,t)}
  emit(p,x,y,z,sx,sy,sz,color){
    const m=this.m,col=rgb(color),need=this.n+p.length*6;
    if(need>this.a.length){const n=new Float32Array(Math.max(this.a.length*2,need));n.set(this.a);this.a=n}
    const a=this.a;let k=this.n;
    for(let i=0;i<p.length;i+=3){
      const first=k;
      for(let j=0;j<3;j++){const v=p[i+j],u=x+v[0]*sx,w=y+v[1]*sy,t=z+v[2]*sz;a[k]=m[0]*u+m[3]*w+m[6]*t+m[9];a[k+1]=m[1]*u+m[4]*w+m[7]*t+m[10];a[k+2]=m[2]*u+m[5]*w+m[8]*t+m[11];k+=6}
      const ux=a[first+6]-a[first],uy=a[first+7]-a[first+1],uz=a[first+8]-a[first+2],vx=a[first+12]-a[first],vy=a[first+13]-a[first+1],vz=a[first+14]-a[first+2];
      const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,l=Math.sqrt(nx*nx+ny*ny+nz*nz)||1;
      const light=(-.48*nx+.82*ny+.29*nz)/l;
      const shade=light>.73?1.14:light>.28?1.00:light>-.08?.84:light>-.48?.69:.54;
      for(let j=first;j<k;j+=6){a[j+3]=col[0]*shade;a[j+4]=col[1]*(shade*.94+.06);a[j+5]=col[2]*(shade*.84+.16)}
    }this.n=k
  }
  mesh(positions,normals,indices,color){
    const m=this.m,col=rgb(color),size=this.n+indices.length*6;
    if(size>this.a.length){
      const next=new Float32Array(Math.max(this.a.length*2,size));
      next.set(this.a);
      this.a=next;
    }
    const axisX=1/(m[0]**2+m[1]**2+m[2]**2||1);
    const axisY=1/(m[3]**2+m[4]**2+m[5]**2||1);
    const axisZ=1/(m[6]**2+m[7]**2+m[8]**2||1);
    const lightX=(-.48*m[0]+.82*m[1]+.29*m[2])*axisX;
    const lightY=(-.48*m[3]+.82*m[4]+.29*m[5])*axisY;
    const lightZ=(-.48*m[6]+.82*m[7]+.29*m[8])*axisZ;
    const scratchSize=positions.length*2;
    if(!this.meshScratch||this.meshScratch.length<scratchSize)this.meshScratch=new Float32Array(scratchSize);
    const vertices=this.meshScratch;
    let offset=0;
    for(let i=0;i<positions.length;i+=3){
      const x=positions[i],y=positions[i+1],z=positions[i+2];
      const nx=normals[i],ny=normals[i+1],nz=normals[i+2];
      const n=Math.sqrt(nx*nx*axisX+ny*ny*axisY+nz*nz*axisZ)||1;
      const light=(lightX*nx+lightY*ny+lightZ*nz)/n;
      const key=Math.max(0,light),rim=Math.max(0,-light-.22);
      const shade=.64+.54*key-.07*rim;
      vertices[offset++]=m[0]*x+m[3]*y+m[6]*z+m[9];
      vertices[offset++]=m[1]*x+m[4]*y+m[7]*z+m[10];
      vertices[offset++]=m[2]*x+m[5]*y+m[8]*z+m[11];
      vertices[offset++]=col[0]*shade+.022*rim;
      vertices[offset++]=col[1]*(shade*.92+.08)+.037*rim;
      vertices[offset++]=col[2]*(shade*.81+.19)+.067*rim;
    }
    let cursor=this.n;
    for(const vertex of indices) {
      const start=vertex*6;
      for(let field=0;field<6;field++)this.a[cursor++]=vertices[start+field];
    }
    this.n=cursor;
  }
  box(x,y,z,w,h,d,c){this.emit(cube,x,y,z,w,h,d,c)}
  ball(x,y,z,rx,ry,rz,c){this.emit(globe,x,y,z,rx,ry,rz,c)}
  taper(x,y,z,b,t,h,c,n=8){this.emit(frustum(b,t,n),x,y,z,1,h,1,c)}
  tri(p,c){const v=Array.isArray(p[0])?p:[[p[0],p[1],p[2]],[p[3],p[4],p[5]],[p[6],p[7],p[8]]];this.emit(v,0,0,0,1,1,1,c)}
  beam(x,y,z,a,b,c,r,col){const dx=a-x,dy=b-y,dz=c-z,l=Math.hypot(dx,dy,dz);if(!l)return;this.push();this.translate((x+a)/2,(y+b)/2,(z+c)/2);this.rotateY(Math.atan2(dx,dz));this.rotateX(Math.atan2(Math.hypot(dx,dz),dy));this.taper(0,0,0,r,r,l,col,6);this.pop()}
}
export function createRenderer(canvas){
  const gl=canvas.getContext('webgl',{antialias:true,alpha:false,powerPreference:'high-performance'});if(!gl)throw Error('3D 그래픽을 시작하지 못했습니다. WebGL을 지원하는 브라우저에서 열어 주세요.');
  const program=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,'attribute vec3 aPos,aColor; uniform mat4 view; varying vec3 color,world; varying vec2 ndc; void main(){gl_Position=view*vec4(aPos,1.0);ndc=gl_Position.xy;color=aColor;world=aPos;}'],[gl.FRAGMENT_SHADER,`precision highp float;
varying vec3 color,world; varying vec2 ndc;
uniform float material,setting,seconds;
uniform vec2 follow;
uniform vec4 lamps[8];
uniform float lampPower[8];
float hash(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
void main(){
  if(material>1.5){gl_FragColor=vec4(color,1.);return;}
  vec3 c=color;
  if(material>.5){
    float grain=noise(world.xz*4.7+world.y*1.5), cloud=noise(world.xz*.39);
    c*=.925+.13*cloud+.06*grain;
    if(setting>.5 && world.y>-.15 && world.y<.115){
      float row=floor(world.z/1.16);vec2 uv=vec2(world.x/1.84+mod(row,2.)*.5,world.z/1.16);
      uv+=.018*vec2(noise(world.xz*2.3),noise(world.zx*2.1));
      vec2 f=fract(uv);float edge=min(min(f.x,1.-f.x),min(f.y,1.-f.y));
      float grout=smoothstep(.008,.032,edge),lit=smoothstep(.01,.03,f.y)*(1.-smoothstep(.03,.055,f.y));
      float erosion=smoothstep(.32,.70,noise(world.xz*1.38));
      c*=.74+.19*grout+.135*hash(floor(uv))+.09*lit-.04*erosion;
    }
    if(setting<.5 && world.y< -1.4){
      float wave=sin(world.x*1.9+world.z*.6+seconds*.86+noise(world.xz*.46)*3.);
      c=mix(c,vec3(.27,.54,.64),.34*pow(max(0.,wave),8.));
    }
  } else {c*=1.065;}
  if(setting>.5){
    float warmth=0.,incandescent=0.;
    for(int i=0;i<8;i++){
      vec4 lamp=lamps[i];
      vec3 offset=world-lamp.xyz;
      float reach=(dot(offset.xz,offset.xz)+offset.y*offset.y*.69)*lamp.w;
      float fall=1.-smoothstep(.006,1.,reach);
      warmth+=fall*fall*lampPower[i];
      float hot=1.-smoothstep(.0081,.0529,dot(offset.xz,offset.xz));
      incandescent=max(incandescent,hot*(1.-smoothstep(.055,.33,abs(offset.y)))*lampPower[i]);
    }
    vec2 relative=world.xz-follow;
    float haze=min(.37,.0027*dot(relative,relative))*(1.-smoothstep(-2.,3.3,world.y));
    float dungeon=step(1.5,setting);
    vec3 ambient=mix(vec3(.57,.64,.78),vec3(.34,.42,.59),dungeon);
    // Figures and momentary cues retain a cool fill to remain legible between lamps.
    if(material<.5)ambient+=mix(vec3(.14),vec3(.30),dungeon);
    float localLight=min(mix(.82,1.04,dungeon),warmth);
    c*=ambient+localLight*vec3(1.04,.76,.49);
    c+=localLight*vec3(.13,.064,.024);
    c=mix(c,vec3(.027,.049,.087),haze*(material>.5?.74:.32)*(1.-min(.85,warmth)));
    c+=incandescent*vec3(.31,.19,.075);
  }
  float falloff=dot(ndc*vec2(.77,.9),ndc*vec2(.77,.9));
  c*=1.-.19*min(1.3,falloff);
  c+=vec3(.011,.013,.021);
  gl_FragColor=vec4(c,1.);
}`]]){
    const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(program,s)
  }
  gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
  const pos=gl.getAttribLocation(program,'aPos'),col=gl.getAttribLocation(program,'aColor'),view=gl.getUniformLocation(program,'view');
  gl.enableVertexAttribArray(pos);gl.enableVertexAttribArray(col);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
  const material=gl.getUniformLocation(program,'material'),setting=gl.getUniformLocation(program,'setting'),seconds=gl.getUniformLocation(program,'seconds');
  const follow=gl.getUniformLocation(program,'follow'),lamps=gl.getUniformLocation(program,'lamps[0]');
  const lampPower=gl.getUniformLocation(program,'lampPower[0]');
  const lightData=new Float32Array(32),lightPower=new Float32Array(8);
  const b=new Builder(),staticBuf=gl.createBuffer(),liveBuf=gl.createBuffer(),lightBuf=gl.createBuffer();let bakedId=null,bakedCount=0,mat=new Float32Array(16);
  function buffer(buf,build,usage){gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,build.a.subarray(0,build.n),usage);return build.n/6}
  function draw(buf,n){if(!n)return;gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.vertexAttribPointer(pos,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(col,3,gl.FLOAT,false,24,12);gl.drawArrays(gl.TRIANGLES,0,n)}
  function render(cam,key,staticScene,actors,lightScene){
    const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight),dpr=Math.min(1.7,window.devicePixelRatio||1,1600/w);
    const cw=Math.round(w*dpr),ch=Math.round(h*dpr);if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch}
    gl.viewport(0,0,cw,ch);gl.clearColor(.043,.058,.079,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    const eye=cam.direction||[.58,1.06,1],forward=norm(...eye),right=norm(...cross([0,1,0],forward)),up=cross(forward,right);
    const center=[cam.x||0,cam.y||0,cam.z||0],sy=2/(cam.size||13),sx=sy*h/w;
    const now=performance.now()/1000;
    gl.uniform2f(follow,center[0],center[2]);
    lightData.fill(0);
    lightPower.fill(0);
    if(cam.lights?.length){
      const near=cam.lights.map(p=>({p,d:(p.x-center[0])**2+(p.z-center[2])**2})).sort((a,b)=>a.d-b.d).slice(0,8);
      near.forEach(({p},i)=>{
        lightData[i*4]=p.x;
        lightData[i*4+1]=p.y??.95;
        lightData[i*4+2]=p.z;
        lightData[i*4+3]=1/(p.radius??6.2)**2;
        lightPower[i]=.72+.055*Math.sin(now*13+p.x*3)+.032*Math.sin(now*29+p.z);
      });
    }
    gl.uniform4fv(lamps,lightData);
    gl.uniform1fv(lampPower,lightPower);
    mat.set([right[0]*sx,up[0]*sy,-forward[0]/90,0, right[1]*sx,up[1]*sy,-forward[1]/90,0, right[2]*sx,up[2]*sy,-forward[2]/90,0, -dot(right,center)*sx,-dot(up,center)*sy,dot(forward,center)/90,1]);gl.uniformMatrix4fv(view,false,mat);
    if(bakedId!==key){b.reset();staticScene(b);bakedCount=buffer(staticBuf,b,gl.STATIC_DRAW);bakedId=key}gl.uniform1f(setting,cam.setting??0);gl.uniform1f(seconds,now%512);gl.uniform1f(material,1);draw(staticBuf,bakedCount);gl.uniform1f(material,0);
    b.reset();actors(b);draw(liveBuf,buffer(liveBuf,b,gl.DYNAMIC_DRAW));
    if(lightScene){
      b.reset();lightScene(b);
      if(b.n){
        gl.uniform1f(material,2);
        gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false);
        draw(lightBuf,buffer(lightBuf,b,gl.DYNAMIC_DRAW));
        gl.depthMask(true);gl.disable(gl.BLEND);
      }
    }
  }
  return {render,project(x,y,z){return {x:(1+mat[0]*x+mat[4]*y+mat[8]*z+mat[12])*canvas.clientWidth/2,y:(1-mat[1]*x-mat[5]*y-mat[9]*z-mat[13])*canvas.clientHeight/2}}}
}
