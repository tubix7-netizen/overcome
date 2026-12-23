// 이삭줍기 (룻 2장): every foe that falls leaves a few ears of grain behind.
// Enough of them make a sheaf, and a sheaf always holds something worth
// stooping for. The count follows the pilgrim from room to room.
export const sheafSize=22;
export const gleaningLore={name:'곡식 단',ref:'룻 2:15',verse:'그로 곡식 단 사이에서 줍게 하고 책망하지 말며'};
const worth={normal:1,elite:6,mid:8,boss:10};
const count=(n,max)=>Number.isSafeInteger(n)?Math.min(max,Math.max(0,n)):0;
export function normalizeGleaning(run){
  const saved=run.glean&&typeof run.glean==='object'&&!Array.isArray(run.glean)?run.glean:{};
  run.glean={ears:count(saved.ears,sheafSize-1),total:count(saved.total,1e6)};
  if(run.map&&run.map.sheaves!==undefined)run.map.sheaves=count(run.map.sheaves,999);
  return run.glean;
}
export const earsFrom=(enemy,kind)=>enemy.role==='publican'?6:enemy.boss||enemy.midBoss||enemy.title||enemy.elite?worth[kind]||worth.elite:worth.normal;
export const gleaned=run=>({ears:run.glean?.ears||0,size:sheafSize,sheaves:run.map?.sheaves||0});
// Returns the number of the sheaf this foe completed, or 0.
// Every fifth foe in one unbroken chain leaves a full handful.
export const chainEars=chain=>chain>0&&chain%5===0?2:0;
export function gleanFoe(run,enemy,kind,chain=0,quick=0){
  const store=run.glean||normalizeGleaning(run);
  const ears=earsFrom(enemy,kind)+chainEars(chain);
  // Practised hands gather a little more; keep the fraction for the next foe.
  const more=ears*Math.min(.6,Math.max(0,quick))+(store.rest||0),whole=Math.floor(more+1e-9);
  store.rest=quick?more-whole:0;store.ears+=ears+whole;
  if(store.ears<sheafSize)return 0;
  store.ears-=sheafSize;store.total++;
  if(!run.map)return store.total;
  return run.map.sheaves=(run.map.sheaves||0)+1;
}
// In one church every third sheaf is richer and every sixth is heroic, so a
// pilgrim who clears the side rooms always walks toward something.
export const sheafGrade=n=>n%6===0?'epic':n%3===0?'rare':'';
export const nextRichSheaf=sheaves=>{const n=sheaves+1,at=Math.ceil(n/3)*3;return {in:at-sheaves,grade:sheafGrade(at)}};
