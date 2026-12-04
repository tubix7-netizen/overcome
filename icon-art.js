import {matteIconAtlas} from './icon-matte.js';

const atlases={
  equipment:[4,4],trophy:[4,4],'unique-gear':[4,3],
  'family-armor-a':[5,3],'family-armor-b':[5,3],
  'family-weapon-a':[5,3],'family-weapon-b':[5,3],
  'skills-sword':[2,1],'skills-greatsword':[2,1],'skills-bow':[2,1],
  'skills-scales':[2,1],'skills-wand':[2,1],
  'skill-motifs':[5,5],'skill-awakenings':[4,3],'skill-evolutions':[4,3],'skill-mounted':[4,3],
};
const prepared=new Set();

export function prepareIconArt(id){
  if(prepared.has(id)||!Object.hasOwn(atlases,id))return;
  const game=document.getElementById('game');
  if(!game)return;
  const source=getComputedStyle(game).getPropertyValue('--icon-source-'+id).trim();
  const match=/^url\("(.+)"\)$/.exec(source);
  if(!match)return;
  prepared.add(id);
  const property='--icon-art-'+id;
  const fallback=()=>game.style.setProperty(property,source);
  const image=new Image();
  image.decoding='async';
  image.onerror=fallback;
  image.onload=()=>{
    try{
      const canvas=document.createElement('canvas');
      canvas.width=image.naturalWidth;
      canvas.height=image.naturalHeight;
      const context=canvas.getContext('2d',{willReadFrequently:true});
      const [columns,rows]=atlases[id];
      if(!context||canvas.width%columns||canvas.height%rows){fallback();return}
      context.drawImage(image,0,0);
      const pixels=context.getImageData(0,0,canvas.width,canvas.height);
      matteIconAtlas(pixels,columns,rows,id.startsWith('skill')?'skill':'gear');
      context.putImageData(pixels,0,0);
      canvas.toBlob(blob=>{
        if(blob)game.style.setProperty(property,`url("${URL.createObjectURL(blob)}")`);
        else fallback();
      },'image/webp',.94);
    }catch{fallback()}
  };
  image.src=match[1];
}
