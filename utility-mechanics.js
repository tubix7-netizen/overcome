import {selectedTechnique} from './techniques.js';

const mechanics={
  sword:{
    name:'불씨 잇기',
    summary:'화염검을 켠 동안 공격 고유기를 맞히고 4초 안에 평타를 휘두르면 불꽃 검기가 나갑니다. 화염검을 켤 때마다 한 번 발동합니다. 서리검은 서리 검기를 냅니다.',
    ranks:[
      {name:'모아 잇는 불씨',description:'평타에 더해 1·2단계 모아치기로도 후속 검기를 내보냅니다.'},
      {name:'돌아오는 불씨',description:'후속 검기가 앞을 가르고 돌아옵니다. 되돌아오는 길에서도 적을 맞힐 수 있습니다.'}
    ]
  },
  greatsword:{
    name:'불길 준비',
    summary:'광야의 불기둥 사용 후 3.6초 안에 2단계 이상 모아치기를 하면 앞쪽에 불기둥 두 개가 솟습니다. 방패로 공격을 막으면 이번 불기둥의 범위·피해·보스 경직이 늘어납니다.',
    ranks:[
      {name:'갈라지는 불길',description:'3단계 모아치기로 불길을 내면 앞쪽 양옆에서도 불기둥이 솟습니다.'},
      {name:'세 번째 불씨',description:'평타 3타로도 불기둥 두 개를 앞쪽에 일으킵니다.'}
    ]
  },
  bow:{
    name:'바람 사격',
    summary:'독수리의 날개가 켜진 동안 공격을 모으며 적 옆으로 대시한 뒤 2단계 이상 발사합니다. 화살이 맞으면 대시를 시작한 자리에서 같은 적을 향해 화살 한 발이 따라갑니다. 시전당 한 번 발동합니다.',
    ranks:[
      {name:'가르는 바람',description:'후속 화살의 피해가 본 사격의 42%에서 56%로 오르고 적 한 명을 추가로 관통합니다.'},
      {name:'돌아오는 날개',description:'두 방향에서 날아온 화살이 같은 적에 맞으면 대시를 1회 충전합니다.'}
    ]
  },
  scales:{
    name:'판결의 낙뢰',
    summary:'다림줄을 펼칠 때 겨눈 적에게 즉시 표식이 생깁니다. 장 안의 적을 기본 공격이나 모아치기로 맞혀서도 표식을 남길 수 있습니다. 공격 고유기를 쓰면 장 안의 표식에 벼락이 떨어집니다.',
    ranks:[
      {name:'모아 내리는 판결',description:'표식이 있는 적에게 2단계 이상 모아치기를 맞혀도 벼락이 떨어집니다.'},
      {name:'이중 측량',description:'서로 다른 적 두 명에게 표식을 남기고 함께 벼락을 내릴 수 있습니다.'}
    ]
  },
  wand:{
    name:'구름의 인도',
    summary:'광야의 구름기둥 안에서 완드 평타나 모아치기로 적을 직접 맞히면 장막 안의 영이 그 적을 집중 공격하며 추가 탄환을 한 발 발사합니다. 시전당 한 번 발동합니다.',
    ranks:[
      {name:'오래 남는 인도',description:'집중 시간이 2.2초에서 3초로 늘어납니다. 완드로 다시 직접 맞히면 장막당 두 번째 추가 탄환을 발사할 수 있습니다.'},
      {name:'관통하는 인도',description:'추가 탄환이 적 한 명을 더 관통합니다.'}
    ]
  }
};

const prefix='utility-mechanic:';
export const isUtilityMechanicPath=path=>typeof path==='string'&&path.startsWith(prefix)&&Object.hasOwn(mechanics,path.slice(prefix.length));

export function utilityMechanicInfo(run,techniqueId=selectedTechnique(run,1)?.id){
  return techniqueId==='origin'&&Object.hasOwn(mechanics,run.weapon)?mechanics[run.weapon]:null;
}

export function utilityMechanicRank(run){
  const value=Number(run.artTraining?.[prefix+run.weapon]);
  return Number.isFinite(value)?Math.min(2,Math.max(0,Math.floor(value))):0;
}

export function utilityMechanicCard(run){
  const mechanic=utilityMechanicInfo(run),rank=utilityMechanicRank(run)+1;
  const stage=mechanic?.ranks[rank-1];
  if(!stage)return null;
  return {...stage,path:prefix+run.weapon,rank,maxRank:mechanic.ranks.length,utilityMechanic:true,
    techniqueSlot:1,artTechnique:'origin',target:'second',behavior:mechanic.name,behaviorIcon:'split',
    before:rank===1?mechanic.name:mechanic.ranks[rank-2].name,after:stage.name,evolved:run.evolved};
}
