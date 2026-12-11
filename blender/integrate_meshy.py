import bpy
import bmesh
import glob
import math
import os
import random
from mathutils import Vector, Euler
from mathutils.noise import noise

ROOT = r"c:\Users\user\Desktop\ainusha-3d"
RAW_DIR = os.path.join(ROOT, "blender", "meshy_raw")
FOODS_GLB = os.path.join(ROOT, "public", "models", "ainusha_foods.glb")


def set_smooth(obj):
    if obj.type == "MESH":
        obj.data.polygons.foreach_set("use_smooth", [True] * len(obj.data.polygons))
        obj.data.update()


def make_mat(name, base_color, roughness=0.5, metallic=0.0):
    m = bpy.data.materials.new(name=name)
    m.use_nodes = True
    bsdf = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Base Color"].default_value = (*base_color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    return m


def add_planar_uv(obj):
    mesh = obj.data
    if not mesh.uv_layers:
        mesh.uv_layers.new(name="UVMap")
    uv_layer = mesh.uv_layers.active.data
    verts = mesh.vertices
    xs = [v.co.x for v in verts]
    ys = [v.co.y for v in verts]
    min_x, max_x = min(xs), max(xs)
    min_y, max_y = min(ys), max(ys)
    sx = max(0.001, max_x - min_x)
    sy = max(0.001, max_y - min_y)
    for poly in mesh.polygons:
        for li in poly.loop_indices:
            v = verts[mesh.loops[li].vertex_index].co
            uv_layer[li].uv = ((v.x - min_x) / sx, (v.y - min_y) / sy)


def ground_and_center(obj):
    mesh = obj.data
    xs = [v.co.x for v in mesh.vertices]
    ys = [v.co.y for v in mesh.vertices]
    zs = [v.co.z for v in mesh.vertices]
    cx = (min(xs) + max(xs)) * 0.5
    cy = (min(ys) + max(ys)) * 0.5
    min_z = min(zs)
    for v in mesh.vertices:
        v.co.x -= cx
        v.co.y -= cy
        v.co.z -= min_z
    mesh.update()


def find_glb(pattern):
    matches = glob.glob(os.path.join(RAW_DIR, "**", pattern), recursive=True)
    if not matches:
        raise FileNotFoundError(f"Could not find GLB matching {pattern} in {RAW_DIR}")
    return matches[0]


def import_meshy_food(glb_path, target_name, target_xy, target_tris=3000, scale_xyz=None, extra_rot_euler=None):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=glb_path)
    imported = [o for o in bpy.data.objects if o not in before]
    meshes = [o for o in imported if o.type == "MESH"]
    empties = [o for o in imported if o.type != "MESH"]

    # Unparent while keeping world transforms, then apply transforms
    for o in meshes:
        world_m = o.matrix_world.copy()
        o.parent = None
        o.matrix_world = world_m
        bpy.ops.object.select_all(action="DESELECT")
        o.select_set(True)
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    for e in empties:
        bpy.data.objects.remove(e, do_unlink=True)

    if not meshes:
        raise RuntimeError(f"No mesh objects in {glb_path}")

    obj = meshes[0]
    if len(meshes) > 1:
        bpy.ops.object.select_all(action="DESELECT")
        for m in meshes:
            m.select_set(True)
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.join()

    obj.name = target_name
    obj.rotation_mode = "XYZ"

    # Check raw orientation: food items lie flat (Z is height and should be smallest or laid flat)
    if extra_rot_euler is not None:
        obj.rotation_euler = Euler(extra_rot_euler, "XYZ")
        bpy.ops.object.select_all(action="DESELECT")
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.transform_apply(rotation=True)
    else:
        dims = obj.dimensions
        dx, dy, dz = dims.x, dims.y, dims.z
        if dz > min(dx, dy) * 1.35:
            if dx < dy and dx < dz:
                obj.rotation_euler = Euler((0.0, math.pi * 0.5, 0.0), "XYZ")
            elif dy < dx and dy < dz:
                obj.rotation_euler = Euler((math.pi * 0.5, 0.0, 0.0), "XYZ")
            bpy.ops.object.select_all(action="DESELECT")
            obj.select_set(True)
            bpy.context.view_layer.objects.active = obj
            bpy.ops.object.transform_apply(rotation=True)

    ground_and_center(obj)
    dims = obj.dimensions
    cur_xy = max(0.001, dims.x, dims.y)
    s = target_xy / cur_xy
    if scale_xyz is not None:
        obj.scale = (s * scale_xyz[0], s * scale_xyz[1], s * scale_xyz[2])
    else:
        obj.scale = (s, s, s)

    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.transform_apply(scale=True)
    ground_and_center(obj)

    # Decimate smoothly to web/mobile 60fps target triangle budget
    tri_count = sum(max(1, len(p.vertices) - 2) for p in obj.data.polygons)
    if tri_count > target_tris:
        mod = obj.modifiers.new("DecimateWeb", "DECIMATE")
        mod.decimate_type = "COLLAPSE"
        mod.ratio = max(0.01, min(1.0, target_tris / float(tri_count)))
        bpy.ops.object.modifier_apply(modifier=mod.name)

    set_smooth(obj)

    # Rename materials to Meshy_* and optimize textures to 512x512 JPEG
    for idx, slot in enumerate(obj.material_slots):
        mat = slot.material
        if not mat:
            continue
        mat.name = f"Meshy_{target_name}_{idx}"
        if mat.use_nodes and mat.node_tree:
            nt = mat.node_tree
            bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
            if bsdf:
                # Disconnect metallic/roughness texture if any, keep clean scalar roughness
                for sock_name, val in [("Roughness", 0.34), ("Metallic", 0.0)]:
                    if sock_name in bsdf.inputs:
                        inp = bsdf.inputs[sock_name]
                        for l in list(inp.links):
                            nt.links.remove(l)
                        inp.default_value = val
                # Resize Base Color & Normal images to 512x512
                for n in nt.nodes:
                    if n.type == "TEX_IMAGE" and n.image:
                        img = n.image
                        w, h = img.size[0], img.size[1]
                        if w > 512 or h > 512:
                            img.scale(512, 512)
                            img.pack()

    new_tris = sum(max(1, len(p.vertices) - 2) for p in obj.data.polygons)
    print(
        f"[MESHY OK] {target_name}: tris {tri_count} -> {new_tris}, "
        f"size=({obj.dimensions.x:.3f}, {obj.dimensions.y:.3f}, {obj.dimensions.z:.3f})"
    )
    return obj


def build_lagman_expanded():
    """Creates 22 individual wavy pulled noodles + 6 beef chunks + 6 pepper strips."""
    m_noodle = make_mat("Mat_LagmanNoodle", (0.93, 0.77, 0.42), roughness=0.20)
    m_beef = make_mat("Mat_LagmanBeef", (0.34, 0.13, 0.06), roughness=0.34)
    m_pepper_red = make_mat("Mat_LagmanPepperRed", (0.85, 0.12, 0.05), roughness=0.18)
    m_pepper_grn = make_mat("Mat_LagmanPepperGreen", (0.14, 0.50, 0.12), roughness=0.20)

    rng = random.Random(901)
    objs = []

    for i in range(22):
        cd = bpy.data.curves.new(name=f"LagNoodle_{i}", type="CURVE")
        cd.dimensions = "3D"
        cd.bevel_depth = 0.017 + (i % 3) * 0.002
        cd.bevel_resolution = 3
        cd.use_fill_caps = True
        sp = cd.splines.new("NURBS")
        pts = 9
        sp.points.add(pts - 1)
        base_r = 0.12 + (i % 5) * 0.08
        arc_span = rng.uniform(2.3, 4.0)
        start_a = rng.uniform(0, math.tau)
        wave_freq = rng.uniform(2.4, 4.4)
        wave_amp = rng.uniform(0.03, 0.068)
        z_arch = rng.uniform(0.03, 0.08)
        for k in range(pts):
            t = k / (pts - 1)
            a = start_a + t * arc_span
            rr = base_r + math.sin(t * math.pi * wave_freq) * wave_amp
            zz = 0.018 + math.sin(t * math.pi) * z_arch
            sp.points[k].co = (math.cos(a) * rr, math.sin(a) * rr, zz, 1.0)
            sp.points[k].radius = 0.75 + 0.32 * math.sin(t * math.pi)
        sp.use_endpoint_u = True
        o = bpy.data.objects.new(f"Lagman_Noodle_{i}", cd)
        bpy.context.collection.objects.link(o)
        bpy.ops.object.select_all(action="DESELECT")
        o.select_set(True)
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.convert(target="MESH")
        ground_and_center(o)
        set_smooth(o)
        add_planar_uv(o)
        o.data.materials.append(m_noodle)
        objs.append(o)

    for i in range(6):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.072, location=(0, 0, 0))
        bf = bpy.context.active_object
        bf.name = f"Lagman_Beef_{i}"
        sx = rng.uniform(1.12, 1.38)
        sy = rng.uniform(0.88, 1.12)
        sz = rng.uniform(0.68, 0.88)
        for v in bf.data.vertices:
            p = v.co
            p.x *= sx
            p.y *= sy
            p.z *= sz
            n = noise(Vector((p.x * 16.0 + i * 3.1, p.y * 16.0, p.z * 16.0))) * 0.014
            p.x += n
            p.y += n * 0.8
            p.z += n * 0.6
        ground_and_center(bf)
        set_smooth(bf)
        add_planar_uv(bf)
        bf.data.materials.append(m_beef)
        objs.append(bf)

    for i in range(6):
        cd = bpy.data.curves.new(name=f"LagPepper_{i}", type="CURVE")
        cd.dimensions = "3D"
        cd.bevel_depth = 0.017
        cd.bevel_resolution = 3
        cd.use_fill_caps = True
        sp = cd.splines.new("NURBS")
        sp.points.add(4)
        bend = rng.uniform(0.05, 0.095)
        length = rng.uniform(0.20, 0.28)
        for k in range(5):
            t = k / 4.0 - 0.5
            sp.points[k].co = (t * length, math.cos(t * math.pi) * bend, 0.014, 1.0)
            sp.points[k].radius = 0.55 + 0.50 * math.cos(t * math.pi)
        sp.use_endpoint_u = True
        pp = bpy.data.objects.new(f"Lagman_Pepper_{i}", cd)
        bpy.context.collection.objects.link(pp)
        bpy.ops.object.select_all(action="DESELECT")
        pp.select_set(True)
        bpy.context.view_layer.objects.active = pp
        bpy.ops.object.convert(target="MESH")
        for v in pp.data.vertices:
            v.co.z *= 0.50
        ground_and_center(pp)
        set_smooth(pp)
        add_planar_uv(pp)
        pp.data.materials.append(m_pepper_red if i % 2 == 0 else m_pepper_grn)
        objs.append(pp)

    return objs


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)

    # 1. Import existing foods bundle and keep ONLY Zhayma & MantyDough
    bpy.ops.import_scene.gltf(filepath=FOODS_GLB)
    keep = []
    to_delete = []
    for o in list(bpy.data.objects):
        if o.type == "MESH" and o.name in ("Food_Zhayma", "Food_MantyDough"):
            world_m = o.matrix_world.copy()
            o.parent = None
            o.matrix_world = world_m
            bpy.ops.object.select_all(action="DESELECT")
            o.select_set(True)
            bpy.context.view_layer.objects.active = o
            bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
            keep.append(o)
        else:
            to_delete.append(o)
    for o in to_delete:
        bpy.data.objects.remove(o, do_unlink=True)

    # 2. Import & optimize ALL 6 real Meshy textured GLBs (+ Varenik variant)
    meshy_manty = import_meshy_food(find_glb("*Central_Asian_Kazakh*.glb"), "Food_Manty", 0.62, 3000)
    meshy_samsa = import_meshy_food(find_glb("*triangular_Uyghur_samsa*.glb"), "Food_Samsa", 0.74, 3000)
    meshy_syrnik = import_meshy_food(find_glb("*thick_round_Russian_cottage*.glb"), "Food_Syrnik", 0.58, 3000)
    meshy_pelmeni = import_meshy_food(find_glb("*plump_Russian_pelmeni*.glb"), "Food_Pelmeni", 0.48, 2800)
    meshy_varenik = import_meshy_food(
        find_glb("*plump_Russian_pelmeni*.glb"),
        "Food_Varenik",
        0.56,
        2800,
        scale_xyz=(1.15, 0.86, 0.92),
    )
    meshy_pizza = import_meshy_food(os.path.join(RAW_DIR, "pizza.glb"), "Food_PizzaDough", 1.82, 5500)
    meshy_puff = import_meshy_food(os.path.join(RAW_DIR, "puff_pastry.glb"), "Food_PuffPastry", 0.64, 2800)

    # 3. Expand individual Lagman noodles/beef/peppers
    lagman_objs = build_lagman_expanded()

    all_export = keep + [
        meshy_manty,
        meshy_samsa,
        meshy_syrnik,
        meshy_pelmeni,
        meshy_varenik,
        meshy_pizza,
        meshy_puff,
    ] + lagman_objs

    bpy.ops.object.select_all(action="DESELECT")
    for o in all_export:
        o.select_set(True)

    bpy.ops.export_scene.gltf(
        filepath=FOODS_GLB,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_yup=True,
        export_materials="EXPORT",
        export_normals=True,
        export_texcoords=True,
        export_vertex_color="ACTIVE",
        export_image_format="JPEG",
        export_jpeg_quality=85,
    )
    print(f"[FINAL EXPORT] ainusha_foods.glb = {os.path.getsize(FOODS_GLB)/1024:.1f} KB")


if __name__ == "__main__":
    main()
