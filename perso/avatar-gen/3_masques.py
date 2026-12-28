import numpy as np,json;from PIL import Image,ImageFilter
G='/tmp/claude-0/s/511955893361/scratchpad/gen/';T='/tmp/claude-0/s/511955893361/scratchpad/dl/mpfb2/src/mpfb/data/textures/'
P=np.load(G+'pos.npy')[::-1];Nn=np.load(G+'nrm.npy')[::-1];R=P.shape[0];lm=json.load(open(G+'lm.json'))
x,y,z=P[...,0],P[...,1],P[...,2];valid=np.abs(P).sum(-1)>0
def ss(a,b,v):t=np.clip((v-a)/(b-a),0,1);return t*t*(3-2*t)
def tex(n):return np.asarray(Image.open(T+n).convert('L').resize((R,R),Image.BILINEAR),dtype=np.float32)/255
ez=lm['eyeL'][2];ex=lm['eyeL'][0];cy=-0.058
head=valid&(z>1.5)
phi=np.abs(np.arctan2(x,-(y-cy)))
hz=np.interp(phi,[0,.6,1.0,1.35,1.62,1.9,2.4,np.pi],[ez+.072,ez+.069,ez+.05,ez+.04,ez+.034,ez+.005,ez-.065,ez-.095])
ears=tex('mpfb_ears.jpg')
hair=ss(hz-.003,hz+.007,z)*head*(1-ears)
# sourcils
u=(np.abs(x)-ex)/0.03
dz=z-(ez+.0185+.005*(1-np.clip(u,-1,1)**2))
t=.0052*(1-.35*np.clip(u,0,1))
brow=np.exp(-(dz/t)**4)*ss(-.78,-.6,u)*(1-ss(1.0,1.2,u))*(Nn[...,1]<-.25)*head
# trait des cils (paupière supérieure)
r=np.sqrt((np.abs(x)-ex)**2+((z-ez)*1.7)**2);lash=np.exp(-((r-lm['eyeRad']*1.05)/.0016)**2)*(z>ez-.002)*(y<-.11)*head*(np.abs(np.abs(x)-ex)<.017)
# barbe naissante
lips=tex('mpfb_lips.jpg')
beard=head*(z<ez-.036)*(z>ez-.19)*(y<cy+.03)*(1-lips)
beard*=ss(ez-.19,ez-.12,z)*ss(-.02,-.09,y)            # fondu sur le cou
side=head*(np.abs(x)>.055)*(z<ez+.03)*(z>ez-.06)*(y>-.12)*(y<cy+.035)*(1-ears)
beard=np.maximum(beard,side*.9)
beard*=(1-ss(ez-.045,ez-.034,z)*(np.abs(x)<.05)*(y<-.1)) # pas sur les joues hautes
G_=np.clip(np.maximum(hair,np.maximum(brow*.95,lash*.8)),0,1)
Rr=np.clip(lips+tex('mpfb_aureolae.jpg')*.7,0,1)
img=np.stack([Rr,G_,np.clip(beard,0,1)],-1)
im=Image.fromarray((img*255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.2))
im.save(G+'masks.png');im.save(G+'masks.jpg',quality=90)
ao=np.load(G+'ao.npy')[::-1];Image.fromarray((np.clip(ao,0,1)*255).astype('uint8')).save(G+'ao.jpg',quality=88)
print('ok',img.shape)
