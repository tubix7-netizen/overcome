// Keep even the old slot importer, tombstones and sound preferences inside
// the classic edition's key space. Do not touch the browser's Storage object.
const scoped = key=>'wao.classic41.'+key;
export const classicStorage={
  getItem(key){return globalThis.localStorage.getItem(scoped(key))},
  setItem(key,value){globalThis.localStorage.setItem(scoped(key),value)},
  removeItem(key){globalThis.localStorage.removeItem(scoped(key))}
};
