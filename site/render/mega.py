import kit
from kit import *
import os
PAL=os.environ.get('PAL','C')
# signs: grn teal red amb mag cy | haze from the ground to the sky | sky | light: below, far below, sky, side | hologram
HUE={'A':(((.1,.42,1),(.04,.72,1),(.7,.07,1),(1,.42,.75),(1,.04,.5),(.05,.62,1)),((.06,.2,.95),(.03,.08,.34),(.04,.045,.11),(.15,.045,.34),(.5,.11,1)),(.27,.06,.5),((.1,.35,1),(.08,.3,1),(.5,.1,1),(.7,.25,1))),
'B':(((.05,.6,1),(.1,.85,1),(.25,.2,1),(.55,.8,1),(.55,.12,1),(.05,.7,1)),((.2,.08,.95),(.07,.05,.34),(.03,.05,.13),(.03,.1,.4),(.06,.36,1.05)),(.04,.19,.55),((.3,.12,1),(.2,.12,1),(.06,.35,1),(.2,.5,1))),
'C':(((.3,.3,1),(.35,.5,1),(1,.05,.45),(1,.45,.6),(1,.04,.6),(.15,.45,1)),((.36,.06,1),(.12,.03,.36),(.06,.03,.12),(.28,.03,.26),(1,.1,.55)),(.5,.05,.28),((.42,.1,1),(.35,.1,1),(1,.09,.5),(1,.2,.6)))}[PAL]
grn,teal,red,amb,mag,cy=HUE[0]
def build(on=1,cam='hero'):
    s=reset();rnd=random.Random(5);R=rnd.uniform
    kit.HAZE=(.0088,-40,300,list(zip((0,.2,.36,.58,1),HUE[1])))
    world(HUE[2],.8);k=1 if on else 0
    cols=[(1,.5,.16),(1,.66,.34),(.35,1,.6),(.3,.8,1),(1,.12,.18)]
    T=[facade((.05,.05,.052),.3,1.5,2.9,seed=float(i*7+1),st=1.9,cols=cols) for i in range(2)]+[facade((.062,.045,.04),.22,2.6,3.6,seed=33.,st=2.3,cols=cols)]
    rust=plain((.085,.05,.035),.6,.5,.45,1.4,.4);steel=plain((.055,.06,.065),.42,.85,.35,2.,.3);dark=plain((.016,.017,.02),.5,.4,.3,2.,.3);conc=plain((.075,.073,.075),.75,0,.4,.5,.5)
    B=[[],[],[]];C=[];D=[];S=[];rows=[];big=[]
    def tower(x,y,w,d,z0,h,t,det=1.):
        """a mass with set-backs, then hundreds of parts bolted on the side that faces us"""
        B[t].append((x,y,z0+h/2,w,d,h));sd=1 if x<0 else -1
        for _ in range(int(h/11*det)):
            a,b,c=R(2,8),R(4,min(d,16)),R(4,22);z=R(z0+5,z0+h-5);yy=y+R(-d/2+b/2,d/2-b/2);xx=x+sd*(w/2+a/2-.6);(B[rnd.randrange(3)] if rnd.random()<.62 else C).append((xx,yy,z,a,b,c));S.append((xx+sd*.2,yy,z-c/2-.15,a+.6,b+.6,.35))
        for _ in range(int(h/2.2*det)):
            a,b,c=R(.5,2.2),R(.7,3.6),R(.6,2.6);D.append((x+sd*(w/2+a/2),y+R(-d/2,d/2),R(z0,z0+h),a,b,c))
        for _ in range(int(h/7*det)):
            a,c=R(1.,4),R(.8,2.4);D.append((x+R(-w/2,w/2),y-d/2-a/2,R(z0,z0+h),R(1,4),a,c))
        for z in np.arange(z0+8,z0+h,R(9,16)): S.append((x+sd*(w/2+.7),y,z,1.7,d*.96,.3));rows.append((x+sd*(w/2+1.5),y,z+.75,d*.96))
        big.append((x,y,w,d,z0,h,sd))
    for sd in(-1,1):
        y=14
        while y<330:
            d=R(20,34);w=R(22,40);gap=25+R(0,8)+(3 if y<60 else 0);tower(sd*(gap+w/2),y+d/2,w,d-1.5,-90,R(230,430),rnd.randrange(3),1. if y<170 else .35);y+=d
    for _ in range(9): tower(R(-55,60),R(360,520),R(26,48),30,-90,R(260,470),rnd.randrange(3),.12)
    for i in range(3): boxes(B[i],T[i])
    boxes(C,conc);boxes(D,steel,bevel=0);boxes(S,dark)
    boxes([(x,y,z-dz,.05,L,.05) for x,y,z,L in rows if y<150 for dz in(0,.4)],steel)
    boxes([(0,150,-96,120,420,2)],wet((.01,.02,.014),.55,.05))
    # pipes, from thin to enormous
    for x,y,w,d,z0,h,sd in big:
        if y>190: continue
        for _ in range(7):
            r=rnd.choice((.12,.18,.3,.55,.95));yy=y+R(-d/2,d/2);xx=x+sd*(w/2+r+R(0,.5));za,zb=sorted((R(z0+40,z0+h*.8),R(z0+40,z0+h*.8)));P=[(xx,yy,za),(xx,yy,zb)]
            if rnd.random()<.6: P+=[(xx,yy+R(3,9)*rnd.choice((-1,1)),zb)];P.append((xx,P[-1][1],zb+R(5,30)))
            tube(P,r,rnd.choice((rust,steel,dark)));boxes([(xx,yy,z,r*2.7,r*2.7,.35) for z in np.arange(za,zb,7)],dark)
    # bridges across the gap
    gl=[]
    for y,z,h in((58,14,4),(112,-2,6),(150,128,8),(190,52,7),(232,150,9),(250,20,9)):
        boxes([(0,y,z,76,R(4,7),h)],T[rnd.randrange(3)]);boxes([(0,y-3.6,z-h/2-.3,76,1.,.5),(0,y-3.6,z+h/2+.3,76,1.,.5)],dark);boxes([(xx,y-3.7,z,.35,.35,h+1) for xx in range(-30,31,4)],steel);tube([(-31,y-4.1,z-h/2-.6),(31,y-4.1,z-h/2-.6)],.1,glow(rnd.choice((teal,red,amb)),16*k+.05))
    # cables
    for _ in range(46):
        y=R(26,150);z=R(-10,120);a=(-25,y,z);b=(25,y+R(-22,22),z+R(-16,16));sag=R(2,9);tube([(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t-sag*4*t*(1-t)) for t in np.linspace(0,1,14)],R(.04,.13),dark)
    # giant fans, lit from inside
    def fan(x,y,z,r,c,yaw,st=9):
        e=bpy.data.objects.new('e',None);bpy.context.collection.objects.link(e);e.location=(x,y,z);e.rotation_euler=(0,0,yaw);O=[]
        def ring(r0,r1,dep,m,yy=0):
            n=64;V=[];Q=[]
            for i in range(n):
                a=2*math.pi*i/n
                for rr,dd in((r0,0),(r1,0),(r1,dep),(r0,dep)): V.append((rr*math.cos(a),yy+dd,rr*math.sin(a)))
            for i in range(n): 
                p,q=i*4,((i+1)%n)*4;Q+=[(p+j,p+(j+1)%4,q+(j+1)%4,q+j) for j in range(4)]
            me=bpy.data.meshes.new('ring');me.from_pydata(V,[],Q);me.materials.append(m);o=bpy.data.objects.new('ring',me);bpy.context.collection.objects.link(o);O.append(o)
        ring(r,r*1.16,3.,steel);ring(r*.95,r,2.2,rust,.5);ring(0.01,r*.17,1.6,dark,-.2)
        V=[];Q=[]
        for i in range(9):
            a=2*math.pi*i/9;b=a+.42
            V+=[(r*.14*math.cos(a),.4,r*.14*math.sin(a)),(r*.93*math.cos(a+.1),.2,r*.93*math.sin(a+.1)),(r*.93*math.cos(b+.1),1.5,r*.93*math.sin(b+.1)),(r*.14*math.cos(b+.3),1.4,r*.14*math.sin(b+.3))];Q.append(tuple(range(i*4,i*4+4)))
        me=bpy.data.meshes.new('bl');me.from_pydata(V,[],Q);me.materials.append(dark);o=bpy.data.objects.new('bl',me);bpy.context.collection.objects.link(o);O.append(o)
        O.append(boxes([(0,-.6,zz,r*2.1,.18,.18) for zz in np.linspace(-r*.8,r*.8,7)]+[(xx,-.7,0,.18,.18,r*2.05) for xx in np.linspace(-r*.8,r*.8,7)],steel))
        m=mat('core');q=N(m);g=q('NewGeometry');n=q('TexNoise',Vector=g.outputs['Position'],Scale=.35,Detail=5.);em=q('Emission',Color=(*c,1),Strength=q.m('MULTIPLY',q.m('POWER',n.outputs[0],1.4),st*2.4*(k*.8+.2)));kit.out(q,em.outputs[0]);me=bpy.data.meshes.new('disc');me.from_pydata([(r*1.02*math.cos(a),2.6,r*1.02*math.sin(a)) for a in np.linspace(0,2*math.pi,48,False)],[],[tuple(range(48))]);me.materials.append(m);o=bpy.data.objects.new('disc',me);bpy.context.collection.objects.link(o);O.append(o)
        O.append(boxes([(0,3.4,0,r*2.7,1.6,r*2.7)],conc))
        for o in O:o.parent=e
    fan(-19,74,46,10,amb,-.72,5);fan(20,128,70,15,red,.6,5);fan(-19,158,112,13,teal,-.6,4)
    # signs and screens
    def sign(t,x,y,z,c,sz,st=20,vert=True,yaw=0,frame=None):
        n=len(t);w,h=(sz*1.35,n*sz*1.03+.7) if vert else (n*sz*.74+1.2,sz*1.7);e=bpy.data.objects.new('e',None);bpy.context.collection.objects.link(e);e.location=(x,y,z);e.rotation_euler=(0,0,yaw);O=[boxes([(0,0,0,w,.5,h),(0,.5,0,w*.6,.6,h*.8)],dark,bevel=.08)];g=glow(c,st*k+.03);g2=glow(frame or c,st*.5*k+.02)
        if vert: O+=[text(l,sz*1.02,(0,-.34,h/2-.35-sz*(.5+i*1.03)),(math.pi/2,0,0),g,.036*sz) for i,l in enumerate(t)]
        else: O.append(text(t,sz,(0,-.34,0),(math.pi/2,0,0),g,.036*sz))
        a,b=w/2-.12,h/2-.12;O.append(tube([(-a,-.3,-b),(a,-.3,-b),(a,-.3,b),(-a,-.3,b)],.028*sz,g2,True))
        for o in O:o.parent=e
    sign('CACHE',19,62,50,mag,3.3,22,frame=cy);sign('STATE',-17,104,78,cy,4.2,24,frame=mag);sign('QUEUE',16.5,100,34,teal,3.4,24,frame=amb);sign('DEPLOY',-16,134,40,amb,4.,26);sign('API',-18.5,56,30,grn,2.8,22,frame=grn);sign('LOG',14.5,176,104,red,6.,30);sign('SQL',11.5,186,48,cy,6,30);sign('NODE',-13.5,206,104,red,7,32)
    sign('EVERYTHING FAILS',0,146,129,red,5.4,34,False)
    # a huge projected screen
    def holo(x,y,z,w,h,yaw,c1,c2,seed):
        m=mat('holo');q=N(m);t=q('TexCoord');P=q('SeparateXYZ',Vector=t.outputs['Object']);ln=q.m('MULTIPLY_ADD',q.m('SINE',q.m('MULTIPLY',P.outputs[2],9.)),.3,.7);v=q('TexWave',Vector=q('VectorMath','ADD',i0=t.outputs['Object'],i1=(seed,0,seed)).outputs[0],Scale=.09,Distortion=9.,Detail=3.);v.wave_type='RINGS';r=q('ValToRGB',Fac=v.outputs[1]);e=r.color_ramp.elements;e[0].color=(*[a*.05 for a in c1],1);e[0].position=.35;e[1].color=(*c1,1);e[1].position=.8;x3=e.new(.97);x3.color=(*c2,1)
        em=q('Emission',Color=r.outputs[0],Strength=q.m('MULTIPLY',ln,2.6*k+.02));tr=q('BsdfTransparent');mx=q('MixShader',i0=.62,i1=tr.outputs[0],i2=em.outputs[0]);kit.out(q,mx.outputs[0]);o=boxes([(0,0,0,w,.05,h)],m);o.location=(x,y,z);o.rotation_euler=(0,0,yaw)
    holo(21,92,96,17,34,.6,HUE[0][4],(.8,.8,1),3.);holo(-20,118,20,15,20,-.6,HUE[0][1],(.8,.9,1),8.)
    # traffic in the air
    w1,r1=glow((1,.8,.5),46*(k*.7+.3)),glow((1,.05,.25),46*(k*.7+.3));body=[];hw=[];rl=[]
    for x,z,dr in((-6,30,1),(-2.5,33,-1),(5,56,1),(8,60,-1),(-8,84,1),(2,14,-1),(6,104,1)):
        y=R(24,40)
        while y<330: 
            y+=R(5,20)*(1+y/160);zz=z+R(-1,1);xx=x+R(-.8,.8);body.append((xx,y,zz,1.9,4.2,1.));(rl if dr>0 else hw).extend([(xx+q,y-2.15,zz,.42,.1,.2) for q in(-.62,.62)])
    boxes(body,dark,bevel=.25);boxes(hw,w1);boxes(rl,r1)
    # lamps on everything
    L=[[],[],[],[]]
    for x,y,w,d,z0,h,sd in big:
        for _ in range(int(h/5)): L[rnd.choice((0,0,1,2,3))].append((x+sd*(w/2+R(.4,2.6)),y+R(-d/2,d/2),R(z0+20,z0+h),.22,R(.2,1.8),.16))
    for l,c in zip(L,(amb,teal,red,cy)): boxes(l,glow(c,24*k+.1))
    for x,y,w,d,z0,h,sd in big:
        if y>62 and rnd.random()<.6: tube([(x+sd*(w/2+.4),y-d/2,z0+R(60,120)),(x+sd*(w/2+.4),y-d/2,z0+h*R(.6,.95))],.12,glow(rnd.choice((mag,cy,red,teal)),18*k+.05))
    # where we stand: a wet steel gantry, a rail, one person
    zc=38;fl=mat('grid');q=N(fl);g=q('NewGeometry');n=q('TexNoise',Vector=g.outputs['Position'],Scale=1.3,Detail=6.);P=q('SeparateXYZ',Vector=g.outputs['Position']);sm=q.m('MAXIMUM',q.m('GREATER_THAN',q.m('FRACT',q.m('DIVIDE',P.outputs[0],1.6)),.975),q.m('GREATER_THAN',q.m('FRACT',q.m('DIVIDE',P.outputs[1],2.2)),.98));pd=q('MapRange',i0=n.outputs[0],i1=.44,i2=.56,i3=.42,i4=.045);b=q('Bump',Strength=.3,Distance=.03,Height=q.m('SUBTRACT',n.outputs[0],sm));p=q('BsdfPrincipled',Base_Color=(.025,.027,.03,1),Metallic=.7,Roughness=pd.outputs[0],Normal=b.outputs[0]);kit.out(q,p.outputs[0])
    boxes([(3,5.5,zc-.15,26,13,.3)],fl);boxes([(3,12,zc-.5,26,.5,1.)],rust);boxes([(x,11.8,zc+.55,.08,.08,1.1) for x in np.arange(-10,17,1.6)]+[(3,11.8,zc+z,26,.07,.07) for z in(.55,1.1)],steel)
    tube([(-9.6,12.6,zc-6),(-9.6,12.6,zc+4.4),(-9.6,8,zc+4.4),(-9.6,-6,zc+4.4)],.42,rust);tube([(-8.4,12.6,zc-6),(-8.4,12.6,zc+3.3),(-8.4,-6,zc+3.3)],.2,steel);boxes([(13.6,10.6,zc+1.2,2.2,2,2.4),(13.6,9.5,zc+1.6,1.5,.06,.5)],steel,bevel=.05);boxes([(13.2,9.45,zc+1.95,.5,.04,.12)],glow(red,30*k+.1));tube([(14.3,10.6,zc+2.4),(14.3,10.6,zc+8.5)],.05,steel);boxes([(14.3,10.6,zc+8.5,.16,.16,.16)],glow(red,60*k+.1))
    def lathe(pr,x,y,z,m,sx=1.,sy=1.,n=24):
        V=[(x+math.cos(a)*r*sx,y+math.sin(a)*r*sy,z+h) for r,h in pr for a in np.linspace(0,2*math.pi,n,False)];Q=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(len(pr)-1) for j in range(n)];me=bpy.data.meshes.new('l');me.from_pydata(V,[],Q);me.materials.append(m);[setattr(f,'use_smooth',True) for f in me.polygons];o=bpy.data.objects.new('l',me);bpy.context.collection.objects.link(o);return o
    px,py=1.5,10.6;coat=plain((.02,.02,.024),.42,.1,.3,6.,.2)
    lathe([(.27,.32),(.25,.6),(.2,.95),(.215,1.2),(.245,1.38),(.2,1.47),(.09,1.52)],px,py,zc,coat,1.,.62);lathe([(.06,1.5),(.13,1.55),(.145,1.66),(.13,1.76),(.07,1.83),(.005,1.85)],px,py,zc,coat,.92,1.05)
    boxes([(px-.11,py,zc+.18,.13,.17,.4),(px+.12,py+.05,zc+.18,.13,.17,.4)],coat,bevel=.03);tube([(px-.24,py,zc+1.36),(px-.33,py+.02,zc+1.08),(px-.29,py+.12,zc+.84)],.062,coat,smooth=True);tube([(px+.24,py,zc+1.36),(px+.33,py+.02,zc+1.08),(px+.29,py+.12,zc+.84)],.062,coat,smooth=True);tube([(px+.1,py-.17,zc+1.62),(px+.14,py-.12,zc+1.66)],.012,glow(cy,40*k+.1))
    # light: poison from below, fire from above
    area((0,70,-70),(0,72,40),46,HUE[3][0],150000*(k*.75+.25),150);area((0,210,-60),(0,200,60),60,HUE[3][1],240000*(k*.75+.25),120);area((10,230,330),(0,120,60),120,HUE[3][2],900000);area((24,40,150),(-6,60,50),20,HUE[3][3],60000);area((3,-14,zc+9),(4,10,zc+1),6,(.35,.5,.8),160)
    if cam=='hero': camera((-2.2,-1.2,zc+1.75),(2.4,60,zc+20),17.5,(-.09,.0))
    else: camera((-7,26,20),(3.5,110,72),19,(-.05,.0))
if __name__=='__main__':
    a=sys.argv[sys.argv.index('--')+1:];build(int(a[1]),a[5] if len(a)>5 else 'hero');render(a[0],int(a[2]),int(a[3]),int(a[4]))
