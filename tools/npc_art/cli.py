"""Run from Blender: blender -b --python cli.py -- --list"""

import argparse
from datetime import datetime
from pathlib import Path
import sys
import tempfile


if __package__ in (None, ""):
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from npc_art.catalog import LOWER_GARMENTS, PRESETS, read_catalog, select_presets
from npc_art.proportions import FRAMES


def parser():
    tool = argparse.ArgumentParser(description="이기는 자 · NPC 모델 제작 도구")
    tool.add_argument("ids", nargs="*", help="제작할 NPC ID. 생략하면 전체 프리셋을 제작합니다.")
    tool.add_argument("--list", action="store_true", help="NPC ID와 이름을 표시합니다.")
    tool.add_argument("--presets", type=Path, default=PRESETS, help="사용할 NPC 프리셋 JSON")
    tool.add_argument("--output", type=Path, default=Path.home() / "Documents" / "WAO-NPC",
                      help="제작 폴더가 만들어질 위치")
    tool.add_argument("--lighting", choices=("outdoor","dungeon"), default="outdoor", help="블렌더 렌더 조명")
    tool.add_argument("--frame", choices=FRAMES, help="선택 NPC의 기본 체형을 지정한 체형으로 바꿉니다.")
    tool.add_argument("--lower-garment", choices=LOWER_GARMENTS, help="하의를 바지 또는 긴 치마로 지정합니다.")
    tool.add_argument("--no-render", action="store_true", help="PNG 렌더를 생략합니다.")
    tool.add_argument("--game-root", type=Path, help="WAO 게임 폴더를 지정하면 WebGL 미리보기도 만듭니다.")
    tool.add_argument("--run-directory", type=Path, help=argparse.SUPPRESS)
    return tool


def new_run_directory(output):
    output = Path(output).expanduser().resolve()
    output.mkdir(parents=True, exist_ok=True)
    timestamp = datetime.now().strftime('%Y%m%d-%H%M%S')
    return Path(tempfile.mkdtemp(prefix=f"npc-{timestamp}-", dir=output))


def main(arguments):
    cli = parser()
    args = cli.parse_args(arguments)
    try:
        presets = select_presets(read_catalog(args.presets), args.ids)
    except (OSError, ValueError) as error:
        cli.error(str(error))
    if args.list:
        for entry in presets:
            print(f"{entry['id']}\t{entry['name']}", flush=True)
        return
    if args.game_root and not all((args.game_root / name).is_file() for name in ("renderer.js", "world.js")):
        cli.error("renderer.js와 world.js가 들어 있는 WAO 게임 폴더를 지정하세요.")

    try:
        from npc_art.generator import generate_npc
    except ModuleNotFoundError as error:
        if error.name not in {"bpy", "mathutils", "numpy"}:
            raise
        cli.error("Blender의 내장 Python으로 실행하세요. Blender 4.5 LTS를 권장합니다.")

    run = args.run_directory.resolve() if args.run_directory else new_run_directory(args.output)
    print(f"WAO_RUN {run}", flush=True)
    assets = []
    for index, preset in enumerate(presets, 1):
        if args.frame:
            preset = {**preset, "frame": args.frame}
        if args.lower_garment:
            preset = {**preset, "lower_garment": args.lower_garment}
        key = preset["id"]
        print(f"WAO_PROGRESS {index}/{len(presets)} {preset['name']}", flush=True)
        with tempfile.TemporaryDirectory(prefix=f".{key}-", dir=run) as staging:
            temporary_target = Path(staging) / key
            generated = generate_npc(preset, temporary_target, args.lighting, not args.no_render)
            target = run / key
            if target.exists():
                raise FileExistsError(target)
            temporary_target.rename(target)
        assets.append((target / generated.name, preset["name"]))
    if args.game_root:
        from npc_art.field_preview.build import build_preview
        build_preview(args.game_root.resolve(), assets, run / "wao-npc-preview.html")
    print(f"WAO_DONE {len(assets)} {run}", flush=True)


if __name__ == "__main__":
    tokens = sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else sys.argv[1:]
    main(tokens)
