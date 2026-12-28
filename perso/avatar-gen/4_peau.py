import numpy as np,json;from PIL import Image,ImageFilter
G='/tmp/claude-0/s/511955893361/scratchpad/gen2/';T='/tmp/claude-0/s/511955893361/scratchpad/dl/mpfb2/src/mpfb/data/textures/'
P=np.load(G+'pos.npy')[::-1].astype(np.float32);Nn=np.load(G+'nrm.npy')[::-1];R=P.shape[0];valid=(np.abs(P).sum(-1)>0)
M=np.asarray(Image.open(G+'masks.png'),dtype=np.float32)/255;lips,hairm,beard=M[...,0],M[...,1],M[...,2]
ao=np.asarray(Image.open(G+'ao.jpg').resize((R,R),Image.BILINEAR),dtype=np.float32)/255
rng=np.random.default_rng(7);LAT=rng.random((64,64,64)).astype(np.float32)
def noise(f):
    q=P*f+np.array([11.3,7.7,3.1]);i=np.floor(q).astype(int);t=q-i;t=t*t*(3-2*t);i%=64;j=(i+1)%64;o=0
    for dx in (0,1):
        for dy in (0,1):
            for dz in (0,1):
                ix=np.where(dx,j[...,0],i[...,0]);iy=np.where(dy,j[...,1],i[...,1]);iz=np.where(dz,j[...,2],i[...,2])
                w=(t[...,0] if dx else 1-t[...,0])*(t[...,1] if dy else 1-t[...,1])*(t[...,2] if dz else 1-t[...,2])
                o=o+w*LAT[ix,iy,iz]
    return o
def fbm(f,n=4):
    s=0;a=1;tot=0
    for k in range(n):s=s+a*noise(f*2**k);tot+=a;a*=.5
    return s/tot
def ss(a,b,v):t=np.clip((v-a)/(b-a),0,1);return t*t*(3-2*t)
def tex(n):return np.asarray(Image.open(T+n).convert('L').resize((R,R),Image.BILINEAR),dtype=np.float32)/255
lin=lambda c:(np.array(c)/255.)**2.2
base=lin([84,50,33])    # v19 : brun foncé chaud (sRGB)
x,y,z=P[...,0],P[...,1],P[...,2]
n1=fbm(9);n2=fbm(55,3);n3=noise(260)
col=np.ones((R,R,3),np.float32)*base
col*=(0.92+0.16*n1)[...,None]                     # marbrures douces
col*=(0.96+0.08*n2)[...,None]
col*=(0.97+0.06*n3)[...,None]                     # grain/pores
# rougeurs : nez, joues, oreilles, doigts, genoux, coudes
lm=json.load(open(G+'lm.json'));ez=lm['eyeL'][2]
red=np.zeros((R,R),np.float32)
red+=np.exp(-(((np.abs(x)-.045)/.025)**2+((z-(ez-.04))/.025)**2+((y+.12)/.04)**2))*.6
red+=np.exp(-((x/.012)**2+((z-(ez-.035))/.03)**2+((y+.16)/.03)**2))*.5
red+=tex('mpfb_ears.jpg')*.5
for kz in (.5,):red+=np.exp(-(((np.abs(x)-.1)/.05)**2+((z-kz)/.04)**2))*np.clip(-Nn[...,1],0,1)*.4
redc=lin([176,82,72]);col=col*(1-.35*red[...,None])+redc*(.35*red[...,None])
# paumes et plantes plus claires
palm=ss(.5,.58,np.abs(x))*(z<1.2)*(z>.6)*ss(.2,.8,-(Nn[...,0]*np.sign(x)))
sole=(z<.03)*ss(.3,.8,-Nn[...,2])
lt=np.clip(palm+sole,0,1)[...,None];col=col*(1-.5*lt)+lin([150,104,78])*(.5*lt)
# lèvres
lipc=lin([60,33,29]);col=col*(1-lips[...,None]*.6)+lipc*(lips[...,None]*.6)
nails=np.clip(tex('mpfb_fingernails.jpg')+tex('mpfb_toenails.jpg'),0,1)[...,None];col=col*(1-nails*.6)+lin([168,122,104])*(nails*.6)
# barbe de quelques jours (petits points)
stub=beard*(ss(.45,.75,noise(900))*.7+.3)
col*=(1-.22*stub)[...,None]
# cheveux courts : très foncé, mèches fines
hn=ss(.35,.8,noise(1400)*.6+noise(300)*.4)
hairc=lin([22,17,15])*(.75+.5*hn)[...,None]
col=col*(1-hairm[...,None])+hairc*hairm[...,None]
col*=(.55+.45*ao)[...,None]          # occlusion douce
col[~valid]=base
# --- débordement des îlots (évite les coutures) ---
im=Image.fromarray((np.clip(col,0,1)**(1/2.2)*255).astype('uint8'))
msk=Image.fromarray((valid*255).astype('uint8'))
for k in range(6):
    bl=im.filter(ImageFilter.BoxBlur(3));mb=msk.filter(ImageFilter.BoxBlur(3))
    a=np.asarray(bl,np.float32);m=np.asarray(mb,np.float32)[...,None]/255
    fill=np.where(m>0.01,a/np.maximum(m,1e-3),a);cur=np.asarray(im,np.float32);v=np.asarray(msk)[...,None]>0
    im=Image.fromarray(np.clip(np.where(v,cur,fill),0,255).astype('uint8'));msk=Image.fromarray(((np.asarray(mb)>3)*255).astype('uint8'))
# v18 : abdominaux (sillons : ligne blanche, intersections tendineuses, bords latéraux)
ax=np.abs(x);fr=(Nn[...,1]<-0.3)&(ax<0.12)&(z>0.97)&(z<1.34)&valid
la=np.exp(-(x/0.010)**2)*ss(0.99,1.04,z)*(1-ss(1.29,1.33,z))
it=sum(np.exp(-((z-zi-0.012*(ax/0.07)**2)/0.0105)**2)*(1-ss(0.065,0.092,ax))*(1.0 if zi>1.15 else .6) for zi in (1.168,1.236,1.302))
sl=np.exp(-((ax-0.09)/0.014)**2)*ss(0.99,1.06,z)*(1-ss(1.27,1.32,z))
ABS=np.clip(np.maximum(np.maximum(la,it*.95),sl*.8),0,1)*fr
# v19 : sternum, bas des pectoraux, dentelés (avant) et sillon de la colonne (dos)
frt=(Nn[...,1]<-0.25)&valid;bk=(Nn[...,1]>0.3)&valid
st=np.exp(-(x/0.009)**2)*ss(1.30,1.34,z)*(1-ss(1.44,1.48,z))
pz=1.318+3.2*np.clip(ax-0.05,0,None)**2
pc=np.exp(-((z-pz)/0.010)**2)*ss(0.015,0.05,ax)*(1-ss(0.16,0.19,ax))
se=sum(np.exp(-((z-zi-0.35*(ax-0.13))/0.007)**2)*np.exp(-((ax-0.135)/0.018)**2) for zi in (1.24,1.275,1.31))
sp=np.exp(-(x/0.011)**2)*ss(1.0,1.06,z)*(1-ss(1.42,1.48,z))
ABS=np.maximum(ABS,np.clip(np.maximum(np.maximum(st*.8,pc*.9),se*.6),0,1)*frt)
ABS=np.maximum(ABS,sp*.75*bk)
ABS=np.asarray(Image.fromarray((ABS*255).astype('uint8')).filter(ImageFilter.GaussianBlur(2.5)),np.float32)/255
np.save(G+'abs.npy',ABS)
im=Image.fromarray(np.clip(np.asarray(im,np.float32)*(1-0.11*ABS[...,None]),0,255).astype('uint8'))
im.save(G+'skin.jpg',quality=90)
# rugosité (vert) : cheveux mats, lèvres/nez plus brillants. AO dans rouge pour aoMap
rough=.66-.12*lips-.07*np.exp(-((x/.03)**2+((z-(ez-.03))/.05)**2+((y+.15)/.05)**2))+.25*hairm+.05*(n2-.5)
orm=np.stack([np.clip(hairm,0,1),np.clip(rough,0,1),np.zeros_like(ao)],-1)
Image.fromarray((orm*255).astype('uint8')).save(G+'orm.jpg',quality=88)
# carte de normales fines (pores + cheveux)
hgt=n3*.08+hairm*hn*1.2-ABS*2.6
gx=np.roll(hgt,-1,1)-np.roll(hgt,1,1);gy=np.roll(hgt,-1,0)-np.roll(hgt,1,0);s=0.8
nm=np.stack([-gx*s,gy*s,np.ones_like(gx)],-1);nm/=np.linalg.norm(nm,axis=-1,keepdims=True)
Image.fromarray(((nm*.5+.5)*255).astype('uint8')).save(G+'nrm.jpg',quality=90)
print('done')
