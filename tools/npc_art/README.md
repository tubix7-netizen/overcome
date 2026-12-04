# 이기는 자 · NPC 제작 도구

순례자 v1.7 모델의 얼굴 채색, 툰 조명, 직조 천과 가죽 재질을 다른 인간형 캐릭터에 적용하는 Blender 4.5 LTS용 도구입니다. 에스라, 우리, 하나냐, 안디바, 데메드리오, 엘루마 등을 포함한 46개 프리셋이 들어 있습니다.

## Blender에서 열기

1. 게임 폴더에서 `python3 -m zipfile -c WAO-NPC-Workshop-v1.8.zip tools/npc_art`를 실행해 애드온 파일을 만듭니다. Blender 환경설정의 **애드온**에서 **디스크에서 설치**를 선택하고 만든 ZIP을 설치해 활성화합니다.
2. 3D 뷰포트에서 `N`을 눌러 **WAO NPC** 탭을 엽니다.
3. NPC, **체형**, **하의**, **쉼터** 또는 **던전** 조명을 고른 뒤 **선택 NPC 제작**을 누릅니다. **NPC 기본값**을 선택하면 인물별로 지정한 체형이 적용됩니다. 전체 목록은 **전체 프리셋 제작**으로 내보낼 수 있습니다. 여성 프리셋의 기본 하의는 긴 치마입니다.
4. **결과 폴더 열기**에서 캐릭터별 `.blend`, `.glb`, 렌더 `.png`를 확인합니다.

**WAO 게임 폴더**에는 `renderer.js`와 `world.js`가 있는 게임 저장소 폴더를 지정할 수 있습니다. 이 설정을 사용하면 마을 쉼터와 에베소에서 장면과 모델을 바꿔 볼 수 있는 `wao-npc-preview.html`도 만들어집니다. **얼굴 확대**를 눌러 얼굴을 가까이 보고, 화면을 드래그해 모델을 돌릴 수 있습니다.

결과는 지정한 위치의 새 제작 폴더에 저장됩니다. GLB에는 공용 18본 리그, 얼굴 채색, UV와 텍스처가 포함되어 있습니다. Blender 조명은 원본과 렌더 미리보기에서 확인할 수 있습니다.

## macOS에서 일괄 제작

Blender를 설치했다면 게임의 `tools/WAO-NPC-Make.command`를 더블클릭해 전체 프리셋을 제작할 수 있습니다. 결과는 게임 폴더 옆 `npc-art-output`에 저장됩니다.

터미널에서는 원하는 NPC ID만 넣어 제작하거나 목록을 확인할 수 있습니다.

```sh
./tools/WAO-NPC-Make.command ezra uri hananiah guard
./tools/WAO-NPC-Make.command --list
./tools/WAO-NPC-Make.command --lighting dungeon traveler merchant
./tools/WAO-NPC-Make.command --frame sturdy uri
./tools/WAO-NPC-Make.command --lower-garment long-skirt pilgrim-sister
```

Blender에 별도 설치 경로가 있다면 `BLENDER_BIN`에 실행 파일을 지정할 수 있습니다. `--no-render`를 넣으면 PNG 렌더를 생략합니다.

Blender 없이 목록만 확인하려면 `python3 tools/npc_art/cli.py --list`를 실행하세요. macOS 런처 대신 Blender를 직접 실행할 수도 있습니다.

```sh
blender -b --factory-startup --python-exit-code 1 -P tools/npc_art/cli.py -- --game-root . --output ../npc-art-output --no-render ezra
```

## NPC 추가와 외형 수정

기본값은 `presets.json`에 저장돼 있습니다. 항목 하나를 복사해 새 ID, 이름, 체형과 색을 지정합니다. 원본과 다른 위치에 목록을 저장했을 때는 `--presets 목록.json`으로 불러올 수 있습니다.

- `outfit`으로 순례복, 장로복, 대장장이 앞치마, 파수꾼 방패, 주민복, 기록자복, 상인복, 성직자복을 선택합니다.
- `face`에서 피부색, 머리색, 연령, 헤어스타일과 수염을 고릅니다.
- `colors`에서 린넨, 망토, 스카프, 가죽, 바지의 색을 6자리 RGB HEX로 지정합니다.
- `frame`은 균형형 `balanced`, 마른 체형 `slender`, 다부진 체형 `sturdy`, 넉넉한 체형 `full` 중에서 고릅니다. 어깨, 가슴, 허리, 골반과 팔다리의 비율이 함께 바뀝니다. 기존 프리셋에서 이 항목을 생략하면 역할과 연령에 맞는 기본값이 적용됩니다.
- `lower_garment`에서 긴 치마 `long-skirt`와 바지 `trousers`를 선택할 수 있습니다.
- `height`와 `width`는 전체 키와 너비 배율입니다. 키는 0.85–1.15, 너비는 0.80–1.28을 지원합니다.

## 게임용 메시 갱신

게임 저장소의 `tools/build_character_meshes.py`를 Blender에서 실행하면 얼굴 채색과 메시를 필드용과 근접용으로 각각 생성합니다. 이 명령은 저장소의 `wao-character-meshes.js`와 `wao-character-paint-*.js`를 갱신합니다. 게임은 이 메시를 기존 캐릭터의 움직이는 관절에 붙입니다. 기본 순례복의 어깨 망토와 자매의 긴 치마도 함께 내보냅니다. 장비와 생물형 보스는 플레이 중 게임의 모델 코드로 그립니다.

```sh
blender -b -t 2 --python-exit-code 1 -P tools/build_character_meshes.py
python3 tools/build_offline.py
```
