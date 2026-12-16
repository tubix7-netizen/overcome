// A secret belongs to exactly one weapon. Its two branches are derived from
// the equipped awakenings, never a second set of ranks to keep in a save.
import {bladeSecrets,bladeRuntime} from './blade-secrets.js';
import {arcaneSecrets,arcaneRuntime} from './arcane-secrets.js';
import {bowSecrets,bowRuntime} from './bow-secrets.js';
import {heldAugments} from './augments.js';

const schools={...bladeSecrets,...arcaneSecrets,...bowSecrets};
export const secretChoices=weapon=>Object.hasOwn(schools,weapon)?schools[weapon]:[];
export const currentSecret=run=>secretChoices(run?.weapon).find(item=>item.id===run.secret);
export const secretElements=run=>new Set(heldAugments(run).map(card=>card.element));
export function selectSecret(run,id){
  if(!secretChoices(run.weapon).some(item=>item.id===id))return false;
  run.secret=id;
  delete run.awaitingSecret;
  return true;
}
export function missingElements(run){
  const secret=currentSecret(run);
  if(!secret)return [];
  const held=secretElements(run);
  return secret.nodes.map(([element])=>element).filter(key=>!held.has(key));
}

// Each fight owns transient stacks, timers and visual entities. Changing
// schools in a quiet room must not leave the previous school's traps armed.
export function createSecretEngine(ctx){
  const {api,hero,now}=ctx;
  let runtime,active,training,elements,generation=0;
  const tracked=new Set();
  function sync(){
    const selected=hero.mounted?undefined:hero.secret;
    if(active!==selected||training!==hero.artTraining){
      training=hero.artTraining;
      elements=secretElements(hero);
    }
    if(active===selected)return;
    for(const view of tracked)ctx.drop(view);
    tracked.clear();active=selected;
    const version=++generation;
    const secret=active&&currentSecret(hero);
    if(!secret){runtime=null;return}
    const factory=hero.weapon==='bow'?bowRuntime:['scales','wand'].includes(hero.weapon)?arcaneRuntime:bladeRuntime;
    const id=active;
    runtime=factory({
      ...ctx,id,has:element=>elements.has(element),
      notify:(text,seconds=2)=>api.noteTechnique(text,seconds,secret),
      visual(kind,props){
        const view=ctx.visual(kind,props);
        tracked.add(view);
        return view;
      },
      drop(view){tracked.delete(view);ctx.drop(view)},
      spawn(entity){
        return ctx.spawn({step(dt){return generation===version&&!hero.mounted&&hero.secret===id&&hero.hp>0&&entity.step(dt)}});
      },
      strike(e,power,angle,push=0,{tint=secret.color,element=null,impact='force',stun=0,tick=false,arrowLine=false}={}){
        if(!(e?.hp>0&&power>0&&hero.hp>0)||!Number.isFinite(power))return false;
        const hp=()=>e.hp-(e.heldDamage||0);
        const before=hp();
        api.damageEnemy(e,power,angle,push,false,'skill',false,{
          aug:true,kit:'secret',secret:id,color:tint,element,impactStyle:impact,kitTick:tick,arrowLine
        });
        const hit=hp()<before;
        if(hit&&stun>0&&e.hp>0&&!e.boss)e.kitStunUntil=Math.max(e.kitStunUntil||0,now()+stun);
        return hit;
      }
    });
  }
  return {
    step(dt){sync();if(!hero.mounted)runtime?.step?.(dt)},
    onDash(angle){sync();if(!hero.mounted)runtime?.onDash?.(angle)},
    onCast(slot,amount,from,technique){sync();if(!hero.mounted)runtime?.onCast?.(slot,amount,from,technique)},
    onStrike(data){sync();if(!hero.mounted)runtime?.onStrike?.(data)},
    onHit(e,kind,maneuver,points){
      if(hero.mounted||maneuver?.aug)return;
      sync();runtime?.onHit?.(e,kind,maneuver,points);
    }
  };
}
