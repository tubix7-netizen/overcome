// node tests/startup.mjs
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {warmInitialPortraits,warmArrivalPortraits} from '../portrait.js';

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const html=read('index.html');
const sources=read('index.source.html');
const scripts=[...html.matchAll(/rel="modulepreload" href="([^"]+)"/g)].map(m=>m[1]);
const styles=[...html.matchAll(/rel="stylesheet" href="([^"]+)"/g)].map(m=>m[1]);
assert.equal(styles.length,1);
assert.ok(scripts.length<=5);
assert.equal(new Set(scripts).size,scripts.length);
assert.equal(html.match(/type="module" src="([^"]+)"/)[1],scripts[0]);
for(const url of [...scripts,...styles]){
  const [name,hash]=url.split('?v=');
  assert.equal(createHash('sha256').update(read(name)).digest('hex').slice(0,12),hash);
}
const js=read(scripts[0]);
const loaded=new Set([...js.matchAll(/\bfrom\s*["'](\.\/[^"']+)["']/g)].map(m=>m[1]));
assert.deepEqual(loaded,new Set(scripts.slice(1)));
const cssFiles=[...sources.matchAll(/rel="stylesheet" href="([^"]+)"/g)].map(m=>m[1]);
assert.equal(read(styles[0]),cssFiles.map(read).join('\n'));

// Look up the actual image paths in the shipped templates. Do not decode the
// unrelated speaker, costume and boss images when visiting the title.
const requests=[];
globalThis.Image=class{
  set src(url){requests.push(new URL(url).pathname.split('/').pop())}
  naturalWidth=400;
  complete=true;
};
globalThis.document={
  baseURI:'https://example.org/overcome/',
  getElementById(id){
    const body=html.split('<template id="'+id+'">')[1].split('</template>')[0];
    return {content:{querySelector(selector){
      const [positive,negative]=selector.split(':not');
      const fields=str=>[...str.matchAll(/\[([^\]]+)\]/g)].map(m=>m[1]);
      const row=body.split('\n').find(line=>fields(positive).every(k=>line.includes(k))
        &&!fields(negative||'').some(k=>line.includes(k)));
      if(row)return {getAttribute:name=>row.match(new RegExp(name+'="([^"]+)"'))?.[1]};
    }}};
  }
};
warmInitialPortraits();
warmInitialPortraits();
assert.deepEqual(requests,['pilgrim-brother-cutout.webp','pilgrim-sister-cutout.webp']);
warmArrivalPortraits('female');
assert.deepEqual(requests.slice(2),['dialogue-ezra.webp','dialogue-sister.webp','pilgrim-sister-resolved.webp']);
console.log('Startup passed: versioned modules, CSS cascade, two cached portraits and first dialogue.');
