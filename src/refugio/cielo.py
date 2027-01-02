# cielo estrellado y dos velos de aurora que se mueven por separado en la app
import numpy as np, cv2
N=np.random.default_rng(11); W,H=4000,1000
y,x=np.mgrid[0:H,0:W].astype(np.float32); t=y/H
c=np.stack([np.interp(t,[0,.45,.8,1],v) for v in ([6,14,34,52],[13,34,78,110],[44,92,150,178])],-1)
g=cv2.GaussianBlur(N.normal(0,1,(H,W)).astype(np.float32),(0,0),90); g/=np.abs(g).max(); c*=1+.14*g[...,None]
g=cv2.GaussianBlur(N.normal(0,1,(H,W)).astype(np.float32),(0,0),45); g/=np.abs(g).max(); c+=np.clip(g,0,1)[...,None]*np.array([26,12,40])*(1-t[...,None])
e=np.zeros((H,W,3),np.float32)
for n,r,b in ((2800,.55,120),(700,.9,190),(110,1.5,255)):
    q=np.zeros((H,W,3),np.float32)
    for _ in range(n): u,v=int(N.uniform(2,W-2)),int(N.uniform(2,H*.97)); q[v,u]=np.array([[215,228,255],[255,240,220],[190,215,255]][N.integers(3)])*N.uniform(.4,1)
    k=cv2.GaussianBlur(q,(0,0),r); e+=k*(2*np.pi*r*r)*(b/255)
    if n==110: e+=cv2.GaussianBlur(q,(0,0),6)*60
cv2.imwrite('out/cielo.png',np.clip(c+e,0,255)[...,::-1].astype('uint8'))
def velo(seed,y0,am,col1,col2,f):
    n=np.random.default_rng(seed); X=np.arange(W)/W; out=np.zeros((H,W,4),np.float32)
    def s(k,p=1): return sum(np.sin(2*np.pi*(X*1.6*q*k+n.random()))*1/(i+1)**p for i,q in enumerate((1,2.1,3.7,6.2)))
    for capa in range(3):
        base=y0+capa*46+am*s(.9+.25*capa)*.4; alt=170+60*s(1.3)*.5; den=np.clip(.55+.45*s(1.7),.05,1.2)
        ray=cv2.GaussianBlur(n.normal(0,1,(1,W)).astype(np.float32),(0,0),5)[0]; ray=ray/np.abs(ray).max(); ray2=cv2.GaussianBlur(n.normal(0,1,(1,W)).astype(np.float32),(0,0),26)[0]; ray2/=np.abs(ray2).max(); m=np.clip(.62+.5*ray+.45*ray2,0,1.5)*den
        d=(base[None]-y)/np.maximum(alt[None]*(1+.5*ray2[None]),60) # 0 en la orilla de abajo, 1 arriba
        i=np.where(d>0,np.exp(-d*2.2)*np.clip(d*9,0,1)*1.25,np.exp(d*26)*0)*m[None]*(1 if capa==0 else .55)
        i=cv2.GaussianBlur(i.astype(np.float32),(0,0),3); mz=np.clip(d,0,1)[...,None]; co=np.array(col1)*(1-mz)+np.array(col2)*mz; out[...,:3]+=co*i[...,None]; out[...,3]+=i
    gl=cv2.GaussianBlur(out,(0,0),40)*.55; out+=gl; a=np.clip(out[...,3]*.95,0,1); rgb=out[...,:3]/np.maximum(out[...,3:],1e-3)
    v=np.clip(np.minimum(x,W-x)/260,0,1); a=a*v*np.clip((H*.98-y)/160,0,1); cv2.imwrite(f,np.dstack([np.clip(rgb,0,255)[...,::-1],a*255]).astype('uint8'))
velo(4,300,300,(80,255,160),(70,120,235),'out/aurora1.png'); velo(33,230,270,(60,240,190),(170,80,225),'out/aurora2.png')
