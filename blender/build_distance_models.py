"""Build lightweight race models without changing the source scenes.
Run Blender in background mode with --python blender/build_distance_models.py.
"""

from pathlib import Path
import bpy
import bmesh

ROOT = Path(__file__).resolve().parents[1]


def simplify(obj, target):
    # Remove disconnected details smaller than a few screen pixels at 40m.
    # Keeping the original pivots lets the feet follow the roadside grade.
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    remaining = set(bm.verts)
    small = []
    while remaining:
        island = [remaining.pop()]
        for v in island:
            for edge in v.link_edges:
                other = edge.other_vert(v)
                if other in remaining:
                    remaining.remove(other)
                    island.append(other)
        extent = max(max(v.co[i] for v in island) - min(v.co[i] for v in island) for i in range(3))
        if extent < .105:
            small.extend(island)
    bmesh.ops.delete(bm, geom=small, context='VERTS')
    bm.to_mesh(obj.data)
    bm.free()
    mesh = obj.data
    mesh.calc_loop_triangles()
    count = len(mesh.loop_triangles)
    if count > target:
        modifier = obj.modifiers.new('Distant silhouettes', 'DECIMATE')
        modifier.ratio = target / count
        modifier.use_collapse_triangulate = True


for key, triangles_per_mesh in [('trackside_crowd', 240), ('spectator_mandap', 3600), ('marathi_band', 430)]:
    bpy.ops.wm.open_mainfile(filepath=str(ROOT / 'blender' / 'scenes' / (key + '.blend')))
    for obj in bpy.context.scene.objects:
        if obj.type == 'MESH':
            simplify(obj, triangles_per_mesh)
    bpy.ops.export_scene.gltf(
        filepath=str(ROOT / 'public' / 'models' / (key + '_distant.glb')),
        export_format='GLB', export_yup=True, export_apply=True,
        export_materials='EXPORT', export_normals=True, export_vertex_color='ACTIVE',
    )

# Keep the same transforms, pivots and palette as the close-up team.
# A lighter racing mesh is used for the other teams on Smooth 60 and Low.
for key in ('chhakda_cart','khillar_bull','marwari_horse'):
    bpy.ops.wm.open_mainfile(filepath=str(ROOT / 'blender' / 'scenes' / (key + '.blend')))
    for obj in bpy.context.scene.objects:
        if obj.type != 'MESH' or len(obj.data.polygons)<42:
            continue
        modifier = obj.modifiers.new('Race pack', 'DECIMATE')
        modifier.ratio = .155 if key == 'chhakda_cart' else .225
        modifier.use_collapse_triangulate = True
    bpy.ops.export_scene.gltf(
        filepath=str(ROOT / 'public' / 'models' / (key + '_race_rival.glb')),
        export_format='GLB', export_yup=True, export_apply=True,
        export_materials='EXPORT', export_normals=True, export_vertex_color='ACTIVE',
    )
