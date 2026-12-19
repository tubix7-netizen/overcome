// Validate the whole name. Never silently turn a rejected paste into a
// different valid name. NFC composes Hangul from mobile keyboards.
export const PILGRIM_NAME_LIMIT=8;
const hangulLimit=6;
export const nameHint='한글 1~6자 또는 영문 1~8자';
const blockedKo=/씨발|시발|씨팔|시팔|시바알|씹|좆|존나|좃|개새끼|개색기|개새기|개쉐끼|십새|씨바알|씨벌|씨봉|시벌|시부랄|섹쓰|엠창|패드립|창놈|개세끼|새끼|병신|병쉰|븅신|지랄|미친[놈년]|니애미|느금마|애미뒤|엿먹|닥쳐|꺼져|창녀|걸레년|개년|개놈|개같|개자식|섹스|쎅스|야동|포르노|강간|보지년|자지새|멍청이/;
const blockedEn=/fuck|shit|bitch|cunt|dickhead|asshole|bastard|nigg[ae]|faggot|whore|slut|pussy|porn|sex|penis|vagina|sibal|shibal|ssibal|gaesek|byungshin|ss?hi+bal/;
const blockedWhole=new Set(['가호','바보','자지','보지','고추털','시바','씨바','등신','호구','개소리','개돼지','ass','dick','cock','wtf','stfu','idiot','fuk','fck','bitch','noob']);
function inappropriate(name){
  const word=name.toLowerCase();
  const folded=word.replace(/(.)\1+/gu,'$1');
  return [word,folded].some(w=>blockedWhole.has(w)||blockedKo.test(w)||blockedEn.test(w))||/(.)\1{3}/u.test(word);
}

export function checkName(value){
  const raw=typeof value==='string'?value:'';
  // Reject non-name characters before NFC (e.g. a Kelvin sign normalizes to K).
  const text=raw.normalize('NFC');
  const ko=/[가-힣]/u.test(text),limit=ko?hangulLimit:PILGRIM_NAME_LIMIT;
  let error='';
  if(!text)error=nameHint;
  else if(/[^가-힣ᄀ-ᇿA-Za-z]/u.test(raw)||/[^가-힣A-Za-z]/u.test(text))
    error='공백·숫자·기호 없이 한글이나 영문만 써 주세요.';
  else if(ko&&/[A-Za-z]/.test(text))error='한글과 영문 중 한 가지만 써 주세요.';
  else if(text.length>limit)error=(ko?'한글은 ':'영문은 ')+limit+'자까지 쓸 수 있어요.';
  else if(inappropriate(text))error='사용할 수 없는 이름이에요. 다른 이름을 써 주세요.';
  return {name:error?'':text,error,length:text.length,limit};
}
export const cleanPilgrimName=value=>checkName(value).name;
export function savedPilgrim(raw){
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
  const gender=raw.gender==='female'?'female':'male',written=raw.written===true;
  const name=cleanPilgrimName(raw.name);
  if(!name||raw.needsName===true)return {gender,written,name:'성도',needsName:true};
  return {gender,written,name};
}
export function replacePilgrimName(state,name){
  const valid=cleanPilgrimName(name);
  if(!valid||!state.pilgrim?.needsName)return false;
  for(const pilgrim of [state.pilgrim,...(state.prophecies||[]).map(p=>p.snapshot?.pilgrim)]){
    if(!pilgrim)continue;
    pilgrim.name=valid;
    delete pilgrim.needsName;
  }
  return true;
}
