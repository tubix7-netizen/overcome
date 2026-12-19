// Keep the card campaign independent of both previous save formats.
const scoped = key=>'wao.cards45.'+key;
export const cardStorage={
  getItem(key){return globalThis.localStorage.getItem(scoped(key))},
  setItem(key,value){globalThis.localStorage.setItem(scoped(key),value)},
  removeItem(key){globalThis.localStorage.removeItem(scoped(key))}
};

// Public 42 used unprefixed slots. Only seed a vacant card slot, never
// touch the source, and respect deliberate deletions in the new edition.
export function importPreviousSlots(normalize){
  let copied=0;
  for(const slot of [1,2,3]){
    const key='wao.pilgrimage.slot.'+slot;
    try{
      if(cardStorage.getItem(key)!==null||cardStorage.getItem(key+'.deleted')==='1')continue;
      const data=globalThis.localStorage.getItem(key);
      if(!data)continue;
      const state=normalize(JSON.parse(data));
      if(!state)continue;
      cardStorage.setItem(key,JSON.stringify(state));
      copied++;
    }catch{/* A malformed record or storage quota must not block the title. */}
  }
  return copied;
}
