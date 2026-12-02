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
function sphere() {
  const vertices=[],indices=[];
  const rings=6,sides=10;
  for(let j=0;j<=rings;j++)for(let k=0;k<sides;k++){
    const latitude=j*Math.PI/rings-Math.PI/2,longitude=k*2*Math.PI/sides;
    vertices.push(Math.cos(latitude)*Math.sin(longitude),Math.sin(latitude),Math.cos(latitude)*Math.cos(longitude));
  }
  for(let j=0;j<rings;j++)for(let k=0;k<sides;k++){
    const a=j*sides+k,b=j*sides+(k+1)%sides;
    if(j>0)indices.push(a,b,b+sides);
    if(j<rings-1)indices.push(a,b+sides,a+sides);
  }
  return {vertices,indices};
}
const globe=sphere();
function frustum(bottom,top,sides){
  const key=[bottom,top,sides].join('/');if(primitives.has(key))return primitives.get(key);
  let v=[];for(let i=0;i<sides;i++){const a=i*2*Math.PI/sides,b=(i+1)*2*Math.PI/sides,p=[Math.sin(a)*bottom,-.5,Math.cos(a)*bottom],q=[Math.sin(b)*bottom,-.5,Math.cos(b)*bottom],r=[Math.sin(b)*top,.5,Math.cos(b)*top],s=[Math.sin(a)*top,.5,Math.cos(a)*top];v.push(p,q,r,p,r,s,[0,.5,0],s,r,[0,-.5,0],q,p)}
  if(primitives.size<512)primitives.set(key,v);return v
}
// The signed bytes hold a unit normal and a material ID. A packed normal keeps
// the lighting upgrade at four extra bytes per vertex for mobile buffer uploads.
const stride=7;
const surfaces={cloth:1,metal:2,leather:3,skin:4};
function packedNormal(x,y,z,surface){
  const scale=127/(Math.sqrt(x*x+y*y+z*z)||1);
  return (Math.round(x*scale)&255) | (Math.round(y*scale)&255)<<8 |
    (Math.round(z*scale)&255)<<16 | surface<<24;
}
class Builder{
  constructor(){
    this.m=identity();this.stack=[];this.n=0;
    this.a=new Float32Array(16384);this.bytes=new Uint32Array(this.a.buffer);
    this.shadows=[];this.silhouettes=[];this.inkRanges=[];this.inkStart=null;
  }
  reserve(need){
    if(need<=this.a.length)return;
    const next=new Float32Array(Math.max(this.a.length*2,need));
    // Copy the packed bytes without decoding them as floats.
    const bytes=new Uint32Array(next.buffer);bytes.set(this.bytes);
    this.a=next;this.bytes=bytes;
  }
  reset(){
    this.n=0;this.m=identity();this.stack.length=0;this.shadows.length=0;
    this.inkRanges.length=0;this.inkStart=null;this.silhouettes.length=0;
  }
  silhouette(player,draw){
    const start=this.n/stride;draw();
    this.silhouettes.push({start,n:this.n/stride-start,player});
  }
  finishInkRange(){
    const n=(this.n-this.inkStart)/stride;
    if(n>0)this.inkRanges.push({start:this.inkStart/stride,n});
  }
  ink(draw){
    if(this.inkStart!==null)return draw();
    this.inkStart=this.n;
    try{return draw()}finally{
      this.finishInkRange();
      this.inkStart=null;
    }
  }
  unink(draw){
    if(this.inkStart===null)return draw();
    this.finishInkRange();this.inkStart=null;
    try{return draw()}finally{this.inkStart=this.n}
  }
  contactShadow(x,z,rx,rz,angle=0,strength=.48){
    this.shadows.push({x,z,rx,rz,angle,strength});
  }
  glowMesh(points,intensities,color,gain=1){
    this.reserve(this.n+points.length*stride);
    const m=this.m,c=rgb(color),out=this.a;
    let k=this.n;
    for(let i=0;i<points.length;i++){
      const [x,y,z]=points[i],light=intensities[i]*gain;
      out[k++]=m[0]*x+m[3]*y+m[6]*z+m[9];
      out[k++]=m[1]*x+m[4]*y+m[7]*z+m[10];
      out[k++]=m[2]*x+m[5]*y+m[8]*z+m[11];
      out[k++]=c[0]*light;out[k++]=c[1]*light;out[k++]=c[2]*light;
      this.bytes[k++]=0;
    }
    this.n=k;
  }
  push(){this.stack.push(this.m.slice())} pop(){this.m=this.stack.pop()||identity()}
  translate(x,y,z){const m=this.m;for(let i=0;i<3;i++)m[9+i]+=m[i]*x+m[i+3]*y+m[i+6]*z}
  scale(x,y,z){for(let i=0;i<3;i++){this.m[i]*=x;this.m[i+3]*=y;this.m[i+6]*=z}}
  rotate(a,b,t){const m=this.m,c=Math.cos(t),s=Math.sin(t);for(let j=0;j<3;j++){const x=m[a+j],y=m[b+j];m[a+j]=x*c+y*s;m[b+j]=y*c-x*s}}
  rotateX(t){this.rotate(3,6,t)}rotateY(t){this.rotate(6,0,t)}rotateZ(t){this.rotate(0,3,t)}
  emit(p,x,y,z,sx,sy,sz,color){
    this.reserve(this.n+p.length*stride);
    const m=this.m,col=rgb(color),a=this.a;
    let k=this.n;
    for(let i=0;i<p.length;i+=3){
      const first=k;
      for(let j=0;j<3;j++){
        const v=p[i+j],u=x+v[0]*sx,w=y+v[1]*sy,t=z+v[2]*sz;
        a[k]=m[0]*u+m[3]*w+m[6]*t+m[9];
        a[k+1]=m[1]*u+m[4]*w+m[7]*t+m[10];
        a[k+2]=m[2]*u+m[5]*w+m[8]*t+m[11];
        a[k+3]=col[0];a[k+4]=col[1];a[k+5]=col[2];
        k+=stride;
      }
      const u=first+stride,v=u+stride;
      const ux=a[u]-a[first],uy=a[u+1]-a[first+1],uz=a[u+2]-a[first+2];
      const vx=a[v]-a[first],vy=a[v+1]-a[first+1],vz=a[v+2]-a[first+2];
      const normal=packedNormal(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx,0);
      this.bytes[first+6]=normal;this.bytes[u+6]=normal;this.bytes[v+6]=normal;
    }
    this.n=k;
  }
  mesh(positions,normals,indices,color,material='cloth'){
    this.reserve(this.n+indices.length*stride);
    const m=this.m,col=rgb(color),surface=surfaces[material]||1;
    // Cofactor columns transform perpendiculars correctly through nested
    // rotations and nonuniform scales, including the articulated limbs.
    const cx=cross([m[3],m[4],m[5]],[m[6],m[7],m[8]]);
    const cy=cross([m[6],m[7],m[8]],[m[0],m[1],m[2]]);
    const cz=cross([m[0],m[1],m[2]],[m[3],m[4],m[5]]);
    const sign=m[0]*cx[0]+m[1]*cx[1]+m[2]*cx[2]<0?-1:1;
    const count=positions.length/3,need=count*stride;
    if(!this.meshScratch||this.meshScratch.length<need){
      this.meshScratch=new Float32Array(need);
      this.meshBytes=new Uint32Array(this.meshScratch.buffer);
    }
    const vertices=this.meshScratch,bytes=this.meshBytes;
    for(let j=0;j<count;j++){
      const i=j*3,start=j*stride;
      const x=positions[i],y=positions[i+1],z=positions[i+2],nx=normals[i],ny=normals[i+1],nz=normals[i+2];
      vertices[start]=m[0]*x+m[3]*y+m[6]*z+m[9];
      vertices[start+1]=m[1]*x+m[4]*y+m[7]*z+m[10];
      vertices[start+2]=m[2]*x+m[5]*y+m[8]*z+m[11];
      vertices[start+3]=col[0];vertices[start+4]=col[1];vertices[start+5]=col[2];
      bytes[start+6]=packedNormal(sign*(cx[0]*nx+cy[0]*ny+cz[0]*nz),sign*(cx[1]*nx+cy[1]*ny+cz[1]*nz),
        sign*(cx[2]*nx+cy[2]*ny+cz[2]*nz),surface);
    }
    let cursor=this.n;
    for(const vertex of indices){
      const start=vertex*stride;
      for(let field=0;field<stride;field++)this.bytes[cursor++]=bytes[start+field];
    }
    this.n=cursor;
  }
  box(x,y,z,w,h,d,c){this.emit(cube,x,y,z,w,h,d,c)}
  ball(x,y,z,rx,ry,rz,c){
    this.push();this.translate(x,y,z);this.scale(rx,ry,rz);
    this.mesh(globe.vertices,globe.vertices,globe.indices,c);
    this.pop();
  }
  taper(x,y,z,b,t,h,c,n=8){this.emit(frustum(b,t,n),x,y,z,1,h,1,c)}
  tri(p,c){const v=Array.isArray(p[0])?p:[[p[0],p[1],p[2]],[p[3],p[4],p[5]],[p[6],p[7],p[8]]];this.emit(v,0,0,0,1,1,1,c)}
  beam(x,y,z,a,b,c,r,col){const dx=a-x,dy=b-y,dz=c-z,l=Math.hypot(dx,dy,dz);if(!l)return;this.push();this.translate((x+a)/2,(y+b)/2,(z+c)/2);this.rotateY(Math.atan2(dx,dz));this.rotateX(Math.atan2(Math.hypot(dx,dz),dy));this.taper(0,0,0,r,r,l,col,6);this.pop()}
}
const shockLightLimit=4;
function projectShadows(builder,blobs){
  for(const {x,z,rx,rz,angle,strength} of blobs){
    const points=[],intensities=[];
    const turn=Math.cos(angle),twist=Math.sin(angle),y=.104;
    const at=(t,r)=>{
      const u=Math.sin(t)*rx*r,v=Math.cos(t)*rz*r;
      return [x+u*turn+v*twist,y,z+v*turn-u*twist];
    };
    for(let i=0;i<14;i++){
      const a=i*Math.PI/7,b=(i+1)*Math.PI/7;
      const aa=at(a,.48),ab=at(b,.48),ba=at(a,1),bb=at(b,1);
      points.push([x,y,z],aa,ab,aa,ba,bb,aa,bb,ab);
      intensities.push(strength,strength*.59,strength*.59,strength*.59,0,0,strength*.59,0,strength*.59);
    }
    builder.glowMesh(points,intensities,'#ffffff');
  }
}
export function createRenderer(canvas){
  const gl=canvas.getContext('webgl',{antialias:true,alpha:false,powerPreference:'high-performance'});if(!gl)throw Error('3D 그래픽을 시작하지 못했습니다. WebGL을 지원하는 브라우저에서 열어 주세요.');
  const program=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,`attribute vec3 aPos,aColor;
attribute vec4 aNormal;
uniform mat4 view;
uniform float inkWidth;
varying vec3 color,world;
varying vec4 surface;
varying vec2 ndc;
void main(){
  gl_Position=view*vec4(aPos+aNormal.xyz*inkWidth,1.);
  ndc=gl_Position.xy;color=aColor;world=aPos;surface=aNormal;
}`],[gl.FRAGMENT_SHADER,`precision highp float;
varying vec3 color,world; varying vec4 surface; varying vec2 ndc;
uniform float material,setting,seconds,pavement;
uniform vec2 follow;
uniform vec3 eye,specDirection;
uniform vec4 effectLamp[${shockLightLimit}];
uniform vec4 effectColor[${shockLightLimit}];
uniform float hasEffects;
uniform vec4 lamps[8];
uniform float lampPower[8];
float hash(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
void main(){
  if(material>6.5){gl_FragColor=vec4(.93,.61,.41,.22);return;}
  if(material>5.5){gl_FragColor=vec4(.48,.80,.86,.26);return;}
  if(material>4.5){gl_FragColor=vec4(color,.23);return;}
  if(material>3.5){
    gl_FragColor=vec4(vec3(.041,.057,.106)+color*vec3(.035,.031,.038),1.);
    return;
  }
  if(material>2.5){gl_FragColor=vec4(0.,0.,0.,color.r);return;}
  if(material>1.5){gl_FragColor=vec4(color,1.);return;}
  vec3 n=surface.xyz*inversesqrt(max(.0001,dot(surface.xyz,surface.xyz)));
  float finish=floor(surface.w*127.+.5);
  float facing=dot(n,vec3(-.48,.82,.29));
  // Two broad tone boundaries retain a shaded side and an ivory lit side,
  // with smooth transitions across the curved character meshes.
  float middle=smoothstep(-.37,-.05,facing);
  float bright=smoothstep(.30,.70,facing);
  float diffuse=.54+.23*middle+.29*bright;
  vec3 ink=mix(vec3(.72,.81,1.02),vec3(1.03,1.,.96),middle*.55+bright*.45);
  vec3 c=color*diffuse*ink;
  if(finish>.5){
    float edge=1.-clamp(dot(n,eye),0.,1.);
    float rim=edge*edge*smoothstep(-.85,.49,dot(n,vec3(.68,.42,-.60)));
    float highlight=max(0.,dot(n,specDirection));
    float metal=step(1.5,finish)*(1.-step(2.5,finish));
    float leather=step(2.5,finish)*(1.-step(3.5,finish)),skin=step(3.5,finish);
    float broad=highlight*highlight*highlight*highlight;
    float glint=broad*broad;
    c+=rim*mix(vec3(.047,.100,.151)+skin*vec3(.046,.009,-.035),vec3(.097,.153,.223),metal);
    c=mix(c,vec3(.050,.070,.118)+color*.19,.22*smoothstep(.84,1.,edge));
    c+=vec3(.94,.85,.67)*mix(.046*broad+leather*.08*glint,.26*glint*glint,metal);
    c+=skin*vec3(.042,.012,.005)*smoothstep(-.37,.24,1.-abs(facing)*2.);
  }
  if(material>.5){
    float grain=noise(world.xz*4.7+world.y*1.5), cloud=noise(world.xz*.39);
    float fibre=hash(floor(vec2(world.x*34.+world.y*12.,world.z*21.+world.y*38.)));
    c*=.922+.112*cloud+.06*grain+.025*fibre;
    if(setting>.5 && world.y>-.15 && world.y<.115){
      float row=floor(world.z/1.16);vec2 uv=vec2(world.x/1.84+mod(row,2.)*.5,world.z/1.16);
      if(pavement>.5 && abs(world.y)<.025){
        vec2 pos=world.xz;
        if(pavement<1.5){
          // Radial cuts converge on the orchestra in the theatre.
          float r=length(pos);
          uv=vec2(atan(pos.y,pos.x+.0001)*3.81972+mod(floor(r/.9),2.)*.5,r/.9);
        }else if(pavement<2.5){
          // Long, salt-worn harbour flags lie across the quay.
          uv=vec2(pos.x/.64,pos.y/3.7+.5*mod(floor(pos.x/.64),2.));
        }else if(pavement<3.5){
          uv=vec2(pos.x+pos.y,pos.y-pos.x)*.54;
          c*=.93+.11*mod(floor(uv.x)+floor(uv.y),2.);
        }else if(pavement<4.5){
          // Woven herringbone paving marks the dyers' yard.
          float lane=floor(pos.x/1.3);
          uv=vec2(pos.x/1.3,(pos.y+mix(-pos.x,pos.x,mod(lane,2.)))/.68);
        }else if(pavement<5.5){
          uv=vec2(pos.x/2.85+.5*mod(floor(pos.y/1.7),2.),pos.y/1.7);
        }else if(pavement<6.5){
          uv=vec2(pos.x/1.35,pos.y/2.4);
          float border=1.-smoothstep(.035,.09,abs(abs(pos.x)-2.7));
          c=mix(c,vec3(.57,.47,.32),border*.65);
        }else{
          uv=vec2(pos.x+pos.y,pos.y-pos.x)*1.24;
          float stripe=1.-smoothstep(.14,.29,abs(mod(pos.x+.48*sin(pos.y*1.24),3.)-1.5));
          c=mix(c,c*vec3(.66,1.18,1.21),stripe*.68);
        }
      }
      uv+=.018*vec2(noise(world.xz*2.3),noise(world.zx*2.1));
      vec2 f=fract(uv);float edge=min(min(f.x,1.-f.x),min(f.y,1.-f.y));
      float grout=smoothstep(.008,.032,edge),lit=smoothstep(.01,.03,f.y)*(1.-smoothstep(.03,.055,f.y));
      float erosion=smoothstep(.32,.70,noise(world.xz*1.38));
      c*=.84+.136*grout+.071*hash(floor(uv))+.042*lit-.032*erosion;
      c=mix(c,vec3(.029,.048,.082)+c*.55,(1.-grout)*.36);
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
    vec3 ambient=mix(vec3(.63,.68,.78),vec3(.41,.47,.60),dungeon);
    // Figures and momentary cues retain a cool fill to remain legible between lamps.
    if(material>.5 && pavement>.5){
      vec3 district=pavement<1.5?vec3(.97,1.06,1.10):pavement<2.5?vec3(.83,1.13,1.30):
        pavement<3.5?vec3(1.25,.98,.91):pavement<4.5?vec3(1.22,.90,1.14):
        pavement<5.5?vec3(.89,1.13,.94):pavement<6.5?vec3(1.19,1.09,.87):vec3(.88,1.23,1.16);
      ambient*=district*1.12;
    }
    if(material<.5)ambient+=mix(vec3(.13),vec3(.31),dungeon);
    float localLight=warmth/(1.+warmth*.48);
    c*=ambient+localLight*vec3(.76,.55,.42);
    c+=localLight*vec3(.082,.046,.024);
    c=mix(c,vec3(.027,.049,.087),haze*(material>.5?.74:.32)*(1.-min(.85,warmth)));
    c+=incandescent*vec3(.24,.148,.073);
    if(setting>2.5 && material>.5){
      // Peripheral masonry takes a cold plum shadow, with ember light at lamps.
      float distanceFade=smoothstep(2.5,11.,length(relative));
      c*=mix(vec3(1.,.92,.97),vec3(.88,.71,.89),distanceFade);
      c+=vec3(.048,.006,.018)*distanceFade+vec3(.038,.002,.0)*localLight;
    }
  }
  if(hasEffects>.5){
    vec3 impact=vec3(0.);
    for(int i=0;i<${shockLightLimit};i++){
      vec3 delta=effectLamp[i].xyz-world;
      float distanceSq=dot(delta,delta);
      float fall=1.-smoothstep(.025,1.,distanceSq*effectLamp[i].w);
      float front=.37+.63*max(0.,dot(n,delta)*inversesqrt(distanceSq+.03));
      impact+=effectColor[i].rgb*effectColor[i].a*fall*fall*front;
    }
    // Multiple hits can coincide. Limit their combined energy before adding
    // it to the shaded surface so face and costume colors remain legible.
    impact/=1.+.38*max(impact.r,max(impact.g,impact.b));
    c+=impact*(.25+.68*color);
  }
  float falloff=dot(ndc*vec2(.77,.9),ndc*vec2(.77,.9));
  c*=1.-.19*smoothstep(.19,1.14,falloff);
  c+=vec3(.011,.013,.021);
  // Retain color in the brightest areas instead of clipping whole channels.
  vec3 excess=max(vec3(0.),c-.86);
  c=min(c,.86)+.14*excess/(.14+excess);
  gl_FragColor=vec4(c,1.);
}`]]){
    const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(program,s)
  }
  gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
  const pos=gl.getAttribLocation(program,'aPos'),col=gl.getAttribLocation(program,'aColor'),normal=gl.getAttribLocation(program,'aNormal'),view=gl.getUniformLocation(program,'view');
  gl.enableVertexAttribArray(pos);gl.enableVertexAttribArray(col);gl.enableVertexAttribArray(normal);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
  const material=gl.getUniformLocation(program,'material'),setting=gl.getUniformLocation(program,'setting'),seconds=gl.getUniformLocation(program,'seconds');
  const pavement=gl.getUniformLocation(program,'pavement');
  const follow=gl.getUniformLocation(program,'follow'),lamps=gl.getUniformLocation(program,'lamps[0]');
  const lampPower=gl.getUniformLocation(program,'lampPower[0]'),eyeUniform=gl.getUniformLocation(program,'eye');
  const specUniform=gl.getUniformLocation(program,'specDirection'),inkWidth=gl.getUniformLocation(program,'inkWidth');
  const effectLamp=gl.getUniformLocation(program,'effectLamp[0]'),effectColor=gl.getUniformLocation(program,'effectColor[0]');
  const hasEffects=gl.getUniformLocation(program,'hasEffects');
  const effectData=new Float32Array(shockLightLimit*4),effectTints=new Float32Array(shockLightLimit*4);
  function uploadEffects(input,center){
    if(!input?.length){gl.uniform1f(hasEffects,0);return}
    effectData.fill(0);effectTints.fill(0);
    const near=input.filter(p=>Number.isFinite(p.x)&&Number.isFinite(p.z)&&p.intensity>0&&p.radius>0)
      .map(p=>({p,weight:p.intensity/(1+((p.x-center[0])**2+(p.z-center[2])**2)*.035)}))
      .sort((a,b)=>b.weight-a.weight).slice(0,shockLightLimit);
    near.forEach(({p},i)=>{
      const k=i*4,tint=rgb(p.color);
      effectData[k]=p.x;effectData[k+1]=p.y??.9;effectData[k+2]=p.z;effectData[k+3]=1/p.radius**2;
      effectTints[k]=tint[0];effectTints[k+1]=tint[1];effectTints[k+2]=tint[2];
      effectTints[k+3]=Math.min(2,p.intensity);
    });
    gl.uniform4fv(effectLamp,effectData);gl.uniform4fv(effectColor,effectTints);gl.uniform1f(hasEffects,near.length?1:0);
  }
  const lightData=new Float32Array(32),lightPower=new Float32Array(8);
  const b=new Builder(),shadowBuild=new Builder();
  const staticBuf=gl.createBuffer(),liveBuf=gl.createBuffer(),lightBuf=gl.createBuffer(),shadowBuf=gl.createBuffer();
  let bakedId=null,bakedCount=0;
  const mat=new Float32Array(16);
  function buffer(buf,build,usage){
    gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,build.bytes.subarray(0,build.n),usage);
    return build.n/stride;
  }
  function bind(buf){
    const bytes=stride*4;
    gl.bindBuffer(gl.ARRAY_BUFFER,buf);
    gl.vertexAttribPointer(pos,3,gl.FLOAT,false,bytes,0);
    gl.vertexAttribPointer(col,3,gl.FLOAT,false,bytes,12);
    gl.vertexAttribPointer(normal,4,gl.BYTE,true,bytes,24);
  }
  function draw(buf,n){
    if(!n)return;
    bind(buf);gl.drawArrays(gl.TRIANGLES,0,n);
  }
  function drawInk(ranges,width){
    if(!ranges.length)return;
    gl.uniform1f(inkWidth,width);gl.uniform1f(material,4);
    gl.enable(gl.CULL_FACE);gl.cullFace(gl.FRONT);gl.depthMask(false);
    // The live vertex buffer remains bound after the ordinary actor pass.
    for(const range of ranges)gl.drawArrays(gl.TRIANGLES,range.start,range.n);
    gl.depthMask(true);gl.disable(gl.CULL_FACE);
    gl.uniform1f(inkWidth,0);
  }
  function drawShadows(blobs){
    if(!blobs.length)return;
    shadowBuild.reset();projectShadows(shadowBuild,blobs);
    gl.uniform1f(material,3);
    gl.enable(gl.BLEND);gl.blendFunc(gl.ZERO,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
    draw(shadowBuf,buffer(shadowBuf,shadowBuild,gl.DYNAMIC_DRAW));
    gl.depthMask(true);gl.disable(gl.BLEND);
  }
  function render(cam,key,staticScene,actors,lightScene,warningScene){
    const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight),dpr=Math.min(1.35,window.devicePixelRatio||1,1360/w);
    const cw=Math.round(w*dpr),ch=Math.round(h*dpr);if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch}
    gl.viewport(0,0,cw,ch);gl.clearColor(.043,.058,.079,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    const eye=cam.direction||[.58,1.06,1],forward=norm(...eye),right=norm(...cross([0,1,0],forward)),up=cross(forward,right);
    const center=[cam.x||0,cam.y||0,cam.z||0],sy=2/(cam.size||13),sx=sy*h/w;
    const now=performance.now()/1000;
    gl.uniform1f(pavement,cam.pavement||0);gl.uniform2f(follow,center[0],center[2]);gl.uniform3f(eyeUniform,...forward);
    gl.uniform3f(specUniform,...norm(forward[0]-.52,forward[1]+.83,forward[2]+.25));
    uploadEffects(cam.effectLights,center);
    lightData.fill(0);
    lightPower.fill(0);
    if(cam.lights?.length){
      const near=cam.lights.filter(l=>!l.extinguished).map(p=>({p,d:(p.x-center[0])**2+(p.z-center[2])**2})).sort((a,b)=>a.d-b.d).slice(0,8);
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
    // Test conservative world-space spheres before building animated geometry.
    b.inView=(x,z,radius=2,y=1)=>{
      const dx=x-center[0],dy=y-center[1],dz=z-center[2];
      return Math.abs(dx*right[0]+dz*right[2])<=1/sx+radius &&
        Math.abs(dx*up[0]+dy*up[1]+dz*up[2])<=1/sy+radius;
    };
    if(bakedId!==key){b.reset();staticScene(b);bakedCount=buffer(staticBuf,b,gl.STATIC_DRAW);bakedId=key}gl.uniform1f(setting,cam.setting??0);gl.uniform1f(seconds,now%512);gl.uniform1f(material,1);draw(staticBuf,bakedCount);
    if(warningScene){
      b.reset();warningScene(b);
      if(b.n){
        gl.uniform1f(material,5);
        gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
        draw(lightBuf,buffer(lightBuf,b,gl.DYNAMIC_DRAW));
        gl.depthMask(true);gl.disable(gl.BLEND);
      }
    }
    b.reset();actors(b);
    drawShadows(b.shadows);
    const count=buffer(liveBuf,b,gl.DYNAMIC_DRAW);
    if(b.silhouettes.length){
      bind(liveBuf);gl.depthFunc(gl.GREATER);gl.depthMask(false);
      gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
      gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);
      for(const range of b.silhouettes){
        gl.uniform1f(material,range.player?6:7);gl.drawArrays(gl.TRIANGLES,range.start,range.n);
      }
      gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);gl.depthFunc(gl.LEQUAL);gl.depthMask(true);
    }
    gl.uniform1f(material,0);draw(liveBuf,count);
    drawInk(b.inkRanges,Math.min(.035,1.23*(cam.size||13)/h));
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
