import {armReach,reachDistance} from './reach.js';
import {cleanPilgrimName} from './pilgrim-name.js';
import {rareSites} from './rare-sites.js';
import {CHURCH_IDS as churchKeys} from './campaign.js';
// Neighbour notes belong to a save, like the lamps in the house. Scout marks
// survive a retreat. Nothing here spends a church letter or changes a build.
export const excursions={
  ...Object.fromEntries(Object.entries(rareSites).map(([k,v])=>[k,v.title])),
  rest:'로뎀나무',shop:'교역소',workshop:'공방',treasure:'보물 창고',waterworks:'물길의 방',event:'길 위의 사건',ordeal:'파수의 시험'
};
export const catCoats={ginger:'누런 줄무늬',snow:'흰 털',night:'검은 털'};
export const catNames={ginger:'보리',snow:'구름',night:'밤이'};
export const fairStages=['광장의 등롱','물 위의 연등','시장의 꽃과 포도원 꽃문','다리의 깃발','광장 양쪽의 꽃문','예배당과 내 집의 화환','분수의 별등과 반딧불이'];
export const wishes=['늦게 오는 이에게도 한 자리를 남겨 두자.','다시 길을 잃거든 이 불빛을 따라오자.','우리의 작은 식탁이 날마다 길어지기를.'];
export const letters=[
  {id:'loaf',title:'작은 발자국',from:'새벽 빵집 미리암',gift:'황금 땋은 빵',
    note:'빵집에서 밀 자루를 지키던 고양이가 문턱에 발자국을 남겼어요. 따라가 보니 댁 앞이더군요. 제가 짠 양털 담요를 한 장 가져가실래요?',
    thanks:'새 식구를 맞으셨군요! 다른 고양이들과도 지내 보고 싶으면 빵집 뜰에 들러 주세요. 제 곁에 따뜻한 자리가 많답니다.'},
  {id:'vine',title:'한 송이 더',from:'포도원의 요엘',gift:'자줏빛 포도송이',
    note:'제일 먼저 익은 포도를 땄네. 쉼터에 도착한 나그네들이 서로 마지막 송이를 양보하고 있다지? 한 광주리 더 가져다주겠나?',
    thanks:'빈 광주리 바닥에 포도씨가 한 움큼 남았네. 내년엔 쉼터에 그늘을 드리울 덩굴을 심어 봐야겠어.'},
  {id:'shell',title:'파도가 든 조개',from:'강변 보급소 노아',gift:'진주빛 조개',
    note:'강을 거슬러 온 아이가 바다 소리를 궁금해해요. 순례길에서 싸움이 끝나면 바닥을 살펴봐요. 반짝이는 조개가 하나 있을 거예요.',
    thanks:'아이들이 돌아가며 귀에 조개를 대 봤어요. 한 아이가 그러더군요. 바다도 우리 목소리를 듣고 있겠다고요.'},
  {id:'flask',title:'길에서 만난 향기',from:'향료 시장 한나',gift:'푸른 유리 향유병',
    note:'사람마다 기억하는 길의 냄새가 다르대요. 문 너머에서 만난 특별한 장소 두 곳을 들려주세요. 그 길을 담은 향을 만들게요.',
    thanks:'첫 향이 사라질 때쯤 다음 향을 맡을 수 있게 섞었어요. 마치 문을 하나 더 열고 들어가듯이요.'},
  {id:'bell',title:'잊힌 세 음',from:'대장장이 우리',gift:'황동 손종',
    note:'봉인의 수호자가 쓰러질 때 울리는 소리, 들어 봤나? 새로 만든 종 세 개로 그 소리를 되살려 보려네. 돌아오면 나랑 한 곡 맞춰 보세.',
    thanks:'수호자가 지키던 문이 열릴 때 그 소리로군. 앞으로는 이웃을 맞이할 때마다 이 종을 울려야겠어.'},
  {id:'quill',title:'여백 한 줄',from:'기록지기 루디아',gift:'잉크와 갈대 펜',
    note:'교회 한 곳에 다시 불을 밝힌 뒤, 광장의 기록대로 와 주세요. 긴 여정을 마치고 돌아온 사람을 위해 두루마리에 한 줄만 남겨 주시겠어요?',
    thanks:'오늘 돌아온 순례자가 두루마리를 한참 읽더군요. 말없이 그 아래에 자기 몫의 불빛을 하나 그려 넣었어요.'},
  {id:'star',title:'가장 늦은 불빛',from:'길잡이 에스라',gift:'일곱 번째 별등',
    note:'여섯 이웃이 저마다 손에 작은 등을 들고 기다리네. 광장 분수에 띄울 마지막 별등은 자네가 켜 주겠나?',
    thanks:'저 다리에서 여기까지 불빛이 끊기질 않는군. 이쪽으로 오는 발걸음이 들리나? 우리, 이제 저들을 맞으러 가세.'}
];
const ids=letters.map(l=>l.id);
const filtered=(data,allowed)=>Array.isArray(data)?allowed.filter(key=>data.includes(key)):[];
const knownCoat=id=>typeof id==='string'&&Object.hasOwn(catCoats,id);
const validCat=choice=>knownCoat(choice?.coat)&&!!cleanPilgrimName(choice.name);
function takeHome(b,choice){
  b.coat=choice.coat;
  b.name=cleanPilgrimName(choice.name);
  b.catNames[b.coat]=b.name;
}
export function normalizePost(s){
  const p=s.postbag||{},run=s.run,rooms=run?.map?.rooms||[];
  const claimed=filtered(p.claimed,ids);
  if(claimed.length<7&&claimed.includes('star'))claimed.pop();
  const lit=run?.clearedChurches?.length>0||(Array.isArray(s.homeDecor?.lit)&&s.homeDecor.lit.some(id=>churchKeys.includes(id)));
  const seen=rooms.filter(q=>q.cleared||q.visited).map(q=>q.kind);
  const sites=filtered([...(Array.isArray(p.sites)?p.sites:[]),...seen],Object.keys(excursions));
  // Pre-50 saves have a single cat. Remember each returned cat by name
  // when the family comes back to the baker, independently for every slot.
  const coat=knownCoat(p.coat)?p.coat:'ginger';
  const names={...catNames};
  for(const id of Object.keys(names))names[id]=cleanPilgrimName(p.catNames?.[id])||names[id];
  names[coat]=cleanPilgrimName(p.name)||names[coat];
  s.postbag={claimed,sites,blanket:p.blanket===true||claimed.includes('loaf'),basket:p.basket===true||claimed.includes('vine'),
    shell:p.shell===true||claimed.includes('shell'),guardian:p.guardian===true||!!lit||rooms.some(q=>q.cleared&&q.id===run.map.sealRoomId),
    church:p.church===true||!!lit,inscription:wishes.includes(p.inscription)?p.inscription:'',
    coat,name:names[coat],catNames:names,follow:p.follow!==false};
  return s.postbag;
}
export function recordVisit(s,room){
  const bag=s.postbag;
  if(Object.hasOwn(excursions,room.kind)&&!bag.sites.includes(room.kind))bag.sites.push(room.kind);
}
export function recordVictory(s,room){
  if(room.id===s.run.map.sealRoomId)s.postbag.guardian=true;
}
export function findShell(s){
  const run=s.run,q=run.map?.rooms.find(o=>o.id===run.map.current);
  if(run.phase!=='map'||q?.kind!=='normal'||!q.cleared||s.postbag.shell)return false;
  return s.postbag.shell=true;
}
// The letter and the home only control whether the cat follows. Recheck
// the real stall and the same reach used to open it when committing a choice.
export function atBakery(world,hero,stall){
  return world?.kind==='village'&&!world.interior&&stall?.service==='bakery'&&
    !!hero&&!!world.objects?.includes(stall)&&reachDistance(world,hero,stall)<=armReach;
}
export function changeCat(s,choice,world,hero,stall){
  const b=s.postbag;
  if(!b.claimed.includes('loaf')||!validCat(choice)||!atBakery(world,hero,stall))return false;
  takeHome(b,choice);
  return true;
}
export function favor(b,id){
  const letter=letters.find(l=>l.id===id);
  if(!letter)return null;
  const done=b.claimed.includes(id);
  const prize=id==='star'?3:1;
  const step=(hint,dest,verb,prep=false)=>({...letter,hint,dest,verb,prep,prize,done});
  if(done)return step('내 집에 전시 중');
  switch(id){
    case 'loaf':return b.blanket?step('내 집으로 돌아가 고양이 만나기','home','새 식구 맞이하기'):step('새벽 빵집에서 담요 받기','bakery','고양이 담요 받기',true);
    case 'vine':return b.basket?step('마을 쉼터에 포도 나누기','villageRest','포도 나누기'):step('포도원에서 광주리 받기','vineyard','포도 광주리 받기',true);
    case 'shell':return b.shell?step('보급소에 조개 전하기','villageSupply','조개 전하기'):step('일반 전투방을 정화하고 빛나는 조개 줍기');
    case 'flask':return b.sites.length>=2?step('향료 시장에 탐험 이야기 들려주기','spices','두 곳의 향기 전하기'):step('다른 종류의 특수방 발견하기 · '+b.sites.length+' / 2');
    case 'bell':return b.guardian?step('대장간에서 종 세 개 연주하기','forge','세 종 연주하기'):step('봉인의 수호자 물리치기');
    case 'quill':return b.church?step('여정 기록대에서 글 남기기','journal','한 줄 남기기'):step('교회 한 곳 정화하기');
    case 'star':return b.claimed.length===6?step('길잡이 에스라와 별등 밝히기','guide','별등 밝히기'):step('이웃의 선물 모으기 · '+b.claimed.length+' / 6');
  }
}
export function localFavor(b,dest){
  if(!dest)return;
  return ids.map(id=>favor(b,id)).find(f=>f.dest===dest);
}
// Only village interactions settle gifts. The letter log and pause screen
// can point the way but cannot pay out or bypass the musician's challenge.
export function deliver(s,id,dest,answer){
  const bag=s.postbag,step=favor(bag,id);
  if(!dest||!step||step.done||step.dest!==dest)return false;
  if(step.prep){
    bag[id==='loaf'?'blanket':'basket']=true;
    return true;
  }
  if(id==='bell'&&answer!==true)return false;
  if(id==='quill'){
    if(!wishes.includes(answer))return false;
    bag.inscription=answer;
  }
  if(id==='loaf'&&!validCat(answer))return false;
  bag.claimed.push(id);
  if(id==='loaf'){takeHome(bag,answer);bag.follow=answer.follow!==false}
  s.talents=Math.min(1e8,s.talents+step.prize);
  return true;
}
