// Rebuild the last campaign before the lamp update. The files in classic41
// are unchanged source files from e681ac31300fb59fdcb99dc56cabfbe63a190bcb.
// Read all other modules from the shared tree. Check the historical bundle
// before applying the isolated storage and renderer adapters.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {copyFileSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

const src=fileURLToPath(new URL('../',import.meta.url));
const classic=join(src,'classic41'),dist=src;
const tmp=mkdtempSync(join(src,'.classic-'));
const read=file=>readFileSync(join(tmp,file),'utf8');
const write=(file,value)=>writeFileSync(join(tmp,file),value);
const hash=file=>createHash('sha256').update(read(file)).digest('hex');
const build=()=>execFileSync(process.execPath,['tools/build_web.mjs'],{cwd:tmp,stdio:'inherit'});
const check=process.argv.includes('--check');
function output(file,value){
  if(check)assert.ok(readFileSync(join(dist,file),'utf8')===value,file+' is stale');
  else writeFileSync(join(dist,file),value);
}
function replace(file,original,replacement){
  const s=read(file);
  assert.equal(s.split(original).length,2,'Unexpected source in '+file+' for '+original);
  write(file,s.replace(original,()=>replacement));
}
try{
  mkdirSync(join(tmp,'tools'));
  copyFileSync(join(src,'tools/build_web.mjs'),join(tmp,'tools/build_web.mjs'));
  for(const root of [src,classic])for(const file of readdirSync(root)){
    if(!/\.(js|css|html|webmanifest)$/.test(file)||file==='index.html'||file.startsWith('wao-web.'))continue;
    copyFileSync(join(root,file),join(tmp,file));
  }
  build();
  assert.equal(hash('wao-web.js'),'08e70cfb8fe1cbfadd73f3456b24e215202eeb14f43d234f6873f0d59626c6aa');
  assert.equal(hash('wao-web.css'),'690afc8fa8e52dd3c47aa189747dc3783a2858dc76428b60aaab204faa978751');
  assert.equal(hash('index.html'),'15cc27b35d800ac6964aa2718b65ece2118acc8f0689ef0eef1dc5485bd72dc3');
  for(const file of ['app.js','legacy.js','journey.js']){
    write(file,"import {classicStorage} from './classic-storage.js';\n"+
      read(file).replace(/\b(?:globalThis\.)?localStorage\b/g,'classicStorage'));
  }
  replace('app.js',"import {createRenderer,setFlashTint} from './renderer.js';",
    "import {createRenderer,setFlashTint} from './renderer.js';\nimport {softwareDisplay} from './flow-display.js';");
  replace('app.js',"gl=createRenderer($('gameCanvas'));",
    "const canvas=$('gameCanvas');gl=canvas.getContext('webgl',{antialias:true,alpha:false,powerPreference:'high-performance'})?createRenderer(canvas):softwareDisplay(canvas);");
  replace('app.js','const fieldDetail=!bossShot','const fieldDetail=gl.software||!bossShot');
  replace('app.js','const detail=a.boss||a===hero&&renderLevel<2?undefined:fieldDetail;',
    'const detail=!gl.software&&(a.boss||a===hero&&renderLevel<2)?undefined:fieldDetail;');
  replace('app.js','dt=Math.min(.055,frameTime);',"dt=Math.min(gl?.software&&mode==='world'&&!transition ? .11 : .055,frameTime);");
  replace("renderer.js","class Builder{","export class Builder{");
  const settings="$('panelBody').append(controls,mix,credits);";
  replace('app.js',settings,settings+"\n  if(ret===startTitle)editionLink($('panelBody'),true);");
  write('app.js',"import {editionLink} from './edition-link.js';\n"+read('app.js'));

  // The original source was verified above. Reuse the live edition's
  // name rules and form while preserving classic's starter gift and saves.
  function share(file,start,end){
    const block=(s)=>{
      const a=s.indexOf(start),b=s.indexOf(end,a+start.length);
      assert(a>=0&&b>a,'Missing bounds for '+start);
      return s.slice(a,b);
    };
    replace(file,block(read(file)),block(readFileSync(join(src,file),'utf8')));
  }
  share('app.js','function createPilgrim(done){','function revealName(then)');
  write('app.js',"import {checkName,nameHint} from './pilgrim-name.js';\n"+read('app.js'));
  replace('app.js','if(s.prologueRead&&!s.pilgrim)','if(s.pilgrim?.needsName||s.prologueRead&&!s.pilgrim)');
  replace('app.js',"line('record-name',st.pilgrim?.name", "line('record-name',st.pilgrim?.needsName?'이름 다시 정하기':st.pilgrim?.name");
  share('journey.js','// The pilgrim chooses a name','function grantStarterScripture');
  share('journey.js','export function setPilgrim','// The name others use');
  replace('journey.js','normalizePilgrim(raw.pilgrim)','savedPilgrim(raw.pilgrim)');
  const styles=readFileSync(join(src,'imperial.css'),'utf8');
  write('imperial.css',read('imperial.css')+'\n'+styles.slice(styles.indexOf('#game #panel.creating #panelBody .name-guidance')));

  // Keep the original title art intact.
  replace('index.source.html','<title>We Are Overcomers · 이기는 자</title>','<title>이기는 자 · 41차</title>');
  replace('index.source.html','./manifest.webmanifest','./classic.webmanifest');
  const manifest=JSON.parse(read('manifest.webmanifest'));
  Object.assign(manifest,{name:'이기는 자 · 41차',short_name:'이기는 자 41',start_url:'./classic.html',id:'./classic.html'});
  build();
  const html=read('index.html').replaceAll('./wao-web.','./wao-classic.');
  const assetNames=[...html.matchAll(/href="\.\/([^"]+\.js)\?v=([0-9a-f]{12})"/g)];
  assert.equal(assetNames.length,5);
  for(const [,name,sum] of assetNames){
    if(name==='wao-classic.js')continue;
    const shared=readFileSync(join(dist,name));
    assert.equal(createHash('sha256').update(shared).digest('hex').slice(0,12),sum);
  }
  if(check){
    execFileSync(process.execPath,[join(src,'tests/classic41.mjs'),pathToFileURL(tmp+'/').href],{stdio:'inherit'});
  }
  output('classic.webmanifest',JSON.stringify(manifest,null,2)+'\n');
  output('wao-classic.css',read('wao-web.css'));
  output('wao-classic.js',read('wao-web.js'));
  output('classic.html',html);
  console.log('41 verified against the original script, stylesheet, HTML and four art modules.');
}finally{
  rmSync(tmp,{recursive:true,force:true});
}
