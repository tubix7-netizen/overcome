import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {dangerStage,showFractures} from '../vitals-glass.js';

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const template=read('index.source.html');
assert.ok(template.indexOf('href="vitals-glass.css"')>template.indexOf('href="style.css"'));
const css=read('vitals-glass.css');
assert.ok(css.includes('linear-gradient(90deg')&&css.includes('linear-gradient(0deg'));
assert.doesNotMatch(css,/backdrop-filter|animation:|pointer-events:\s*auto/);

const values={};
let mounted=0;
const layer={hidden:true,style:{setProperty(key,value){values[key]=+value}},
  set innerHTML(html){
    mounted++;
    const children=[...html.matchAll(/<g [^>]*>([^]*?)<\/g>/g)].map(([,content])=>({
      style:{},chips:[...content.matchAll(/<circle cx="(\d+)" cy="(\d+)" r="(\d+)"/g)]
    }));
    // Added glow around broken edges obeys the same clear middle as the
    // individual fracture paths checked by hurt50.
    for(const {chips} of children)for(const [,cx,cy,r] of chips){
      const x=+cx,y=+cy,radius=+r;
      assert.ok(x+radius<320||x-radius>1280||y+radius<170||y-radius>740);
    }
    this.firstElementChild={style:{},dataset:{},children};
  }};
const hero={hp:100,maxHp:100},label={hidden:true};
const env={mode:'world',hero,document:{hidden:false},reducedMotion:{matches:true},
  damageFlash:0,heartbeatAge:Infinity,sound(){},dangerStage,showFractures,
  $:id=>id==='vitalsFx'?layer:label};
const callback=read('app.js').match(/^function updateDamageFeedback\(dt\)\{[^]*?^\}/m)[0];
const update=runInNewContext(callback+'\nupdateDamageFeedback',env);
function sample(hp){
  hero.hp=hp;
  update(1/60);
  const chips=layer.firstElementChild?.children.reduce((n,g)=>n+(g.style.display==='none'?0:g.chips.length),0)||0;
  assert.equal(chips,hp>30||hp<=0?0:hp>20?3:hp>10?6:10);
  return values['--danger-opacity']||0;
}
let last=0;
for(let hp=31;hp>0;hp--){
  const opacity=sample(hp);
  if(hp<=30)assert.ok(opacity>last&&opacity>=.4&&opacity<1);
  last=opacity;
}
for(let hp=1;hp<=31;hp++){
  const opacity=sample(hp);
  assert.ok(opacity<=last);
  last=opacity;
}
assert.equal(last,0);
env.reducedMotion.matches=false;
for(const hp of [20,10,1,.001]){
  env.heartbeatAge=Infinity;
  const peak=sample(hp);
  for(let i=0;i<120;i++){
    const opacity=sample(hp);
    assert.ok(opacity<=peak&&peak<=1);
  }
}
assert.equal(sample(0),0);
assert.equal(mounted,1);
console.log('Red vignette, 3/6/10 edge chips, healing, safe center and heartbeat opacity passed.');
