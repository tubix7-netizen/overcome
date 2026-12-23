// 두벌식 조합. Text goes in, text comes out: the last letter is the one being built.
const leads=[...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'];
const vowels=[...'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'];
const tails=['',...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'];
const pairs={ㅗㅏ:'ㅘ',ㅗㅐ:'ㅙ',ㅗㅣ:'ㅚ',ㅜㅓ:'ㅝ',ㅜㅔ:'ㅞ',ㅜㅣ:'ㅟ',ㅡㅣ:'ㅢ',
  ㄱㅅ:'ㄳ',ㄴㅈ:'ㄵ',ㄴㅎ:'ㄶ',ㄹㄱ:'ㄺ',ㄹㅁ:'ㄻ',ㄹㅂ:'ㄼ',ㄹㅅ:'ㄽ',ㄹㅌ:'ㄾ',ㄹㅍ:'ㄿ',ㄹㅎ:'ㅀ',ㅂㅅ:'ㅄ'};
const parted=Object.fromEntries(Object.entries(pairs).map(([two,one])=>[one,[...two]]));
export const isJamo=c=>leads.includes(c)||vowels.includes(c);
export const unfinished=text=>/[ㄱ-ㅣ]$/.test(text);
const syllable=(l,v,t='')=>String.fromCharCode(0xac00+(leads.indexOf(l)*21+vowels.indexOf(v))*28+tails.indexOf(t));
function parts(c){
  const n=(c||'').charCodeAt(0)-0xac00;
  if(!(n>=0&&n<11172))return null;
  return [leads[Math.floor(n/588)],vowels[Math.floor(n/28)%21],tails[n%28]];
}
export function typeJamo(text,key){
  const last=text.slice(-1),before=text.slice(0,-1),made=parts(last),vowel=vowels.includes(key);
  if(made){
    const [l,v,t]=made;
    if(vowel){
      if(!t)return pairs[v+key]?before+syllable(l,pairs[v+key]):text+key;
      // A vowel takes the final consonant along: 각 + ㅏ = 가가, 닭 + ㅏ = 달가.
      const [stay,go]=parted[t]||['',t];
      return leads.includes(go)?before+syllable(l,v,stay)+syllable(go,key):text+key;
    }
    if(!t)return tails.includes(key)?before+syllable(l,v,key):text+key;
    return pairs[t+key]?before+syllable(l,v,pairs[t+key]):text+key;
  }
  if(vowel&&leads.includes(last))return before+syllable(last,key);
  if(vowel&&pairs[last+key])return before+pairs[last+key];
  return text+key;
}
// One step back while a letter is still being built.
export function peelJamo(text){
  const last=text.slice(-1),before=text.slice(0,-1),made=parts(last);
  if(!made)return parted[last]?before+parted[last][0]:before;
  const [l,v,t]=made;
  if(t)return before+syllable(l,v,parted[t]?.[0]||'');
  return before+(parted[v]?syllable(l,parted[v][0]):l);
}
