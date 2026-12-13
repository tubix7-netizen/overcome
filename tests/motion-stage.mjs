import assert from 'node:assert/strict';
import {motionTake,motionClip,motionCamera} from '../motion-stage.js';
import {techniqueChoices} from '../techniques.js';
import {secretChoices} from '../secrets.js';
import {drawWorkshopHead} from '../wao-character-runtime.js';
import {characterMeshData} from '../wao-character-meshes.js';
let calls=0,depth=0,vertices=0;
const g={push(){depth++},pop(){assert.ok(--depth>=0)},translate(){},scale(){},rotateX(){},unink(draw){draw()},
  mesh(pos,normals,indices,paint){
    assert.equal(pos.length,normals.length);
    assert.ok(pos.every(Number.isFinite)&&normals.every(Number.isFinite));
    assert.ok(indices.every(i=>i*3<pos.length));
    if(typeof paint!=='string')assert.equal(paint.length,pos.length/3);
    vertices+=pos.length/3;calls++;
  }
};
for(const modelId of Object.keys(characterMeshData)){
  for(const detail of ['field','portrait']){
    assert.ok(drawWorkshopHead(g,{modelId,turn:.8},{detail,blink:.3,sway:.045}));
    assert.equal(depth,0);
  }
}
assert.equal(Object.keys(characterMeshData).length,46);
let count=0;
for(const weapon of ['sword','greatsword','bow','scales','wand']){
  for(const {id:secret} of secretChoices(weapon)){
    const setup={weapon,secret,lab:true,techniques:{first:'origin',second:'origin'},artTraining:{},labSummons:['origin'],
      artUnlocks:{first:true,second:true},swordAttackOrigin:true,swordUtilityOrigin:true};
    const variants=secret===secretChoices(weapon)[0].id;
    const checks=variants?[['combo'],['run'],['idle'],...techniqueChoices(weapon,'first').map(t=>['skill',t.id])]:[['combo'],['skill']];
    for(const [kind,first='origin'] of checks){
      setup.techniques.first=first;
      setup.learnedTechniques=[first];
      setup.labSummons=[first];
      const source=structuredClone(setup);
      const clip=motionClip(setup,kind);
      const opening=clip.at(0);
      clip.prepare();
      const end=clip.at(240);
      assert.equal(clip.at(0),opening);
      assert.equal(clip.at(clip.end),end);
      assert.ok(clip.end<240);
      let previous=null,lastAction=0,chargedFrames=0,peak=0,dash=false,braked=false;
      const hits=[];
      for(let i=0;i<=clip.end;i++){
        const h=clip.at(i);
        assert.ok([h.angle,h.x,h.z].every(Number.isFinite));
        assert.ok(Math.hypot(h.x,h.z)<.58);
        if(h.attackStage==='strike'&&previous!=='strike')hits.push([h.combo,h.strikeCharge]);
        if(h.attackStage||h.y>0||h.dash||Math.hypot(h.x,h.z)>.05||i&&h.angle!==clip.at(i-1).angle)lastAction=i;
        if(h.charge===1)chargedFrames++;
        previous=h.attackStage;
        if(h.dash)dash=true;
        peak=Math.max(peak,h.sprintBlend);
        if(peak>.9&&h.gaitMove<.1)braked=true;
      }
      if(kind==='combo'){
        const expected={sword:secret==='fourth-bell'?[[1,0],[2,0],[3,0],[4,3]]:[[1,0],[2,0],[3,3]],
          greatsword:[[1,0],[2,0],[3,3]],bow:[[1,0],[1,0],[1,0]],scales:[[1,0],[2,0],[3,0],[4,0]],wand:[[1,0],[2,3]]};
        assert.deepEqual(hits,expected[weapon],secret);
        assert.ok(chargedFrames<=1);
      }else if(kind==='skill')assert.ok(hits.length);
      else assert.equal(hits.length,0);
      if(first==='cyclone')assert.ok(end.angle>26);
      if(first==='skyfall-leap'){
        const jump=clip.at(30);
        assert.ok(jump.y>2);
        const camera=motionCamera(0,.2,false,true,1.6,jump.y);
        assert.ok(camera.y+camera.size/2>jump.y+2.1);
      }
      if(kind!=='run'&&lastAction)assert.ok(clip.end-lastAction<=26,[secret,kind,first,clip.end,lastAction].join(' '));
      assert.equal(end.y,0);
      if(kind==='run')assert.ok(dash&&braked&&end.gaitMove<.001);
      assert.ok(Math.hypot(end.x,end.z)<.01);
      assert.deepEqual(setup,source);
      count++;
    }
  }
}
// The camera orbits without turning the hero away from its world-space aim.
const front=motionCamera(0,.2,false,true,1),side=motionCamera(Math.PI/2,.2,false,true,1);
assert.equal(front.direction[2],1);
assert.ok(Math.abs(side.direction[2])<1e-8);
assert.equal(side.direction[0],-1);
assert.equal(front.size,side.size);
assert.ok(motionCamera(0,.2,true,true,1).size<front.size);
const live=motionTake({weapon:'bow'},'combo');
for(let i=0;i<14;i++)live.advance();
assert.equal(live.frame,14);
assert.equal(live.hero.attackStage,'strike');
console.log('Workshop cast, two levels of detail and motion takes passed.',{calls,vertices,count});
