"""Produce the mobile game's single-file edition with Python's standard library."""
import base64
import gzip
import json
import mimetypes
import re
from pathlib import Path
from urllib.parse import quote


ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "WAO-Play.html"
MODULE_REFERENCE = re.compile(r"""(\bfrom\s*|\bimport\s*)(['"])(\./[^'"?]+\.js)(?:\?[^'"]*)?\2""")
LOCAL_STYLE = re.compile(r'<link rel="stylesheet" href="((?:\./)?[^"/:?]+\.css)(?:\?[^"\s]*)?"\s*/?>')
modules = {}


def data_url(data, mime):
    return f"data:{mime};base64," + base64.b64encode(data).decode("ascii")


def register_module(path):
    name = "wao/" + path.relative_to(ROOT).as_posix()
    if name in modules:
        return name
    modules[name] = None

    def rewrite(match):
        dependency = (path.parent / match[3]).resolve()
        return match[1] + json.dumps(register_module(dependency))

    code = MODULE_REFERENCE.sub(rewrite, path.read_text(encoding="utf-8"))
    mime = "text/javascript;charset=utf-8"
    encoded = data_url(code.encode(), mime)
    # Generated meshes already contain base64. Escaping their JS wrapper
    # avoids a second layer of encoding while keeping import-map URLs valid.
    escaped = f"data:{mime}," + quote(code, safe="!$&()*+,-./:;=@[]_~")
    modules[name] = min(encoded, escaped, key=len)
    return name


def resource(path, *, pack_music=False):
    if path.startswith(("#", "data:")):
        return path
    file = (ROOT / path.partition("?")[0]).resolve()
    if not file.is_relative_to(ROOT):
        raise ValueError(f"Resource outside game root: {path}")
    data = file.read_bytes()
    if pack_music and len(data) >= 512 * 1024:
        packed = gzip.compress(data, mtime=0)
        if len(data) - len(packed) >= 12 * 1024:
            return data_url(packed, "application/gzip")
    return data_url(data, mimetypes.guess_type(file)[0] or "application/octet-stream")


def build():
    entry = register_module(ROOT / "app.js")
    imports = json.dumps({"imports": modules}, separators=(",", ":"))
    # The same recordings ship in the hosted and offline editions.
    clips = {p.stem: resource(p.relative_to(ROOT).as_posix(),
                              pack_music=p.stem.startswith("music-") and p.suffix == ".m4a")
             for p in sorted((ROOT / "sfx").iterdir())
             if p.suffix in {".m4a", ".mp3"}}
    art = {'./' + p.relative_to(ROOT).as_posix(): resource(p.relative_to(ROOT).as_posix())
           for p in sorted((ROOT / "assets" / "visions").glob("*.jpg"))}
    materials = {"stone": resource("assets/materials/stone-surface.webp")}
    globals_to_pack = {"WAO_SFX": clips, "WAO_ART": art, "WAO_MATERIALS": materials}
    packed = "".join(f'<script>globalThis.{name}={json.dumps(data, separators=(",", ":"))};</script>\n'
                     for name, data in globals_to_pack.items() if data)
    inline = packed + f'<script type="importmap">{imports}</script>\n<script type="module">import "{entry}";</script>'
    html = (ROOT / "index.html").read_text(encoding="utf-8")
    html = re.sub(r'<script id="wao-deployment" type="importmap">.*?</script>\s*', '', html, flags=re.DOTALL)
    def inline_css(match):
        css = (ROOT / match[1]).read_text(encoding="utf-8")
        css = re.sub(r"""url\((['"]?)([^'")]+)\1\)""", lambda m: f'url("{resource(m[2])}")', css)
        return "<style>" + css + "</style>"

    html, n = LOCAL_STYLE.subn(inline_css, html)
    if not n:
        raise ValueError("Missing game stylesheet")
    html, n = re.subn(r'<script type="module" src="(?:\./)?app\.js(?:\?[^"\s]*)?"></script>', lambda m: inline, html)
    if n != 1:
        raise ValueError("Missing main module")
    html = re.sub(r'(<img\b[^>]*?\bsrc=")([^"]+)(")', lambda m: m[1]+resource(m[2])+m[3], html)
    # The local file has no web-app install scope. Keep its browser tab icon.
    html = re.sub(r'<link rel="(?:manifest|apple-touch-icon)"[^>]*>\s*', '', html)
    html = re.sub(r'(<link rel="icon"[^>]*?href=")([^"]+)(")', lambda m: m[1]+resource(m[2])+m[3], html)
    OUTPUT.write_text(html, encoding="utf-8")
    print(f"{OUTPUT.name}: {len(modules)} modules, {OUTPUT.stat().st_size:,} bytes")


if __name__ == "__main__":
    build()
