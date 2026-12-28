import bpy,numpy as np,json
from PIL import Image
G='/tmp/claude-0/s/511955893361/scratchpad/gen/';T='/tmp/claude-0/s/511955893361/scratchpad/dl/mpfb2/src/mpfb/data/textures/'
ZL=['','head','face','mouth','neck','traps','pecs','delt_a','delt_l','delt_p','biceps','triceps','forearm','fists','abs','obliques','lats','upback','lowback','glutes','quads','hams','adduct','calves','coeur']
ZI={k:i for i,k in enumerate(ZL)}
bpy.ops.wm.open_mainfile(filepath=G+'fig.blend')
h=bpy.data.objects['corps'];me=h.data;rig=bpy.data.objects['Human.rig']
n=len(me.vertices);co=np.zeros(n*3);me.vertices.foreach_get('co',co);co=co.reshape(-1,3)
no=np.zeros(n*3);me.vertices.foreach_get('normal',no);no=no.reshape(-1,3)
gname={g.index:g.name for g in h.vertex_groups}
dom=[]
for v in me.vertices:
    best=('',0)
    for g in v.groups:
        nm=gname[g.group]
        if nm in rig.data.bones and g.weight>best[1]:best=(nm,g.weight)
    dom.append(best[0])
# masque lèvres via UV
lips=np.asarray(Image.open(T+'mpfb_lips.jpg').convert('L'),dtype=np.float32)/255;H=lips.shape[0]
uvl=me.uv_layers.active.data;vl=np.zeros(n);hv=np.zeros(n);HM=np.asarray(Image.open(G+'masks.png'),dtype=np.float32)[...,1]/255;HH=HM.shape[0]
for poly in me.polygons:
    for li in poly.loop_indices:
        u,v=uvl[li].uv;vi=me.loops[li].vertex_index
        x=min(H-1,max(0,int(u*H)));y=min(H-1,max(0,int((1-v)*H)));vl[vi]=max(vl[vi],lips[y,x]);hv[vi]=max(hv[vi],HM[min(HH-1,int((1-v)*HH)),min(HH-1,int(u*HH))])
hm=np.asarray(Image.open(G+'masks.png'),dtype=np.float32)[...,1]/255
B={b.name:(rig.matrix_world@b.head_local, rig.matrix_world@b.tail_local) for b in rig.data.bones}
lab=np.zeros(n,int)
eyez=1.6986
for i in range(n):
    b=dom[i];x,y,z=co[i];fz=-y;nf=-no[i][1];ax=abs(x);side=np.sign(x) or 1
    nin=no[i][0]*side   # >0 vers l'extérieur
    L=''
    if b in('head',):
        if vl[i]>.4:L='mouth'
        elif nf>.25 and z<eyez+.075 and z>eyez-.16: L='face'
        else: L='head'
    elif b=='neck_01':L='neck'
    elif b.startswith('clavicle'):L='traps' if (nf<.3 or z>1.47) else 'pecs'
    elif b=='spine_03':
        if nf>.35:L='pecs' if z>1.235 else 'abs'
        elif nf<-.35:L=('traps' if ax<.07 and z>1.36 else 'upback' if z>1.29 else 'lats')
        else:L='lats' if z>1.16 else 'obliques'
    elif b in('spine_02','spine_01'):
        if nf>.35:L='abs'
        elif nf<-.35:L='lowback' if (ax<.075 or z<1.12) else 'lats'
        else:L='obliques' if z<1.18 else 'lats'
    elif b=='pelvis':
        if nf<-.2:L='glutes'
        elif nf>.3 and z>.96:L='abs'
        elif z>.97:L='obliques'
        else:L='glutes' if nf<.2 else ''
    elif b.startswith('upperarm'):
        hd,tl=B[b];d=tl-hd;t=((co[i]-np.array(hd))@np.array(d))/(d.length**2)
        if t<.32:L='delt_a' if nf>.35 else 'delt_p' if nf<-.35 else 'delt_l'
        else:L='biceps' if nf>-.05 else 'triceps'
    elif b.startswith('lowerarm'):L='forearm'
    elif b.startswith(('hand','index','middle','ring','pinky','thumb')):L='fists'
    elif b.startswith('thigh'):
        if nin<-.45 and nf>-.6:L='adduct'
        elif nf<-.25:L='glutes' if z>.84 else 'hams'
        else:L='quads'
    elif b.startswith('calf'):L='calves' if nf<.2 else ''
    lab[i]=ZI[L]
# cœur : côté gauche de la poitrine (x>0)
c=np.array([.065,-0.0,1.335]);
for i in range(n):
    if lab[i]==ZI['pecs'] and np.linalg.norm((co[i]-c)*[1,0,1])<.04 and -co[i][1]>0:lab[i]=ZI['coeur']
cnt={ZL[k]:int((lab==k).sum()) for k in range(len(ZL))};print('CNT',cnt)
# attribut de couleur « zone » (R = index*8)
if 'zone' in me.color_attributes:me.color_attributes.remove(me.color_attributes['zone'])
ca=me.color_attributes.new('zone','BYTE_COLOR','POINT')
vals=np.zeros((n,4),np.float32);vals[:,0]=lab*8/255.;vals[:,1]=hv;vals[:,3]=1
ca.data.foreach_set('color',vals.ravel())
me.color_attributes.active_color=ca
bpy.ops.wm.save_as_mainfile(filepath=G+'fig.blend')
json.dump(ZL,open(G+'zl.json','w'));print('OK')
