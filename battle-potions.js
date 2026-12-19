import {maxMana} from './combat-builds.js';
import {potions} from './potions.js';

// Resolve a single use, sharing the field flask timer with the wine ward.
// A guard and a cooldown are distinct: no other draught grants wine's DR.
export function applyBattlePotion(id,{hero,time,enemies,shots,skillReady,ring,freeLine,noteTechnique,protect,addDash}){
  const flask=Object.hasOwn(potions,id)&&potions[id];
  if(!flask?.tactical)return false;
  const {radius,color}=flask;
  const inRange=p=>Math.hypot(p.x-hero.x,p.z-hero.z)<=radius&&freeLine(hero,p);
  const refill=amount=>{hero.mana=Math.min(maxMana(hero),hero.mana+amount)};
  let count=0,label;
  switch(id){
    case 'dew':
      refill(Math.ceil(maxMana(hero)*.35));
      for(let i=0;i<skillReady.length;i++)if(skillReady[i]>time)skillReady[i]=Math.max(time,skillReady[i]-1.4);
      label='마나 회복 · 재사용 대기 단축';
      break;
    case 'stride':
      addDash();
      hero.chill=0;
      protect(.8);
      label='냉각 해제 · 대시 보충';
      break;
    case 'frost':
      for(const e of enemies){
        if(e.hp<=0||e.ally||!inRange(e))continue;
        e.chill=Math.max(e.chill||0,3);
        if(!e.boss&&!e.midBoss)e.kitRootUntil=Math.max(e.kitRootUntil||0,time+1.4);
        count++;
      }
      label='냉각 '+count+' · 불이나 번개로 연계';
      break;
    case 'ember':
      for(const e of enemies){
        if(e.hp<=0||e.boss||e.midBoss||e.ally||!inRange(e))continue;
        e.scorchedUntil=Math.max(e.scorchedUntil||0,time+4);
        e.scorchPower=Math.max(e.scorchPower||0,16+.45*(hero.attackBonus||0));
        ring(e,.6,color,.35,'hero');
        count++;
      }
      label='화염 표식 '+count+' · 처치하면 폭발';
      break;
    case 'gale':
      for(let i=shots.length-1;i>=0;i--){
        const p=shots[i];
        // The scripted return shot is a required boss response, never erase it.
        if(p.side!=='enemy'||p.cast?.beat?.counterOnly||!inRange(p))continue;
        shots.splice(i,1);count++;
      }
      refill(Math.min(20,count*4));
      protect(.35);
      label='탄환 '+count+'개 소멸 · 마나 +'+Math.min(20,count*4);
      break;
  }
  hero.draughtUntil=time+flask.duration;
  ring(hero,radius,color,.51,'hero');
  noteTechnique(label,1.35);
  return true;
}
