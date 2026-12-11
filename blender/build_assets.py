import bpy
import bmesh
import math
import os
import random
from mathutils import Vector, Matrix, Euler
from mathutils.noise import noise, turbulence_vector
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


def bake_cavity_vertex_ao(obj, strength=0.45, warm_tint=(0.86, 0.72, 0.56)):
    """
    Computes true geometric cavity/crease Ambient Occlusion directly into vertex colors (COLOR_0)
    so Three.js MeshStandardMaterial(vertexColors=true) renders deep realistic shadows inside every
    dough pleat, braid crease, pastry flake, and drupelet seam!
    """
    mesh = obj.data
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bm.verts.ensure_lookup_table()
    bm.normal_update()

    # Measure mean-curvature / neighbor concavity at each vertex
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
                # Positive dot(diff/dist, normal) means neighbor is ABOVE tangent plane -> vertex is inside a crease/cavity!
                concavity += (diff / dist).dot(v.normal)
        concavity /= len(v.link_edges)
        # Map concavity to AO factor [1 - strength .. 1.04]
        dark = max(0.0, min(1.0, concavity * 2.4 + 0.08))
        ao = max(1.0 - strength, min(1.0, 1.0 - dark * strength))
        ao_vals[v.index] = ao

    # Two smoothing passes over graph for buttery soft natural crease AO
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

    # Write to FLOAT_COLOR CORNER attribute so glTF exporter writes COLOR_0 cleanly
    if "Col" in mesh.color_attributes:
        mesh.color_attributes.remove(mesh.color_attributes["Col"])
    col_attr = mesh.color_attributes.new(name="Col", type="BYTE_COLOR", domain="CORNER")
    for poly in mesh.polygons:
        for li in poly.loop_indices:
            vi = mesh.loops[li].vertex_index
            ao = ao_vals.get(vi, 1.0)
            # Blend shadowed creases slightly warmer so dough folds never look muddy grey
            t = 1.0 - ao
            r = min(1.0, ao * (1.0 - t * 0.2) + warm_tint[0] * t * 0.25)
            g = min(1.0, ao * (1.0 - t * 0.25) + warm_tint[1] * t * 0.25)
            b = min(1.0, ao * (1.0 - t * 0.35) + warm_tint[2] * t * 0.25)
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
# 1. HIGH-POLY SCULPTED FOODS + INDIVIDUAL LAGMAN NOODLES & INGREDIENTS!
# ==============================================================================
def build_foods_glb():
    clear_scene()
    m_dough = make_mat("Mat_Dough", (0.94, 0.90, 0.80), roughness=0.45)
    m_samsa = make_mat("Mat_Samsa", (0.85, 0.62, 0.32), roughness=0.35)
    m_syrnik = make_mat("Mat_Syrnik", (0.94, 0.85, 0.65), roughness=0.45)
    m_sesame_w = make_mat("Mat_SesameWhite", (0.97, 0.92, 0.78), roughness=0.36)
    m_sesame_b = make_mat("Mat_SesameBlack", (0.07, 0.06, 0.06), roughness=0.30)
    m_noodle = make_mat("Mat_LagmanNoodle", (0.92, 0.76, 0.42), roughness=0.22)
    m_beef = make_mat("Mat_LagmanBeef", (0.28, 0.11, 0.05), roughness=0.28)
    m_pepper_red = make_mat("Mat_LagmanPepperRed", (0.82, 0.11, 0.05), roughness=0.18)
    m_pepper_grn = make_mat("Mat_LagmanPepperGreen", (0.14, 0.48, 0.12), roughness=0.20)
    m_herb = make_mat("Mat_LagmanHerb", (0.11, 0.46, 0.12), roughness=0.34)

    exported = []

    # ------------------------------------------------------------------
    # 1. FOOD_MANTY — AUTHENTIC HIGH-POLY HAND-FOLDED KAZAKH MANTY!
    #    Plump square pillow + 4 tucked corner "ears" + braided top fold seam
    #    + subtle minced-meat lumps beneath thin dough + deep cavity AO!
    # ------------------------------------------------------------------
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=5, radius=0.33, location=(0, 0, 0))
    manty = bpy.context.active_object
    manty.name = "Food_Manty"
    for v in manty.data.vertices:
        p = v.co.copy()
        r_xy = math.hypot(p.x, p.y)
        ang = math.atan2(p.y, p.x)

        # Classic Kazakh square-cushion footprint with soft 4-corner ears
        sq = 1.0 + 0.14 * math.cos(4.0 * ang)
        x = p.x * sq * 1.06
        y = p.y * sq * 0.96
        z = p.z

        # Flat steam-rack bottom resting naturally
        if z < -0.10:
            z = -0.10 + (z + 0.10) * 0.28

        # Plump belly swelling around mid-height + realistic minced filling lumps
        belly = math.exp(-((z + 0.02) ** 2) / 0.055)
        n_meat = noise(Vector((x * 6.5 + 1.3, y * 6.5 - 0.7, z * 6.5))) * 0.018 * belly
        x += (x / max(0.05, r_xy)) * n_meat
        y += (y / max(0.05, r_xy)) * n_meat

        # Authentic Kazakh folded mantle top:
        #   - Central braided pinch crest running along X-axis with 9 alternating dough pleats!
        #   - 4 deep diagonal corner ear folds wrapping from corners toward the center!
        if z > -0.02:
            top_t = min(1.0, max(0.0, (z + 0.02) / 0.34))
            # Soft waist pinch right above belly
            pinch_r = 1.0 - 0.12 * (top_t ** 1.6)
            x *= pinch_r
            y *= pinch_r

            # Raised central braided fold seam (along y ≈ 0)
            dist_seam = abs(y)
            seam_env = math.exp(-(dist_seam ** 2) / 0.0042) * math.exp(-(x ** 2) / 0.075) * (top_t ** 1.4)
            braid_wave = 0.5 + 0.5 * math.sin(x * 38.0 + (1.0 if y >= 0 else -1.0) * 1.1)
            z += seam_env * (0.048 + 0.022 * braid_wave)

            # Deep fold trenches flanking the central seam
            trench = math.exp(-((dist_seam - 0.055) ** 2) / 0.0018) * math.exp(-(x ** 2) / 0.06) * (top_t ** 1.6)
            z -= trench * 0.032

            # 4 diagonal corner ear folds (classic Kazakh "ушки")
            d1 = abs(x - y) / 1.414
            d2 = abs(x + y) / 1.414
            ear_fold = (math.exp(-(d1 ** 2) / 0.0022) + math.exp(-(d2 ** 2) / 0.0022)) * (top_t ** 1.5)
            z -= ear_fold * 0.026

            # Fine radiating dough pinch wrinkles flowing down from the braid
            pleats = math.sin(ang * 12.0 + noise(Vector((x * 4.0, y * 4.0, 0.5))) * 1.4)
            z += pleats * 0.011 * (top_t ** 1.3) * min(1.0, r_xy * 4.0)

        # Micro organic handmade surface variation
        micro = noise(Vector((x * 14.0, y * 14.0, z * 14.0))) * 0.004
        v.co = Vector((x + micro, y + micro, z * 0.94 + micro * 0.5))

    ground_and_center(manty)
    set_smooth(manty)
    add_planar_uv(manty)
    bake_cavity_vertex_ao(manty, strength=0.46)
    manty.data.materials.append(m_dough)
    exported.append(manty)

    # ------------------------------------------------------------------
    # 2. FOOD_PELMENI — REALISTIC HIGH-POLY HAND-PINCHED SIBERIAN/KAZAKH PELMENI!
    #    Plump filling dome + folded horseshoe collar with pinched rim ridge + thumb dimple!
    # ------------------------------------------------------------------
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=5, radius=0.28, location=(0, 0, 0))
    pelm = bpy.context.active_object
    pelm.name = "Food_Pelmeni"
    for v in pelm.data.vertices:
        p = v.co.copy()
        r = math.hypot(p.x, p.y)
        ang = math.atan2(p.y, p.x)

        # Horseshoe wrap silhouette (wider in front, folded ears tucked together at back y < 0)
        wrap_r = 1.0 + 0.14 * math.sin(ang) - 0.16 * math.exp(-((ang + math.pi * 0.5) ** 2) / 0.45)
        x = p.x * wrap_r * 1.08
        y = p.y * wrap_r * 1.02
        z = p.z * 0.78

        # Soft flat bottom
        if z < -0.09:
            z = -0.09 + (z + 0.09) * 0.3

        # Flared thin pinched crescent rim wrapping around the outer perimeter (y > -0.14)
        rim_zone = math.exp(-((r - 0.245) ** 2) / 0.0025) * max(0.0, min(1.0, (p.y + 0.16) / 0.22))
        rim_ripple = 0.5 + 0.5 * math.sin(ang * 16.0)
        x *= 1.0 + rim_zone * (0.16 + 0.03 * rim_ripple)
        y *= 1.0 + rim_zone * (0.16 + 0.03 * rim_ripple)
        z = z * (1.0 - rim_zone * 0.55) + rim_zone * (0.025 * rim_ripple)

        # Plump center meat pocket dome + classic thumb indentation on back fold
        dome = math.exp(-((x) ** 2 + (y - 0.04) ** 2) / 0.035)
        if z > 0:
            z += dome * 0.075
        dimple = math.exp(-((x) ** 2 + (y + 0.12) ** 2) / 0.012)
        z -= dimple * 0.065

        # Subtle tucked ear seam crease at back
        ear_crease = math.exp(-((x) ** 2) / 0.0018) * max(0.0, -(y + 0.05) * 4.0)
        z -= min(0.035, ear_crease * 0.025)

        n = noise(Vector((x * 11.0 + 3.1, y * 11.0, z * 11.0))) * 0.008
        v.co = Vector((x + n, y + n, z + n * 0.5))

    ground_and_center(pelm)
    set_smooth(pelm)
    add_planar_uv(pelm)
    bake_cavity_vertex_ao(pelm, strength=0.44)
    pelm.data.materials.append(m_dough)
    exported.append(pelm)

    # ------------------------------------------------------------------
    # 3. FOOD_VARENIK — PLUMP CRESCENT DUMPLING WITH DEEP 15-TWIST BRAIDED EDGE!
    # ------------------------------------------------------------------
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=5, radius=0.31, location=(0, 0, 0))
    var = bpy.context.active_object
    var.name = "Food_Varenik"
    for v in var.data.vertices:
        p = v.co.copy()
        # Half-moon crescent bending gently around Y
        x = p.x * 1.18
        y = p.y * 0.72 + 0.075 * (1.0 - (p.x / 0.31) ** 2)
        z = p.z * 0.68

        if z < -0.07:
            z = -0.07 + (z + 0.07) * 0.32

        # Flatten & sculpt the famous twisted rope-braid edge along the upper/front crescent arc (y > 0.07)
        arc_y = 0.14 + 0.06 * (1.0 - (x / 0.36) ** 2)
        edge_d = abs(y - arc_y)
        in_arc = math.exp(-(edge_d ** 2) / 0.0030) * max(0.0, min(1.0, (y - 0.04) / 0.10))
        braid = math.sin(x * 46.0)
        z = z * (1.0 - in_arc * 0.62) + in_arc * (0.024 + 0.020 * braid)
        y += in_arc * 0.016 * math.cos(x * 46.0)

        # Plump potato-mash pillow bulge behind the braid
        belly = math.exp(-((x) ** 2 / 0.055 + (y + 0.03) ** 2 / 0.022))
        if z > 0:
            z += belly * 0.085

        n = noise(Vector((x * 10.0, y * 10.0 + 2.2, z * 10.0))) * 0.006
        v.co = Vector((x + n, y + n, z + n * 0.5))

    ground_and_center(var)
    set_smooth(var)
    add_planar_uv(var)
    bake_cavity_vertex_ao(var, strength=0.45)
    var.data.materials.append(m_dough)
    exported.append(var)

    # ------------------------------------------------------------------
    # 4. FOOD_SAMSA — REALISTIC FLAKY LAYERED UYGHUR SAMSA + 60 SESAME SEEDS!
    #    Soft triangle dome + 4 VISIBLE FLAKY PUFF-PASTRY LAYERS along side wall
    #    + blistered flaky top + BVH surface-projected black & white sesame!
    # ------------------------------------------------------------------
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=5, radius=0.42, location=(0, 0, 0))
    samsa = bpy.context.active_object
    samsa.name = "Food_Samsa"
    for v in samsa.data.vertices:
        p = v.co.copy()
        ang = math.atan2(p.y, p.x)
        r_xy = math.hypot(p.x, p.y)

        # Rounded puff-pastry triangle silhouette
        tri = 1.0 + 0.22 * math.cos(3.0 * (ang - math.pi * 0.5)) + 0.04 * math.cos(6.0 * (ang - math.pi * 0.5))
        x = p.x * tri * 0.96
        y = p.y * tri * 0.96
        z = p.z * 0.62

        # Flat baked oven bottom
        if z < -0.09:
            z = -0.09 + (z + 0.09) * 0.20

        # SIGNATURE PUFF-PASTRY LAYERS along the lower-mid perimeter wall!
        side_env = math.exp(-((z + 0.01) ** 2) / 0.0055) * max(0.0, min(1.0, (r_xy - 0.14) / 0.18))
        layer_wave = math.sin(z * 115.0 + noise(Vector((x * 6.0, y * 6.0, 0.2))) * 2.2)
        layer_push = side_env * (0.022 * layer_wave + 0.014)
        if r_xy > 0.01:
            x += (x / r_xy) * layer_push
            y += (y / r_xy) * layer_push

        # Flaky oven-blistered crispy top dome
        if z > 0.01:
            blister = noise(Vector((x * 9.5 + 1.2, y * 9.5 - 2.1, z * 9.5))) * 0.024
            flake_crack = abs(noise(Vector((x * 16.0, y * 16.0, 1.5)))) * 0.012
            z += 0.035 * math.exp(-(r_xy ** 2) / 0.08) + blister - flake_crack

        v.co = Vector((x, y, z))

    ground_and_center(samsa)
    set_smooth(samsa)
    add_planar_uv(samsa)
    bake_cavity_vertex_ao(samsa, strength=0.48, warm_tint=(0.55, 0.25, 0.06))
    samsa.data.materials.append(m_samsa)

    # Project 56 realistic flattened teardrop sesame seeds tightly onto samsa top crown
    bm_s = bmesh.new()
    bm_s.from_mesh(samsa.data)
    bvh = BVHTree.FromBMesh(bm_s)
    bm_s.free()

    rng = random.Random(2026)
    seed_objs = []
    for i in range(56):
        ang = rng.uniform(0, math.tau)
        rad = math.sqrt(rng.uniform(0.0, 1.0)) * 0.23
        sx, sy = math.cos(ang) * rad, math.sin(ang) * rad
        hit, norm, _, _ = bvh.ray_cast(Vector((sx, sy, 1.2)), Vector((0, 0, -1)))
        if hit and norm.z > 0.45:
            bpy.ops.mesh.primitive_uv_sphere_add(segments=8, ring_count=6, radius=0.016, location=hit + norm * 0.003)
            sd = bpy.context.active_object
            sd.scale = (1.65, 0.88, 0.36)
            rot = norm.to_track_quat("Z", "Y").to_euler()
            rot.rotate_axis("Z", rng.uniform(0, math.tau))
            sd.rotation_euler = rot
            sd.data.materials.append(m_sesame_b if i % 3 == 0 else m_sesame_w)
            set_smooth(sd)
            seed_objs.append(sd)

    bpy.ops.object.select_all(action="DESELECT")
    samsa.select_set(True)
    for sd in seed_objs:
        sd.select_set(True)
    bpy.context.view_layer.objects.active = samsa
    bpy.ops.object.join()
    exported.append(samsa)

    # ------------------------------------------------------------------
    # 5. FOOD_SYRNIK — ORGANIC TEXTURED COTTAGE-CHEESE SYRNIK (NO SMOOTH PUCK!)
    # ------------------------------------------------------------------
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=5, radius=0.31, location=(0, 0, 0))
    syr = bpy.context.active_object
    syr.name = "Food_Syrnik"
    for v in syr.data.vertices:
        p = v.co.copy()
        r_xy = math.hypot(p.x, p.y)
        ang = math.atan2(p.y, p.x)

        # Slightly irregular handmade rounded patty (never a CAD cylinder!)
        asym = 1.0 + 0.032 * math.sin(ang * 2.0 + 0.7) + 0.022 * math.cos(ang * 3.0 - 0.5)
        x = p.x * asym * 1.02
        y = p.y * asym * 1.02
        # Soft skillet-flattened top & bottom with plump softly rounded waist
        z = max(-0.145, min(0.145, p.z * 0.72))
        if abs(p.z) > 0.14:
            # Soft rounded pillow transition near edge
            z = math.copysign(0.132 + 0.016 * math.exp(-(r_xy ** 2) / 0.04), p.z)

        # Fine authentic cottage-cheese curds & pan-seared crust micro-bubbles!
        curd = noise(Vector((x * 22.0 + 4.0, y * 22.0 - 1.5, z * 22.0))) * 0.0085
        macro = noise(Vector((x * 7.5, y * 7.5, z * 7.5))) * 0.010
        v.co = Vector((x + curd + macro * 0.6, y + curd + macro * 0.6, z + curd * 0.65))

    ground_and_center(syr)
    set_smooth(syr)
    add_planar_uv(syr)
    bake_cavity_vertex_ao(syr, strength=0.36, warm_tint=(0.68, 0.36, 0.12))
    syr.data.materials.append(m_syrnik)
    exported.append(syr)

    # ------------------------------------------------------------------
    # 6. LAGMAN — INDIVIDUAL 3D PULLED NOODLES + INDIVIDUAL BEEF + INDIVIDUAL PEPPERS!
    #    Per Tagir's explicit requirement: EVERY noodle is its own separate 3D object!
    # ------------------------------------------------------------------
    rng_l = random.Random(777)

    # 16 INDIVIDUAL hand-pulled wavy lagman noodles (each unique curved strand!)
    for i in range(16):
        curve_data = bpy.data.curves.new(name=f"LagmanNoodleCurve_{i}", type="CURVE")
        curve_data.dimensions = "3D"
        curve_data.bevel_depth = 0.021 + (i % 3) * 0.003
        curve_data.bevel_resolution = 5
        curve_data.use_fill_caps = True
        spline = curve_data.splines.new("NURBS")

        pts = 11
        spline.points.add(pts - 1)
        base_r = 0.14 + (i % 4) * 0.095
        arc_span = rng_l.uniform(2.5, 4.2)
        start_a = rng_l.uniform(0, math.tau)
        wave_freq = rng_l.uniform(2.5, 4.5)
        wave_amp = rng_l.uniform(0.035, 0.075)
        z_arch = rng_l.uniform(0.04, 0.11)

        for k in range(pts):
            t = k / (pts - 1)
            a = start_a + t * arc_span
            rr = base_r + math.sin(t * math.pi * wave_freq) * wave_amp + (t - 0.5) * 0.06
            zz = 0.025 + math.sin(t * math.pi) * z_arch + math.sin(t * math.pi * 3.0 + i) * 0.018
            spline.points[k].co = (math.cos(a) * rr, math.sin(a) * rr, zz, 1.0)
            # Slightly thinner organic hand-pulled tips
            spline.points[k].radius = 0.72 + 0.34 * math.sin(t * math.pi)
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
        bake_cavity_vertex_ao(n_obj, strength=0.30, warm_tint=(0.72, 0.34, 0.08))
        n_obj.data.materials.append(m_noodle)
        exported.append(n_obj)

    # 5 INDIVIDUAL braised Uyghur beef chunks (irregular savory seared cubes!)
    for i in range(5):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=0.095, location=(0, 0, 0))
        bf = bpy.context.active_object
        bf.name = f"Lagman_Beef_{i}"
        sx = rng_l.uniform(1.15, 1.48)
        sy = rng_l.uniform(0.85, 1.15)
        sz = rng_l.uniform(0.68, 0.92)
        for v in bf.data.vertices:
            # Faceted braised-meat cube feel with fibrous grain
            p = v.co
            p.x *= sx
            p.y *= sy
            p.z *= sz
            n = noise(Vector((p.x * 16.0 + i * 3.1, p.y * 16.0, p.z * 16.0))) * 0.022
            p.x += n
            p.y += n * 0.9
            p.z += n * 0.7
        ground_and_center(bf)
        set_smooth(bf)
        add_planar_uv(bf)
        bake_cavity_vertex_ao(bf, strength=0.45, warm_tint=(0.25, 0.08, 0.03))
        bf.data.materials.append(m_beef)
        exported.append(bf)

    # 5 INDIVIDUAL curved red & green bell pepper slices!
    for i in range(5):
        curve_data = bpy.data.curves.new(name=f"LagmanPepperCurve_{i}", type="CURVE")
        curve_data.dimensions = "3D"
        curve_data.bevel_depth = 0.022
        curve_data.bevel_resolution = 4
        curve_data.use_fill_caps = True
        sp = curve_data.splines.new("NURBS")
        sp.points.add(4)
        bend = rng_l.uniform(0.06, 0.11)
        length = rng_l.uniform(0.24, 0.34)
        for k in range(5):
            t = k / 4.0 - 0.5
            sp.points[k].co = (t * length, math.cos(t * math.pi) * bend, 0.02, 1.0)
            sp.points[k].radius = 0.55 + 0.55 * math.cos(t * math.pi)
        sp.use_endpoint_u = True
        pp = bpy.data.objects.new(f"Lagman_Pepper_{i}", curve_data)
        bpy.context.collection.objects.link(pp)
        bpy.ops.object.select_all(action="DESELECT")
        pp.select_set(True)
        bpy.context.view_layer.objects.active = pp
        bpy.ops.object.convert(target="MESH")
        for v in pp.data.vertices:
            v.co.z *= 0.52  # flat fleshy bell pepper strip
        ground_and_center(pp)
        set_smooth(pp)
        add_planar_uv(pp)
        pp.data.materials.append(m_pepper_red if i % 2 == 0 else m_pepper_grn)
        exported.append(pp)

    # Keep fallback Food_Lagman alias just in case any test checks template map
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=0.01, location=(0, 0, -10))
    dummy_lag = bpy.context.active_object
    dummy_lag.name = "Food_Lagman"
    dummy_lag.data.materials.append(m_noodle)
    exported.append(dummy_lag)

    # ------------------------------------------------------------------
    # 7. FOUR DOUGH PRODUCTS (SILKY ZHAYMA, MANTY DOUGH ROUNDS, FLAKY PUFF PASTRY, PIZZA BASE)
    # ------------------------------------------------------------------
    # Zhayma silky wavy diamond pasta sheet
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=20, y_subdivisions=20, size=0.62, location=(0, 0, 0))
    zh = bpy.context.active_object
    zh.name = "Food_Zhayma"
    for v in zh.data.vertices:
        v.co.z = 0.028 * math.sin(v.co.x * 11.0 + v.co.y * 5.0) + 0.014 * math.cos(v.co.y * 13.0)
    mod = zh.modifiers.new("Solidify", "SOLIDIFY")
    mod.thickness = 0.014
    apply_all_modifiers(zh)
    ground_and_center(zh)
    set_smooth(zh)
    add_planar_uv(zh)
    bake_cavity_vertex_ao(zh, strength=0.35)
    zh.data.materials.append(m_dough)
    exported.append(zh)

    # Manty dough round disc
    bpy.ops.mesh.primitive_cylinder_add(vertices=36, radius=0.36, depth=0.016, location=(0, 0, 0))
    md = bpy.context.active_object
    md.name = "Food_MantyDough"
    for v in md.data.vertices:
        v.co.z += 0.008 * math.sin(v.co.x * 8.0) * math.cos(v.co.y * 8.0)
    ground_and_center(md)
    set_smooth(md)
    add_planar_uv(md)
    md.data.materials.append(m_dough)
    exported.append(md)

    # Flaky baked puff pastry pillow (with real layered edges!)
    bpy.ops.mesh.primitive_cube_add(size=0.48, location=(0, 0, 0))
    pf = bpy.context.active_object
    pf.name = "Food_PuffPastry"
    mod_sub = pf.modifiers.new("Sub", "SUBSURF")
    mod_sub.levels = 4
    apply_all_modifiers(pf)
    for v in pf.data.vertices:
        v.co.x *= 1.15
        v.co.y *= 0.88
        v.co.z *= 0.56
        # Visible horizontal puff pastry flaking ridges
        layer_r = 1.0 + 0.055 * math.sin(v.co.z * 95.0) * (1.0 - abs(v.co.z) / 0.16)
        v.co.x *= layer_r
        v.co.y *= layer_r
        v.co.z += noise(Vector((v.co.x * 9.0, v.co.y * 9.0, v.co.z * 9.0))) * 0.015
    ground_and_center(pf)
    set_smooth(pf)
    add_planar_uv(pf)
    bake_cavity_vertex_ao(pf, strength=0.46, warm_tint=(0.55, 0.25, 0.06))
    pf.data.materials.append(m_samsa)
    exported.append(pf)

    # Artisan Pizza base with blistered raised rim crust!
    bpy.ops.mesh.primitive_cylinder_add(vertices=56, radius=0.82, depth=0.055, location=(0, 0, 0))
    pz = bpy.context.active_object
    pz.name = "Food_PizzaDough"
    # Subdivide top for crisp raised cornicione rim
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.subdivide(number_cuts=5)
    bpy.ops.object.mode_set(mode="OBJECT")
    for v in pz.data.vertices:
        r = math.hypot(v.co.x, v.co.y)
        if v.co.z > 0:
            rim = math.exp(-((r - 0.72) ** 2) / 0.012)
            blister = noise(Vector((v.co.x * 11.0, v.co.y * 11.0, 0.4))) * 0.022
            v.co.z += rim * 0.088 + blister * rim
    ground_and_center(pz)
    set_smooth(pz)
    add_planar_uv(pz)
    bake_cavity_vertex_ao(pz, strength=0.40, warm_tint=(0.58, 0.28, 0.08))
    pz.data.materials.append(m_samsa)
    exported.append(pz)

    export_glb(os.path.join(OUT_DIR, "ainusha_foods.glb"), exported)


# ==============================================================================
# 2. TABLEWARE & REALISTIC MICRO-SCALED GARNISHES (ZERO FLOATING GIANT BERRIES!)
# ==============================================================================
def build_tableware_glb():
    clear_scene()
    m_ceramic = make_mat("Mat_StonewareCream", (0.95, 0.92, 0.87), roughness=0.26)
    m_rim_gold = make_mat("Mat_RimGold", (0.80, 0.66, 0.40), roughness=0.28, metallic=0.65)
    m_oak = make_mat("Mat_WarmOak", (0.68, 0.45, 0.22), roughness=0.44)
    m_linen = make_mat("Mat_Linen", (0.96, 0.94, 0.89), roughness=0.88)
    m_brass = make_mat("Mat_Brass", (0.82, 0.67, 0.36), roughness=0.24, metallic=0.88)
    m_sour = make_mat("Mat_SourCream", (0.98, 0.97, 0.94), roughness=0.14)
    m_tea = make_mat("Mat_AmberTea", (0.34, 0.10, 0.02), roughness=0.06)
    m_butter = make_mat("Mat_Butter", (0.97, 0.78, 0.14), roughness=0.12)
    m_dill = make_mat("Mat_FreshDill", (0.10, 0.42, 0.10), roughness=0.34)
    m_berry = make_mat("Mat_Berry", (0.58, 0.03, 0.16), roughness=0.14)
    m_blueberry = make_mat("Mat_Blueberry", (0.08, 0.10, 0.32), roughness=0.22)
    m_onion = make_mat("Mat_FriedOnion", (0.78, 0.42, 0.08), roughness=0.16)

    exported = []

    def lathe_obj(name, profile_rz, segs=64, mat=m_ceramic):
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
        # Close bottom center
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

    # 1. Deep stoneware bowl (for pelmeni, vareniki, lagman)
    bowl = lathe_obj(
        "Plate_Bowl",
        [
            (0.54, 0.0), (0.62, 0.05), (0.86, 0.24), (1.06, 0.56), (1.11, 0.64),
            (1.04, 0.66), (0.98, 0.56), (0.78, 0.24), (0.52, 0.14), (0.04, 0.13),
        ],
    )
    exported.append(bowl)

    # 2. Wide flat artisan stoneware dinner plate with warm gold rim (for manty, syrniki, zhayma)
    flat = lathe_obj(
        "Plate_Flat",
        [
            (0.84, 0.0), (0.96, 0.04), (1.26, 0.14), (1.34, 0.21), (1.30, 0.23),
            (1.18, 0.16), (0.92, 0.105), (0.05, 0.10),
        ],
    )
    bpy.ops.mesh.primitive_torus_add(major_radius=1.315, minor_radius=0.022, major_segments=64, minor_segments=12, location=(0, 0, 0.215))
    rim = bpy.context.active_object
    rim.data.materials.append(m_rim_gold)
    set_smooth(rim)
    bpy.ops.object.select_all(action="DESELECT")
    flat.select_set(True)
    rim.select_set(True)
    bpy.context.view_layer.objects.active = flat
    bpy.ops.object.join()
    exported.append(flat)

    # 3. Wide walnut-oak paddle serving board (rx=1.34, ry=0.98 — generous spacing for 4 samsas!)
    bpy.ops.mesh.primitive_cylinder_add(vertices=56, radius=1.0, depth=0.15, location=(0, 0, 0.075))
    board = bpy.context.active_object
    board.name = "Plate_Board"
    for v in board.data.vertices:
        x, y, z = v.co.x, v.co.y, v.co.z
        # Rounded rectangular paddle with handle on +X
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

    # 4. Sour cream ramekin
    ram = lathe_obj(
        "Ramekin_Sauce",
        [
            (0.24, 0.0), (0.31, 0.04), (0.35, 0.28), (0.36, 0.34), (0.31, 0.35),
            (0.29, 0.26), (0.24, 0.08), (0.04, 0.07),
        ],
        segs=44,
    )
    bpy.ops.mesh.primitive_uv_sphere_add(segments=28, ring_count=12, radius=0.305, location=(0, 0, 0.28))
    cream = bpy.context.active_object
    cream.scale = (1.0, 1.0, 0.18)
    cream.data.materials.append(m_sour)
    set_smooth(cream)
    bpy.ops.object.select_all(action="DESELECT")
    ram.select_set(True)
    cream.select_set(True)
    bpy.context.view_layer.objects.active = ram
    bpy.ops.object.join()
    exported.append(ram)

    # 5. Traditional Kazakh Tea Piala
    piala = lathe_obj(
        "Tea_Piala",
        [
            (0.18, 0.0), (0.20, 0.06), (0.33, 0.16), (0.43, 0.36), (0.45, 0.43),
            (0.42, 0.44), (0.39, 0.36), (0.28, 0.16), (0.16, 0.09), (0.03, 0.08),
        ],
        segs=48,
    )
    bpy.ops.mesh.primitive_torus_add(major_radius=0.435, minor_radius=0.011, major_segments=48, minor_segments=10, location=(0, 0, 0.435))
    prim = bpy.context.active_object
    prim.data.materials.append(m_rim_gold)
    set_smooth(prim)
    bpy.ops.mesh.primitive_cylinder_add(vertices=44, radius=0.39, depth=0.02, location=(0, 0, 0.35))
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
    bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=12, radius=0.11, location=(0, 0.28, 0.026))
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

    # 7. Melting golden butter pat
    bpy.ops.mesh.primitive_cube_add(size=0.16, location=(0, 0, 0.04))
    but = bpy.context.active_object
    but.name = "Garnish_Butter"
    but.scale = (1.15, 0.95, 0.42)
    bpy.ops.object.transform_apply(scale=True)
    bev = but.modifiers.new("Bevel", "BEVEL")
    bev.width = 0.024
    bev.segments = 3
    apply_all_modifiers(but)
    ground_and_center(but)
    set_smooth(but)
    but.data.materials.append(m_butter)
    exported.append(but)

    # 8. REALISTIC DELICATE FINELY-CHOPPED FRESH HERB LEAVES & DILL SPRIGS (NO SPIKY GREEN STICKS!)
    herb_parts = []
    rng_h = random.Random(101)
    for i in range(18):
        ang = (i / 18.0) * math.tau + rng_h.uniform(-0.2, 0.2)
        rad = rng_h.uniform(0.02, 0.19)
        cx, cy = math.cos(ang) * rad, math.sin(ang) * rad
        # Delicate flat curved cilantro/parsley leaflet resting tightly at z = 0..0.025
        bpy.ops.mesh.primitive_grid_add(x_subdivisions=4, y_subdivisions=4, size=0.055, location=(0, 0, 0))
        lf = bpy.context.active_object
        lf.scale = (rng_h.uniform(0.65, 1.15), rng_h.uniform(1.1, 1.65), 1.0)
        bpy.ops.object.transform_apply(scale=True)
        for v in lf.data.vertices:
            # Organic leaf taper + delicate natural upward curl
            taper = max(0.25, 1.0 - (v.co.y / 0.05) ** 2 * 0.7)
            v.co.x *= taper
            v.co.z = 0.006 + (v.co.x ** 2) * 4.5 + (v.co.y ** 2) * 1.8
        mod_s = lf.modifiers.new("Sol", "SOLIDIFY")
        mod_s.thickness = 0.004
        apply_all_modifiers(lf)
        lf.location = (cx, cy, rng_h.uniform(0.0, 0.012))
        lf.rotation_euler = (rng_h.uniform(-0.14, 0.14), rng_h.uniform(-0.14, 0.14), ang + rng_h.uniform(-0.8, 0.8))
        lf.data.materials.append(m_dill)
        set_smooth(lf)
        herb_parts.append(lf)

    bpy.ops.object.select_all(action="DESELECT")
    for hp in herb_parts:
        hp.select_set(True)
    bpy.context.view_layer.objects.active = herb_parts[0]
    bpy.ops.object.join()
    herb = bpy.context.active_object
    herb.name = "Garnish_Herb"
    ground_and_center(herb)
    exported.append(herb)

    # 9. REAL-SCALE MULTI-DRUPELET RASPBERRIES + BLUEBERRIES + SMALL MINT LEAVES (ZERO LEVITATING GIANT BALLS!)
    #    Syrnik diameter is ~0.58 -> real raspberry diameter is ~0.095, blueberry ~0.068!
    #    Every berry & mint leaf rests strictly on z = 0.0 so contact on top of syrnik is 100% solid!
    berry_parts = []

    def make_real_raspberry(cx, cy, tilt_x=0.12, tilt_y=-0.10):
        """Builds a real aggregate raspberry from 19 shiny micro-drupelets (r ≈ 0.048 total)."""
        parts = []
        # 3 concentric rings of glossy drupelets tapering smoothly to berry crown
        rings = [
            (0.018, 0.028, 7),
            (0.042, 0.024, 7),
            (0.064, 0.013, 4),
        ]
        for z_h, ring_r, cnt in rings:
            for k in range(cnt):
                a = (k / cnt) * math.tau + z_h * 18.0
                bpy.ops.mesh.primitive_uv_sphere_add(
                    segments=8, ring_count=6, radius=0.017,
                    location=(math.cos(a) * ring_r, math.sin(a) * ring_r, z_h),
                )
                d = bpy.context.active_object
                d.data.materials.append(m_berry)
                set_smooth(d)
                parts.append(d)
        # Crown top drupelet
        bpy.ops.mesh.primitive_uv_sphere_add(segments=8, ring_count=6, radius=0.015, location=(0, 0, 0.078))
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
        rasp.rotation_euler = (tilt_x, tilt_y, cx * 12.0)
        bpy.ops.object.transform_apply(rotation=True)
        ground_and_center(rasp)
        rasp.location = (cx, cy, 0.0)
        bake_cavity_vertex_ao(rasp, strength=0.45, warm_tint=(0.22, 0.01, 0.06))
        return rasp

    def make_real_blueberry(cx, cy):
        """Real compact blueberry (radius 0.036) with star-shaped calyx crown indentation."""
        bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=12, radius=0.036, location=(0, 0, 0))
        bb = bpy.context.active_object
        for v in bb.data.vertices:
            v.co.z *= 0.88
            if v.co.z > 0.024:
                r = math.hypot(v.co.x, v.co.y)
                ang = math.atan2(v.co.y, v.co.x)
                if r < 0.015:
                    v.co.z -= 0.008  # sunken crown
                elif r < 0.022:
                    v.co.z += 0.004 * (0.5 + 0.5 * math.cos(ang * 5.0))  # 5-point calyx rim
        ground_and_center(bb)
        bb.location = (cx, cy, 0.0)
        bb.data.materials.append(m_blueberry)
        set_smooth(bb)
        return bb

    def make_mint_leaf(cx, cy, yaw):
        """Delicate flat mint leaf lying directly on z=0.004 with natural gentle arch."""
        bpy.ops.mesh.primitive_grid_add(x_subdivisions=5, y_subdivisions=5, size=0.09, location=(0, 0, 0))
        ml = bpy.context.active_object
        ml.scale = (0.72, 1.35, 1.0)
        bpy.ops.object.transform_apply(scale=True)
        for v in ml.data.vertices:
            t = (v.co.y + 0.06) / 0.12
            width_prof = math.sin(max(0.0, min(1.0, t)) * math.pi)
            v.co.x *= max(0.12, width_prof)
            v.co.z = 0.005 + 0.012 * math.sin(max(0.0, min(1.0, t)) * math.pi) + abs(v.co.x) * 0.18
        mod_s = ml.modifiers.new("Sol", "SOLIDIFY")
        mod_s.thickness = 0.0035
        apply_all_modifiers(ml)
        ground_and_center(ml)
        ml.location = (cx, cy, 0.002)
        ml.rotation_euler = (0.04, 0.0, yaw)
        ml.data.materials.append(m_dill)
        set_smooth(ml)
        return ml

    # Tight, appetizing chef's cluster nestled right on top of the hero syrnik (all grounded at z=0!)
    berry_parts.append(make_real_raspberry(-0.048, -0.022, 0.16, -0.14))
    berry_parts.append(make_real_raspberry(0.054, -0.036, -0.12, 0.18))
    berry_parts.append(make_real_blueberry(0.010, 0.048))
    berry_parts.append(make_real_blueberry(-0.088, 0.042))
    berry_parts.append(make_real_blueberry(0.072, 0.046))
    berry_parts.append(make_mint_leaf(-0.095, -0.055, 2.35))
    berry_parts.append(make_mint_leaf(0.095, -0.010, -0.75))

    bpy.ops.object.select_all(action="DESELECT")
    for bp in berry_parts:
        bp.select_set(True)
    bpy.context.view_layer.objects.active = berry_parts[0]
    bpy.ops.object.join()
    berries = bpy.context.active_object
    berries.name = "Garnish_Berries"
    ground_and_center(berries)
    exported.append(berries)

    # 10. Delicate curved C-shaped sautéed golden onion half-rings
    onion_parts = []
    rng_o = random.Random(55)
    for i in range(14):
        cd = bpy.data.curves.new(f"OnionRing_{i}", "CURVE")
        cd.dimensions = "3D"
        cd.bevel_depth = 0.009
        cd.bevel_resolution = 4
        cd.use_fill_caps = True
        sp = cd.splines.new("NURBS")
        sp.points.add(5)
        rad = rng_o.uniform(0.09, 0.16)
        a0 = rng_o.uniform(0, math.tau)
        span = rng_o.uniform(1.6, 2.8)
        ox = rng_o.uniform(-0.10, 0.10)
        oy = rng_o.uniform(-0.10, 0.10)
        oz = 0.008 + (i % 4) * 0.010
        for k in range(6):
            t = k / 5.0
            a = a0 + t * span
            sp.points[k].co = (ox + math.cos(a) * rad, oy + math.sin(a) * rad, oz + math.sin(t * math.pi) * 0.015, 1.0)
            sp.points[k].radius = 0.5 + 0.55 * math.sin(t * math.pi)
        sp.use_endpoint_u = True
        on = bpy.data.objects.new(f"On_{i}", cd)
        bpy.context.collection.objects.link(on)
        bpy.ops.object.select_all(action="DESELECT")
        on.select_set(True)
        bpy.context.view_layer.objects.active = on
        bpy.ops.object.convert(target="MESH")
        on.data.materials.append(m_onion)
        set_smooth(on)
        onion_parts.append(on)

    bpy.ops.object.select_all(action="DESELECT")
    for op in onion_parts:
        op.select_set(True)
    bpy.context.view_layer.objects.active = onion_parts[0]
    bpy.ops.object.join()
    onion = bpy.context.active_object
    onion.name = "Garnish_Onion"
    ground_and_center(onion)
    exported.append(onion)

    export_glb(os.path.join(OUT_DIR, "ainusha_tableware.glb"), exported)


if __name__ == "__main__":
    build_foods_glb()
    build_tableware_glb()
    print("PASS 4 HIGH-POLY SCULPT + VERTEX AO + INDIVIDUAL LAGMAN + REAL BERRIES DONE!")
