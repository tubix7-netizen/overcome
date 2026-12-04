"""WAO NPC Workshop, a Blender add-on and background batch generator."""

bl_info = {
    "name": "WAO NPC Workshop",
    "author": "WAO",
    "version": (1, 8, 0),
    "blender": (4, 5, 0),
    "location": "3D Viewport > Sidebar > WAO NPC",
    "description": "Generate editable, rigged NPCs with WAO-inspired fabric and lighting",
    "category": "Object",
}


def register():
    from .panel import register_panel
    register_panel()


def unregister():
    from .panel import unregister_panel
    unregister_panel()
