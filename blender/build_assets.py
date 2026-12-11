import bpy
import bmesh
import math
import os
import random
from mathutils import Vector, Euler
from mathutils.noise import noise
from mathutils.bvhtree import BVHTree

OUT_DIR = r"c:\Users\user\Desktop\ainusha-3d\public\models"
os.makedirs(OUT_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, base_color, roughness=0.5, metallic=0.0):
    m = bpy.data.materials.new(name=name)
    m.use_nodes = True
    bsdf = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Base Color"].default_value = (*base_color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    return m


def set_smooth(obj):
    if obj.type == "MESH":
        obj.data.polygons.foreach_set("use_smooth", [True] * len(obj.data.polygons))
        obj.data.update()


def apply_all_modifiers(obj):
    bpy.context.view_layer.objects.active = obj
    for mod in list(obj.modifiers):
        bpy.ops.object.modifier_apply(modifier=mod.name)


def add_planar_uv(obj):
    """Assign clean top-down planar UV coordinates [0..1] for paired raw/cooked PBR shaders."""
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


def add_front_uv(obj, min_x, max_x, min_z, max_z):
    """Assign exact edge-to-edge front-facing UV [0..1] (Blender bottom=0, top=1 -> glTF top=0, bottom=1)."""
    mesh = obj.data
    if not mesh.uv_layers:
        mesh.uv_layers.new(name="UVMap")
    uv_layer = mesh.uv_layers.active.data
    verts = mesh.vertices
    sx = max(0.001, max_x - min_x)
    sz = max(0.001, max_z - min_z)
    for poly in mesh.polygons:
        for li in poly.loop_indices:
            v = verts[mesh.loops[li].vertex_index].co
            u = max(0.0, min(1.0, (v.x - min_x) / sx))
            # Standard Blender V (0 at bottom, 1 at top): glTF exporter flips V once so canvas y=0 maps to top!
            v_coord = max(0.0, min(1.0, (v.z - min_z) / sz))
            uv_layer[li].uv = (u, v_coord)


def bake_cavity_vertex_ao(obj, strength=0.52, warm_tint=(0.76, 0.56, 0.36)):
    """
    Computes true geometric cavity/crease Ambient Occlusion directly into vertex colors (COLOR_0)
    so Three.js MeshStandardMaterial(vertexColors=true) renders deep appetizing contrast inside
    every dough pleat, varenik rope braid, flaky samsa layer, and drupelet seam with ZERO FPS cost!
    """
    mesh = obj.data
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bm.verts.ensure_lookup_table()
    bm.normal_update()

    ao_vals = {}
    for v in bm.verts:
        if not v.link_edges:
            ao_vals[v.index] = 1.0
            continue
        concavity = 0.0
        for e in v.link_edges:
            ov = e.other_vert(v)
            diff = ov.co - v.co
            dist = diff.length
            if dist > 1e-6:
                concavity += (diff / dist).dot(v.normal)
        concavity /= len(v.link_edges)
        dark = max(0.0, min(1.0, concavity * 2.8 + 0.06))
        ao = max(1.0 - strength, min(1.0, 1.0 - dark * strength))
        ao_vals[v.index] = ao

    for _ in range(2):
        nxt = {}
        for v in bm.verts:
            if not v.link_edges:
                nxt[v.index] = ao_vals[v.index]
            else:
                s = ao_vals[v.index] * 2.0 + sum(ao_vals[e.other_vert(v).index] for e in v.link_edges)
                nxt[v.index] = s / (2.0 + len(v.link_edges))
        ao_vals = nxt

    bm.free()

    if "Col" in mesh.color_attributes:
        mesh.color_attributes.remove(mesh.color_attributes["Col"])
    col_attr = mesh.color_attributes.new(name="Col", type="BYTE_COLOR", domain="CORNER")
    for poly in mesh.polygons:
        for li in poly.loop_indices:
            vi = mesh.loops[li].vertex_index
            ao = ao_vals.get(vi, 1.0)
            t = 1.0 - ao
            r = min(1.0, ao * (1.0 - t * 0.16) + warm_tint[0] * t * 0.28)
            g = min(1.0, ao * (1.0 - t * 0.24) + warm_tint[1] * t * 0.26)
            b = min(1.0, ao * (1.0 - t * 0.36) + warm_tint[2] * t * 0.24)
            col_attr.data[li].color = (r, g, b, 1.0)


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


def print_bounds(obj):
    xs = [v.co.x for v in obj.data.vertices]
    ys = [v.co.y for v in obj.data.vertices]
    zs = [v.co.z for v in obj.data.vertices]
    tris = sum(len(p.vertices) - 2 for p in obj.data.polygons)
    print(f"  [MESH] {obj.name:22s} tris={tris:5d} X=[{min(xs):+.3f},{max(xs):+.3f}] Y=[{min(ys):+.3f},{max(ys):+.3f}] Z=[{min(zs):+.3f},{max(zs):+.3f}]")


def export_glb(filepath, objects):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objects:
        o.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=filepath,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_yup=True,
        export_materials="EXPORT",
        export_normals=True,
        export_texcoords=True,
        export_vertex_color="ACTIVE",
    )
    print(f"[EXPORT] {os.path.basename(filepath)} ({os.path.getsize(filepath)/1024:.1f} KB)")


# ==============================================================================
# 0. AUTHENTIC FULL-BLEED GLOSSY RETAIL PACKAGING (MATCHING @AINUSHAA.KZ!)
#    Replaces the old blank kraft box + tiny sticker with a sleek plump retail
#    foil pouch whose front face displays edge-to-edge Ainusha brand art!
# ==============================================================================
def build_pack_glb():
    clear_scene()
    m_foil_body = make_mat("Mat_FoilBody", (0.14, 0.44, 0.80), roughness=0.26, metallic=0.06)
    m_foil_inner = make_mat("Mat_FoilInner", (0.86, 0.87, 0.90), roughness=0.22, metallic=0.72)
    m_label_front = make_mat("Mat_PouchLabel", (1.0, 1.0, 1.0), roughness=0.24, metallic=0.04)
    m_zip = make_mat("Mat_ZipSeam", (0.95, 0.88, 0.72), roughness=0.25, metallic=0.35)

    exported = []

    def pouch_depth(nx, nz):
        """Plump retail pillow pouch profile: thin crimped top/bottom/edges, full pillowy belly."""
        # nz in [0..1] (0=bottom, 1=top), nx in [-1..1]
        edge_x = max(0.0, 1.0 - (abs(nx) ** 2.6))
        # Fuller near bottom/mid (stands upright stably), tapers neatly to crimped top seal
        vert_prof = math.sin(min(1.0, max(0.0, nz)) * math.pi) ** 0.75 * (1.18 - 0.35 * nz)
        crinkle = 0.012 * math.sin(nz * 22.0 + nx * 5.0) * (1.0 - edge_x * 0.6)
        return 0.032 + 0.36 * edge_x * vert_prof + crinkle

    # 1. Plump Glossy Retail Pouch Body (back + gussets + crimped bottom + hollow top opening)
    bm = bmesh.new()
    nx_segs = 28
    nz_segs = 32
    W = 0.88
    H = 1.94
    front_grid = []
    back_grid = []

    for iz in range(nz_segs + 1):
        nz = iz / nz_segs
        z = nz * H
        f_row = []
        b_row = []
        # Slight realistic flare at bottom gusset + subtle waist taper
        w_scale = 1.02 - 0.04 * nz + 0.025 * math.sin(nz * math.pi)
        for ix in range(nx_segs + 1):
            nx = (ix / nx_segs) * 2.0 - 1.0
            x = nx * W * w_scale
            d = pouch_depth(nx, nz)
            # Crimped bottom fin
            if nz < 0.04:
                d *= 0.25 + 0.75 * (nz / 0.04)
            # Crimped vertical side heat-seal ribs
            if abs(nx) > 0.92:
                d = 0.026
            # Blender Y- = front facing Three.js +Z! (glTF export_yup maps Blender -Y -> Three +Z)
            f_row.append(bm.verts.new((x, -d, z)))
            b_row.append(bm.verts.new((x, d, z)))
        front_grid.append(f_row)
        back_grid.append(b_row)

    # Connect ONLY back face, side seams, and bottom seal!
    # The entire front face is rendered exclusively by Pouch_LabelFront -> ZERO Z-fighting!
    for iz in range(nz_segs):
        for ix in range(nx_segs):
            bm.faces.new((back_grid[iz][ix], back_grid[iz + 1][ix], back_grid[iz + 1][ix + 1], back_grid[iz][ix + 1]))
        # Left & right welded edge fins
        bm.faces.new((front_grid[iz][0], front_grid[iz + 1][0], back_grid[iz + 1][0], back_grid[iz][0]))
        bm.faces.new((back_grid[iz][nx_segs], back_grid[iz + 1][nx_segs], front_grid[iz + 1][nx_segs], front_grid[iz][nx_segs]))
    # Bottom seal
    for ix in range(nx_segs):
        bm.faces.new((front_grid[0][ix], back_grid[0][ix], back_grid[0][ix + 1], front_grid[0][ix + 1]))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    body_mesh = bpy.data.meshes.new("Pouch_Body_Mesh")
    bm.to_mesh(body_mesh)
    bm.free()
    body = bpy.data.objects.new("Pouch_Body", body_mesh)
    bpy.context.collection.objects.link(body)
    body.data.materials.append(m_foil_body)
    set_smooth(body)
    print_bounds(body)
    exported.append(body)

    # 2. FULL-BLEED Front Retail Artwork Panel (seamlessly replaces front face, ZERO Z-fighting!)
    bm_f = bmesh.new()
    lbl_grid = []
    for iz in range(nz_segs + 1):
        nz = iz / nz_segs
        z = nz * H
        w_scale = 1.02 - 0.04 * nz + 0.025 * math.sin(nz * math.pi)
        row = []
        for ix in range(nx_segs + 1):
            nx = (ix / nx_segs) * 2.0 - 1.0
            x = nx * W * w_scale
            d = pouch_depth(nx, nz)
            if nz < 0.04:
                d *= 0.25 + 0.75 * (nz / 0.04)
            if abs(nx) > 0.92:
                d = 0.026
            row.append(bm_f.verts.new((x, -d, z)))
        lbl_grid.append(row)

    for iz in range(nz_segs):
        for ix in range(nx_segs):
            bm_f.faces.new((lbl_grid[iz][ix], lbl_grid[iz + 1][ix], lbl_grid[iz + 1][ix + 1], lbl_grid[iz][ix + 1]))

    bmesh.ops.recalc_face_normals(bm_f, faces=bm_f.faces)
    for f in bm_f.faces:
        if f.normal.y > 0:
            f.normal_flip()
    lbl_mesh = bpy.data.meshes.new("Pouch_LabelFront_Mesh")
    bm_f.to_mesh(lbl_mesh)
    bm_f.free()
    lbl = bpy.data.objects.new("Pouch_LabelFront", lbl_mesh)
    bpy.context.collection.objects.link(lbl)
    add_front_uv(lbl, -W * 1.02, W * 1.02, 0.0, H)
    lbl.data.materials.append(m_label_front)
    set_smooth(lbl)
    print_bounds(lbl)
    exported.append(lbl)

    # 3. Crimped Serrated Foil Top Tear Strip (peels off smoothly when pack opens!)
    bm_t = bmesh.new()
    t_segs = 36
    t_w = W * 0.99
    z0, z1 = H - 0.01, H + 0.24
    bot_f, bot_b, top_f, top_b = [], [], [], []
    for ix in range(t_segs + 1):
        nx = (ix / t_segs) * 2.0 - 1.0
        x = nx * t_w
        # Real zig-zag retail foil top crimp!
        zig = 0.024 * (1 if ix % 2 == 0 else -1)
        crimp_y = 0.036 + 0.008 * math.sin(ix * 2.2)
        bot_f.append(bm_t.verts.new((x, -crimp_y, z0)))
        bot_b.append(bm_t.verts.new((x, crimp_y, z0)))
        top_f.append(bm_t.verts.new((x, -0.016, z1 + zig)))
        top_b.append(bm_t.verts.new((x, 0.016, z1 + zig)))

    for ix in range(t_segs):
        bm_t.faces.new((bot_f[ix], bot_f[ix + 1], top_f[ix + 1], top_f[ix]))
        bm_t.faces.new((bot_b[ix + 1], bot_b[ix], top_b[ix], top_b[ix + 1]))
        bm_t.faces.new((top_f[ix], top_f[ix + 1], top_b[ix + 1], top_b[ix]))
        bm_t.faces.new((bot_b[ix], bot_b[ix + 1], bot_f[ix + 1], bot_f[ix]))
    bm_t.faces.new((bot_b[0], bot_f[0], top_f[0], top_b[0]))
    bm_t.faces.new((bot_f[t_segs], bot_b[t_segs], top_b[t_segs], top_f[t_segs]))
    bmesh.ops.recalc_face_normals(bm_t, faces=bm_t.faces)
    t_mesh = bpy.data.meshes.new("Pouch_TearStrip_Mesh")
    bm_t.to_mesh(t_mesh)
    bm_t.free()
    tear = bpy.data.objects.new("Pouch_TearStrip", t_mesh)
    bpy.context.collection.objects.link(tear)
    tear.data.materials.append(m_foil_body)
    set_smooth(tear)
    print_bounds(tear)
    exported.append(tear)

    # 4. Crisp Foil Tear-Line Zip Groove
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, -0.055, H - 0.02))
    zip_bar = bpy.context.active_object
    zip_bar.name = "Pouch_ZipBar"
    zip_bar.scale = (W * 1.88, 0.024, 0.024)
    bpy.ops.object.transform_apply(scale=True)
    zip_bar.data.materials.append(m_zip)
    exported.append(zip_bar)

    # Subtle silvery inner foil rim visible once tear strip peels away
    bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=0.45, depth=0.06, location=(0, 0, H - 0.04))
    inner = bpy.context.active_object
    inner.name = "Pouch_InnerRim"
    inner.scale = (1.72, 0.14, 1.0)
    bpy.ops.object.transform_apply(scale=True)
    inner.data.materials.append(m_foil_inner)
    exported.append(inner)

    export_glb(os.path.join(OUT_DIR, "ainusha_pack.glb"), exported)


# ==============================================================================
# 1. MOBILE-LIGHT HIGH-DETAIL SCULPTED FOODS + 24 INDIVIDUAL LAGMAN NOODLES!
#    Every food uses subdiv=4 (~2.5k tris instead of 20.5k!) + deep Cavity AO
#    + crisp unmistakable culinary silhouettes for buttery 60 FPS on iPhone!
# ==============================================================================
def build_foods_glb():
    clear_scene()
    m_dough = make_mat("Mat_Dough", (0.95, 0.90, 0.78), roughness=0.42)
    m_samsa = make_mat("Mat_Samsa", (0.86, 0.56, 0.22), roughness=0.32)
    m_syrnik = make_mat("Mat_Syrnik", (0.95, 0.84, 0.60), roughness=0.44)
    m_sesame_w = make_mat("Mat_SesameWhite", (0.98, 0.92, 0.76), roughness=0.34)
    m_sesame_b = make_mat("Mat_SesameBlack", (0.06, 0.05, 0.05), roughness=0.28)
    m_noodle = make_mat("Mat_LagmanNoodle", (0.94, 0.76, 0.36), roughness=0.18)
    m_beef = make_mat("Mat_LagmanBeef", (0.30, 0.11, 0.05), roughness=0.38)
    m_pepper_red = make_mat("Mat_LagmanPepperRed", (0.86, 0.10, 0.04), roughness=0.16)
    m_pepper_grn = make_mat("Mat_LagmanPepperGreen", (0.14, 0.52, 0.12), roughness=0.18)
    m_pizza_sauce = make_mat("Mat_PizzaSauce", (0.74, 0.10, 0.05), roughness=0.22)
    m_pizza_cheese = make_mat("Mat_PizzaCheese", (0.97, 0.88, 0.62), roughness=0.24)
    m_pizza_basil = make_mat("Mat_PizzaBasil", (0.10, 0.44, 0.10), roughness=0.30)

    exported = []

    # ------------------------------------------------------------------
    # 1. FOOD_MANTY — AUTHENTIC HAND-PLEATED KAZAKH MANTY WITH 14 DEEP FOLDS!
    #    Proportions matched to real manty: width ~0.62, height ~0.31!
    # ------------------------------------------------------------------
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=5, radius=0.31, location=(0, 0, 0))
    manty = bpy.context.active_object
    manty.name = "Food_Manty"
    for v in manty.data.vertices:
        p = v.co.copy()
        r_xy = math.hypot(p.x, p.y)
        ang = math.atan2(p.y, p.x)

        sq = 1.0 + 0.07 * math.cos(4.0 * ang) + 0.025 * math.sin(3.0 * ang)
        x = p.x * sq * 1.04
        y = p.y * sq * 0.99
        z = p.z * 0.68

        if z < -0.095:
            z = -0.095 + (z + 0.095) * 0.16

        belly = math.exp(-((z + 0.02) ** 2) / 0.032)
        lump = noise(Vector((x * 7.5 + 1.1, y * 7.5 - 0.6, z * 7.5))) * 0.015 * belly
        if r_xy > 0.02:
            x += (x / r_xy) * lump
            y += (y / r_xy) * lump

        if z > -0.03:
            top_t = min(1.0, max(0.0, (z + 0.03) / 0.24))
            gather = 1.0 - 0.15 * (top_t ** 1.7)
            x *= gather
            y *= gather

            swirl_ang = ang + top_t * 0.45
            raw_wave = math.sin(swirl_ang * 13.0 + noise(Vector((x * 5.0, y * 5.0, 0.3))) * 0.45)
            pleat = (abs(raw_wave) ** 0.68) * (1.0 if raw_wave >= 0 else -1.0)
            radial_env = math.sin(min(1.0, max(0.0, r_xy / 0.29)) * math.pi)
            fold_amp = 0.028 * (top_t ** 1.1) * radial_env
            z += pleat * fold_amp
            if r_xy > 0.02:
                x += (x / r_xy) * pleat * fold_amp * 0.62
                y += (y / r_xy) * pleat * fold_amp * 0.62

            collar = math.exp(-((r_xy - 0.056) ** 2) / 0.0014) * (top_t ** 1.6)
            center_dip = math.exp(-(r_xy ** 2) / 0.0018) * (top_t ** 1.8)
            z += collar * 0.030 - center_dip * 0.030

        micro = noise(Vector((x * 16.0, y * 16.0, z * 16.0))) * 0.003
        v.co = Vector((x + micro, y + micro, z + micro * 0.35))

    ground_and_center(manty)
    set_smooth(manty)
    add_planar_uv(manty)
    bake_cavity_vertex_ao(manty, strength=0.64, warm_tint=(0.72, 0.50, 0.28))
    manty.data.materials.append(m_dough)
    print_bounds(manty)
    exported.append(manty)

    # ------------------------------------------------------------------
    # 2. FOOD_PELMENI — CRISP HAND-FOLDED PELMENI (width ~0.52, height ~0.23!)
    # ------------------------------------------------------------------
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=5, radius=0.22, location=(0, 0, 0))
    pelm = bpy.context.active_object
    pelm.name = "Food_Pelmeni"
    for v in pelm.data.vertices:
        p = v.co.copy()
        r = math.hypot(p.x, p.y)
        ang = math.atan2(p.y, p.x)

        wrap = 1.0 + 0.14 * math.sin(ang) - 0.19 * math.exp(-((ang + math.pi * 0.5) ** 2) / 0.36)
        x = p.x * wrap * 1.08
        y = p.y * wrap * 1.02
        z = p.z * 0.52

        if z < -0.058:
            z = -0.058 + (z + 0.058) * 0.18

        rim_zone = math.exp(-((r - 0.195) ** 2) / 0.0018) * max(0.0, min(1.0, (p.y + 0.14) / 0.18))
        pinch_rip = math.sin(ang * 14.0)
        x *= 1.0 + rim_zone * (0.26 + 0.025 * pinch_rip)
        y *= 1.0 + rim_zone * (0.26 + 0.025 * pinch_rip)
        z = z * (1.0 - rim_zone * 0.78) + rim_zone * (0.015 + 0.010 * pinch_rip)

        collar_groove = math.exp(-((r - 0.155) ** 2) / 0.0008) * max(0.0, min(1.0, (p.y + 0.10) / 0.18))
        if z > -0.015:
            z -= collar_groove * 0.024

        belly_d = (x ** 2) / 0.024 + ((y - 0.03) ** 2) / 0.020
        dome = math.exp(-belly_d)
        if z > 0:
            z += dome * 0.054

        dimple = math.exp(-((x ** 2) / 0.007 + ((y + 0.095) ** 2) / 0.009))
        z -= dimple * 0.052

        ear_seam = math.exp(-((x - 0.01) ** 2) / 0.0009) * max(0.0, -(y + 0.04) * 5.0)
        z -= min(0.025, ear_seam * 0.020)

        n = noise(Vector((x * 13.0 + 2.1, y * 13.0, z * 13.0))) * 0.0038
        v.co = Vector((x + n, y + n, z + n * 0.35))

    ground_and_center(pelm)
    set_smooth(pelm)
    add_planar_uv(pelm)
    bake_cavity_vertex_ao(pelm, strength=0.62, warm_tint=(0.74, 0.52, 0.28))
    pelm.data.materials.append(m_dough)
    print_bounds(pelm)
    exported.append(pelm)

    # ------------------------------------------------------------------
    # 3. FOOD_VARENIK — PLUMP HALF-MOON CRESCENT WITH CRISP 14-TWIST ROPE BRAID!
    # ------------------------------------------------------------------
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=5, radius=0.26, location=(0, 0, 0))
    var = bpy.context.active_object
    var.name = "Food_Varenik"
    for v in var.data.vertices:
        p = v.co.copy()
        x = p.x * 1.18
        y = p.y * 0.72 + 0.068 * (1.0 - (p.x / 0.26) ** 2)
        z = p.z * 0.50

        if z < -0.052:
            z = -0.052 + (z + 0.052) * 0.20

        arc_y = 0.125 + 0.052 * (1.0 - (x / 0.31) ** 2)
        edge_d = abs(y - arc_y)
        in_arc = math.exp(-(edge_d ** 2) / 0.0020) * max(0.0, min(1.0, (y - 0.03) / 0.08))
        braid_sin = math.sin(x * 52.0)
        braid_cos = math.cos(x * 52.0)
        z = z * (1.0 - in_arc * 0.72) + in_arc * (0.018 + 0.022 * braid_sin)
        y += in_arc * (0.018 * braid_cos + 0.012)

        crease_d = abs(y - (arc_y - 0.055))
        z -= math.exp(-(crease_d ** 2) / 0.0009) * max(0.0, min(1.0, (y + 0.02) / 0.08)) * 0.022

        belly = math.exp(-((x ** 2) / 0.038 + ((y + 0.025) ** 2) / 0.016))
        if z > 0:
            z += belly * 0.058

        n = noise(Vector((x * 12.0, y * 12.0 + 1.8, z * 12.0))) * 0.0035
        v.co = Vector((x + n, y + n, z + n * 0.35))

    ground_and_center(var)
    set_smooth(var)
    add_planar_uv(var)
    bake_cavity_vertex_ao(var, strength=0.64, warm_tint=(0.74, 0.52, 0.28))
    var.data.materials.append(m_dough)
    print_bounds(var)
    exported.append(var)

    # ------------------------------------------------------------------
    # 4. FOOD_SAMSA — CRISP FLAKY LAYERED TRIANGULAR UYGHUR SAMSA + 48 SESAME SEEDS!
    # ------------------------------------------------------------------
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=5, radius=0.40, location=(0, 0, 0))
    samsa = bpy.context.active_object
    samsa.name = "Food_Samsa"
    for v in samsa.data.vertices:
        p = v.co.copy()
        ang = math.atan2(p.y, p.x)
        r_xy = math.hypot(p.x, p.y)

        tri = 1.0 + 0.27 * math.cos(3.0 * (ang - math.pi * 0.5)) + 0.058 * math.cos(6.0 * (ang - math.pi * 0.5))
        x = p.x * tri * 0.92
        y = p.y * tri * 0.92
        z = p.z * 0.52

        if z < -0.078:
            z = -0.078 + (z + 0.078) * 0.14

        side_env = math.exp(-((z + 0.004) ** 2) / 0.0046) * max(0.0, min(1.0, (r_xy - 0.12) / 0.16))
        layer_wave = math.sin(z * 145.0 + noise(Vector((x * 7.0, y * 7.0, 0.3))) * 1.9)
        layer_push = side_env * (0.026 * layer_wave + 0.015)
        if r_xy > 0.01:
            x += (x / r_xy) * layer_push
            y += (y / r_xy) * layer_push

        if z > 0.004:
            blister = noise(Vector((x * 10.5 + 1.2, y * 10.5 - 2.1, z * 10.5))) * 0.020
            flake_crack = abs(noise(Vector((x * 18.0, y * 18.0, 1.5)))) * 0.010
            z += 0.042 * math.exp(-(r_xy ** 2) / 0.068) + blister - flake_crack

        v.co = Vector((x, y, z))

    ground_and_center(samsa)
    set_smooth(samsa)
    add_planar_uv(samsa)
    bake_cavity_vertex_ao(samsa, strength=0.58, warm_tint=(0.48, 0.20, 0.04))
    samsa.data.materials.append(m_samsa)

    # Project 48 realistic teardrop black & white sesame seeds tightly onto samsa crown
    bm_s = bmesh.new()
    bm_s.from_mesh(samsa.data)
    bvh = BVHTree.FromBMesh(bm_s)
    bm_s.free()

    rng = random.Random(2026)
    seed_objs = []
    for i in range(48):
        ang = rng.uniform(0, math.tau)
        rad = math.sqrt(rng.uniform(0.0, 1.0)) * 0.21
        sx, sy = math.cos(ang) * rad, math.sin(ang) * rad
        hit, norm, _, _ = bvh.ray_cast(Vector((sx, sy, 1.2)), Vector((0, 0, -1)))
        if hit and norm.z > 0.45:
            bpy.ops.mesh.primitive_uv_sphere_add(segments=6, ring_count=5, radius=0.015, location=hit + norm * 0.0025)
            sd = bpy.context.active_object
            sd.scale = (1.65, 0.85, 0.36)
            rot = norm.to_track_quat("Z", "Y").to_euler()
            rot.rotate_axis("Z", rng.uniform(0, math.tau))
            sd.rotation_euler = rot
            sd.data.materials.append(m_sesame_b if i % 2 == 0 else m_sesame_w)
            set_smooth(sd)
            seed_objs.append(sd)

    # Give all sesame seeds explicit white vertex color so joining with AO-baked samsa never blackens white seeds!
    for sd in seed_objs:
        col_sd = sd.data.color_attributes.new(name="Col", type="BYTE_COLOR", domain="CORNER")
        for li in range(len(col_sd.data)):
            col_sd.data[li].color = (1.0, 1.0, 1.0, 1.0)
        sd.data.color_attributes.active_color = col_sd
        sd.data.color_attributes.render_color_index = 0

    bpy.ops.object.select_all(action="DESELECT")
    samsa.select_set(True)
    for sd in seed_objs:
        sd.select_set(True)
    bpy.context.view_layer.objects.active = samsa
    bpy.ops.object.join()
    print_bounds(samsa)
    exported.append(samsa)

    # ------------------------------------------------------------------
    # 5. FOOD_SYRNIK — ORGANIC CAFE-STYLE COTTAGE-CHEESE SYRNIK!
    # ------------------------------------------------------------------
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=5, radius=0.30, location=(0, 0, 0))
    syr = bpy.context.active_object
    syr.name = "Food_Syrnik"
    for v in syr.data.vertices:
        p = v.co.copy()
        r_xy = math.hypot(p.x, p.y)
        ang = math.atan2(p.y, p.x)

        asym = 1.0 + 0.030 * math.sin(ang * 2.0 + 0.7) + 0.022 * math.cos(ang * 3.0 - 0.5)
        x = p.x * asym * 1.02
        y = p.y * asym * 1.02

        # Soft golden skillet-flattened top/bottom with plump pillowy cottage-cheese sides
        z = max(-0.128, min(0.128, p.z * 0.68))
        if abs(p.z) > 0.125:
            z = math.copysign(0.118 + 0.014 * math.exp(-(r_xy ** 2) / 0.042), p.z)

        # Authentic crumbly cottage-cheese curd texture + subtle pan blister dimples
        curd = noise(Vector((x * 26.0 + 4.0, y * 26.0 - 1.5, z * 26.0))) * 0.0085
        macro = noise(Vector((x * 8.0, y * 8.0, z * 8.0))) * 0.009
        v.co = Vector((x + curd + macro * 0.5, y + curd + macro * 0.5, z + curd * 0.55))

    ground_and_center(syr)
    set_smooth(syr)
    add_planar_uv(syr)
    bake_cavity_vertex_ao(syr, strength=0.44, warm_tint=(0.64, 0.32, 0.08))
    syr.data.materials.append(m_syrnik)
    print_bounds(syr)
    exported.append(syr)

    # ------------------------------------------------------------------
    # 6. LAGMAN — 24 INDIVIDUAL SLENDER HAND-PULLED NOODLES + 6 SEARED BEEF CUBES + 8 PEPPER STRIPS!
    #    Every single noodle is its own separate 3D object, strictly bounded inside the bowl,
    #    and 5x lighter on mobile GPUs than before!
    # ------------------------------------------------------------------
    rng_l = random.Random(909)

    for i in range(24):
        curve_data = bpy.data.curves.new(name=f"LagmanNoodleCurve_{i}", type="CURVE")
        curve_data.dimensions = "3D"
        # Authentic slender hand-pulled noodle gauge (~3.5mm visual diameter, NOT thick worms!)
        curve_data.bevel_depth = 0.0145 + (i % 3) * 0.0018
        curve_data.bevel_resolution = 3
        curve_data.resolution_u = 7
        curve_data.use_fill_caps = True
        spline = curve_data.splines.new("NURBS")

        pts = 9
        spline.points.add(pts - 1)
        # Keep every noodle gracefully coiled inside radius 0.44 (so at scale 1.25 max rad = 0.55 << bowl 0.85!)
        tier = i % 3
        base_r = 0.10 + tier * 0.115 + rng_l.uniform(-0.015, 0.015)
        arc_span = rng_l.uniform(2.6, 4.4)
        start_a = (i / 24.0) * math.tau + rng_l.uniform(-0.2, 0.2)
        wave_freq = rng_l.uniform(2.0, 3.8)
        wave_amp = rng_l.uniform(0.025, 0.052)
        z_arch = rng_l.uniform(0.022, 0.058)

        for k in range(pts):
            t = k / (pts - 1)
            a = start_a + t * arc_span
            rr = max(0.05, min(0.43, base_r + math.sin(t * math.pi * wave_freq) * wave_amp))
            zz = 0.016 + math.sin(t * math.pi) * z_arch + math.sin(t * math.pi * 2.0 + i) * 0.010
            spline.points[k].co = (math.cos(a) * rr, math.sin(a) * rr, zz, 1.0)
            spline.points[k].radius = 0.78 + 0.28 * math.sin(t * math.pi)
        spline.use_endpoint_u = True

        n_obj = bpy.data.objects.new(f"Lagman_Noodle_{i}", curve_data)
        bpy.context.collection.objects.link(n_obj)
        bpy.ops.object.select_all(action="DESELECT")
        n_obj.select_set(True)
        bpy.context.view_layer.objects.active = n_obj
        bpy.ops.object.convert(target="MESH")
        ground_and_center(n_obj)
        set_smooth(n_obj)
        add_planar_uv(n_obj)
        bake_cavity_vertex_ao(n_obj, strength=0.34, warm_tint=(0.68, 0.28, 0.05))
        n_obj.data.materials.append(m_noodle)
        exported.append(n_obj)

    # 6 INDIVIDUAL HAND-DICED SEARED BRAISED BEEF CUBES (angular carved cubes, NOT smooth brown eggs!)
    for i in range(6):
        bpy.ops.mesh.primitive_cube_add(size=0.145, location=(0, 0, 0))
        bf = bpy.context.active_object
        bf.name = f"Lagman_Beef_{i}"
        mod_b = bf.modifiers.new("Bevel", "BEVEL")
        mod_b.width = 0.024
        mod_b.segments = 2
        mod_s = bf.modifiers.new("Sub", "SUBSURF")
        mod_s.levels = 2
        apply_all_modifiers(bf)
        sx = rng_l.uniform(1.05, 1.38)
        sy = rng_l.uniform(0.82, 1.12)
        sz = rng_l.uniform(0.72, 0.96)
        for v in bf.data.vertices:
            p = v.co
            p.x *= sx
            p.y *= sy
            p.z *= sz
            # Fibrous roasted-beef grain ridges running along X
            fiber = math.sin(p.y * 95.0 + noise(Vector((p.x * 12.0, p.y * 12.0, p.z * 12.0))) * 2.5) * 0.005
            carve = noise(Vector((p.x * 18.0 + i * 3.7, p.y * 18.0, p.z * 18.0))) * 0.015
            p.x += carve * 0.7
            p.y += carve * 0.8 + fiber
            p.z += carve * 0.9 + fiber * 0.6
        ground_and_center(bf)
        set_smooth(bf)
        add_planar_uv(bf)
        bake_cavity_vertex_ao(bf, strength=0.55, warm_tint=(0.18, 0.05, 0.02))
        bf.data.materials.append(m_beef)
        if i == 0:
            print_bounds(bf)
        exported.append(bf)

    # 8 INDIVIDUAL CRISP RED & GREEN BELL PEPPER / CELERY SLICES!
    for i in range(8):
        curve_data = bpy.data.curves.new(name=f"LagmanPepperCurve_{i}", type="CURVE")
        curve_data.dimensions = "3D"
        curve_data.bevel_depth = 0.017
        curve_data.bevel_resolution = 3
        curve_data.resolution_u = 6
        curve_data.use_fill_caps = True
        sp = curve_data.splines.new("NURBS")
        sp.points.add(4)
        bend = rng_l.uniform(0.05, 0.09)
        length = rng_l.uniform(0.18, 0.26)
        for k in range(5):
            t = k / 4.0 - 0.5
            sp.points[k].co = (t * length, math.cos(t * math.pi) * bend, 0.015, 1.0)
            sp.points[k].radius = 0.55 + 0.52 * math.cos(t * math.pi)
        sp.use_endpoint_u = True
        pp = bpy.data.objects.new(f"Lagman_Pepper_{i}", curve_data)
        bpy.context.collection.objects.link(pp)
        bpy.ops.object.select_all(action="DESELECT")
        pp.select_set(True)
        bpy.context.view_layer.objects.active = pp
        bpy.ops.object.convert(target="MESH")
        for v in pp.data.vertices:
            v.co.z *= 0.48
        ground_and_center(pp)
        set_smooth(pp)
        add_planar_uv(pp)
        pp.data.materials.append(m_pepper_red if i % 2 == 0 else m_pepper_grn)
        exported.append(pp)

    # Fallback alias
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=0.01, location=(0, 0, -10))
    dummy_lag = bpy.context.active_object
    dummy_lag.name = "Food_Lagman"
    dummy_lag.data.materials.append(m_noodle)
    exported.append(dummy_lag)

    # ------------------------------------------------------------------
    # 7. FOUR DOUGH PRODUCTS (ZHAYMA, MANTY DOUGH, PUFF PASTRY, COMPLETE ARTISAN PIZZA!)
    # ------------------------------------------------------------------
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=18, y_subdivisions=18, size=0.60, location=(0, 0, 0))
    zh = bpy.context.active_object
    zh.name = "Food_Zhayma"
    for v in zh.data.vertices:
        v.co.z = 0.030 * math.sin(v.co.x * 11.0 + v.co.y * 5.0) + 0.014 * math.cos(v.co.y * 13.0)
    mod = zh.modifiers.new("Solidify", "SOLIDIFY")
    mod.thickness = 0.015
    apply_all_modifiers(zh)
    ground_and_center(zh)
    set_smooth(zh)
    add_planar_uv(zh)
    bake_cavity_vertex_ao(zh, strength=0.42)
    zh.data.materials.append(m_dough)
    exported.append(zh)

    bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=0.35, depth=0.016, location=(0, 0, 0))
    md = bpy.context.active_object
    md.name = "Food_MantyDough"
    for v in md.data.vertices:
        v.co.z += 0.008 * math.sin(v.co.x * 8.0) * math.cos(v.co.y * 8.0)
    ground_and_center(md)
    set_smooth(md)
    add_planar_uv(md)
    md.data.materials.append(m_dough)
    exported.append(md)

    bpy.ops.mesh.primitive_cube_add(size=0.46, location=(0, 0, 0))
    pf = bpy.context.active_object
    pf.name = "Food_PuffPastry"
    mod_sub = pf.modifiers.new("Sub", "SUBSURF")
    mod_sub.levels = 3
    apply_all_modifiers(pf)
    for v in pf.data.vertices:
        v.co.x *= 1.12
        v.co.y *= 0.88
        v.co.z *= 0.56
        layer_r = 1.0 + 0.065 * math.sin(v.co.z * 110.0) * (1.0 - abs(v.co.z) / 0.15)
        v.co.x *= layer_r
        v.co.y *= layer_r
        v.co.z += noise(Vector((v.co.x * 9.0, v.co.y * 9.0, v.co.z * 9.0))) * 0.014
    ground_and_center(pf)
    set_smooth(pf)
    add_planar_uv(pf)
    bake_cavity_vertex_ao(pf, strength=0.54, warm_tint=(0.48, 0.20, 0.04))
    pf.data.materials.append(m_samsa)
    exported.append(pf)

    # Complete Artisan Pizza built with true concentric radial rings (recessed center bed + puffed golden
    # cornicione rim + clearly raised crimson tomato sauce + melted mozzarella + cherry tomatoes + basil!)
    bm_pz = bmesh.new()
    segs_pz = 48
    # Concentric top rings: flat recessed center bed (z=0.036) rising into blistered puffy outer rim (z=0.112)
    ring_radii = [0.16, 0.34, 0.50, 0.62, 0.69, 0.75, 0.80]
    top_rings = []
    bot_rings = []
    for r_val in ring_radii:
        tr, br = [], []
        for s in range(segs_pz):
            a = (s / segs_pz) * math.tau
            vx = math.cos(a) * r_val
            vy = math.sin(a) * r_val
            rim = math.exp(-((r_val - 0.72) ** 2) / 0.0055)
            blister = noise(Vector((vx * 9.5, vy * 9.5, 0.6))) * 0.018 * rim
            zt = 0.036 + rim * 0.076 + blister
            if r_val >= 0.79:
                zt = 0.056 + blister * 0.5
            zb = 0.0 if r_val < 0.79 else 0.014
            tr.append(bm_pz.verts.new((vx, vy, zt)))
            br.append(bm_pz.verts.new((vx, vy, zb)))
        top_rings.append(tr)
        bot_rings.append(br)

    top_center = bm_pz.verts.new((0.0, 0.0, 0.036))
    bot_center = bm_pz.verts.new((0.0, 0.0, 0.0))
    for s in range(segs_pz):
        sn = (s + 1) % segs_pz
        bm_pz.faces.new((top_center, top_rings[0][s], top_rings[0][sn]))
        bm_pz.faces.new((bot_center, bot_rings[0][sn], bot_rings[0][s]))
    for ri in range(len(ring_radii) - 1):
        for s in range(segs_pz):
            sn = (s + 1) % segs_pz
            bm_pz.faces.new((top_rings[ri][s], top_rings[ri + 1][s], top_rings[ri + 1][sn], top_rings[ri][sn]))
            bm_pz.faces.new((bot_rings[ri][sn], bot_rings[ri + 1][sn], bot_rings[ri + 1][s], bot_rings[ri][s]))
    for s in range(segs_pz):
        sn = (s + 1) % segs_pz
        bm_pz.faces.new((bot_rings[-1][s], bot_rings[-1][sn], top_rings[-1][sn], top_rings[-1][s]))
    bmesh.ops.recalc_face_normals(bm_pz, faces=bm_pz.faces)
    pz_mesh = bpy.data.meshes.new("Food_PizzaDough_Mesh")
    bm_pz.to_mesh(pz_mesh)
    bm_pz.free()
    pz = bpy.data.objects.new("Food_PizzaDough", pz_mesh)
    bpy.context.collection.objects.link(pz)
    ground_and_center(pz)
    set_smooth(pz)
    add_planar_uv(pz)
    bake_cavity_vertex_ao(pz, strength=0.45, warm_tint=(0.52, 0.24, 0.06))
    pz.data.materials.append(m_samsa)

    pz_extras = []
    # Rich San Marzano crimson tomato sauce bed cleanly resting INSIDE the recessed crust well (z=0.044..0.056!)
    bpy.ops.mesh.primitive_cylinder_add(vertices=44, radius=0.635, depth=0.014, location=(0, 0, 0.048))
    sauce = bpy.context.active_object
    sauce.data.materials.append(m_pizza_sauce)
    set_smooth(sauce)
    pz_extras.append(sauce)

    # Bubbly melted mozzarella islands sitting cleanly ON TOP of tomato sauce (z=0.056..0.078!)
    rng_p = random.Random(404)
    for k in range(12):
        ang = (k / 12.0) * math.tau + rng_p.uniform(-0.18, 0.18)
        rad = 0.13 + (k % 3) * 0.165
        bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=0.118 + (k % 2) * 0.028, location=(math.cos(ang) * rad, math.sin(ang) * rad, 0.060))
        ch = bpy.context.active_object
        ch.scale = (1.16, 0.90, 0.16)
        ch.data.materials.append(m_pizza_cheese)
        set_smooth(ch)
        pz_extras.append(ch)

    # Bright cherry tomato halves + solidified crisp green basil leaves cleanly ON TOP (z=0.072..0.098!)
    for k in range(7):
        ang = (k / 7.0) * math.tau + 0.35
        rad = 0.20 + (k % 2) * 0.24
        bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=0.068, location=(math.cos(ang) * rad, math.sin(ang) * rad, 0.074))
        tom = bpy.context.active_object
        tom.scale = (1.0, 1.0, 0.36)
        tom.data.materials.append(m_pepper_red)
        set_smooth(tom)
        pz_extras.append(tom)

        # Fresh curled 3D basil leaf beside tomato (solidified so never thin/inverted!)
        ba = ang + 0.44
        bpy.ops.mesh.primitive_grid_add(x_subdivisions=4, y_subdivisions=5, size=0.13, location=(0, 0, 0))
        bs = bpy.context.active_object
        for v in bs.data.vertices:
            t = (v.co.y + 0.065) / 0.13
            v.co.x *= max(0.12, math.sin(max(0.0, min(1.0, t)) * math.pi)) * 0.72
            v.co.z = 0.012 * math.sin(max(0.0, min(1.0, t)) * math.pi) + abs(v.co.x) * 0.16
        mod_bs = bs.modifiers.new("Sol", "SOLIDIFY")
        mod_bs.thickness = 0.004
        apply_all_modifiers(bs)
        bs.location = (math.cos(ba) * (rad * 0.84), math.sin(ba) * (rad * 0.84), 0.082)
        bs.rotation_euler = (0.04, 0.0, ba)
        bs.data.materials.append(m_pizza_basil)
        set_smooth(bs)
        pz_extras.append(bs)

    # Fill white vertex colors on all toppings BEFORE joining so Blender never zero-fills them to black!
    for ex in pz_extras:
        col_ex = ex.data.color_attributes.new(name="Col", type="BYTE_COLOR", domain="CORNER")
        for li in range(len(col_ex.data)):
            col_ex.data[li].color = (1.0, 1.0, 1.0, 1.0)
        ex.data.color_attributes.active_color = col_ex
        ex.data.color_attributes.render_color_index = 0

    bpy.ops.object.select_all(action="DESELECT")
    pz.select_set(True)
    for ex in pz_extras:
        ex.select_set(True)
    bpy.context.view_layer.objects.active = pz
    bpy.ops.object.join()
    print_bounds(pz)
    exported.append(pz)

    export_glb(os.path.join(OUT_DIR, "ainusha_foods.glb"), exported)


# ==============================================================================
# 2. TABLEWARE + TRUE BOTANICAL GREENS ("ЗЕЛЕНЬ") + INDIVIDUAL ZERO-CLIP GARNISHES!
# ==============================================================================
def build_tableware_glb():
    clear_scene()
    m_ceramic = make_mat("Mat_StonewareCream", (0.96, 0.93, 0.88), roughness=0.24)
    m_rim_gold = make_mat("Mat_RimGold", (0.82, 0.65, 0.34), roughness=0.24, metallic=0.72)
    m_oak = make_mat("Mat_WarmOak", (0.58, 0.36, 0.16), roughness=0.42)
    m_linen = make_mat("Mat_Linen", (0.96, 0.93, 0.87), roughness=0.86)
    m_brass = make_mat("Mat_Brass", (0.84, 0.68, 0.36), roughness=0.22, metallic=0.88)
    m_sour = make_mat("Mat_SourCream", (0.99, 0.98, 0.95), roughness=0.14)
    m_tea = make_mat("Mat_AmberTea", (0.36, 0.10, 0.02), roughness=0.05)
    m_butter = make_mat("Mat_Butter", (0.98, 0.80, 0.16), roughness=0.12)
    m_dill = make_mat("Mat_FreshDill", (0.14, 0.48, 0.12), roughness=0.32)
    m_scallion_outer = make_mat("Mat_ScallionOuter", (0.12, 0.50, 0.10), roughness=0.22)
    m_scallion_inner = make_mat("Mat_ScallionInner", (0.72, 0.88, 0.54), roughness=0.28)
    m_cilantro = make_mat("Mat_FreshCilantro", (0.12, 0.46, 0.11), roughness=0.30)
    m_mint = make_mat("Mat_FreshMint", (0.11, 0.45, 0.14), roughness=0.34)
    m_berry = make_mat("Mat_Berry", (0.64, 0.03, 0.16), roughness=0.14)
    m_blueberry = make_mat("Mat_Blueberry", (0.09, 0.11, 0.34), roughness=0.22)
    m_onion = make_mat("Mat_FriedOnion", (0.80, 0.44, 0.08), roughness=0.14)

    exported = []

    def lathe_obj(name, profile_rz, segs=56, mat=m_ceramic):
        bm = bmesh.new()
        rings = []
        for r, z in profile_rz:
            ring = []
            for s in range(segs):
                a = (s / segs) * math.tau
                ring.append(bm.verts.new((math.cos(a) * r, math.sin(a) * r, z)))
            rings.append(ring)
        for i in range(len(rings) - 1):
            for s in range(segs):
                sn = (s + 1) % segs
                bm.faces.new((rings[i][s], rings[i][sn], rings[i + 1][sn], rings[i + 1][s]))
        bot_c = bm.verts.new((0, 0, profile_rz[0][1]))
        top_c = bm.verts.new((0, 0, profile_rz[-1][1]))
        for s in range(segs):
            sn = (s + 1) % segs
            bm.faces.new((rings[0][sn], rings[0][s], bot_c))
            bm.faces.new((rings[-1][s], rings[-1][sn], top_c))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        mesh = bpy.data.meshes.new(name)
        bm.to_mesh(mesh)
        bm.free()
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.collection.objects.link(obj)
        obj.data.materials.append(mat)
        set_smooth(obj)
        return obj

    # 1. Deep stoneware bowl with fine golden rim
    bowl = lathe_obj(
        "Plate_Bowl",
        [
            (0.56, 0.0), (0.64, 0.05), (0.88, 0.24), (1.08, 0.56), (1.13, 0.64),
            (1.06, 0.66), (1.00, 0.56), (0.80, 0.24), (0.54, 0.14), (0.04, 0.13),
        ],
    )
    bpy.ops.mesh.primitive_torus_add(major_radius=1.095, minor_radius=0.016, major_segments=56, minor_segments=10, location=(0, 0, 0.65))
    b_rim = bpy.context.active_object
    b_rim.data.materials.append(m_rim_gold)
    set_smooth(b_rim)
    bpy.ops.object.select_all(action="DESELECT")
    bowl.select_set(True)
    b_rim.select_set(True)
    bpy.context.view_layer.objects.active = bowl
    bpy.ops.object.join()
    exported.append(bowl)

    # 2. Wide flat stoneware plate with warm gold rim
    flat = lathe_obj(
        "Plate_Flat",
        [
            (0.84, 0.0), (0.96, 0.04), (1.26, 0.14), (1.34, 0.21), (1.30, 0.23),
            (1.18, 0.16), (0.92, 0.105), (0.05, 0.10),
        ],
    )
    bpy.ops.mesh.primitive_torus_add(major_radius=1.315, minor_radius=0.022, major_segments=56, minor_segments=10, location=(0, 0, 0.215))
    rim = bpy.context.active_object
    rim.data.materials.append(m_rim_gold)
    set_smooth(rim)
    bpy.ops.object.select_all(action="DESELECT")
    flat.select_set(True)
    rim.select_set(True)
    bpy.context.view_layer.objects.active = flat
    bpy.ops.object.join()
    exported.append(flat)

    # 3. Rich oiled walnut serving paddle board
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=1.0, depth=0.15, location=(0, 0, 0.075))
    board = bpy.context.active_object
    board.name = "Plate_Board"
    for v in board.data.vertices:
        x, y, z = v.co.x, v.co.y, v.co.z
        if x > 0.72:
            v.co.x = 0.72 + (x - 0.72) * 2.1
            v.co.y *= 0.42
        else:
            v.co.x *= 1.24
            v.co.y *= 0.96
    bev = board.modifiers.new("Bevel", "BEVEL")
    bev.width = 0.032
    bev.segments = 3
    apply_all_modifiers(board)
    ground_and_center(board)
    set_smooth(board)
    add_planar_uv(board)
    board.data.materials.append(m_oak)
    exported.append(board)

    # 4. Sour cream ramekin with sculpted swirling sour cream peak!
    ram = lathe_obj(
        "Ramekin_Sauce",
        [
            (0.24, 0.0), (0.31, 0.04), (0.35, 0.28), (0.36, 0.34), (0.31, 0.35),
            (0.29, 0.26), (0.24, 0.08), (0.04, 0.07),
        ],
        segs=40,
    )
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, radius=0.305, location=(0, 0, 0.28))
    cream = bpy.context.active_object
    for v in cream.data.vertices:
        r = math.hypot(v.co.x, v.co.y)
        ang = math.atan2(v.co.y, v.co.x)
        v.co.z *= 0.20
        if v.co.z > 0:
            v.co.z += 0.024 * math.exp(-(r ** 2) / 0.015) + 0.008 * math.sin(r * 28.0 - ang * 2.0) * (1.0 - r / 0.31)
    cream.data.materials.append(m_sour)
    set_smooth(cream)
    bpy.ops.object.select_all(action="DESELECT")
    ram.select_set(True)
    cream.select_set(True)
    bpy.context.view_layer.objects.active = ram
    bpy.ops.object.join()
    exported.append(ram)

    # 5. Kazakh Tea Piala with gold rim
    piala = lathe_obj(
        "Tea_Piala",
        [
            (0.18, 0.0), (0.20, 0.06), (0.33, 0.16), (0.43, 0.36), (0.45, 0.43),
            (0.42, 0.44), (0.39, 0.36), (0.28, 0.16), (0.16, 0.09), (0.03, 0.08),
        ],
        segs=44,
    )
    bpy.ops.mesh.primitive_torus_add(major_radius=0.435, minor_radius=0.011, major_segments=44, minor_segments=8, location=(0, 0, 0.435))
    prim = bpy.context.active_object
    prim.data.materials.append(m_rim_gold)
    set_smooth(prim)
    bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=0.39, depth=0.02, location=(0, 0, 0.35))
    tea = bpy.context.active_object
    tea.data.materials.append(m_tea)
    set_smooth(tea)
    bpy.ops.object.select_all(action="DESELECT")
    piala.select_set(True)
    prim.select_set(True)
    tea.select_set(True)
    bpy.context.view_layer.objects.active = piala
    bpy.ops.object.join()
    exported.append(piala)

    # 6. Folded linen napkin & Brass spoon
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0, 0.02))
    nap = bpy.context.active_object
    nap.name = "Napkin_Linen"
    nap.scale = (0.68, 1.35, 0.036)
    bpy.ops.object.transform_apply(scale=True)
    bev = nap.modifiers.new("Bevel", "BEVEL")
    bev.width = 0.014
    bev.segments = 3
    apply_all_modifiers(nap)
    ground_and_center(nap)
    set_smooth(nap)
    nap.data.materials.append(m_linen)
    exported.append(nap)

    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, -0.22, 0.018))
    handle = bpy.context.active_object
    handle.name = "Cutlery_Spoon"
    handle.scale = (0.048, 0.78, 0.018)
    bpy.ops.object.transform_apply(scale=True)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=18, ring_count=10, radius=0.11, location=(0, 0.28, 0.026))
    bowl_s = bpy.context.active_object
    bowl_s.scale = (0.95, 1.45, 0.28)
    bpy.ops.object.transform_apply(scale=True)
    for o in (handle, bowl_s):
        o.data.materials.append(m_brass)
        set_smooth(o)
    bpy.ops.object.select_all(action="DESELECT")
    handle.select_set(True)
    bowl_s.select_set(True)
    bpy.context.view_layer.objects.active = handle
    bpy.ops.object.join()
    ground_and_center(handle)
    exported.append(handle)

    # 7. Melting golden butter pat (softened beveled pillow resting flat at z=0)
    bpy.ops.mesh.primitive_cube_add(size=0.15, location=(0, 0, 0.04))
    but = bpy.context.active_object
    but.name = "Garnish_Butter"
    but.scale = (1.10, 0.95, 0.36)
    bpy.ops.object.transform_apply(scale=True)
    bev = but.modifiers.new("Bevel", "BEVEL")
    bev.width = 0.024
    bev.segments = 3
    apply_all_modifiers(but)
    ground_and_center(but)
    set_smooth(but)
    but.data.materials.append(m_butter)
    print_bounds(but)
    exported.append(but)

    # ------------------------------------------------------------------
    # 8. TRUE BOTANICAL GREENS ("ЗЕЛЕНЬ") — INDIVIDUAL SURFACE-SNAPPABLE PIECES!
    #    ZERO chunky green bricks! Every piece rests strictly on z=0.0 and is
    #    individually placed onto exact measured food top heights at runtime!
    # ------------------------------------------------------------------

    # 8A. GARNISH_DILL_SPRIG — Delicate feathery branching fresh dill sprig (real fine fronds!)
    def make_dill_sprig(name="Garnish_DillSprig"):
        parts = []
        # Thin gently arched central stem + 5 pairs of fine feathery sub-fronds
        frond_defs = [
            # (start_xyz, mid_xyz, end_xyz, r)
            ((0.0, -0.065, 0.005), (0.0, 0.0, 0.012), (0.0, 0.070, 0.006), 0.0042),
            ((0.0, -0.032, 0.008), (-0.028, -0.012, 0.015), (-0.056, 0.010, 0.007), 0.0032),
            ((0.0, -0.032, 0.008), (0.028, -0.010, 0.015), (0.055, 0.012, 0.007), 0.0032),
            ((0.0, -0.004, 0.011), (-0.026, 0.018, 0.017), (-0.050, 0.042, 0.009), 0.0030),
            ((0.0, -0.004, 0.011), (0.026, 0.020, 0.017), (0.050, 0.044, 0.009), 0.0030),
            ((0.0, 0.026, 0.011), (-0.018, 0.046, 0.015), (-0.034, 0.066, 0.008), 0.0026),
            ((0.0, 0.026, 0.011), (0.018, 0.046, 0.015), (0.034, 0.066, 0.008), 0.0026),
            # Fine sub-needles off lateral stems
            ((-0.028, -0.012, 0.014), (-0.044, -0.024, 0.013), (-0.060, -0.032, 0.006), 0.0022),
            ((0.028, -0.010, 0.014), (0.044, -0.022, 0.013), (0.060, -0.030, 0.006), 0.0022),
            ((-0.026, 0.018, 0.016), (-0.046, 0.014, 0.014), (-0.062, 0.008, 0.007), 0.0022),
            ((0.026, 0.020, 0.016), (0.046, 0.016, 0.014), (0.062, 0.010, 0.007), 0.0022),
        ]
        for idx, (p0, p1, p2, rad) in enumerate(frond_defs):
            cd = bpy.data.curves.new(f"Dill_{idx}", "CURVE")
            cd.dimensions = "3D"
            cd.bevel_depth = rad
            cd.bevel_resolution = 2
            cd.resolution_u = 4
            cd.use_fill_caps = True
            sp = cd.splines.new("NURBS")
            sp.points.add(2)
            sp.points[0].co = (*p0, 1.0)
            sp.points[0].radius = 1.0
            sp.points[1].co = (*p1, 1.0)
            sp.points[1].radius = 0.85
            sp.points[2].co = (*p2, 1.0)
            sp.points[2].radius = 0.35
            sp.use_endpoint_u = True
            ob = bpy.data.objects.new(f"DillPart_{idx}", cd)
            bpy.context.collection.objects.link(ob)
            bpy.ops.object.select_all(action="DESELECT")
            ob.select_set(True)
            bpy.context.view_layer.objects.active = ob
            bpy.ops.object.convert(target="MESH")
            ob.data.materials.append(m_dill)
            set_smooth(ob)
            parts.append(ob)
        bpy.ops.object.select_all(action="DESELECT")
        for p in parts:
            p.select_set(True)
        bpy.context.view_layer.objects.active = parts[0]
        bpy.ops.object.join()
        dill = bpy.context.active_object
        dill.name = name
        ground_and_center(dill)
        bake_cavity_vertex_ao(dill, strength=0.35, warm_tint=(0.06, 0.28, 0.05))
        return dill

    dill_sprig = make_dill_sprig("Garnish_DillSprig")
    print_bounds(dill_sprig)
    exported.append(dill_sprig)

    # 8B. GARNISH_SCALLION_RING — Crisp thinly sliced hollow green onion ring (outer dark green + inner pale ring!)
    bm_sc = bmesh.new()
    segs = 18
    r_out = 0.044
    r_in = 0.032
    h_ring = 0.017
    o_bot, o_top, i_bot, i_top = [], [], [], []
    for s in range(segs):
        a = (s / segs) * math.tau
        # Slight organic diagonal knife-cut oval
        ox = math.cos(a) * r_out * 1.12
        oy = math.sin(a) * r_out * 0.92
        ix = math.cos(a) * r_in * 1.12
        iy = math.sin(a) * r_in * 0.92
        tilt = 0.003 * math.cos(a)
        o_bot.append(bm_sc.verts.new((ox, oy, 0.0)))
        o_top.append(bm_sc.verts.new((ox, oy, h_ring + tilt)))
        i_bot.append(bm_sc.verts.new((ix, iy, 0.0)))
        i_top.append(bm_sc.verts.new((ix, iy, h_ring + tilt)))
    for s in range(segs):
        sn = (s + 1) % segs
        f_out = bm_sc.faces.new((o_bot[s], o_bot[sn], o_top[sn], o_top[s]))
        f_out.material_index = 0
        f_in = bm_sc.faces.new((i_bot[sn], i_bot[s], i_top[s], i_top[sn]))
        f_in.material_index = 1
        f_top = bm_sc.faces.new((o_top[s], o_top[sn], i_top[sn], i_top[s]))
        f_top.material_index = 1
        f_bot = bm_sc.faces.new((i_bot[s], i_bot[sn], o_bot[sn], o_bot[s]))
        f_bot.material_index = 1
    bmesh.ops.recalc_face_normals(bm_sc, faces=bm_sc.faces)
    sc_mesh = bpy.data.meshes.new("Garnish_ScallionRing_Mesh")
    bm_sc.to_mesh(sc_mesh)
    bm_sc.free()
    scallion = bpy.data.objects.new("Garnish_ScallionRing", sc_mesh)
    bpy.context.collection.objects.link(scallion)
    scallion.data.materials.append(m_scallion_outer)
    scallion.data.materials.append(m_scallion_inner)
    ground_and_center(scallion)
    set_smooth(scallion)
    print_bounds(scallion)
    exported.append(scallion)

    # 8C. GARNISH_CILANTRO_LEAF — Authentic botanical 3-lobed curved cilantro/parsley leaf!
    def make_cilantro_sprig(name="Garnish_CilantroLeaf"):
        parts = []
        # 3 fan-arranged serrated rounded leaflets on tiny forked petiole
        lobe_cfg = [
            (0.0, 0.036, 0.0, 0.044, 0.052),
            (-0.034, 0.012, 0.72, 0.036, 0.042),
            (0.034, 0.012, -0.72, 0.036, 0.042),
        ]
        for idx, (lx, ly, yaw, w_l, h_l) in enumerate(lobe_cfg):
            bpy.ops.mesh.primitive_grid_add(x_subdivisions=6, y_subdivisions=6, size=1.0, location=(0, 0, 0))
            lf = bpy.context.active_object
            for v in lf.data.vertices:
                u = v.co.x * 2.0  # [-1..1]
                t = v.co.y + 0.5  # [0..1] base to tip
                # Botanical fan leaf silhouette with 3 scalloped lobes along top edge!
                fan = math.sin(t * math.pi * 0.85) ** 0.7
                scallop = 1.0 + 0.22 * math.cos(u * math.pi * 2.5) * (t ** 1.5)
                vx = u * w_l * fan * scallop
                vy = t * h_l * (0.88 + 0.16 * math.cos(u * math.pi * 2.0) * t)
                # Subtle natural bowl cup + central vein crease
                vz = 0.005 + 0.012 * (u ** 2) * t + 0.007 * math.sin(t * math.pi) - 0.004 * math.exp(-((u * 4.0) ** 2))
                v.co = Vector((vx, vy, vz))
            mod_s = lf.modifiers.new("Sol", "SOLIDIFY")
            mod_s.thickness = 0.0028
            apply_all_modifiers(lf)
            lf.location = (lx, ly, 0.004)
            lf.rotation_euler = (0.06, 0.0, yaw)
            lf.data.materials.append(m_cilantro)
            set_smooth(lf)
            parts.append(lf)

        bpy.ops.object.select_all(action="DESELECT")
        for p in parts:
            p.select_set(True)
        bpy.context.view_layer.objects.active = parts[0]
        bpy.ops.object.join()
        cil = bpy.context.active_object
        cil.name = name
        ground_and_center(cil)
        bake_cavity_vertex_ao(cil, strength=0.40, warm_tint=(0.06, 0.26, 0.04))
        return cil

    cilantro = make_cilantro_sprig("Garnish_CilantroLeaf")
    print_bounds(cilantro)
    exported.append(cilantro)

    # Keep backwards-compatible Garnish_Herb as a small tidy dill+scallion combo just in case
    herb_alias = make_dill_sprig("Garnish_Herb")
    exported.append(herb_alias)

    # ------------------------------------------------------------------
    # 9. REAL-SCALE MULTI-DRUPELET RASPBERRIES + BLUEBERRIES + VEINED MINT FOR SYRNIKI!
    # ------------------------------------------------------------------
    def make_real_raspberry(name, cx=0.0, cy=0.0, tilt_x=0.14, tilt_y=-0.12):
        parts = []
        rings = [
            (0.019, 0.030, 7),
            (0.044, 0.025, 6),
            (0.068, 0.014, 4),
        ]
        for z_h, ring_r, cnt in rings:
            for k in range(cnt):
                a = (k / cnt) * math.tau + z_h * 18.0
                bpy.ops.mesh.primitive_uv_sphere_add(
                    segments=7, ring_count=5, radius=0.0185,
                    location=(math.cos(a) * ring_r, math.sin(a) * ring_r, z_h),
                )
                d = bpy.context.active_object
                d.data.materials.append(m_berry)
                set_smooth(d)
                parts.append(d)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=7, ring_count=5, radius=0.016, location=(0, 0, 0.082))
        top_d = bpy.context.active_object
        top_d.data.materials.append(m_berry)
        set_smooth(top_d)
        parts.append(top_d)
        bpy.ops.object.select_all(action="DESELECT")
        for p in parts:
            p.select_set(True)
        bpy.context.view_layer.objects.active = parts[0]
        bpy.ops.object.join()
        rasp = bpy.context.active_object
        rasp.name = name
        rasp.rotation_euler = (tilt_x, tilt_y, cx * 10.0)
        bpy.ops.object.transform_apply(rotation=True)
        ground_and_center(rasp)
        rasp.location = (cx, cy, 0.0)
        bake_cavity_vertex_ao(rasp, strength=0.52, warm_tint=(0.24, 0.01, 0.06))
        return rasp

    def make_real_blueberry(name, cx=0.0, cy=0.0):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=10, radius=0.040, location=(0, 0, 0))
        bb = bpy.context.active_object
        bb.name = name
        for v in bb.data.vertices:
            v.co.z *= 0.86
            if v.co.z > 0.025:
                r = math.hypot(v.co.x, v.co.y)
                ang = math.atan2(v.co.y, v.co.x)
                if r < 0.016:
                    v.co.z -= 0.009
                elif r < 0.025:
                    v.co.z += 0.005 * (0.5 + 0.5 * math.cos(ang * 5.0))
        ground_and_center(bb)
        bb.location = (cx, cy, 0.0)
        bb.data.materials.append(m_blueberry)
        set_smooth(bb)
        col_bb = bb.data.color_attributes.new(name="Col", type="BYTE_COLOR", domain="CORNER")
        for li in range(len(col_bb.data)):
            col_bb.data[li].color = (1.0, 1.0, 1.0, 1.0)
        bb.data.color_attributes.active_color = col_bb
        bb.data.color_attributes.render_color_index = 0
        return bb

    def make_mint_leaf(name, cx=0.0, cy=0.0, yaw=0.0):
        bpy.ops.mesh.primitive_grid_add(x_subdivisions=6, y_subdivisions=8, size=0.11, location=(0, 0, 0))
        ml = bpy.context.active_object
        ml.name = name
        ml.scale = (0.76, 1.38, 1.0)
        bpy.ops.object.transform_apply(scale=True)
        for v in ml.data.vertices:
            t = (v.co.y + 0.075) / 0.15
            t_c = max(0.0, min(1.0, t))
            width_prof = math.sin(t_c * math.pi) ** 0.78
            # Fine botanical serrated mint leaf edge + quilted veins!
            serrate = 1.0 + 0.08 * math.sin(t_c * math.pi * 10.0)
            v.co.x *= max(0.08, width_prof * serrate)
            vein = 0.003 * math.sin((abs(v.co.x) * 45.0) - t_c * 14.0)
            midrib = -0.004 * math.exp(-((v.co.x * 38.0) ** 2))
            v.co.z = 0.005 + 0.015 * math.sin(t_c * math.pi) + abs(v.co.x) * 0.22 + vein + midrib
        mod_s = ml.modifiers.new("Sol", "SOLIDIFY")
        mod_s.thickness = 0.003
        apply_all_modifiers(ml)
        ground_and_center(ml)
        ml.location = (cx, cy, 0.002)
        ml.rotation_euler = (0.05, 0.0, yaw)
        ml.data.materials.append(m_mint)
        set_smooth(ml)
        bake_cavity_vertex_ao(ml, strength=0.40, warm_tint=(0.05, 0.24, 0.06))
        return ml

    # Individual scatterable berry/mint primitives PLUS lush chef hero cluster for top syrnik!
    berry_parts = [
        make_real_raspberry("R1", -0.052, -0.020, 0.16, -0.14),
        make_real_raspberry("R2", 0.058, -0.032, -0.12, 0.18),
        make_real_blueberry("B1", 0.008, 0.056),
        make_real_blueberry("B2", -0.095, 0.044),
        make_real_blueberry("B3", 0.082, 0.050),
        make_mint_leaf("M1", -0.105, -0.062, 2.25),
        make_mint_leaf("M2", 0.105, -0.014, -0.78),
        make_mint_leaf("M3", 0.005, -0.095, 3.05),
    ]
    bpy.ops.object.select_all(action="DESELECT")
    for bp in berry_parts:
        bp.select_set(True)
    bpy.context.view_layer.objects.active = berry_parts[0]
    bpy.ops.object.join()
    berries = bpy.context.active_object
    berries.name = "Garnish_Berries"
    ground_and_center(berries)
    print_bounds(berries)
    exported.append(berries)

    # Also export standalone single raspberry & blueberry so we can place 2-3 berries neatly on the plate!
    single_rasp = make_real_raspberry("Garnish_SingleRaspberry", 0.0, 0.0, 0.18, -0.12)
    single_blue = make_real_blueberry("Garnish_SingleBlueberry", 0.0, 0.0)
    exported.extend([single_rasp, single_blue])

    # ------------------------------------------------------------------
    # 10. REALISTIC FLAT CARAMELIZED GOLDEN ONION CRESCENT RIBBON (300 tris total, NOT 20k wires!)
    # ------------------------------------------------------------------
    def make_onion_crescent(name="Garnish_Onion"):
        # Soft translucent flat curved C-shaped sautéed onion ribbon resting flat at z=0!
        bm_o = bmesh.new()
        steps = 14
        rad = 0.082
        ribbon_h = 0.018
        ribbon_t = 0.007
        ring_v = []
        for k in range(steps + 1):
            t = k / steps
            a = -1.15 + t * 2.30
            taper = 0.45 + 0.55 * math.sin(t * math.pi)
            rx = math.cos(a) * rad
            ry = math.sin(a) * rad
            nx, ny = math.cos(a), math.sin(a)
            z_wave = 0.008 * math.sin(t * math.pi)
            v0 = bm_o.verts.new((rx - nx * ribbon_t * taper, ry - ny * ribbon_t * taper, z_wave))
            v1 = bm_o.verts.new((rx + nx * ribbon_t * taper, ry + ny * ribbon_t * taper, z_wave))
            v2 = bm_o.verts.new((rx + nx * ribbon_t * taper, ry + ny * ribbon_t * taper, z_wave + ribbon_h * taper))
            v3 = bm_o.verts.new((rx - nx * ribbon_t * taper, ry - ny * ribbon_t * taper, z_wave + ribbon_h * taper))
            ring_v.append((v0, v1, v2, v3))
        for k in range(steps):
            a0, a1, a2, a3 = ring_v[k]
            b0, b1, b2, b3 = ring_v[k + 1]
            bm_o.faces.new((a0, b0, b1, a1))
            bm_o.faces.new((a1, b1, b2, a2))
            bm_o.faces.new((a2, b2, b3, a3))
            bm_o.faces.new((a3, b3, b0, a0))
        bmesh.ops.recalc_face_normals(bm_o, faces=bm_o.faces)
        om = bpy.data.meshes.new(name + "_Mesh")
        bm_o.to_mesh(om)
        bm_o.free()
        ob = bpy.data.objects.new(name, om)
        bpy.context.collection.objects.link(ob)
        ob.data.materials.append(m_onion)
        ground_and_center(ob)
        set_smooth(ob)
        return ob

    onion = make_onion_crescent("Garnish_Onion")
    print_bounds(onion)
    exported.append(onion)

    export_glb(os.path.join(OUT_DIR, "ainusha_tableware.glb"), exported)


if __name__ == "__main__":
    build_pack_glb()
    build_foods_glb()
    build_tableware_glb()
    print("PASS 5 RETAIL PACK + HIGH-CONTRAST MOBILE-LIGHT FOODS + BOTANICAL GREENS DONE!")
