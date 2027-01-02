# El fondo de la app: el paisaje del refugio fuera de foco (noche.webp, quieto) y su aurora aparte (aurora.webp, se mueve despacio en css/nova.css)
import os, numpy as np, cv2
from PIL import Image
R=np.random.default_rng(3); W,H=1920,1200; AQ=os.path.dirname(os.path.abspath(__file__)); RF=os.path.join(AQ,'..','..','refugio',''); O=os.path.join(AQ,'..','..','icons','fondo',''); os.makedirs(O,exist_ok=True); Y,X=np.mgrid[0:H,0:W].astype(np.float32); u=X/W; v=Y/H
def sale(c,n): # un poco de grano: sin eso los degradados oscuros salen en escalones
    c=np.clip(c*255+R.normal(0,.9,c.shape[:2]+(1,)),0,255).round().astype(np.uint8); Image.fromarray(c).save(O+n+'.webp',quality=90,method=6)
h=lambda s: np.array([int(s[i:i+2],16) for i in (1,3,5)],np.float32)/255
luz=lambda x,y,rx,ry,p=2: np.exp(-(((u-x)/rx)**2+((v-y)/ry)**2)**(p/2))[...,None]
L=lambda f: np.asarray(Image.open(RF+f).convert('RGBA')).astype(np.float32)/255
gris=lambda c: c.mean(-1,keepdims=True)+(c-c.mean(-1,keepdims=True))*.78
c=h('#070b16')*(1-v[...,None])+h('#0e1a30')*v[...,None]; A=np.zeros((H,W,3),np.float32)
for f,a,y0,hh in [('aurora2.webp',.75,-.05,.8),('aurora1.webp',.95,-.02,.72)]:
    p=L(f); p=p[:,int(p.shape[1]*.2):int(p.shape[1]*.8)]; p=cv2.resize(p,(W,int(H*hh))); q=np.zeros((H,W,4),np.float32); o=int(H*y0); src=p[max(0,-o):]; q[:src.shape[0]]=src; A+=q[...,:3]*q[...,3:]*a*.62
m=L('monte.webp'); k=m.shape[1]; m=m[:,int(k*.18):int(k*.62)]; hh=int(W*m.shape[0]/m.shape[1]); m=cv2.resize(m,(W,hh),interpolation=cv2.INTER_CUBIC); q=np.zeros((H,W,4),np.float32); q[H-hh:]=m
c=c*(1-q[...,3:])+q[...,:3]*q[...,3:]*.8; A*=1-q[...,3:]
sale(gris(cv2.GaussianBlur(c,(0,0),20))*.72,'noche')
A=gris(cv2.GaussianBlur(A,(0,0),20))*.72; A=cv2.resize(A,(960,600),interpolation=cv2.INTER_AREA); al=A.max(-1,keepdims=True); x=np.linspace(0,1,960)[None,:,None]; M=al.max(); al2=np.clip(al/M,0,1); col=np.clip(A/np.maximum(al2,.004),0,1)
Image.fromarray((np.dstack([col,al2])*255).round().astype(np.uint8)).save(O+'aurora.webp',quality=86,method=6)
