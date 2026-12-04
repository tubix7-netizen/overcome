"""Validate and select recipe presets without depending on Blender."""

import json
from pathlib import Path
import re

from .proportions import FRAMES


PRESETS = Path(__file__).with_name("presets.json")
SLUG = re.compile(r"[a-z0-9]+(?:-[a-z0-9]+)*")
COLOR = re.compile(r"[0-9a-fA-F]{6}")
OUTFITS = {"pilgrim", "elder", "smith", "guard", "villager", "scribe", "merchant", "clergy"}
LOWER_GARMENTS = {
    "trousers": ("바지", "기존 바지와 짧은 튜닉"),
    "long-skirt": ("긴 치마", "발목까지 오는 겹자락 치마"),
}
PALETTE_KEYS = {"flax", "mantle", "scarf", "leather", "pants"}
FACE_CHOICES = {
    "age": {"young", "adult", "elder"},
    "beard": {"none", "short", "long"},
    "hair_style": {"swept", "long", "short"},
}


def read_catalog(path=PRESETS):
    source = json.loads(Path(path).read_text(encoding="utf-8"))
    if not isinstance(source, dict) or not isinstance(source.get("characters"), list):
        raise ValueError("프리셋 파일은 characters 목록을 포함해야 합니다.")
    presets = {}
    for preset in source["characters"]:
        if not isinstance(preset, dict):
            raise ValueError("NPC 프리셋은 JSON 객체여야 합니다.")
        key = preset.get("id")
        if not isinstance(key, str) or not SLUG.fullmatch(key) or key in presets:
            raise ValueError(f"중복되었거나 잘못된 NPC ID: {key!r}")
        name = preset.get("name")
        if not isinstance(name, str) or not name.strip():
            raise ValueError(f"{key}: NPC 이름을 입력하세요.")
        if preset.get("body") not in ("brother", "sister"):
            raise ValueError(f"{key}: body는 brother 또는 sister여야 합니다.")
        if not isinstance(preset.get("outfit"), str) or preset["outfit"] not in OUTFITS:
            raise ValueError(f"{key}: 사용할 수 없는 outfit입니다.")
        for factor, minimum, maximum in (("height", .85, 1.15), ("width", .80, 1.28)):
            value = preset.get(factor, 1)
            if type(value) not in {int, float} or not minimum <= value <= maximum:
                raise ValueError(f"{key}: {factor}는 {minimum}–{maximum} 범위의 수치여야 합니다.")
        frame = preset.get("frame")
        if frame is not None and (not isinstance(frame, str) or frame not in FRAMES):
            raise ValueError(f"{key}: 사용할 수 없는 frame입니다.")
        lower_garment = preset.get("lower_garment")
        if lower_garment is not None and (not isinstance(lower_garment, str) or lower_garment not in LOWER_GARMENTS):
            raise ValueError(f"{key}: 사용할 수 없는 lower_garment입니다.")
        face = preset.get("face", {})
        palette = preset.get("colors", {})
        if not isinstance(face, dict) or not isinstance(palette, dict):
            raise ValueError(f"{key}: face와 colors는 JSON 객체여야 합니다.")
        if set(face) - {"skin", "hair", *FACE_CHOICES} or set(palette) - PALETTE_KEYS:
            raise ValueError(f"{key}: 알 수 없는 얼굴 또는 의상 설정이 있습니다.")
        for label, value in face.items():
            if label in FACE_CHOICES and (not isinstance(value, str) or value not in FACE_CHOICES[label]):
                raise ValueError(f"{key}: 사용할 수 없는 face.{label}입니다.")
        for label, value in {**palette, **{tag: face[tag] for tag in ("skin", "hair") if tag in face}}.items():
            if not isinstance(value, str) or not COLOR.fullmatch(value):
                raise ValueError(f"{key}: {label} 색은 6자리 RGB HEX로 입력하세요.")
        presets[key] = preset
    if not presets:
        raise ValueError("NPC 프리셋이 비어 있습니다.")
    return presets


def select_presets(catalog, requested):
    if not requested:
        return list(catalog.values())
    unknown = sorted(set(requested) - catalog.keys())
    if unknown:
        raise ValueError(f"등록되지 않은 NPC ID: {', '.join(unknown)}")
    return [catalog[key] for key in dict.fromkeys(requested)]


def lower_garment_for(preset):
    default = "long-skirt" if preset["body"] == "sister" else "trousers"
    return preset.get("lower_garment") or default
