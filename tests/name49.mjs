import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {newGame,normalizeState,setPilgrim,cleanPilgrimName} from '../journey.js';
import {checkName} from '../pilgrim-name.js';
import {writeProphecy,restoreProphecy} from '../prophecy.js';

for(const name of ['빛','서진','은혜가득한빛','Z','John','Faithful']){
  assert.equal(cleanPilgrimName(name.normalize('NFD')),name);
  assert.equal(checkName(name).error,'');
}
const initial=newGame(),before=structuredClone(initial);
for(const name of ['',undefined,null,{},15,'1','예은1','a2',' a','A ','A B','\n빛','빛\n','가호','가a','Hello한',
  '가나다라마바사','Abcdefghi','㉮','Ａ','K','é','ㄱ','ㅣ','ᄀ','ᅟ','문🏠','j.e','<hi>','j_','은-진','은\u200b진',
  '시발','씨씨발','병신','개새끼','FuCk','shiiiit','bitch','cccc','하하하하']){
  assert.ok(checkName(name).error,String(name));
  assert.equal(cleanPilgrimName(name),'');
  assert.equal(setPilgrim(initial,{gender:'female',name}),false);
}
assert.deepEqual(initial,before);
assert.ok(setPilgrim(initial,{gender:'female',name:'은혜'}));
assert.equal(normalizeState(initial).pilgrim.name,'은혜');
initial.pilgrim.written=true;
initial.pilgrim.name='옛이름123';
initial.run.hp=41;
initial.talents=93;
const entry=writeProphecy(initial,'옛 기록');
assert.ok(entry);
const loaded=normalizeState(initial);
assert.equal(loaded.pilgrim.needsName,true);
const prior=structuredClone(loaded);
assert.equal(setPilgrim(loaded,{gender:'male',name:'!'}),false);
assert.deepEqual(loaded,prior);
assert.ok(setPilgrim(loaded,{gender:'male',name:'서진'}));
assert.deepEqual(loaded.run,prior.run);
assert.equal(loaded.talents,93);
assert.deepEqual(loaded.pilgrim,{gender:'female',name:'서진',written:true});
assert.ok(restoreProphecy(loaded,entry.id));
assert.deepEqual(loaded.pilgrim,{gender:'female',name:'서진',written:true});
assert.equal(loaded.run.hp,41);
assert.equal(loaded.talents,93);
const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');
assert.ok(read('index.html')===read('play.html'));
assert.ok(read('play.html').includes('class="edition-stamp"'));
assert.equal(JSON.parse(read('manifest.webmanifest')).start_url,'./play.html?v=58');
console.log('Name rules, old saves, prophecy recovery and both entry pages passed.');
