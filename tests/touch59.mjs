// node tests/touch59.mjs
// Writing and choosing happen inside the game: no native list, and a real two-set Hangul keyboard.
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {peelJamo,typeJamo,unfinished} from '../hangul.js';
const write=keys=>[...keys].reduce(typeJamo,'');
for(const [keys,text] of [['ㅇㅣㄱㅣㄴㅡㄴㅈㅏ','이기는자'],['ㄷㅏㅇㅟㅅ','다윗'],['ㅇㅔㅅㅡㄷㅓ','에스더'],['ㄱㅗㅏㄴ','관'],['ㄷㅏㄹㄱ','닭'],['ㄷㅏㄹㄱㅏ','달가'],
  ['ㄱㅏㄱㅏ','가가'],['ㅂㅏㄲㅡ','바끄'],['ㅇㅣㅆㅓ','이써'],['ㅇㅓㅂㅅㅇㅓ','없어'],['ㅇㅡㅣㅈㅏ','의자'],['ㄲㅗㅊ','꽃'],['ㄱㅏㄸㅏ','가따'],['ㅎㅏㅣ','하ㅣ'],['ㅋㅋ','ㅋㅋ']])
  assert.equal(write(keys),text);
assert.equal(typeJamo('다윗',"ㅅ"),'다윗ㅅ');
let t=write('ㄷㅏㄹㄱ');const steps=[];while(t){t=peelJamo(t);steps.push(t)}
assert.deepEqual(steps,['달','다','ㄷ','']);
assert.equal(peelJamo('관'),'과');assert.equal(peelJamo('과'),'고');
assert.ok(unfinished('다ㅇ')&&!unfinished('다윗'));
// Every syllable can be typed from its own keys.
const root=new URL('../',import.meta.url);
for(const file of readdirSync(root)){
  if(!file.endsWith('.js')||/^wao-/.test(file))continue;
  const code=readFileSync(new URL(file,root),'utf8');
  assert.doesNotMatch(code,/\(['"]select['"]|<select|\b(?:prompt|confirm)\(/,file+' opens a phone control');
  assert.doesNotMatch(code,/type\s*[=:]\s*['"](?:date|time|color|number|email|tel|file)['"]/,file+' opens a phone control');
}
const app=readFileSync(new URL('app.js',root),'utf8');
assert.match(app,/installTouchInput\(game,/);
console.log('Hangul composes and unmakes letter by letter; no native lists or dialogs remain.');
