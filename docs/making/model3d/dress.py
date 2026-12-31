# body.blend + atlas.png -> body.glb (one material, one UV map)
import bpy
D='C:/tsAiWorkspace/github-test/rig/'
bpy.ops.wm.open_mainfile(filepath=D+'body.blend')
o=[x for x in bpy.data.objects if x.type=='MESH'][0]; me=o.data; me.shade_smooth()
for l in [l for l in me.uv_layers if l.name!='atlas']: me.uv_layers.remove(l)
m=bpy.data.materials.new('visitor'); m.use_nodes=True; N=m.node_tree.nodes; b=N['Principled BSDF']
t=N.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(D+'atlas.png'); m.node_tree.links.new(t.outputs[0],b.inputs['Base Color'])
b.inputs['Roughness'].default_value=.95; b.inputs['Metallic'].default_value=0
me.materials.clear(); me.materials.append(m)
bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
bpy.ops.export_scene.gltf(filepath=D+'body.glb',use_selection=True,export_image_format='JPEG',export_jpeg_quality=88)
