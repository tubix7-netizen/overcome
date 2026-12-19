import {CHURCH_IDS,churchBlessings} from './campaign.js';
import {antipasComplete} from './antipas-record.js';
import {claimScriptureChapter,scriptureChapterIds} from './treasures.js';

const milestones=[
  {id:'ephesians6',condition:'에베소 정화 후 첫 복을 기록하기',
    reached:(_state,churches)=>churches.includes('ephesus')},
  {id:'john1',condition:'에베소 ‘골목 끝의 등불’에서 등잔 세 개 밝히기',
    reached:state=>state.completedSideMissions?.lamps===true},
  {id:'psalm23',condition:'버가모 ‘증인의 피난처’에서 세 무리 모두 대피시키기',
    reached:antipasComplete},
  {id:'samuel17',condition:'서로 다른 교회 세 곳에서 복을 기록하기',
    reached:(_state,churches)=>churches.length>=3}
];

export function scriptureMilestoneList(state){
  const acquired=new Set(scriptureChapterIds(state.scriptureChapters));
  return milestones.map(({id,condition})=>({id,condition,acquired:acquired.has(id)}));
}

export function awardScriptureMilestones(state){
  const churches=Array.isArray(state.promises)?CHURCH_IDS.filter(id=>churchBlessings(state,id).length):[];
  const awarded=[];
  for(const {id,reached} of milestones){
    if(reached(state,churches)&&claimScriptureChapter(state,id))awarded.push(id);
  }
  if(!awarded.length)return awarded;
  // A milestone can grant a chapter that is still waiting on the floor.
  for(const room of state.run?.map?.rooms??[]){
    if(Array.isArray(room.fieldLoot))
      room.fieldLoot=room.fieldLoot.filter(drop=>drop?.type!=='fieldScripture'||!awarded.includes(drop.scripture));
  }
  return awarded;
}
