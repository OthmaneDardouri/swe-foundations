import bpy, random, math, numpy as np, sys, os
from mathutils import Vector
FONT='/usr/share/fonts/opentype/inter/Inter-SemiBold.otf'
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene; s.render.engine='CYCLES'; c=s.cycles
    c.device='CPU'; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.max_bounces=6; c.diffuse_bounces=2; c.glossy_bounces=4; c.transmission_bounces=2; c.volume_bounces=0
    c.sample_clamp_indirect=6; c.sample_clamp_direct=0; c.caustics_reflective=False; c.caustics_refractive=False; c.use_adaptive_sampling=True; c.adaptive_threshold=.03; c.use_light_tree=True
    s.render.use_persistent_data=True; s.view_settings.view_transform='Standard'
    return s
class N:
    """tiny node helper"""
    def __init__(s,mat): s.t=mat.node_tree; s.n=s.t.nodes; s.l=s.t.links
    def __call__(s,typ,op=None,**inp):
        x=s.n.new('ShaderNode'+typ)
        if op: 
            for a in('operation','data_type','noise_dimensions','blend_type'):
                if hasattr(x,a):
                    try: setattr(x,a,op);break
                    except TypeError: pass
        for k,v in inp.items():
            i=x.inputs[int(k[1:])] if k[0]=='i' and k[1:].isdigit() else x.inputs[k.replace('_',' ')]
            if isinstance(v,bpy.types.NodeSocket): s.l.new(v,i)
            else: i.default_value=v
        return x
    def m(s,op,a,b=0,c=0): return s('Math',op,i0=a,i1=b,i2=c).outputs[0]
def mat(name): 
    m=bpy.data.materials.new(name); m.use_nodes=True; m.node_tree.nodes.clear(); return m
HAZE=None
def out(k,sh,haze=1.):
    o=k('OutputMaterial')
    if HAZE:
        d,z0,z1,cols=HAZE;g=k('NewGeometry');P=k('SeparateXYZ',Vector=g.outputs['Position']);c=k('CameraData');r=k('ValToRGB',Fac=k('MapRange',i0=P.outputs[2],i1=z0,i2=z1,i3=0.,i4=1.).outputs[0]);e=r.color_ramp.elements
        for i,(q,col) in enumerate(cols):
            x=e[i] if i<2 else e.new(q);x.position=q;x.color=(*col,1)
        n=k('TexNoise',Vector=k('VectorMath','MULTIPLY',i0=g.outputs['Position'],i1=(.012,.004,.02)).outputs[0],Scale=1.,Detail=4.)
        dens=k.m('MULTIPLY',k.m('MULTIPLY_ADD',n.outputs[0],1.5,.3),k.m('MULTIPLY_ADD',k.m('ABSOLUTE',k.m('SUBTRACT',k('MapRange',i0=P.outputs[2],i1=z0,i2=z1,i3=0.,i4=1.).outputs[0],.45)),1.7,.55))
        f=k.m('SUBTRACT',1.,k.m('EXPONENT',k.m('MULTIPLY',k.m('MULTIPLY',c.outputs['View Distance'],dens),-d*haze)));lp=k('LightPath');f=k.m('MULTIPLY',f,k.m('MAXIMUM',lp.outputs['Is Camera Ray'],lp.outputs['Is Glossy Ray']))
        em=k('Emission',Color=r.outputs[0]);x=k('MixShader',i0=f,i1=sh,i2=em.outputs[0]);sh=x.outputs[0]
    k.l.new(sh,o.inputs[0])
def glow(col,st,name='glow'):
    m=mat(name);k=N(m);e=k('Emission',Color=(*col,1),Strength=st);out(k,e.outputs[0]);m['st']=st;return m
def plain(col,rough=.5,metal=0,noise=.25,scale=3,bump=.15):
    m=mat('plain');k=N(m);g=k('NewGeometry');n=k('TexNoise',Vector=g.outputs['Position'],Scale=scale,Detail=8.0,Roughness=.65)
    f=k.m('MULTIPLY_ADD',n.outputs[0],noise*2,1-noise); c=k('VectorMath','SCALE',i0=(*col,)); k.l.new(f,c.inputs['Scale'])
    b=k('Bump',Strength=bump,Distance=.05,Height=n.outputs[0]); r=k.m('MULTIPLY_ADD',n.outputs[0],.3,rough-.15)
    p=k('BsdfPrincipled',Base_Color=c.outputs[0],Roughness=r,Metallic=metal,Normal=b.outputs[0]);out(k,p.outputs[0]);return m
def facade(wall,lit=.35,cw=1.7,ch=3.3,seed=0.,cols=None,st=2.2,warm=.6):
    m=mat('facade');k=N(m);g=k('NewGeometry');P=k('SeparateXYZ',Vector=g.outputs['Position']);Q=k('SeparateXYZ',Vector=g.outputs['Normal'])
    ax=k.m('GREATER_THAN',k.m('ABSOLUTE',Q.outputs[0]),.5); ay=k.m('GREATER_THAN',k.m('ABSOLUTE',Q.outputs[1]),.5)
    u=k.m('ADD',k.m('MULTIPLY',ax,P.outputs[1]),k.m('MULTIPLY',ay,P.outputs[0])); side=k.m('ADD',ax,ay)
    cu=k.m('DIVIDE',u,cw);cv=k.m('DIVIDE',P.outputs[2],ch);fu=k.m('FRACT',cu);fv=k.m('FRACT',cv)
    r=g.outputs['Random Per Island']
    cell=k('CombineXYZ',X=k.m('FLOOR',cu),Y=k.m('FLOOR',cv),Z=k.m('MULTIPLY_ADD',r,91.,seed));w=k('TexWhiteNoise','3D',Vector=cell.outputs[0])
    row=k('CombineXYZ',X=k.m('FLOOR',k.m('DIVIDE',cu,5.)),Y=k.m('FLOOR',cv),Z=k.m('MULTIPLY_ADD',r,37.,seed));w2=k('TexWhiteNoise','3D',Vector=row.outputs[0])
    a=k.m('MULTIPLY',k.m('COMPARE',fu,.5,.36),k.m('COMPARE',fv,.52,.3)); mul=k.m('LESS_THAN',k.m('ABSOLUTE',k.m('SUBTRACT',fu,.5)),.018); a=k.m('MULTIPLY',k.m('MULTIPLY',a,k.m('SUBTRACT',1.,mul)),side)
    v=k.m('MULTIPLY_ADD',w2.outputs[0],.5,k.m('MULTIPLY',w.outputs[0],.5)); on=k.m('LESS_THAN',v,lit*.72+.06)
    ramp=k('ValToRGB');cr=ramp.color_ramp;cr.interpolation='CONSTANT';cols=cols or[(1,.55,.22),(1,.72,.42),(.62,.82,1),(.25,.75,1),(1,.2,.5)]
    pos=[0,.42,.7,.9,.96]
    for i,(q,c) in enumerate(zip(pos,cols)):
        e=cr.elements[i] if i<2 else cr.elements.new(q); e.position=q;e.color=(*c,1)
    s2=k('SeparateColor',Color=w.outputs['Color']);k.l.new(s2.outputs[1],ramp.inputs[0])
    inn=k('TexNoise',Vector=g.outputs['Position'],Scale=2.6,Detail=3.0)
    es=k.m('MULTIPLY',k.m('MULTIPLY',on,st),k.m('MULTIPLY',k.m('MULTIPLY_ADD',fv,1.2,.15),k.m('MULTIPLY',k.m('POWER',inn.outputs[0],1.6),k.m('MULTIPLY_ADD',s2.outputs[2],2.2,.3))))
    n=k('TexNoise',Vector=g.outputs['Position'],Scale=.9,Detail=9.0,Roughness=.7);st1=k('VectorMath','MULTIPLY',i0=g.outputs['Position'],i1=(3.,3.,.12));n2=k('TexNoise',Vector=st1.outputs[0],Scale=1.,Detail=5.0)
    d=k.m('MULTIPLY',k.m('MULTIPLY_ADD',n.outputs[0],1.1,.25),k.m('MULTIPLY_ADD',n2.outputs[0],1.3,.2));c=k('VectorMath','SCALE',i0=(*wall,));k.l.new(d,c.inputs['Scale'])
    b=k('Bump',Strength=.35,Distance=.04,Height=n.outputs[0])
    W=k('BsdfPrincipled',Base_Color=c.outputs[0],Roughness=.62,Normal=b.outputs[0]);G=k('BsdfPrincipled',Base_Color=(.01,.012,.018,1),Roughness=.06,Specular_IOR_Level=.8);E=k('Emission',Color=ramp.outputs[0],Strength=es)
    A=k('AddShader',i0=G.outputs[0],i1=E.outputs[0]);X=k('MixShader',i0=a,i1=W.outputs[0],i2=A.outputs[0]);out(k,X.outputs[0]);return m
def wet(base=(.012,.013,.016),puddle=.5,scale=.35):
    m=mat('wet');k=N(m);g=k('NewGeometry');n=k('TexNoise',Vector=g.outputs['Position'],Scale=scale,Detail=5.0,Roughness=.55);f=k('TexNoise',Vector=g.outputs['Position'],Scale=38.,Detail=4.0)
    pud=k('MapRange',i0=n.outputs[0],i1=puddle-.06,i2=puddle+.07,i3=1.,i4=0.);r=k.m('MULTIPLY_ADD',pud.outputs[0],-.27,.31);h=k.m('MULTIPLY',f.outputs[0],k.m('SUBTRACT',1.05,pud.outputs[0]))
    b=k('Bump',Strength=.42,Distance=.02,Height=h)
    p=k('BsdfPrincipled',Base_Color=(*base,1),Roughness=r,Normal=b.outputs[0],Specular_IOR_Level=.75);out(k,p.outputs[0]);return m
F=np.array([[0,3,2,1],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]])
def boxes(L,material,name='boxes',bevel=0):
    V=[];Q=[]
    for i,(x,y,z,a,b,c) in enumerate(L):
        a,b,c=a/2,b/2,c/2; V+=[(x-a,y-b,z-c),(x+a,y-b,z-c),(x+a,y+b,z-c),(x-a,y+b,z-c),(x-a,y-b,z+c),(x+a,y-b,z+c),(x+a,y+b,z+c),(x-a,y+b,z+c)]; Q+=(F+8*i).tolist()
    me=bpy.data.meshes.new(name);me.from_pydata(V,[],Q);o=bpy.data.objects.new(name,me);o.data.materials.append(material);bpy.context.collection.objects.link(o)
    if bevel: b=o.modifiers.new('b','BEVEL');b.width=bevel;b.segments=2
    return o
def tube(pts,r,material,cyclic=False,smooth=False):
    c=bpy.data.curves.new('t','CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=3;s=c.splines.new('NURBS' if smooth else 'POLY');s.points.add(len(pts)-1)
    for p,q in zip(s.points,pts): p.co=(*q,1)
    s.use_cyclic_u=cyclic
    if smooth: s.use_endpoint_u=True;s.order_u=3
    o=bpy.data.objects.new('t',c);c.materials.append(material);bpy.context.collection.objects.link(o);return o
def text(s,size,loc,rot,material,tube_r=None,depth=.04,align='CENTER'):
    c=bpy.data.curves.new('txt','FONT');c.body=s;c.size=size;c.align_x=align;c.align_y='CENTER';c.font=bpy.data.fonts.load(FONT,check_existing=True)
    if tube_r: c.fill_mode='NONE';c.bevel_depth=tube_r;c.bevel_resolution=2;c.dimensions='3D' if False else c.dimensions
    else: c.extrude=depth
    o=bpy.data.objects.new('txt',c);o.location=loc;o.rotation_euler=rot;c.materials.append(material);bpy.context.collection.objects.link(o);return o
def camera(loc,look,lens=28,shift=(0,0),fstop=None,focus=None):
    c=bpy.data.cameras.new('c');c.lens=lens;c.shift_x,c.shift_y=shift;o=bpy.data.objects.new('c',c);o.location=loc;o.rotation_euler=(Vector(look)-Vector(loc)).to_track_quat('-Z','Y').to_euler();bpy.context.collection.objects.link(o);bpy.context.scene.camera=o
    if fstop: c.dof.use_dof=True;c.dof.aperture_fstop=fstop;c.dof.focus_distance=focus
    return o
def area(loc,look,size,col,power,sy=None):
    l=bpy.data.lights.new('a','AREA');l.energy=power;l.color=col;l.size=size
    if sy: l.shape='RECTANGLE';l.size_y=sy
    o=bpy.data.objects.new('a',l);o.location=loc;o.rotation_euler=(Vector(look)-Vector(loc)).to_track_quat('-Z','Y').to_euler();o.visible_camera=False;bpy.context.collection.objects.link(o);return o
def world(col,st=1.):
    w=bpy.data.worlds.new('w');bpy.context.scene.world=w;w.use_nodes=True;b=w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground');b.inputs[0].default_value=(*col,1);b.inputs[1].default_value=st
def fog(loc,size,dens,aniso=.35,col=(1,1,1)):
    m=mat('fog');k=N(m);v=k('VolumeScatter',Color=(*col,1),Density=dens,Anisotropy=aniso);o=k('OutputMaterial');k.l.new(v.outputs[0],o.inputs[1]);b=boxes([(*loc,*size)],m,'fog');b.visible_shadow=False;return b
def render(path,w,h,spp):
    s=bpy.context.scene;s.render.resolution_x=w;s.render.resolution_y=h;s.cycles.samples=spp;s.render.image_settings.file_format='OPEN_EXR';s.render.image_settings.color_depth='16';s.render.filepath=path+'.exr';bpy.ops.render.render(write_still=True)
    im=bpy.data.images.load(path+'.exr',check_existing=False);a=np.empty(w*h*4,np.float32);im.pixels.foreach_get(a);np.save(path+'.npy',a.reshape(h,w,4)[::-1,:,:3].astype(np.float16));bpy.data.images.remove(im);os.remove(path+'.exr')
