// Every stall, bench and altar answers from any side a pilgrim can stand on.
// A service keeps its point for signs and routes; for touch it also has the
// solid body it belongs to, found from the same obstacles that stop the feet.
export const armReach=1.40;
const sided=new Set(['villageRest','villageSupply','villageProvision','talentShop','prophecyBook','journal','mailbox','lifeTree','ladder',
  'shop','workshop','rest','waterworks','event','lore','resident','orchard','echoHall']);
const bodies=new WeakMap();
const gap=(p,q)=>q.r!==undefined?Math.max(0,Math.hypot(p.x-q.x,p.z-q.z)-q.r):
  Math.hypot(Math.max(0,Math.abs(p.x-q.x)-q.w/2),Math.max(0,Math.abs(p.z-q.z)-q.d/2));
// Pots, posts and house walls beside a stall are not the stall.
const furniture=q=>q.r!==undefined?q.r>=.30&&q.r<=2.6:q.w<=5.2&&q.d<=5.2&&Math.min(q.w,q.d)>=.5&&q.w*q.d>=.6;
export function bodyOf(world,o){
  if(!sided.has(o?.type)||o.type==='resident'&&!['forge','training'].includes(o.service))return null;
  if(!bodies.has(world))bodies.set(world,new Map());
  const known=bodies.get(world);
  if(!known.has(o)){
    // Signs stand straight in front of what they name, so prefer that line.
    let best=null,least=Infinity;
    for(const q of world.obstacles||[])if(furniture(q)){
      const d=gap(o,q),score=d+1.2*Math.abs(o.x-q.x)+(q.r<.42?.9:0);
      if(d<1.6&&score<least){least=score;best=q}
    }
    known.set(o,best);
  }
  return known.get(o);
}
// Comparable to a plain distance: 1.40 is still an arm's reach.
export function reachDistance(world,actor,o){
  const straight=Math.hypot(actor.x-o.x,actor.z-o.z),body=bodyOf(world,o);
  return body?Math.min(straight,gap(actor,body)+.55):straight;
}
