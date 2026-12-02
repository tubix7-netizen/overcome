// Fractured blocks share a sheared basalt cross-section. The exposed inner
// wall is molten, with a thin incandescent band beneath the broken crust.
const basal = [[-.53,-.25],[-.18,-.54],[.44,-.33],[.51,.19],[.08,.49],[-.46,.31]];
const foot = basal.map(([x,z])=>[x*.83,-.12,z*.85]);
const lip = basal.map(([x,z],i)=>[x+.18,.62+.16*Math.sin(2*i),z-.16]);
const cap = lip.map(([x,y,z])=>[x*.84+.09,y+.095,z-.06]);
const peak = [.41,1.29,-.38];
const surfaces = Array.from({length:5},()=>[]);
for(let i=0;i<basal.length;i++){
  const j=(i+1)%basal.length;
  const wall=surfaces[i===5?2:i%2];
  wall.push(foot[i],lip[i],lip[j],lip[j],foot[j],foot[i]);
  surfaces[i===5?3:1].push(lip[i],cap[i],cap[j],cap[j],lip[j],lip[i]);
  surfaces[4].push(cap[i],peak,cap[j]);
  surfaces[0].push([0,-.12,0],foot[i],foot[j]);
}
export function drawFaultModel(g,lift){
  if(lift<=.001)return;
  const palette=['#302531','#513443','#db5137','#ffcd84','#493139'];
  for(let i=0;i<3;i++){
    const side=i===1?-1:1;
    g.push();g.translate(side*.28,-.12+(lift-1)*.46,(i-1)*.69);
    g.rotateY(side<0?Math.PI+.44:.15*i);g.scale(.83, lift*(1.1+.36*i),.86);
    surfaces.forEach((part,k)=>g.emit(part,0,0,0,1,1,1,palette[k]));
    g.pop();
  }
}
