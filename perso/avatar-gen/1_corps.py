import bpy,sys,importlib,os,addon_utils,numpy as np,bmesh,json
bpy.ops.wm.read_factory_settings(use_empty=True)
addon_utils.enable('bl_ext.user_default.mpfb',default_set=True)
def imp(p,k):
    for m in list(sys.modules):
        if m.endswith(p): return getattr(importlib.import_module(m),k)
HS=imp("mpfb.services.humanservice","HumanService");TS=imp("mpfb.services.targetservice","TargetService")
HOP=imp("mpfb.entities.objectproperties","HumanObjectProperties")
OUT=sys.argv[-1] if sys.argv[-1].endswith('.glb') else '/tmp/claude-0/s/511955893361/scratchpad/gen2/fig.glb'
BASE=dict(gender=1.0,age=0.5,muscle=0.78,weight=0.40,height=0.55,proportions=0.95,african=0.55,caucasian=0.25,asian=0.2)
VAR={'lourd':dict(weight=0.95),'fin':dict(weight=0.2),'muscle':dict(muscle=1.0),'sec':dict(muscle=0.4)}
h=HS.create_human();me=h.data
def setm(d):
    for k,v in d.items(): HOP.set_value(k,v,entity_reference=h)
    TS.reapply_macro_details(h)
def mix():
    kb=me.shape_keys.key_blocks;n=len(me.vertices);b=np.zeros(n*3);kb[0].data.foreach_get('co',b);b=b.reshape(-1,3);c=b.copy()
    for k in kb[1:]:
        a=np.zeros(n*3);k.data.foreach_get('co',a);c+=k.value*(a.reshape(-1,3)-b)
    return c
setm(BASE);base=mix();vars={}
for nm,d in VAR.items():
    setm({**BASE,**d});vars[nm]=mix()
setm(BASE)
# v18 : sangle abdominale, pectoraux, dos, bras et cuisses plus dessinés (cibles MakeHuman CC0)
TD='/tmp/claude-0/s/511955893361/scratchpad/dl/mpfb2/src/mpfb/data/targets/'
# v19 : silhouette d'athlète de combat (épaules larges, dos en V, bras et jambes pleins)
XT=[('stomach/stomach-tone-incr',1.0),('torso/torso-muscle-pectoral-incr',.7),('torso/torso-muscle-dorsi-incr',.3),('torso/measure-waist-circ-decr',.35),('torso/measure-shoulder-dist-decr',.5),('neck/measure-neck-height-incr',.35),
 ('arms/l-upperarm-muscle-incr',.8),('arms/r-upperarm-muscle-incr',.8),('arms/l-upperarm-shoulder-muscle-incr',.1),('arms/r-upperarm-shoulder-muscle-incr',.1),
 ('arms/l-lowerarm-muscle-incr',.6),('arms/r-lowerarm-muscle-incr',.6),('legs/l-upperleg-muscle-incr',.6),('legs/r-upperleg-muscle-incr',.6),('legs/l-lowerleg-muscle-incr',.5),('legs/r-lowerleg-muscle-incr',.5)]
ref=mix();dx=np.zeros_like(ref)
for f,w in XT:
    before=set(k.name for k in me.shape_keys.key_blocks)
    TS.load_target(h,TD+f+'.target.gz',weight=1.0)
    kn=[k for k in me.shape_keys.key_blocks if k.name not in before][0]
    a=np.zeros(len(me.vertices)*3);kn.data.foreach_get('co',a);b0=np.zeros(len(me.vertices)*3);me.shape_keys.key_blocks[0].data.foreach_get('co',b0);d=(a-b0).reshape(-1,3)
    print('XT',f,float(np.abs(d).max()));dx+=w*d;h.shape_key_remove(kn)
base=base+dx
for nm in vars: vars[nm]=vars[nm]+dx
# applique la forme de base, retire les clés
bpy.context.view_layer.objects.active=h;h.select_set(True)
h.shape_key_clear();me.vertices.foreach_set('co',base.ravel());me.update()
rig=HS.add_builtin_rig(h,'game_engine',import_weights=True)
print('RIG',rig and rig.name,len(rig.data.bones))
EYES='/tmp/claude-0/s/511955893361/scratchpad/dl/mh/makehuman/data/eyes/low-poly/low-poly.mhclo'
try:
    eyes=HS.add_mhclo_asset(EYES,h,asset_type="Eyes",subdiv_levels=0,material_type="MAKESKIN")
    print('EYES',eyes.name,len(eyes.data.vertices))
except Exception as e:
    import traceback;traceback.print_exc();eyes=None
# clés de forme (morphs) sur le corps
h.shape_key_add(name='Basis')
for nm,c in vars.items():
    k=h.shape_key_add(name=nm,from_mix=False);k.data.foreach_set('co',c.ravel())
EX='/tmp/claude-0/s/511955893361/scratchpad/dl/mpfb2/src/mpfb/data/targets/expression/units/african/'
for nm,files in {'sourire':[('mouth-corner-puller',1.0),('eye-left-slit',.25),('eye-right-slit',.25)],'cligne':[('eye-left-closure',1.0),('eye-right-closure',1.0)],'bouche':[('mouth-open',.7)],'sourcils':[('eyebrows-left-up',1.0),('eyebrows-right-up',1.0)],'moue':[('mouth-pursing',.8)]}.items():
    acc=np.zeros_like(base)
    for f,w in files:
        before=set(k.name for k in me.shape_keys.key_blocks)
        TS.load_target(h,EX+f+'.target.gz',weight=1.0)
        kn=[k for k in me.shape_keys.key_blocks if k.name not in before][0]
        a=np.zeros(len(me.vertices)*3);kn.data.foreach_get('co',a);acc+=w*(a.reshape(-1,3)-base)
        h.shape_key_remove(kn)
    k=h.shape_key_add(name=nm,from_mix=False);k.data.foreach_set('co',(base+acc).ravel())
    print('EXPR',nm,float(np.abs(acc).max()))
gidx={g.name:g.index for g in h.vertex_groups}
def ingroup(v,g):return any(x.group==gidx[g] and x.weight>0.5 for x in v.groups)

gidx={g.name:g.index for g in h.vertex_groups}
for m in list(h.modifiers):
    if m.type=='MASK':h.modifiers.remove(m)
bm=bmesh.new();bm.from_mesh(me);bm.verts.ensure_lookup_table()
keep=set(v.index for v in me.vertices if ingroup(v,'body'))
bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.index not in keep],context='VERTS');bm.to_mesh(me);bm.free()
h.name='corps';me.name='corps'
# --- short : faces du corps entre deux plans, décollées de la peau ---
HEM,WAIST,WS=0.70,1.085,0.35     # ceinture : 1,085 m devant, plus haute derrière (pente WS)
sh=h.copy();sh.data=h.data.copy();sh.name='short';sh.data.name='short';bpy.context.collection.objects.link(sh)
bm=bmesh.new();bm.from_mesh(sh.data);bm.faces.ensure_lookup_table()
dead=[f for f in bm.faces if not all(HEM-0.04<v.co.z<WAIST+0.10 and abs(v.co.x)<0.24 and v.co.z<WAIST+WS*max(v.co.y,0)+0.04 for v in f.verts)]
bmesh.ops.delete(bm,geom=dead,context='FACES')
for co,no in [((0,0,HEM),(0,0,1)),((0,0,WAIST),(0,WS,-1))]:
    g=bm.verts[:]+bm.edges[:]+bm.faces[:]
    r=bmesh.ops.bisect_plane(bm,geom=g,plane_co=co,plane_no=no,clear_outer=False,clear_inner=True)
bm.normal_update()
sk=bm.verts.layers.shape
for v in bm.verts:
    # short de boxe thaï : jambes larges et évasées, ceinture haute et épaisse
    t=max(0.0,min(1.0,(0.86-v.co.z)/0.16))**1.3
    nx=v.normal.copy();nx.z=0
    inner=(nx.x*v.co.x)<0 and v.co.z<0.90          # face intérieure de la cuisse
    k=0.35 if inner else 1.0
    off=nx*(0.011+0.055*t*k)
    if abs(v.co.x)<0.025: off.x*=abs(v.co.x)/0.025      # pas de jour à l'entrejambe
    # le tissu fait pont au-dessus du sillon fessier (il ne s'y enfonce pas)
    if v.co.y>0.02 and 0.84<v.co.z<1.12 and abs(v.co.x)<0.06:
        off.y+=0.024*(1-abs(v.co.x)/0.06)**1.5*min(1.0,(v.co.z-0.84)/0.06)
    if v.co.z>WAIST+WS*v.co.y-0.07: off=nx*0.016               # ceinture
    off.z=0
    v.co+=off
    for L in sk.values(): v[L]+=off
bm.to_mesh(sh.data);bm.free()
print('SHORT',len(sh.data.vertices))
def mat(o,name,col,rough):
    m=bpy.data.materials.new(name);m.use_nodes=True;p=m.node_tree.nodes['Principled BSDF'];p.inputs['Base Color'].default_value=col;p.inputs['Roughness'].default_value=rough
    o.data.materials.clear();o.data.materials.append(m);return m
mskin=mat(h,'peau',(0.45,0.28,0.18,1),0.5);mat(sh,'short',(0.1,0.15,0.3,1),0.85)
if eyes: mat(eyes,'yeux',(1,1,1,1),0.15)
# --- cuisson : position, normale, occlusion ambiante ---
import time
R=int(os.environ.get('RES','2048'))
sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.device='CPU';sc.cycles.samples=int(os.environ.get('SAMP','48'))
sc.render.bake.margin=8
for o in bpy.data.objects:o.select_set(False)
h.select_set(True);bpy.context.view_layer.objects.active=h
for m in h.modifiers:m.show_render=False   # pose de repos
nt=mskin.node_tree;N=nt.nodes;L=nt.links
imgn=N.new('ShaderNodeTexImage');N.active=imgn
geo=N.new('ShaderNodeNewGeometry');em=N.new('ShaderNodeEmission');out=N['Material Output']
bsdf=N['Principled BSDF']
def bake_vec(sock,name):
    im=bpy.data.images.new(name,R,R,float_buffer=True);imgn.image=im
    L.new(sock,em.inputs['Color']);L.new(em.outputs[0],out.inputs['Surface'])
    t=time.time();bpy.ops.object.bake(type='EMIT');print('BAKE',name,round(time.time()-t,1))
    a=np.zeros(R*R*4,dtype=np.float32);im.pixels.foreach_get(a);np.save(f'/tmp/claude-0/s/511955893361/scratchpad/gen2/{name}.npy',a.reshape(R,R,4)[:,:,:3])
bake_vec(geo.outputs['Position'],'pos');bake_vec(geo.outputs['Normal'],'nrm')
L.new(bsdf.outputs[0],out.inputs['Surface'])
im=bpy.data.images.new('ao',R//2,R//2,float_buffer=True);imgn.image=im
t=time.time();bpy.ops.object.bake(type='AO');print('BAKE ao',round(time.time()-t,1))
a=np.zeros((R//2)*(R//2)*4,dtype=np.float32);im.pixels.foreach_get(a);np.save('/tmp/claude-0/s/511955893361/scratchpad/gen2/ao.npy',a.reshape(R//2,R//2,4)[:,:,0])
N.remove(imgn);N.remove(geo);N.remove(em)
for m in h.modifiers:m.show_render=True
bpy.ops.wm.save_as_mainfile(filepath='/tmp/claude-0/s/511955893361/scratchpad/gen2/fig.blend')
print('SAVED')
