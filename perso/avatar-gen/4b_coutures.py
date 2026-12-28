# Bouche les marges blanches autour des îlots UV (évite les liserés clairs aux coutures : mâchoire, cou, avant-bras)
import numpy as np;from PIL import Image,ImageFilter
G='/tmp/claude-0/s/511955893361/scratchpad/gen/'
sk=np.asarray(Image.open(G+'skin.jpg').convert('RGB'),np.float32)
bad=(sk.min(-1)>150)                                  # liseré clair (la peau n'est jamais aussi claire)
bad=np.asarray(Image.fromarray((bad*255).astype('uint8')).filter(ImageFilter.MaxFilter(7)))>0   # + bord adouci
good=~bad
def fill(a):
    a=a.astype(np.float32).copy();m=good.astype(np.float32)
    for k in range(40):
        if m.min()>0:break
        im=Image.fromarray(np.clip(a*m[...,None],0,255).astype('uint8'));mm=Image.fromarray((m*255).astype('uint8'))
        b=np.asarray(im.filter(ImageFilter.BoxBlur(2)),np.float32);w=np.asarray(mm.filter(ImageFilter.BoxBlur(2)),np.float32)[...,None]/255
        nf=(w[...,0]>0.02)&(m<1)
        a[nf]=(b/np.maximum(w,1e-3))[nf];m=np.where(nf,1.0,m)
    return a
for f,q in (('skin.jpg',92),('orm.jpg',90),('nrm.jpg',92)):
    a=np.asarray(Image.open(G+f).convert('RGB'));o=fill(a)
    Image.fromarray(np.clip(o,0,255).astype('uint8')).save(G+f,quality=q);print(f,int(bad.sum()))
