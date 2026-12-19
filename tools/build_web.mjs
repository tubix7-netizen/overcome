// Build from the same template and modules used by build_offline.py.
// Keep the four largest art files independently cacheable across code changes.
import {build} from 'esbuild';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {basename,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const read=name=>readFileSync(resolve(root,name),'utf8');
const version=(name,data)=>'./'+name+'?v='+createHash('sha256').update(data).digest('hex').slice(0,12);
const check=process.argv.includes('--check');
function output(name,data){
  if(check){
    if(read(name)!==data)throw Error(name+' is stale. Run npm run build:web.');
  }else writeFileSync(resolve(root,name),data);
  return version(name,data);
}
const template=read('index.source.html');
const tag=/<link rel="stylesheet" href="([\w-]+\.css)">\s*/g;
const styles=[...template.matchAll(tag)].map(match=>match[1]);
if(!styles.length||!template.includes('src="./app.js"'))throw Error('Missing source entry');
const art=new Set();
const result=await build({
  absWorkingDir:root,entryPoints:['app.js'],bundle:true,write:false,metafile:true,
  format:'esm',target:'es2022',minify:true,charset:'utf8',legalComments:'inline',
  plugins:[{name:'wao-local-files',setup(api){
    // Old source revisions used query strings. Resolve every file once.
    api.onResolve({filter:/\.js\?/},({path,resolveDir})=>({path:resolve(resolveDir,path.split('?')[0])}));
    api.onResolve({filter:/^\.\/(visual-meshes|wao-character-paint-\d+)\.js$/},({path})=>{
      const url=version(basename(path),read(path));
      art.add(url);
      return {path:url,external:true};
    });
  }}]
});
const js=output('wao-web.js',result.outputFiles[0].text);
// Retain cascade order, CSS custom properties and the exact quoted atlas URLs.
const css=output('wao-web.css',styles.map(name=>read(name)).join('\n'));
const links=['<link rel="stylesheet" href="'+css+'">',
  ...[js,...[...art].sort()].map(url=>'<link rel="modulepreload" href="'+url+'">')];
let first=true;
const html=template.replace(tag,()=>{
  if(!first)return '';
  first=false;
  return links.join('\n')+'\n';
}).replace('src="./app.js"','src="'+js+'"');
output('index.html',html);
if(template.includes('class="edition-stamp"'))output('play.html',html);
console.log('Web:',Object.keys(result.metafile.inputs).length+art.size,'modules,',styles.length,
  'stylesheets →',2+art.size,'requests.');
