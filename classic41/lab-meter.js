// The combat clock stops with the game. Only count hits in [first, first + 20s).
function source(kind,charged,move){
  if(move?.gearEffect||move?.slotPower||move?.shot?.gearEffect)return 'gear';
  if(kind==='companion'||move?.familiarArt||move?.familiarOrigin||move?.shot?.familiar||move?.shot?.familiarOrigin)return 'summon';
  // The greatsword's stored edges and slam use skill damage, and a falling
  // weight chains shock damage. Attribute each follow-up to the draw.
  if(charged||move?.kit==='charge'||move?.kitChargeLevel>0)return 'charge';
  if(kind==='weapon')return 'normal';
  if(kind==='skill')return 'skill';
  return 'other';
}

export function createLabMeter(targets,weapon,secret){
  if(targets!==1&&targets!==3)throw new RangeError('표적은 1마리 또는 3마리입니다.');
  const score={weapon,secret,targets,seconds:20,total:0,peak:0,hits:0,critical:0,
    damage:{normal:0,charge:0,skill:0,summon:0,gear:0,other:0}};
  return {
    score,started:null,done:false,
    remaining(time){
      return this.started===null?score.seconds:Math.max(0,score.seconds-(time-this.started));
    },
    advance(time){
      if(this.remaining(time)<1e-8)this.done=true;
      return this.done;
    },
    record(time,damage,kind,charged,critical,move){
      if(this.advance(time))return;
      this.started??=time;
      score.total+=damage;
      score.peak=Math.max(score.peak,damage);
      score.hits++;
      if(critical)score.critical++;
      score.damage[source(kind,charged,move)]+=damage;
    }
  };
}
