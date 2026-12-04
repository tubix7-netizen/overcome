const smoothAlpha=(value,low,high)=>{
  const t=Math.max(0,Math.min(1,(value-low)/(high-low)));
  return t*t*(3-2*t);
};

function estimateMatte(data,stride,left,top,width,height){
  const samples=[];
  let clear=0;
  function add(x,y){
    const p=((top+y)*stride+left+x)*4;
    if(data[p+3]<16){clear++;return}
    const value=(data[p]*54+data[p+1]*183+data[p+2]*19)/256;
    samples.push({p,value});
  }
  const step=Math.max(1,Math.floor(Math.min(width,height)/48));
  for(let x=0;x<width;x+=step){add(x,0);add(x,height-1)}
  for(let y=step;y<height-1;y+=step){add(0,y);add(width-1,y)}
  if(!samples.length||clear>=samples.length)return null;
  samples.sort((a,b)=>a.value-b.value);
  const count=Math.max(1,Math.ceil(samples.length*.35));
  let r=0,g=0,b=0;
  for(let i=0;i<count;i++){
    const p=samples[i].p;
    r+=data[p];g+=data[p+1];b+=data[p+2];
  }
  const noise=Math.min(9,(samples[count-1].value-samples[0].value)*.60);
  return {r:r/count,g:g/count,b:b/count,noise};
}

function maskTile(data,stride,left,top,width,height,skill,buffers){
  const matte=estimateMatte(data,stride,left,top,width,height);
  if(!matte)return;
  const {r,g,b,noise}=matte,{signal,outside,queue,across,down}=buffers;
  const size=width*height;
  const low=(skill?18:6)+noise*.85,high=(skill?73:35)+noise;
  outside.fill(0,0,size);
  for(let y=0;y<height;y++){
    let p=((top+y)*stride+left)*4,i=y*width;
    for(let x=0;x<width;x++,p+=4,i++){
      if(!data[p+3]){signal[i]=0;continue}
      const dr=data[p]-r,dg=data[p+1]-g,db=data[p+2]-b;
      const brightest=Math.max(dr,dg,db),darkest=Math.min(dr,dg,db);
      signal[i]=Math.round(Math.max(0,brightest,(brightest-darkest)*.78));
    }
  }

  // A dark pixel surrounded by foreground belongs to the drawing. Remove the
  // matching tones that can actually be reached from the edge of this tile.
  let head=0,tail=0;
  function visit(i){
    if(outside[i]||signal[i]>=high)return;
    outside[i]=1;
    queue[tail++]=i;
  }
  for(let x=0;x<width;x++){visit(x);visit(size-width+x)}
  for(let y=1;y<height-1;y++){visit(y*width);visit(y*width+width-1)}
  while(head<tail){
    const i=queue[head++],x=i%width;
    if(x)visit(i-1);
    if(x<width-1)visit(i+1);
    if(i>=width)visit(i-width);
    if(i<size-width)visit(i+width);
  }

  // Some skill scenes have light and terrain cropped at the tile boundary.
  // Roll off that frame with a broad rounded mask without changing the center.
  if(skill){
    for(let x=0;x<width;x++)across[x]=Math.abs(2*x/(width-1)-1)**5;
    for(let y=0;y<height;y++)down[y]=Math.abs(2*y/(height-1)-1)**5;
  }
  for(let y=0;y<height;y++){
    let p=((top+y)*stride+left)*4,i=y*width;
    for(let x=0;x<width;x++,p+=4,i++){
      if(!data[p+3])continue;
      let strength=signal[i];
      if(!skill&&outside[i]&&strength<high&&x>1&&x<width-2&&y>1&&y<height-2){
        // Hold narrow dark folds between bright stitches or armor plates.
        const acrossFold=Math.min(Math.max(signal[i-1],signal[i-2]),Math.max(signal[i+1],signal[i+2]));
        const downFold=Math.min(Math.max(signal[i-width],signal[i-2*width]),Math.max(signal[i+width],signal[i+2*width]));
        strength=Math.max(strength,Math.max(acrossFold,downFold)*.63);
      }
      const keyed=outside[i]?smoothAlpha(strength,low,high):1;
      const feather=skill?1-smoothAlpha(across[x]+down[y],.32,.995):1;
      const opacity=Math.round(data[p+3]*keyed*feather);
      if(opacity<2){data[p+3]=0;continue}
      if(keyed<1&&data[p+3]===255){
        // Remove the old dark backdrop from the color of this soft fringe.
        const amount=(1/Math.max(.32,keyed)-1)*.72;
        data[p]+=(data[p]-r)*amount;
        data[p+1]+=(data[p+1]-g)*amount;
        data[p+2]+=(data[p+2]-b)*amount;
      }
      data[p+3]=opacity;
    }
  }
}

export function matteIconAtlas(imageData,columns,rows,kind){
  const {width,height,data}=imageData;
  if(!Number.isInteger(columns)||!Number.isInteger(rows)||columns<1||rows<1||width<2*columns||height<2*rows)return imageData;
  const tileWidth=Math.ceil(width/columns),tileHeight=Math.ceil(height/rows),tileSize=tileWidth*tileHeight;
  const buffers={signal:new Uint16Array(tileSize),outside:new Uint8Array(tileSize),queue:new Uint32Array(tileSize),
    across:new Float32Array(tileWidth),down:new Float32Array(tileHeight)};
  for(let row=0;row<rows;row++)for(let column=0;column<columns;column++){
    const left=Math.floor(column*width/columns),top=Math.floor(row*height/rows);
    const right=Math.floor((column+1)*width/columns),bottom=Math.floor((row+1)*height/rows);
    maskTile(data,width,left,top,right-left,bottom-top,kind==='skill',buffers);
  }
  return imageData;
}
