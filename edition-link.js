// Version switching is offered only from title settings, never mid-run.
export function editionLink(parent,classic){
  if(globalThis.WAO_SFX)return; // The standalone edition has no sibling pages.
  const row=document.createElement('div'),link=document.createElement('a');
  row.className='field-credits';
  Object.assign(row.style,{display:'flex',alignItems:'center',justifyContent:'space-between',gap:'1em',flexWrap:'wrap'});
  link.href=classic?'./':'./classic.html';
  link.textContent=classic?'카드와 장비 버전 열기 ↗':'이전 41차 열기 ↗';
  Object.assign(link.style,{color:'#ffda92',fontWeight:'700',lineHeight:'40px',textUnderlineOffset:'3px'});
  row.append(link,'버전별로 따로 저장됩니다.');
  parent.append(row);
}
