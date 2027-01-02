# lo que los agentes traen en la mano: laptop, taza y carpeta
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import *
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
import addon_utils; addon_utils.enable('cycles')
G={}
def g(n):
    ST['g']=n; GR.setdefault(n,[])
per=base('perla',hexc('#d9dcec'),.3,.55,coat=.6); osc=base('osc',hexc('#2b3052'),.35,coat=.5); lima=base('lima',hexc('#c6f432'),.4,emi=hexc('#c6f432'),fe=1.3); pan=base('pan',(0,0,0),.4,emi=hexc('#9db8ff'),fe=2.2)
g('laptop')
with en(0,0,0,24):
    caja(per,0,0,0,1.5,1.0,.06,.03,4); caja(osc,0,-.06,.058,1.3,.6,.006,.002)
    with en(0,-.5,.05,0,1,rx=14):
        caja(per,0,0,0,1.5,.055,1.0,.035,5)
        # estrella de Nova en la tapa (mira hacia nosotros)
        vs=[(0,-.032,.5)]; n=8
        for i in range(n*6):
            a=2*math.pi*i/(n*6); r=.2*(abs(math.cos(a))**(2/.9)+abs(math.sin(a))**(2/.9))**(-.9/2*1.0) if 0 else .22*(abs(math.cos(a))**.55+abs(math.sin(a))**.55)**(-1/.55); vs.append((r*math.cos(a),-.032,.5+r*math.sin(a)))
        pon(malla(vs,[(0,i+1,(i+1)%(n*6)+1) for i in range(n*6)]),lima,'e',suave=False)
g('taza')
c=base('tz',hexc('#f6ead4'),.2,coat=.7); na=base('tzn',hexc('#e0662b'),.25,coat=.7)
with en(0,0,0,-30):
    torno(c,[(0,0),(.3,0),(.34,.05),(.35,.62),(.33,.66),(.3,.64),(.29,.1),(0,.08)],n=64,sub=1); torno(na,[(.352,.2),(.354,.2),(.356,.36),(.354,.36)],n=64); cil(base('cafe',hexc('#4a2412'),.12),0,0,.54,.3,.01,bev=0); dona(c,.42,0,.34,.17,.05,40,14,Matrix.Rotation(math.pi/2,4,'X'))
g('carpeta')
ca=base('ca',hexc('#f2c46b'),.5,coat=.35); cb=base('cb',hexc('#dfa647'),.5,coat=.35); pa=base('pa',hexc('#fbf7ee'),.6)
with en(0,0,0,-16,1,rx=-16):
    caja(cb,0,.05,0,1.3,.04,.98,.05,5); caja(cb,-.38,.05,.9,.46,.04,.16,.05,5)
    for i,(z,r) in enumerate(((.16,2),(.12,-3),(.08,1))): caja(pa,.02*i,.02-.012*i,z,1.14,.008,.92,.01,2,ry=r)
    with en(0,-.045,0,0,1,rx=7): caja(ca,0,0,0,1.34,.045,.86,.06,5); caja(lima,.36,-.026,.14,.34,.012,.1,.03,4)
ST['g']=None
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.35,.38,.55,1); w.node_tree.nodes['Background'].inputs[1].default_value=.7
luz('AREA',-3,-4,5,420,(1,.86,.72),3,mira=(0,0,.4)); luz('AREA',4,-1,3,160,(.6,.7,1),2,mira=(0,0,.4)); luz('AREA',0,4,4,160,(1,.6,.35),3,mira=(0,0,.5))
cam=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',cam); sc.collection.objects.link(co); sc.camera=co; cam.type='ORTHO'; co.location=(0,-9,4.6); co.rotation_mode='QUATERNION'; co.rotation_quaternion=(Vector((0,0,.45))-co.location).to_track_quat('-Z','Y')
r=sc.render; r.engine='CYCLES'; r.resolution_x=r.resolution_y=360; r.film_transparent=True; sc.cycles.samples=96; sc.cycles.use_denoising=True; r.image_settings.file_format='OPEN_EXR'; r.image_settings.color_mode='RGBA'
from revela import *
from PIL import Image
for n,t in (('laptop',2.25),('taza',1.15),('carpeta',1.75)):
    for k,o in GR.items():
        for q in o: q.hide_render=k!=n
    cam.ortho_scale=t; r.filepath=f'out/o_{n}.exr'; bpy.ops.render.render(write_still=True); a=lee(r.filepath); al=np.clip(a[...,3:],0,1); rgb=tono(a[...,:3]/np.maximum(al,1e-3),1.05); im=Image.fromarray((np.dstack([rgb,al])*255).astype('uint8'),'RGBA'); im.save(f'out/o_{n}.png')
