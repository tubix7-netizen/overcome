"""Start the background builder from Blender and show its progress."""

from pathlib import Path
import subprocess

import bpy

from .catalog import LOWER_GARMENTS, read_catalog
from .cli import new_run_directory
from .proportions import FRAME_LABELS


PACKAGE = Path(__file__).resolve().parent
PROJECT = PACKAGE.parents[1]
GAME_ROOT = str(PROJECT) if (PROJECT / "renderer.js").is_file() and (PROJECT / "world.js").is_file() else ""
DEFAULT_OUTPUT = str(Path.home() / "Documents" / "WAO-NPC")
PRESET_ITEMS = []


def path_from_blender(value):
    return Path(bpy.path.abspath(value)).expanduser().resolve()


class WAO_NPC_Settings(bpy.types.PropertyGroup):
    preset: bpy.props.EnumProperty(name="NPC", items=lambda self, context: PRESET_ITEMS)
    frame: bpy.props.EnumProperty(name="체형", items=[
        ("preset", "NPC 기본값", "선택한 NPC에 지정된 체형"),
        *((key, *labels) for key, labels in FRAME_LABELS.items()),
    ])
    lower_garment: bpy.props.EnumProperty(name="하의", items=[
        ("preset", "NPC 기본값", "선택한 NPC의 기본 하의"),
        *((key, *labels) for key, labels in LOWER_GARMENTS.items()),
    ])
    lighting: bpy.props.EnumProperty(name="조명", items=[
        ("outdoor", "쉼터", "따뜻한 빛과 차가운 그림자"),
        ("dungeon", "던전", "푸른 주변광과 호박색 횃불"),
    ])
    output: bpy.props.StringProperty(name="저장 폴더", subtype="DIR_PATH", default=DEFAULT_OUTPUT)
    game_root: bpy.props.StringProperty(name="WAO 게임 폴더", subtype="DIR_PATH", default=GAME_ROOT,
                                       description="지정하면 게임 장면을 사용한 HTML 미리보기도 생성합니다")
    status: bpy.props.StringProperty(name="상태")
    last_output: bpy.props.StringProperty(name="최근 결과", subtype="DIR_PATH")
    busy: bpy.props.BoolProperty(options={"SKIP_SAVE"})


class WAO_NPC_OT_build(bpy.types.Operator):
    bl_idname = "wao_npc.build"
    bl_label = "NPC 제작"
    bl_description = "현재 장면과 별개로 블렌더 원본, GLB, 미리보기를 생성합니다"

    all_presets: bpy.props.BoolProperty(default=False, options={"SKIP_SAVE"})

    @classmethod
    def poll(cls, context):
        return context.scene and not context.scene.wao_npc_settings.busy

    def execute(self, context):
        settings = context.scene.wao_npc_settings
        output = path_from_blender(settings.output or DEFAULT_OUTPUT)
        game = path_from_blender(settings.game_root) if settings.game_root.strip() else None
        if game and not all((game / name).is_file() for name in ("renderer.js", "world.js")):
            self.report({"ERROR"}, "renderer.js와 world.js가 있는 WAO 게임 폴더를 선택하세요.")
            return {"CANCELLED"}
        try:
            run = new_run_directory(output)
            logfile = run / "build.log"
            arguments = [bpy.app.binary_path, "-b", "--factory-startup", "--python-exit-code", "1",
                         "--python", str(PACKAGE / "cli.py"), "--", "--run-directory", str(run),
                         "--lighting", settings.lighting]
            if settings.frame != "preset":
                arguments.extend(["--frame", settings.frame])
            if settings.lower_garment != "preset":
                arguments.extend(["--lower-garment", settings.lower_garment])
            if game:
                arguments.extend(["--game-root", str(game)])
            if not self.all_presets:
                arguments.append(settings.preset)
            with logfile.open("wb") as stream:
                self._process = subprocess.Popen(arguments, stdout=stream, stderr=subprocess.STDOUT)
        except OSError as error:
            self.report({"ERROR"}, str(error))
            return {"CANCELLED"}
        self._owner = settings
        self._logfile = logfile
        self._timer = context.window_manager.event_timer_add(.5, window=context.window)
        settings.status = "제작 중…"
        settings.last_output = str(run)
        settings.busy = True
        context.window_manager.modal_handler_add(self)
        return {"RUNNING_MODAL"}

    def finish(self, context):
        context.window_manager.event_timer_remove(self._timer)
        self._owner.busy = False
        if context.area:
            context.area.tag_redraw()

    def modal(self, context, event):
        if event.type != "TIMER":
            return {"PASS_THROUGH"}
        try:
            with self._logfile.open("rb") as stream:
                stream.seek(max(0, self._logfile.stat().st_size - 65536))
                lines = stream.read().decode("utf-8", "replace").splitlines()
            latest = next((line for line in reversed(lines) if line.startswith("WAO_PROGRESS ")), "")
            if latest:
                self._owner.status = "제작 중 · " + latest.removeprefix("WAO_PROGRESS ")
        except OSError:
            pass
        if context.area:
            context.area.tag_redraw()
        returncode = self._process.poll()
        if returncode is None:
            return {"PASS_THROUGH"}
        self.finish(context)
        if returncode:
            self._owner.status = "제작 실패 · 결과 폴더의 build.log 확인"
            self.report({"ERROR"}, self._owner.status)
            return {"CANCELLED"}
        self._owner.status = "제작 완료"
        self.report({"INFO"}, "NPC 모델과 미리보기를 저장했습니다.")
        return {"FINISHED"}

    def cancel(self, context):
        # The background job and its log remain usable when this view closes.
        self.finish(context)


class WAO_NPC_PT_workshop(bpy.types.Panel):
    bl_label = "이기는 자 · NPC 제작"
    bl_idname = "WAO_NPC_PT_workshop"
    bl_space_type = "VIEW_3D"
    bl_region_type = "UI"
    bl_category = "WAO NPC"

    def draw(self, context):
        layout = self.layout
        settings = context.scene.wao_npc_settings
        layout.use_property_split = True
        options = layout.column()
        options.enabled = not settings.busy
        for name in ("preset", "frame", "lower_garment", "lighting", "output", "game_root"):
            options.prop(settings, name)
        actions = options.column(align=True)
        actions.operator("wao_npc.build", text="선택 NPC 제작", icon="OUTLINER_OB_ARMATURE")
        actions.operator("wao_npc.build", text="전체 프리셋 제작", icon="PACKAGE").all_presets = True
        if settings.status:
            layout.label(text=settings.status)
        if settings.last_output and Path(settings.last_output).is_dir():
            layout.operator("wm.path_open", text="결과 폴더 열기", icon="FILE_FOLDER").filepath = settings.last_output


CLASSES = (WAO_NPC_Settings, WAO_NPC_OT_build, WAO_NPC_PT_workshop)


def register_panel():
    PRESET_ITEMS[:] = [(key, value["name"], value["outfit"]) for key,value in read_catalog().items()]
    for cls in CLASSES:
        bpy.utils.register_class(cls)
    bpy.types.Scene.wao_npc_settings = bpy.props.PointerProperty(type=WAO_NPC_Settings)


def unregister_panel():
    del bpy.types.Scene.wao_npc_settings
    for cls in reversed(CLASSES):
        bpy.utils.unregister_class(cls)
    PRESET_ITEMS.clear()
