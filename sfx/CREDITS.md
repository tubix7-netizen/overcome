# 배경음과 효과음 출처

이 폴더의 음원은 아래 라이선스에 따라 게임에 사용합니다. 게임 안 **설정 → 음원 출처**에도 같은 표기가 있습니다.

## 배경음

모든 곡은 시작과 끝을 겹쳐 이음매 없이 반복되게 굽고(도입부는 처음 한 번만 재생), 곡마다 음량(LUFS)을 맞춘 뒤 AAC로 인코딩했습니다. `sfx/`는 웹판용(44.1kHz 96kbps), `sfx/lite/`는 단일 파일 오프라인판용으로 더 짧고 가볍게(32kHz 48kbps) 만든 판입니다.

| 파일 | 쓰이는 곳 | 원본 · 라이선스 |
| --- | --- | --- |
| music-title.m4a | 타이틀·기록·편지·환상·결말 | "Agnus Dei X" Kevin MacLeod (incompetech.com) · CC BY 4.0 |
| music-village.m4a | 순례자의 마을·상점·대장간 | "Jesu, Joy of Man's Desiring" Kevin MacLeod (incompetech.com) · CC BY 4.0 |
| music-camp.m4a | 로뎀나무 휴식처·내 집 | "Lasting Hope" Kevin MacLeod (incompetech.com) · CC BY 4.0 |
| music-explore.m4a | 에베소·버가모·사데·라오디게아 성소 탐험, 밧모섬 | "Gregorian Chant" Kevin MacLeod (incompetech.com) · CC BY 4.0 |
| music-explore2.m4a | 서머나·두아디라·빌라델비아와 내면 성소 탐험 | "Lord of the Land" Kevin MacLeod (incompetech.com) · CC BY 4.0 |
| music-battle.m4a | 일반·정예 전투 | "Five Armies" Kevin MacLeod (incompetech.com) · CC BY 4.0 |
| music-battle2.m4a | 버가모·사데·라오디게아와 내면 전투 | "Curse of the Scarab" Kevin MacLeod (incompetech.com) · CC BY 4.0 |
| music-boss.m4a | 보스전 | "Fantasy Choir 2" cesisco · [OpenGameArt](https://opengameart.org/content/fantasy-choir-3-orchestral-pieces) · CC0 |
| music-finale.m4a | 내면 성소의 마지막 보스전 | "Final Battle of the Dark Wizards" Kevin MacLeod (incompetech.com) · CC BY 4.0 |

Kevin MacLeod 곡 표기: "곡명" Kevin MacLeod (incompetech.com) Licensed under Creative Commons: By Attribution 4.0 License http://creativecommons.org/licenses/by/4.0/

## 환경음

장소마다 아주 작게 깔리는 반복음입니다. 끝과 시작을 2.5초 겹쳐 이음매 없이 만들었고, 한쪽 채널만 있는 녹음은 오른쪽 귀에 반 바퀴 늦게 들려 넓게 퍼지게 했습니다. 오프라인판(`sfx/lite/`)은 30초 이하의 모노판이며, 게임이 두 귀에 반 바퀴 어긋나게 나눠 재생합니다.

| 파일 | 쓰이는 곳 | 원본 |
| --- | --- | --- |
| amb-village.m4a | 마을 (바람과 새) | WINDVege_LightWindTreesBirds_LOOP_01 · Oculus Audio Pack 01 |
| amb-camp.m4a | 로뎀나무 휴식처 (밤벌레와 모닥불) | AMBForst_Night_LOOP_01 · Oculus Audio Pack 01 + Fireplace Sound loop · PagDev [OpenGameArt](https://opengameart.org/content/fireplace-sound-loop) CC0 |
| amb-home.m4a | 내 집 (난롯불) | Fireplace Sound loop · PagDev (CC0) + AMBHome_RoomTone_LOOP_01 · Oculus Audio Pack 01 |
| amb-shore.m4a | 밧모섬 (파도와 자갈) | AMBSea_BeachWavesStonesBirds_LOOP_01 · Oculus Audio Pack 01 |
| amb-ruins.m4a | 일곱 교회의 성소와 전투방 (바람) | Mild Wind Background Noise · Bashar3A [OpenGameArt](https://opengameart.org/content/mild-wind-background-noise) CC0 |
| amb-dark.m4a | 내면 성소·바벨론·영의 땅 (낮은 울림) | DSGNDron_DroneCreepy_OS_02 · Oculus Audio Pack 01 |

## 새 효과음

Oculus Audio Pack 01 표기: "Oculus Audio Pack 01" by Oculus VR, LLC (https://developers.meta.com/vr/downloads/package/oculus-audio-pack-1/), licensed under CC BY 4.0. Files renamed to the UCS naming convention; OGG previews transcoded from the original WAVs. (사본: [facebookincubator/Meta-open-sound](https://github.com/facebookincubator/Meta-open-sound)) 이 게임에서는 필요한 부분만 잘라 내고 저음을 다듬고 음량을 맞춘 뒤 AAC로 인코딩했습니다.

| 파일 | 쓰이는 곳 | 원본 |
| --- | --- | --- |
| thud1~4 | 적중의 몸통 울림 (밝은 hit 위에 겹침) | FGHTImpt_PunchRegular_OS_01·02·05·06 · Oculus |
| heavy1~3 | 강한 타격·마무리 일격 | FGHTImpt_PunchHarder_OS_02·03, FGHTImpt_PunchHardest_OS_01 · Oculus |
| clash1~4 | 쳐내기·막기·치명타의 쇳소리 | Medieval sound effects - Weapon impacts · MedicineStorm [OpenGameArt](https://opengameart.org/content/medieval-sound-effects-weapon-impacts) CC0 (칼날끼리 부딪는 한 번씩을 잘라 냄) |
| metal1~2 | 갑옷 입은 적(파수꾼·발락·열 왕) 적중 | METLImpt_MetalHitSurface_OS_03·05 · Oculus |
| swish1~3 | 큰 칼·마무리 휘두름, 일반 적이 흩어질 때 | SWSH_Swoosh_OS_01·03·06 · Oculus |
| whoosh1~3 | 대시·회피 | WHSH_WhooshMedium_OS_01~03 · Oculus |
| gear1~3 | 대시·회피의 옷과 장비 스침 | CLOTHMvmt_MovementWithGear_OS_01~03 · Oculus |
| spell1~2 | 저울·지팡이 주문과 기술 | MAGSpel_MagicSpell_OS_01·02 · Oculus |
| beast1~2 | 용·뱀이 쓰러질 때 | CREAMnstr_CreatureCreepy_OS_02·03 · Oculus |
| whisper | 그림자·유령 같은 영들이 떠날 때 | VOXWhsp_WhispersCreepy_OS_01 · Oculus |
| doom1~2 | 보스의 큰 공격 예고·보스 쓰러짐 | DSGNImpt_ImpactCreepyReverb_OS_01·03 · Oculus |
| victory | 보스 정복 | MUSCStngr_VictoryOrchestral_OS_02 · Oculus |
| fanfare | 방 정복 | MUSCStngr_LevelUpOrchestral_OS_01 · Oculus |
| loss | 순례자가 쓰러짐 | MUSCStngr_LossOrchestral_OS_01 · Oculus |
| powerup | 궁극기 준비 | UIMisc_Powerup_OS_01 · Oculus |
| chime | 희귀 사건·전설 장비 반짝임 | UIMisc_BelltreeUp_OS_01 · Oculus |
| book · page | 프롤로그 편지·기록 | OBJBook_BookOpen_OS_02, PAPRHndl_BookPageTurns_OS_01 · Oculus |
| coin2 | 골드 (coin과 번갈아) | OBJCoin_CoinDrop_OS_01 · Oculus |
| unlock | 보물 상자 열쇠 | MECHLock_DoorUnlockKey_OS_01 · Oculus |
| neigh | 말에 오를 때 가끔 | ANMLHors_HorseNeigh_OS_01 · Oculus |
| woodthud | 나무 상자 파괴의 묵직한 바닥 울림 | WOODImpt_LargeWoodDrop_OS_01 · Oculus |
| step-dirt1~4 | 마을·밧모섬·휴식처 흙길 발소리 | FEETHmn_ShoeDirtWalk_OS_01·02·03·05 · Oculus |
| step-stone1~4 · run-stone1~3 | 교회 돌바닥 발소리 (걷기·달리기) | FEETHmn_ShoeConcreteWalk_OS_01·02·04·05, FEETHmn_ShoeConcreteRun_OS_01·03·04 · Oculus |
| step-wood1~4 | 내 집 마루 발소리 | FEETHmn_ShoeWoodWalk_OS_01~04 · Oculus |

## 이어 쓰는 효과음 (Pixabay Content License)

[Pixabay Content License](https://pixabay.com/service/license-summary/)에 따라 사용합니다.

| 파일 | 쓰이는 곳 | 원본 (Pixabay ID · 제목 · 올린 사람) |
| --- | --- | --- |
| swing1~3 | 무기 휘두르기 | [7174](https://pixabay.com/sound-effects/film-special-effects-sword-swipes-7174/) Sword Swipes · freesound_community |
| hit1 | 적 타격 | [266309](https://pixabay.com/sound-effects/film-special-effects-hit-flesh-02-266309/) Hit Flesh 02 · u_xjrmmgxfru |
| hit2 | 적 타격 | [266308](https://pixabay.com/sound-effects/film-special-effects-hit-flesh-03-266308/) Hit Flesh 03 · u_xjrmmgxfru |
| hit3 | 적 타격 | [266311](https://pixabay.com/sound-effects/film-special-effects-hit-flesh-01-266311/) Hit Flesh 01 · u_xjrmmgxfru |
| hurt | 주인공 피격 | [372473](https://pixabay.com/sound-effects/film-special-effects-impact-thud-372473/) Impact Thud · DRAGON-STUDIO |
| charge1 | 모으는 중 (1·2단계, 빛이 모이는 소리) | [344127](https://pixabay.com/sound-effects/film-special-effects-flare-fx-344127/) Flare FX · SoundReality |
| charge3 | 모으기 완료 (빛이 번쩍 + 칼날 울림) | [344127](https://pixabay.com/sound-effects/film-special-effects-flare-fx-344127/) Flare FX · SoundReality + [540335](https://pixabay.com/sound-effects/film-special-effects-roman-soldier-sword-540335/) Roman Soldier Sword · Jerryblessed |
| slash | 모아치기 발동 (검·큰 칼) | [185432](https://pixabay.com/sound-effects/film-special-effects-sword-slash-and-swing-185432/) Sword Slash and Swing · DavidDumaisAudio + [450242](https://pixabay.com/sound-effects/heavy-greatsword-slash-in-the-air-1-450242/) Heavy greatsword slash in the air (1) · Yodguard |
| warning | 원거리 적 공격 예고 | [186628](https://pixabay.com/sound-effects/film-special-effects-magic-charge-mana-2-186628/) Magic charge mana 2 · FxProSound |
| windup | 근접 적 공격 예고 | [357574](https://pixabay.com/sound-effects/film-special-effects-draw-sword-357574/) Draw sword · KoiRoylers |
| dash | 대시·돌진 | [382724](https://pixabay.com/sound-effects/film-special-effects-simple-whoosh-382724/) Simple Whoosh · DRAGON-STUDIO |
| skill | 기술 | [228342](https://pixabay.com/sound-effects/film-special-effects-elemental-magic-spell-impact-outgoing-228342/) Elemental Magic Spell Impact Outgoing · RescopicSound |
| block | 막기·벽 충돌 | [143940](https://pixabay.com/sound-effects/film-special-effects-shield-block-shortsword-143940/) Shield Block Shortsword · SectionSound |
| fire | 불 | [179125](https://pixabay.com/sound-effects/film-special-effects-fireball-whoosh-1-179125/) Fireball Whoosh 1 · floraphonic |
| steam | 증기 | [386157](https://pixabay.com/sound-effects/film-special-effects-steam-hissing-386157/) Steam Hissing · DRAGON-STUDIO |
| shock | 번개 | [386163](https://pixabay.com/sound-effects/film-special-effects-lightning-spell-386163/) Lightning Spell · DRAGON-STUDIO |
| frost | 얼음 | [499662](https://pixabay.com/sound-effects/film-special-effects-frost-spell-impact-499662/) Frost Spell Impact · DRAGON-STUDIO |
| fall | 추락·쓰러짐 | [352725](https://pixabay.com/sound-effects/film-special-effects-fast-body-fall-impact-352725/) Fast Body Fall Impact · Universfield |
| mount | 말 타기 | [123780](https://pixabay.com/sound-effects/nature-horse-neigh-123780/) Horse Neigh · Universfield |
| hoof1~2 | 말 타고 걷기 | [123782](https://pixabay.com/sound-effects/nature-horse-walking-123782/) Horse Walking · Universfield |
| gallop1~2 | 말 타고 달리기 | [339737](https://pixabay.com/sound-effects/nature-horse-galloping-339737/) Horse Galloping · DRAGON-STUDIO |
| open | 방 문 열림 | [102748](https://pixabay.com/sound-effects/film-special-effects-tomb-door-open-stone-scrape-102748/) Tomb Door Open, Stone Scrape · freesound_community |
| coin | 골드 | [36030](https://pixabay.com/sound-effects/film-special-effects-coins27-36030/) Coins27 · freesound_community |
| pickup | 장비·유물 줍기 | [540193](https://pixabay.com/sound-effects/film-special-effects-item-pickup-3-540193/) Item Pickup (3) · Yodguard |
| gift | 축복·구매·물약·강화 | [638343](https://pixabay.com/sound-effects/film-special-effects-heal-restore-638343/) Heal Restore · Chisper |
| event | 보물·이벤트 | [638338](https://pixabay.com/sound-effects/film-special-effects-treasure-chest-reveal-638338/) Treasure Chest Reveal · Chisper |
| travel | 순례 출발 | [567191](https://pixabay.com/sound-effects/film-special-effects-slow-swoosh-567191/) Slow Swoosh · Universfield |
| interact1 | 메뉴 선택·상호작용 (종이 넘김) | [336933](https://pixabay.com/sound-effects/film-special-effects-turn-a-page-336933/) Turn a Page · CreatorsHome |
| interact2 | 메뉴 선택·상호작용 (종이 넘김) | [102978](https://pixabay.com/sound-effects/film-special-effects-pageturn-102978/) PageTurn · freesound_community |
| horn | 보스 등장·프롤로그 나팔 | [98247](https://pixabay.com/sound-effects/musical-shofar-blast-medium-length-two-tone-98247/) shofar blast medium length two tone · freesound_community |
| shore | 프롤로그 밧모섬 파도 | [376898](https://pixabay.com/sound-effects/nature-ocean-waves-376898/) Ocean Waves · DRAGON-STUDIO |
| vision | 결말 | [322708](https://pixabay.com/sound-effects/musical-heavenly-choir-of-angels-322708/) Heavenly Choir Of Angels · JesusChristIsGod |
| scribe | 프롤로그 기록 | [263222](https://pixabay.com/sound-effects/film-special-effects-writing-on-paper-263222/) Writing on paper · Kuzu420 |
| letter | 프롤로그 편지 | [8538](https://pixabay.com/sound-effects/household-buch-8538/) Buch · DCPixelwelt |
| bow-release.mp3 | 활 공격 | Arrow Release from Bow Sound Effect · masirez [Pixabay 304271](https://pixabay.com/sound-effects/film-special-effects-arrow-release-from-bow-sound-effect-string-snap-and-projectile-304271/) |
| break-wood.mp3 | 나무 상자 파괴 | Crate Break 1 · freesound_community [Pixabay 93926](https://pixabay.com/sound-effects/film-special-effects-crate-break-1-93926/) |
| break-clay.mp3 | 항아리 파괴 | BreakingVase01 · freesound_community [Pixabay 88081](https://pixabay.com/sound-effects/film-special-effects-breakingvase01-88081/) |

## 게임 안에서 하는 처리
`sound.js`가 불러온 뒤에 다음을 적용합니다. 원본 파일은 그대로입니다.
- 배경음은 도입부를 한 번 들려준 뒤 측정한 반복 지점부터 이어 돌고, 다시 찾아오면 멈췄던 자리부터 이어 갑니다.
- 장소에 따라 환경음과 잔향이 바뀝니다. 교회 성소는 길고 어두운 돌 회랑의 잔향, 마을·집·휴식처는 짧은 방 울림을 씁니다. 잔향은 게임이 직접 만든 임펄스 응답으로 계산합니다.
- 발소리는 땅에 따라 흙·돌·마루로 바뀝니다.
- 적중은 녹음된 몸통 울림과 밝은 타격음, 무기마다 다른 짧은 합성음을 겹칩니다. 녹음이 아직 불러와지지 않았으면 합성음이 혼자 소리를 내고, 불러온 뒤에는 한발 물러섭니다.
- 항아리·활·순례 출발 등 앞부분에 무음이 있는 효과음은 그만큼 건너뛰어 동작과 동시에 들립니다.

## 바꾸는 법
같은 파일명과 포맷으로 교체한 뒤 `npm run build`를 실행하면 오프라인판에도 반영됩니다. 오프라인판은 `sfx/lite/`에 같은 이름의 파일이 있으면 그 파일을 씁니다. 배경음 반복 지점(`loopStarts`), 장면별 음악·환경음·잔향, 효과음 음량은 `sound.js`에서 조절합니다.
