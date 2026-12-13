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
UPLOAD_LIMIT = 16 * 1024 * 1024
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
    # Gzip can reuse JS tokens at any offset in a percent-encoded URL.
    # Base64 often looks shorter before packing but breaks those matches.
    modules[name] = "data:text/javascript;charset=utf-8," + quote(code, safe="!$&'()*+,-./:;=@[]_~")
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


def packed_page(html):
    packed = gzip.compress(html, mtime=0)
    # Replace '<' with a character outside Python's Base85 alphabet so the
    # payload cannot enter HTML's script escape or end-tag states.
    # Base85 builds a temporary Python object per four bytes. Bound peak
    # memory by splitting on complete words, with padding only at the end.
    block = 256 * 1024
    payload = b"".join(base64.b85encode(packed[i:i + block], pad=True)
                       for i in range(0, len(packed), block)).decode("ascii").replace("<", ".")
    return ('''<!doctype html>
<html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>WAO</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#101820;color:#eee2c8;font:1rem system-ui}p{padding:1.5rem;text-align:center}</style>
<p id="wao-load" role="status">오프라인 게임을 여는 중입니다.</p>
<script type="application/octet-stream" id="wao-package" data-size="'''
            + str(len(packed)) + '">' + payload + '''</script>
<script>
function unpackWAO(text,size){
  const digits="0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz!#$%&()*+-;.=>?@^_`{|}~";
  const lookup=new Uint8Array(128);
  for(let i=0;i<digits.length;i++)lookup[digits.charCodeAt(i)]=i;
  const bytes=new Uint8Array(text.length/5*4);
  for(let i=0,j=0;i<text.length;i+=5,j+=4){
    let word=0;
    for(let k=0;k<5;k++)word=word*85+lookup[text.charCodeAt(i+k)];
    bytes[j]=word>>>24;bytes[j+1]=word>>>16;bytes[j+2]=word>>>8;bytes[j+3]=word;
  }
  return bytes.subarray(0,size);
}
(async()=>{
  const status=document.getElementById('wao-load');
  if(typeof DecompressionStream!=='function'){
    status.textContent='최신 Safari, Chrome 또는 Firefox에서 오프라인 게임을 열어 주세요.';
    return;
  }
  const payload=document.getElementById('wao-package');
  const stream=new Blob([unpackWAO(payload.textContent,Number(payload.dataset.size))]).stream();
  payload.remove();
  const html=await new Response(stream.pipeThrough(new DecompressionStream('gzip'))).text();
  document.open();
  document.write(html);
  document.close();
})().catch(()=>{
  const status=document.getElementById('wao-load');
  if(status)status.textContent='오프라인 게임을 열지 못했습니다. 파일을 새로 열어 주세요.';
});
</script></html>
''').encode("utf-8")


def build():
    entry = register_module(ROOT / "app.js")
    imports = json.dumps({"imports": modules}, separators=(",", ":"))
    # The same recordings ship in the hosted and offline editions.
    clips = {p.stem: resource(p.relative_to(ROOT).as_posix(),
                              pack_music=p.stem.startswith("music-") and p.suffix == ".m4a")
             for p in sorted((ROOT / "sfx").iterdir())
             if p.suffix in {".m4a", ".mp3"}}
    art = {'./' + p.relative_to(ROOT).as_posix(): resource(p.relative_to(ROOT).as_posix())
           for p in sorted((ROOT / "assets" / "visions").glob("portrait-*.webp"))}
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
    content = html.encode("utf-8")
    if len(content) > UPLOAD_LIMIT:
        content = min(content, packed_page(content), key=len)
    OUTPUT.write_bytes(content)
    print(f"{OUTPUT.name}: {len(modules)} modules, {OUTPUT.stat().st_size:,} bytes")


if __name__ == "__main__":
    build()
