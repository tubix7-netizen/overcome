import {packColor} from './sprite-batch.js';

const gold=[1,.61,.17],mint=[.2,1,.82];
const colors={sword:gold,greatsword:[1,.34,.09],bow:[.46,.92,1],wand:[.78,.5,1],scales:[1,.85,.42]};

// One accent per beat. A break or victory takes precedence over the blow
// that caused it, independent of the order the simulation reports them.
export function createClash(){
  let active=null;
  function start(event,now,rank,duration,color,tilt=0,compact=false){
    if(active&&rank<=active.rank&&now-active.time<active.duration)return;
    active={x:event.edgeX??event.x,z:event.edgeZ??event.z,height:event.height,time:now,rank,duration,color,tilt,compact};
  }
  return {
    reset(){active=null},
    hit(h,now,weapon){
      if(h.who!=='enemy'||h.passive||h.tick||!['weapon','skill','deflect'].includes(h.kind))return;
      const heavy=h.finisher||h.heavy||h.chargeLevel===3;
      if(!heavy&&!h.critical)return;
      const sign=h.direction||Math.sign(Math.sin(h.angle||0))||1;
      const bow=weapon==='bow';
      start(h,now,heavy?2:1,heavy?.29:.19,colors[weapon]||gold,sign*(bow?.12:.51),bow);
    },
    cue(c,now){
      if(c.kind==='defeat'&&c.boss)start(c,now,5,.87,gold);
      if(c.kind==='shatter')start(c,now,4,.39,[.45,.85,1],.83);
      if(c.kind==='parry'||c.kind==='evade')start(c,now,3,.32,mint);
    },
    draw(b,now,inView,quality=1){
      if(!active)return;
      const {x,z,height,time,duration,rank,color,tilt,compact}=active;
      const t=(now-time)/duration;
      if(t>=1){active=null;return}
      if(t<0||b.limit-b.n<84||!inView(x,z,4))return;
      const victory=rank===5,wings=victory||rank===3;
      const expand=1-(1-t)**4,fade=1-t*t;
      const size=radius[rank],y=victory?1.1+expand*.86:height??.93;
      const R=b.right,U=b.up;
      const tint=k=>packColor(color[0]*k,color[1]*k,color[2]*k);
      if(rank<=2){
        // The weapon mark owns the centre. Keep a few chips on its flanks
        // and keep arrow impacts close to their individual targets.
        const pairs=(compact?2:3)-(quality<.75?1:0);
        const span=(compact?.53:size)*(.78+.36*expand);
        const chip=(compact?.115:.16)*(1-t*t);
        const edge=tint((rank===2?.83:.65)*(1-t)**1.5);
        for(let i=0;i<pairs;i++){
          const a=tilt+(i===1?-.52:i===2?.39:0);
          const d=span*(i?.85:1),dx=Math.cos(a)*d,dy=Math.sin(a)*d;
          for(const side of [-1,1]){
            b.billboard(x+side*(R[0]*dx+U[0]*dy),y+side*U[1]*dy,z+side*(R[2]*dx+U[2]*dy),
              chip,'shard',edge,a-Math.PI*.5,i?1.17:1.86);
          }
        }
        return;
      }
      const light=tint(fade);
      if(wings){
        const span=size*(.32+.66*expand);
        for(const side of [-1,1]){
          const d=side*span*.8;
          b.plane(x+R[0]*d,y+span*.21,z+R[2]*d,R[0]*side*span,R[1]*side*span,R[2]*side*span,
            U[0]*span*.84,U[1]*span*.84,U[2]*span*.84,'eagleWing',light);
        }
        if(victory)b.billboard(x,y,z,2.6*expand,'sun',tint(.7*fade),-.27*t);
      }else{
        for(const a of [tilt,-tilt]){
          const length=size*(.95+.73*expand);
          for(const side of [-1,1]){
            const d=side*length*.34,dx=d*Math.cos(a),dy=d*Math.sin(a);
            b.billboard(x+R[0]*dx+U[0]*dy,y+U[1]*dy,z+R[2]*dx+U[2]*dy,
              length,'streak',tint(1.48*(1-t)),a+(side>0?Math.PI:0),.13*fade);
          }
        }
      }
      b.billboard(x,y,z,size*1.3,'spark4',tint(1.45*(1-t)),tilt);
      const n=quality<.75?5:10;
      for(let i=0;i<n;i++){
        const a=i*2.4+tilt,d=size*(.19+expand*(.52+.14*(i%4)));
        const dx=Math.cos(a)*d,dy=Math.sin(a)*d*(wings?.52:.79)+(wings?.37:0)-.35*t*t;
        b.billboard(x+R[0]*dx+U[0]*dy,y+U[1]*dy,z+R[2]*dx+U[2]*dy,
          size*(wings?.24:.16)*fade,wings?'feather':'shard',light,a-1.57+t,.62);
      }
    }
  };
}
const radius=[0,.72,.90,1.52,2.06,2.9];
