"""Blender 4.x: blender -b -t 8 -P tools/render-village-people.py
Outputs 12 transparent strips in /tmp/bomblink-people. Pack with pack-village-people.py.
"""
import bpy, math, os
from mathutils import Vector
from math import sin,cos,pi
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
for block in bpy.data.materials: bpy.data.materials.remove(block)
def mat(name,color,rough=.65,sub=0):
    m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*color,1)
    p.inputs['Roughness'].default_value=rough;p.inputs['Subsurface Weight'].default_value=sub
    return m
def rgb(h):
    v=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(((x+.055)/1.055)**2.4 if x>.04045 else x/12.92 for x in v)
def color(n,h,r=.65,sub=0):return mat(n,rgb(h),r,sub)
skin=[color('skin'+str(i),h,.53,.08) for i,h in enumerate(['F6C49D','BA7957','E7A77D','D5946D'])]
blush=color('cheeks','D87969');lip=color('lips','9E574B')
hair=[color('hair'+str(i),h) for i,h in enumerate(['4B3028','352B34','8D5131','392A24'])]
eye=color('iris','304352',.2);white=color('eyes','FFF2DC',.25)
coat=[color('coat'+str(i),h,.72) for i,h in enumerate(['337FC2','D94E5B','55A36B','D77942','5484AB','855DAB','BD5C68'])]
trim=color('wool','F5DFAF');gold=color('zip','DDAE58',.3)
pants=color('trousers','344A69');boot=color('leather','76503D',.42);sole=color('rubber','363C4A')
scarf=[color('scarf'+str(i),h) for i,h in enumerate(['FFC66A','A9DBE9','F7A4A0','F4C75D','E8A66F','EACB90','BFDDE9'])]
def empty(name,loc=(0,0,0),parent=None):
    ob=bpy.data.objects.new(name,None);bpy.context.collection.objects.link(ob);ob.parent=parent;ob.location=loc;return ob
def ball(name,loc,scale,ma,par=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=16)
    ob=bpy.context.object;ob.name=name;ob.parent=par;ob.location=loc;ob.scale=scale
    ob.data.materials.append(ma)
    for p in ob.data.polygons:p.use_smooth=True
    return ob
def tube(name,pts,r,ma,par=None):
    cu=bpy.data.curves.new(name,'CURVE');cu.dimensions='3D';cu.resolution_u=12
    cu.bevel_depth=r;cu.bevel_resolution=3;cu.resolution_u=12;cu.use_fill_caps=True
    sp=cu.splines.new('BEZIER');sp.bezier_points.add(len(pts)-1)
    for p,co in zip(sp.bezier_points,pts):
        p.co=co;p.handle_left_type='AUTO';p.handle_right_type='AUTO'
    ob=bpy.data.objects.new(name,cu);bpy.context.collection.objects.link(ob);ob.parent=par;cu.materials.append(ma);return ob
def ring(name,z,rx,ry,r,ma,par,cy=0):
    pts=[(rx*cos(2*pi*i/32),cy+ry*sin(2*pi*i/32),z) for i in range(33)]
    return tube(name,pts,r,ma,par)
def head(par,idx,z,adult=False):
    h=empty('head',(0,0,z),par);sk=skin[idx%4];ha=hair[idx%4]
    ball('face',(0,-.025,0),(.39,.34,.43),sk,h)
    for s in [-1,1]:
        ball('ear',(s*.38,-.005,-.015),(.082,.074,.13),sk,h)
        ball('cheek',(s*.235,-.284,-.10),(.096,.026,.055),blush,h)
        ball('eye white',(s*.145,-.319,.035),(.105,.050,.132),white,h)
        ball('iris',(s*.145+.015,-.362,.028),(.059,.025,.087),eye,h)
        ball('eye glint',(s*.145+.03,-.381,.072),(.019,.012,.025),white,h)
        tube('brow',[(s*.065,-.326,.19),(s*.16,-.332,.22),(s*.245,-.292,.19)],.025,ha,h)
    ball('nose',(0,-.369,-.068),(.067,.082,.075),sk,h)
    tube('smile',[(-.105,-.326,-.17),(0,-.35,-.215),(.105,-.326,-.17)],.016,lip,h)
    ball('hair crown',(0,.032,.25),(.40,.35,.25),ha,h)
    for j in range(11):
        a=2*pi*j/11
        ball('hair lock',(.32*cos(a),.045+.27*sin(a),.16+.06*cos(a*3)),(.105,.105,.17),ha,h)
    ball('knit hat',(0,.035,.36),(.43,.37,.27),coat[idx],h)
    ring('hat cuff',.285,.395,.342,.072,scarf[idx],h,.025)
    for j in range(22):
        a=2*pi*j/22
        tube('knit rib',[(.405*cos(a),.025+.345*sin(a),.31),(.34*cos(a),.035+.30*sin(a),.49),(.12*cos(a),.035+.11*sin(a),.60)],.009,scarf[idx],h)
    ball('pom pom',(0,.04,.64),(.125,.125,.125),trim,h)
    if adult:
        h.scale=(.84,.84,.84)
        if idx in (3,5):
            # Soft beard and moustache distinguish the seated adults.
            ball('beard',(0,-.215,-.235),(.22,.135,.18),ha,h)
            for side in (-1,1):
                ball('moustache',(side*.078,-.35,-.135),(.088,.044,.041),ha,h)
        if idx in (4,6):
            for side in (-1,1):
                ball('side hair',(side*.30,.025,-.09),(.14,.24,.27),ha,h)
    elif idx==1:
        for side in (-1,1):
            ball('braid',(side*.34,.04,-.20),(.095,.095,.20),ha,h)
            ball('hair tie',(side*.34,.04,-.32),(.09,.09,.045),scarf[idx],h)
    return h
def jacket(par,idx,z,adult=False):
    ball('puffer body',(0,0,z),(.40,.27,.48),coat[idx],par)
    for dz in [-.29,-.10,.10,.28]:
        rr=math.sqrt(max(.15,1-(dz/.49)**2))
        ring('quilt seam',z+dz,.39*rr,.265*rr,.014,coat[idx],par)
    tube('zipper',[(0,-.24,z-.37),(0,-.278,z),(0,-.22,z+.35)],.018,gold,par)
    for s in [-1,1]:
        tube('pocket',[(s*.17,-.245,z-.18),(s*.30,-.19,z-.10)],.025,scarf[idx],par)
    ring('scarf',z+.38,.22,.20,.085,scarf[idx],par)
    tube('scarf end',[(.09,-.20,z+.38),(.21,-.30,z+.17),(.25,-.29,z-.05)],.073,scarf[idx],par)
def arm(par,idx,s,shoulder,angle=0):
    a=empty('shoulder',(s*.34,0,shoulder),par);a.rotation_euler=(angle,0,s*.10)
    ball('upper sleeve',(0,0,-.18),(.14,.14,.24),coat[idx],a)
    e=empty('elbow',(0,0,-.33),a)
    ball('lower sleeve',(0,0,-.15),(.125,.125,.22),coat[idx],e)
    ring('cuff',-.27,.105,.105,.035,trim,e)
    ball('mitten',(0,-.015,-.37),(.13,.115,.17),scarf[idx],e)
    ball('thumb',(-s*.09,-.07,-.34),(.065,.065,.095),scarf[idx],e)
    return a,e
def leg(par,s,hip,angle=0,seated=False):
    a=empty('hip',(s*.155,0,hip),par);a.rotation_euler.x=angle
    ball('trousers',(0,0,-.23),(.16,.155,.31),pants,a)
    k=empty('knee',(0,0,-.43),a)
    ball('shin',(0,0,-.20),(.13,.13,.25),pants,k)
    f=empty('ankle',(0,0,-.40),k)
    ball('boot cuff',(0,0,.03),(.15,.15,.13),boot,f)
    ball('boot',(0,-.09,-.045),(.16,.275,.135),boot,f)
    ball('sole',(0,-.095,-.145),(.167,.28,.06),sole,f)
    for y in [-.15,-.22]:
        tube('laces',[(-.085,y,.015),(0,y-.015,.035),(.085,y,.015)],.014,trim,f)
    return a,k,f
roots=[]
for i in range(7):
    root=empty('character '+str(i));roots.append(root)
    # Position along the camera's horizontal axis.
    right=Vector((9,5,0)).normalized();root.location=right*((i-3)*2.8)
    root.rotation_euler.z=.98
    if i<3:
        jacket(root,i,1.24)
        hh=head(root,i,1.97)
        arms=[arm(root,i,s,1.54) for s in [-1,1]]
        legs=[leg(root,s,.91) for s in [-1,1]]
        root['kind']='child'
    else:
        # Seated adults around the fire, with bent knees and hands holding a roasting stick.
        jacket(root,i,1.03,True)
        head(root,i,1.76,True)
        arms=[arm(root,i,s,1.32) for s in [-1,1]]
        legs=[leg(root,s,.66) for s in [-1,1]]
        for a,k,f in legs:
            a.rotation_euler.x=-1.14;k.rotation_euler.x=1.35;f.rotation_euler.x=-.20
        tube('roasting stick',[(.32,-.40,1.07),(.38,-.70,1.12),(.41,-1.06,1.18)],.021,boot,root)
        ball('marshmallow',(.41,-1.06,1.18),(.09,.12,.09),white,root)
        root['kind']='adult'
    root['headname']=hh.name
    root['armnames']='|'.join(a.name for a,e in arms)
    root['elbows']='|'.join(e.name for a,e in arms)
    root['legnames']='|'.join(a.name for a,k,f in legs)
    root['knees']='|'.join(k.name for a,k,f in legs)
    root['feet']='|'.join(f.name for a,k,f in legs)
def pose(frame):
    phase=2*pi*frame/8
    for i,r in enumerate(roots):
        aa=[bpy.data.objects[n] for n in r['armnames'].split('|')]
        ee=[bpy.data.objects[n] for n in r['elbows'].split('|')]
        ll=[bpy.data.objects[n] for n in r['legnames'].split('|')]
        kk=[bpy.data.objects[n] for n in r['knees'].split('|')]
        ff=[bpy.data.objects[n] for n in r['feet'].split('|')]
        bpy.data.objects[r['headname']].rotation_euler.z=sin(phase+i*.8)*(.035 if i<3 else .16)
        if i<3:
            if frame<8:
                for j in range(2):
                    v=sin(phase+j*pi+i*.4)
                    ll[j].rotation_euler.x=.78*v
                    kk[j].rotation_euler.x=-.68*max(0,-cos(phase+j*pi+i*.4))
                    ff[j].rotation_euler.x=-.2*v
                    aa[j].rotation_euler.x=-.8*v
                    ee[j].rotation_euler.x=-.35
            else:
                q=frame-8
                for j in range(2):
                    ll[j].rotation_euler.x=(-.30 if j else .28)
                    kk[j].rotation_euler.x=-.16;ff[j].rotation_euler.x=0
                    aa[j].rotation_euler.x=([-1.5,-2.65,-1.35,-.35][q] if j else .35)
                    ee[j].rotation_euler.x=([-.5,-.35,-.1,-.2][q] if j else -.25)
        else:
            for j in range(2):
                aa[j].rotation_euler.x=-.8+sin(phase+i+j)*.25
                ee[j].rotation_euler.x=-.38+cos(phase+i+j)*.18
            # Keep seated legs fixed.
scene=bpy.context.scene
scene.render.engine='CYCLES';scene.cycles.samples=96
scene.cycles.use_denoising=False
scene.render.resolution_x=224*7;scene.render.resolution_y=256;scene.render.resolution_percentage=100
scene.render.film_transparent=True
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.world.color=(.22,.27,.35)
def area(name,loc,power,col,size,target=(0,0,1)):
    data=bpy.data.lights.new(name,'AREA');data.energy=power;data.color=rgb(col);data.shape='DISK';data.size=size
    ob=bpy.data.objects.new(name,data);bpy.context.collection.objects.link(ob);ob.location=loc
    ob.rotation_euler=(Vector(target)-ob.location).to_track_quat('-Z','Y').to_euler()
for i in range(7):
    x,y,_=roots[i].location
    area('soft key',(x+1.5,y-3.2,5.5),420,'FFE1B3',3)
    area('blue rim',(x-1.1,y+2.4,3.7),300,'A4D8FF',2.5)
bpy.ops.object.camera_add()
cam=bpy.context.object;cam.data.type='ORTHO';cam.data.ortho_scale=19.6
cam.location=(5,-9,5.2);cam.rotation_euler=(Vector((0,0,1.18))-cam.location).to_track_quat('-Z','Y').to_euler()
scene.camera=cam
out='/tmp/bomblink-people';os.makedirs(out,exist_ok=True)
frames=int(os.environ.get('BOMBLINK_FRAMES','12'))
for f in range(frames):
    pose(f);scene.render.filepath=f'{out}/strip-{f:02d}.png'
    bpy.ops.render.render(write_still=True)
