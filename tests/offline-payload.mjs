// node tests/offline-payload.mjs — build in a temporary directory and run the shipped loader.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {runInNewContext} from 'node:vm';

const dir=mkdtempSync(join(tmpdir(),'wao-offline-'));
try{
  execFileSync('python3',['-B','-c',`
from pathlib import Path
import hashlib, json, sys
from tools import build_offline as game

folder = Path(sys.argv[1])
game.OUTPUT = folder / "trial.html"
# Include every 13-bit value, every possible end padding and script delimiters.
words = b"".join(sum((i+j) << (j*13) for j in range(8)).to_bytes(13, "little")
                 for i in range(0, 8192, 8))
samples = [words, b"</script><!--", bytes(range(256))] + [bytes([255])*n for n in range(14)]
info = {"vectors": [(s.hex(), game.encode_pairs(s)) for s in samples]}
pack, encode = game.packed_page, game.encode_pairs

def digest_html(html):
    info["html"] = hashlib.sha256(html).hexdigest()
    return pack(html)

def digest_gzip(data):
    info["gzip"] = hashlib.sha256(data).hexdigest()
    return encode(data)

game.packed_page, game.encode_pairs = digest_html, digest_gzip
game.build()
(folder / "expected.json").write_text(json.dumps(info))
`,dir],{cwd:new URL('../',import.meta.url)});
  const expected=JSON.parse(readFileSync(join(dir,'expected.json'),'utf8'));
  const page=readFileSync(join(dir,'trial.html'),'utf8');
  const length=Buffer.byteLength(page);
  assert.ok(length<=16*1024*1024,'Offline file exceeds 16 MiB');
  const [,size,textContent]=page.match(/id="wao-package" data-size="(\d+)">([^<]*)<\/script>/);
  const [,loader]=page.match(/<script>([\s\S]*?)<\/script>/);
  const steps=[],status={},payload={textContent,dataset:{size},remove:()=>steps.push('remove')};
  const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
  let html;
  const document={
    getElementById:id=>id==='wao-package'?payload:status,
    open:()=>steps.push('open'),
    write:value=>{html=value;steps.push('write');},
    close:()=>steps.push('close')
  };
  const sandbox={document,Response,DecompressionStream,Blob};
  await runInNewContext(loader,sandbox);
  assert.deepEqual(steps,['remove','open','write','close'],status.textContent);
  assert.equal(hash(html),expected.html);
  assert.ok(html.includes('<script type="module">import "wao/app.js";</script>'));
  const {unpackWAO}=sandbox;
  assert.equal(hash(unpackWAO(textContent,+size)),expected.gzip);
  for(const [hex,text] of expected.vectors){
    assert.doesNotMatch(text,/[<\s]/);
    assert.equal(Buffer.from(unpackWAO(text,hex.length/2)).toString('hex'),hex);
  }
  assert.throws(()=>unpackWAO('!',1),/length/);
  assert.throws(()=>unpackWAO('~~',1),/data/);
  console.log(`Offline boot passed: ${length} bytes, ${16*1024*1024-length} bytes free. Gzip and HTML SHA-256 verified.`);
}finally{
  rmSync(dir,{recursive:true,force:true});
}
