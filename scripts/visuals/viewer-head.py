"""Packs the head for the homepage viewer: python viewer-head.py <marble_bust_01 folder> <out.bin>

Layout: uint32 vertex count, uint32 index count, int16 positions (1/16000 unit), uint16 indices.
Needs bpy and numpy. The scan is "Marble Bust 01" from Poly Haven (CC0).
"""
import glob
import sys
import bpy
import bmesh  # only exists once bpy is loaded
import numpy as np

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=glob.glob(sys.argv[1] + '/*.gltf')[0])
o = next(q for q in bpy.data.objects if q.type == 'MESH')
bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.transform(bm, matrix=o.matrix_world, verts=bm.verts)
z = [v.co.z for v in bm.verts]; base = min(z) + (max(z) - min(z)) * .43
bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, base), plane_no=(0, 0, 1), clear_inner=True)
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
m = bpy.data.meshes.new('head'); bm.to_mesh(m); h = bpy.data.objects.new('head', m); bpy.context.collection.objects.link(h)
d = h.modifiers.new('d', 'DECIMATE'); d.ratio = min(1, 13000 / sum(len(p.vertices) - 2 for p in m.polygons))
m = h.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); m.calc_loop_triangles()
P = np.array([v.co[:] for v in m.vertices]); P -= (P.min(0) + P.max(0)) / 2; P *= 3.1 / np.ptp(P[:, 2])
P = np.stack([P[:, 0], P[:, 2], -P[:, 1]], -1); I = np.array([t.vertices[:] for t in m.loop_triangles])
with open(sys.argv[2], 'wb') as f:
    f.write(np.array([len(P), I.size], '<u4').tobytes() + np.round(P * 16000).astype('<i2').tobytes() + I.astype('<u2').tobytes())
print(len(P), len(I))
