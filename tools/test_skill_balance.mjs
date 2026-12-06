import assert from 'node:assert/strict';
import {test} from 'node:test';
import {castSkill} from './skill-harness.js';
import {techniqueChoices} from '../techniques.js';

// Attack skills of the same mastery stay within a band around the middle:
// damage per cooldown against a group and a lone foe, averaged.
const layouts={group:[[0,3],[1.4,4],[-1.6,5],[0,7.5]],single:[[0,3.5]]};
function score(weapon,id,rank){
  const {cooldown}=techniqueChoices(weapon,0).find(entry=>entry.id===id);
  const group=castSkill(weapon,0,id,{rank,frames:480,foes:layouts.group}).dealt;
  const single=castSkill(weapon,0,id,{rank,frames:480,foes:layouts.single}).dealt;
  // Promoted callings carry a flat +25%; compare the skills themselves.
  return (group+single)/2/cooldown/(weapon==='sword'?1:1.25);
}
test('attack skills of one mastery rank sit near the middle', ()=>{
  for(const rank of [0,4]){
    const rows=['sword','greatsword','bow','scales'].flatMap(weapon=>
      techniqueChoices(weapon,0).map(({id})=>({id:weapon+':'+id,value:score(weapon,id,rank)})));
    const sorted=rows.map(row=>row.value).sort((a,b)=>a-b),median=sorted[Math.floor(sorted.length/2)];
    for(const row of rows)assert(row.value>=median*.55&&row.value<=median*1.6,
      `rank ${rank} ${row.id} ${row.value.toFixed(1)} vs median ${median.toFixed(1)}`);
  }
});

