import {defaultFeel} from './battle-feel.js';

const make=(tag,cls,txt)=>{
  const el=document.createElement(tag);
  el.className=cls;
  if(txt)el.textContent=txt;
  return el;
};
export function openCombatSettings(options,{panel,action,body,ret,reduced,save,tap}){
  panel('설정 · 이 기기','전투 조작','',ret,'combat-options');
  const grid=make('div','cf-grid'),switches=make('div','cf-column'),ranges=make('div','cf-column');
  const outputs=[];
  const holds=make('section','cf-hold'),choices=make('div','cf-modes'),hint=make('small','');
  choices.setAttribute('role','group');choices.setAttribute('aria-label','공격을 길게 누르면');
  holds.append(make('strong','','길게 누르기'),choices,hint);
  for(const [id,label,desc] of [
    ['chain','기본 연계','검·대검·완드는 마지막 타격에서 모으고, 활·저울은 바로 모읍니다.'],
    ['rapid','평타 연속','누른 동안 평타를 계속 씁니다. 네 번째 종은 자동으로 울립니다.'],
    ['draw','바로 모으기','몇 타째든 바로 모읍니다. 네 번째 종을 쓰면 4타에서만 모읍니다.']
  ]){
    const b=make('button','',label);b.type='button';b.dataset.mode=id;
    b.onclick=()=>{options.attackMode=id;tap();redraw();save()};
    outputs.push(()=>{b.setAttribute('aria-pressed',String(options.attackMode===id));if(options.attackMode===id)hint.textContent=desc});
    choices.append(b);
  }
  for(const [key,label,tip] of [
    ['instant','빠른 공격','모으지 않는 타격은 누르는 순간 시작'],
    ['buffer','대시 예약','준비 0.12초 전부터 한 번 기억'],
    ['aim','조준 우선순위','이동 방향 안에서 표적을 고르는 기준'],
    ['marker','표적 표시','바라볼 적의 발밑에 금빛 표시']
  ]){
    const row=make('button','cf-pick'),words=make('span','cf-copy');
    const aim=key==='aim',status=make('b','cf-value');
    row.type='button';row.dataset.option=key;
    if(!aim)row.setAttribute('role','switch');
    words.append(make('strong','',label),make('small','',tip));
    row.append(words,status);switches.append(row);
    const display=()=>{
      const on=aim?options.aim==='direction':options[key];
      row.dataset.active=String(on);
      status.textContent=aim?(on?'방향':'거리'):on?'켜짐':'꺼짐';
      if(!aim)row.setAttribute('aria-checked',String(on));
      row.setAttribute('aria-label',label+' · '+status.textContent+' · '+tip);
    };
    row.onclick=()=>{
      options[key]=aim?(options.aim==='direction'?'near':'direction'):!options[key];
      tap();display();save();
    };
    outputs.push(display);
  }
  for(const [key,title,lo,hi,copy] of [
    ['sensitivity','조이스틱 감도',65,145,'높일수록 짧은 움직임에 반응합니다.'],
    ['shake','화면 반동',0,100,'타격과 대시 때 카메라가 움직이는 정도'],
    ['stop','타격 정지',0,100,'적중 순간 잠시 멈추는 시간']
  ]){
    const row=make('label','cf-mix'),slider=make('input',''),value=make('output','');
    const muted=reduced&&key!=='sensitivity';
    slider.type='range';slider.min=String(lo);slider.max=String(hi);slider.step='5';
    slider.id='cf-'+key;slider.disabled=muted;slider.setAttribute('aria-label',title);
    row.append(make('strong','',title),value,slider,make('small','',muted?'기기의 동작 줄이기 설정을 따릅니다.':copy));
    const display=()=>{
      const n=muted?0:options[key];
      value.textContent=n+'%';slider.value=String(n);
      slider.style.setProperty('--amt',100*(n-lo)/(hi-lo)+'%');
    };
    slider.oninput=()=>{if(!muted){options[key]=+slider.value;display();save()}};
    slider.onchange=()=>{if(!muted)tap()};
    outputs.push(display);ranges.append(row);
  }
  grid.append(switches,ranges);body.append(holds,grid);
  const redraw=()=>outputs.forEach(f=>f());
  redraw();
  action('완료',ret);
  action('조작 기본값 복원',()=>{Object.assign(options,defaultFeel);redraw();save()},'secondary');
}
