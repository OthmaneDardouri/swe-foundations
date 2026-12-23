from kit import *
from PIL import Image,ImageDraw,ImageFont
cyan,mag,amb,vio=(.04,1,.62),(1,.05,.32),(1,.42,.06),(.42,.16,1)
def hall():
    reset();rnd=random.Random(4);R=rnd.uniform;world((.004,.006,.01));blk=plain((.02,.021,.025),.36,.6,.12,6,.05);mt=plain((.09,.095,.105),.3,.9,.2,9,.05)
    m=mat('floor');k=N(m);g=k('NewGeometry');n=k('TexNoise',Vector=g.outputs['Position'],Scale=2.,Detail=6.);P=k('SeparateXYZ',Vector=g.outputs['Position']);ln=k.m('MAXIMUM',k.m('GREATER_THAN',k.m('FRACT',k.m('DIVIDE',P.outputs[0],.6)),.985),k.m('GREATER_THAN',k.m('FRACT',k.m('DIVIDE',P.outputs[1],.6)),.985))
    p=k('BsdfPrincipled',Base_Color=(.03,.032,.037,1),Roughness=k.m('ADD',k.m('MULTIPLY_ADD',n.outputs[0],.16,.05),k.m('MULTIPLY',ln,.4)),Specular_IOR_Level=.7);out(k,p.outputs[0]);boxes([(0,20,-.05,9,60,.1)],m)
    boxes([(0,20,3.65,9,60,.1),(-4.5,20,1.8,.1,60,3.7),(4.5,20,1.8,.1,60,3.7)],plain((.04,.042,.05),.7))
    front=mat('rack');k=N(front);g=k('NewGeometry');P=k('SeparateXYZ',Vector=g.outputs['Position']);U=k.m('DIVIDE',P.outputs[1],.062);V=k.m('DIVIDE',P.outputs[2],.0445);c=k('CombineXYZ',X=k.m('FLOOR',U),Y=k.m('FLOOR',V));w=k('TexWhiteNoise','3D',Vector=c.outputs[0]);row=k('CombineXYZ',X=k.m('FLOOR',k.m('DIVIDE',P.outputs[1],.66)),Y=k.m('FLOOR',k.m('DIVIDE',V,2.)));w2=k('TexWhiteNoise','3D',Vector=row.outputs[0])
    du=k.m('SUBTRACT',k.m('FRACT',U),.5);dv=k.m('SUBTRACT',k.m('FRACT',V),.5);d=k.m('SQRT',k.m('ADD',k.m('MULTIPLY',du,du),k.m('MULTIPLY',dv,k.m('MULTIPLY',dv,.6))));dot=k.m('MULTIPLY',k.m('LESS_THAN',d,.17),k.m('LESS_THAN',w.outputs[0],k.m('MULTIPLY',w2.outputs[0],.44)))
    sc=k('SeparateColor',Color=w.outputs['Color']);rp=k('ValToRGB',Fac=sc.outputs[0]);e=rp.color_ramp.elements;rp.color_ramp.interpolation='CONSTANT';e[0].color=(.03,1,.55,1);e[1].position=.74;e[1].color=(1,.3,.04,1);x=e.new(.88);x.color=(1,.03,.05,1)
    seam=k.m('GREATER_THAN',k.m('FRACT',k.m('DIVIDE',V,2.)),.93);pp=k('BsdfPrincipled',Base_Color=(.012,.013,.016,1),Roughness=.32,Metallic=.5);E=k('Emission',Color=rp.outputs[0],Strength=k.m('MULTIPLY',dot,26.));A=k('AddShader',i0=pp.outputs[0],i1=E.outputs[0]);out(k,A.outputs[0])
    F_,C,D=[],[],[]
    for sd in(-1,1):
        for i in range(34):
            y=-1+i*.8;C.append((sd*2.15,y,1.12,1.1,.78,2.24));F_.append((sd*1.592,y,1.12,.02,.66,2.05));D+=[(sd*1.585,y-.365,1.12,.03,.05,2.2),(sd*1.585,y+.365,1.12,.03,.05,2.2)]
            if rnd.random()<.3: D.append((sd*1.57,y,R(.6,1.9),.02,.62,.13))
    boxes(C,blk,bevel=.006);boxes(F_,front);boxes(D,mt,bevel=.004)
    cy=glow((.45,1,.8),7);
    for i in range(12): boxes([(0,.6+i*2.6,3.56,.16,1.7,.03)],cy)
    for sd in(-1,1): tube([(sd*1.56,-2,.03),(sd*1.56,40,.03)],.012,glow(cyan,20)); boxes([(sd*1.9,20,2.75,.5,60,.04),(sd*1.66,20,2.8,.02,60,.12),(sd*2.14,20,2.8,.02,60,.12)],mt)
    cb=[plain(c,.45,0,.1) for c in((.01,.12,.3),(.02,.02,.02),(.35,.12,.01),(.02,.18,.2))]
    for i in range(34):
        sd=rnd.choice((-1,1));x=sd*(1.9+R(-.2,.2));tube([(x+R(-.03,.03),y,2.79+R(0,.07)) for y in np.arange(-2,34,1.6)],.013,rnd.choice(cb),smooth=True)
    for i in range(20):
        sd=rnd.choice((-1,1));y=R(1,18);tube([(sd*1.72,y,2.8),(sd*1.62,y+.02,2.6),(sd*1.6,y+R(-.1,.1),2.3)],.011,rnd.choice(cb),smooth=True)
    boxes([(0,30.2,1.8,9,.2,3.7)],blk);boxes([(0,30,1.3,1.8,.05,2.5)],glow((1,.05,.03),7));area((0,29,1.4),(0,10,.8),1.8,(1,.05,.03),420)
    fog((0,16,1.8),(8.8,40,3.5),.05,.3);camera((.35,-1.6,1.25),(-.1,20,1.25),24,(-.1,.02))
def blocks():
    reset();rnd=random.Random(9);R=rnd.uniform;world((.012,.007,.018));con=plain((.2,.19,.2),.62,0,.32,1.6,.4);con2=plain((.12,.115,.125),.55,0,.3,2.2,.35);dk=plain((.02,.02,.025),.3,.5)
    boxes([(0,20,-.1,120,120,.2)],wet((.01,.01,.014),.62,.12));m=glow(mag,17);m2=glow(cyan,14);A,B,S=[],[],[]
    WN=[]
    for c,q0 in(((1,.45,.16),1.5),((1,.6,.32),.8),((.4,.7,1),1.),((1,.5,.2),.45)):
        M=mat('w');k=N(M);g=k('NewGeometry');n=k('TexNoise',Vector=g.outputs['Position'],Scale=1.3,Detail=3.);P=k('SeparateXYZ',Vector=g.outputs['Position']);bl=k.m('GREATER_THAN',k.m('FRACT',k.m('MULTIPLY',P.outputs[2],6.)),.22);e=k('Emission',Color=(*c,1),Strength=k.m('MULTIPLY',k.m('MULTIPLY',k.m('POWER',n.outputs[0],1.5),k.m('MULTIPLY_ADD',bl,.85,.15)),q0*5));out(k,e.outputs[0]);WN.append(M)
    H={}
    for ix in range(-5,8):
        for iy in range(0,8):
            h=max(1,int(1+4.6*math.exp(-((ix-2.2)**2)/7-((iy-3.5)**2)/9)+R(-.8,1.3)));H[ix,iy]=h
            for z in range(h):
                if rnd.random()<.07 and z: break
                ox,oy=(R(-.5,.5),R(-.5,.5)) if z else(0,0);x,y,zz=ix*3.3+ox,8+iy*3.3+oy,1.5+z*3.05;(A if rnd.random()<.6 else B).append((x,y,zz,3.0,3.0,2.72));S.append((x,y,zz+1.45,2.7,2.7,.2))
                if rnd.random()<.42:
                    c=m if rnd.random()<.75 else m2;q=1.54;e=zz-1.3;tube([(x-q,y+q,e),(x-q,y-q,e),(x+q,y-q,e)],.028,c)
                    if rnd.random()<.4: tube([(x-q,y-q,e),(x-q,y-q,zz+1.34)],.028,c)
                if rnd.random()<.45: boxes([(x+R(-.6,.6),y-1.51,zz,R(.7,1.7),.05,R(.7,1.7))],rnd.choice(WN))
                if rnd.random()<.4: boxes([(x-1.51,y+R(-.6,.6),zz,.05,R(.6,1.5),R(.8,1.8))],dk)
    boxes(A,con,bevel=.035);boxes(B,con2,bevel=.035);boxes(S,dk)
    for i in range(7): x=R(-12,18);tube([(x,R(5,9),.04),(x,34,.04)],.02,m2 if i%3==0 else m)
    fog((3,25,12),(80,70,26),.009,.4,(1,.85,.95));area((-16,-2,24),(5,18,3),3,(1,.42,.62),5200);area((40,20,14),(6,18,4),6,(.22,.45,1),5200)
    camera((-11,-7,4.6),(5,18,6.2),27,(-.08,0))
def screen(path,kind,w=900,h=560):
    im=Image.new('RGB',(w,h),(9,11,17));d=ImageDraw.Draw(im);f=lambda s:ImageFont.truetype('/usr/share/fonts/opentype/inter/Inter-Medium.otf',s);rnd=random.Random(kind)
    if kind==0:
        d.rectangle((0,0,170,h),fill=(15,18,27));[d.rounded_rectangle((22,60+i*46,140,82+i*46),5,fill=(255,178,60) if i==1 else(44,51,70)) for i in range(8)];d.text((200,26),'Machine 42',font=f(34),fill=(240,240,245))
        for i,(a,b) in enumerate((('61.4°','temperature'),('0.8','vibration'),('99.95%','uptime'))): d.rounded_rectangle((200+i*230,90,412+i*230,190),10,fill=(20,24,36));d.text((216+i*230,102),a,font=f(38),fill=(255,190,90));d.text((216+i*230,152),b,font=f(18),fill=(130,140,165))
        v=300;P=[]
        for x in range(200,880,6): v+=rnd.uniform(-9,9)+(330-v)*.05+(-30 if 600<x<650 else 0);P.append((x,v+40))
        [d.line((200,y,880,y),fill=(30,35,50)) for y in range(230,480,50)];d.polygon(P+[(878,480),(200,480)],fill=(60,38,14));d.line(P,fill=(255,170,50),width=5);[d.rectangle((200+i*34,540-rnd.randint(8,44),222+i*34,540),fill=(60,170,230)) for i in range(20)]
    else:
        y=24;cols=[(255,130,170),(130,200,255),(255,205,110),(170,240,190),(200,205,220)]
        while y<h-20:
            x=60+rnd.choice((0,0,36,36,72));d.text((18,y-3),str(y//22),font=f(14),fill=(70,78,98))
            for i in range(rnd.choice((0,2,3,4,5,6))): L=rnd.randint(24,120);d.rounded_rectangle((x,y,x+L,y+11),4,fill=rnd.choice(cols));x+=L+12
            y+=22
    im.save(path)
def desk():
    reset();rnd=random.Random(3);R=rnd.uniform;world((.006,.007,.013));wood=plain((.045,.03,.022),.3,0,.35,5,.05);blk=plain((.015,.015,.018),.35,.2,.1);wall=plain((.07,.065,.07),.8,0,.2);mt=plain((.12,.12,.13),.3,.9,.1)
    boxes([(0,.1,.72,3.4,.95,.045)],wood,bevel=.008);boxes([(-1.6,.1,.35,.05,.8,.7),(1.6,.1,.35,.05,.8,.7)],blk);boxes([(0,0,-.02,12,10,.04)],plain((.03,.028,.03),.35))
    boxes([(-4.2,1.7,1.6,4.4,.2,3.6),(4.6,1.7,1.6,3.4,.2,3.6),(0,1.7,.3,6,.2,.9),(0,1.7,3.3,6,.2,.5)],wall);boxes([(x,1.66,1.95,.05,.08,2.4) for x in(-1.98,-.35,1.3,2.9)]+[(.4,1.66,.78,5,.14,.06)],blk)
    gl=mat('glass');k=N(gl);g=k('NewGeometry');n=k('TexVoronoi',Vector=k('VectorMath','MULTIPLY',i0=g.outputs['Position'],i1=(1.,1.,.7)).outputs[0],Scale=26.);dr=k('MapRange',i0=n.outputs['Distance'],i1=.0,i2=.3,i3=1.,i4=0.);b=k('Bump',Strength=.8,Distance=.02,Height=dr.outputs[0]);t=k('BsdfTransparent',Color=(.86,.9,.95,1));gs=k('BsdfGlossy',Roughness=.05,Normal=b.outputs[0]);rf=k('BsdfRefraction',Roughness=.02,IOR=1.3,Normal=b.outputs[0]);x=k('MixShader',i0=k.m('MULTIPLY',dr.outputs[0],.5),i1=t.outputs[0],i2=rf.outputs[0]);y=k('MixShader',i0=.07,i1=x.outputs[0],i2=gs.outputs[0]);out(k,y.outputs[0]);boxes([(.4,1.72,1.95,5,.012,2.4)],gl)
    L={}
    for i in range(260):
        c=rnd.choice(((1,.5,.15),(1,.5,.15),(1,.65,.35),(.05,1,.6),(1,.06,.12),(1,.06,.3)));L.setdefault(c,[]).append((R(-26,30),R(30,60),R(-13,15)-abs(R(0,6)),R(.12,.34),.1,R(.12,.34)))
    for c,l in L.items(): boxes(l,glow(c,34))
    boxes([(R(-34,38),62+R(0,6),R(-14,-2),R(5,10),5,R(16,36)) for _ in range(16)],facade((.02,.02,.03),.3,1.6,2.6,seed=2.,st=3.))
    for i,(x,rz,kind,w) in enumerate(((-.42,.12,1,.84),(.5,-.1,0,.98))):
        p=f'/tmp/scr{kind}.png';screen(p,kind);h=w*.622;M=mat('scr');k=N(M);im=k('TexImage',Vector=k('TexCoord').outputs['UV']);im.image=bpy.data.images.load(p);e=k('Emission',Color=im.outputs[0],Strength=2.6);gg=k('BsdfGlossy',Color=(.04,.04,.04,1),Roughness=.12);a=k('AddShader',i0=e.outputs[0],i1=gg.outputs[0]);out(k,a.outputs[0])
        me=bpy.data.meshes.new('s');me.from_pydata([(-w/2,-.022,-h/2),(w/2,-.022,-h/2),(w/2,-.022,h/2),(-w/2,-.022,h/2)],[],[(0,1,2,3)]);uv=me.uv_layers.new();[setattr(uv.data[j],'uv',q) for j,q in enumerate(((0,0),(1,0),(1,1),(0,1)))];me.materials.append(M);o=bpy.data.objects.new('s',me);bpy.context.collection.objects.link(o);f=boxes([(0,0,0,w+.03,.04,h+.03),(0,.05,-h/2-.1,.06,.03,.26)],blk,bevel=.006);ft=boxes([(0,.04,-h/2-.225,.3,.2,.012)],mt,bevel=.003)
        for q in(o,f,ft): q.location=(x,.22,1.2 if w<.9 else 1.23);q.rotation_euler=(0,0,rz)
    boxes([(.02,-.2,.755,.44,.14,.016)],blk,bevel=.005);K=[(-.185+c*.0285,-.255+r*.0265,.767,.0245,.0225,.008) for r in range(5) for c in range(14)];boxes(K,plain((.05,.05,.055),.4),bevel=.002);boxes([(.38,-.2,.757,.062,.105,.026)],blk,bevel=.012)
    def ring(x,y,z0,prof,m,n=36):
        V=[(x+math.cos(a)*r,y+math.sin(a)*r,z0+z) for r,z in prof for a in np.linspace(0,2*math.pi,n,False)];Q=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(len(prof)-1) for j in range(n)];me=bpy.data.meshes.new('r');me.from_pydata(V,[],Q);me.materials.append(m);[setattr(p,'use_smooth',True) for p in me.polygons];o=bpy.data.objects.new('r',me);bpy.context.collection.objects.link(o)
    ring(-.42,-.2,.745,[(.001,0),(.036,0),(.04,.01),(.041,.095),(.037,.095),(.036,.02),(.001,.02)],plain((.3,.29,.28),.25,0,.05));boxes([(-1.12,.0,.755+i*.028,.24-.01*i,.17,.026) for i in range(4)],plain((.18,.05,.03),.6),bevel=.003)
    boxes([(1.28,-.02,.752,.21,.29,.012)],plain((.5,.48,.44),.7,0,.1));tube([(1.24,-.12,.764),(1.36,.03,.764)],.004,blk)
    ring(1.3,.33,.745,[(.001,0),(.07,0),(.07,.012),(.012,.016)],mt);tube([(1.3,.33,.75),(1.34,.33,1.15),(1.12,.28,1.38)],.008,mt,smooth=True);ring(1.1,.27,1.3,[(.02,.1),(.035,.09),(.085,.0)],blk);boxes([(1.1,.27,1.31,.06,.06,.02)],glow((1,.5,.18),60))
    area((1.1,.26,1.29),(1.05,.15,.7),.09,(1,.5,.2),9);area((2.6,-1.6,2.5),(0,.2,.8),.8,(1,.45,.2),26);area((-2.6,-.6,2.3),(0,.2,.8),1.,(.05,1,.55),22);area((.4,1.5,2.6),(0,.1,.75),1.6,(.6,.3,.9),14);[tube([(x,.5,.78),(x+R(-.1,.1),.62,.6),(x+R(-.3,.3),.6,.25),(x+R(-.5,.5),.7,.02)],.009,blk,smooth=True) for x in np.arange(-1.2,1.3,.17)];tube([(-1.95,1.6,3.05),(2.85,1.6,3.05)],.018,glow((1,.04,.1),22));camera((-.75,-2.35,1.62),(.02,.4,1.1),30,(-.12,.0),1.1,2.75)
import kit
def sky():
    reset();rnd=random.Random(21);R=rnd.uniform;kit.HAZE=(.0034,-20,190,[(0,(.05,.3,.17)),(.16,(.05,.07,.07)),(.4,(.16,.035,.05)),(.7,(.5,.07,.04)),(1,(.95,.2,.07))]);world((.75,.13,.055),.8);T=[facade((.05,.045,.06),.4,2.4,3.6,seed=float(i),st=3.4,cols=[(1,.5,.18),(1,.7,.4),(.6,.8,1),(.5,.3,1),(1,.2,.45)]) for i in range(3)];dk=plain((.03,.03,.036),.5);B=[[],[],[]];rf=[]
    boxes([(0,260,-.5,900,900,1)],wet((.01,.01,.014),.55,.05))
    for ix in range(-11,12):
        for iy in range(-1,21):
            if ix in(0,) : continue
            cx,cy=ix*34+(6 if ix>0 else -6),iy*36;c=math.exp(-((cx-70)**2)/16000-((cy-330)**2)/40000)
            for sx in(-1,1):
                for sy in(-1,1):
                    if rnd.random()<.1: continue
                    h=R(14,42)+c*R(20,175)+(R(0,40) if rnd.random()<.12 else 0);w,d=R(9,13),R(9,14)
                    if cy<30 and h>34: h=R(12,30)
                    x,y=cx+sx*6.6,cy+sy*7.2;t=rnd.randrange(3);B[t].append((x,y,h/2,w,d,h));z=h
                    if h>50: 
                        for q in(.72,.45): hh=h*R(.08,.16);B[t].append((x,y,z+hh/2,w*q,d*q,hh));z+=hh
                        rf.append((x,y,z+7,.35,.35,14))
                    else: rf+=[(x+R(-3,3),y+R(-3,3),h+.8,R(1.4,3.4),R(1.4,3.4),R(1,2.6)) for _ in range(3)]
    for i in range(3): boxes(B[i],T[i])
    boxes(rf,dk);red,wh=glow((1,.07,.02),30),glow((1,.72,.4),24);v1,v2,v3=glow(vio,26),glow(mag,22),glow(cyan,22)
    for ln in(-2.2,-.8): boxes([(ln,y,.35,.22,R(1.2,3.4),.12) for y in np.cumsum([R(4,13) for _ in range(85)])-40],red)
    for ln in(1.1,2.5): boxes([(ln,y,.35,.22,R(1.2,3.2),.12) for y in np.cumsum([R(4,12) for _ in range(90)])-40],wh)
    for iy in range(0,20,1): boxes([(R(-370,380),iy*36+18+rnd.choice((-1,1)),.4,R(1.4,3),.25,.12) for _ in range(38)],rnd.choice((red,wh,wh)))
    boxes([(s*4.6,y,3.6,.12,.12,7) for s in(-1,1) for y in range(-20,420,16)],dk);boxes([(s*4.1,y,7.1,.9,.25,.08) for s in(-1,1) for y in range(-20,420,16)],glow((1,.6,.25),34))
    big=sorted([b for q in B for b in q if b[5]>60 and b[1]<420],key=lambda b:-b[5])[:26]
    for i,(x,y,z,w,d,h) in enumerate(big): g=(v1,v2,v3)[i%3];a,b=w/2+.15,d/2+.15;[tube([(x+p*a,y-b,h*.35),(x+p*a,y-b,h)],.16,g) for p in((-1,1) if i%2 else(1,))];tube([(x-a,y-b,h-.4),(x+a,y-b,h-.4)],.16,g)
    boxes([(60,640,60,300,60,420),(-190,600,40,120,80,300)],T[0]);area((60,480,230),(60,250,20),160,(1,.16,.06),1500000);area((0,120,-2),(0,150,60),60,(.1,1,.4),60000,300);camera((-3,-58,52),(26,200,26),27,(-.12,-.02))
if __name__=='__main__':
    a=sys.argv[sys.argv.index('--')+1:];globals()[a[1]]();render(a[0],int(a[2]),int(a[3]),int(a[4]))
