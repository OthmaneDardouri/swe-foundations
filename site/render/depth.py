"""Depth maps for the page: near is white, far is black (stored as nearest/distance, so it can move the picture directly).
python3 depth.py -- mega hero hero-d 1760 950 | python3 depth.py -- scenes hall hall-d 750 320"""
import sys,bpy,numpy as np,cv2
a=sys.argv[sys.argv.index('--')+1:];sys.argv=[sys.argv[0],'--']
import kit,mega,scenes
if a[0]=='mega': mega.build(1,a[1])
else: getattr(scenes,a[1])()
s=bpy.context.scene
for o in list(bpy.data.objects):
    if o.type=='LIGHT' or o.name.startswith('fog'): bpy.data.objects.remove(o)
s.camera.data.dof.use_dof=False
kit.world((0,0,0),0)
m=bpy.data.materials.new('z');m.use_nodes=True;t=m.node_tree;t.nodes.clear();c=t.nodes.new('ShaderNodeCameraData');d=t.nodes.new('ShaderNodeMath');d.operation='DIVIDE';d.inputs[0].default_value=1;e=t.nodes.new('ShaderNodeEmission');o=t.nodes.new('ShaderNodeOutputMaterial')
t.links.new(c.outputs['View Z Depth'],d.inputs[1]);t.links.new(d.outputs[0],e.inputs['Strength']);t.links.new(e.outputs[0],o.inputs[0]);bpy.context.view_layer.material_override=m
s.cycles.use_denoising=False;s.cycles.max_bounces=0
w,h=int(a[3]),int(a[4]);kit.render('/tmp/'+a[2],w,h,8)
z=np.load('/tmp/'+a[2]+'.npy')[...,0].astype(np.float32);v=z[z>0];print(a[2],'near',1/np.percentile(v,99.8),'median',1/np.median(v),'far',1/np.percentile(v,1))
np.save(a[2]+'.npy',z)
