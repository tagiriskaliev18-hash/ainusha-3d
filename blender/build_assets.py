"""
Blender 5.3 headless asset generator for Ainusha 3D Showcase (Pass 3 — Realism & Zero-Collision Rebuild).
Major upgrades driven by visual critique:
  1. AUTHENTIC KAZAKH MANTY: true plump rectangular/oval hand-folded pocket with neat pinched central seam & 4 tucked folded corner ears (ZERO spikes!).
  2. AUTHENTIC UYGHUR LAGMAN: lush multi-strand curved pulled noodles coated in sauce + individually sculpted braised beef chunks, curved red bell pepper strips, green scallion rings & cilantro leaves!
  3. REALISTIC DELICATE CARAMELIZED ONIONS: paper-thin curved C-shaped golden-amber sautéed onion half-rings (ZERO straight brown sticks!).
  4. REALISTIC FEATHERY DILL & GLOSSY BERRIES + MINT LEAF: delicate sculpted garnishes.
  5. ALL 10 PRODUCTS SUPPORTED IN 3D: adds Food_Zhayma (beshbarmak sheets), Food_MantyDough (thin dough circles), Food_PuffPastry (layered rising puff square), Food_PizzaDough (plump crust pizza base)!
  6. PRINTS EXACT BOUNDING RADII so Three.js placement guarantees ZERO interpenetration between any food pieces or tableware!
  7. SUNLIT DAYLIGHT STUDIO PREVIEW SHEET (NO BLACK VOID!).
"""

import math
import os
import random
import bpy
import bmesh
from mathutils import Vector, Matrix, Euler
from mathutils.bvhtree import BVHTree

OUT_DIR = r"c:\Users\user\Desktop\ainusha-3d\public\models"
PREVIEW_PATH = r"c:\Users\user\Desktop\ainusha-3d\blender\preview_sheet_v3.png"
os.makedirs(OUT_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, base_color, roughness=0.5, metallic=0.0, coat=0.0, subsurface=0.0):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Base Color"].default_value = (*base_color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = coat
    if "Subsurface Weight" in bsdf.inputs:
        bsdf.inputs["Subsurface Weight"].default_value = subsurface
    return mat


def set_smooth(obj):
    if obj.type != "MESH":
        return
    obj.data.polygons.foreach_set("use_smooth", [True] * len(obj.data.polygons))
    obj.data.update()


def apply_subsurf(obj, levels=1):
    mod = obj.modifiers.new(name="Subsurf", type="SUBSURF")
    mod.levels = levels
    mod.render_levels = levels
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=mod.name)
    set_smooth(obj)


def assign_mat(obj, mat):
    if len(obj.data.materials) == 0:
        obj.data.materials.append(mat)
    else:
        obj.data.materials[0] = mat


def link_obj(name, mesh, mat=None):
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    if mat:
        assign_mat(obj, mat)
    set_smooth(obj)
    return obj


def ensure_planar_uv(bm, scale=1.0):
    """Assign clean top-down planar UV coordinates (0..1) so high-res procedural culinary textures map crisply."""
    uv_layer = bm.loops.layers.uv.verify()
    xs = [v.co.x for v in bm.verts]
    ys = [v.co.y for v in bm.verts]
    min_x, max_x = min(xs), max(xs)
    min_y, max_y = min(ys), max(ys)
    span_x = max(1e-4, max_x - min_x)
    span_y = max(1e-4, max_y - min_y)
    for f in bm.faces:
        for loop in f.loops:
            u = ((loop.vert.co.x - min_x) / span_x) * scale
            v = ((loop.vert.co.y - min_y) / span_y) * scale
            loop[uv_layer].uv = (u, v)


def export_glb(filepath, objects):
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.export_scene.gltf(
        filepath=filepath,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
        export_yup=True,
    )
    size_kb = os.path.getsize(filepath) / 1024.0
    print(f"[EXPORT] {os.path.basename(filepath)} -> {size_kb:.1f} KB ({len(objects)} objects)")


# ==============================================================================
# 1. STAND-UP CRAFT DOY-PACK POUCH (FLUSH SEAM + OPEN CAVITY + CURVED UV LABEL)
# ==============================================================================
def build_pouch_pack():
    clear_scene()
    mat_kraft = make_mat("Mat_KraftPaper", (0.76, 0.63, 0.46), roughness=0.82, metallic=0.0)
    mat_kraft_inner = make_mat("Mat_KraftInner", (0.20, 0.15, 0.10), roughness=0.72, metallic=0.06)
    mat_zip = make_mat("Mat_BrassZip", (0.24, 0.46, 0.30), roughness=0.35, metallic=0.18)
    mat_label = make_mat("Mat_PouchLabel", (0.98, 0.96, 0.92), roughness=0.48, metallic=0.0, coat=0.10)

    bm = bmesh.new()
    nx, nz = 24, 20
    half_w, h_body = 0.86, 1.88

    def pouch_depth(u, v):
        edge = max(0.0, 1.0 - (abs(u) / 0.94) ** 4.0)
        belly = math.sin(v * math.pi * 0.82 + 0.18) ** 1.15
        bottom_stand = (1.0 - v) ** 1.8 * 0.30
        mouth_open = (v ** 3.2) * 0.125
        ripple = 0.012 * math.sin(u * 5.2 + v * 3.1) * edge * (1.0 - abs(v - 0.5))
        return max(0.014, edge * (0.36 * belly + bottom_stand + mouth_open) + ripple)

    ring_count = nx * 2
    rings = []
    for iz in range(nz + 1):
        v = iz / nz
        z = v * h_body
        ring = []
        for i in range(ring_count):
            if i <= nx:
                u = -1.0 + 2.0 * (i / nx)
                side = -1.0
            else:
                u = 1.0 - 2.0 * ((i - nx) / nx)
                side = 1.0
            w_scale = 1.0 - 0.04 * (v ** 1.6) + 0.025 * math.sin(v * math.pi)
            x = u * half_w * w_scale
            d = pouch_depth(u, v)
            y = side * (0.014 if abs(u) > 0.96 else d)
            z_adj = z + (0.04 * max(0.0, 1.0 - abs(u) ** 2) * (1.0 - abs(d) * 0.5) if iz == 0 else 0.0)
            ring.append(bm.verts.new((x, y, z_adj)))
        rings.append(ring)

    for iz in range(nz):
        for i in range(ring_count):
            ni = (i + 1) % ring_count
            try:
                bm.faces.new((rings[iz][i], rings[iz][ni], rings[iz + 1][ni], rings[iz + 1][i]))
            except ValueError:
                pass
    bottom_center = bm.verts.new((0.0, 0.0, 0.07))
    for i in range(ring_count):
        ni = (i + 1) % ring_count
        try:
            bm.faces.new((rings[0][ni], rings[0][i], bottom_center))
        except ValueError:
            pass

    inner_rings = []
    for k, z_inner in enumerate([h_body, h_body - 0.12, h_body - 0.72, 0.25]):
        scale_xy = [0.96, 0.90, 0.84, 0.70][k]
        inner_rings.append([bm.verts.new((vo.co.x * scale_xy, vo.co.y * scale_xy * 0.86, z_inner)) for vo in rings[-1]])
    for i in range(ring_count):
        ni = (i + 1) % ring_count
        try:
            bm.faces.new((rings[-1][i], rings[-1][ni], inner_rings[0][ni], inner_rings[0][i]))
        except ValueError:
            pass
    for k in range(len(inner_rings) - 1):
        for i in range(ring_count):
            ni = (i + 1) % ring_count
            try:
                bm.faces.new((inner_rings[k][i], inner_rings[k][ni], inner_rings[k + 1][ni], inner_rings[k + 1][i]))
            except ValueError:
                pass

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh_body = bpy.data.meshes.new("Pouch_Body_Mesh")
    bm.to_mesh(mesh_body)
    bm.free()
    obj_body = link_obj("Pouch_Body", mesh_body, mat_kraft)
    obj_body.data.materials.append(mat_kraft_inner)
    for poly in obj_body.data.polygons:
        c = poly.center
        if 0.22 < c.z < h_body - 0.01:
            radial = Vector((c.x, c.y, 0.0))
            if radial.length > 0.01 and poly.normal.dot(radial.normalized()) < -0.25:
                poly.material_index = 1

    bm_z = bmesh.new()
    zn = 20
    z_bot, z_top = [], []
    for i in range(zn + 1):
        u = -0.84 + 1.68 * (i / zn)
        w_scale = 1.0 - 0.04 * (0.94 ** 1.6) + 0.025 * math.sin(0.94 * math.pi)
        x = u * half_w * w_scale
        y = -(pouch_depth(u, 0.94) + 0.008)
        z_bot.append(bm_z.verts.new((x, y, h_body - 0.072)))
        z_top.append(bm_z.verts.new((x, y, h_body - 0.040)))
    for i in range(zn):
        bm_z.faces.new((z_bot[i], z_bot[i + 1], z_top[i + 1], z_top[i]))
    bmesh.ops.recalc_face_normals(bm_z, faces=bm_z.faces)
    mesh_zip = bpy.data.meshes.new("Pouch_ZipBar_Mesh")
    bm_z.to_mesh(mesh_zip)
    bm_z.free()
    obj_zip = link_obj("Pouch_ZipBar", mesh_zip, mat_zip)

    bm_t = bmesh.new()
    h_top, t_nx, t_nz, pivot_x = 0.34, 24, 6, 0.825
    t_rings = []
    for iz in range(t_nz + 1):
        vt = iz / t_nz
        z = vt * h_top
        ring = []
        for i in range(t_nx * 2):
            u = -1.0 + 2.0 * (i / t_nx) if i <= t_nx else 1.0 - 2.0 * ((i - t_nx) / t_nx)
            side = -1.0 if i <= t_nx else 1.0
            w_s = 0.96 * (1.0 - 0.015 * vt)
            x = u * half_w * w_s - pivot_x
            depth = max(0.014, pouch_depth(u, 1.0) * (1.0 - vt * 0.86) + 0.003)
            y = side * (0.014 if abs(u) > 0.96 else depth)
            ring.append(bm_t.verts.new((x, y, z)))
        t_rings.append(ring)
    for iz in range(t_nz):
        for i in range(t_nx * 2):
            ni = (i + 1) % (t_nx * 2)
            try:
                bm_t.faces.new((t_rings[iz][i], t_rings[iz][ni], t_rings[iz + 1][ni], t_rings[iz + 1][i]))
            except ValueError:
                pass
    for i in range(t_nx):
        opp = t_nx * 2 - 1 - i
        if opp - 1 >= t_nx and i + 1 <= t_nx:
            try:
                bm_t.faces.new((t_rings[-1][i], t_rings[-1][i + 1], t_rings[-1][opp - 1], t_rings[-1][opp]))
            except ValueError:
                pass
    bmesh.ops.recalc_face_normals(bm_t, faces=bm_t.faces)
    mesh_tear = bpy.data.meshes.new("Pouch_TearStrip_Mesh")
    bm_t.to_mesh(mesh_tear)
    bm_t.free()
    obj_tear = link_obj("Pouch_TearStrip", mesh_tear, mat_kraft)
    obj_tear.location = (pivot_x, 0.0, h_body - 0.018)

    bm_l = bmesh.new()
    uv_layer = bm_l.loops.layers.uv.new("UVMap")
    lu_n, lv_n = 18, 18
    l_verts = []
    for iv in range(lv_n + 1):
        v = 0.14 + 0.71 * (iv / lv_n)
        z = v * h_body
        w_scale = 1.0 - 0.04 * (v ** 1.6) + 0.025 * math.sin(v * math.pi)
        row = []
        for iu in range(lu_n + 1):
            u = -0.74 + 1.48 * (iu / lu_n)
            row.append(bm_l.verts.new((u * half_w * w_scale, -(pouch_depth(u, v) + 0.012), z)))
        l_verts.append(row)
    for iv in range(lv_n):
        for iu in range(lu_n):
            f = bm_l.faces.new((l_verts[iv][iu], l_verts[iv][iu + 1], l_verts[iv + 1][iu + 1], l_verts[iv + 1][iu]))
            for loop, uv in zip(f.loops, [
                (iu / lu_n, iv / lv_n), ((iu + 1) / lu_n, iv / lv_n),
                ((iu + 1) / lu_n, (iv + 1) / lv_n), (iu / lu_n, (iv + 1) / lv_n),
            ]):
                loop[uv_layer].uv = uv
    bmesh.ops.recalc_face_normals(bm_l, faces=bm_l.faces)
    mesh_label = bpy.data.meshes.new("Pouch_LabelFront_Mesh")
    bm_l.to_mesh(mesh_label)
    bm_l.free()
    obj_label = link_obj("Pouch_LabelFront", mesh_label, mat_label)

    export_glb(os.path.join(OUT_DIR, "ainusha_pack.glb"), [obj_body, obj_zip, obj_tear, obj_label])


# ==============================================================================
# 2. ALL 10 REALISTIC ARTISANAL FOOD & DOUGH MODELS (AUTHENTIC SILHOUETTES!)
# ==============================================================================
def make_pelmeni(mat):
    """Authentic plump hand-pinched ear pelmeni with UV map for buttery dough texture."""
    bm = bmesh.new()
    segs_u, segs_v = 36, 18
    rings = []
    for iu in range(segs_u + 1):
        t = iu / segs_u
        ang = -math.pi * 0.90 + t * (math.pi * 1.80)
        center_w = math.sin(t * math.pi)
        bulge = 0.056 + 0.112 * (center_w ** 0.72)
        r_spine = 0.102 + 0.025 * center_w
        cx = math.sin(ang) * r_spine
        cy = -math.cos(ang) * r_spine * 0.86
        cz_off = 0.018 * math.sin(t * math.pi * 2.0) * (1.0 - center_w)
        radial = Vector((math.sin(ang), -math.cos(ang), 0.0)).normalized()
        ring = []
        for iv in range(segs_v):
            phi = (iv / segs_v) * math.pi * 2.0
            c_phi, s_phi = math.cos(phi), math.sin(phi)
            if c_phi > 0.0:
                flange = 0.068 + 0.058 * (c_phi ** 1.35) * (0.55 + 0.45 * center_w)
                pinch = 1.0 - 0.34 * math.exp(-((c_phi - 0.44) / 0.22) ** 2)
                thick = bulge * (0.22 + 0.78 * (1.0 - c_phi) ** 1.8) * pinch
                crimp = 0.008 * math.sin(t * 26.0) * (c_phi ** 1.5)
                p = Vector((cx, cy, cz_off + s_phi * thick + crimp)) + radial * (c_phi * (bulge * 0.66 + flange))
            else:
                p = Vector((cx, cy, cz_off + s_phi * bulge * 0.96)) + radial * (c_phi * bulge * 0.92)
            ring.append(bm.verts.new(p))
        rings.append(ring)

    for iu in range(segs_u):
        for iv in range(segs_v):
            nv = (iv + 1) % segs_v
            bm.faces.new((rings[iu][iv], rings[iu + 1][iv], rings[iu + 1][nv], rings[iu][nv]))
    for end_ring, flip in [(rings[0], True), (rings[-1], False)]:
        cv = bm.verts.new(sum((v.co for v in end_ring), Vector()) / len(end_ring))
        for iv in range(segs_v):
            nv = (iv + 1) % segs_v
            bm.faces.new((end_ring[nv], end_ring[iv], cv) if flip else (end_ring[iv], end_ring[nv], cv))

    min_z = min(v.co.z for v in bm.verts)
    for v in bm.verts:
        v.co.z -= min_z
    ensure_planar_uv(bm)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("Food_Pelmeni_Mesh")
    bm.to_mesh(mesh)
    bm.free()
    obj = link_obj("Food_Pelmeni", mesh, mat)
    apply_subsurf(obj, 1)
    return obj


def make_manty(mat):
    """
    AUTHENTIC KAZAKH HAND-FOLDED MANTY (ZERO SPIKES!):
    Classic plump rounded-square/oval pillow parcel folded from 4 corners into the center:
    - Smooth plump meat-filled rounded pillow sides (squircle footprint ~0.64 x 0.48 x 0.34)
    - Crisp recessed X-diagonal fold creases where the 4 dough corners were brought together
    - Neat low pinched central spine ridge + 2 softly folded looped side pockets ("ушки")!
    """
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=64, v_segments=36, radius=0.30)

    for v in bm.verts:
        x, y, z = v.co.x, v.co.y, v.co.z
        r_xy = math.hypot(x, y)
        ang = math.atan2(y, x)
        # Soft rounded-rectangle (superellipse) classic Kazakh manty parcel silhouette!
        sq = 1.0 + 0.085 * math.cos(4.0 * (ang - math.pi / 4.0))
        nx = x * 1.12 * sq
        ny = y * 0.90 * sq

        # Flat resting base, full plump domed top shoulders
        if z < -0.06:
            nz = -0.06 + (z + 0.06) * 0.24
        else:
            nz = z * 0.88

        top = max(0.0, z / 0.30)
        # 1. Smooth neat pinched central horizontal ridge running along X (low, organic, NOT spiky!)
        ridge_len = max(0.0, 1.0 - (abs(nx) / 0.28) ** 2.4)
        ridge = math.exp(-((ny / 0.032) ** 2)) * ridge_len * (top ** 1.3)
        # Gentle fine thumb-pinch dimples along the low central seam
        thumb = 0.82 + 0.18 * math.cos(nx * 36.0)
        nz += 0.032 * ridge * thumb

        # 2. Classic Kazakh 4-corner tucked fold creases (diagonal grooves curving from center to corners!)
        # Distance to the two diagonal fold lines y = +/- 0.72 * x
        d1 = abs(ny - 0.72 * nx) / 1.23
        d2 = abs(ny + 0.72 * nx) / 1.23
        diag_d = min(d1, d2)
        diag_range = max(0.0, 1.0 - ((r_xy - 0.16) / 0.14) ** 2)
        crease = math.exp(-((diag_d / 0.026) ** 2)) * diag_range * (top ** 1.1)
        nz -= 0.026 * crease

        # 3. Softly pinched corner pockets ("ушки") where left/right ends wrap neatly
        end_mask = max(0.0, (abs(nx) - 0.22) / 0.14) * math.exp(-((ny / 0.14) ** 2)) * top
        nz += 0.020 * end_mask
        # Subtle plump dough belly bulge between fold seams (fills out the juicy meat inside!)
        belly_lobes = (1.0 - math.exp(-((diag_d / 0.055) ** 2))) * math.exp(-((r_xy - 0.17) / 0.13) ** 2) * top
        nz += 0.018 * belly_lobes

        v.co = Vector((nx, ny, nz))

    min_z = min(v.co.z for v in bm.verts)
    for v in bm.verts:
        v.co.z -= min_z
    ensure_planar_uv(bm)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("Food_Manty_Mesh")
    bm.to_mesh(mesh)
    bm.free()
    obj = link_obj("Food_Manty", mesh, mat)
    set_smooth(obj)
    return obj


def make_syrnik(mat):
    """Plump thick artisanal cottage-cheese syrnik with realistic top/bottom frying faces and fine curd micro-relief."""
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=48, v_segments=28, radius=0.32)
    rng = random.Random(303)
    for v in bm.verts:
        r_xy = math.hypot(v.co.x, v.co.y)
        r_norm = min(1.0, r_xy / 0.32)
        z_sign = 1.0 if v.co.z >= 0 else -1.0
        z_abs = abs(v.co.z) / 0.32
        z_new = z_sign * 0.135 * (z_abs ** 0.44)
        z_new += z_sign * 0.014 * (1.0 - r_norm ** 2) * math.cos(r_norm * math.pi * 0.5)
        grain = 0.006 * (
            math.sin(v.co.x * 54.0 + v.co.y * 43.0) + math.cos(v.co.y * 60.0 - v.co.z * 42.0) * 0.6
        ) + rng.uniform(-0.0025, 0.0025)
        v.co.x *= 1.02 + grain * 0.4
        v.co.y *= 0.99 + grain * 0.4
        v.co.z = z_new + grain * 0.55

    min_z = min(v.co.z for v in bm.verts)
    for v in bm.verts:
        v.co.z -= min_z
    ensure_planar_uv(bm)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("Food_Syrnik_Mesh")
    bm.to_mesh(mesh)
    bm.free()
    return link_obj("Food_Syrnik", mesh, mat)


def make_varenik(mat):
    """Plump crescent potato varenik with neat hand-crimped ruffled wave border."""
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=64, v_segments=32, radius=0.28)
    for v in bm.verts:
        x, y, z = v.co.x, v.co.y, v.co.z
        nx = x * 1.15
        arch = -0.13 * ((nx / 0.33) ** 2)
        ny = y * 0.66 + arch
        nz = z * 0.54
        edge_t = max(0.0, (y / 0.28 - 0.26) / 0.74)
        if edge_t > 0.0:
            crease = 1.0 - 0.32 * math.exp(-((edge_t - 0.22) / 0.16) ** 2)
            nz *= (1.0 - 0.78 * (edge_t ** 0.75)) * crease
            scallop = math.sin(nx * 46.0)
            nz += 0.022 * scallop * (edge_t ** 1.15)
            ny += 0.068 * (edge_t ** 1.0) + 0.012 * abs(scallop) * edge_t
        if y < -0.10:
            ny = -0.10 * 0.66 + (y + 0.10) * 0.32 + arch
        v.co = Vector((nx, ny, nz))

    min_z = min(v.co.z for v in bm.verts)
    for v in bm.verts:
        v.co.z -= min_z
    ensure_planar_uv(bm)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("Food_Varenik_Mesh")
    bm.to_mesh(mesh)
    bm.free()
    return link_obj("Food_Varenik", mesh, mat)


def make_samsa(mat_pastry, mat_sesame_w, mat_sesame_b):
    """Crisp triangular flaky puff-pastry samsa with clean planar UVs for blistered baked texture + sesame seeds."""
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=64, v_segments=34, radius=0.35)
    rng = random.Random(520)
    for v in bm.verts:
        x, y, z = v.co.x, v.co.y, v.co.z
        ang = math.atan2(y, x)
        r = math.hypot(x, y)
        a_local = ((ang - math.pi / 2.0 + math.pi / 3.0) % (2.0 * math.pi / 3.0)) - math.pi / 3.0
        tri_r = min(1.22, (1.0 / (0.62 + 0.38 * math.cos(a_local * 1.45))) * 0.87)
        nx = x * tri_r * 1.02
        ny = y * tri_r * 1.02
        if z < -0.04:
            nz = -0.04 + (z + 0.04) * 0.14
        else:
            r_norm = min(1.0, r / 0.35)
            # Subtle organic flaky puff-pastry blister ripples across baked top dome!
            blister = 0.008 * math.sin(nx * 24.0 + ny * 18.0) * math.cos(ny * 26.0 - nx * 12.0) * (1.0 - r_norm * 0.5)
            nz = z * 0.66 + 0.052 * (1.0 - r_norm ** 2) + blister
        # Multi-layered flaky puff edges
        rim_mask = max(0.0, (r / 0.35 - 0.56) / 0.44) * math.exp(-((z - 0.03) / 0.10) ** 2)
        flake = 0.024 * math.sin(z * 165.0 + ang * 3.0) * rim_mask
        if r > 1e-4:
            nx += (x / r) * flake
            ny += (y / r) * flake
        v.co = Vector((nx, ny, nz))

    min_z = min(v.co.z for v in bm.verts)
    for v in bm.verts:
        v.co.z -= min_z
    ensure_planar_uv(bm)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bvh = BVHTree.FromBMesh(bm)

    seed_hits = []
    for i in range(46):
        ang = rng.uniform(0, math.pi * 2)
        rad = rng.uniform(0.015, 0.22)
        sx, sy = math.cos(ang) * rad, math.sin(ang) * rad
        hit_loc, hit_nrm, _, _ = bvh.ray_cast(Vector((sx, sy, 2.0)), Vector((0.0, 0.0, -1.0)))
        if hit_loc is not None and hit_nrm is not None and hit_nrm.z > 0.40:
            seed_hits.append((hit_loc + hit_nrm * 0.006, hit_nrm.normalized(), rng.uniform(0, math.pi), i % 3 == 0))

    for loc, nrm, yaw, is_black in seed_hits:
        ret = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=0.016)
        rot_align = Vector((0, 0, 1)).rotation_difference(nrm).to_matrix().to_4x4()
        rot_yaw = Euler((0.0, 0.0, yaw)).to_matrix().to_4x4()
        bmesh.ops.transform(bm, matrix=Matrix.Translation(loc) @ rot_align @ rot_yaw @ Matrix.Diagonal((1.65, 0.78, 0.45, 1.0)), verts=ret["verts"])
        mat_idx = 2 if is_black else 1
        for vert in ret["verts"]:
            for face in vert.link_faces:
                face.material_index = mat_idx

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("Food_Samsa_Mesh")
    bm.to_mesh(mesh)
    bm.free()
    obj = link_obj("Food_Samsa", mesh, mat_pastry)
    obj.data.materials.append(mat_sesame_w)
    obj.data.materials.append(mat_sesame_b)
    return obj


def make_lagman(mat_noodle, mat_beef, mat_pepper, mat_green):
    """
    AUTHENTIC UYGHUR LAGMAN PORTION:
    Dense lush mound of 14 thin realistic hand-pulled wavy noodle ribbons (NOT thick white donut tubes!)
    topped with richly sculpted braised beef chunks, curved red bell pepper strips, green scallion rings & cilantro leaves!
    """
    bm = bmesh.new()
    rng = random.Random(622)
    num_strands = 14
    tube_sides = 7
    tube_r = 0.022  # Realistic thin pulled lagman noodles!

    for s in range(num_strands):
        steps = 44
        phase = (s / num_strands) * math.pi * 2.0 + rng.uniform(-0.3, 0.3)
        r_bias = 0.08 + (s % 4) * 0.085
        z_layer = 0.03 + (s % 5) * 0.042
        prev_ring = None
        for i in range(steps + 1):
            t = i / steps
            theta = phase + t * math.pi * 2.8
            wiggle = 0.045 * math.sin(t * 16.0 + s * 1.9)
            rad = (r_bias + 0.24 * math.sin(t * math.pi)) + wiggle
            # Organic central mound dome
            dome = max(0.0, 1.0 - (rad / 0.44) ** 2) * 0.16
            h = z_layer + dome + 0.025 * math.sin(theta * 4.0 + s)
            p = Vector((math.cos(theta) * rad, math.sin(theta) * rad, max(0.022, h)))

            t2 = min(1.0, t + 0.015)
            th2 = phase + t2 * math.pi * 2.8
            wig2 = 0.045 * math.sin(t2 * 16.0 + s * 1.9)
            rad2 = (r_bias + 0.24 * math.sin(t2 * math.pi)) + wig2
            dome2 = max(0.0, 1.0 - (rad2 / 0.44) ** 2) * 0.16
            h2 = z_layer + dome2 + 0.025 * math.sin(th2 * 4.0 + s)
            p2 = Vector((math.cos(th2) * rad2, math.sin(th2) * rad2, max(0.022, h2)))

            tang = (p2 - p).normalized() if (p2 - p).length > 1e-5 else Vector((1, 0, 0))
            side = tang.cross(Vector((0, 0, 1)))
            side = side.normalized() if side.length > 1e-4 else Vector((1, 0, 0))
            nrm = side.cross(tang).normalized()

            rl = tube_r * (0.65 + 0.35 * math.sin(t * math.pi) ** 0.3)
            ring = [
                bm.verts.new(p + (side * math.cos(j / tube_sides * math.pi * 2) + nrm * math.sin(j / tube_sides * math.pi * 2)) * rl)
                for j in range(tube_sides)
            ]
            if prev_ring is not None:
                for j in range(tube_sides):
                    nj = (j + 1) % tube_sides
                    bm.faces.new((prev_ring[j], prev_ring[nj], ring[nj], ring[j]))
            prev_ring = ring

    # 1. Braised seared beef chunks (material 1) — organic faceted juicy morsels!
    for i in range(8):
        ang = (i / 8.0) * math.pi * 2.0 + rng.uniform(-0.25, 0.25)
        rad = rng.uniform(0.05, 0.25)
        ret = bmesh.ops.create_icosphere(bm, subdivisions=2, radius=0.058)
        for vert in ret["verts"]:
            vert.co.x *= rng.uniform(0.85, 1.25)
            vert.co.y *= rng.uniform(0.75, 1.15)
            vert.co.z *= rng.uniform(0.55, 0.85)
        rot_m = Euler((rng.uniform(0, 1), rng.uniform(0, 1), ang)).to_matrix().to_4x4()
        bmesh.ops.transform(bm, matrix=Matrix.Translation((math.cos(ang) * rad, math.sin(ang) * rad, 0.25 + rng.uniform(-0.02, 0.04))) @ rot_m, verts=ret["verts"])
        for vert in ret["verts"]:
            for face in vert.link_faces:
                face.material_index = 1

    # 2. Curved glossy red bell-pepper crescents (material 2)
    for i in range(8):
        ang = rng.uniform(0, math.pi * 2)
        rad = rng.uniform(0.04, 0.28)
        arc_verts = []
        for k in range(6):
            a = -0.6 + (k / 5.0) * 1.2
            arc_verts.append([
                bm.verts.new((math.cos(a) * 0.08, math.sin(a) * 0.08, 0.0)),
                bm.verts.new((math.cos(a) * 0.105, math.sin(a) * 0.105, 0.0)),
                bm.verts.new((math.cos(a) * 0.105, math.sin(a) * 0.105, 0.022)),
                bm.verts.new((math.cos(a) * 0.08, math.sin(a) * 0.08, 0.022)),
            ])
        flat_v = [v for row in arc_verts for v in row]
        for k in range(5):
            for j in range(4):
                nj = (j + 1) % 4
                f = bm.faces.new((arc_verts[k][j], arc_verts[k][nj], arc_verts[k + 1][nj], arc_verts[k + 1][j]))
                f.material_index = 2
        rot_m = Euler((rng.uniform(-0.4, 0.4), rng.uniform(-0.4, 0.4), rng.uniform(0, 6.2))).to_matrix().to_4x4()
        bmesh.ops.transform(bm, matrix=Matrix.Translation((math.cos(ang) * rad, math.sin(ang) * rad, 0.26 + rng.uniform(-0.02, 0.04))) @ rot_m, verts=flat_v)

    # 3. Fresh green scallion rings & cilantro leaves (material 3)
    for i in range(14):
        ang = rng.uniform(0, math.pi * 2)
        rad = rng.uniform(0.02, 0.29)
        ret = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=0.038)
        rot_m = Euler((rng.uniform(-0.3, 0.3), rng.uniform(-0.3, 0.3), rng.uniform(0, 6.2))).to_matrix().to_4x4()
        bmesh.ops.transform(
            bm,
            matrix=Matrix.Translation((math.cos(ang) * rad, math.sin(ang) * rad, 0.28 + rng.uniform(-0.02, 0.04)))
            @ rot_m @ Matrix.Diagonal((1.45, 0.85, 0.18, 1.0)),
            verts=ret["verts"],
        )
        for vert in ret["verts"]:
            for face in vert.link_faces:
                face.material_index = 3

    min_z = min(v.co.z for v in bm.verts)
    for v in bm.verts:
        v.co.z -= min_z
    ensure_planar_uv(bm)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("Food_Lagman_Mesh")
    bm.to_mesh(mesh)
    bm.free()
    obj = link_obj("Food_Lagman", mesh, mat_noodle)
    obj.data.materials.append(mat_beef)
    obj.data.materials.append(mat_pepper)
    obj.data.materials.append(mat_green)
    return obj


def make_zhayma(mat):
    """Thin silky hand-rolled Kazakh zhayma beshbarmak sheet with gentle organic wave folds."""
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=14, y_segments=14, size=0.42)
    for v in bm.verts:
        v.co.z = 0.02 + 0.045 * math.sin(v.co.x * 7.5 + v.co.y * 4.0) * math.cos(v.co.y * 6.0)
    bmesh.ops.solidify(bm, geom=list(bm.faces), thickness=0.018)
    min_z = min(v.co.z for v in bm.verts)
    for v in bm.verts:
        v.co.z -= min_z
    ensure_planar_uv(bm)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("Food_Zhayma_Mesh")
    bm.to_mesh(mesh)
    bm.free()
    return link_obj("Food_Zhayma", mesh, mat)


def make_manty_dough(mat):
    """Thin circular artisanal manty dough disc."""
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=36, radius1=0.34, radius2=0.34, depth=0.022)
    for v in bm.verts:
        r = math.hypot(v.co.x, v.co.y)
        v.co.z += 0.012 * math.sin(v.co.x * 8.0) * (r / 0.34)
    min_z = min(v.co.z for v in bm.verts)
    for v in bm.verts:
        v.co.z -= min_z
    ensure_planar_uv(bm)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("Food_MantyDough_Mesh")
    bm.to_mesh(mesh)
    bm.free()
    return link_obj("Food_MantyDough", mesh, mat)


def make_puff_pastry(mat):
    """Laminated flaky puff pastry cushion square with visible flaky side striations."""
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=48, v_segments=28, radius=0.32)
    for v in bm.verts:
        ang = math.atan2(v.co.y, v.co.x)
        r = math.hypot(v.co.x, v.co.y)
        sq = 1.0 + 0.14 * math.cos(4.0 * (ang - math.pi / 4.0))
        v.co.x *= 1.05 * sq
        v.co.y *= 1.05 * sq
        v.co.z *= 0.44
        # Crisp laminated flaky side bands!
        if r > 0.18:
            v.co.x += (v.co.x / max(1e-4, r)) * 0.014 * math.sin(v.co.z * 190.0)
            v.co.y += (v.co.y / max(1e-4, r)) * 0.014 * math.sin(v.co.z * 190.0)
    min_z = min(v.co.z for v in bm.verts)
    for v in bm.verts:
        v.co.z -= min_z
    ensure_planar_uv(bm)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("Food_PuffPastry_Mesh")
    bm.to_mesh(mesh)
    bm.free()
    return link_obj("Food_PuffPastry", mesh, mat)


def make_pizza_dough(mat):
    """Artisanal round pizza dough base with puffy raised cornicione rim!"""
    bm = bmesh.new()
    segs, rings_r = 48, 12
    # Lathe solid artisanal pizza crust profile
    profile = [
        (0.0, 0.0), (0.72, 0.0), (0.86, 0.02), (0.94, 0.09), (0.92, 0.17),
        (0.82, 0.21), (0.70, 0.14), (0.60, 0.06), (0.30, 0.055), (0.0, 0.055),
    ]
    obj = lathe_profile("Food_PizzaDough", profile, segs=48, mat=mat)
    # Add subtle airy blistering on the raised crust rim
    for v in obj.data.vertices:
        r = math.hypot(v.co.x, v.co.y)
        if r > 0.65 and v.co.z > 0.08:
            v.co.z += 0.014 * math.sin(math.atan2(v.co.y, v.co.x) * 11.0)
    bm2 = bmesh.new()
    bm2.from_mesh(obj.data)
    ensure_planar_uv(bm2)
    bmesh.ops.recalc_face_normals(bm2, faces=bm2.faces)
    bm2.to_mesh(obj.data)
    bm2.free()
    set_smooth(obj)
    return obj


def lathe_profile(name, points, segs=56, mat=None):
    bm = bmesh.new()
    rings = []
    for r, z in points:
        if r <= 1e-4:
            rings.append([bm.verts.new((0.0, 0.0, z))])
        else:
            rings.append([bm.verts.new((math.cos(i / segs * math.pi * 2) * r, math.sin(i / segs * math.pi * 2) * r, z)) for i in range(segs)])
    for k in range(len(rings) - 1):
        r0, r1 = rings[k], rings[k + 1]
        if len(r0) == 1 and len(r1) == segs:
            for i in range(segs):
                bm.faces.new((r0[0], r1[(i + 1) % segs], r1[i]))
        elif len(r0) == segs and len(r1) == 1:
            for i in range(segs):
                bm.faces.new((r0[i], r0[(i + 1) % segs], r1[0]))
        elif len(r0) == segs and len(r1) == segs:
            for i in range(segs):
                ni = (i + 1) % segs
                bm.faces.new((r0[i], r0[ni], r1[ni], r1[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm.to_mesh(mesh)
    bm.free()
    return link_obj(name, mesh, mat)


def build_foods_pack():
    clear_scene()
    mat_dough = make_mat("Mat_Dough", (0.94, 0.87, 0.72), roughness=0.52, subsurface=0.22)
    mat_manty = make_mat("Mat_MantyDough", (0.94, 0.88, 0.75), roughness=0.48, subsurface=0.28)
    mat_syrnik = make_mat("Mat_Syrnik", (0.94, 0.85, 0.66), roughness=0.68, subsurface=0.14)
    mat_varenik = make_mat("Mat_Varenik", (0.94, 0.88, 0.75), roughness=0.50, subsurface=0.22)
    mat_samsa = make_mat("Mat_Samsa", (0.86, 0.58, 0.24), roughness=0.38, coat=0.34)
    mat_sesame_w = make_mat("Mat_SesameWhite", (0.97, 0.92, 0.76), roughness=0.40)
    mat_sesame_b = make_mat("Mat_SesameBlack", (0.05, 0.05, 0.05), roughness=0.32)
    mat_noodle = make_mat("Mat_LagmanNoodle", (0.92, 0.72, 0.34), roughness=0.28, coat=0.32)
    mat_beef = make_mat("Mat_LagmanBeef", (0.28, 0.11, 0.05), roughness=0.32, coat=0.38)
    mat_pepper = make_mat("Mat_CrimsonPepper", (0.78, 0.12, 0.06), roughness=0.22, coat=0.45)
    mat_herb = make_mat("Mat_FreshHerb", (0.12, 0.44, 0.11), roughness=0.40)
    mat_testo = make_mat("Mat_ArtisanTesto", (0.95, 0.89, 0.76), roughness=0.65)
    mat_puff = make_mat("Mat_PuffPastry", (0.90, 0.72, 0.40), roughness=0.45)
    mat_pizza = make_mat("Mat_PizzaBase", (0.92, 0.80, 0.58), roughness=0.58)

    objs = [
        make_pelmeni(mat_dough),
        make_manty(mat_manty),
        make_syrnik(mat_syrnik),
        make_varenik(mat_varenik),
        make_samsa(mat_samsa, mat_sesame_w, mat_sesame_b),
        make_lagman(mat_noodle, mat_beef, mat_pepper, mat_herb),
        make_zhayma(mat_testo),
        make_manty_dough(mat_testo),
        make_puff_pastry(mat_puff),
        make_pizza_dough(mat_pizza),
    ]
    for o in objs:
        bb = [Vector(c) for c in o.bound_box]
        rx = max(abs(c.x) for c in bb)
        ry = max(abs(c.y) for c in bb)
        hz = max(c.z for c in bb)
        print(f"  [BBOX] {o.name:16s} -> rx={rx:.3f}, ry={ry:.3f}, height={hz:.3f}")
    export_glb(os.path.join(OUT_DIR, "ainusha_foods.glb"), objs)


# ==============================================================================
# 3. BRIGHT TABLEWARE & REALISTIC DELICATE GARNISHES (CURVED GOLDEN ONIONS + FEATHERY DILL!)
# ==============================================================================
def build_tableware_pack():
    clear_scene()
    mat_ceramic = make_mat("Mat_StonewareCream", (0.96, 0.93, 0.88), roughness=0.30, coat=0.38)
    mat_clay_foot = make_mat("Mat_RawClay", (0.64, 0.48, 0.35), roughness=0.80)
    mat_plate_ivory = make_mat("Mat_CharcoalCeramic", (0.95, 0.92, 0.86), roughness=0.28, coat=0.35)
    mat_oak = make_mat("Mat_WarmOak", (0.68, 0.49, 0.30), roughness=0.46)
    mat_brass = make_mat("Mat_TableBrass", (0.84, 0.68, 0.38), roughness=0.24, metallic=0.90)
    mat_linen = make_mat("Mat_LinenNapkin", (0.94, 0.90, 0.83), roughness=0.90)
    mat_smetana = make_mat("Mat_Smetana", (0.99, 0.98, 0.95), roughness=0.16, coat=0.58)
    mat_tea = make_mat("Mat_AmberTea", (0.58, 0.22, 0.04), roughness=0.05, coat=0.88)
    mat_butter = make_mat("Mat_Butter", (0.98, 0.82, 0.26), roughness=0.16, coat=0.60)
    mat_dill = make_mat("Mat_FreshDill", (0.14, 0.48, 0.14), roughness=0.42)
    mat_berry = make_mat("Mat_Berry", (0.48, 0.04, 0.16), roughness=0.14, coat=0.72)
    mat_blueberry = make_mat("Mat_Blueberry", (0.08, 0.09, 0.24), roughness=0.22, coat=0.45)
    mat_onion = make_mat("Mat_FriedOnion", (0.82, 0.48, 0.10), roughness=0.22, coat=0.55)

    bowl = lathe_profile("Plate_Bowl", [
        (0.0, 0.0), (0.64, 0.0), (0.68, 0.07), (0.92, 0.26), (1.08, 0.56),
        (1.12, 0.66), (1.05, 0.68), (0.98, 0.56), (0.82, 0.28), (0.56, 0.12), (0.0, 0.11),
    ], segs=64, mat=mat_ceramic)
    bowl.data.materials.append(mat_clay_foot)
    for p in bowl.data.polygons:
        if p.center.z < 0.085:
            p.material_index = 1

    # Warm cream stoneware plate with subtle gold rim (bright & appetizing!)
    plate = lathe_profile("Plate_Flat", [
        (0.0, 0.0), (0.92, 0.0), (1.02, 0.05), (1.28, 0.17), (1.34, 0.23),
        (1.28, 0.25), (1.20, 0.19), (0.92, 0.10), (0.0, 0.09),
    ], segs=64, mat=mat_plate_ivory)
    plate.data.materials.append(mat_brass)
    for p in plate.data.polygons:
        if p.center.z > 0.215:
            p.material_index = 1

    # Wide rounded honey-oak serving paddle board (extra spacious so 4 samsa NEVER touch!)
    bm_b = bmesh.new()
    segs = 48
    rx, ry = 1.32, 0.98
    outer_bot, outer_mid, outer_top = [], [], []
    for i in range(segs):
        a = (i / segs) * math.pi * 2.0
        ca, sa = math.cos(a), math.sin(a)
        sx = math.copysign(abs(ca) ** 0.58, ca) * rx
        sy = math.copysign(abs(sa) ** 0.58, sa) * ry
        if ca > 0.72 and abs(sa) < 0.34:
            sx += 0.38 * ((ca - 0.72) / 0.28) * (1.0 - (abs(sa) / 0.34) ** 2)
        outer_bot.append(bm_b.verts.new((sx * 0.985, sy * 0.985, 0.0)))
        outer_mid.append(bm_b.verts.new((sx, sy, 0.11)))
        outer_top.append(bm_b.verts.new((sx * 0.975, sy * 0.975, 0.145)))
    for i in range(segs):
        ni = (i + 1) % segs
        bm_b.faces.new((outer_bot[i], outer_bot[ni], outer_mid[ni], outer_mid[i]))
        bm_b.faces.new((outer_mid[i], outer_mid[ni], outer_top[ni], outer_top[i]))
    bm_b.faces.new(list(reversed(outer_bot)))
    bm_b.faces.new(outer_top)
    ensure_planar_uv(bm_b)
    bmesh.ops.recalc_face_normals(bm_b, faces=bm_b.faces)
    mesh_b = bpy.data.meshes.new("Plate_Board_Mesh")
    bm_b.to_mesh(mesh_b)
    bm_b.free()
    board = link_obj("Plate_Board", mesh_b, mat_oak)

    ramekin = lathe_profile("Ramekin_Sauce", [
        (0.0, 0.0), (0.26, 0.0), (0.32, 0.12), (0.36, 0.32), (0.33, 0.34),
        (0.30, 0.32), (0.27, 0.12), (0.0, 0.10),
    ], segs=40, mat=mat_ceramic)
    ramekin.data.materials.append(mat_smetana)
    bm = bmesh.new()
    bm.from_mesh(ramekin.data)
    ret = bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=12, radius=0.29)
    bmesh.ops.transform(bm, matrix=Matrix.Translation((0, 0, 0.26)) @ Matrix.Diagonal((1.0, 1.0, 0.32, 1.0)), verts=ret["verts"])
    for v in ret["verts"]:
        r = math.hypot(v.co.x, v.co.y)
        v.co.z += 0.036 * math.exp(-((r / 0.09) ** 2))
        for f in v.link_faces:
            f.material_index = 1
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(ramekin.data)
    bm.free()
    set_smooth(ramekin)

    piala = lathe_profile("Tea_Piala", [
        (0.0, 0.0), (0.20, 0.0), (0.22, 0.06), (0.36, 0.18), (0.45, 0.38),
        (0.47, 0.43), (0.44, 0.44), (0.41, 0.38), (0.31, 0.18), (0.18, 0.09), (0.0, 0.08),
    ], segs=48, mat=mat_ceramic)
    piala.data.materials.append(mat_brass)
    piala.data.materials.append(mat_tea)
    for p in piala.data.polygons:
        if p.center.z > 0.415:
            p.material_index = 1
    bm = bmesh.new()
    bm.from_mesh(piala.data)
    ret_t = bmesh.ops.create_circle(bm, cap_ends=True, segments=40, radius=0.38)
    bmesh.ops.transform(bm, matrix=Matrix.Translation((0, 0, 0.32)), verts=ret_t["verts"])
    for v in ret_t["verts"]:
        for f in v.link_faces:
            f.material_index = 2
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(piala.data)
    bm.free()
    set_smooth(piala)

    bm_n = bmesh.new()
    bmesh.ops.create_grid(bm_n, x_segments=10, y_segments=14, size=1.0)
    for v in bm_n.verts:
        v.co.x *= 0.44
        v.co.y *= 1.02
        v.co.z = 0.025 + 0.010 * math.sin(v.co.x * 8.0 + v.co.y * 3.0)
    bmesh.ops.solidify(bm_n, geom=list(bm_n.faces), thickness=0.022)
    bmesh.ops.recalc_face_normals(bm_n, faces=bm_n.faces)
    mesh_n = bpy.data.meshes.new("Napkin_Linen_Mesh")
    bm_n.to_mesh(mesh_n)
    bm_n.free()
    napkin = link_obj("Napkin_Linen", mesh_n, mat_linen)

    bm_s = bmesh.new()
    ret_h = bmesh.ops.create_cube(bm_s, size=1.0)
    bmesh.ops.transform(bm_s, matrix=Matrix.Translation((0, -0.35, 0.04)) @ Matrix.Diagonal((0.06, 1.05, 0.02, 1.0)), verts=ret_h["verts"])
    ret_b = bmesh.ops.create_uvsphere(bm_s, u_segments=20, v_segments=12, radius=0.15)
    bmesh.ops.transform(bm_s, matrix=Matrix.Translation((0, 0.34, 0.035)) @ Matrix.Diagonal((0.92, 1.45, 0.24, 1.0)), verts=ret_b["verts"])
    bmesh.ops.recalc_face_normals(bm_s, faces=bm_s.faces)
    mesh_s = bpy.data.meshes.new("Cutlery_Spoon_Mesh")
    bm_s.to_mesh(mesh_s)
    bm_s.free()
    spoon = link_obj("Cutlery_Spoon", mesh_s, mat_brass)

    # Soft beveled melting golden butter pat
    bm_bt = bmesh.new()
    bmesh.ops.create_cube(bm_bt, size=0.16)
    bmesh.ops.transform(bm_bt, matrix=Matrix.Diagonal((1.15, 1.0, 0.42, 1.0)), verts=bm_bt.verts)
    bmesh.ops.bevel(bm_bt, geom=list(bm_bt.edges), offset=0.032, segments=3, affect="EDGES")
    mesh_bt = bpy.data.meshes.new("Garnish_Butter_Mesh")
    bm_bt.to_mesh(mesh_bt)
    bm_bt.free()
    butter = link_obj("Garnish_Butter", mesh_bt, mat_butter)

    # Delicate fresh feathery dill/parsley leaf cluster (thin organic leaves, NOT fat pods!)
    bm_d = bmesh.new()
    rng = random.Random(717)
    for i in range(18):
        ang = (i / 18.0) * math.pi * 2.0 + rng.uniform(-0.2, 0.2)
        dist = rng.uniform(0.02, 0.20)
        ret = bmesh.ops.create_icosphere(bm_d, subdivisions=1, radius=0.028)
        rot_m = Euler((rng.uniform(-0.25, 0.25), rng.uniform(-0.25, 0.25), ang)).to_matrix().to_4x4()
        bmesh.ops.transform(
            bm_d,
            matrix=Matrix.Translation((math.cos(ang) * dist, math.sin(ang) * dist, rng.uniform(0.005, 0.03)))
            @ rot_m @ Matrix.Diagonal((2.1, 0.65, 0.14, 1.0)),
            verts=ret["verts"],
        )
    bmesh.ops.recalc_face_normals(bm_d, faces=bm_d.faces)
    mesh_d = bpy.data.meshes.new("Garnish_Herb_Mesh")
    bm_d.to_mesh(mesh_d)
    bm_d.free()
    herb = link_obj("Garnish_Herb", mesh_d, mat_dill)

    # Mixed ruby raspberries + dark blueberries + 2 crisp green mint leaves!
    bm_br = bmesh.new()
    for pos, is_blue in [
        ((0.0, 0.0, 0.055), False), ((0.095, 0.04, 0.048), True),
        ((-0.085, 0.05, 0.050), False), ((0.03, -0.09, 0.048), True),
        ((-0.04, -0.04, 0.105), False),
    ]:
        ret = bmesh.ops.create_icosphere(bm_br, subdivisions=2, radius=0.048 if is_blue else 0.056)
        bmesh.ops.transform(bm_br, matrix=Matrix.Translation(pos), verts=ret["verts"])
        for v in ret["verts"]:
            for f in v.link_faces:
                f.material_index = 1 if is_blue else 0
    # 2 fresh green mint leaves tucked beside berries
    for yaw, ox, oy in [(0.5, 0.11, -0.04), (-1.9, -0.11, -0.02)]:
        ret_l = bmesh.ops.create_icosphere(bm_br, subdivisions=1, radius=0.055)
        rot_m = Euler((0.15, -0.15, yaw)).to_matrix().to_4x4()
        bmesh.ops.transform(bm_br, matrix=Matrix.Translation((ox, oy, 0.04)) @ rot_m @ Matrix.Diagonal((1.6, 0.72, 0.12, 1.0)), verts=ret_l["verts"])
        for v in ret_l["verts"]:
            for f in v.link_faces:
                f.material_index = 2
    bmesh.ops.recalc_face_normals(bm_br, faces=bm_br.faces)
    mesh_br = bpy.data.meshes.new("Garnish_Berries_Mesh")
    bm_br.to_mesh(mesh_br)
    bm_br.free()
    berries = link_obj("Garnish_Berries", mesh_br, mat_berry)
    berries.data.materials.append(mat_blueberry)
    berries.data.materials.append(mat_dill)

    # REALISTIC DELICATE CURVED C-SHAPED GOLDEN SAUTÉED ONION HALF-RINGS (ZERO BROWN STICKS!!)
    bm_on = bmesh.new()
    for i in range(14):
        cx = rng.uniform(-0.16, 0.16)
        cy = rng.uniform(-0.16, 0.16)
        cz = rng.uniform(0.005, 0.035)
        yaw = rng.uniform(0, math.pi * 2)
        ring_r = rng.uniform(0.065, 0.105)
        arc_span = rng.uniform(1.6, 2.5)
        steps = 10
        ribbon_rows = []
        for k in range(steps + 1):
            a = -arc_span * 0.5 + (k / steps) * arc_span
            w = 0.014 * (0.45 + 0.55 * math.sin((k / steps) * math.pi))
            h_cur = 0.009 * math.sin((k / steps) * math.pi)
            r_in = ring_r - w * 0.5
            r_out = ring_r + w * 0.5
            ribbon_rows.append([
                bm_on.verts.new((math.cos(a) * r_in, math.sin(a) * r_in, h_cur)),
                bm_on.verts.new((math.cos(a) * r_out, math.sin(a) * r_out, h_cur)),
                bm_on.verts.new((math.cos(a) * r_out, math.sin(a) * r_out, h_cur + 0.008)),
                bm_on.verts.new((math.cos(a) * r_in, math.sin(a) * r_in, h_cur + 0.008)),
            ])
        flat_v = [v for row in ribbon_rows for v in row]
        for k in range(steps):
            for j in range(4):
                nj = (j + 1) % 4
                bm_on.faces.new((ribbon_rows[k][j], ribbon_rows[k][nj], ribbon_rows[k + 1][nj], ribbon_rows[k + 1][j]))
        rot_m = Euler((rng.uniform(-0.22, 0.22), rng.uniform(-0.22, 0.22), yaw)).to_matrix().to_4x4()
        bmesh.ops.transform(bm_on, matrix=Matrix.Translation((cx, cy, cz)) @ rot_m, verts=flat_v)

    bmesh.ops.recalc_face_normals(bm_on, faces=bm_on.faces)
    mesh_on = bpy.data.meshes.new("Garnish_Onion_Mesh")
    bm_on.to_mesh(mesh_on)
    bm_on.free()
    onion = link_obj("Garnish_Onion", mesh_on, mat_onion)

    export_glb(
        os.path.join(OUT_DIR, "ainusha_tableware.glb"),
        [bowl, plate, board, ramekin, piala, napkin, spoon, butter, herb, berries, onion],
    )


# ==============================================================================
# 4. SUNLIT DAYLIGHT STUDIO PREVIEW SHEET (AUDIT EVERY REBUILT MODEL!)
# ==============================================================================
def render_preview_sheet():
    clear_scene()
    for f in ["ainusha_foods.glb", "ainusha_tableware.glb"]:
        bpy.ops.import_scene.gltf(filepath=os.path.join(OUT_DIR, f))

    layout = {
        "Food_Pelmeni": (-4.5, 1.4, 0.0),
        "Food_Manty": (-2.6, 1.4, 0.0),
        "Food_Syrnik": (-0.8, 1.4, 0.0),
        "Food_Varenik": (1.0, 1.4, 0.0),
        "Food_Samsa": (2.8, 1.4, 0.0),
        "Food_Lagman": (4.8, 1.4, 0.0),
        "Food_Zhayma": (-3.6, -1.4, 0.0),
        "Food_MantyDough": (-1.5, -1.4, 0.0),
        "Food_PuffPastry": (0.6, -1.4, 0.0),
        "Food_PizzaDough": (3.2, -1.4, 0.0),
        "Garnish_Onion": (-2.2, -3.4, 0.0),
        "Garnish_Berries": (0.2, -3.4, 0.0),
        "Garnish_Herb": (2.2, -3.4, 0.0),
    }
    for name, pos in layout.items():
        obj = bpy.data.objects.get(name)
        if obj:
            obj.location = pos
            if name.startswith("Food_"):
                obj.scale = (2.2, 2.2, 2.2) if name != "Food_PizzaDough" else (1.2, 1.2, 1.2)
            elif name.startswith("Garnish_"):
                obj.scale = (3.4, 3.4, 3.4)
    # Hide unused tableware in this food audit sheet
    for obj in bpy.data.objects:
        if obj.name not in layout:
            obj.hide_render = True

    bpy.ops.mesh.primitive_plane_add(size=40, location=(0.0, 0.0, -0.02))
    assign_mat(bpy.context.active_object, make_mat("BrightFloor", (0.93, 0.89, 0.82), roughness=0.65))

    world = bpy.data.worlds.new("SunlitWorld")
    bpy.context.scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.96, 0.93, 0.88, 1.0)
        bg.inputs["Strength"].default_value = 0.9

    for lname, loc, energy, color, size in [
        ("SunKey", (-6.0, -6.5, 9.0), 1600, (1.0, 0.95, 0.86), 5.0),
        ("WarmFill", (7.0, -4.0, 6.0), 650, (1.0, 0.96, 0.90), 6.0),
    ]:
        ldata = bpy.data.lights.new(lname, type="AREA")
        ldata.energy = energy
        ldata.color = color
        ldata.size = size
        lobj = bpy.data.objects.new(lname, ldata)
        lobj.location = loc
        lobj.rotation_euler = (Vector((0.0, -0.4, 0.2)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        bpy.context.collection.objects.link(lobj)

    cam_data = bpy.data.cameras.new("PreviewCam")
    cam_data.lens = 42
    cam_obj = bpy.data.objects.new("PreviewCam", cam_data)
    cam_obj.location = (0.2, -11.5, 8.6)
    cam_obj.rotation_euler = (Vector((0.2, -0.5, 0.2)) - cam_obj.location).to_track_quat("-Z", "Y").to_euler()
    bpy.context.collection.objects.link(cam_obj)
    bpy.context.scene.camera = cam_obj

    scene = bpy.context.scene
    try:
        scene.render.engine = "BLENDER_EEVEE_NEXT"
    except TypeError:
        try:
            scene.render.engine = "BLENDER_EEVEE"
        except TypeError:
            scene.render.engine = "CYCLES"
            scene.cycles.samples = 24
    scene.render.resolution_x = 1280
    scene.render.resolution_y = 720
    scene.render.filepath = PREVIEW_PATH
    bpy.ops.render.render(write_still=True)
    print(f"[PREVIEW] Rendered sunlit v3 food audit -> {PREVIEW_PATH}")


if __name__ == "__main__":
    print("=== Building Ainusha 3D Assets (Pass 3 — Authentic Food & Zero Collision) ===")
    build_pouch_pack()
    build_foods_pack()
    build_tableware_pack()
    render_preview_sheet()
    print("=== Pass 3 Complete ===")
