import assert from 'node:assert/strict';
import {SpriteBatch} from '../sprite-batch.js';
import {drawFxSprites,drawContacts,combatLights,resetCombatLights,stepFx,resetFx} from '../effects.js';
const hero={x:0,z:0,weapon:'bow',hp:160},owner={x:3,y:.4,z:4};
const base={type:'impact',impactStyle:'slash',x:1,z:2,height:1.1,progress:.16,angle:.46,
  side:'hero',targetId:0,weight:.59,impactOwner:owner};
function glow(events,quality=1,reduced=false,inView=()=>true){
  resetFx();
  const sb=new SpriteBatch(),calls=[];
  const billboard=sb.billboard.bind(sb);
  sb.billboard=(...args)=>{calls.push(args);billboard(...args)};
  stepFx([],0,{...hero,reducedMotion:reduced},[],quality);
  drawFxSprites(sb,events,0,reduced?{...hero,reducedMotion:true}:null,[],inView,true);
  return {calls:calls.filter(([, ,z])=>z>2),sb};
}
const slash=glow([base]);
const light=slash.calls[0];
assert.equal(light[0],owner.x);
assert.equal(light[4],'glow');
assert.equal(slash.calls[1][4],'lens');
assert.ok(slash.calls[1][6]<0);
assert.ok(glow([{...base,direction:-1}]).calls[1][6]>0);
const count=slash.sb.n;
drawContacts(slash.sb,[base],hero);
assert.ok(slash.sb.n>count,'crisp cut still drawn over the glow pass');
const arrow={...base,weapon:'bow',impactStyle:'pierce',arrowMode:'through'};
const pierce=glow([arrow]).calls;
assert.equal(pierce[1][4],'streak');
assert.ok(pierce[0][3]<light[3]);
assert.equal(pierce[2][4],'spark4');
assert.notEqual(pierce[2][0],pierce[0][0]);
const bank=glow([{...arrow,arrowMode:'bank',exitAngle:-1.6}]).calls;
assert.notEqual(bank[2][6],bank[1][6]);
for(const form of ['fire','frost','shock','spirit']){
  const magic=glow([{...base,impactStyle:form}]).calls;
  assert.equal(magic[1][4],'shock');
  assert.ok(magic[0][3]>light[3]);
  assert.notEqual(magic[0][5],light[5]);
}
for(const flags of [{tick:true},{periodicHit:true},{wall:true},{heroHit:true},{allyHit:true},{side:'enemy'},{progress:.79}]){
  assert.equal(glow([{...base,...flags}]).calls.length,0);
}
assert.ok(glow([{...base,progress:.51}],.5).calls.length,'blade rim persists into recovery');
assert.equal(glow([{...arrow,progress:.69}]).calls.length,0,'arrow fades earlier');
assert.equal(glow([base],1,true).calls.length,0);
assert.equal(glow([base],1,false,()=>false).calls.length,0);
const crowd=Array.from({length:18},(_,targetId)=>({...base,targetId}));
const numGlows=({calls})=>calls.filter(a=>a[4]==='glow').length;
assert.equal(numGlows(glow([base,base,arrow])),1);
assert.equal(numGlows(glow(crowd)),6);
assert.equal(numGlows(glow(crowd,.52)),3);
function local(events,h=hero){
  resetCombatLights();
  return combatLights(events,h,.1);
}
const shot={id:8,shot:true,side:'hero',type:'arrow',x:2,z:3};
assert.equal(local([shot])[0].y,.96);
assert.equal(local([{...shot,side:'enemy'}]).length,0);
const [target]=local([base,base]);
assert.equal(target.x,owner.x);
assert.equal(target.y,1.5);
assert.ok(target.intensity>.30);
assert.equal(local([base],{...hero,reducedMotion:true}).length,0);
assert.equal(local(crowd).length,6);
console.log('Impact glow, directional cuts, arrow exits, spells, recoil tracking, visibility, light limits and quiet mode passed.');
