# fuego en bucle para la chimenea
import numpy as np, cv2, sys
from PIL import Image
N=np.random.default_rng(3); W,H,F=300,260,36
def ruido(nx,ny,nt):
    g=N.random((nt,ny,nx)); return g
G=[(ruido(7,9,F//4*2//2),1.0,1),(ruido(14,18,F//4),.55,2),(ruido(28,30,F//3),.28,3)]
def s(g,x,y,t): # interpolación suave, repetible en y y t
    nt,ny,nx=g.shape; x=x%nx;y=y%ny;t=t%nt; xi,yi,ti=x.astype(int),y.astype(int),int(t); fx,fy,ft=x-xi,y-yi,t-ti; e=lambda f:f*f*(3-2*f); fx,fy,ft=e(fx),e(fy),e(ft); o=0
    for dt,wt in((0,1-ft),(1,ft)):
        for dy,wy in((0,1-fy),(1,fy)):
            for dx,wx in((0,1-fx),(1,fx)): o=o+g[(ti+dt)%nt,(yi+dy)%ny,(xi+dx)%nx]*wt*wy*wx
    return o
y,x=np.mgrid[0:H,0:W].astype(float); u=x/W*2-1; v=1-y/H; L=[]
for f in range(F):
    p=f/F; n=0
    for g,a,k in G: nt,ny,nx=g.shape; n=n+a*s(g,(x/W)*nx,(y/H)*ny*.8+p*ny*(1 if k<3 else 2),p*nt)
    n/=1.83; lenguas=sum(np.exp(-((u-c-.05*np.sin(2*np.pi*(p+i*.3)+v*5))/w)**2)*h for i,(c,w,h) in enumerate([(-.42,.2,.62),(-.12,.25,.98),(.2,.24,.86),(.5,.17,.55)])); base=np.clip(lenguas,0,1.05); q=base-v*1.02+(n-.5)*.95*(.3+v); q-=np.clip(abs(u)-.72,0,1)*3; q=np.clip(q*1.55,0,1.4); q*=np.clip((v-.10*abs(u)**2-.0)*7,0,1)**.6*np.clip((1-v)*3.2,0,1)
    c=np.stack([np.interp(q,[0,.25,.6,1,1.4],z) for z in([190,255,255,255,255],[26,78,140,196,232],[3,8,22,60,140])],-1); al=np.clip(q*2.1,0,1)**1.2*.96; c=cv2.GaussianBlur(c,(0,0),1); al=cv2.GaussianBlur(al,(0,0),1.1); L.append(Image.fromarray(np.dstack([c,al*255]).clip(0,255).astype('uint8'),'RGBA'))
L[0].save('out/fuego.webp',save_all=True,append_images=L[1:],duration=62,loop=0,quality=70,method=5); L[9].save('out/fuego-quieto.webp',quality=86); b=Image.new('RGBA',(1200,260),(30,14,8,255)); [b.alpha_composite(L[i*9],(i*300,0)) for i in range(4)]; 
for i,n in enumerate(('laptop','taza','carpeta')): pass
q=Image.new('RGBA',(1200,620),(70,40,26,255)); q.paste(b,(0,0)); [q.alpha_composite(Image.open(f'out/o_{n}.png'),(i*380,260)) for i,n in enumerate(('laptop','taza','carpeta'))]; q.convert('RGB').save('p5.png')
