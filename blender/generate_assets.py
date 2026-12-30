r"""
Sharyat 3D — Blender 5.3 Realistic Asset Generator (v2)
Generates realistic Maharashtra Bailgada Sharyat & Ghoda-Bail Sharyat 3D assets:
  - Detailed sculpted Khillar Bull & Marwari Horse (anatomical joints & harnesses)
  - Chhakda Cart with realistic articulated Sharyat Jockey (face, mustache, folded Pheta, kurta/dhoti)
  - Realistic Human Spectator Mandap (Shamiana tent with anatomically proportioned cheering crowd)
  - Realistic Trackside Village Crowd (standing men in kurta/pheta, women in Nauvari saree, flag waver)
  - Live Marathi Band Troupe (Dhol, Halgi, Tasha, Zanj cymbals, and Tutari curved horn player!)
  - Start Gate (Phata + Marigold Toran), Finish Arch (Kaman + Bhonga), Village Temple, Banyan, Palm, Floodlight, Fort Bastion

Coordinate convention:
  Blender: +X Left, -Y Forward, +Z Up (ground at Z=0)
  glTF / Three.js (export_yup=True): +X Left, +Z Forward, +Y Up (ground at Y=0)
"""

import os
import runpy
import sys
import math
import bpy
import bmesh
from mathutils import Vector, Euler

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_DIR = os.path.dirname(SCRIPT_DIR)
MODELS_DIR = os.path.join(PROJECT_DIR, "public", "models")
SCENES_DIR = os.path.join(SCRIPT_DIR, "scenes")

os.makedirs(MODELS_DIR, exist_ok=True)
os.makedirs(SCENES_DIR, exist_ok=True)


# ---------------------------------------------------------------------------
# Core Scene & Material Helpers (Blender 5.3 compatible)
# ---------------------------------------------------------------------------

def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, color, roughness=0.65, metallic=0.0, emission=None, emission_strength=0.0):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    mat = bpy.data.materials.new(name=name)
    if mat.node_tree is None:
        mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = (*color, 1.0)
        bsdf.inputs["Roughness"].default_value = roughness
        bsdf.inputs["Metallic"].default_value = metallic
        if emission is not None and emission_strength > 0.0:
            bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
            bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def make_shared_mat(tag, color, roughness=0.68, metallic=0.0):
    """Deduplicates identical-color materials across crowd humans so glTF batches cleanly (huge FPS boost!)."""
    key = f"{tag}_{int(color[0]*100)}_{int(color[1]*100)}_{int(color[2]*100)}"
    return make_mat(key, color, roughness=roughness, metallic=metallic)


def join_descendant_meshes(pivot_obj, mesh_name=None):
    """
    Merges all MESH descendants under pivot_obj into ONE optimized multi-material mesh
    parented cleanly to pivot_obj — cutting Three.js draw calls by 15x-40x while keeping
    exact pivot animation & smooth normals!
    """
    bpy.context.view_layer.update()
    meshes = []
    empties = []

    def collect(obj):
        for ch in list(obj.children):
            collect(ch)
            if ch.type == "MESH":
                meshes.append(ch)
            elif ch.type == "EMPTY":
                empties.append(ch)

    collect(pivot_obj)
    if not meshes:
        return None

    if len(meshes) > 1:
        bpy.ops.object.select_all(action="DESELECT")
        for m in meshes:
            m.select_set(True)
        bpy.context.view_layer.objects.active = meshes[0]
        bpy.ops.object.join()

    joined = meshes[0]
    if mesh_name:
        joined.name = mesh_name
    world_mat = joined.matrix_world.copy()
    joined.parent = pivot_obj
    joined.matrix_parent_inverse = pivot_obj.matrix_world.inverted()
    joined.matrix_world = world_mat

    # Remove empty intermediate wrappers that now have no children
    for emp in empties:
        if len(emp.children) == 0:
            bpy.data.objects.remove(emp, do_unlink=True)
    return joined


def set_smooth(obj, smooth=True):
    if obj.type == "MESH" and obj.data:
        for p in obj.data.polygons:
            p.use_smooth = smooth


def create_empty(name, location=(0, 0, 0), rotation=(0, 0, 0), parent=None):
    empty = bpy.data.objects.new(name, None)
    empty.empty_display_type = "PLAIN_AXES"
    empty.empty_display_size = 0.20
    bpy.context.scene.collection.objects.link(empty)
    if parent:
        empty.parent = parent
    empty.location = Vector(location)
    empty.rotation_euler = Euler(rotation, "XYZ")
    return empty


def add_mesh_object(name, bm, mat, location=(0, 0, 0), rotation=(0, 0, 0), scale=(1, 1, 1), parent=None, smooth=True):
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    if parent:
        obj.parent = parent
    obj.location = Vector(location)
    obj.rotation_euler = Euler(rotation, "XYZ")
    obj.scale = Vector(scale)
    if mat:
        obj.data.materials.append(mat)
    set_smooth(obj, smooth)
    return obj


def add_sphere(name, radius=0.5, segments=16, rings=10, mat=None, location=(0, 0, 0), rotation=(0, 0, 0), scale=(1, 1, 1), parent=None, smooth=True):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segments, v_segments=rings, radius=radius)
    return add_mesh_object(name, bm, mat, location, rotation, scale, parent, smooth)


def add_cylinder(name, r1=0.1, r2=0.1, depth=1.0, segments=12, mat=None, location=(0, 0, 0), rotation=(0, 0, 0), scale=(1, 1, 1), parent=None, smooth=True):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segments, radius1=r1, radius2=r2, depth=depth)
    return add_mesh_object(name, bm, mat, location, rotation, scale, parent, smooth)


def add_box(name, size=(1, 1, 1), bevel=0.0, mat=None, location=(0, 0, 0), rotation=(0, 0, 0), parent=None, smooth=False):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co.x *= size[0]
        v.co.y *= size[1]
        v.co.z *= size[2]
    if bevel > 0.0:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=2, affect="EDGES", clamp_overlap=True)
    return add_mesh_object(name, bm, mat, location, rotation, (1, 1, 1), parent, smooth)


def add_capsule_limb(name, p1, p2, r1, r2, mat, parent, segments=10):
    v1 = Vector(p1)
    v2 = Vector(p2)
    diff = v2 - v1
    length = diff.length
    if length < 1e-5:
        return None
    mid = (v1 + v2) * 0.5
    z_axis = Vector((0, 0, 1))
    quat = z_axis.rotation_difference(diff.normalized())
    return add_cylinder(
        name, r1=r1, r2=r2, depth=length, segments=segments,
        mat=mat, location=mid, rotation=quat.to_euler(), parent=parent, smooth=True
    )


def add_curved_tube(name, points, radii, mat, parent, segments=10):
    bm = bmesh.new()
    rings = []
    n = len(points)
    for i, pt in enumerate(points):
        p = Vector(pt)
        if i == 0:
            tangent = (Vector(points[1]) - p).normalized()
        elif i == n - 1:
            tangent = (p - Vector(points[i - 1])).normalized()
        else:
            tangent = (Vector(points[i + 1]) - Vector(points[i - 1])).normalized()

        # Transport the previous ring along the curve. Re-selecting a world
        # axis at each sample used to twist horns and ears through themselves.
        if i == 0:
            side = tangent.orthogonal().normalized()
        side = (side - tangent * side.dot(tangent)).normalized()
        if side.length < 0.001:
            side = tangent.orthogonal().normalized()
        up = side.cross(tangent).normalized()
        rad = radii[i]

        ring = []
        for s in range(segments):
            ang = (2.0 * math.pi * s) / segments
            offset = (side * math.cos(ang) + up * math.sin(ang)) * rad
            ring.append(bm.verts.new(p + offset))
        rings.append(ring)

    for i in range(n - 1):
        rA = rings[i]
        rB = rings[i + 1]
        for s in range(segments):
            sn = (s + 1) % segments
            bm.faces.new((rA[s], rA[sn], rB[sn], rB[s]))

    if radii[0] > 0.002:
        bm.faces.new(list(reversed(rings[0])))
    if radii[-1] > 0.002:
        bm.faces.new(rings[-1])

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    return add_mesh_object(name, bm, mat, parent=parent, smooth=True)


def bake_contact_shading():
    """Store local ambient occlusion in the mesh instead of a fullscreen pass."""
    from mathutils.bvhtree import BVHTree
    bpy.context.view_layer.update()
    records, points, faces = [], [], []
    for obj in bpy.context.scene.objects:
        if obj.type != "MESH":
            continue
        mesh = obj.data
        matrix = obj.matrix_world
        normal = matrix.to_3x3().inverted().transposed()
        offset = len(points)
        points.extend(matrix @ v.co for v in mesh.vertices)
        faces.extend([offset+i for i in p.vertices] for p in mesh.polygons)
        records.append((mesh,normal,offset))
    tree = BVHTree.FromPolygons(points,faces)
    directions = []
    for i in range(24):
        t = i*2.39996
        z = (i+.5)/12-1
        r = math.sqrt(1-z*z)
        directions.append(Vector((r*math.cos(t),r*math.sin(t),z)))
    for mesh,normal,offset in records:
        # Avoid invalidating Blender's normal cache once per vertex.
        values = []
        for v in mesh.vertices:
            n = (normal @ v.normal).normalized()
            p = points[offset+v.index]+n*.0013
            blocked, total = 0, .001
            for direction in directions:
                weight = direction.dot(n)
                if weight <= .055:
                    continue
                total += weight
                distance = tree.ray_cast(p,direction,.25)[3]
                if distance is not None:
                    blocked += weight*(1-distance/.25)**2
            ao = 1-.66*blocked/total
            values.extend((ao,ao,ao,1))
        colors = mesh.color_attributes.new(name="Contact",type='BYTE_COLOR',domain='POINT')
        colors.data.foreach_set("color",values)
        mesh.color_attributes.active_color = colors


def export_asset(asset_name):
    if asset_name in ('khillar_bull','marwari_horse','chhakda_cart','trackside_crowd',
                      'spectator_mandap','marathi_band','farmer'):
        bake_contact_shading()
    blend_path = os.path.join(SCENES_DIR, f"{asset_name}.blend")
    glb_path = os.path.join(MODELS_DIR, f"{asset_name}.glb")
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=blend_path)
    bpy.ops.export_scene.gltf(
        filepath=glb_path,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_materials="EXPORT",
        export_normals=True,
        export_vertex_color='ACTIVE',
    )
    if asset_name in ('khillar_bull','marwari_horse','chhakda_cart'):
        # Rivals use the same rig with a smaller surface mesh. The saved
        # Blender source and player's close-up model retain every detail.
        for obj in bpy.context.scene.objects:
            if obj.type != 'MESH' or len(obj.data.polygons) < 300:
                continue
            modifier = obj.modifiers.new('Race distance', 'DECIMATE')
            modifier.ratio = .34 if asset_name == 'chhakda_cart' else .47
            modifier.use_collapse_triangulate = True
        bpy.ops.export_scene.gltf(
            filepath=os.path.join(MODELS_DIR,asset_name+'_rival.glb'),
            export_format="GLB",export_yup=True,export_apply=True,
            export_materials="EXPORT",export_normals=True,export_vertex_color='ACTIVE',
        )
    size_kb = os.path.getsize(glb_path) / 1024.0
    print(f"[OK] Exported {asset_name}.glb ({size_kb:.1f} KB) + {asset_name}.blend")


# ---------------------------------------------------------------------------
# REALISTIC ANATOMICAL HUMAN BUILDER (Used by Jockey, Crowd, Mandap & Band!)
# ---------------------------------------------------------------------------

people = runpy.run_path(os.path.join(SCRIPT_DIR, 'people.py'))


def build_realistic_human(
    prefix,
    parent,
    location=(0, 0, 0),
    rotation=(0, 0, 0),
    height_scale=1.0,
    gender="male",        # "male" | "female"
    pose="cheer",         # "cheer" | "stand" | "flag" | "seated_cheer" | "jockey" | "drum_dhol" | "drum_halgi" | "tutari"
    headwear="pheta",     # "pheta" | "topi" | "none" | "bun_gajra"
    skin_tone=(0.54, 0.34, 0.22),
    shirt_color=(0.94, 0.92, 0.87),
    lower_color=(0.92, 0.90, 0.84),
    accent_color=(0.96, 0.42, 0.04),
    vest_color=None,
    mustache=True,
    detail_level=1,       # 1 = crowd optimized, 2 = hero close-up (jockey / band)
):
    """
    Constructs an anatomically proportioned Indian villager / jockey / musician (~1.72m tall)
    facing -Y in Blender (+Z in Three.js), feet resting at local Z=0.
    """
    hroot = create_empty(f"{prefix}_Root", location=location, rotation=rotation, parent=parent)
    hroot.scale = Vector((height_scale, height_scale, height_scale))

    seg = 12 if detail_level >= 2 else 8
    rng = 8 if detail_level >= 2 else 6

    is_hero_jockey = pose in ("jockey", "walk")
    m_skin = make_shared_mat("H_Skin", tuple(c*f for c,f in zip(skin_tone,(.75,.58,.51))), roughness=0.56)
    m_shirt = make_shared_mat("H_Shirt", shirt_color, roughness=0.76)
    m_lower = make_shared_mat("H_Lower", lower_color, roughness=0.78)
    m_accent = make_mat("Jockey_Accent", accent_color, roughness=0.55) if is_hero_jockey else make_shared_mat("H_Acc", accent_color, roughness=0.58)
    m_vest = (make_mat("Jockey_Vest", vest_color, roughness=0.70) if is_hero_jockey else make_shared_mat("H_Vest", vest_color, roughness=0.72)) if vest_color else None
    m_hair = make_mat("Human_HairDark", (0.018, 0.01, 0.006), roughness=0.78)
    m_eye = make_mat("Human_EyeDark", (0.03, 0.02, 0.02), roughness=0.12)
    m_shoe = make_mat("Human_Chappal", (0.28, 0.16, 0.09), roughness=0.74)
    m_white = make_mat("Human_WhitePure", (0.96, 0.95, 0.92), roughness=0.74)

    is_female = gender == "female"
    seated = pose == "seated_cheer"
    is_jockey = pose == "jockey"

    # Base hip height & torso lean
    hip_z = 0.52 if seated else (0.80 if is_jockey else 0.88)
    lean_y = -0.14 if is_jockey else (-0.04 if pose in ("drum_dhol", "drum_halgi") else 0.0)
    shoulder_z = hip_z + (0.48 if is_jockey else 0.52)
    shoulder_w = 0.18 if is_female else 0.215

    # 1. LEGS & FOOTWEAR
    if seated:
        for side, sgn in (("L", 1), ("R", -1)):
            hip_pt = (sgn * 0.10, 0.04, hip_z)
            knee_pt = (sgn * 0.12, -0.34, hip_z - 0.04)
            ankle_pt = (sgn * 0.11, -0.36, 0.07)
            add_capsule_limb(f"{prefix}_Thigh_{side}", hip_pt, knee_pt, 0.082, 0.064, m_lower, hroot, seg)
            add_curved_tube(f"{prefix}_Calf_{side}", [knee_pt,Vector(knee_pt).lerp(Vector(ankle_pt),.16),
                Vector(knee_pt).lerp(Vector(ankle_pt),.38), Vector(knee_pt).lerp(Vector(ankle_pt),.75),
                Vector(knee_pt).lerp(Vector(ankle_pt),.82),ankle_pt],[.070,.066,.072,.048,.056,.043],m_lower,hroot,seg)
            add_box(f"{prefix}_Foot_{side}", (0.085, 0.21, 0.055), bevel=0.015, mat=m_shoe,
                    location=(sgn * 0.11, -0.43, 0.03), parent=hroot, smooth=True)
    elif is_female:
        # Authentic draped Nauvari Saree lower skirt + graceful stance + feet
        add_cylinder(f"{prefix}_SareeSkirt", r1=0.22, r2=0.145, depth=0.84, segments=seg, mat=m_lower,
                     location=(0, 0.0, 0.45), scale=(1.05, 0.82, 1.0), parent=hroot)
        add_cylinder(f"{prefix}_SareeBorder", r1=0.228, r2=0.215, depth=0.11, segments=seg, mat=m_accent,
                     location=(0, 0.0, 0.085), scale=(1.05, 0.82, 1.0), parent=hroot)
        for side, sgn in (("L", 1), ("R", -1)):
            add_box(f"{prefix}_Foot_{side}", (0.075, 0.19, 0.045), bevel=0.012, mat=m_shoe,
                    location=(sgn * 0.09, -0.05, 0.025), parent=hroot, smooth=True)
    else:
        for side, sgn in (("L", 1), ("R", -1)):
            if is_jockey:
                # Wide athletic crouch bracing against the speeding Chhakda!
                hip_pt = (sgn * 0.12, 0.06, hip_z)
                knee_pt = (sgn * 0.20, -0.10, 0.44)
                ankle_pt = (sgn * 0.23, 0.05, 0.07)
            else:
                stride = 0 if pose == "walk" else (0.05 if side == "L" else -0.04)
                hip_pt = (sgn * 0.105, 0.0, hip_z)
                knee_pt = (sgn * 0.115, stride - 0.02, 0.46)
                ankle_pt = (sgn * 0.115, stride, 0.065)
            add_curved_tube(f"{prefix}_Thigh_{side}", [Vector(hip_pt)+Vector((0,0,.036)), Vector(hip_pt).lerp(Vector(knee_pt), .33),
                Vector(hip_pt).lerp(Vector(knee_pt), .68), Vector(hip_pt).lerp(Vector(knee_pt), .79),knee_pt],
                [.085,.101,.082,.087,.071],m_lower,hroot,seg)
            add_sphere(f"{prefix}_Knee_{side}", radius=0.062, segments=seg, rings=rng, mat=m_lower,
                       location=knee_pt, parent=hroot)
            add_capsule_limb(f"{prefix}_Calf_{side}", knee_pt, ankle_pt, 0.060, 0.044, m_lower, hroot, seg)
            add_sphere(f"{prefix}_Foot_{side}", radius=1,segments=seg,rings=rng,mat=m_shoe,
                       scale=(.057,.132,.044),location=(ankle_pt[0], ankle_pt[1]-.061,.043),parent=hroot)
            add_sphere(f"{prefix}_Heel_{side}", radius=1,segments=seg,rings=rng,mat=m_shoe,
                       scale=(.05,.072,.051),location=(ankle_pt[0], ankle_pt[1],.058),parent=hroot)

    head_c = (0, lean_y - 0.03, shoulder_z + 0.185)
    add_capsule_limb(f"{prefix}_Neck",(0,lean_y,shoulder_z+.008),
                     (0,lean_y-.013,shoulder_z+.146),.068,.056,m_skin,hroot,seg)
    people['make_face'](globals(),locals())

    # 4. ARTICULATED ARMS (Upper Arm -> Elbow -> Forearm -> Hand) by Pose!
    sL = (shoulder_w, lean_y, shoulder_z - 0.02)
    sR = (-shoulder_w, lean_y, shoulder_z - 0.02)

    if pose == "jockey":
        eL, hL = (0.24, -0.32, shoulder_z - 0.14), (0.17, -0.58, shoulder_z - 0.08)
        eR, hR = (-0.28, -0.26, shoulder_z - 0.02), (-0.30, -0.44, shoulder_z + 0.24)
    elif pose == "walk":
        eL, hL = (0.262, 0.014, shoulder_z - 0.30), (0.268, -0.145, shoulder_z - 0.525)
        eR, hR = (-0.262, 0.014, shoulder_z - 0.30), (-0.268, -0.145, shoulder_z - 0.525)
    elif pose in ("cheer", "seated_cheer"):
        eL, hL = (shoulder_w + 0.10, -0.06, shoulder_z + 0.14), (shoulder_w + 0.04, -0.14, shoulder_z + 0.42)
        eR, hR = (-(shoulder_w + 0.10), -0.06, shoulder_z + 0.12), (-(shoulder_w + 0.05), -0.12, shoulder_z + 0.39)
    elif pose == "flag":
        eL, hL = (shoulder_w + 0.06, -0.04, shoulder_z - 0.22), (shoulder_w + 0.02, -0.10, shoulder_z - 0.42)
        eR, hR = (-(shoulder_w + 0.12), -0.10, shoulder_z + 0.15), (-(shoulder_w + 0.10), -0.22, shoulder_z + 0.44)
    elif pose == "drum_dhol":
        eL, hL = (shoulder_w + 0.12, -0.12, shoulder_z - 0.18), (0.28, -0.34, shoulder_z - 0.20)
        eR, hR = (-(shoulder_w + 0.12), -0.12, shoulder_z - 0.18), (-0.28, -0.34, shoulder_z - 0.20)
    elif pose == "drum_halgi":
        eL, hL = (shoulder_w + 0.06, -0.18, shoulder_z - 0.14), (0.14, -0.38, shoulder_z - 0.10)
        eR, hR = (-(shoulder_w + 0.10), -0.14, shoulder_z - 0.10), (-0.08, -0.38, shoulder_z - 0.06)
    elif pose == "tutari":
        eL, hL = (shoulder_w + 0.04, -0.16, shoulder_z - 0.02), (0.06, -0.26, shoulder_z + 0.12)
        eR, hR = (-(shoulder_w + 0.06), -0.20, shoulder_z + 0.08), (-0.06, -0.36, shoulder_z + 0.22)
    else:  # "stand"
        eL, hL = (shoulder_w + 0.05, -0.02, shoulder_z - 0.25), (shoulder_w + 0.02, -0.08, shoulder_z - 0.48)
        eR, hR = (-(shoulder_w + 0.05), -0.02, shoulder_z - 0.25), (-(shoulder_w + 0.02), -0.08, shoulder_z - 0.48)

    people['make_body'](globals(),locals())
    if is_jockey:
        hL = Vector(hL) + Vector((-.021, -.035, .01))
        hR = Vector(hR) + Vector((.019, -.021, .023))
    hL = tuple(Vector(hL)*height_scale)
    hR = tuple(Vector(hR)*height_scale)

    return hroot, {"handL": hL, "handR": hR, "headCenter": head_c, "shoulderZ": shoulder_z}


# ---------------------------------------------------------------------------
# 1. REALISTIC KHILLAR BULL (बैल — Upgraded Anatomy & Harness)
# ---------------------------------------------------------------------------

build_animal = runpy.run_path(os.path.join(SCRIPT_DIR, 'racing_team.py'))['build_animal']


def build_khillar_bull():
    build_animal(globals(), False)


def build_marwari_horse():
    build_animal(globals(), True)


def build_farmer():
    """The same rider on foot. Pivot each rigid section at its actual joint."""
    clear_scene()
    base = create_empty("Farmer")
    human, info = build_realistic_human("Walker", parent=base, pose="walk", detail_level=2,
        skin_tone=(.54,.33,.20), vest_color=(.86,.14,.10), accent_color=(.98,.42,.04))
    parts = list(human.children)
    torso = create_empty("Walk_Torso", (0,0,.88), parent=human)
    def attach(obj, parent):
        bpy.context.view_layer.update()
        transform = obj.matrix_world.copy()
        obj.parent = parent
        obj.matrix_world = transform
    for side, sign in (("L",1),("R",-1)):
        hip = create_empty("Walk_Hip_"+side, (sign*.105,0,.88), parent=human)
        knee = create_empty("Walk_Knee_"+side, (sign*.01,-.02,-.42), parent=hip)
        foot = create_empty("Walk_Ankle_"+side, (0,.02,-.395), parent=knee)
        arm = create_empty("Walk_Shoulder_"+side, (sign*.215,0,.5), parent=torso)
        for obj in parts:
            if obj.name.endswith("_"+side):
                part = obj.name.split("_")[1]
                attach(obj, {"Arm":arm, "Thigh":hip, "Knee":knee, "Calf":knee,
                             "Foot":foot, "Heel":foot}[part])
        create_empty("Walk_Palm_"+side, Vector(info["hand"+side])-Vector((sign*.215,0,1.38)), parent=arm)
    for obj in parts:
        if obj.parent == human:
            attach(obj, torso)
    export_asset("farmer")


def build_chhakda_cart():
    clear_scene()
    root = create_empty("ChhakdaCartRoot")

    m_wood = make_mat("Cart_TeakWood", (0.40, 0.21, 0.09), roughness=0.66)
    m_wood_lt = make_mat("Cart_LightWood", (0.60, 0.38, 0.18), roughness=0.64)
    m_iron = make_mat("Cart_Iron", (0.16, 0.16, 0.18), roughness=0.35, metallic=0.82)
    m_red = make_mat("Cart_Crimson", (0.84, 0.11, 0.09), roughness=0.45)
    m_saffron = make_mat("Cart_Saffron", (0.98, 0.44, 0.04), roughness=0.46)
    m_gold = make_mat("Cart_Gold", (0.95, 0.74, 0.16), roughness=0.25, metallic=0.85)
    m_rope = make_mat("Cart_Rope", (0.72, 0.58, 0.36), roughness=0.85)
    m_bamboo = make_mat("Cart_Chhabuk", (0.65, 0.50, 0.24), roughness=0.72)

    wheel_r = 0.58
    axle_z = wheel_r

    for side, sgn in (("L", 1), ("R", -1)):
        wpiv = create_empty(f"Wheel_{side}", (sgn * 0.86, 0.0, axle_z), parent=root)
        n_seg = 24
        for is_iron, r_in, r_out, half_w, mat in [
            (True, wheel_r - 0.032, wheel_r, 0.036, m_iron),
            (False, wheel_r - 0.085, wheel_r - 0.032, 0.032, m_red),
        ]:
            bm_r = bmesh.new()
            rings = []
            for i in range(n_seg):
                ang = (2.0 * math.pi * i) / n_seg
                ca, sa = math.cos(ang), math.sin(ang)
                v0 = bm_r.verts.new((-half_w, ca * r_out, sa * r_out))
                v1 = bm_r.verts.new((+half_w, ca * r_out, sa * r_out))
                v2 = bm_r.verts.new((+half_w, ca * r_in, sa * r_in))
                v3 = bm_r.verts.new((-half_w, ca * r_in, sa * r_in))
                rings.append((v0, v1, v2, v3))
            for i in range(n_seg):
                a = rings[i]
                b = rings[(i + 1) % n_seg]
                for k in range(4):
                    kn = (k + 1) % 4
                    bm_r.faces.new((a[k], a[kn], b[kn], b[k]))
            bmesh.ops.recalc_face_normals(bm_r, faces=bm_r.faces[:])
            add_mesh_object(f"WheelRim_{side}_{'Iron' if is_iron else 'Wood'}", bm_r, mat, parent=wpiv, smooth=True)

        add_cylinder(f"WheelHub_{side}", r1=0.095, r2=0.095, depth=0.16, segments=14, mat=m_gold,
                     rotation=(0, math.radians(90), 0), parent=wpiv)
        for s in range(12):
            ang = (2.0 * math.pi * s) / 12
            p2 = (0, math.cos(ang) * (wheel_r - 0.06), math.sin(ang) * (wheel_r - 0.06))
            add_capsule_limb(f"Spoke_{side}_{s}", (0, 0, 0), p2, 0.018, 0.015, m_wood_lt, wpiv, segments=6)

    body = create_empty("Cart_Body", (0, 0, 0), parent=root)
    add_cylinder("Axle", r1=0.038, r2=0.038, depth=1.82, segments=12, mat=m_iron,
                 location=(0, 0, axle_z), rotation=(0, math.radians(90), 0), parent=body)

    add_box("Deck_Floor", (1.36, 1.38, 0.07), bevel=0.01, mat=m_wood, location=(0, 0.06, 0.68), parent=body)
    add_box("Deck_TrimFront", (1.42, 0.09, 0.12), bevel=0.01, mat=m_saffron, location=(0, -0.62, 0.72), parent=body)
    add_box("Deck_TrimBack", (1.42, 0.09, 0.12), bevel=0.01, mat=m_red, location=(0, 0.74, 0.72), parent=body)

    for sgn in (1, -1):
        add_box(f"SideRail_Low_{sgn}", (0.07, 1.44, 0.10), bevel=0.01, mat=m_red,
                location=(sgn * 0.68, 0.06, 0.75), parent=body)
        add_box(f"SideRail_Top_{sgn}", (0.06, 1.46, 0.07), bevel=0.01, mat=m_saffron,
                location=(sgn * 0.70, 0.06, 1.06), parent=body)
        for py in (-0.56, -0.14, 0.28, 0.68):
            add_cylinder(f"Post_{sgn}_{py:.2f}", r1=0.025, r2=0.025, depth=0.34, segments=8, mat=m_gold,
                         location=(sgn * 0.69, py, 0.90), parent=body)

    add_capsule_limb("FrontGrip_L", (0.58, -0.56, 0.76), (0.42, -0.64, 1.18), 0.024, 0.022, m_iron, body)
    add_capsule_limb("FrontGrip_R", (-0.58, -0.56, 0.76), (-0.42, -0.64, 1.18), 0.024, 0.022, m_iron, body)
    add_capsule_limb("FrontGrip_Top", (0.42, -0.64, 1.18), (-0.42, -0.64, 1.18), 0.024, 0.024, m_saffron, body)

    yoke_y = -2.56
    yoke_z = 1.38
    add_capsule_limb("DrawPole_Main", (0, 0.15, 0.64), (0, yoke_y, yoke_z), 0.048, 0.036, m_wood, body, segments=10)
    add_capsule_limb("VBrace_L", (0.58, -0.56, 0.70), (0.04, -1.65, 1.08), 0.030, 0.026, m_wood_lt, body, segments=8)
    add_capsule_limb("VBrace_R", (-0.58, -0.56, 0.70), (-0.04, -1.65, 1.08), 0.030, 0.026, m_wood_lt, body, segments=8)

    add_cylinder("Yoke_Ju", r1=0.052, r2=0.052, depth=1.96, segments=12, mat=m_wood_lt,
                 location=(0, yoke_y, yoke_z), rotation=(0, math.radians(90), 0), parent=body)
    for px in (-0.98, 0.98):
        add_sphere(f"YokeCap_{px:.1f}", radius=0.062, segments=10, rings=8, mat=m_gold,
                   location=(px, yoke_y, yoke_z), parent=body)
    for px in (-0.82, -0.34, 0.34, 0.82):
        add_capsule_limb(f"Shivla_{px:.2f}", (px, yoke_y, yoke_z + 0.04), (px, yoke_y, yoke_z - 0.34),
                         0.018, 0.014, m_red, body, segments=8)

    add_capsule_limb("Flag_Staff", (0.62, 0.70, 0.72), (0.66, 0.82, 2.25), 0.022, 0.015, m_wood_lt, body, segments=8)
    bm_f = bmesh.new()
    v0 = bm_f.verts.new((0.66, 0.82, 2.22))
    v1 = bm_f.verts.new((0.66, 0.82, 1.72))
    v2 = bm_f.verts.new((0.66, 1.56, 2.02))
    v3 = bm_f.verts.new((0.66, 1.38, 1.94))
    bm_f.faces.new((v0, v1, v3, v2))
    add_mesh_object("Cart_BhagwaFlag", bm_f, m_saffron, parent=body, smooth=False)

    # REALISTIC ANATOMICAL SHARYAT JOCKEY (with sculpted face, mustache, folded Pheta, Nehru Bandi, reins & switch!)
    jpiv = create_empty("Jockey_Pivot", (0, 0.08, 0.72), parent=root)
    _, jinfo = build_realistic_human(
        "Jockey",
        parent=jpiv,
        location=(0, 0, 0),
        height_scale=1.02,
        gender="male",
        pose="jockey",
        headwear="pheta",
        skin_tone=(0.54, 0.33, 0.20),
        shirt_color=(0.96, 0.95, 0.91),
        lower_color=(0.94, 0.92, 0.88),
        accent_color=(0.98, 0.42, 0.04),  # Tintable team Pheta & Sash via Jockey_Accent!
        vest_color=(0.86, 0.14, 0.10),    # Festive crimson Nehru Bandi jacket!
        mustache=True,
        detail_level=2,
    )
    # Taut leather reins (Kasra) from jockey's left hand to both animals + raised urging switch in right hand!
    hL = jinfo["handL"]
    hR = jinfo["handR"]
    # The game updates the reins every frame to follow the jockey and bits.
    add_capsule_limb("Jockey_Switch", hR, (hR[0] - 0.16, hR[1] - 0.42, hR[2] + 0.42), 0.012, 0.005, m_bamboo, jpiv, segments=6)

    join_descendant_meshes(body, "Cart_BodyMesh")
    join_descendant_meshes(jpiv, "Cart_JockeyMesh")
    create_empty("Rein_Grip", location=hL, parent=jpiv)
    join_descendant_meshes(bpy.data.objects["Wheel_L"], "Cart_WheelLMesh")
    join_descendant_meshes(bpy.data.objects["Wheel_R"], "Cart_WheelRMesh")

    export_asset("chhakda_cart")


# ---------------------------------------------------------------------------
# 4. START GATE (PHATA & MARIGOLD TORAN ARCH)
# ---------------------------------------------------------------------------

def build_start_gate():
    clear_scene()
    root = create_empty("StartGateRoot")

    m_pillar = make_mat("Gate_White", (0.94, 0.91, 0.85), roughness=0.65)
    m_saffron = make_mat("Gate_Saffron", (0.96, 0.40, 0.04), roughness=0.50)
    m_crimson = make_mat("Gate_Crimson", (0.82, 0.10, 0.10), roughness=0.50)
    m_marigold = make_mat("Gate_Marigold", (1.00, 0.68, 0.05), roughness=0.55)
    m_leaf = make_mat("Gate_MangoLeaf", (0.12, 0.44, 0.12), roughness=0.65)
    m_wood = make_mat("Gate_Wood", (0.38, 0.22, 0.10), roughness=0.75)
    m_gold = make_mat("Gate_Gold", (0.94, 0.72, 0.18), roughness=0.25, metallic=0.84)

    half_w = 8.8
    h = 6.2

    for sgn in (1, -1):
        px = sgn * half_w
        add_box(f"Base_{sgn}", (1.3, 1.3, 0.8), bevel=0.05, mat=m_crimson, location=(px, 0, 0.4), parent=root)
        add_box(f"Pillar_{sgn}", (0.85, 0.85, h), bevel=0.04, mat=m_pillar, location=(px, 0, h * 0.5), parent=root)
        for bz in (1.6, 3.2, 4.8):
            add_box(f"Band_{sgn}_{bz}", (0.95, 0.95, 0.32), bevel=0.02, mat=m_saffron, location=(px, 0, bz), parent=root)
        add_sphere(f"Kalash_{sgn}", radius=0.42, segments=14, rings=10, mat=m_gold, location=(px, 0, h + 0.35), parent=root)
        add_cylinder(f"FlagPole_{sgn}", r1=0.05, r2=0.04, depth=2.6, segments=8, mat=m_gold, location=(px, 0, h + 1.6), parent=root)
        bm_f = bmesh.new()
        bm_f.faces.new((
            bm_f.verts.new((px, 0, h + 2.85)),
            bm_f.verts.new((px, 0, h + 1.85)),
            bm_f.verts.new((px + sgn * 1.8, 0.25, h + 2.35)),
        ))
        add_mesh_object(f"StartFlag_{sgn}", bm_f, m_saffron, parent=root, smooth=False)

    add_box("TopBeam_Main", (half_w * 2 + 1.4, 0.72, 1.05), bevel=0.05, mat=m_saffron, location=(0, 0, h - 0.1), parent=root)
    add_box("TopBeam_Border", (half_w * 2 + 1.6, 0.80, 0.24), bevel=0.02, mat=m_crimson, location=(0, 0, h + 0.45), parent=root)
    add_box("Center_Crest", (3.6, 0.88, 1.45), bevel=0.06, mat=m_crimson, location=(0, 0, h + 0.25), parent=root)
    add_sphere("Center_GoldEmblem", radius=0.45, segments=14, rings=10, mat=m_gold, location=(0, -0.45, h + 0.25), scale=(1.0, 0.3, 1.0), parent=root)

    n_swags = 4
    swag_w = (half_w * 2 - 1.0) / n_swags
    for sw in range(n_swags):
        x0 = -(half_w - 0.5) + sw * swag_w
        for k in range(11):
            t = k / 10.0
            gx = x0 + t * swag_w
            sag = math.sin(t * math.pi) * 0.85
            gz = (h - 0.65) - sag
            mat_g = m_marigold if k % 3 != 0 else (m_saffron if k % 2 == 0 else m_leaf)
            add_sphere(f"Toran_{sw}_{k}", radius=0.16, segments=8, rings=6, mat=mat_g, location=(gx, -0.36, gz), parent=root)

    for sgn in (1, -1):
        add_box(f"PhataRail_{sgn}", (0.18, 4.2, 0.95), bevel=0.02, mat=m_wood, location=(sgn * (half_w - 0.7), 1.8, 0.48), parent=root)

    join_descendant_meshes(root, "StartGate_Mesh")
    export_asset("start_gate")


# ---------------------------------------------------------------------------
# 5. FINISH ARCH (FESTIVAL KAMAN WITH BHONGA LOUDSPEAKERS)
# ---------------------------------------------------------------------------

def build_finish_arch():
    clear_scene()
    root = create_empty("FinishArchRoot")

    m_crimson = make_mat("Fin_Crimson", (0.84, 0.09, 0.12), roughness=0.45)
    m_gold = make_mat("Fin_Gold", (0.96, 0.74, 0.16), roughness=0.22, metallic=0.86)
    m_saffron = make_mat("Fin_Saffron", (0.98, 0.42, 0.04), roughness=0.48)
    m_white = make_mat("Fin_White", (0.96, 0.95, 0.92), roughness=0.55)
    m_dark = make_mat("Fin_Dark", (0.14, 0.14, 0.16), roughness=0.45)
    m_metal = make_mat("Fin_Metal", (0.76, 0.78, 0.82), roughness=0.30, metallic=0.78)

    half_w = 8.9
    h = 7.2

    for sgn in (1, -1):
        px = sgn * half_w
        add_box(f"FinBase_{sgn}", (1.6, 1.6, 1.0), bevel=0.06, mat=m_gold, location=(px, 0, 0.5), parent=root)
        add_cylinder(f"FinTower_{sgn}", r1=0.62, r2=0.50, depth=h, segments=12, mat=m_crimson, location=(px, 0, h * 0.5), parent=root)
        add_sphere(f"FinDome_{sgn}", radius=0.68, segments=14, rings=10, mat=m_gold, location=(px, 0, h + 0.25), parent=root)
        for az in (5.0, 5.8):
            add_cylinder(f"Bhonga_{sgn}_{az}", r1=0.08, r2=0.34, depth=0.62, segments=12, mat=m_metal,
                         location=(px - sgn * 0.62, -0.35, az),
                         rotation=(math.radians(78), 0, sgn * math.radians(24)), parent=root)

    n_arch = 16
    for i in range(n_arch):
        t0 = i / n_arch
        t1 = (i + 1) / n_arch
        tm = 0.5 * (t0 + t1)
        x = -half_w + tm * (half_w * 2)
        arch_lift = math.sin(tm * math.pi) * 1.85
        z = (h - 0.6) + arch_lift
        mat_tile = m_white if i % 2 == 0 else m_dark
        add_box(f"FinishCheck_{i}", ((half_w * 2) / n_arch + 0.04, 0.85, 0.78), bevel=0.02,
                mat=mat_tile, location=(x, 0, z), parent=root)
        add_box(f"FinishCrown_{i}", ((half_w * 2) / n_arch + 0.04, 0.92, 0.36), bevel=0.02,
                mat=m_saffron if i % 2 == 0 else m_gold, location=(x, 0, z + 0.56), parent=root)

    add_sphere("Center_SpireBase", radius=0.65, segments=14, rings=10, mat=m_gold, location=(0, 0, h + 2.2), parent=root)
    add_cylinder("Center_SpireTop", r1=0.22, r2=0.03, depth=1.6, segments=10, mat=m_gold, location=(0, 0, h + 3.2), parent=root)

    join_descendant_meshes(root, "FinishArch_Mesh")
    export_asset("finish_arch")


# ---------------------------------------------------------------------------
# 6. SPECTATOR MANDAP WITH REALISTIC HUMAN CROWD (SHAMIANA PAVILION)
# ---------------------------------------------------------------------------

def build_spectator_mandap():
    clear_scene()
    root = create_empty("SpectatorMandapRoot")

    m_pole = make_mat("Tent_Bamboo", (0.76, 0.64, 0.42), roughness=0.72)
    m_red = make_mat("Tent_Red", (0.86, 0.14, 0.12), roughness=0.68)
    m_saffron = make_mat("Tent_Saffron", (0.98, 0.48, 0.06), roughness=0.68)
    m_cream = make_mat("Tent_Cream", (0.95, 0.90, 0.78), roughness=0.72)
    m_bench = make_mat("Tent_Wood", (0.45, 0.28, 0.14), roughness=0.78)

    width = 12.0
    depth = 4.6
    h_front = 3.85
    h_back = 3.35

    for ix in (-5.6, -1.85, 1.85, 5.6):
        add_cylinder(f"PoleF_{ix:.1f}", r1=0.07, r2=0.06, depth=h_front, segments=8, mat=m_pole,
                     location=(ix, -depth * 0.45, h_front * 0.5), parent=root)
        add_cylinder(f"PoleB_{ix:.1f}", r1=0.07, r2=0.06, depth=h_back, segments=8, mat=m_pole,
                     location=(ix, depth * 0.45, h_back * 0.5), parent=root)

    n_stripes = 10
    sw = width / n_stripes
    stripe_mats = [m_red, m_cream, m_saffron, m_cream]
    for i in range(n_stripes):
        sx = -width * 0.5 + (i + 0.5) * sw
        smat = stripe_mats[i % len(stripe_mats)]
        add_box(f"RoofStripe_{i}", (sw + 0.02, depth + 0.5, 0.10), mat=smat,
                location=(sx, 0, 3.66), rotation=(math.radians(-6), 0, 0), parent=root)
        add_box(f"Valance_{i}", (sw - 0.04, 0.06, 0.48), mat=m_saffron if i % 2 == 0 else m_red,
                location=(sx, -depth * 0.5 - 0.12, h_front - 0.22), parent=root)

    add_box("BackDrape", (width, 0.08, h_back - 0.3), mat=m_cream, location=(0, depth * 0.48, h_back * 0.5), parent=root)

    # 2 Terraced Wooden Bleachers + Realistic Anatomical Indian Villagers Cheering!
    shirt_palette = [
        (0.95, 0.94, 0.90), (0.95, 0.78, 0.20), (0.16, 0.42, 0.78),
        (0.84, 0.16, 0.46), (0.16, 0.58, 0.26), (0.96, 0.44, 0.08),
    ]
    accent_palette = [
        (0.98, 0.42, 0.04), (0.86, 0.12, 0.14), (0.96, 0.76, 0.12),
        (0.88, 0.16, 0.52), (0.14, 0.52, 0.24),
    ]
    skin_palette = [
        (0.56, 0.35, 0.22), (0.48, 0.29, 0.18), (0.62, 0.40, 0.26),
    ]

    for row in range(2):
        ry = -0.95 + row * 1.45
        rz = 0.48 + row * 0.65
        add_box(f"Bench_{row}", (width - 0.6, 0.76, 0.14), mat=m_bench, location=(0, ry, rz), parent=root)
        add_box(f"BenchSupport_{row}", (width - 1.2, 0.18, rz), mat=m_bench, location=(0, ry, rz * 0.5), parent=root)

        for p in range(7):
            px = -4.6 + p * 1.52 + (row * 0.35 - 0.18)
            if abs(px) > 5.0:
                continue
            is_woman = (p + row) % 3 == 1
            hw_style = "bun_gajra" if is_woman else ("pheta" if p % 2 == 0 else "topi")
            build_realistic_human(
                f"Spec_{row}_{p}",
                parent=root,
                location=(px, ry, rz - 0.42),
                rotation=(0, 0, math.radians(((p % 3) - 1) * 7)),
                height_scale=0.92 if is_woman else 0.98,
                gender="female" if is_woman else "male",
                pose="seated_cheer",
                headwear=hw_style,
                skin_tone=skin_palette[(p + row) % len(skin_palette)],
                shirt_color=shirt_palette[(p * 2 + row) % len(shirt_palette)],
                lower_color=shirt_palette[(p * 2 + row) % len(shirt_palette)] if is_woman else (0.92, 0.90, 0.85),
                accent_color=accent_palette[(p + row * 2) % len(accent_palette)],
                vest_color=(0.35, 0.22, 0.14) if (not is_woman and p % 3 == 0) else None,
                mustache=(not is_woman),
                detail_level=1,
            )

    join_descendant_meshes(root, "Mandap_CombinedMesh")
    export_asset("spectator_mandap")


# ---------------------------------------------------------------------------
# 7. REALISTIC TRACKSIDE STANDING VILLAGE CROWD (6 DIVERSE MAHARASHTRA PEOPLE!)
# ---------------------------------------------------------------------------

def build_trackside_crowd():
    clear_scene()
    root = create_empty("TracksideCrowdRoot")

    m_pole = make_mat("CrowdFlag_Pole", (0.72, 0.56, 0.32), roughness=0.72)
    m_saffron = make_mat("CrowdFlag_Bhagwa", (0.98, 0.42, 0.04), roughness=0.52)

    specs = [
        # (name, x, y, rotZ, scale, gender, pose, headwear, skin, shirt, lower, accent, vest)
        ("Villager_0", -2.6, 0.10,  10, 1.00, "male",   "cheer", "pheta",     (0.54, 0.33, 0.20), (0.95, 0.94, 0.90), (0.92, 0.90, 0.86), (0.98, 0.42, 0.04), (0.78, 0.16, 0.12)),
        ("Villager_1", -1.5, -0.15, -6, 0.94, "female", "cheer", "bun_gajra", (0.60, 0.38, 0.24), (0.86, 0.14, 0.44), (0.86, 0.14, 0.44), (0.96, 0.78, 0.14), None),
        ("Villager_2", -0.4, 0.18,   4, 1.03, "male",   "flag",  "pheta",     (0.47, 0.28, 0.17), (0.96, 0.95, 0.92), (0.24, 0.26, 0.30), (0.88, 0.12, 0.14), None),
        ("Villager_3",  0.7, -0.10, -8, 0.98, "male",   "cheer", "topi",      (0.56, 0.35, 0.22), (0.94, 0.93, 0.88), (0.92, 0.90, 0.84), (0.96, 0.46, 0.06), (0.26, 0.32, 0.42)),
        ("Villager_4",  1.7, 0.12,   8, 0.93, "female", "stand", "bun_gajra", (0.52, 0.32, 0.20), (0.14, 0.56, 0.26), (0.14, 0.56, 0.26), (0.96, 0.42, 0.06), None),
        ("Villager_5",  2.7, -0.05, -12,1.02, "male",   "cheer", "pheta",     (0.58, 0.36, 0.23), (0.18, 0.42, 0.76), (0.90, 0.88, 0.84), (0.96, 0.76, 0.12), None),
    ]

    for (name, x, y, rz, sc, gender, pose, hw, skin, shirt, lower, accent, vest) in specs:
        piv = create_empty(f"{name}_Anim", (x, y, 0), parent=root)
        _, info = build_realistic_human(
            name,
            parent=piv,
            location=(0, 0, 0),
            rotation=(0, 0, math.radians(rz)),
            height_scale=sc,
            gender=gender,
            pose=pose,
            headwear=hw,
            skin_tone=skin,
            shirt_color=shirt,
            lower_color=lower,
            accent_color=accent,
            vest_color=vest,
            mustache=(gender == "male"),
            detail_level=1,
        )
        if pose == "flag":
            hR = info["handR"]
            add_capsule_limb("WaveFlag_Pole", (hR[0], hR[1], hR[2] - 0.15), (hR[0] - 0.10, hR[1] - 0.08, hR[2] + 1.35),
                             0.020, 0.014, m_pole, piv, segments=6)
            bm_f = bmesh.new()
            fx, fy, fz = hR[0] - 0.10, hR[1] - 0.08, hR[2] + 1.32
            bm_f.faces.new((
                bm_f.verts.new((fx, fy, fz)),
                bm_f.verts.new((fx, fy, fz - 0.52)),
                bm_f.verts.new((fx - 0.85, fy + 0.12, fz - 0.24)),
            ))
            add_mesh_object("WaveFlag_Cloth", bm_f, m_saffron, parent=piv, smooth=False)

    for i in range(len(specs)):
        piv_obj = bpy.data.objects[f"Villager_{i}_Anim"]
        join_descendant_meshes(piv_obj, f"Villager_{i}_Mesh")

    export_asset("trackside_crowd")


# ---------------------------------------------------------------------------
# 8. LIVE MARATHI BAND TROUPE (DHOL + HALGI + TASHA + ZANJ + TUTARI HORN!)
# ---------------------------------------------------------------------------

def build_marathi_band():
    clear_scene()
    root = create_empty("MarathiBandRoot")

    m_wood = make_mat("Band_Wood", (0.42, 0.20, 0.08), roughness=0.58)
    m_skin_drum = make_mat("Band_DrumHead", (0.92, 0.86, 0.74), roughness=0.65)
    m_brass = make_mat("Band_Brass", (0.96, 0.74, 0.16), roughness=0.22, metallic=0.90)
    m_rope = make_mat("Band_Rope", (0.86, 0.16, 0.12), roughness=0.74)
    m_copper = make_mat("Band_Copper", (0.78, 0.42, 0.18), roughness=0.28, metallic=0.84)

    # Musician 1: Heavy Traditional DHOL Drummer (ढोल वादक)
    p1 = create_empty("Band_DholPlayer", (-2.2, 0, 0), parent=root)
    build_realistic_human(
        "Dhol_Man", parent=p1, height_scale=1.02, gender="male", pose="drum_dhol", headwear="pheta",
        skin_tone=(0.52, 0.32, 0.19), shirt_color=(0.96, 0.94, 0.90), lower_color=(0.94, 0.92, 0.88),
        accent_color=(0.98, 0.42, 0.04), vest_color=(0.86, 0.14, 0.10), detail_level=2
    )
    # Huge double-headed Marathi Dhol slung horizontally across waist!
    add_cylinder("Dhol_Shell", r1=0.24, r2=0.24, depth=0.62, segments=16, mat=m_wood,
                 location=(0, -0.34, 1.06), rotation=(0, math.radians(90), 0), parent=p1)
    add_cylinder("Dhol_Heads", r1=0.23, r2=0.23, depth=0.65, segments=16, mat=m_skin_drum,
                 location=(0, -0.34, 1.06), rotation=(0, math.radians(90), 0), parent=p1)
    add_cylinder("Dhol_Belt", r1=0.26, r2=0.26, depth=0.06, segments=16, mat=m_rope,
                 location=(0, -0.34, 1.06), rotation=(0, math.radians(90), 0), parent=p1)
    # Wooden drum sticks (Tipru)
    add_capsule_limb("Dhol_StickL", (0.28, -0.34, 1.20), (0.34, -0.34, 1.06), 0.015, 0.012, m_wood, p1, 6)
    add_capsule_limb("Dhol_StickR", (-0.28, -0.34, 1.20), (-0.34, -0.34, 1.06), 0.015, 0.012, m_wood, p1, 6)

    # Musician 2: High-Energy HALGI Player (हलगी वादक — Signature of Maharashtra Sharyat!)
    p2 = create_empty("Band_HalgiPlayer", (-0.75, -0.15, 0), parent=root)
    build_realistic_human(
        "Halgi_Man", parent=p2, height_scale=1.00, gender="male", pose="drum_halgi", headwear="pheta",
        skin_tone=(0.56, 0.35, 0.22), shirt_color=(0.96, 0.94, 0.90), lower_color=(0.94, 0.92, 0.88),
        accent_color=(0.96, 0.74, 0.10), vest_color=(0.98, 0.42, 0.04), detail_level=2
    )
    add_cylinder("Halgi_Frame", r1=0.21, r2=0.21, depth=0.08, segments=16, mat=m_wood,
                 location=(0.06, -0.40, 1.24), rotation=(math.radians(75), math.radians(-18), 0), parent=p2)
    add_cylinder("Halgi_Skin", r1=0.195, r2=0.195, depth=0.09, segments=16, mat=m_skin_drum,
                 location=(0.06, -0.40, 1.24), rotation=(math.radians(75), math.radians(-18), 0), parent=p2)
    add_capsule_limb("Halgi_Stick", (-0.08, -0.38, 1.30), (0.04, -0.42, 1.24), 0.010, 0.008, m_wood, p2, 6)

    # Musician 3: TASHA & ZANJ Brass Percussionist (ताशा वादक)
    p3 = create_empty("Band_TashaPlayer", (0.75, -0.15, 0), parent=root)
    build_realistic_human(
        "Tasha_Man", parent=p3, height_scale=0.98, gender="male", pose="drum_dhol", headwear="pheta",
        skin_tone=(0.48, 0.29, 0.18), shirt_color=(0.96, 0.94, 0.90), lower_color=(0.94, 0.92, 0.88),
        accent_color=(0.86, 0.12, 0.14), vest_color=(0.96, 0.72, 0.12), detail_level=2
    )
    add_sphere("Tasha_Bowl", radius=0.22, segments=14, rings=10, mat=m_copper,
               location=(0, -0.34, 1.06), scale=(1.0, 1.0, 0.65), parent=p3)
    add_cylinder("Tasha_Head", r1=0.215, r2=0.215, depth=0.03, segments=14, mat=m_skin_drum,
                 location=(0, -0.34, 1.15), parent=p3)

    # Musician 4: Royal Curved TUTARI Brass Horn Blower (तुतारी वादक!)
    p4 = create_empty("Band_TutariPlayer", (2.2, 0.05, 0), parent=root)
    build_realistic_human(
        "Tutari_Man", parent=p4, height_scale=1.04, gender="male", pose="tutari", headwear="pheta",
        skin_tone=(0.54, 0.33, 0.20), shirt_color=(0.96, 0.94, 0.90), lower_color=(0.94, 0.92, 0.88),
        accent_color=(0.98, 0.42, 0.04), vest_color=(0.76, 0.12, 0.16), detail_level=2
    )
    # Iconic sweeping C-curved golden Maratha Tutari horn!
    tutari_pts = [
        (0.0, -0.22, 1.54),
        (0.0, -0.45, 1.56),
        (0.0, -0.68, 1.72),
        (0.0, -0.70, 2.02),
        (0.0, -0.46, 2.26),
        (0.0, -0.18, 2.34),
        (0.0, -0.02, 2.30),
    ]
    tutari_rads = [0.014, 0.018, 0.024, 0.032, 0.048, 0.088, 0.145]
    add_curved_tube("Tutari_Horn", tutari_pts, tutari_rads, m_brass, p4, segments=12)

    for p_obj, mname in ((p1, "DholPlayer_Mesh"), (p2, "HalgiPlayer_Mesh"), (p3, "TashaPlayer_Mesh"), (p4, "TutariPlayer_Mesh")):
        join_descendant_meshes(p_obj, mname)

    export_asset("marathi_band")


# ---------------------------------------------------------------------------
# 9-13. VILLAGE TEMPLE, BANYAN TREE, COCONUT PALM, FLOODLIGHT, FORT BASTION
# ---------------------------------------------------------------------------

def build_village_temple():
    clear_scene()
    root = create_empty("VillageTempleRoot")

    m_stone = make_mat("Temple_Stone", (0.58, 0.52, 0.45), roughness=0.88)
    m_plaster = make_mat("Temple_WarmOchre", (0.93, 0.76, 0.54), roughness=0.76)
    m_saffron = make_mat("Temple_Saffron", (0.96, 0.42, 0.05), roughness=0.55)
    m_red = make_mat("Temple_Terracotta", (0.78, 0.24, 0.14), roughness=0.72)
    m_gold = make_mat("Temple_Gold", (0.95, 0.75, 0.18), roughness=0.22, metallic=0.88)
    m_dark = make_mat("Temple_Door", (0.20, 0.12, 0.08), roughness=0.78)

    add_box("Plinth_1", (9.2, 9.2, 0.6), bevel=0.05, mat=m_stone, location=(0, 0, 0.3), parent=root)
    add_box("Plinth_2", (8.0, 8.0, 0.5), bevel=0.05, mat=m_stone, location=(0, 0, 0.85), parent=root)
    add_box("Sanctum", (6.0, 6.0, 4.2), bevel=0.08, mat=m_plaster, location=(0, 0.4, 3.2), parent=root)
    add_box("Doorway", (1.8, 0.4, 2.7), mat=m_dark, location=(0, -2.55, 2.45), parent=root)
    add_box("DoorFrame", (2.2, 0.5, 0.35), mat=m_red, location=(0, -2.60, 3.90), parent=root)

    for px in (-2.4, 2.4):
        add_cylinder(f"FrontPillar_{px}", r1=0.28, r2=0.24, depth=3.6, segments=10, mat=m_stone,
                     location=(px, -3.5, 2.9), parent=root)
    add_box("MandapaRoof", (5.8, 2.6, 0.45), bevel=0.04, mat=m_red, location=(0, -3.2, 4.85), parent=root)

    tiers = [
        (5.6, 1.3, 5.95, m_plaster),
        (4.6, 1.3, 7.25, m_red),
        (3.7, 1.3, 8.55, m_plaster),
        (2.8, 1.2, 9.80, m_saffron),
        (1.9, 1.1, 10.95, m_plaster),
    ]
    for idx, (tw, th, tz, tmat) in enumerate(tiers):
        add_box(f"ShikharaTier_{idx}", (tw, tw, th), bevel=0.10, mat=tmat, location=(0, 0.4, tz), parent=root)

    add_cylinder("Amalaka", r1=1.05, r2=0.95, depth=0.55, segments=14, mat=m_gold, location=(0, 0.4, 11.75), parent=root)
    add_sphere("Kalash_Pot", radius=0.58, segments=14, rings=10, mat=m_gold, location=(0, 0.4, 12.45), parent=root)
    add_cylinder("Kalash_Tip", r1=0.18, r2=0.03, depth=1.2, segments=10, mat=m_gold, location=(0, 0.4, 13.4), parent=root)

    add_cylinder("Dhwaj_Pole", r1=0.05, r2=0.04, depth=3.4, segments=8, mat=m_gold, location=(0.25, 0.4, 14.4), parent=root)
    bm_f = bmesh.new()
    bm_f.faces.new((
        bm_f.verts.new((0.25, 0.4, 16.0)),
        bm_f.verts.new((0.25, 0.4, 14.7)),
        bm_f.verts.new((2.65, 0.65, 15.35)),
    ))
    add_mesh_object("Temple_Dhwaj", bm_f, m_saffron, parent=root, smooth=False)

    join_descendant_meshes(root, "VillageTemple_Mesh")
    export_asset("village_temple")


def build_banyan_tree():
    clear_scene()
    root = create_empty("BanyanTreeRoot")

    m_bark = make_mat("Banyan_Bark", (0.34, 0.25, 0.18), roughness=0.90)
    m_leaf1 = make_mat("Banyan_LeafDark", (0.11, 0.32, 0.10), roughness=0.78)
    m_leaf2 = make_mat("Banyan_LeafMid", (0.17, 0.42, 0.13), roughness=0.76)
    m_leaf3 = make_mat("Banyan_LeafSun", (0.24, 0.50, 0.15), roughness=0.74)

    trunk_pts = [(0, 0, 0), (0.08, -0.05, 1.4), (-0.05, 0.08, 2.8), (0.0, 0.0, 4.0)]
    add_curved_tube("MainTrunk", trunk_pts, [0.78, 0.62, 0.54, 0.42], m_bark, root, segments=12)

    boughs = [
        ((0, 0, 3.6), (2.4, 1.1, 5.2), (2.2, 1.0, 0.0)),
        ((0, 0, 3.6), (-2.3, 1.3, 5.3), (-2.1, 1.2, 0.0)),
        ((0, 0, 3.5), (1.8, -2.2, 5.1), (1.6, -2.0, 0.0)),
        ((0, 0, 3.5), (-1.9, -2.0, 5.2), (-1.7, -1.9, 0.0)),
        ((0, 0, 3.8), (0.2, 2.5, 5.5), None),
    ]
    for i, (p0, p1, prop_gnd) in enumerate(boughs):
        add_capsule_limb(f"Bough_{i}", p0, p1, 0.32, 0.18, m_bark, root, segments=10)
        if prop_gnd:
            mid = ((p1[0] + prop_gnd[0]) * 0.5, (p1[1] + prop_gnd[1]) * 0.5, 2.4)
            add_curved_tube(f"AerialRoot_{i}", [p1, mid, prop_gnd], [0.07, 0.09, 0.14], m_bark, root, segments=7)

    blobs = [
        ((0.0, 0.0, 6.4), 2.5, (1.25, 1.25, 0.72), m_leaf2),
        ((2.5, 1.1, 5.7), 1.9, (1.15, 1.10, 0.72), m_leaf1),
        ((-2.4, 1.3, 5.8), 2.0, (1.15, 1.15, 0.74), m_leaf3),
        ((1.9, -2.1, 5.6), 1.85, (1.12, 1.10, 0.72), m_leaf2),
        ((-2.0, -2.0, 5.7), 1.95, (1.18, 1.12, 0.72), m_leaf1),
        ((0.2, 2.6, 5.9), 1.80, (1.12, 1.12, 0.72), m_leaf3),
        ((0.1, -0.3, 7.6), 1.90, (1.10, 1.10, 0.68), m_leaf3),
    ]
    for i, (loc, rad, sc, mat) in enumerate(blobs):
        add_sphere(f"Canopy_{i}", radius=rad, segments=12, rings=8, mat=mat, location=loc, scale=sc, parent=root)

    join_descendant_meshes(root, "BanyanTree_Mesh")
    export_asset("banyan_tree")


def build_coconut_palm():
    clear_scene()
    root = create_empty("CoconutPalmRoot")

    m_trunk = make_mat("Palm_Trunk", (0.46, 0.36, 0.25), roughness=0.86)
    m_frond = make_mat("Palm_Frond", (0.14, 0.46, 0.14), roughness=0.68)
    m_frond_lt = make_mat("Palm_FrondSun", (0.22, 0.56, 0.16), roughness=0.65)
    m_nut = make_mat("Palm_Coconut", (0.34, 0.42, 0.12), roughness=0.62)

    trunk_pts = [
        (0.0, 0.0, 0.0),
        (0.25, 0.05, 2.2),
        (0.65, 0.15, 4.6),
        (1.05, 0.20, 7.2),
        (1.25, 0.18, 9.6),
    ]
    add_curved_tube("PalmTrunk", trunk_pts, [0.34, 0.27, 0.22, 0.18, 0.15], m_trunk, root, segments=10)

    top = Vector(trunk_pts[-1])
    for c in range(6):
        ang = (2.0 * math.pi * c) / 6
        add_sphere(f"Coconut_{c}", radius=0.17, segments=8, rings=6, mat=m_nut,
                   location=(top.x + math.cos(ang) * 0.24, top.y + math.sin(ang) * 0.24, top.z - 0.18), parent=root)

    for f in range(9):
        ang = (2.0 * math.pi * f) / 9 + (0.15 if f % 2 else 0.0)
        dx, dy = math.cos(ang), math.sin(ang)
        lift = 1.05 if f % 2 == 0 else 0.60
        frond_pts = [
            (top.x, top.y, top.z + 0.05),
            (top.x + dx * 1.0, top.y + dy * 1.0, top.z + lift),
            (top.x + dx * 2.2, top.y + dy * 2.2, top.z + lift * 0.55),
            (top.x + dx * 3.3, top.y + dy * 3.3, top.z - 0.55),
            (top.x + dx * 4.0, top.y + dy * 4.0, top.z - 1.45),
        ]
        bm = bmesh.new()
        side = Vector((-dy, dx, 0))
        widths = [0.10, 0.42, 0.52, 0.34, 0.04]
        prev = None
        for idx, pt in enumerate(frond_pts):
            p = Vector(pt)
            w = widths[idx]
            vL = bm.verts.new(p + side * w + Vector((0, 0, -0.06)))
            vM = bm.verts.new(p + Vector((0, 0, 0.04)))
            vR = bm.verts.new(p - side * w + Vector((0, 0, -0.06)))
            if prev:
                bm.faces.new((prev[0], prev[1], vM, vL))
                bm.faces.new((prev[1], prev[2], vR, vM))
            prev = (vL, vM, vR)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        add_mesh_object(f"Frond_{f}", bm, m_frond if f % 2 == 0 else m_frond_lt, parent=root, smooth=True)

    join_descendant_meshes(root, "CoconutPalm_Mesh")
    export_asset("coconut_palm")


def build_floodlight_tower():
    clear_scene()
    root = create_empty("FloodlightTowerRoot")

    m_steel = make_mat("Tower_Steel", (0.58, 0.62, 0.68), roughness=0.38, metallic=0.80)
    m_base = make_mat("Tower_Concrete", (0.42, 0.42, 0.44), roughness=0.88)
    m_housing = make_mat("Tower_Housing", (0.14, 0.16, 0.20), roughness=0.45, metallic=0.60)
    m_led = make_mat("Tower_LED", (1.0, 0.97, 0.88), roughness=0.10, emission=(1.0, 0.96, 0.85), emission_strength=6.0)

    add_box("ConcreteBase", (1.5, 1.5, 1.0), bevel=0.05, mat=m_base, location=(0, 0, 0.5), parent=root)
    add_cylinder("Mast", r1=0.38, r2=0.20, depth=16.0, segments=10, mat=m_steel, location=(0, 0, 8.5), parent=root)

    for bz in (4.0, 8.0, 12.0, 15.5):
        add_cylinder(f"Ring_{bz}", r1=0.45, r2=0.45, depth=0.18, segments=8, mat=m_steel, location=(0, 0, bz), parent=root)

    head = create_empty("LightBank", (0, -0.35, 16.5), parent=root)
    head.rotation_euler = Euler((math.radians(-26), 0, 0), "XYZ")
    add_box("BankFrame", (4.8, 0.35, 1.9), bevel=0.04, mat=m_housing, parent=head)
    for row in (-0.42, 0.42):
        for col in (-1.65, -0.55, 0.55, 1.65):
            add_box(f"Lamp_{row}_{col}", (0.82, 0.14, 0.56), mat=m_led,
                    location=(col, -0.22, row), parent=head)

    join_descendant_meshes(root, "FloodlightTower_Mesh")
    export_asset("floodlight_tower")


def build_fort_bastion():
    clear_scene()
    root = create_empty("FortBastionRoot")

    m_basalt = make_mat("Fort_Basalt", (0.28, 0.26, 0.25), roughness=0.92)
    m_stone_lt = make_mat("Fort_Trim", (0.38, 0.35, 0.32), roughness=0.88)
    m_saffron = make_mat("Fort_Bhagwa", (0.98, 0.40, 0.04), roughness=0.52)
    m_gold = make_mat("Fort_Gold", (0.94, 0.72, 0.16), roughness=0.25, metallic=0.86)

    add_cylinder("Buruj_Base", r1=4.4, r2=4.0, depth=1.6, segments=18, mat=m_stone_lt, location=(0, 0, 0.8), parent=root, smooth=False)
    add_cylinder("Buruj_Shaft", r1=3.9, r2=3.45, depth=6.2, segments=18, mat=m_basalt, location=(0, 0, 4.7), parent=root, smooth=False)
    add_cylinder("Buruj_Cornice", r1=3.65, r2=3.75, depth=0.45, segments=18, mat=m_stone_lt, location=(0, 0, 7.95), parent=root, smooth=False)

    n_merlons = 12
    for i in range(n_merlons):
        ang = (2.0 * math.pi * i) / n_merlons
        mx = math.cos(ang) * 3.35
        my = math.sin(ang) * 3.35
        add_box(f"Merlon_{i}", (1.05, 0.55, 1.15), bevel=0.04, mat=m_basalt,
                location=(mx, my, 8.75), rotation=(0, 0, ang + math.pi * 0.5), parent=root)

    add_cylinder("Fort_FlagMast", r1=0.10, r2=0.06, depth=6.8, segments=10, mat=m_gold, location=(0, 0, 11.4), parent=root)
    add_sphere("Fort_MastFinial", radius=0.24, segments=10, rings=8, mat=m_gold, location=(0, 0, 14.9), parent=root)
    bm_f = bmesh.new()
    v0 = bm_f.verts.new((0, 0, 14.6))
    v1 = bm_f.verts.new((0, 0, 12.2))
    v2 = bm_f.verts.new((4.2, 0.35, 14.1))
    v3 = bm_f.verts.new((2.9, 0.25, 13.4))
    v4 = bm_f.verts.new((4.0, 0.30, 12.6))
    bm_f.faces.new((v0, v3, v2))
    bm_f.faces.new((v0, v1, v3))
    bm_f.faces.new((v1, v4, v3))
    add_mesh_object("Fort_BhagwaDhwaj", bm_f, m_saffron, parent=root, smooth=False)

    join_descendant_meshes(root, "FortBastion_Mesh")
    export_asset("fort_bastion")


# ---------------------------------------------------------------------------
# Run All 13 Asset Generators
# ---------------------------------------------------------------------------

def main():
    print("=" * 68)
    print("Sharyat 3D v2 — Generating 13 Realistic Blender 5.3 Assets")
    print("=" * 68)
    if '--racers-only' not in sys.argv:
        build_farmer()
    if '--farmer-only' in sys.argv:
        return
    if '--people-only' in sys.argv:
        build_chhakda_cart()
        build_trackside_crowd()
        build_marathi_band()
        build_spectator_mandap()
        return
    build_khillar_bull()
    build_marwari_horse()
    build_chhakda_cart()
    if '--racers-only' in sys.argv:
        return
    if '--characters' in sys.argv:
        build_trackside_crowd()
        build_marathi_band()
        build_spectator_mandap()
        return
    build_start_gate()
    build_finish_arch()
    build_spectator_mandap()
    build_trackside_crowd()
    build_marathi_band()
    build_village_temple()
    build_banyan_tree()
    build_coconut_palm()
    build_floodlight_tower()
    build_fort_bastion()
    print("=" * 68)
    print(f"All 13 Realistic Blender assets exported cleanly into:\n  {MODELS_DIR}")
    print("=" * 68)


if __name__ == "__main__":
    main()
