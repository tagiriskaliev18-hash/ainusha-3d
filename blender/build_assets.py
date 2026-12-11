"""
Blender 5.3 headless asset generator for Ainusha 3D Storefront (Refined Pass 2).
Sculpts and exports 5 clean, UV-mapped, PBR-ready GLB packs:
  1. public/models/ainusha_pack.glb       (Flush craft doy-pack pouch, seamless tear strip, curved UV label)
  2. public/models/ainusha_foods.glb      (Crisply sculpted Pelmeni, braided Manty, Syrnik, ruffled Varenik, flaky seeded Samsa, rich Lagman)
  3. public/models/ainusha_cookware.glb   (Stockpot+lid, Mantovarka+lid, Skillet, Hearth tray, Kazan, Gas burner)
  4. public/models/ainusha_tableware.glb  (Stoneware bowl, Brass-rimmed plate, Paddle oak board, Ramekin, Kazakh Tea Piala, Napkin, Cutlery, Garnishes)
  5. public/models/ainusha_title.glb      (Sculpted beveled 3D volumetric AINUSHA typography for real scene occlusion)
Also renders blender/preview_sheet.png for visual audit.
"""

import math
import os
import random
import bpy
import bmesh
from mathutils import Vector, Matrix, Euler
from mathutils.bvhtree import BVHTree

OUT_DIR = r"c:\Users\user\Desktop\ainusha-3d\public\models"
PREVIEW_PATH = r"c:\Users\user\Desktop\ainusha-3d\blender\preview_sheet.png"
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
    mesh = obj.data
    mesh.polygons.foreach_set("use_smooth", [True] * len(mesh.polygons))
    mesh.update()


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
# 1. STAND-UP CRAFT DOY-PACK POUCH (FLUSH TEAR SEAM + OPEN INTERIOR CAVITY + UV LABEL)
# ==============================================================================
def build_pouch_pack():
    clear_scene()
    mat_kraft = make_mat("Mat_KraftPaper", (0.62, 0.48, 0.32), roughness=0.84, metallic=0.0)
    mat_kraft_inner = make_mat("Mat_KraftInner", (0.11, 0.08, 0.06), roughness=0.72, metallic=0.10)
    mat_brass_zip = make_mat("Mat_BrassZip", (0.78, 0.62, 0.34), roughness=0.30, metallic=0.88)
    mat_label = make_mat("Mat_PouchLabel", (0.94, 0.90, 0.83), roughness=0.50, metallic=0.0, coat=0.12)

    bm = bmesh.new()
    nx = 24
    nz = 20
    half_w = 0.86
    h_body = 1.88

    def pouch_depth(u, v):
        edge = max(0.0, 1.0 - (abs(u) / 0.94) ** 4.0)
        belly = math.sin(v * math.pi * 0.82 + 0.18) ** 1.15
        bottom_stand = (1.0 - v) ** 1.8 * 0.30
        mouth_open = (v ** 3.2) * 0.125
        ripple = 0.013 * math.sin(u * 5.2 + v * 3.1) * edge * (1.0 - abs(v - 0.5))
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
        ring = [bm.verts.new((vo.co.x * scale_xy, vo.co.y * scale_xy * 0.86, z_inner)) for vo in rings[-1]]
        inner_rings.append(ring)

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

    # Flush curved brass tear-line accent strip hugging the front below mouth (zero sticking out!)
    bm_z = bmesh.new()
    zn = 20
    z_verts_top, z_verts_bot = [], []
    for i in range(zn + 1):
        u = -0.84 + 1.68 * (i / zn)
        w_scale = 1.0 - 0.04 * (0.94 ** 1.6) + 0.025 * math.sin(0.94 * math.pi)
        x = u * half_w * w_scale
        y = -(pouch_depth(u, 0.94) + 0.008)
        z_verts_bot.append(bm_z.verts.new((x, y, h_body - 0.075)))
        z_verts_top.append(bm_z.verts.new((x, y, h_body - 0.042)))
    for i in range(zn):
        bm_z.faces.new((z_verts_bot[i], z_verts_bot[i + 1], z_verts_top[i + 1], z_verts_top[i]))
    bmesh.ops.recalc_face_normals(bm_z, faces=bm_z.faces)
    mesh_zip = bpy.data.meshes.new("Pouch_ZipBar_Mesh")
    bm_z.to_mesh(mesh_zip)
    bm_z.free()
    obj_zip = link_obj("Pouch_ZipBar", mesh_zip, mat_brass_zip)

    # Flush Tear-Off Top Strip matching exact mouth contour at v=1.0 -> sealed top!
    bm_t = bmesh.new()
    h_top = 0.34
    t_nx = 24
    t_nz = 6
    t_rings = []
    pivot_x = 0.825
    for iz in range(t_nz + 1):
        vt = iz / t_nz
        z = vt * h_top
        ring = []
        for i in range(t_nx * 2):
            if i <= t_nx:
                u = -1.0 + 2.0 * (i / t_nx)
                side = -1.0
            else:
                u = 1.0 - 2.0 * ((i - t_nx) / t_nx)
                side = 1.0
            # Match exact body top width scale (0.96) at vt=0, slight taper toward top
            w_s = 0.96 * (1.0 - 0.015 * vt)
            x = u * half_w * w_s - pivot_x
            base_d = pouch_depth(u, 1.0)
            depth = max(0.014, base_d * (1.0 - vt * 0.86) + 0.003)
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
        ni = i + 1
        nopp = opp - 1
        if nopp >= t_nx and ni <= t_nx:
            try:
                bm_t.faces.new((t_rings[-1][i], t_rings[-1][ni], t_rings[-1][nopp], t_rings[-1][opp]))
            except ValueError:
                pass
    bmesh.ops.recalc_face_normals(bm_t, faces=bm_t.faces)
    mesh_tear = bpy.data.meshes.new("Pouch_TearStrip_Mesh")
    bm_t.to_mesh(mesh_tear)
    bm_t.free()
    obj_tear = link_obj("Pouch_TearStrip", mesh_tear, mat_kraft)
    obj_tear.location = (pivot_x, 0.0, h_body - 0.018)

    # Curved Front Label Quad (exact 0..1 UVs)
    bm_l = bmesh.new()
    uv_layer = bm_l.loops.layers.uv.new("UVMap")
    lu_n, lv_n = 18, 18
    l_verts = []
    u_min, u_max = -0.74, 0.74
    v_min, v_max = 0.14, 0.85
    for iv in range(lv_n + 1):
        tv = iv / lv_n
        v = v_min + (v_max - v_min) * tv
        z = v * h_body
        w_scale = 1.0 - 0.04 * (v ** 1.6) + 0.025 * math.sin(v * math.pi)
        row = []
        for iu in range(lu_n + 1):
            tu = iu / lu_n
            u = u_min + (u_max - u_min) * tu
            x = u * half_w * w_scale
            y = -(pouch_depth(u, v) + 0.012)
            row.append(bm_l.verts.new((x, y, z)))
        l_verts.append(row)

    for iv in range(lv_n):
        for iu in range(lu_n):
            f = bm_l.faces.new((l_verts[iv][iu], l_verts[iv][iu + 1], l_verts[iv + 1][iu + 1], l_verts[iv + 1][iu]))
            for loop, uv in zip(f.loops, [
                (iu / lu_n, iv / lv_n),
                ((iu + 1) / lu_n, iv / lv_n),
                ((iu + 1) / lu_n, (iv + 1) / lv_n),
                (iu / lu_n, (iv + 1) / lv_n),
            ]):
                loop[uv_layer].uv = uv

    bmesh.ops.recalc_face_normals(bm_l, faces=bm_l.faces)
    mesh_label = bpy.data.meshes.new("Pouch_LabelFront_Mesh")
    bm_l.to_mesh(mesh_label)
    bm_l.free()
    obj_label = link_obj("Pouch_LabelFront", mesh_label, mat_label)

    export_glb(os.path.join(OUT_DIR, "ainusha_pack.glb"), [obj_body, obj_zip, obj_tear, obj_label])


# ==============================================================================
# 2. SCULPTED ARTISANAL FOOD MODELS (CRISP SILHOUETTES & SURFACE DETAIL)
# ==============================================================================
def make_pelmeni(mat):
    """Authentic hand-pinched ear pelmeni: plump rounded meat belly + distinct thin pinched wrap rim."""
    bm = bmesh.new()
    segs_u = 36
    segs_v = 18
    rings = []
    for iu in range(segs_u + 1):
        t = iu / segs_u
        ang = -math.pi * 0.92 + t * (math.pi * 1.84)
        center_w = math.sin(t * math.pi)
        bulge = 0.055 + 0.118 * (center_w ** 0.72)
        r_spine = 0.105 + 0.028 * center_w
        cx = math.sin(ang) * r_spine
        cy = -math.cos(ang) * r_spine * 0.85
        cz_offset = 0.022 * math.sin(t * math.pi * 2.0) * (1.0 - center_w)
        radial = Vector((math.sin(ang), -math.cos(ang), 0.0)).normalized()

        ring = []
        for iv in range(segs_v):
            phi = (iv / segs_v) * math.pi * 2.0
            c_phi = math.cos(phi)
            s_phi = math.sin(phi)
            if c_phi > 0.0:
                # Crisp pinched thin flange with delicate finger dimple groove
                flange = 0.075 + 0.068 * (c_phi ** 1.3) * (0.55 + 0.45 * center_w)
                pinch_groove = 1.0 - 0.35 * math.exp(-((c_phi - 0.45) / 0.22) ** 2)
                thickness = bulge * (0.20 + 0.80 * (1.0 - c_phi) ** 1.8) * pinch_groove
                crimp_z = 0.011 * math.sin(t * 32.0) * (c_phi ** 1.6)
                p = Vector((cx, cy, cz_offset + s_phi * thickness + crimp_z)) + radial * (c_phi * (bulge * 0.65 + flange))
            else:
                p = Vector((cx, cy, cz_offset + s_phi * bulge * 0.96)) + radial * (c_phi * bulge * 0.92)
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
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("Food_Pelmeni_Mesh")
    bm.to_mesh(mesh)
    bm.free()
    obj = link_obj("Food_Pelmeni", mesh, mat)
    apply_subsurf(obj, 1)
    return obj


def make_manty(mat):
    """Authentic Kazakh braided manty: plump oval body + deeply sculpted overlapping herringbone braid crest."""
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=64, v_segments=36, radius=0.32)

    for v in bm.verts:
        x, y, z = v.co.x, v.co.y, v.co.z
        nx = x * 1.28
        ny = y * 0.88
        nz = z * 0.72

        if nz < -0.10:
            nz = -0.10 + (nz + 0.10) * 0.22

        top_mask = max(0.0, z / 0.32)
        # Sculpt deep crisp central braid groove + alternating overlapping herringbone lobes!
        # 7 strong pleats along X
        k = 28.0
        side_sign = 1.0 if ny >= 0 else -1.0
        braid_band = math.exp(-((abs(ny) - 0.055) / 0.068) ** 2) * (top_mask ** 1.1)
        center_groove = math.exp(-((ny / 0.032) ** 2)) * (top_mask ** 1.2)
        lobe = 0.5 + 0.5 * math.sin(nx * k + side_sign * 1.55)
        sharp_lobe = lobe ** 1.5

        nz += 0.088 * braid_band * sharp_lobe - 0.034 * center_groove

        # Radiating tucked dough folds cascading down both shoulders
        shoulder_band = math.exp(-((abs(ny) - 0.165) / 0.105) ** 2) * (top_mask ** 0.9)
        fold_wave = math.sin(nx * k - abs(ny) * 18.0 + side_sign * 1.55)
        nz += 0.022 * shoulder_band * fold_wave
        ny += side_sign * 0.018 * shoulder_band * fold_wave

        # Pinched folded manty ears at both ends (|nx| > 0.25)
        end_t = max(0.0, (abs(nx) - 0.24) / 0.18)
        ny *= 1.0 - 0.30 * (end_t ** 1.3)
        nz += 0.045 * (end_t ** 1.4) * top_mask

        v.co = Vector((nx, ny, nz))

    min_z = min(v.co.z for v in bm.verts)
    for v in bm.verts:
        v.co.z -= min_z

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("Food_Manty_Mesh")
    bm.to_mesh(mesh)
    bm.free()
    obj = link_obj("Food_Manty", mesh, mat)
    set_smooth(obj)
    return obj


def make_syrnik(mat):
    """Plump thick hand-patted cottage-cheese syrnik with subtle curd grain & radial frying UVs."""
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=44, v_segments=26, radius=0.34)
    uv_layer = bm.loops.layers.uv.new("UVMap")

    rng = random.Random(303)
    for v in bm.verts:
        r_xy = math.hypot(v.co.x, v.co.y)
        r_norm = min(1.0, r_xy / 0.34)
        z_sign = 1.0 if v.co.z >= 0 else -1.0
        z_abs = abs(v.co.z) / 0.34
        z_new = z_sign * 0.138 * (z_abs ** 0.44)
        # Organic soft shoulder dimple
        z_new += z_sign * 0.016 * (1.0 - r_norm ** 2) * math.cos(r_norm * math.pi * 0.5)
        grain = 0.007 * (
            math.sin(v.co.x * 52.0 + v.co.y * 41.0)
            + math.cos(v.co.y * 58.0 - v.co.z * 44.0) * 0.65
        ) + rng.uniform(-0.003, 0.003)
        v.co.x *= 1.02 + grain * 0.45
        v.co.y *= 0.98 + grain * 0.45
        v.co.z = z_new + grain * 0.65

    min_z = min(v.co.z for v in bm.verts)
    for v in bm.verts:
        v.co.z -= min_z

    max_z = max(v.co.z for v in bm.verts)
    for f in bm.faces:
        for loop in f.loops:
            co = loop.vert.co
            loop[uv_layer].uv = (min(1.0, math.hypot(co.x, co.y) / 0.36), co.z / max(0.001, max_z))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("Food_Syrnik_Mesh")
    bm.to_mesh(mesh)
    bm.free()
    obj = link_obj("Food_Syrnik", mesh, mat)
    set_smooth(obj)
    return obj


def make_varenik(mat):
    """Crescent varenik with plump filling belly and bold sculptural braided/ruffled scalloped rim!"""
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=64, v_segments=32, radius=0.30)

    for v in bm.verts:
        x, y, z = v.co.x, v.co.y, v.co.z
        nx = x * 1.18
        arch = -0.15 * ((nx / 0.36) ** 2)
        ny = y * 0.66 + arch
        nz = z * 0.54

        # Strong pinched crescent frill with 11 distinct sculptural waves along arched crest
        edge_t = max(0.0, (y / 0.30 - 0.22) / 0.78)
        if edge_t > 0.0:
            # Crisp concave pinch crease where belly meets rim
            crease = 1.0 - 0.38 * math.exp(-((edge_t - 0.22) / 0.16) ** 2)
            nz *= (1.0 - 0.80 * (edge_t ** 0.75)) * crease
            scallop = math.sin(nx * 52.0)
            nz += 0.036 * scallop * (edge_t ** 1.15)
            ny += 0.082 * (edge_t ** 1.0) + 0.018 * abs(scallop) * edge_t

        if y < -0.11:
            ny = -0.11 * 0.66 + (y + 0.11) * 0.30 + arch

        v.co = Vector((nx, ny, nz))

    min_z = min(v.co.z for v in bm.verts)
    for v in bm.verts:
        v.co.z -= min_z

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("Food_Varenik_Mesh")
    bm.to_mesh(mesh)
    bm.free()
    obj = link_obj("Food_Varenik", mesh, mat)
    set_smooth(obj)
    return obj


def make_samsa(mat_pastry, mat_sesame_white, mat_sesame_black):
    """Crisp triangular Kazakh flaky puff-pastry samsa with layered folded edges & surface-projected sesame seeds!"""
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=60, v_segments=32, radius=0.38)

    for v in bm.verts:
        x, y, z = v.co.x, v.co.y, v.co.z
        ang = math.atan2(y, x)
        r = math.hypot(x, y)
        # Authentic rounded equilateral triangle using superellipse-like 3-sided polar formula (straight sides, rounded corners!)
        a_local = ((ang - math.pi / 2.0 + math.pi / 3.0) % (2.0 * math.pi / 3.0)) - math.pi / 3.0
        # Exact triangle radius is 1 / cos(a_local), blended smoothly to round corners cleanly!
        tri_r = 1.0 / (0.62 + 0.38 * math.cos(a_local * 1.45))
        tri_r = min(1.26, tri_r * 0.88)

        nx = x * tri_r * 1.04
        ny = y * tri_r * 1.04

        # Flat baked base + plump crisp pastry pillow dome
        if z < -0.04:
            nz = -0.04 + (z + 0.04) * 0.14
        else:
            r_norm = min(1.0, r / 0.38)
            nz = z * 0.68 + 0.055 * (1.0 - r_norm ** 2)

        # Crisp horizontal flaky laminated pastry puff layers visible around entire side edge!
        rim_mask = max(0.0, (r / 0.38 - 0.58) / 0.42) * math.exp(-((z - 0.04) / 0.11) ** 2)
        flake = 0.022 * math.sin(z * 145.0 + ang * 3.0) * rim_mask
        if r > 1e-4:
            nx += (x / r) * flake
            ny += (y / r) * flake

        v.co = Vector((nx, ny, nz))

    min_z = min(v.co.z for v in bm.verts)
    for v in bm.verts:
        v.co.z -= min_z

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    # Build BVHTree so EVERY sesame seed is raycast cleanly onto the exact top surface (+0.008 proud)!
    bvh = BVHTree.FromBMesh(bm)

    rng = random.Random(515)
    seed_hits = []
    for i in range(44):
        ang = rng.uniform(0, math.pi * 2)
        rad = rng.uniform(0.015, 0.25)
        sx = math.cos(ang) * rad
        sy = math.sin(ang) * rad
        hit_loc, hit_nrm, _, _ = bvh.ray_cast(Vector((sx, sy, 2.0)), Vector((0.0, 0.0, -1.0)))
        if hit_loc is not None and hit_nrm is not None and hit_nrm.z > 0.35:
            seed_hits.append((hit_loc + hit_nrm * 0.007, hit_nrm.normalized(), rng.uniform(0, math.pi), i % 3 == 0))

    for loc, nrm, yaw, is_black in seed_hits:
        ret = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=0.018)
        rot_align = Vector((0, 0, 1)).rotation_difference(nrm).to_matrix().to_4x4()
        rot_yaw = Euler((0.0, 0.0, yaw)).to_matrix().to_4x4()
        mat_s = Matrix.Translation(loc) @ rot_align @ rot_yaw @ Matrix.Diagonal((1.65, 0.80, 0.48, 1.0))
        bmesh.ops.transform(bm, matrix=mat_s, verts=ret["verts"])
        mat_idx = 2 if is_black else 1
        for vert in ret["verts"]:
            for face in vert.link_faces:
                face.material_index = mat_idx

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("Food_Samsa_Mesh")
    bm.to_mesh(mesh)
    bm.free()
    obj = link_obj("Food_Samsa", mesh, mat_pastry)
    obj.data.materials.append(mat_sesame_white)
    obj.data.materials.append(mat_sesame_black)
    set_smooth(obj)
    return obj


def make_lagman(mat_noodle, mat_pepper, mat_herb):
    """Artisanal coiled nest of golden pulled lagman noodles + thin crimson pepper strips & herb rings."""
    bm = bmesh.new()
    num_strands = 7
    tube_sides = 8
    tube_r = 0.036

    for s in range(num_strands):
        steps = 48
        phase = (s / num_strands) * math.pi * 2.0
        prev_ring = None
        for i in range(steps + 1):
            t = i / steps
            theta = phase + t * math.pi * 3.5
            rad = (0.08 + 0.30 * math.sin(t * math.pi)) * (0.85 + 0.22 * math.sin(theta * 2.0 + s))
            h = 0.045 + 0.175 * (math.sin(t * math.pi) ** 0.78) + 0.032 * math.sin(theta * 3.0 + s * 1.4)
            p = Vector((math.cos(theta) * rad, math.sin(theta) * rad, h))

            t2 = min(1.0, t + 0.01)
            th2 = phase + t2 * math.pi * 3.5
            rad2 = (0.08 + 0.30 * math.sin(t2 * math.pi)) * (0.85 + 0.22 * math.sin(th2 * 2.0 + s))
            h2 = 0.045 + 0.175 * (math.sin(t2 * math.pi) ** 0.78) + 0.032 * math.sin(th2 * 3.0 + s * 1.4)
            p2 = Vector((math.cos(th2) * rad2, math.sin(th2) * rad2, h2))
            tang = (p2 - p).normalized() if (p2 - p).length > 1e-5 else Vector((1, 0, 0))
            side = tang.cross(Vector((0, 0, 1)))
            side = side.normalized() if side.length > 1e-4 else Vector((1, 0, 0))
            nrm = side.cross(tang).normalized()

            r_local = tube_r * (0.5 + 0.5 * (math.sin(t * math.pi) ** 0.35))
            ring = [
                bm.verts.new(p + (side * math.cos(j / tube_sides * math.pi * 2) + nrm * math.sin(j / tube_sides * math.pi * 2)) * r_local)
                for j in range(tube_sides)
            ]
            if prev_ring is not None:
                for j in range(tube_sides):
                    nj = (j + 1) % tube_sides
                    bm.faces.new((prev_ring[j], prev_ring[nj], ring[nj], ring[j]))
            prev_ring = ring

    # Sliced crimson bell-pepper strips & thin green scallion rings nestled on top
    rng = random.Random(616)
    for i in range(12):
        ang = rng.uniform(0, math.pi * 2)
        rad = rng.uniform(0.03, 0.22)
        px = math.cos(ang) * rad
        py = math.sin(ang) * rad
        pz = 0.22 + rng.uniform(-0.02, 0.04)
        rot_m = Euler((rng.uniform(-0.4, 0.4), rng.uniform(-0.4, 0.4), rng.uniform(0, math.pi))).to_matrix().to_4x4()
        if i < 6:
            # Thin red pepper julienne strip
            ret = bmesh.ops.create_cube(bm, size=0.05)
            bmesh.ops.transform(bm, matrix=Matrix.Translation((px, py, pz)) @ rot_m @ Matrix.Diagonal((2.6, 0.55, 0.32, 1.0)), verts=ret["verts"])
            mat_idx = 1
        else:
            # Thin flat green scallion / cilantro leaf disc
            ret = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=0.042)
            bmesh.ops.transform(bm, matrix=Matrix.Translation((px, py, pz)) @ rot_m @ Matrix.Diagonal((1.4, 0.7, 0.24, 1.0)), verts=ret["verts"])
            mat_idx = 2
        for vert in ret["verts"]:
            for face in vert.link_faces:
                face.material_index = mat_idx

    min_z = min(v.co.z for v in bm.verts)
    for v in bm.verts:
        v.co.z -= min_z

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("Food_Lagman_Mesh")
    bm.to_mesh(mesh)
    bm.free()
    obj = link_obj("Food_Lagman", mesh, mat_noodle)
    obj.data.materials.append(mat_pepper)
    obj.data.materials.append(mat_herb)
    set_smooth(obj)
    return obj


def build_foods_pack():
    clear_scene()
    mat_dough = make_mat("Mat_Dough", (0.91, 0.85, 0.74), roughness=0.56, subsurface=0.22)
    mat_manty = make_mat("Mat_MantyDough", (0.92, 0.86, 0.76), roughness=0.54, subsurface=0.28)
    mat_syrnik = make_mat("Mat_Syrnik", (0.93, 0.84, 0.65), roughness=0.70, subsurface=0.14)
    mat_varenik = make_mat("Mat_Varenik", (0.92, 0.87, 0.76), roughness=0.54, subsurface=0.22)
    mat_samsa = make_mat("Mat_Samsa", (0.85, 0.60, 0.26), roughness=0.40, coat=0.32)
    mat_sesame_w = make_mat("Mat_SesameWhite", (0.97, 0.92, 0.76), roughness=0.42)
    mat_sesame_b = make_mat("Mat_SesameBlack", (0.07, 0.06, 0.06), roughness=0.35)
    mat_noodle = make_mat("Mat_LagmanNoodle", (0.92, 0.76, 0.44), roughness=0.34, coat=0.25)
    mat_pepper = make_mat("Mat_CrimsonPepper", (0.74, 0.14, 0.08), roughness=0.28, coat=0.38)
    mat_herb = make_mat("Mat_FreshHerb", (0.16, 0.42, 0.14), roughness=0.46)

    objs = [
        make_pelmeni(mat_dough),
        make_manty(mat_manty),
        make_syrnik(mat_syrnik),
        make_varenik(mat_varenik),
        make_samsa(mat_samsa, mat_sesame_w, mat_sesame_b),
        make_lagman(mat_noodle, mat_pepper, mat_herb),
    ]
    export_glb(os.path.join(OUT_DIR, "ainusha_foods.glb"), objs)


# ==============================================================================
# 3. COOKWARE & GAS BURNER GRATE
# ==============================================================================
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


def add_loop_handle(bm, x_sign, r_attach, z_attach, radius_loop=0.22, tube_r=0.042, mat_idx=1):
    steps, sides = 16, 10
    rings = []
    for i in range(steps + 1):
        t = i / steps
        ang = -math.pi * 0.48 + t * math.pi * 0.96
        p = Vector((x_sign * (r_attach + math.cos(ang) * radius_loop), math.sin(ang) * radius_loop * 1.15, z_attach + math.cos(ang) * 0.07))
        t2 = min(1.0, t + 0.02)
        ang2 = -math.pi * 0.48 + t2 * math.pi * 0.96
        p2 = Vector((x_sign * (r_attach + math.cos(ang2) * radius_loop), math.sin(ang2) * radius_loop * 1.15, z_attach + math.cos(ang2) * 0.07))
        tang = (p2 - p).normalized() if (p2 - p).length > 1e-5 else Vector((0, 1, 0))
        side = tang.cross(Vector((0, 0, 1))).normalized()
        nrm = side.cross(tang).normalized()
        rings.append([bm.verts.new(p + (side * math.cos(j / sides * math.pi * 2) + nrm * math.sin(j / sides * math.pi * 2)) * tube_r) for j in range(sides)])
    for i in range(steps):
        for j in range(sides):
            nj = (j + 1) % sides
            f = bm.faces.new((rings[i][j], rings[i][nj], rings[i + 1][nj], rings[i + 1][j]))
            f.material_index = mat_idx


def build_cookware_pack():
    clear_scene()
    mat_steel = make_mat("Mat_BrushedSteel", (0.76, 0.77, 0.79), roughness=0.25, metallic=0.92)
    mat_copper = make_mat("Mat_WarmCopper", (0.78, 0.42, 0.25), roughness=0.24, metallic=0.94)
    mat_brass = make_mat("Mat_AgedBrass", (0.78, 0.60, 0.30), roughness=0.28, metallic=0.92)
    mat_iron = make_mat("Mat_CastIron", (0.11, 0.105, 0.10), roughness=0.56, metallic=0.58)
    mat_stone = make_mat("Mat_HearthStone", (0.15, 0.145, 0.14), roughness=0.80, metallic=0.05)

    pot = lathe_profile("Pot_Body", [
        (0.0, 0.0), (0.98, 0.0), (1.08, 0.06), (1.14, 0.18),
        (1.16, 1.28), (1.23, 1.36), (1.20, 1.40), (1.10, 1.38),
        (1.09, 0.14), (0.98, 0.08), (0.0, 0.08),
    ], segs=64, mat=mat_steel)
    pot.data.materials.append(mat_brass)
    pot.data.materials.append(mat_copper)
    for poly in pot.data.polygons:
        if 0.02 < poly.center.z < 0.36 and math.hypot(poly.center.x, poly.center.y) > 1.05:
            poly.material_index = 2
    bm = bmesh.new()
    bm.from_mesh(pot.data)
    add_loop_handle(bm, 1.0, 1.13, 1.08, 0.24, 0.044, mat_idx=1)
    add_loop_handle(bm, -1.0, 1.13, 1.08, 0.24, 0.044, mat_idx=1)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(pot.data)
    bm.free()
    set_smooth(pot)

    pot_lid = lathe_profile("Pot_Lid", [(1.19, 0.0), (1.22, 0.04), (1.12, 0.09), (0.82, 0.22), (0.42, 0.29), (0.0, 0.31)], segs=56, mat=mat_steel)
    pot_lid.data.materials.append(mat_brass)
    bm = bmesh.new()
    bm.from_mesh(pot_lid.data)
    rings = []
    for i in range(15):
        t = i / 14
        ang = -math.pi * 0.45 + t * math.pi * 0.90
        p = Vector((math.sin(ang) * 0.24, 0.0, 0.27 + math.cos(ang) * 0.16))
        tang = Vector((math.cos(ang) * 0.24, 0.0, -math.sin(ang) * 0.16)).normalized()
        side = Vector((0.0, 1.0, 0.0))
        nrm = side.cross(tang).normalized()
        rings.append([bm.verts.new(p + (side * math.cos(j / 10 * math.pi * 2) + nrm * math.sin(j / 10 * math.pi * 2)) * 0.032) for j in range(10)])
    for i in range(14):
        for j in range(10):
            nj = (j + 1) % 10
            f = bm.faces.new((rings[i][j], rings[i][nj], rings[i + 1][nj], rings[i + 1][j]))
            f.material_index = 1
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(pot_lid.data)
    bm.free()
    set_smooth(pot_lid)

    steamer = lathe_profile("Steamer_Body", [
        (0.0, 0.0), (1.06, 0.0), (1.18, 0.08), (1.22, 0.84),
        (1.28, 0.90), (1.28, 1.46), (1.33, 1.52), (1.26, 1.54),
        (1.20, 1.50), (1.20, 1.08), (0.0, 1.08),
    ], segs=64, mat=mat_steel)
    steamer.data.materials.append(mat_brass)
    bm = bmesh.new()
    bm.from_mesh(steamer.data)
    add_loop_handle(bm, 1.0, 1.24, 1.22, 0.24, 0.044, mat_idx=1)
    add_loop_handle(bm, -1.0, 1.24, 1.22, 0.24, 0.044, mat_idx=1)
    ret = bmesh.ops.create_cone(bm, cap_ends=False, segments=64, radius1=1.29, radius2=1.29, depth=0.055)
    bmesh.ops.transform(bm, matrix=Matrix.Translation((0, 0, 0.90)), verts=ret["verts"])
    for v in ret["verts"]:
        for f in v.link_faces:
            f.material_index = 1
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(steamer.data)
    bm.free()
    set_smooth(steamer)

    steamer_lid = lathe_profile("Steamer_Lid", [(1.30, 0.0), (1.32, 0.05), (1.22, 0.14), (0.95, 0.36), (0.50, 0.50), (0.14, 0.54), (0.0, 0.55)], segs=56, mat=mat_steel)
    steamer_lid.data.materials.append(mat_brass)
    bm = bmesh.new()
    bm.from_mesh(steamer_lid.data)
    ret = bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=12, radius=0.11)
    bmesh.ops.transform(bm, matrix=Matrix.Translation((0, 0, 0.62)) @ Matrix.Diagonal((1.0, 1.0, 0.72, 1.0)), verts=ret["verts"])
    for v in ret["verts"]:
        for f in v.link_faces:
            f.material_index = 1
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(steamer_lid.data)
    bm.free()
    set_smooth(steamer_lid)

    skillet = lathe_profile("Skillet_Body", [
        (0.0, 0.0), (1.02, 0.0), (1.14, 0.08), (1.26, 0.36), (1.30, 0.42),
        (1.23, 0.43), (1.12, 0.13), (1.02, 0.09), (0.0, 0.09),
    ], segs=64, mat=mat_iron)
    skillet.data.materials.append(mat_brass)
    bm = bmesh.new()
    bm.from_mesh(skillet.data)
    h_rings = []
    for i in range(13):
        t = i / 12
        x = -(1.20 + t * 1.38)
        z = 0.36 + t * 0.24
        w = 0.14 + 0.04 * math.sin(t * math.pi)
        th = 0.048 * (1.0 - 0.15 * t)
        h_rings.append([
            bm.verts.new((x, -w, z - th)), bm.verts.new((x, w, z - th)),
            bm.verts.new((x, w * 0.85, z + th)), bm.verts.new((x, -w * 0.85, z + th)),
        ])
    for i in range(12):
        for j in range(4):
            nj = (j + 1) % 4
            bm.faces.new((h_rings[i][j], h_rings[i][nj], h_rings[i + 1][nj], h_rings[i + 1][j]))
    bm.faces.new(h_rings[-1])
    add_loop_handle(bm, 1.0, 1.24, 0.35, 0.16, 0.04, mat_idx=1)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(skillet.data)
    bm.free()
    set_smooth(skillet)

    bm_h = bmesh.new()
    bmesh.ops.create_cube(bm_h, size=1.0)
    bmesh.ops.transform(bm_h, matrix=Matrix.Translation((0, 0, 0.14)) @ Matrix.Diagonal((2.48, 2.02, 0.15, 1.0)), verts=bm_h.verts)
    bmesh.ops.bevel(bm_h, geom=list(bm_h.edges), offset=0.04, segments=3, affect="EDGES")
    mesh_h = bpy.data.meshes.new("Hearth_Tray_Mesh")
    bm_h.to_mesh(mesh_h)
    bm_h.free()
    hearth = link_obj("Hearth_Tray", mesh_h, mat_stone)
    hearth.data.materials.append(mat_brass)
    bm = bmesh.new()
    bm.from_mesh(hearth.data)
    add_loop_handle(bm, 1.0, 1.22, 0.18, 0.18, 0.036, mat_idx=1)
    add_loop_handle(bm, -1.0, 1.22, 0.18, 0.18, 0.036, mat_idx=1)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(hearth.data)
    bm.free()
    set_smooth(hearth)

    kazan = lathe_profile("Kazan_Body", [
        (0.0, 0.0), (0.48, 0.02), (0.86, 0.18), (1.14, 0.48), (1.28, 0.84),
        (1.34, 1.02), (1.40, 1.08), (1.32, 1.10), (1.24, 1.02),
        (1.18, 0.80), (1.04, 0.48), (0.76, 0.22), (0.42, 0.10), (0.0, 0.09),
    ], segs=64, mat=mat_iron)
    bm = bmesh.new()
    bm.from_mesh(kazan.data)
    for a_deg in [0, 90, 180, 270]:
        a = math.radians(a_deg)
        ret = bmesh.ops.create_cube(bm, size=1.0)
        rot_m = Euler((0, 0, a)).to_matrix().to_4x4()
        bmesh.ops.transform(bm, matrix=Matrix.Translation((math.cos(a) * 1.40, math.sin(a) * 1.40, 0.98)) @ rot_m @ Matrix.Diagonal((0.20, 0.34, 0.09, 1.0)), verts=ret["verts"])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(kazan.data)
    bm.free()
    set_smooth(kazan)

    bm_g = bmesh.new()
    segs = 48
    r_out, r_in = 1.48, 1.34
    ring_verts = [
        [bm_g.verts.new((math.cos(i / segs * math.pi * 2) * r_v, math.sin(i / segs * math.pi * 2) * r_v, z_v)) for i in range(segs)]
        for z_v in [-0.14, -0.02] for r_v in [r_in, r_out]
    ]
    for i in range(segs):
        ni = (i + 1) % segs
        bm_g.faces.new((ring_verts[0][i], ring_verts[0][ni], ring_verts[1][ni], ring_verts[1][i]))
        bm_g.faces.new((ring_verts[2][ni], ring_verts[2][i], ring_verts[3][i], ring_verts[3][ni]))
        bm_g.faces.new((ring_verts[1][i], ring_verts[1][ni], ring_verts[3][ni], ring_verts[3][i]))
        bm_g.faces.new((ring_verts[2][i], ring_verts[2][ni], ring_verts[0][ni], ring_verts[0][i]))
    for a_deg in [45, 135, 225, 315]:
        a = math.radians(a_deg)
        ret = bmesh.ops.create_cube(bm_g, size=1.0)
        rot_m = Euler((0, 0, a)).to_matrix().to_4x4()
        bmesh.ops.transform(bm_g, matrix=Matrix.Translation((math.cos(a) * 1.04, math.sin(a) * 1.04, -0.05)) @ rot_m @ Matrix.Diagonal((0.86, 0.085, 0.10, 1.0)), verts=ret["verts"])
    ret_c = bmesh.ops.create_cone(bm_g, cap_ends=True, segments=36, radius1=0.52, radius2=0.46, depth=0.14)
    bmesh.ops.transform(bm_g, matrix=Matrix.Translation((0, 0, -0.10)), verts=ret_c["verts"])
    for v in ret_c["verts"]:
        for f in v.link_faces:
            f.material_index = 1
    bmesh.ops.recalc_face_normals(bm_g, faces=bm_g.faces)
    mesh_g = bpy.data.meshes.new("Stove_Burner_Mesh")
    bm_g.to_mesh(mesh_g)
    bm_g.free()
    burner = link_obj("Stove_Burner", mesh_g, mat_iron)
    burner.data.materials.append(mat_brass)
    set_smooth(burner)

    export_glb(os.path.join(OUT_DIR, "ainusha_cookware.glb"), [pot, pot_lid, steamer, steamer_lid, skillet, hearth, kazan, burner])


# ==============================================================================
# 4. ARTISANAL DINING TABLEWARE + BESPOKE ROUNDED OAK PADDLE BOARD
# ==============================================================================
def build_tableware_pack():
    clear_scene()
    mat_ceramic = make_mat("Mat_StonewareCream", (0.90, 0.86, 0.79), roughness=0.34, coat=0.35)
    mat_clay_foot = make_mat("Mat_RawClay", (0.42, 0.30, 0.22), roughness=0.84)
    mat_dark_ceramic = make_mat("Mat_CharcoalCeramic", (0.16, 0.15, 0.14), roughness=0.40, coat=0.25)
    mat_oak = make_mat("Mat_WarmOak", (0.44, 0.28, 0.15), roughness=0.52)
    mat_brass = make_mat("Mat_TableBrass", (0.80, 0.63, 0.34), roughness=0.24, metallic=0.92)
    mat_linen = make_mat("Mat_LinenNapkin", (0.82, 0.77, 0.69), roughness=0.92)
    mat_smetana = make_mat("Mat_Smetana", (0.97, 0.95, 0.90), roughness=0.18, coat=0.55)
    mat_tea = make_mat("Mat_AmberTea", (0.48, 0.18, 0.04), roughness=0.06, coat=0.85)
    mat_butter = make_mat("Mat_Butter", (0.96, 0.82, 0.34), roughness=0.22, coat=0.55)
    mat_dill = make_mat("Mat_FreshDill", (0.16, 0.44, 0.15), roughness=0.48)
    mat_berry = make_mat("Mat_Berry", (0.34, 0.05, 0.16), roughness=0.18, coat=0.65)
    mat_onion = make_mat("Mat_FriedOnion", (0.58, 0.30, 0.08), roughness=0.34, coat=0.35)

    bowl = lathe_profile("Plate_Bowl", [
        (0.0, 0.0), (0.64, 0.0), (0.68, 0.07), (0.92, 0.26), (1.08, 0.56),
        (1.12, 0.66), (1.05, 0.68), (0.98, 0.56), (0.82, 0.28), (0.56, 0.12), (0.0, 0.11),
    ], segs=64, mat=mat_ceramic)
    bowl.data.materials.append(mat_clay_foot)
    for p in bowl.data.polygons:
        if p.center.z < 0.085:
            p.material_index = 1

    plate = lathe_profile("Plate_Flat", [
        (0.0, 0.0), (0.92, 0.0), (1.02, 0.05), (1.28, 0.17), (1.34, 0.23),
        (1.28, 0.25), (1.20, 0.19), (0.92, 0.10), (0.0, 0.09),
    ], segs=64, mat=mat_dark_ceramic)
    plate.data.materials.append(mat_brass)
    for p in plate.data.polygons:
        if p.center.z > 0.215:
            p.material_index = 1

    # Bespoke Rounded Oval-Rectangle Artisanal Oak Serving Paddle Board (smooth chamfered!)
    bm_b = bmesh.new()
    segs = 48
    rx, ry = 1.24, 0.88
    outer_bot, outer_mid, outer_top = [], [], []
    for i in range(segs):
        a = (i / segs) * math.pi * 2.0
        ca, sa = math.cos(a), math.sin(a)
        # Superellipse exponent 3.4 -> lush rounded artisanal board corners!
        sx = math.copysign(abs(ca) ** 0.58, ca) * rx
        sy = math.copysign(abs(sa) ** 0.58, sa) * ry
        # Gentle carved paddle handle extension on +X side
        if ca > 0.72 and abs(sa) < 0.34:
            sx += 0.42 * ((ca - 0.72) / 0.28) * (1.0 - (abs(sa) / 0.34) ** 2)
        outer_bot.append(bm_b.verts.new((sx * 0.985, sy * 0.985, 0.0)))
        outer_mid.append(bm_b.verts.new((sx, sy, 0.11)))
        outer_top.append(bm_b.verts.new((sx * 0.975, sy * 0.975, 0.145)))
    for i in range(segs):
        ni = (i + 1) % segs
        bm_b.faces.new((outer_bot[i], outer_bot[ni], outer_mid[ni], outer_mid[i]))
        bm_b.faces.new((outer_mid[i], outer_mid[ni], outer_top[ni], outer_top[i]))
    bm_b.faces.new(list(reversed(outer_bot)))
    bm_b.faces.new(outer_top)
    bmesh.ops.recalc_face_normals(bm_b, faces=bm_b.faces)
    mesh_b = bpy.data.meshes.new("Plate_Board_Mesh")
    bm_b.to_mesh(mesh_b)
    bm_b.free()
    board = link_obj("Plate_Board", mesh_b, mat_oak)

    ramekin = lathe_profile("Ramekin_Sauce", [
        (0.0, 0.0), (0.28, 0.0), (0.34, 0.12), (0.38, 0.34), (0.35, 0.36),
        (0.32, 0.34), (0.29, 0.12), (0.0, 0.10),
    ], segs=40, mat=mat_ceramic)
    ramekin.data.materials.append(mat_smetana)
    bm = bmesh.new()
    bm.from_mesh(ramekin.data)
    ret = bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=12, radius=0.31)
    bmesh.ops.transform(bm, matrix=Matrix.Translation((0, 0, 0.28)) @ Matrix.Diagonal((1.0, 1.0, 0.32, 1.0)), verts=ret["verts"])
    for v in ret["verts"]:
        r = math.hypot(v.co.x, v.co.y)
        v.co.z += 0.04 * math.exp(-((r / 0.10) ** 2))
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
        v.co.x *= 0.48
        v.co.y *= 1.05
        v.co.z = 0.025 + 0.012 * math.sin(v.co.x * 8.0 + v.co.y * 3.0)
    bmesh.ops.solidify(bm_n, geom=list(bm_n.faces), thickness=0.024)
    bmesh.ops.recalc_face_normals(bm_n, faces=bm_n.faces)
    mesh_n = bpy.data.meshes.new("Napkin_Linen_Mesh")
    bm_n.to_mesh(mesh_n)
    bm_n.free()
    napkin = link_obj("Napkin_Linen", mesh_n, mat_linen)

    bm_s = bmesh.new()
    ret_h = bmesh.ops.create_cube(bm_s, size=1.0)
    bmesh.ops.transform(bm_s, matrix=Matrix.Translation((0, -0.35, 0.04)) @ Matrix.Diagonal((0.065, 1.08, 0.022, 1.0)), verts=ret_h["verts"])
    ret_b = bmesh.ops.create_uvsphere(bm_s, u_segments=20, v_segments=12, radius=0.16)
    bmesh.ops.transform(bm_s, matrix=Matrix.Translation((0, 0.34, 0.035)) @ Matrix.Diagonal((0.95, 1.48, 0.25, 1.0)), verts=ret_b["verts"])
    bmesh.ops.recalc_face_normals(bm_s, faces=bm_s.faces)
    mesh_s = bpy.data.meshes.new("Cutlery_Spoon_Mesh")
    bm_s.to_mesh(mesh_s)
    bm_s.free()
    spoon = link_obj("Cutlery_Spoon", mesh_s, mat_brass)

    bm_bt = bmesh.new()
    bmesh.ops.create_cube(bm_bt, size=0.19)
    bmesh.ops.transform(bm_bt, matrix=Matrix.Diagonal((1.15, 1.0, 0.48, 1.0)), verts=bm_bt.verts)
    bmesh.ops.bevel(bm_bt, geom=list(bm_bt.edges), offset=0.028, segments=3, affect="EDGES")
    mesh_bt = bpy.data.meshes.new("Garnish_Butter_Mesh")
    bm_bt.to_mesh(mesh_bt)
    bm_bt.free()
    butter = link_obj("Garnish_Butter", mesh_bt, mat_butter)

    bm_d = bmesh.new()
    rng = random.Random(707)
    for i in range(13):
        ang = (i / 13.0) * math.pi * 2.0 + rng.uniform(-0.2, 0.2)
        dist = rng.uniform(0.03, 0.16)
        ret = bmesh.ops.create_icosphere(bm_d, subdivisions=1, radius=0.045)
        rot_m = Euler((rng.uniform(-0.4, 0.4), rng.uniform(-0.4, 0.4), ang)).to_matrix().to_4x4()
        bmesh.ops.transform(
            bm_d,
            matrix=Matrix.Translation((math.cos(ang) * dist, math.sin(ang) * dist, rng.uniform(0.01, 0.05)))
            @ rot_m @ Matrix.Diagonal((1.75, 0.52, 0.22, 1.0)),
            verts=ret["verts"],
        )
    bmesh.ops.recalc_face_normals(bm_d, faces=bm_d.faces)
    mesh_d = bpy.data.meshes.new("Garnish_Herb_Mesh")
    bm_d.to_mesh(mesh_d)
    bm_d.free()
    herb = link_obj("Garnish_Herb", mesh_d, mat_dill)

    bm_br = bmesh.new()
    for pos in [(0, 0, 0.06), (0.09, 0.04, 0.05), (-0.08, 0.06, 0.05), (0.02, -0.09, 0.05), (-0.04, -0.05, 0.11)]:
        ret = bmesh.ops.create_icosphere(bm_br, subdivisions=2, radius=0.058)
        bmesh.ops.transform(bm_br, matrix=Matrix.Translation(pos), verts=ret["verts"])
    bmesh.ops.recalc_face_normals(bm_br, faces=bm_br.faces)
    mesh_br = bpy.data.meshes.new("Garnish_Berries_Mesh")
    bm_br.to_mesh(mesh_br)
    bm_br.free()
    berries = link_obj("Garnish_Berries", mesh_br, mat_berry)

    bm_on = bmesh.new()
    for i in range(10):
        ang = (i / 10.0) * math.pi * 2.0
        rad = rng.uniform(0.05, 0.20)
        ret = bmesh.ops.create_cube(bm_on, size=0.058)
        rot_m = Euler((rng.uniform(0, 1), rng.uniform(0, 1), ang)).to_matrix().to_4x4()
        bmesh.ops.transform(bm_on, matrix=Matrix.Translation((math.cos(ang) * rad, math.sin(ang) * rad, rng.uniform(0.02, 0.06))) @ rot_m @ Matrix.Diagonal((2.2, 0.45, 0.30, 1.0)), verts=ret["verts"])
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
# 5. VOLUMETRIC 3D SCULPTED 'AINUSHA' TYPOGRAPHY (SHARES LIGHT, SHADOW & OCCLUSION!)
# ==============================================================================
def build_volumetric_title():
    clear_scene()
    mat_title = make_mat("Mat_VolumetricType", (0.76, 0.62, 0.40), roughness=0.38, metallic=0.68, coat=0.15)
    font_curve = bpy.data.curves.new(type="FONT", name="TitleCurve")
    font_curve.body = "AINUSHA"
    font_curve.align_x = "CENTER"
    font_curve.align_y = "BOTTOM"
    font_curve.size = 1.05
    font_curve.space_character = 1.14
    font_curve.extrude = 0.09
    font_curve.bevel_depth = 0.018
    font_curve.bevel_resolution = 3

    # Load classic bold editorial serif font from Windows Fonts
    for font_path in [
        r"C:\Windows\Fonts\georgiab.ttf",
        r"C:\Windows\Fonts\timesbd.ttf",
        r"C:\Windows\Fonts\palab.ttf",
    ]:
        if os.path.exists(font_path):
            font_curve.font = bpy.data.fonts.load(font_path)
            break

    obj = bpy.data.objects.new("Title_AINUSHA", font_curve)
    bpy.context.collection.objects.link(obj)
    # Stand upright facing -Y (which exports as +Z facing the camera in Three.js!)
    obj.rotation_euler = (math.pi / 2.0, 0.0, 0.0)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.convert(target="MESH")
    obj = bpy.context.active_object
    obj.name = "Title_AINUSHA"
    assign_mat(obj, mat_title)
    set_smooth(obj)

    export_glb(os.path.join(OUT_DIR, "ainusha_title.glb"), [obj])


# ==============================================================================
# 6. RENDER AUDIT PREVIEW SHEET
# ==============================================================================
def render_preview_sheet():
    clear_scene()
    for f in ["ainusha_pack.glb", "ainusha_foods.glb", "ainusha_cookware.glb", "ainusha_tableware.glb", "ainusha_title.glb"]:
        bpy.ops.import_scene.gltf(filepath=os.path.join(OUT_DIR, f))

    layout = {
        "Title_AINUSHA": (1.2, 4.4, 0.0),
        "Pot_Body": (-4.8, 2.5, 0.0),
        "Pot_Lid": (-4.8, 2.5, 1.42),
        "Steamer_Body": (-2.0, 2.5, 0.0),
        "Steamer_Lid": (-2.0, 2.5, 1.54),
        "Skillet_Body": (1.2, 2.5, 0.0),
        "Hearth_Tray": (4.2, 2.5, 0.0),
        "Kazan_Body": (7.2, 2.5, 0.0),
        "Stove_Burner": (1.2, 2.5, -0.05),
        "Pouch_Body": (-4.6, -0.4, 0.0),
        "Pouch_ZipBar": (-4.6, -0.4, 0.0),
        "Pouch_TearStrip": (-4.6, -0.4, 0.0),
        "Pouch_LabelFront": (-4.6, -0.4, 0.0),
        "Food_Pelmeni": (-2.0, -0.4, 0.0),
        "Food_Manty": (-0.3, -0.4, 0.0),
        "Food_Syrnik": (1.4, -0.4, 0.0),
        "Food_Varenik": (3.1, -0.4, 0.0),
        "Food_Samsa": (4.9, -0.4, 0.0),
        "Food_Lagman": (6.7, -0.4, 0.0),
        "Plate_Bowl": (-3.6, -3.0, 0.0),
        "Plate_Flat": (-0.8, -3.0, 0.0),
        "Plate_Board": (2.2, -3.0, 0.0),
        "Ramekin_Sauce": (4.6, -3.0, 0.0),
        "Tea_Piala": (5.9, -3.0, 0.0),
        "Napkin_Linen": (7.2, -3.0, 0.0),
        "Cutlery_Spoon": (7.2, -3.0, 0.08),
    }
    for name, pos in layout.items():
        obj = bpy.data.objects.get(name)
        if obj:
            if name in ("Pouch_ZipBar", "Pouch_TearStrip", "Pouch_LabelFront"):
                obj.location.x += pos[0]
                obj.location.y += pos[1]
                obj.location.z += pos[2]
            else:
                obj.location = pos
            if name.startswith("Food_"):
                obj.scale = (2.15, 2.15, 2.15)
            if name == "Title_AINUSHA":
                obj.scale = (1.6, 1.6, 1.6)

    bpy.ops.mesh.primitive_plane_add(size=44, location=(1.2, 0.0, -0.02))
    assign_mat(bpy.context.active_object, make_mat("StudioFloor", (0.055, 0.05, 0.046), roughness=0.72))

    world = bpy.data.worlds.new("StudioWorld")
    bpy.context.scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = (0.035, 0.03, 0.026, 1.0)
        bg.inputs["Strength"].default_value = 0.65

    for lname, loc, energy, color, size in [
        ("KeyLight", (-6.0, -7.0, 9.0), 1900, (1.0, 0.94, 0.85), 5.0),
        ("RimLight", (6.0, 8.0, 6.5), 1200, (1.0, 0.76, 0.52), 4.0),
        ("FillLight", (9.0, -5.0, 5.0), 500, (0.78, 0.86, 1.0), 6.0),
    ]:
        ldata = bpy.data.lights.new(lname, type="AREA")
        ldata.energy = energy
        ldata.color = color
        ldata.size = size
        lobj = bpy.data.objects.new(lname, ldata)
        lobj.location = loc
        lobj.rotation_euler = (Vector((1.2, 0.0, 0.4)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        bpy.context.collection.objects.link(lobj)

    cam_data = bpy.data.cameras.new("PreviewCam")
    cam_data.lens = 40
    cam_obj = bpy.data.objects.new("PreviewCam", cam_data)
    cam_obj.location = (1.2, -13.8, 9.2)
    cam_obj.rotation_euler = (Vector((1.2, 0.2, 0.45)) - cam_obj.location).to_track_quat("-Z", "Y").to_euler()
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
    print(f"[PREVIEW] Rendered studio audit sheet -> {PREVIEW_PATH}")


if __name__ == "__main__":
    print("=== Building Ainusha 3D Assets (Pass 2) in Blender 5.3 ===")
    build_pouch_pack()
    build_foods_pack()
    build_cookware_pack()
    build_tableware_pack()
    build_volumetric_title()
    render_preview_sheet()
    print("=== All 5 GLBs Built Successfully ===")
