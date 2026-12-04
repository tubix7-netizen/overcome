"""Bundle WAO's field renderer and generated NPCs into an offline HTML preview."""

import base64
from html import escape
import json
from mimetypes import guess_type
from pathlib import Path
import re


TEMPLATES = Path(__file__).resolve().parent
JS_IMPORT = re.compile(r'''(\bfrom\s*|\bimport\s*)(['"])(\.{1,2}/[^'"?]+\.js)(?:\?[^'"]*)?\2''')
MODULE_ASSET = re.compile(r'''new\s+URL\((['"])(\.{1,2}/[^'"]+)\1,\s*import\.meta\.url\)\.href''')
TOKEN = re.compile(r'__(IMPORT_MAP|ASSETS|NPC_OPTIONS|FIELD_SCRIPT)__')
MODULES = ('renderer.js', 'field-camera.js', 'world.js', 'scenery.js', 'world-vfx.js')


def _base64(data):
    return base64.b64encode(data).decode('ascii')


def _replace_renderer_fragment(source, original, replacement):
    if source.count(original) != 1:
        raise ValueError('The WAO renderer has changed and its NPC preview adapter needs updating.')
    return source.replace(original, replacement, 1)


def _patch_renderer(source):
    # Keep the game shader and lighting. Adapt its mesh input for the GLB's
    # painted albedo only for versions without native per-vertex paint.
    packed_mode = '\nexport const previewMeshColors = "packed";\n'
    if re.search(r'\bcolor\s+instanceof\s+Uint32Array\b', source):
        return source + packed_mode
    if 'const m=this.m,col=packedColor(...rgb(color)),surface=surfaces[material]||1;' in source:
        source = _replace_renderer_fragment(
            source,
            'const m=this.m,col=packedColor(...rgb(color)),surface=surfaces[material]||1;',
            'const m=this.m,paint=color instanceof Uint32Array;\n'
            '    const col=paint?0:packedColor(...rgb(color)),surface=surfaces[material]||1;',
        )
        source = _replace_renderer_fragment(source, 'bytes[start+3]=col;',
                                            'bytes[start+3]=paint?color[j]:col;')
        return source + packed_mode

    # The earlier renderer expects three unpacked channels per vertex and its
    # material table predates the current illustrated-actor shader.
    changes = (
        ('const m=this.m,col=rgb(color),surface=surfaces[material]||1;',
         'const m=this.m,paint=ArrayBuffer.isView(color),col=paint?color:rgb(color),surface=surfaces[material]||1;'),
        ('vertices[start+3]=col[0];vertices[start+4]=col[1];vertices[start+5]=col[2];',
         'const tone=paint?i:0;vertices[start+3]=col[tone];vertices[start+4]=col[tone+1];vertices[start+5]=col[tone+2];'),
        ('const surfaces={cloth:1,metal:2,leather:3,skin:4};',
         'const surfaces={cloth:1,metal:2,leather:3,skin:4,face:5,faceSkin:6};'),
        ('  if(material>.5){\n    float grain=', '''  if(finish>5.5){
    float faceN=dot(n,normalize(vec3(-.13,.34,.93)));
    float side=smoothstep(.06,.20,faceN);
    float lit=smoothstep(.27,.39,faceN);
    vec3 middle=mix(vec3(.90,.84,.88),vec3(.97,.94,.96),side);
    c=color*mix(middle,vec3(1.04,1.015,.995),lit);
  }else if(finish>4.5){
    float faceLight=smoothstep(-.25,.60,dot(n,normalize(vec3(-.26,.42,.86))));
    vec3 faceTint=mix(vec3(.95,.956,1.005),vec3(1.023,1.001,.971),faceLight);
    c=color*(.82+.225*faceLight)*faceTint;
  }
  if(material>.5){
    float grain='''),
    )
    for original, replacement in changes:
        source = _replace_renderer_fragment(source, original, replacement)
    return source + '\nexport const previewMeshColors = "float";\n'


def _import_map(game_root):
    modules = {}

    def embed_asset(path):
        path = path.resolve()
        path.relative_to(game_root)
        mime = guess_type(path.name)[0] or 'application/octet-stream'
        return json.dumps(f'data:{mime};base64,{_base64(path.read_bytes())}')

    def register(path):
        path = path.resolve()
        key = 'wao/' + path.relative_to(game_root).as_posix()
        if key in modules:
            return key
        modules[key] = None
        source = path.read_text(encoding='utf-8')
        if key == 'wao/renderer.js':
            source = _patch_renderer(source)
        source = MODULE_ASSET.sub(lambda match: embed_asset(path.parent / match[2]), source)
        source = JS_IMPORT.sub(
            lambda match: match[1] + json.dumps(register(path.parent / match[3])), source)
        modules[key] = 'data:text/javascript;charset=utf-8;base64,' + _base64(source.encode('utf-8'))
        return key

    for name in MODULES:
        register(game_root / name)
    return json.dumps({'imports': modules}, separators=(',', ':'))


def build_preview(game_root: Path, assets: list[tuple[Path, str]], destination: Path) -> Path:
    """Write a self-contained field preview of generated ``(glb, display_name)`` pairs."""
    game_root = Path(game_root).resolve()
    destination = Path(destination)
    options, embedded = [], []
    for index, (path, label) in enumerate(assets):
        path = Path(path)
        data = path.read_bytes()
        if len(data) < 20 or data[:8] != b'glTF\x02\x00\x00\x00':
            raise ValueError(f'Expected a GLB 2.0 asset: {path}')
        options.append(f'<option value="{index}">{escape(label or path.stem)}</option>')
        embedded.append(f'<script id="npc-asset-{index}" type="application/octet-stream">{_base64(data)}</script>')
    if not options:
        raise ValueError('Provide at least one NPC GLB for the field preview.')

    fragments = {
        'IMPORT_MAP': _import_map(game_root),
        'ASSETS': '\n'.join(embedded),
        'NPC_OPTIONS': '\n'.join(options),
        'FIELD_SCRIPT': (TEMPLATES / 'render-field.js').read_text(encoding='utf-8'),
    }
    template = (TEMPLATES / 'preview.html').read_text(encoding='utf-8')
    destination.parent.mkdir(parents=True, exist_ok=True)
    destination.write_text(TOKEN.sub(lambda match: fragments[match[1]], template), encoding='utf-8')
    return destination
