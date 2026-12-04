#!/bin/zsh
set -eu

tool_dir="$(cd -- "$(dirname -- "$0")" && pwd)"
game_dir="$(dirname -- "$tool_dir")"
npc_blender="${BLENDER_BIN:-}"
if [[ -z "$npc_blender" ]]; then
  for npc_candidate in "/Applications/Blender.app/Contents/MacOS/Blender" "$HOME/Applications/Blender.app/Contents/MacOS/Blender"; do
    if [[ -x "$npc_candidate" ]]; then
      npc_blender="$npc_candidate"
      break
    fi
  done
fi
if [[ -z "$npc_blender" ]]; then
  npc_blender="$(command -v blender || true)"
fi
if [[ -z "$npc_blender" || ! -x "$npc_blender" ]]; then
  print -u2 "Blender 4.5 LTS를 설치하거나 BLENDER_BIN에 Blender 실행 파일을 지정하세요."
  exit 1
fi
exec "$npc_blender" -b --factory-startup --python-exit-code 1 --python "$tool_dir/npc_art/cli.py" -- \
  --output "$(dirname -- "$game_dir")/npc-art-output" --game-root "$game_dir" "$@"
