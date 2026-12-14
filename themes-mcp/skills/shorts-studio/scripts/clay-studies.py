"""In an empty output directory use Blender 5.3 with clay or diorama.
blender -b --factory-startup -P /path/to/clay-studies.py -- clay
ffmpeg -framerate 12 -i clay/%03d.png -vf fps=24 -c:v libx264 -crf 17 -pix_fmt yuv420p -movflags +faststart clay.mp4
"""
import bpy as b, sys, random, math, os
from mathutils import Vector
from math import sin,cos,pi
args=sys.argv[sys.argv.index('--')+1:];kind=args[0]
if not b.app.background or kind not in ('clay','diorama'):
 raise RuntimeError('Use Blender in background mode with clay or diorama')
random.seed(31)
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene
s.render.engine='CYCLES';s.cycles.samples=10;s.cycles.use_denoising=True;s.cycles.max_bounces=4
p=b.context.preferences.addons['cycles'].preferences;p.compute_device_type='METAL' if sys.platform=='darwin' else 'NONE';p.get_devices()
for d in p.devices:d.use=d.type=='METAL'
s.cycles.device='GPU' if any(d.use for d in p.devices) else 'CPU';s.render.use_persistent_data=True
s.render.resolution_x=432;s.render.resolution_y=768;s.render.resolution_percentage=100
s.render.image_settings.file_format='PNG';s.render.fps=12
s.world=b.data.worlds.new('Studio');s.world.color=(.42,.43,.48)
s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast'
def rgb(h):
 return tuple(((int(h[i:i+2],16)/255+.055)/1.055)**2.4 for i in (0,2,4))+(1,)
def clay(h):
 m=b.data.materials.new(h);m.use_nodes=True;n=m.node_tree.nodes;l=m.node_tree.links.new;bs=n.get('Principled BSDF')
 bs.inputs['Base Color'].default_value=rgb(h);bs.inputs['Roughness'].default_value=.7
 coords=n.new('ShaderNodeTexCoord')
 last=None
 for scale,strength,dist in [(5,.41,.09),(42,.58,.036)]:
  noise=n.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=scale;noise.inputs['Detail'].default_value=3
  l(coords.outputs['Object'],noise.inputs['Vector']);bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=strength;bump.inputs['Distance'].default_value=dist;l(noise.outputs['Fac'],bump.inputs['Height'])
  if last:l(last,bump.inputs['Normal'])
  last=bump.outputs['Normal']
 l(last,bs.inputs['Normal'])
 return m
cream,orange,red,gold,grass,leaves,teal,blue,road,black,rose,brown,stone,sage,pale=[clay(x) for x in 'fff1cf ed6527 c93624 ffb61a 8fbc50 358859 0c8783 143d52 69606c 25191b ff9989 8e4733 e0ae72 86b9bc f8d7af'.split()]
def obj(m,parent):
 o=b.context.object;o.data.materials.append(m);o.parent=parent
 for f in o.data.polygons:f.use_smooth=True
 return o
def ball(pos,size,m,parent=None,r=(0,0,0)):
 b.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=20,location=pos,rotation=r)
 o=obj(m,parent)
 for v in o.data.vertices:
  x,y,z=v.co;v.co*=1+.022*sin(x*5+y*3)*cos(z*6+x*3)
 o.scale=size
 return o
def box(pos,dims,m,bevel=.07,parent=None,r=(0,0,0)):
 b.ops.mesh.primitive_cube_add(size=1,location=pos,rotation=r);o=obj(m,parent)
 for v in o.data.vertices:v.co=Vector([x*y for x,y in zip(v.co,dims)])
 mod=o.modifiers.new('Soft edges','BEVEL');mod.width=bevel;mod.segments=5;mod.harden_normals=True
 o.modifiers.new('Faces','WEIGHTED_NORMAL')
 return o
def group(x=0,y=0,z=0,parent=None):
 o=b.data.objects.new('Rig',None);s.collection.objects.link(o);o.location=(x,y,z);o.parent=parent;return o
def aim(o,at):o.rotation_euler=(Vector(at)-o.location).to_track_quat('-Z','Y').to_euler()
def light(x,y,z,w,size,color):
 b.ops.object.light_add(type='AREA',location=(x,y,z));o=b.context.object;o.data.energy=w;o.data.shape='DISK';o.data.size=size;o.data.color=color;aim(o,(0,0,1))
light(-4,-4,8,800,5,(1,.83,.67));light(4,3,6,680,4,(1,.91,.76));light(4,-6,4,270,5,(.67,.85,1))
b.ops.object.camera_add();cam=b.context.object;s.camera=cam;cam.data.lens=63
def blossom(x,y,z,m=cream,scale=1):
 for i in range(5):
  a=i*2*pi/5;ball((x+.095*scale*sin(a),y+.095*scale*cos(a),z),(.074*scale,.074*scale,.06*scale),m)
 ball((x,y,z+.04),(.063*scale,)*3,gold)
def town():
 box((0,0,-.81),(200,200,.12),sage)
 box((0,0,-.41),(5.96,5.8,.68),stone,.24);box((0,0,-.09),(6,5.84,.34),grass,.16)
 box((0,-1.19,.08),(5.97,1.18,.05),road,.02)
 for i in range(-6,7):box((.45*i,-1.5,.115),(.23,.045,.018),cream,.009)
 def house(x,y,w,h,m,roof):
  box((x,y,h/2+.06),(w,1.28,h),m,.08)
  for sign in [-1,1]:
   box((x+w*.25*sign,y,h+.25),(.62*w,1.52,.17),roof,.075,r=(0,sign*.53,0))
   for j in range(9):box((x+w*.25*sign,y-.66+.16*j,h+.311),(.61*w,.11,.104),roof,.049,r=(0,sign*.53,0))
  box((x,y,h+.097),(.63*w,1.26,.33),m,.1)
  box((x+.32,y+.28,h+.44),(.25,.27,.55),roof,.055)
  box((x-.19,y-.647,.405),(.34,.09,.66),teal,.044);ball((x-.092,y-.709,.4),(.034,)*3,gold)
  for j in range(1+int(h>1.55)):
   for i in [-1,0,1]:
    if i<=0 and j==0:continue
    xx=x+i*.37;z=.61+j*.77
    box((xx,y-.65,z),(.29,.083,.36),cream,.04);box((xx,y-.696,z),(.218,.045,.27),blue,.02);box((xx,y-.725,z),(.027,.03,.28),cream,.013)
   box((x+w/2,y,.6+j*.77),(.06,.53,.53),cream,.03);box((x+w/2+.036,y,.6+j*.77),(.03,.41,.41),blue,.014)
  for j in range(6):box((x-.45+.18*j,y-.807,.917),(.19,.38,.1),[cream,roof][j%2],.045,r=(.25,0,0))
 for data in [(-1.64,.52,1.32,1.37,cream,red),(-.05,.72,1.42,2.06,gold,teal),(1.61,.46,1.33,1.3,rose,red)]:house(*data)
 def tree(x,y,h):
  box((x,y,h*.36),(.13,.14,h*.69),brown,.06);ball((x,y,h*.75),(.35,.37,h*.42),random.choice([leaves,grass,teal]))
 for j in range(7):tree(-2.42+j*.81,2.05,random.uniform(1.85,2.95))
 for x in [-2.54,2.55]:tree(x,-.02,1.25);tree(x,-2.29,.91)
 for i in range(21):blossom(random.uniform(-2.24,2.19),random.uniform(-2.58,-2.01),.123,random.choice([red,cream]),.64)
 bus=group(0,-1.09,.127)
 box((0,0,.36),(1.18,.56,.59),gold,.13,bus);box((0,0,.65),(1.12,.57,.12),cream,.06,bus)
 for j in [-1,1]:
  for i in [-1,0,1]:box((i*.319,.28*j,.458),(.267,.04,.23),blue,.02,bus)
  for i in [-1,1]:
   ball((.365*i,.26*j,.14),(.14,.083,.14),black,bus);ball((.365*i,.332*j,.14),(.07,.023,.07),cream,bus)
  ball((.58,j*.163,.25),(.043,.064,.063),cream,bus)
 box((.58,0,.456),(.04,.39,.21),blue,.02,bus)
 cam.data.type='ORTHO';cam.data.ortho_scale=15.1
 def animate(t):
  a=2*pi*t;bus.location.x=-2.29+4.58*t;bus.location.z=.125+.012*sin(9*a)
  cam.location=(6.6-3*t,-11,8.9);aim(cam,(0,0,.69))
 return animate
def fox():
 box((0,0,-.34),(200,200,.12),pale)
 box((0,8,6),(50,10,15),pale,3.27)
 ball((0,0,-.18),(2.57,2.1,.4),grass)
 for i in range(16):
  a=i*pi/8; x=1.95*cos(a);y=1.62*sin(a)
  blossom(x,y,.06,random.choice([cream,gold,rose]),.9)
 for x,y,sz in [(-1.51,-.65,.83),(-1.14,-1,.52),(1.77,.01,.5)]:
  ball((x,y,.25*sz+.08),(.14*sz,.13*sz,.32*sz),cream)
  ball((x,y,.55*sz+.08),(.41*sz,.39*sz,.25*sz),red)
  for i in range(7):
   a=i*pi/3;d=.26 if i<6 else 0
   ball((x+sz*d*cos(a),y+sz*d*sin(a),.08+sz*(.747 if d else .79)),(.065*sz,.065*sz,.035*sz),cream)
 for j in range(15):
  x=-1.86+j*.26
  ball((x,1,.46),(.19,.16,random.uniform(.4,.96)),random.choice([teal,leaves,grass]),r=(0,random.uniform(-.7,.7),0))
 tail=group(.58,.25,.48)
 ball((.54,.1,.42),(.47,.44,.89),orange,tail,(0,.77,0))
 ball((1.02,.1,.94),(.31,.32,.5),cream,tail,(0,.53,0))
 body=group(0,0,.25)
 ball((0,0,.76),(.73,.62,.94),orange,body)
 ball((0,-.4,.72),(.47,.3,.69),cream,body)
 for side in (-1,1):
  ball((side*.46,-.34,.13),(.32,.44,.227),brown,body)
  ball((side*.55,-.32,.86),(.197,.25,.52),orange,body,(.46,-.27*side,0))
  ball((side*.43,-.55,.47),(.17,.212,.19),brown,body)
 ball((0,0,1.39),(.82,.75,.244),teal,body)
 ball((-.43,-.668,1.09),(.23,.127,.516),teal,body,(0,.39,0))
 for j in range(3):ball((-.52-j*.083,-.689,.68+j*.029),(.046,.08,.126),gold,body,(0,.39,0))
 head=group(0,0,1.56,body);eyes=[]
 for side in (-1,1):
  for y,r,z,m in [(0,.453,1.17,orange),(-.147,.284,1.2,brown)]:
   b.ops.mesh.primitive_cone_add(vertices=48,radius1=r,radius2=.061,depth=1,location=(side*.767,y,z),rotation=(0,side*.285,0))
   o=obj(m,head);o.scale.y=.69;mod=o.modifiers.new('Rounded ears','BEVEL');mod.segments=5;mod.width=.137
 ball((0,0,.57),(1.072,.812,.883),orange,head)
 for side in (-1,1):
  ball((side*.525,-.48,.346),(.558,.27,.333),cream,head,(0,-.21*side,0))
  ball((side*.77,-.727,.396),(.132,.041,.078),rose,head)
  eye=group(side*.439,-.738,.71,head);eyes.append(eye)
  ball((0,0,0),(.104,.075,.138),black,eye)
  ball((-.026,-.063,.047),(.029,.019,.032),cream,eye)
  ball((side*.441,-.693,.952),(.12,.035,.038),brown,head,(0,side*.2,0))
 ball((0,-.718,.379),(.451,.348,.31),cream,head)
 ball((0,-1.038,.5),(.163,.114,.099),black,head)
 for side in [-1,1]:
  for j in range(3):ball((side*(.149+.053*j),-.997+j*.016,.342+.046*(j%2)),(.021,)*3,brown,head)
 bug=group();wings=[]
 ball((0,0,0),(.035,.039,.134),black,bug)
 for side in [-1,1]:
  wing=group(0,0,0,bug);wings.append(wing)
  for z,m in [(.09,gold),(-.064,red)]:ball((side*.117,0,z),(.123,.042,.126 if z>0 else .08),m,wing,(0,.51*side,0))
 cam.data.dof.use_dof=True;cam.data.dof.aperture_fstop=.68
 def animate(t):
  a=t*2*pi
  tail.rotation_euler.y=.21*sin(a*2+.4)
  head.rotation_euler=(.078*sin(a)-.15,.115*cos(a),.32*sin(a))
  body.scale.z=1+.019*sin(a*2)
  for eye in eyes:eye.scale.z=.12 if round(t*47) in [12,13,35] else 1
  bug.location=(1.13*sin(a),-1.32+.2*sin(a),3.48+.32*cos(2*a))
  for j,wing in enumerate(wings):wing.rotation_euler.z=(1 if j else -1)*(.7+.6*sin(6*a))
  cam.location=(2.25*sin(a+.23),-14.55,5.96+.25*cos(a));aim(cam,(.17,0,1.99));cam.data.dof.focus_distance=(cam.location-Vector((0,-.55,2.3))).length
 return animate
animate=town() if kind=='diorama' else fox()
os.makedirs(kind,exist_ok=True)
for f in ([24] if len(args)>1 else range(48)):
 animate(f/47)
 s.render.filepath=os.path.abspath(kind+'/%03d.png'%f)
 b.ops.render.render(write_still=True)
