// Chooses how finely the scene is drawn from the pace the screen really gets.
// A phone that sits at 40 frames is stuttering too, so aim for 50 and above, but
// notice when the screen itself is capped (low-power mode) and give the picture back.
export function makePace(levels,{good=.0205,start=0}={}){
  let level=start,sum=0,count=0,trial=null,floor=0,wait=2.4,calm=0,settle=0,capped=false,heavy=0;
  const reset=()=>{sum=count=calm=heavy=0};
  return {
    get level(){return level},get capped(){return capped},
    rest(){reset();settle=.35},
    set(next){level=Math.max(0,Math.min(levels-1,next));trial=null;reset()},
    step(time){
      if(!(time>0)||time>.25){reset();return level}
      // The first frames after a room is built are not its pace.
      if(settle>0){settle-=time;return level}
      heavy=time>.075?heavy+time:0;
      if(heavy>.3&&level<levels-1){level=Math.min(levels-1,level+2);trial=null;capped=false;reset();settle=.2;return level}
      sum+=time;count++;
      if(sum<.8)return level;
      const mean=sum/count;sum=count=0;
      const limit=capped?.038:good;
      if(trial){
        const {from,before}=trial;trial=null;
        // Fewer pixels and no gain: the brake is elsewhere, so keep the finer picture.
        if(mean>limit&&mean>before*.94){
          if(before<.038){capped=true;level=from}
          return level;
        }
      }
      if(mean>limit){
        calm=0;
        if(level<levels-1){trial={from:level,before:mean};level++;if(level<=floor+1)wait=Math.min(40,wait*2);settle=.12}
      }else if(level>0&&mean<(capped?.0345:.0178)){
        calm+=.8;
        if(calm>=wait){calm=0;level--;floor=level;settle=.12}
      }else calm=0;
      if(capped&&mean<good)capped=false;
      return level;
    }
  };
}
