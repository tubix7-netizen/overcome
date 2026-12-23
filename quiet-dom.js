// The fight readings are refreshed several times a second, and most of them say
// what they already said. Rewriting an equal value, or swapping the text node for
// a new one, still makes the browser restyle everything around it, so these
// elements compare first and change their text in place.
const find=(object,name)=>{
  for(let o=Object.getPrototypeOf(object);o;o=Object.getPrototypeOf(o)){
    const d=Object.getOwnPropertyDescriptor(o,name);if(d)return d;
  }
};
export function quiet(element){
  if(!element)return element;
  const text=find(element,'textContent'),hidden=find(element,'hidden');
  if(text?.set)Object.defineProperty(element,'textContent',{configurable:true,
    get(){return text.get.call(this)},
    set(value){
      const next=value==null?'':String(value),only=this.childNodes.length===1&&this.firstChild.nodeType===3?this.firstChild:null;
      if(only&&next){if(only.data!==next)only.data=next}
      else if(next||this.firstChild)text.set.call(this,next);
    }});
  if(hidden?.set)Object.defineProperty(element,'hidden',{configurable:true,
    get(){return hidden.get.call(this)},
    set(value){if(!!value!==!!hidden.get.call(this))hidden.set.call(this,!!value)}});
  return element;
}
// Plays a short class animation again. The class returns on the next frame, so
// nothing has to be laid out on the spot.
export function replayClass(element,name){
  if(!element.classList.contains(name)){element.classList.add(name);return}
  element.classList.remove(name);
  (globalThis.requestAnimationFrame||(f=>f()))(()=>element.classList.add(name));
}
