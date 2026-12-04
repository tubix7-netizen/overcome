// An imagined remembrance of the faithful witness at Pergamum (Revelation 2:13).
export const antipasEvacuation={start:{x:-4.65,z:.55},exit:{x:7.05,z:.55}};

export const antipasTrialStages=[
  {title:'닫힌 청동문',line:'사냥개를 먼저 떼어 내고 문 앞의 궁수에게 접근하세요.',
    foes:['chain_hound','spring_archer','shade','shade','wisp','wisp']},
  {title:'양편의 매복',line:'양쪽 궁수가 번갈아 쏩니다. 한쪽부터 돌파하세요.',
    foes:['spring_archer','spring_archer','gate_lancer','shade','wisp','wisp','seer']},
  {title:'충성된 증인',antipasJoins:true,evacuees:['traveller','reader'],line:'내가 왼쪽을 맡겠네. 사람들이 오른쪽 문까지 갈 수 있게 길을 열어 주게.',
    foes:['gate_lancer','gilded_guard','chain_hound','spring_archer','shade','wisp','seer']},
  {title:'울리는 모루',line:'뒤의 망치지기가 지면에 찍는 세 번의 불길을 살피세요.',
    foes:['furnace_keeper','bell_keeper','gate_lancer','spring_archer','shade','shade','seer','wisp']},
  {title:'황금 방패진',evacuees:['merchant','traveller'],line:'두 번째 무리가 나왔습니다. 통로를 지키는 방패병을 물리치세요.',
    foes:['gilded_guard','furnace_keeper','furnace_keeper','spring_archer','chain_hound','shade','seer','wisp']},
  {title:'식지 않는 용광로',line:'지면 표식과 추격이 겹칩니다. 멀리 있는 등불지기부터 끊으세요.',
    foes:['cinder_keeper','furnace_keeper','steam_oracle','gate_lancer','chain_hound','shade','shade','seer','wisp']},
  {title:'마지막 쇠사슬',evacuees:['reader','artisan'],line:'마지막 무리가 출발합니다. 오른쪽 출구까지 길을 지키세요.',
    foes:['gilded_guard','bell_keeper','gate_lancer','chain_hound','spring_archer','furnace_keeper','shade','seer','wisp']},
  {title:'놋풀무의 집행관',line:'집행관이 쇄도한 자리에 충격파가 퍼집니다. 세 무리 모두 나갈 때까지 버티세요.',
    foes:['warden','furnace_keeper','gate_lancer','gilded_guard','spring_archer','chain_hound','seer','shade','wisp','wisp']}
];
export const antipasEvacuationGoal=antipasTrialStages.filter(stage=>stage.evacuees).length;

export function antipasWaveMessage(index){
  const stage=antipasTrialStages[index],join=stage.antipasJoins===true;
  return {trialWave:index+1,antipasJoined:join,speaker:join?'안디바':stage.title,
    line:stage.line,expression:join?{hero:'resolved',other:'resolved'}:{}};
}

const runnerRadius=.24, pace=3.35;
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

export function createAntipasRescue(room){
  const {start,exit}=antipasEvacuation,groups=[];
  let rescuedGroups=0;
  function pathTo(actor,goal){
    const intervals=Math.ceil(distance(actor,goal)/.27);
    for(let i=1;i<=intervals;i++){
      const t=i/intervals;
      if(!room.canWalk(actor.x+(goal.x-actor.x)*t,actor.z+(goal.z-actor.z)*t,runnerRadius)){
        return room.findPath?.(actor.x,actor.z,goal.x,goal.z)??[];
      }
    }
    return [goal];
  }
  function release(wave){
    const evacuees=antipasTrialStages[wave].evacuees;
    if(!evacuees)return;
    const groupId=groups.length+1;
    const members=evacuees.map((appearance,i)=>{
      const side=i?1:-1,goal={x:exit.x,z:exit.z+side*.29};
      const actor={x:start.x-(groupId-1)*.64-i*.62,z:start.z+side*.41,role:'villager',appearance,ally:true,evacuee:true,
        rescueGroup:groupId,peaceful:true,modelScale:i?.82:.92,id:'evacuee-'+groupId+'-'+i,angle:Math.PI/2,
        phase:i*.31,move:0,hp:1,maxHp:1};
      return {actor,goal,path:pathTo(actor,goal),wait:0,arrived:false};
    });
    groups.push({members,delay:.38,blocked:false,arrived:false});
  }
  function walk(member,dt){
    const {actor,goal}=member;
    if(member.arrived)return;
    if(distance(actor,goal)<.055){member.arrived=true;actor.move=0;return}
    while(member.path.length>1&&distance(actor,member.path[0])<.05)member.path.shift();
    if(!member.path.length){
      member.wait-=dt;
      if(member.wait<=0){member.path=pathTo(actor,goal);member.wait=.33}
      if(!member.path.length)return;
    }
    const next=member.path[0],length=distance(actor,next),step=Math.min(length,pace*dt);
    if(length<.001){member.path.shift();return}
    const x=actor.x+(next.x-actor.x)*step/length,z=actor.z+(next.z-actor.z)*step/length;
    if(!room.canWalk(x,z,runnerRadius)){member.path=[];actor.move=0;return}
    actor.angle=Math.atan2(x-actor.x,z-actor.z);
    actor.x=x;actor.z=z;actor.move=.79;actor.phase=(actor.phase+dt*1.73)%1;
  }
  function step(dt,enemies){
    for(const group of groups){
      if(group.arrived)continue;
      group.delay-=dt;
      if(group.delay>0)continue;
      group.blocked=group.members.some(({actor,arrived})=>!arrived&&enemies.some(enemy=>
        enemy.hp>0&&enemy.x>=actor.x-.55&&enemy.x<=Math.min(exit.x+.30,actor.x+2.30)&&Math.abs(enemy.z-actor.z)<1.38));
      if(group.blocked){
        for(const {actor} of group.members)actor.move=0;
        continue;
      }
      for(const member of group.members)walk(member,dt);
      if(group.members.every(member=>member.arrived)){group.arrived=true;rescuedGroups++}
    }
  }
  return {release,step,get rescuedGroups(){return rescuedGroups},get blocked(){return groups.some(group=>!group.arrived&&group.blocked)},
    get actors(){return groups.flatMap(group=>group.members.filter(member=>!member.arrived).map(member=>member.actor))}};
}
