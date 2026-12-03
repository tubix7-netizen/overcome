export function dialogueLine(root,style=''){
  const passage=document.createElement('div');
  const name=document.createElement('strong'),copy=document.createElement('p');
  passage.className=['dialogue-quote',style].filter(Boolean).join(' ');
  passage.setAttribute('aria-live','polite');
  passage.append(name,copy);root.append(passage);
  return (speaker,words,hero)=>{
    passage.dataset.voice=hero?'hero':'guide';
    name.textContent=speaker;copy.textContent=words;
  };
}
