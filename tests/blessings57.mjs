// node tests/blessings57.mjs
// 교회마다 주는 복은 이 놀이에서 바꾸지 않는 것입니다. The owner asked that the blessing of
// each church never change: which church gives it, its name, its verse, how it
// is received, and what it does once received. This test holds a fingerprint of
// all of it. Do not refresh the numbers below without the owner's own word.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {CHURCH_IDS,PROMISES,churchBlessings} from '../campaign.js';
import {blessingChance,claimPromise,remainingBlessings,rewardOptions} from '../journey.js';
import {fruits,fruitSlots} from '../tree.js';

const print=value=>createHash('sha256').update(typeof value==='string'?value:JSON.stringify(value)).digest('hex').slice(0,16);
const source=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
const seals={
  promises:print(PROMISES),
  powers:print(source('church-powers.js')),
  giving:print([remainingBlessings,blessingChance,rewardOptions,claimPromise,churchBlessings].map(String).join('\n')),
  fruits:print([fruits.map(f=>[f.id,f.name,f.ref,f.verse,f.church,f.line]),fruitSlots]),
  effects:print(source('tree-powers.js').split('\n').filter(line=>line.includes("'fruit:")).map(line=>line.trim()))
};
if(process.argv.includes('--show'))console.log(seals);
else assert.deepEqual(seals,JSON.parse(source('tests/blessings57.json')));
assert.deepEqual(CHURCH_IDS.map(id=>PROMISES[id].length),[1,2,2,2,2,2,1],'열두 복');
console.log('The twelve blessings are exactly as each church gives them.');
