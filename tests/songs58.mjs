// node tests/songs58.mjs
// 새 노래: a song the pilgrim writes always sings, never runs away with the fight,
// and the road always answers it. 세팅: a saved build comes back whole.
import assert from 'node:assert/strict';
import * as S from '../songs.js';
import {createFight} from '../fight.js';
import {makeWorld} from '../world.js';
import {newGame,normalizeState,setPilgrim} from '../journey.js';
import {claimFieldGear,equipItem,ensureGear,rollFieldGear,sweepPlan,wornItems} from '../equipment.js';
import {currentFit,fitCount,fitStates,normalizeFits,saveFit,wearFit} from '../fits.js';

const seeded=n=>()=>(n=(n*16807)%2147483647)/2147483647;
const fresh=(churches=[])=>{const s={run:{clearedChurches:churches}};S.normalizeSongs(s);return s};
const book=(xp=0)=>{const s=fresh([1,2,3]);for(const p of S.songPieces)s.songs.have[p.id]=1;s.songs.list.forEach(o=>o.xp=xp);return s};

{ // Forty-two pieces: every one can be told apart, read and drawn.
  assert.deepEqual(['when','hue','form','add'].map(k=>S.piecesOf(k).length),[12,6,12,12]);
  assert.equal(new Set(S.songPieces.map(p=>p.id)).size,42);assert.equal(new Set(S.songPieces.map(p=>p.name)).size,42);
  for(const p of S.songPieces){assert(p.icon&&S.pieceWords(p.id,1).length>4,p.id);for(let r=1;r<=S.maxSungRank;r++)assert(!/undefined|NaN/.test(S.pieceWords(p.id,r)),p.id+r)}
}
{ // The first song is ready from the first step; later voices open with churches.
  const s=fresh();assert(S.songReady(s.songs.list[0]));assert.equal(s.songs.opened,1);assert.equal(S.songVoice(s).filter(Boolean).length,1);
  assert.equal(fresh([1]).songs.opened,2);assert.equal(fresh([1,2,3]).songs.opened,3);
  assert.equal(S.setPiece(s,1,0,'strike'),false,'a closed voice cannot be written');
  assert.equal(S.setPiece(s,0,0,'crit'),false,'an unfound piece cannot be sung');
  assert.equal(S.setPiece(s,0,0,'light'),false,'a hue is not a moment');
}
{ // One moment and one melody belong to one song; taking them trades.
  const s=book(),[a,b]=s.songs.list;
  for(const [i,id] of ['evade','frost','ring'].entries())assert(S.setPiece(s,1,i,id));
  assert(S.setPiece(s,1,0,'strike'));assert.deepEqual([a.when,b.when],['evade','strike']);
  assert(S.setPiece(s,1,2,'lance'));assert.deepEqual([a.form,b.form],['ring','lance']);
  assert.equal(S.setPiece(s,0,4,'wide'),false,'the second harmony waits for 화음');
  a.xp=S.songStages[1].at;assert(S.setPiece(s,0,4,'wide'));assert(S.setPiece(s,0,3,'wide'));assert.deepEqual(a.add,['wide','more'],'harmonies trade places');
}
{ // Damaged records come back as something singable, and twice is the same as once.
  for(const bad of [null,7,[],{have:{lance:-3,nope:9,ring:1e9},list:'x',opened:99},{list:[{when:'strike'},{when:'strike',form:'lance',add:['wide','wide'],xp:NaN}],have:{wide:2}}]){
    const s={run:{clearedChurches:[]},songs:bad};S.normalizeSongs(s);const once=JSON.parse(JSON.stringify(s.songs));S.normalizeSongs(s);
    assert.deepEqual(s.songs,once);assert.equal(s.songs.list.length,S.songVoices);assert(s.songs.opened<=3);assert(!s.songs.have.nope&&!(s.songs.have.ring>7));
  }
}
{ // Pieces: a room gives once, the book fills, and then gives gold dust instead.
  const s=fresh(),random=seeded(77),room={kind:'boss'};
  assert(S.roomPiece(s,room,random));assert.equal(S.roomPiece(s,room,random),null);assert.equal(S.roomPiece(s,{kind:'normal'},random),null);
  let n=0;while(Object.values(s.songs.have).filter(Boolean).length<42&&n<400){S.gainPiece(s,random);n++}
  assert(n>40&&n<200,'the whole book in '+n+' pieces');
  for(let i=0;i<600&&!S.gainPiece(s,random).dust;i++);assert(S.songPieces.every(p=>s.songs.have[p.id]===7));assert(s.run.goldDust>0);
}
{ // Growth: stages open in order and are told once.
  const s=book();assert.deepEqual(S.ripenSongs(s,[S.songStages[1].at-1,0,0]),[]);assert.deepEqual(S.ripenSongs(s,[1,0,0]),[{index:0,stage:1}]);
  assert.deepEqual(S.ripenSongs(s,[600,0,0]),[{index:0,stage:3}]);
  const glory=xp=>{const t=book(xp);for(const [i,w] of ['strike','crit','fell'].entries())Object.assign(t.songs.list[i],{when:w,hue:'fire',form:['lance','ring','star'][i]});return S.songGlory(t).level};
  assert.deepEqual(S.songStages.map(g=>glory(g.at)),[0,2,3,4],'glory only grows');
}
{ // Gear attunement is fixed by the piece itself and only lifts what is known.
  const g={id:'gear-9',slot:'belt',rar:'legend',base:'sash',family:'scout'},a=S.attunement(g);
  assert.deepEqual(a,S.attunement({...g}));assert.equal(a.length,2);assert.deepEqual(S.attunement({...g,rar:'rare'}),[]);
  const s=fresh();assert.equal(S.sungRank(s,'chain',{chain:9}),0);assert.equal(S.sungRank(s,'lance',{lance:9}),S.maxSungRank);
}
{ // The road answers. A song never makes foes weaker, a stronger one never makes them easier.
  const none=S.songAnswer([null,null,null]);assert.deepEqual(none,{life:1,damage:1});assert.deepEqual(S.songAnswer(undefined,true),{life:1,damage:1});
  let last=0;for(const {at:xp} of S.songStages){
    const s=book(xp);Object.assign(s.songs.list[1],{when:'crit',hue:'fire',form:'star'});Object.assign(s.songs.list[2],{when:'fell',hue:'storm',form:'ring'});
    const m=S.songMight(S.songVoice(s));assert(m>last&&m<3);last=m;
    for(const lord of [false,true]){const a=S.songAnswer(S.songVoice(s),lord);assert(a.life>1&&a.damage>1&&a.life<2.5&&a.damage<2.3)}
  }
  const foe=songs=>{const hero={role:'hero',x:0,z:0,angle:0,phase:0,hp:100,maxHp:100,maxMana:100,mana:100,weapon:'sword',artUnlocks:{first:true,second:true},attackBonus:0,songs};
    const room=makeWorld({kind:'normal',id:3,church:'ephesus',wrath:false,neighbors:[],layoutSeed:5}),f=createFight({hero:Object.assign(hero,room.spawn),kind:'normal',rank:0,room,church:'ephesus',region:'ephesus'});for(let i=0;i<120&&f.actors.length<2;i++)f.update(1/60);return f.actors.find(a=>a!==hero)};
  const plain=foe([]),sung=foe(S.songVoice(book(600)));assert.equal(plain.role,sung.role);assert(sung.maxHp>plain.maxHp&&sung.damage>plain.damage);
}
{ // Every melody, hue, harmony and moment in a real fight: it sings, it stays bounded, it stops.
  const base={role:'hero',x:0,z:0,angle:0,phase:0,hp:5000,maxHp:5000,maxMana:100,mana:100,weapon:'sword',artUnlocks:{first:true,second:true},attackBonus:10,damageMultiplier:1.2};
  const sing=(song,xp=0,secs=8)=>{
    const s=book(xp);Object.assign(s.songs.list[0],song);
    const hero={...base,songs:S.songVoice(s)},f=createFight({hero,kind:'normal',training:true,room:{canWalk:()=>true,practiceDrill:true}});
    for(let i=0;i<30;i++)f.update(1/60);
    for(const [i,e] of f.actors.filter(a=>a!==hero).entries())Object.assign(e,{hp:1e7,maxHp:1e7,x:i*1.2,z:1.3+i*.5,kitStunUntil:1e9});
    const stand=f.actors.filter(a=>a!==hero);let most=0;for(let k=0;k<secs*60;k++){hero.x=hero.z=hero.angle=0;hero.mana=100;for(const [i,e] of stand.entries()){e.x=i*1.2;e.z=1.3+i*.5}if(k%22===0)f.attackDown();if(k%22===8)f.attackUp();if(k%200===10)f.useSkill(0);f.update(1/60);most=Math.max(most,f.songs.fx.length);
      for(const v of f.songs.fx)assert(Number.isFinite(v.x??0)&&Number.isFinite(v.z??0)&&v.until-v.from<8)}
    assert(most<=90);assert(Number.isFinite(f.songs.earned[0]));
    // One contact is counted once a verse: ripening cannot be farmed by a single cast.
    assert(f.songs.earned[0]<=f.songs.states[0].casts*8+8);
    return f.songs.states[0].casts;
  };
  for(const p of S.piecesOf('form'))assert(sing({when:'beat',hue:'light',form:p.id,add:[null,null]})>=1,p.id);
  for(const p of S.piecesOf('hue'))assert(sing({when:'beat',hue:p.id,form:'lance',add:['swift',null]},0,5)>=1,p.id);
  for(const p of S.piecesOf('add'))assert(sing({when:'beat',hue:'fire',form:'ring',add:[p.id,null]},0,6)>=1,p.id);
  assert(sing({when:'strike',hue:'storm',form:'star',add:['more','again']},600,12)>2,'a full chorus');
}
{ // 세팅: gear, songs and all, put on again exactly; nothing lost, nothing invented.
  const s=newGame();setPilgrim(s,{name:'시험',gender:'female'});const run=ensureGear(s);
  const random=seeded(5);for(const slot of ['helm','belt','boots','belt'])assert(claimFieldGear(s,rollFieldGear(s,random,{quality:'common',slot})));
  const belts=run.inventory.filter(i=>i.slot==='belt');assert(belts.length>=2);
  equipItem(s,belts[0].id);assert.deepEqual(fitStates(s).map(f=>f.saved),[false,false,false]);
  assert(saveFit(s,0));assert(fitStates(s)[0].worn);assert.equal(saveFit(s,fitCount),false);assert.equal(wearFit(s,2),null);
  const one=currentFit(s);equipItem(s,belts[1].id);S.setPiece(s,0,3,null);assert(!fitStates(s)[0].worn);saveFit(s,1);const two=currentFit(s);
  assert(!sweepPlan(s).ids.includes(belts[0].id),'saved gear is not swept');
  assert.equal(wearFit(s,0).missing,0);assert.deepEqual(currentFit(s),one);wearFit(s,1);assert.deepEqual(currentFit(s),two);
  const back=normalizeState(JSON.parse(JSON.stringify(s)));assert.deepEqual(back.run.fits,JSON.parse(JSON.stringify(normalizeFits(s.run.fits))));
  run.inventory=run.inventory.filter(i=>i.id!==belts[0].id);const done=wearFit(s,0);assert.equal(done.missing,1);assert.equal(wornItems(run)[0].id,belts[1].id,'what is worn stays when a piece is gone');
  assert.deepEqual(normalizeFits([{gear:7},'x',{gear:{helm:{}}}]).map(Boolean),[false,false,true]);
}
console.log('songs58: ok');
