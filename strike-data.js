import {techniqueRank} from './technique-training.js';

// Motion and strength are render metadata. Keep them out of damage, contact
// geometry, recoil and charge so a stronger flash never changes a stun.
const motions={
  'flash-thrust':'thrust','dawn-thread':'thrust','watch-seal':'wave',
  parry:'counter',afterimage:'echo','mastery-echo':'echo',
  'living-rock':'slam','iron-stance':'counter','war-cry':'spin',
  'sky-piercer':'pierce','sky-burst':'arrowBurst','arrow-rain':'rain',
  'split-flight':'volley','dew-post':'pierce','wing-shot':'pierce',
  snare:'snare','feather-break':'arrowBurst',
  'soul-swarm':'summon','spirit-burst':'summon','healing-lantern':'light','answering-choir':'light',
  'echo-seal':'echo','spirit-bloom':'summon','dawn-reprisal':'echo','crosswind-volley':'volley',
  'silver-cross':'echo','silver-finale':'echo','mounted-volley':'volley',
  'mounted-pillar':'summon','mounted-flare':'flame','mounted-bolt':'lightning'
};
const elemental={fire:'flame',earth:'stone',storm:'lightning',shock:'lightning',familiar:'summon'};
const finale={bow:'volley',greatsword:'flame',scales:'lightning',wand:'summon'};

function motion(f,id,move){
  const {impactForm:form,weapon}=f;
  if(id==='mount-finale')return finale[weapon];
  if(id==='trine'||id.startsWith('spell-'))return elemental[f.impactVariant]||f.impactVariant;
  if(id==='host-blades')return f.shotId!=null?'thrust':'spin';
  if(id==='cyclone')return form==='fire'?'flame':f.shotId!=null?'wave':'spin';
  if(id==='furnace')return move.kitHeavy?'flame':'slam';
  if(id==='skyfall-leap')return form==='force'||move.kitHeavy?'slam':f.shotId!=null?'wave':'spin';
  if(id==='origin'){
    if(weapon==='bow')return move.kitSlot===1?'arrowBurst':'volley';
    if(f.shotType==='crescent')return 'wave';
    if(weapon==='greatsword'&&form==='cleave')return 'cleave';
  }
  return motions[id]||elemental[form]||(form==='force'?'slam':form);
}

function drawMotion(f){
  if(f.impactForm==='force'){
    if(f.weapon==='bow')return 'arrowBurst';
    if(f.weapon==='scales')return 'stone';
    if(f.weapon==='wand')return f.charge>=2?'whip':'slam';
    return 'slam';
  }
  if(f.shotType==='crescent')return 'wave';
  return elemental[f.impactForm]||f.impactForm;
}

// The loadout is fixed in a room. A travelling shot, delayed explosion or
// mounted finale must use its own source even after the next input or dismount.
export function createStrikeMarker(hero){
  const ranks=[0,1,2].map(slot=>techniqueRank(hero,slot));
  const base=(30+(hero.attackBonus||0))*(hero.damageMultiplier||1);
  const boosted=hero.evolved||hero.skillTier>=2||hero.skillDamage>=.15;
  return function mark(f,kind,move,support,power){
    f.strikeKind=elemental[f.impactForm]||f.impactForm;
    f.strikeTier=0;
    if(support||move?.aug||move?.familiarOrigin||move?.shot?.familiarOrigin||f.periodicHit)return;
    if(kind==='deflect'){f.strikeKind='counter';f.strikeTier=2;return}
    const charge=move?.kitChargeLevel||(kind==='weapon'?f.charge:0);
    if(charge){
      f.strikeKind=drawMotion(f);
      if(!f.tick)f.strikeTier=charge;
      return;
    }
    // Never promote a normal swing, passive blast or unowned follow-up just
    // because it crit, killed, or landed while the hero was casting.
    if(kind!=='skill'||!move)return;
    const shot=move.shot;
    const id=move.strikeSkill||shot?.strikeSkill||move.kit||move.swordArt||shot?.technique;
    if(typeof id!=='string')return;
    f.strikeKind=motion(f,id,move);
    f.strikeSkill=id;
    if(f.tick&&!move.strikeLead||move.kitChain||move.kit&&move.kitSlot==null)return;
    if(move.strikeLead)f.strikeLead=true;
    // The automatic mastery echo is at most 24% of the parent cast.
    if(id==='mastery-echo'){f.strikeTier=1;return}
    if(id==='mount-finale'||id==='silver-finale'){f.strikeTier=3;return}
    if(move.strikeTier||shot?.strikeTier){f.strikeTier=move.strikeTier||shot.strikeTier;return}
    // Compare pre-mitigation power with a single standard cast. This keeps
    // a distant sniper shot strong even against guarded, nearly defeated foes.
    const rank=ranks[move.kitSlot]||0;
    const heavy=move.kitHeavy||power>=base*1.6;
    const strong=boosted||rank>0;
    f.strikeTier=rank===4||hero.skillTier>=3||power>=base*2.8||heavy&&strong?3:
      strong||heavy||id==='silver-cross'||id.startsWith('mounted-')?2:1;
  };
}
