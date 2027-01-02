import math,sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
f=TTFont(sys.argv[1]); gs=f.getGlyphSet(); cm=f.getBestCmap(); hm=f['hmtx']
S=100/f['OS/2'].sCapHeight
X0,BASE=6,172; x=X0; out=[]
for i,ch in enumerate('Nova Agents'):
    g=cm[ord(ch)]
    if ch!=' ':
        p=SVGPathPen(gs,ntos=lambda v:('%.1f'%v).rstrip('0').rstrip('.')); gs[g].draw(TransformPen(p,(S,0,0,-S,x,BASE))); out.append(p.getCommands())
    x+=hm[g][0]*S*(1.15 if ch==' ' else 1)-1.5
W=x
n=lambda v:('%.1f'%v).rstrip('0').rstrip('.')
def cinta(P,wmax,k=60,pico=.62):
    a=[];b=[]
    for i in range(k+1):
        t=i/k;m=1-t
        px=m**3*P[0][0]+3*m*m*t*P[1][0]+3*m*t*t*P[2][0]+t**3*P[3][0]; py=m**3*P[0][1]+3*m*m*t*P[1][1]+3*m*t*t*P[2][1]+t**3*P[3][1]
        dx=3*m*m*(P[1][0]-P[0][0])+6*m*t*(P[2][0]-P[1][0])+3*t*t*(P[3][0]-P[2][0]); dy=3*m*m*(P[1][1]-P[0][1])+6*m*t*(P[2][1]-P[1][1])+3*t*t*(P[3][1]-P[2][1])
        L=math.hypot(dx,dy); w=wmax/2*(math.sin(math.pi*t**(math.log(.5)/math.log(pico)))**.75 if 0<t<1 else 0)+.9
        a.append((px-dy/L*w,py+dx/L*w)); b.append((px+dy/L*w,py-dx/L*w))
    q=a+b[::-1]; return 'M'+'L'.join(f'{n(x)} {n(y)}' for x,y in q)+'Z'
def estrella(x,y,r,rx=None):
    rx=rx or r*.74; c=.13
    return f'M{n(x)} {n(y-r)}Q{n(x+rx*c)} {n(y-r*c)} {n(x+rx)} {n(y)}Q{n(x+rx*c)} {n(y+r*c)} {n(x)} {n(y+r)}Q{n(x-rx*c)} {n(y+r*c)} {n(x-rx)} {n(y)}Q{n(x-rx*c)} {n(y-r*c)} {n(x)} {n(y-r)}Z'
R=W
arriba=cinta([(R*.565,58),(R*.70,16),(R*.94,-2),(R*.972,46)],23)
abajo=cinta([(R*.655,226),(R*.55,256),(R*.36,286),(R*.345,232)],23)
est=[estrella(R+32,68,52),estrella(R+1,20,21),estrella(R*.245,238,42),estrella(R*.338,203,18)]
VB=(0,-4,R+72,288)
svg=f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="{' '.join(n(v) for v in VB)}" role="img" aria-label="Nova Agents"><defs><linearGradient id="a" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#9d6bff"/><stop offset=".55" stop-color="#b06bff"/><stop offset="1" stop-color="#d8b4fe"/></linearGradient><linearGradient id="t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#e3dcff"/></linearGradient></defs><path fill="url(#a)" d="{arriba}{abajo}{''.join(est)}"/><path fill="url(#t)" stroke="url(#t)" stroke-width="3" stroke-linejoin="round" d="{''.join(out)}"/></svg>'''
open(sys.argv[2],'w').write(svg); print(VB,len(svg))
