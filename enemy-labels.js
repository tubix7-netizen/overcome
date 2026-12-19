// Hold one baseline above each model through a hit. Named hounds and
// lanterns reuse low rigs even when the encounter promotes them to bosses.
export function enemyBarHeight(actor){
  const form=actor.visualRole||actor.role,scale=actor.modelScale||1;
  if(form==='shade')return 1.26*scale;
  if(form==='wisp')return actor.role==='wisp'?.86:1.62*scale;
  if(actor.boss&&form==='warden')return 2.12*scale;
  if(actor.midBoss)return 2.53*scale;
  return actor.boss?3.47*scale:2.53;
}
