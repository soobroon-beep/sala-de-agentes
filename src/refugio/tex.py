import numpy as np, random, math
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from scipy.ndimage import gaussian_filter, zoom
R=random.Random(3); N=np.random.default_rng(5)
F=lambda s,b='SemiBold': ImageFont.truetype(f'/usr/share/fonts/opentype/inter/Inter-{b}.otf',s)
# ── alfombra kilim: zigzag y rombos ──
def kilim(W,H,f):
    S=8; w,h=W//S,H//S; a=np.zeros((h,w),int); y,x=np.mgrid[0:h,0:w]
    crema,rojo,osc,nar=0,1,2,3
    a[:]=rojo; P=52; u=(x%P)-P/2+.5; v=(y%P)-P/2+.5; d=abs(u)+abs(v)
    a[d<P*.5]=crema; a[d<P*.42]=rojo; a[d<P*.30]=crema; a[d<P*.2]=osc; a[d<P*.1]=nar
    u2=((x+P//2)%P)-P/2+.5; v2=((y+P//2)%P)-P/2+.5; d2=abs(u2)+abs(v2); m=d2<P*.5; a[m&(d2<P*.44)]=rojo; a[m&(d2<P*.34)]=crema; a[m&(d2<P*.24)]=rojo; a[m&(d2<P*.12)]=crema
    b=20; z=abs(((x if True else y)%12)-5.5)
    for e,(c,cc) in {(0,4):(osc,osc),(4,7):(crema,crema)}.items():
        for m in (y,h-1-y,x,w-1-x): a[(m>=e[0])&(m<e[1])&(np.minimum(np.minimum(y,h-1-y),np.minimum(x,w-1-x))==m)]=c
    mm=np.minimum(np.minimum(y,h-1-y),np.minimum(x,w-1-x)); t=np.where((y<b)|(h-1-y<b),x,y); tri=abs((t%14)-6.5); s=(mm>=7)&(mm<16); a[s]=rojo; a[s&((mm-7)>tri*1.2)]=crema; a[(mm>=16)&(mm<18)]=osc
    col=np.array([[238,219,188],[176,52,40],[92,26,30],[224,128,52]],float); im=col[a]; im=np.kron(im,np.ones((S,S,1)))[:H,:W]
    yy,xx=np.mgrid[0:im.shape[0],0:im.shape[1]]; te=1+.07*np.sin(xx*2*np.pi/8)*np.cos(yy*2*np.pi/4)+N.normal(0,.05,im.shape[:2]); va=gaussian_filter(N.normal(0,1,im.shape[:2]),40); te+=va/np.abs(va).max()*.08
    Image.fromarray(np.clip(im*te[...,None],0,255).astype('uint8')).save(f)
kilim(2080,1456,'tex/kilim.png')
# redonda: anillos
n=1400; y,x=np.mgrid[0:n,0:n]; r=np.hypot(x-n/2,y-n/2)/(n/2); an=np.arctan2(y-n/2,x-n/2); im=np.zeros((n,n,3)); C=np.array([[238,219,188],[176,52,40],[92,26,30],[224,128,52]],float); a=np.ones((n,n),int)
def zz(k): return abs(((an/(2*np.pi)*k)%1)-.5)*2
a[r>.95]=2;a[(r>.9)&(r<=.95)]=0
s=(r>.72)&(r<=.9);a[s]=1;a[s&((r-.72)/.18>zz(36))]=0;a[(r>.69)&(r<=.72)]=2
s=(r>.45)&(r<=.69);a[s]=0;q=abs((r-.57)/.12)+zz(14);a[s&(q<.95)]=1;a[s&(q<.62)]=0;a[s&(q<.34)]=2;a[(r>.42)&(r<=.45)]=2;a[r<=.42]=1;q=r/.42+zz(8)*.6;a[(r<=.42)&(q<.95)]=0;a[(r<=.42)&(q<.62)]=3;a[(r<=.42)&(q<.35)]=2
im=C[a]*(1+.07*np.sin(r*n*.9)*np.cos(an*500)+N.normal(0,.05,(n,n)))[...,None]; Image.fromarray(np.clip(im,0,255).astype('uint8')).save('tex/redonda.png')
# ── manta y cojín tejido ──
def tejido(W,H,f,bg,fg,P=64):
    y,x=np.mgrid[0:H,0:W]; u=abs((x%P)/P-.5)*2; z=((y/P*1.0+u*.9)%1); a=(z<.36); im=np.where(a[...,None],np.array(fg,float),np.array(bg,float)); te=1+.10*np.sin(x*2*np.pi/8)*np.sin(y*2*np.pi/8)+N.normal(0,.04,(H,W)); Image.fromarray(np.clip(im*te[...,None],0,255).astype('uint8')).save(f)
tejido(640,1280,'tex/manta.png',(240,224,198),(186,62,46),128); tejido(512,512,'tex/cojin.png',(240,224,198),(196,74,48),128)
# ── tronco ──
n=900; y,x=np.mgrid[0:n,0:n]; ru=zoom(N.normal(0,1,(9,9)),n/9,order=3)[:n,:n]; r=np.hypot(x-n*.47,y-n*.52)+ru*9; k=(np.sin(r*.28+ru)*.5+.5)**1.5*.55+.3*(r/n*2); g=(np.sin(np.arctan2(y-n*.52,x-n*.47)*9+ru)>.992)*.5; c1,c2=np.array([222,160,92.]),np.array([150,88,42.]); im=c1+(c2-c1)*np.clip(k+g,0,1)[...,None]; Image.fromarray(np.clip(im+N.normal(0,4,(n,n,1)),0,255).astype('uint8')).save('tex/tronco.png')
# ── pantallas ──
def lienzo(c=(13,17,38)): im=Image.new('RGB',(1280,760),c); return im,ImageDraw.Draw(im)
im,d=lienzo(); d.rectangle((0,0,1280,58),fill=(24,30,60)); [d.ellipse((26+i*34,20,44+i*34,38),fill=c) for i,c in enumerate([(255,110,100),(255,200,80),(120,220,120)])]
d.rectangle((0,58,230,760),fill=(18,23,48)); [d.rounded_rectangle((28,92+i*46,28+R.randint(80,170),106+i*46),7,fill=(70,84,140)) for i in range(13)]
cs=[(130,170,255),(190,140,255),(120,230,200),(255,180,110),(150,162,200)]; yy=96; ind=0
while yy<730:
    x=274+ind*44
    for _ in range(R.randint(1,5)): w=R.randint(40,190); d.rounded_rectangle((x,yy,x+w,yy+15),7,fill=R.choice(cs)); x+=w+16
    ind=max(0,min(5,ind+R.choice([-1,0,0,1,1]))); yy+=33
im.save('tex/p_codigo.png')
# montaña al amanecer
W,H=1280,760; y,x=np.mgrid[0:H,0:W]; t=(y/H)[...,None]; im=np.array([70,90,200.])*(1-t)+np.array([255,170,150.])*t; im+=np.exp(-(((x-880)/200)**2+((y-330)/180)**2))[...,None]*np.array([90,70,20.])
def cresta(b,am,s,c1,c2):
    g=np.random.default_rng(s); h=sum(np.interp(np.arange(W),np.linspace(0,W,n),g.normal(0,1,n))*am/(i+1)**1.1 for i,n in enumerate([6,12,26,60,130])); return b-h,c1,c2
for b,am,s,c1,c2 in [(430,90,4,(190,170,230),(110,110,190)),(540,80,8,(110,110,190),(60,66,140)),(650,50,12,(44,48,110),(22,26,66))]:
    h,c1,c2=cresta(b,am,s,c1,c2); m=y>h[None,:]; q=np.clip((y-h[None,:])/190,0,1)[...,None]; col=np.array(c1,float)*(1-q)+np.array(c2,float)*q; sn=(y-h[None,:]<46+18*np.sin(x/17.)+14*np.sin(x/7.))&m; col[sn]=col[sn]*.35+np.array([245,244,255])*.65; im=np.where(m[...,None],col,im)
Image.fromarray(np.clip(im,0,255).astype('uint8')).save('tex/p_montana.png')
im,d=lienzo((16,20,46)); d.rounded_rectangle((50,46,420,76),12,fill=(120,135,200)); d.rounded_rectangle((50,96,300,114),8,fill=(64,76,130)); v=[.3,.42,.36,.55,.5,.68,.62,.8,.92]
for i,q in enumerate(v): x=76+i*128; d.rounded_rectangle((x,690-q*500,x+74,690),14,fill=[(110,140,255),(160,120,255),(90,210,230)][i%3])
d.line([(113+i*128,640-q*500) for i,q in enumerate(v)],fill=(198,244,50),width=9,joint='curve'); [d.ellipse((101+i*128,628-q*500,125+i*128,652-q*500),fill=(240,255,200)) for i,q in enumerate(v)]; im.save('tex/p_barras.png')
im,d=lienzo((26,24,62)); d.rounded_rectangle((44,40,400,72),12,fill=(160,150,230))
for c in range(3):
    x=44+c*408; d.rounded_rectangle((x,110,x+378,720),22,fill=(40,38,90)); d.rounded_rectangle((x+24,134,x+190,154),9,fill=[(255,180,90),(120,200,255),(130,235,170)][c]); yy=180
    for q in range([3,2,3][c]): h=R.choice([130,160]); d.rounded_rectangle((x+20,yy,x+358,yy+h),16,fill=(66,62,140)); d.rounded_rectangle((x+42,yy+24,x+260,yy+40),7,fill=(205,200,255)); d.rounded_rectangle((x+42,yy+56,x+200,yy+68),6,fill=(130,124,205)); d.ellipse((x+306,yy+h-52,x+340,yy+h-18),fill=R.choice([(255,140,110),(120,220,200),(190,150,255)])); yy+=h+18
im.save('tex/p_tablero.png')
# ── pizarrón ──
W,H=2000,1000; im=Image.new('RGB',(W,H),(246,244,250)); d=ImageDraw.Draw(im); g=(168,170,196)
def nota(x,y,c,r,s=116):
    q=Image.new('RGBA',(s+40,s+40),(0,0,0,0)); e=ImageDraw.Draw(q); e.rectangle((26,28,s+22,s+24),fill=(60,50,80,70)); q=q.filter(ImageFilter.GaussianBlur(5)); e=ImageDraw.Draw(q); e.rectangle((20,20,20+s,20+s),fill=c); [e.rounded_rectangle((34,44+i*24,34+R.randint(44,84),52+i*24),4,fill=tuple(int(v*.62) for v in c)) for i in range(3)]; q=q.rotate(r,resample=Image.BICUBIC); im.paste(q,(x-20,y-20),q)
am,ro,az,ve,na=(255,206,70),(255,120,160),(110,180,255),(130,225,170),(255,160,90)
d.rounded_rectangle((70,60,330,84),12,fill=(120,90,210)); [d.rounded_rectangle((400,64+i*34,400+w,76+i*34),6,fill=g) for i,w in enumerate([180,130,160])]
for a,b in [((200,290),(360,400)),((360,400),(250,560)),((360,400),(520,330)),((250,560),(430,690))]: d.line((a,b),fill=(120,124,160),width=7)
nota(130,220,az,4);nota(310,330,am,-5);nota(470,250,ro,6);nota(180,510,am,-3);nota(380,620,ro,5);nota(560,520,az,-6);nota(120,760,na,5)
d.line((780,60,780,940),fill=(196,198,220),width=6)
d.rounded_rectangle((850,60,1090,84),12,fill=(230,110,70)); nota(860,160,am,-4,140);nota(1080,230,ro,5,140);nota(900,430,ve,3,140);nota(1120,520,am,-6,140);nota(880,720,az,4,140);[d.rounded_rectangle((1060,770+i*36,1060+w,782+i*36),6,fill=g) for i,w in enumerate([230,180,210])]
d.line((1360,60,1360,940),fill=(196,198,220),width=6); d.rounded_rectangle((1430,60,1700,84),12,fill=(40,160,110))
for i in range(5):
    y=160+i*158; d.rounded_rectangle((1430,y,1530,y+100),20,fill=(46,178,118)); d.line([(1453,y+52),(1473,y+74),(1510,y+28)],fill=(255,255,255),width=14,joint='curve'); d.rounded_rectangle((1570,y+22,1570+R.randint(230,340),y+40),9,fill=(120,124,160)); d.rounded_rectangle((1570,y+62,1570+R.randint(140,260),y+76),7,fill=g)
im.save('tex/pizarron.png')
