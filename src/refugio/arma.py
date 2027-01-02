# convierte los renders en lo que usa la app: refugio/*.webp y refugio/plano.json
import sys, json, numpy as np, cv2, os, shutil; from revela import *; from PIL import Image
AQ=os.path.dirname(os.path.abspath(__file__)); D=os.environ.get('SALIDA',os.path.join(AQ,'..','..','refugio','')); os.makedirs(D,exist_ok=True)
def web(a,f,q=86,an=None):
    im=Image.fromarray((np.clip(a,0,1)*255+.5).astype('uint8'),'RGBA' if a.shape[2]==4 else 'RGB')
    if an and an<im.width: im=im.resize((an,round(im.height*an/im.width)),Image.LANCZOS)
    im.save(D+f,quality=q,method=6,alpha_quality=92); print(f,im.size,os.path.getsize(D+f)//1024,'KB')
J=json.load(open('out/plano.json')); a=lee('out/cuarto.exr'); H,W=a.shape[:2]; br=brillo(a[...,:3],.9); c=tono(a[...,:3]+br,1.08); al=np.clip(a[...,3:],0,1); al=np.maximum(al,np.clip(br.max(2,keepdims=True)*1.1,0,.9)); rgb=np.clip(np.where(al>.004,c/np.maximum(al,.004),c),0,1)
web(np.dstack([rgb,al]),'cuarto.webp',86); P=np.array(J['P']); py=lambda x,y,z:(lambda v:((v[0]/v[3]+1)/2*100,(1-v[1]/v[3])/2*100))(P@np.array([x,y,z,1.]))
mu=[]; gato=None
for n,(y,z) in J['grupos'].items():
    m=np.clip(lee(f'out/m_{n}.exr')[...,3]*1.02,0,1)
    if m.shape!=(H,W): m=cv2.resize(m,(W,H),interpolation=cv2.INTER_AREA)
    ys,xs=np.where(m>.02); x0,y0,x1,y1=max(0,xs.min()-3),max(0,ys.min()-3),min(W,xs.max()+3),min(H,ys.max()+3); web(np.dstack([rgb[y0:y1,x0:x1],m[y0:y1,x0:x1]]),f'{n}.webp',86); r=[round(x0/W*100,3),round(y0/H*100,3),round((x1-x0)/W*100,3),round((y1-y0)/H*100,3)]
    k={'losa':4745,'baranda':5240}.get(n) or int(5000-(y+(.45 if n.startswith('hoja') else .15))*100+(500 if z>2.5 else 0)); mu.append(dict(n=n,z=k,r=r)); gato=r if n=='gato' else gato
e=lee('out/fuego.exr'); h2,w2=e.shape[:2]; w=(e[...,:3].sum(2)>0); cs=cv2.resize(c,(w2,h2),interpolation=cv2.INTER_AREA); ce=tono(e[...,:3]+brillo(e[...,:3],.9),1.08); d=cv2.GaussianBlur(np.clip((ce-cs).max(2),0,1)*w,(0,0),w2*.004); ys,xs=np.where(w); X,Y=np.arange(w2)[None],np.arange(h2)[:,None]; bo=np.clip(np.minimum((ys.max()-Y)/(h2*.1),(xs.max()-X)/(w2*.05)),0,1); m=np.clip(d*6,0,1)*bo; y_,x_=np.where(m>.02); x0,y0,x1,y1=x_.min(),y_.min(),x_.max()+1,y_.max()+1; web(np.dstack([ce,m])[y0:y1,x0:x1],'brasa.webp',78); brasa=[round(x0/w2*100,3),round(y0/h2*100,3),round((x1-x0)/w2*100,3)]
hx,hy=J['chim']; a0=py(hx-.72,hy-.45,.55); a1=py(hx+.68,hy-.45,.55); an=a1[0]-a0[0]; alto=an*W/100*260/300/H*100; fuego=[round(a0[0]+.02,3),round(a0[1]-alto+.5,3),round(an,3)]
for n,q in (('cielo',2400),('aurora1',2000),('aurora2',2000)): im=cv2.imread(f'out/{n}.png',-1)/255.; web(im[...,[2,1,0]+([3] if im.shape[2]==4 else [])],f'{n}.webp',80,q)
if os.path.exists('out/afuera.exr'): # de noche y un poco fuera de foco: lo de afuera no compite con los agentes
    import cv2
    a=lee('out/afuera.exr').astype(np.float32); a[...,:3]*=np.array([.34,.4,.5],np.float32); a=cv2.GaussianBlur(a,(0,0),2.6); al=np.clip(a[...,3:],0,1); web(np.dstack([np.clip(tono(a[...,:3])/np.maximum(al,.01),0,1),al]),'monte.webp',78)
for n in ('carpeta',): im=Image.open(f'out/o_{n}.png'); im=im.crop(im.getbbox()); im.thumbnail((240,240)); im.save(D+n+'.webp',quality=88)
for n in ('fuego','fuego-quieto'): shutil.copy(f'out/{n}.webp',D)
json.dump(dict(an=W,al=H,P=J['P'],lugares=J['lugares'],obs=J['obs'],lim=J['lim'],esc=J['esc'],losa=J['losa'],muebles=mu,brasa=brasa,fuego=fuego,boca=[*fuego,round(alto,3)],gato=gato),open(D+'plano.json','w'),separators=(',',':')); print(sum(os.path.getsize(D+f) for f in os.listdir(D))//1024,'KB en total')
