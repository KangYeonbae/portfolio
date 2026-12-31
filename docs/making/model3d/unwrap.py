# multi-1.glb -> body.blend with a new UV map (front of the face gets its own large block) + baked colour / position / normal maps
import bpy, sys, numpy as np
D='C:/tsAiWorkspace/github-test/rig/'
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath='C:/tsAiWorkspace/github-test/trellis/multi-1.glb')
o=[x for x in bpy.data.objects if x.type=='MESH'][0]
bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active=o; o.select_set(True)
if o.parent: bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
me=o.data; old=me.uv_layers[0].name
new=me.uv_layers.new(name='atlas'); me.uv_layers.active=new
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=1.15,island_margin=.004); bpy.ops.object.mode_set(mode='OBJECT')
uv=me.uv_layers['atlas'].data
n=0
for p in me.polygons:
    c=p.center; face=c.z>.362 and c.z<.485 and abs(c.x)<.046 and p.normal.y<-.25 and c.y<-.01
    n+=face
    for li in p.loop_indices:
        v=me.vertices[me.loops[li].vertex_index].co
        if face: uv[li].uv=(.01+(v.x+.06)/.12*.28, .01+(v.z-.34)/.16*.38)
        else: u=uv[li].uv; uv[li].uv=(.305+u.x*.69,u.y)
print('FACE polys',n,'of',len(me.polygons))
mat=o.data.materials[0]; nt=mat.node_tree; N=nt.nodes
tex=[x for x in N if x.type=='TEX_IMAGE'][0]; print('TEX',tex.image.size[:])
um=N.new('ShaderNodeUVMap'); um.uv_map=old; nt.links.new(um.outputs[0],tex.inputs[0])
em=N.new('ShaderNodeEmission'); out=[x for x in N if x.type=='OUTPUT_MATERIAL'][0]; geo=N.new('ShaderNodeNewGeometry')
nt.links.new(em.outputs[0],out.inputs[0])
s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.samples=1; s.cycles.device='CPU'; s.render.bake.margin=0
for name,sock in (('color',tex.outputs[0]),('pos',geo.outputs['Position']),('nor',geo.outputs['Normal'])):
    im=bpy.data.images.new(name,2048,2048,alpha=True,float_buffer=True); im.colorspace_settings.name='Non-Color'
    im.generated_color=(0,0,0,0)
    t=N.new('ShaderNodeTexImage'); t.image=im; N.active=t
    for x in N: x.select=False
    t.select=True
    nt.links.new(sock,em.inputs[0]); bpy.ops.object.bake(type='EMIT')
    a=np.empty(2048*2048*4,'f4'); im.pixels.foreach_get(a); np.save(D+name+'.npy',a.reshape(2048,2048,4))
bpy.ops.wm.save_as_mainfile(filepath=D+'body.blend')
