'use strict';
// ───────── v2 안내 화면 · 전직 화면 ─────────
(() => {
  const U = G.ui;
  U.howto = function (back) {
    this.show(`<div class="screen howto"><h2>조작법 · 게임 방법</h2>
      <div class="cols"><div class="box"><h3>⌨️ 키보드 · 마우스</h3><table>
        <tr><td>WASD / 방향키</td><td>이동</td></tr><tr><td>마우스</td><td>조준</td></tr>
        <tr><td>좌클릭 (J)</td><td>짧게 연격 · 길게 모아치기</td></tr><tr><td>우클릭 (K)</td><td>기술 1</td></tr><tr><td>F (L)</td><td>기술 2</td></tr>
        <tr><td>Space / Shift</td><td>대시 (독수리 날개를 얻은 뒤)</td></tr><tr><td>Q</td><td>회복 물약</td></tr>
        <tr><td>E</td><td>상호작용</td></tr><tr><td>M</td><td>교회 지도</td></tr><tr><td>T</td><td>자동 조준 켜기/끄기</td></tr><tr><td>I · Esc</td><td>가방 · 일시정지</td></tr></table></div>
      <div class="box"><h3>🎮 게임패드 · 📱 터치</h3><table>
        <tr><td>왼쪽 스틱</td><td>이동</td></tr><tr><td>RT · 오른쪽 스틱</td><td>공격</td></tr><tr><td>RB / LT</td><td>기술 1</td></tr><tr><td>Y / LB</td><td>기술 2</td></tr>
        <tr><td>A</td><td>대시</td></tr><tr><td>B · X</td><td>물약 · 상호작용</td></tr><tr><td>십자 ↑</td><td>교회 지도</td></tr><tr><td>Back / Start</td><td>가방 / 일시정지</td></tr></table>
        <p class="tip">📱 <b>터치</b>: 왼쪽 = 조이스틱 · 큰 버튼 = 공격(바라보는 방향) · 기술 버튼은 <b>끌면 그 방향</b>, 공격 버튼은 <b>길게 눌렀다 떼면 모아치기</b> · 위쪽 지도 버튼 = 지도</p></div>
      <div class="box"><h3>⚔️ 공격 — 무기마다 다른 패턴</h3><ul>
        <li><b>3타</b>: 공격을 이어서 누르면 1 · 2 · 3타. 저울은 4타까지 이어집니다.</li>
        <li><b>모으기</b>: 모든 무기에서 공격을 길게 눌렀다가 놓으세요. 큰 칼은 내려찍기, 검은 회전 발도, 활은 관통 사격을 씁니다.</li>
        <li><b>자동 조준</b>(기본 켜짐): 공격할 때 앞쪽 적을 겨눕니다. 터치 = 공격 버튼 옆 조준 버튼 · PC = T · 패드 = 오른쪽 스틱 누르기로 켜고 끔.</li>
        <li><b>대시 직후 공격</b>은 다른 기술이 나갑니다.</li>
        <li>붙어서 때릴수록 강하고 멀리서 맞힐수록 약합니다: <b>큰 칼 &gt; 검 &gt; 완드 &gt; 저울(마법) &gt; 활</b>. 원거리는 피하면서 싸우세요.</li></ul></div>
      <div class="box"><h3>📜 진행</h3><ul>
        <li>교회 하나 = <b>마름모 순례길</b>(방 7개). 아래 입구에서 위의 보스까지, 방마다 <b>↖ ↗ 문</b> 중 하나를 고릅니다. 지도(M)에서 앞의 방 종류를 미리 보고 길을 정하세요.</li>
        <li>방: 전투 · 강한 적 · <b>연무장</b>(정예 전투) · 상인 · 로뎀나무 쉼터(회복) · 브살렐의 공방(장비 강화) · 보물 창고 · 보스.</li>
        <li><b>무기 기술</b> 두 가지를 처음부터 쓸 수 있습니다. 교회 약속을 셋, 여섯 얻으면 기술이 각각 Ⅱ, Ⅲ으로 성장합니다.</li>
        <li><b>연계</b> 기술로 남긴 표식을 기본 공격으로 터뜨리세요. 모은 일격은 폭발 범위와 피해가 커집니다. 소환술사는 완드 마무리를 적중시켜 동료를 부릅니다.</li>
        <li><b>대시</b>는 처음엔 없습니다. 첫 강한 적 · 중간 보스 · 보스를 쓰러뜨리면 <b>독수리 날개</b>를 얻어 해금됩니다.</li>
        <li>교회 2곳을 정화하면 <b>전직</b>(궁수 · 전사 · 마법사 · 소환술사 중 하나, 무기가 바뀜). 보스를 이기면 <b>이기는 자의 약속</b>. 쓰러지면 처음부터지만 <b>달란트</b>로 영구 강화.</li></ul></div></div>
      <button class="btn primary" data-nav data-act="back">확인</button></div>`, { back }, back);
  };
  // 전직 화면: 무기 공격 패턴을 보여 줌
  const ocp = U.classPick;
  U.classPick = function (onPick) {
    ocp.call(this, onPick);
    for (const el of document.querySelectorAll('#ui .ccard')) {
      const id = el.dataset.id, WD = G.WEAPONS[id], sk = el.querySelector('.c-skill');
      if (sk && WD) sk.innerHTML = WD.lines.map(l => `· ${l}`).join('<br>');
    }
    const note = [...document.querySelectorAll('#ui .sub')].pop(); if (note && note.textContent.includes('검의 기억')) note.textContent = '전직하면 새 무기의 고유 기술 두 가지를 익힙니다.';
  };
})();
