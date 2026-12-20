// node tests/report55.mjs results*.jsonl
// Include whole paired samples. Reject duplicate rows and incomplete blocks
// (e.g. accidentally leaving out a worker or rerunning only one class).
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CHURCH_IDS} from '../campaign.js';
import {techniqueChoices} from '../techniques.js';

const weapons=['greatsword','wand'],pairs=new Set();
for(const w of weapons)for(const a of techniqueChoices(w,0))for(const b of techniqueChoices(w,1))
  pairs.add([w,a.id,b.id].join('/'));
const rows=process.argv.slice(2).flatMap(file=>readFileSync(file,'utf8').trim().split(/\r?\n/).filter(Boolean).map(line=>JSON.parse(line)));
assert(rows.length,'Supply JSONL output from tests/skills55.mjs');
function group(data,key){
  const by=new Map();
  for(const row of data){
    const k=key(row);
    if(!by.has(k))by.set(k,[]);
    by.get(k).push(row);
  }
  return by;
}
const block=r=>[r.kind,r.seed,r.rank,r.total,r.layout,r.a,r.b,r.precise,r.mastery].join('/');
for(const [name,data] of group(rows,block)){
  const seen=new Set();
  for(const r of data){
    const pair=[r.weapon,r.attack,r.utility].join('/');
    assert(pairs.has(pair)&&CHURCH_IDS.includes(r.church)&&[0,1].includes(r.win)&&r.time>0);
    const key=r.church+'/'+pair;
    assert(!seen.has(key),'Duplicate '+name+'/'+key);
    seen.add(key);
  }
  assert.equal(seen.size,CHURCH_IDS.length*pairs.size,'Incomplete '+name);
}
const pct=n=>n.toFixed(1);
function stats(rs){
  const wins=rs.filter(r=>r.win);
  return {wins:wins.length+'/'+rs.length,rate:100*wins.length/rs.length,
    seconds:wins.length?pct(wins.reduce((n,r)=>n+r.time,0)/wins.length):'-'};
}
function compare(label,data){
  const [g,w]=weapons.map(id=>stats(data.filter(r=>r.weapon===id)));
  console.log([label,g.wins,pct(g.rate),g.seconds,w.wins,pct(w.rate),w.seconds,pct(w.rate-g.rate)].join('\t'));
}
for(const [kind,data] of group(rows,r=>r.kind)){
  console.log('group\tGS wins\tGS %\tGS win s\twand wins\twand %\twand win s\twand - GS (pp)');
  compare(kind,data);
  for(const id of CHURCH_IDS)compare(id,data.filter(r=>r.church===id));
  for(const key of [r=>'rank '+r.rank,r=>r.precise?'links':'standard',r=>[r.layout,r.a,r.b].join('/')])
    for(const [label,rs] of group(data,key))compare(label,rs);
  console.log('weapon/skills\twins\twin %\twin s');
  for(const [label,rs] of group(data,r=>[r.weapon,r.attack,r.utility].join('/'))){
    const s=stats(rs);
    console.log([label,s.wins,pct(s.rate),s.seconds].join('\t'));
  }
}
