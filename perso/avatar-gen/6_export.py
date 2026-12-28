import bpy,os,sys
G='/tmp/claude-0/s/511955893361/scratchpad/gen/'
bpy.ops.wm.open_mainfile(filepath=G+'fig.blend')
m=bpy.data.materials['peau'];nt=m.node_tree;N=nt.nodes;L=nt.links;p=N['Principled BSDF']
for n in list(N):
    if n.type=='TEX_IMAGE':N.remove(n)
def img(f,non_color=False):
    t=N.new('ShaderNodeTexImage');t.image=bpy.data.images.load(G+f);t.image.colorspace_settings.name='Non-Color' if non_color else 'sRGB';return t
c=img('skin.jpg');L.new(c.outputs[0],p.inputs['Base Color'])
o=img('orm.jpg',True);sep=N.new('ShaderNodeSeparateColor');L.new(o.outputs[0],sep.inputs[0]);L.new(sep.outputs['Green'],p.inputs['Roughness'])
nm=img('nrm.jpg',True);nm.image.scale(1024,1024);o.image.scale(1024,1024);nn=N.new('ShaderNodeNormalMap');nn.inputs['Strength'].default_value=0.35;L.new(nm.outputs[0],nn.inputs['Color']);L.new(nn.outputs[0],p.inputs['Normal'])
# AO glTF : groupe « glTF Material Output » optionnel ; on garde l'AO cuite dans l'albédo
ey=bpy.data.materials['yeux'];en=ey.node_tree.nodes;ep=en['Principled BSDF']
et=en.new('ShaderNodeTexImage');et.image=bpy.data.images.load(G+'eye.jpg');ey.node_tree.links.new(et.outputs[0],ep.inputs['Base Color'])
for o_ in bpy.data.objects:o_.select_set(o_.name in('corps','short','Human.low-poly','Human.rig'))
out=sys.argv[-1] if sys.argv[-1].endswith('.glb') else G+'fig2.glb'
bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',use_selection=True,export_skins=True,export_morph=True,export_morph_normal=False,export_animations=False,export_image_format='JPEG',export_jpeg_quality=88,export_vertex_color='ACTIVE',export_all_vertex_colors=False)
print('SIZE',os.path.getsize(out))
