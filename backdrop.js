// What lies beyond the last flagstone: drifting cloud, distance and stars.
// It is drawn behind the finished floor, so only the open air costs anything.
const vertex=`attribute vec2 p;uniform vec4 spanX;uniform vec4 spanY;varying vec2 q;varying vec2 s;
void main(){s=p;q=spanX.zw+p.x*spanX.xy+p.y*spanY.xy;gl_Position=vec4(p,.99999,1.);}`;
const fragment=`precision highp float;varying vec2 q;varying vec2 s;
uniform sampler2D cloud;uniform vec3 deep;uniform vec3 mist;uniform vec3 light;uniform vec4 mood;uniform float time;uniform vec2 drift;
float hash(vec2 v){v=fract(v*vec2(.1031,.1030));v+=dot(v,v.yx+33.33);return fract((v.x+v.y)*v.x);}
void main(){
  vec2 w=vec2(time*.0021,-time*.0013);
  vec2 far=(q-drift*.45)*.0125,near=(q-drift*.16)*.024;
  float a=texture2D(cloud,far+w).r;
  float b=texture2D(cloud,near*1.7-w*1.9+a*.12).g;
  float c=texture2D(cloud,near*4.1+w*3.+b*.05).b;
  float body=a*.56+b*.31+c*.13;
  // The same field a step toward the light gives each bank a bright shoulder.
  float ahead=texture2D(cloud,far+w+vec2(-.021,-.029)).r*.56+texture2D(cloud,near*1.7-w*1.9+a*.12+vec2(-.03,-.041)).g*.31+c*.13;
  float bank=smoothstep(.40,.40+mood.x,body),edge=clamp((body-ahead)*5.2+.34,0.,1.);
  float height=smoothstep(-1.15,1.2,s.y+.22*s.x);
  vec3 col=mix(deep,mist*(.46+.86*edge),bank*mood.y);
  col+=light*bank*edge*edge*(.16+.5*height)*mood.z;
  col+=light*mood.z*.13*height*height;
  if(mood.w<0.){
    // Lamps of the lower town, seen through the mist.
    vec2 g=(q-drift*.34)*.62,cell=floor(g);float h=hash(cell);
    if(h>.80){
      vec2 at=vec2(hash(cell+7.1),hash(cell+3.7))*.6+.2;float d=length(fract(g)-at);
      col+=mix(vec3(1.,.60,.26),light,.25)*(smoothstep(.030,0.,d)*1.3+.34*smoothstep(.20,0.,d))*(.82+.18*sin(time*(1.+h*2.)+h*60.))*(1.-bank*.72)*-mood.w;
    }
  }else if(mood.w>0.){
    vec2 g=(q-drift*.6)*1.05,cell=floor(g);float h=hash(cell);
    if(h>.80){
      vec2 at=vec2(hash(cell+7.1),hash(cell+3.7))*.7+.15;float d=length(fract(g)-at);
      float size=.018+.040*fract(h*91.7);
      col+=mix(vec3(.72,.86,1.),light,fract(h*37.))*(smoothstep(size,0.,d)+.23*smoothstep(size*4.5,0.,d))*(.55+.45*sin(time*(.7+h*2.)+h*60.))*(1.-bank*.93)*mood.w;
    }
  }
  float dim=1.-.20*dot(s,s)*.5;
  gl_FragColor=vec4(col*dim,1.);
}`;
const size=128;
function plate(){
  const data=new Uint8Array(size*size*4);
  for(let ch=0;ch<4;ch++){
    let seed=9176+ch*7919;const next=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const sum=new Float32Array(size*size);
    for(let k=4,gain=.5;k<=64;k*=2,gain*=.52){
      const grid=Float32Array.from({length:k*k},next);
      for(let j=0;j<size;j++)for(let i=0;i<size;i++){
        const u=i*k/size,v=j*k/size,x=Math.floor(u),y=Math.floor(v),e=t=>t*t*t*(t*(t*6-15)+10),fx=e(u-x),fy=e(v-y),X=(x+1)%k,Y=(y+1)%k;
        sum[j*size+i]+=gain*((1-fy)*(grid[y*k+x]*(1-fx)+grid[y*k+X]*fx)+fy*(grid[Y*k+x]*(1-fx)+grid[Y*k+X]*fx));
      }
    }
    let lo=9,hi=-9;for(const n of sum){lo=Math.min(lo,n);hi=Math.max(hi,n)}
    for(let i=0;i<sum.length;i++)data[i*4+ch]=Math.round(255*(sum[i]-lo)/(hi-lo));
  }
  return data;
}
export function createBackdrop(gl){
  let program=null,places,triangle,texture,failed=false;
  function prepare(){
    const compile=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);return s};
    program=gl.createProgram();
    gl.attachShader(program,compile(gl.VERTEX_SHADER,vertex));gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fragment));
    gl.bindAttribLocation(program,0,'p');gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)){failed=true;return}
    places=Object.fromEntries(['spanX','spanY','cloud','deep','mist','light','mood','time','drift'].map(n=>[n,gl.getUniformLocation(program,n)]));
    triangle=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,triangle);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    texture=gl.createTexture();gl.activeTexture(gl.TEXTURE0);
    const previous=gl.getParameter(gl.TEXTURE_BINDING_2D);
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,size,size,0,gl.RGBA,gl.UNSIGNED_BYTE,plate());
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.bindTexture(gl.TEXTURE_2D,previous);
  }
  // Follow each pixel down its line of sight onto a level plane.
  function draw(air,{right,up,forward,center,sx,sy,time,attributes}){
    if(failed||!air)return false;
    if(!program)prepare();
    if(failed)return false;
    const level=v=>[v[0]-forward[0]*v[1]/forward[1],v[2]-forward[2]*v[1]/forward[1]];
    const ax=level(right),ay=level(up);
    gl.useProgram(program);attributes(1);
    gl.bindBuffer(gl.ARRAY_BUFFER,triangle);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
    gl.uniform4f(places.spanX,ax[0]/sx,ax[1]/sx,center[0],center[2]);
    gl.uniform4f(places.spanY,ay[0]/sy,ay[1]/sy,0,0);
    gl.uniform2f(places.drift,center[0],center[2]);
    gl.uniform3f(places.deep,...air.deep);gl.uniform3f(places.mist,...air.mist);gl.uniform3f(places.light,...air.light);
    gl.uniform4f(places.mood,air.soft??.34,air.cloud??.8,air.shine??1,air.stars??0);gl.uniform1f(places.time,time);
    gl.activeTexture(gl.TEXTURE0);const previous=gl.getParameter(gl.TEXTURE_BINDING_2D);
    gl.bindTexture(gl.TEXTURE_2D,texture);gl.uniform1i(places.cloud,0);
    gl.depthMask(false);gl.drawArrays(gl.TRIANGLES,0,3);gl.depthMask(true);
    gl.bindTexture(gl.TEXTURE_2D,previous);
    return true;
  }
  // Building the shader and its cloud plate takes a moment; do it while the game loads.
  draw.warm=()=>{if(!program&&!failed)prepare()};
  return draw;
}
