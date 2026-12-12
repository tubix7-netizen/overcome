// Coordinates are in the key art's 960-unit layout, from its upper left.
// Only the inset around the moving cloth is rendered. The poster underneath
// is also the fallback for reduced motion, low-power devices and context loss.
const vertex = `#version 300 es
in vec2 grid;
uniform float clock;
uniform bool cloth;
out vec2 source;
out vec3 surface;
void main() {
  vec2 p = vec2(160.,96.) + grid*vec2(480.,304.);
  source=p;
  surface=vec3(p,0.);
  if (cloth) {
    // Pin the shoulder. Long swells travel from the clasp to the free hems,
    // while the fringes flutter at a higher frequency in the same gust.
    float x = 600.-p.x, y = p.y - 155. - x*.29;
    float freeEnd = pow(clamp(x/344.,0.,1.),1.16);
    float a = x*.026 - clock*4. + y*.013;
    float b = x*.044 - clock*7. - y*.038;
    float c = x*.072 - clock*10. + y*.022;
    float wind = 1.+.22*sin(clock+y*.015);
    float lift = 24.*sin(a)+6.*sin(b)+2.*sin(c);
    float depth = 29.*cos(a)+10.*sin(b)+3.*cos(c);
    surface += freeEnd*wind*vec3(5.*sin(b)+5.*cos(a),lift,depth);
  }
  // Project the billowing surface in perspective about the shoulder.
  vec2 origin=vec2(600.,155.);
  vec2 xy=origin+(surface.xy-origin)*1100./(1100.-surface.z);
  vec2 pos=(xy-vec2(160.,96.))/vec2(480.,304.);
  gl_Position=vec4(pos*vec2(2.,-2.)+vec2(-1.,1.),-surface.z/100.,1.);
}`;

const fragment = `#version 300 es
precision highp float;
in vec2 source;
in vec3 surface;
uniform sampler2D poster;
uniform sampler2D valley;
uniform bool cloth;
out vec4 color;
void main() {
  vec2 p=source;
  vec3 paint=texture(poster,p/vec2(960.,426.666667)).rgb;
  vec3 back=texture(valley,(p-vec2(160.,96.))/vec2(480.,304.)).rgb;
  vec3 normal=normalize(cross(dFdy(surface),dFdx(surface)));
  // Red pigment separates the individual threads from the blue valley.
  float red=paint.r-max(paint.b,paint.g);
  float edge=smoothstep(-.014,.033,red);
  float hem=clamp(355.-max(0.,p.x-459.)*.71,236.,355.);
  float bounds=smoothstep(137.,170.,p.y)*smoothstep(0.,8.,hem+5.-p.y)*
               smoothstep(0.,20.,598.-p.x)*smoothstep(195.,230.,p.x);
  float alpha=edge*bounds;
  if(!cloth){
    // Fill the revealed area behind the moving cloth, keeping the skyline.
    float cover=smoothstep(.0,.62,alpha)*smoothstep(0.,38.,585.-p.x);
    color=vec4(back*cover,cover);
  }else{
    if(alpha<.01)discard;
    float light=dot(normal,normalize(vec3(.75,-.63,.4)));
    float rim=pow(max(0.,light),5.)*smoothstep(0.,.14,red);
    color=vec4(paint*(.96+.32*light)+rim*vec3(.23,.085,.023),alpha);
  }
}`;

function createFabric(canvas,images) {
  const gl=canvas.getContext('webgl2',{antialias:false,alpha:true});
  if(!gl)return null;
  const program=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const uniform=name=>gl.getUniformLocation(program,name);
  images.forEach((img,i)=>{
    gl.activeTexture(gl.TEXTURE0+i);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
    gl.uniform1i(uniform(i?'valley':'poster'),i);
  });
  const vertices=[],indices=[],cols=112,rows=64;
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    vertices.push(i/cols,j/rows);
    if(i&&j){
      const end=j*(cols+1)+i,top=end-cols-1;
      indices.push(top-1,top,end,top-1,end,end-1);
    }
  }
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
  const loc=gl.getAttribLocation(program,'grid');
  gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
  const time=uniform('clock'),cloth=uniform('cloth');
  return seconds=>{
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);
    gl.uniform1f(time,seconds*Math.PI/4);
    gl.uniform1i(cloth,0);
    gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
    gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    gl.uniform1i(cloth,1);
    gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
  };
}

export function titleScene(title){
  const canvas=title.querySelector('canvas'),images=[...title.querySelectorAll('.cover img')];
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const sparks=title.querySelector('.sparks');
  for(let i=0;i<42;i++){
    const dot=document.createElement('i');
    dot.style.cssText='left:'+(i*37%104)+'%;bottom:'+(i*53%39-7)+'%;animation-delay:-'+(i*.697)+'s;animation-duration:'+[4,8,8][i%3]+'s';
    sparks.append(dot);
  }
  let draw,frame,last=-100;
  function tick(t){
    if(t-last>=30){draw(t/1000);last=t}
    frame=requestAnimationFrame(tick);
  }
  function update(){
    cancelAnimationFrame(frame);
    const active=!motion.matches&&!title.hidden&&!document.hidden;
    if(active&&draw===undefined){
      try{draw=createFabric(canvas,images)}catch{draw=null}
    }
    canvas.hidden=!active||!draw;
    if(!canvas.hidden)frame=requestAnimationFrame(tick);
  }
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault();draw=null;update();
  });
  canvas.addEventListener('webglcontextrestored',()=>{draw=undefined;update()});
  Promise.all(images.map(img=>img.decode())).then(()=>{
    new MutationObserver(update).observe(title,{attributeFilter:['hidden']});
    document.addEventListener('visibilitychange',update);
    motion.addEventListener('change',update);
    update();
  }).catch(()=>{canvas.hidden=true});
}
