# blender -b --factory-startup -P look.py -- model.glb outprefix : size, bone positions, and front/side/back renders
import bpy, sys, math
from mathutils import Vector
src, out = sys.argv[sys.argv.index('--')+1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
for o in bpy.data.objects:
    if o.type == 'ARMATURE': o.data.pose_position = 'REST'
bpy.context.view_layer.update()
dg = bpy.context.evaluated_depsgraph_get()
ms = [o for o in bpy.data.objects if o.type == 'MESH' and not o.name.startswith('Icosphere')]
pts = [o.matrix_world @ v.co for o in ms for v in o.evaluated_get(dg).data.vertices]
lo = Vector(min(p[i] for p in pts) for i in range(3)); hi = Vector(max(p[i] for p in pts) for i in range(3))
print('SIZE', [round(x,3) for x in lo], [round(x,3) for x in hi], 'verts', len(pts), 'tris', sum(len(o.data.loop_triangles) or len(o.data.polygons) for o in ms))
for o in bpy.data.objects:
    if o.type == 'ARMATURE':
        for b in o.data.bones:
            if not any(k in b.name for k in ('eye','mouth','jaw','index','middle','ring','pinky','thumb')):
                print('BONE', b.name.replace('rp_nathan_animated_003_walking_',''), [round(x,3) for x in o.matrix_world @ b.head_local])
s = bpy.context.scene; c = (lo+hi)/2; h = hi.z-lo.z
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); s.collection.objects.link(cam); s.camera = cam
cam.data.type = 'ORTHO'; cam.data.ortho_scale = h*1.08; cam.data.clip_end = h*20
s.render.engine = 'BLENDER_WORKBENCH'; s.display.shading.color_type = 'TEXTURE'; s.display.shading.light = 'FLAT'
w = bpy.data.worlds.new('w'); s.world = w; w.color = (.8,.8,.8); s.display.shading.background_type = 'WORLD'
s.render.resolution_x = 500; s.render.resolution_y = 800; s.view_settings.view_transform = 'Standard'
for n, a in (('front',0),('side',90),('back',180)):
    d = Vector((math.sin(math.radians(a)), -math.cos(math.radians(a)), 0))
    cam.location = c + d*h*3; cam.rotation_euler = (-d).to_track_quat('-Z','Y').to_euler()
    s.render.filepath = f'{out}-{n}.png'; bpy.ops.render.render(write_still=True)

for n, a in (('face',0),('face34',35),('headback',180)):
    d = Vector((math.sin(math.radians(a)), -math.cos(math.radians(a)), 0))
    cam.data.ortho_scale = h*.36; cam.location = Vector((c.x, c.y, hi.z-h*.15)) + d*h*3
    cam.rotation_euler = (-d).to_track_quat('-Z','Y').to_euler()
    s.render.filepath = f'{out}-{n}.png'; bpy.ops.render.render(write_still=True)
