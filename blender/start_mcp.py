import bpy, time
try:
    bpy.ops.preferences.addon_enable(module='blender_mcp')
except Exception as e:
    print('enable err:', e)
def _boot():
    try:
        bpy.ops.blendermcp.start_server()
        print('BLENDER_MCP_STARTED')
    except Exception as e:
        print('start err:', e)
    return None
bpy.app.timers.register(_boot, first_interval=1.0)
