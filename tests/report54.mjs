// node tests/report54.mjs mix.jsonl reverse.jsonl split.jsonl
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {weaponLabels} from '../campaign.js';
import {fusionFor} from '../weave-paths.js';

const files=process.argv.slice(2);
assert(files.length,'Expected JSONL output from church54.mjs');
const trials=files.flatMap(f=>readFileSync(f,'utf8').trim().split('\n').map(row=>JSON.parse(row)));
const seen=new Set();
for(const r of trials){
  const key=[r.rank,r.seed,r.kind,r.weapon,r.layout,r.a,r.b].join('/');
  assert(!seen.has(key),'Duplicate encounter '+key);
  seen.add(key);
  assert.equal(fusionFor(r.a,r.b).id,r.move);
}
function report(rows,key){
  const groups=Object.groupBy(rows,key);
  return Object.entries(groups).map(([name,group])=>{
    const wins=group.filter(r=>r.win);
    const mean=(k,sample=group)=>sample.length?+(sample.reduce((n,r)=>n+r[k],0)/sample.length).toFixed(2):null;
    return {name,n:group.length,wins:wins.length,winPct:+(wins.length*100/group.length).toFixed(1),
      winSeconds:mean('time',wins),hpPct:mean('life'),damageTaken:mean('hurt'),fused:group.filter(r=>r.fusions>0).length,
      timeouts:group.filter(r=>!r.win&&r.hp>0).length};
  });
}
const bosses=trials.filter(r=>r.kind==='boss');
console.table(report(trials,r=>r.kind));
console.table(report(bosses,r=>weaponLabels[r.weapon]));
const pairs=report(bosses,r=>fusionFor(r.a,r.b).name);
console.table(pairs.sort((a,b)=>b.winPct-a.winPct));
