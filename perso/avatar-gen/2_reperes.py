import bpy,numpy as np,json
bpy.ops.wm.open_mainfile(filepath='/tmp/claude-0/s/511955893361/scratchpad/gen/fig.blend')
e=bpy.data.objects['Human.low-poly'];c=np.array([v.co[:] for v in e.data.vertices])
h=bpy.data.objects['corps'];b=np.array([v.co[:] for v in h.data.vertices])
L=c[c[:,0]>0];Rr=c[c[:,0]<0]
head=b[b[:,2]>b[:,2].max()-0.30]
d=dict(eyeL=L.mean(0).tolist(),eyeR=Rr.mean(0).tolist(),eyeRad=float((L.max(0)-L.min(0)).max()/2),top=float(b[:,2].max()),
 headMinY=float(head[:,1].min()),headMaxY=float(head[:,1].max()),headMaxX=float(np.abs(head[:,0]).max()))
# menton : point le plus en avant sous les yeux à x≈0
ez=d['eyeL'][2];m=b[(np.abs(b[:,0])<0.01)&(b[:,2]<ez-0.05)&(b[:,2]>ez-0.2)]
d['chinZ']=float(m[np.argmin(m[:,1])][2]) if len(m) else None
fr=b[(np.abs(b[:,0])<0.008)&(b[:,2]>ez-0.15)&(b[:,2]<ez+0.15)];fr=fr[np.argsort(fr[:,2])]
d['profile']=[[round(z,3),round(y,3)] for y,z in zip(fr[:,1],fr[:,2])][::3]
print(json.dumps(d))
json.dump(d,open('/tmp/claude-0/s/511955893361/scratchpad/gen/lm.json','w'))
