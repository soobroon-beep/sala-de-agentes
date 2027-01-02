# convierte los renders en lo que usa la app: refugio/*.webp y refugio/plano.json
import sys, json, numpy as np, cv2, os, shutil; from revela import *; from PIL import Image
D='../../refugio/'; os.makedirs(D,exist_ok=True); tam=0
def web(a,f,q=86,an=None):
    im=Image.fromarray((np.clip(a,0,1)*255+.5).astype('uint8'),'RGBA' if a.shape[2]==4 else 'RGB')
    if an: im=im.resize((an,round(im.height*an/im.width)),Image.LANCZOS)
    im.save(D+f,quality=q,method=6,alpha_quality=92); print(f,im.size,os.path.getsize(D+f)//1024,'KB'); return im.size
PL={}
for forma in ('ancha','alta'):
    if not os.path.exists(f'out/{forma}_cuarto.exr'): continue
    J=json.load(open(f'out/{forma}.json')); a=lee(f'out/{forma}_cuarto.exr'); H,W=a.shape[:2]; br=brillo(a[...,:3]); c=tono(a[...,:3]+br); al=np.clip(a[...,3:],0,1); al=np.maximum(al,np.clip(br.max(2,keepdims=True)*1.1,0,.9)); 
    if forma=='ancha': yy,xx=np.mgrid[0:H,0:W]; mk=np.exp(-(((xx/W-.94)/.13)**2+((yy/H-1)/.13)**2)**1.5)[...,None]; c=c*(1-mk*.5*np.clip(c.max(2,keepdims=True)*1.6-.5,0,1))
    rgb=np.where(al>.004,c/np.maximum(al,.004),c); rgb=np.clip(rgb,0,1)
    web(np.dstack([rgb,al]),f'{forma}.webp',88); py=lambda x,y,z:(lambda v:((v[0]/v[3]+1)/2*100,(1-v[1]/v[3])/2*100))(np.array(J['P'])@np.array([x,y,z,1.]))
    def recorte(m,pad=3): ys,xs=np.where(m>.02); return max(0,xs.min()-pad),max(0,ys.min()-pad),min(W,xs.max()+pad),min(H,ys.max()+pad)
    pc=lambda x0,y0,x1,y1:[round(x0/W*100,3),round(y0/H*100,3),round((x1-x0)/W*100,3),round((y1-y0)/H*100,3)]
    mu=[]; gato=None
    for n,(y,*_) in J['grupos'].items():
        if n=='pizarron': continue # nadie pasa por detrás
        m=lee(f'out/{forma}_m_{n}.exr')[...,3]
        if m.shape!=(H,W): m=cv2.resize(m,(W,H),interpolation=cv2.INTER_LINEAR)
        m=np.clip(m*1.02,0,1); b=recorte(m); x0,y0,x1,y1=b; web(np.dstack([rgb[y0:y1,x0:x1],m[y0:y1,x0:x1]]),f'{forma}-{n}.webp',88); mu.append(dict(n=n,y=y+(.25 if n in('tronco','planta') else .1),r=pc(*b)));
        if n=='gato': gato=pc(*b)
    luces=[]; f=f'out/{forma}_encendido.exr'
    if os.path.exists(f):
        e=lee(f); w=(e[...,3]>0)|(e[...,:3].sum(2)>0); ce=tono(e[...,:3]+brillo(e[...,:3])); dif=np.abs(ce-c).max(2); zx=[py(q[0],q[1],1.3)[0]/100*W for q in J['puestos']]; paso=zx[1]-zx[0]; xx=np.arange(W)[None]; ys,xs=np.where(w); by0,by1=ys.min(),ys.max()
        for cx in zx:
            v=np.clip(1.25-np.abs(xx-cx)/paso*1.25,0,1)*np.ones((H,1)); v=np.clip(v*1.6,0,1); yy=np.arange(H)[:,None]; bo=np.clip(np.minimum(yy-by0-4,by1-4-yy)/(H*.05),0,1); k=np.clip(dif*9,0,1); k=cv2.GaussianBlur(k.astype(np.float32),(0,0),W*.003); m=np.clip(v*bo*k*w,0,1); m=cv2.GaussianBlur(m.astype(np.float32),(0,0),2); b=recorte(m); x0,y0,x1,y1=b; web(np.dstack([ce,m])[y0:y1,x0:x1],f'{forma}-luz{len(luces)}.webp',84); luces.append(pc(*b))
    brasa=[0,0,0]; f=f'out/{forma}_fuego.exr'
    if os.path.exists(f):
        e=lee(f); h2,w2=e.shape[:2]; w=(e[...,:3].sum(2)>0); cs=cv2.resize(c,(w2,h2),interpolation=cv2.INTER_AREA); ce=tono(e[...,:3]+brillo(e[...,:3])); d=cv2.GaussianBlur(np.clip((ce-cs).max(2),0,1)*w,(0,0),w2*.006); ys,xs=np.where(w); bo=np.clip(np.minimum(np.minimum(np.arange(h2)[:,None]-ys.min(),ys.max()-np.arange(h2)[:,None])/(h2*.07),(xs.max()-np.arange(w2)[None])/(w2*.07)),0,1); m=np.clip(d*6,0,1)*bo; y_,x_=np.where(m>.02); x0,y0,x1,y1=x_.min(),y_.min(),x_.max()+1,y_.max()+1; web(np.dstack([ce,m])[y0:y1,x0:x1],f'{forma}-brasa.webp',78); brasa=[round(x0/w2*100,3),round(y0/h2*100,3),round((x1-x0)/w2*100,3)]
    hx,hy=J['pos']['chim']; k=.86 if forma=='alta' else 1; a0=py(hx-.02-.68*k,hy-.45*k,.55*k); a1=py(hx-.02+.68*k,hy-.45*k,.55*k); an=a1[0]-a0[0]; alto=an*W/100*260/300/H*100; fuego=[round(a0[0]+.1,3),round(a0[1]-alto+.5,3),round(an,3)]
    PL[forma]=dict(forma=forma,an=W,al=H,P=J['P'],pos=J['pos'],puestos=J['puestos'],asientos=J['asientos'],muebles=mu,luces=luces,brasa=brasa,fuego=fuego,boca=[fuego[0],fuego[1],fuego[2],round(alto,3)],gato=gato,foco=[.5,.64] if forma=='ancha' else [.5,.78],talla=1.95 if forma=='ancha' else 1.85)
for n,an in (('cielo',1800),('aurora1',1500),('aurora2',1500)): im=cv2.imread(f'out/{n}.png',-1)/255.; im=im[...,[2,1,0]+([3] if im.shape[2]==4 else [])]; web(im,f'{n}.webp',80,an)
if os.path.exists('out/ancha_afuera.exr'): a=lee('out/ancha_afuera.exr'); al=np.clip(a[...,3:],0,1); web(np.dstack([np.clip(tono(a[...,:3]+brillo(a[...,:3],.5))/np.maximum(al,.01),0,1),al]),'monte.webp',80,2000)
for n in ('laptop','taza','carpeta'): im=Image.open(f'out/o_{n}.png'); im=im.crop(im.getbbox()); im.thumbnail((240,240)); im.save(D+n+'.webp',quality=88)
for n in ('fuego','fuego-quieto'): shutil.copy(f'out/{n}.webp',D)
json.dump(PL,open(D+'plano.json','w'),separators=(',',':')); print(sum(os.path.getsize(D+f) for f in os.listdir(D))//1024,'KB en total')
