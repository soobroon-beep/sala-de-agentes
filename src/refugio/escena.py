# El refugio de Nova Agents: una cabaña larga con áreas de trabajo, sala de espera y segundo piso.
# Uso: escena.py <capa> <ancho_px> <muestras> [x0 y0 x1 y1]   capas: cuarto, fuego, afuera, mascaras, datos
import sys, json, time, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
A = sys.argv[1:]; CAPA, PX, SPP = A[0], int(A[1]), int(A[2]); BORDE = list(map(float, A[3:7])) if len(A) > 6 else None
T = os.path.dirname(os.path.abspath(__file__)) + '/tex/'; OUT = os.path.dirname(os.path.abspath(__file__)) + '/out/'; os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
import addon_utils
try: addon_utils.enable('cycles')
except Exception as e: print(e)
ALTA = False; YB, YF, X1 = 7.4, -8.5, 21.0; LZ, LX, LY = 3.35, 10.8, 2.7 # tapanco: altura, desde dónde, orilla de enfrente
LUG = []; OBS = []   # lugares donde trabajan y cosas que no se atraviesan (rectángulos: x, y, medio ancho, medio fondo, piso)
def lugar(area, x, y, z=0, **k): LUG.append(dict(a=area, x=round(x, 2), y=round(y, 2), z=round(z, 2), **k))
def choca(x, y, w, d, p=0): OBS.append([round(x, 2), round(y, 2), round(w / 2, 2), round(d / 2, 2), p])

# ── materiales ──
pino_ = madera('pino', hexc('#d08a4a'), hexc('#8f5226')); nogal = madera('nogal', hexc('#a2602f'), hexc('#5b2f17')); nogalY = madera('nogalY', hexc('#a2602f'), hexc('#5b2f17'), 'y'); nogalZ = madera('nogalZ', hexc('#a2602f'), hexc('#5b2f17'), 'z'); vigaM = madera('viga', hexc('#a8622f'), hexc('#552b14'), 'x', .45, .3, .8); mesaM = madera('mesa', hexc('#e0a05c'), hexc('#a9652f'), 'x', .32, .5)
cobre = base('cobre', hexc('#e0814a'), .24, 1, coat=.3); cobreO = base('cobreO', hexc('#9a4f2b'), .34, 1); laton = base('laton', hexc('#f0b45e'), .22, 1); negro = base('negro', hexc('#15151f'), .35, coat=.5); marino = base('marino', hexc('#232a4d'), .32, coat=.6); perla = base('perla', hexc('#eee6e6'), .25, coat=.7); gris = base('gris', hexc('#6a6f86'), .4, .6)
piedra = [bump(base(f'piedra{i}', hexc(c), .75), 7, .5, .05) for i, c in enumerate(['#9a8f88', '#84796f', '#aaa095', '#746a66'])]; hollin = base('hollin', hexc('#1c130f'), .9)
naranja = tela(base('naranja', hexc('#d9591f'), .95, sheen=.25), 45, .8); naranjaO = tela(base('naranjaO', hexc('#bd491b'), .95, sheen=.25), 45, .8); blanco = base('blancoM', hexc('#f4efe6'), .3, coat=.5); terra = base('terra', hexc('#c9683c'), .55); cremaM = base('crema', hexc('#efe0c4'), .5, coat=.2); azulM = base('azulM', hexc('#3e6f9e'), .3, coat=.5)
def brilla(n, c, f): return base(n, (0, 0, 0), .5, emi=hexc(c), fe=f)
foco = brilla('foco', '#ffb765', 42); velaM = brilla('vela', '#ffae4e', 26); pantM = base('pantalla', hexc('#ffe3ae'), .5, emi=hexc('#ffc06a'), fe=3.4); brasa = brilla('brasa', '#ff5a14', 9); cristal = base('cristal', (.8, .92, 1), .03, alfa=.13, coat=1)

# ── piso de duela ──
def piso():
    m = base('piso', rug=.34, coat=.35); nt = m.node_tree; p = nt.nodes['Principled BSDF']; tc = nodo(nt, 'ShaderNodeTexCoord'); br = nodo(nt, 'ShaderNodeTexBrick', offset=.37, offset_frequency=2)
    for k, v in dict(Scale=1, _=0).items():
        if k in br.inputs: br.inputs[k].default_value = v
    br.inputs['Brick Width'].default_value = 3.1; br.inputs['Row Height'].default_value = .36; br.inputs['Mortar Size'].default_value = .009; br.inputs['Mortar Smooth'].default_value = .4; br.inputs['Color1'].default_value = (0, 0, 0, 1); br.inputs['Color2'].default_value = (1, 1, 1, 1); br.inputs['Mortar'].default_value = (.5, .5, .5, 1)
    nt.links.new(tc.outputs['Object'], br.inputs['Vector'])
    sep = nodo(nt, 'ShaderNodeVectorMath', operation='SCALE'); sep.inputs['Scale'].default_value = 40; nt.links.new(br.outputs['Color'], sep.inputs[0]); add = nodo(nt, 'ShaderNodeVectorMath', operation='ADD'); mp = nodo(nt, 'ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.5, 6.5, 1); nt.links.new(tc.outputs['Object'], mp.inputs[0]); nt.links.new(mp.outputs[0], add.inputs[0]); nt.links.new(sep.outputs[0], add.inputs[1])
    n = nodo(nt, 'ShaderNodeTexNoise', _Scale=1.4, _Detail=7, _Roughness=.6, _Distortion=.9); nt.links.new(add.outputs[0], n.inputs['Vector']); r = nodo(nt, 'ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position = .3; e[0].color = (*hexc('#6e3519'), 1); e[1].position = .78; e[1].color = (*hexc('#c27a42'), 1); nt.links.new(n.outputs[0], r.inputs[0])
    hs = nodo(nt, 'ShaderNodeHueSaturation'); mr = nodo(nt, 'ShaderNodeMapRange'); mr.inputs['To Min'].default_value = .62; mr.inputs['To Max'].default_value = 1.12; nt.links.new(br.outputs['Color'], mr.inputs[0]); nt.links.new(mr.outputs[0], hs.inputs['Value']); nt.links.new(r.outputs[0], hs.inputs['Color'])
    mx = nodo(nt, 'ShaderNodeMix', data_type='RGBA'); nt.links.new(br.outputs['Fac'], mx.inputs[0]); nt.links.new(hs.outputs[0], mx.inputs[6]); mx.inputs[7].default_value = (*hexc('#2a120a'), 1); nt.links.new(mx.outputs[2], p.inputs['Base Color'])
    inv = nodo(nt, 'ShaderNodeMath', operation='MULTIPLY_ADD'); inv.inputs[1].default_value = -1; nt.links.new(br.outputs['Fac'], inv.inputs[0]); s2 = nodo(nt, 'ShaderNodeMath', operation='MULTIPLY'); s2.inputs[1].default_value = .18; nt.links.new(n.outputs[0], s2.inputs[0]); nt.links.new(s2.outputs[0], inv.inputs[2]); bu = nodo(nt, 'ShaderNodeBump', _Strength=.35, _Distance=.02); nt.links.new(inv.outputs[0], bu.inputs['Height']); nt.links.new(bu.outputs[0], p.inputs['Normal'])
    plano(m, 70, 30 + YB, x=0, y=(YB - 30) / 2, parado=False)
piso()


# ── estructura: ventanal largo, cerchas y muros de tronco ──
H = 11.5
def estructura():
    y = YB; zoc = .42; caja(nogal, 0, y, 0, 60, .34, zoc, .03)
    for i in range(-15, 16): x = i * 1.9; viga(negro, (x, y, zoc), (x, y, H + 2), .11, .11, .02)
    for z in (3.2, 6.1, 9.0): viga(negro, (-30, y, z), (30, y, z), .11, .11, .02)
    for a, b in ((-12.2, -7.2), (9.6, 4.6), (-21.9, -17.6), (22.6, 18.2)): viga(vigaM, (a, y - .34, 0), (b, y - .34, H), .44, .54, .05)
    for a, b in ((-14.6, -9.0), (12.0, 6.4)): viga(vigaM, (a, y - .1, 0), (b, y - .1, H), .3, .34, .04)
    for z in (4.9, 7.9): viga(vigaM, (-30, y - .42, z), (LX - .6 if z < 5 else 30, y - .42, z), .24, .28, .04)
    for s in (-1, 1):   # muros de tronco a los lados
        for i in range(24): cil(vigaM, 0, 0, 0, .25, 20, 20, .03).matrix_world = Matrix.Translation((s * (X1 + .35), -12.4, .24 + i * .47)) @ Matrix.Rotation(-math.pi / 2, 4, 'X')
estructura()

# ── faroles, lámparas ──
def farol(x, y, z, k=1):
    with en(x, y, z, 0, k):
        caja(laton, 0, 0, 0, .3, .3, .05, .015); caja(laton, 0, 0, .46, .3, .3, .045, .015); torno(laton, [(.15, 0), (.07, .09), (.05, .1), (0, .1)], 0, 0, .5, 24)
        for a in (-1, 1):
            for b in (-1, 1): caja(laton, a * .13, b * .13, .05, .022, .022, .41, .004)
        cil(velaM, 0, 0, .05, .075, .27, 24, .02); bola(velaM, 0, 0, .37, .045, (1, 1, 1.6), 16); dona(laton, 0, 0, .68, .09, .012, 24, 8, Matrix.Rotation(math.pi / 2, 4, 'X')); luz('POINT', 0, 0, .3, 16 * k, (1, .62, .28), .12)
def colgante(x, y, z):
    with en(x, y, z):
        torno(cobre, [(.13, .5), (.17, .46), (.2, .34), (.44, .2), (.66, .03), (.67, 0), (.645, 0), (.42, .17), (.17, .31), (.13, .4)], n=56); cil(cobreO, 0, 0, .48, .09, .2, 24); tubo(negro, [(0, 0, .66), (0, 0, 8)], .018, liso=False); bola(foco, 0, 0, .1, .15, n=24); luz('SPOT', 0, 0, .02, 620, (1, .66, .34), .2, mira=tuple((ST['M'] @ Vector((0, 0, -5)))), ang=125); luz('POINT', 0, 0, -.1, 26, (1, .68, .36), .2)
def aplique(x, y, z):
    with en(x, y, z): torno(cobre, [(.1, .3), (.14, .26), (.36, .02), (.37, 0), (.34, 0), (.12, .2)], n=40); bola(foco, 0, 0, .06, .09, n=16); tubo(negro, [(0, 0, .28), (0, .1, .5), (0, .4, .55)], .02); luz('POINT', 0, 0, -.05, 24, (1, .66, .34), .12)

for x in (-7.6, -3.5): colgante(x, 2.4, 5.2)
for x, y in ((1.9, 0), (-15.2, -4), (15.2, -3), (8.5, 0), (-5.8, -2)): luz('SPOT', x, y - .5, 7.5, 520, (1, .7, .42), .5, mira=(x, y, 0), ang=95)
def chimenea(x, y):
    k = 1
    with en(x, y, 0, 0, k):
        for c, (r, z, n) in enumerate([(1.72, 0, 17), (1.66, .24, 15)]):
            for i in range(n):
                a = 360 / n * (i + .5 * c); arco(piedra[R.randrange(4)], r - .6, r + R.uniform(-.04, .05), a, a + 360 / n - 1.6, z, z + .235, .045, 4)
        cil(piedra[1], 0, 0, 0, 1.2, .45, 48); cil(hollin, 0, 0, .44, 1.2, .04, 48)
        ab = 62; c0 = 270 + 12 # boca hacia el cuarto
        arco(cobre, 1.16, 1.26, c0 + ab, c0 + 360 - ab, .5, 1.85, .02, 48); arco(hollin, 1.12, 1.15, c0 + ab, c0 + 360 - ab, .5, 1.85, .005, 40)
        for z in (.5, 1.85): dona(cobreO, 0, 0, z, 1.25, .06, 72, 12)
        for s in (-1, 1): a = math.radians(c0 + s * ab); viga(cobreO, (1.22 * math.cos(a), 1.22 * math.sin(a), .5), (1.22 * math.cos(a), 1.22 * math.sin(a), 1.85), .09, .09, .02)
        for s in (-.5, 0, .5): a = math.radians(c0 + s * ab); tubo(negro, [(1.23 * math.cos(a), 1.23 * math.sin(a), .5), (1.23 * math.cos(a), 1.23 * math.sin(a), 1.85)], .017, liso=False)
        torno(cobre, [(1.3, 1.85), (1.33, 1.95), (1.3, 2.05), (1.0, 2.6), (.68, 3.2), (.5, 3.7), (.44, 3.95), (.42, 4.1)], n=64, sub=1); torno(cobre, [(.4, 4.0), (.4, 12)], n=48)
        for z in (4.1, 5.9, 7.7): dona(cobreO, 0, 0, z, .42, .05, 48, 10)
        for i in range(12): a = math.radians(i * 30); bola(cobreO, 1.3 * math.cos(a), 1.3 * math.sin(a), 1.96, .035, n=10)
        # leños y brasas
        cor = bump(base('corteza', hexc('#4a2c1a'), .9), 14, .9, .05)
        for a, b in [((-.55, -.3, .6), (.55, -.15, .62)), ((-.5, .2, .62), (.5, .1, .6)), ((-.42, .1, .78), (.35, -.35, .74)), ((-.2, -.45, .72), (.25, .35, .84))]: tubo(cor, [a, b], .1, 12, liso=False)
        for i in range(46): a = R.uniform(0, 6.28); r = R.uniform(0, .62); bola(brasa, r * math.cos(a), r * math.sin(a) * .7, .52 + R.uniform(0, .05), R.uniform(.03, .07), n=8)
        f = 2.0 if CAPA == 'fuego' else 1.0
        luz('POINT', 0, -.5, 1.05, 330 * f, (1, .42, .12), .3); luz('POINT', .1, -1.5, .9, 120 * f, (1, .45, .14), .4)
        o = luz('AREA', .15, -1.25, 1.1, 260 * f, (1, .45, .14), 1.1, mira=tuple(ST['M'] @ Vector((1.6, -6, .2)))) 
        # leña al lado y herramientas
        for i in range(5): tubo(cor, [(1.95 + (i % 3) * .2 + (i // 3) * .1, -.35, .1 + (i // 3) * .17), (1.95 + (i % 3) * .2 + (i // 3) * .1, .4, .1 + (i // 3) * .17)], .095, 12, liso=False); cil(imagen('tronco', T + 'tronco.png', .8), 1.95 + (i % 3) * .2 + (i // 3) * .1, -.36, .1 + (i // 3) * .17, .09, .004, bev=0) if 0 else None

# ── muebles ──
def silla(x, y, r=180):
    with en(x, y, 0, r):
        for i in range(5): a = i * 72 + 10; c, s = math.cos(math.radians(a)), math.sin(math.radians(a)); viga(negro, (0, 0, .13), (c * .36, s * .36, .09), .06, .05, .015); bola(negro, c * .36, s * .36, .05, .05, n=12)
        cil(gris, 0, 0, .12, .035, .32, 16); caja(marino, 0, .02, .42, .7, .64, .14, .06, 5)
        arco(marino, 1.02, 1.13, 270 - 20, 270 + 20, .56, 1.5, .05, 14).matrix_world = ST['M'] @ Matrix.Translation((0, .72, 0))
aceroL = base('aceroL', hexc('#8f96b8'), .3, .55, coat=.6); limaE = brilla('limaE', '#c6f432', 1.6); pantE = {}
def estrella(mat, x, y, z, r, rx=0):
    vs = [(0, 0, 0)]; n = 48
    for i in range(n): a = 2 * math.pi * i / n; q = r * (abs(math.cos(a)) ** .55 + abs(math.sin(a)) ** .55) ** (-1 / .55) * 2 ** (1 / .55) / 3.5; vs.append((q * math.cos(a), 0, q * math.sin(a)))
    with en(x, y, z, 0, 1, rx): pon(malla(vs, [(0, i + 1, (i + 1) % n + 1) for i in range(n)]), mat, 'estrella', suave=False)
def laptop(x, y, z, r=14, k=1):
    with en(x, y, z, r, k):
        caja(aceroL, 0, 0, 0, .98, .64, .035, .015, 3); caja(negro, 0, .03, .034, .84, .36, .004, .001)
        with en(0, -.32, .03, 0, 1, 15): caja(aceroL, 0, 0, 0, .98, .032, .62, .02, 4); estrella(limaE, 0, -.019, .32, .15)
def lamparita(x, y, z, col, s=1):
    m = base('lam' + col, hexc(col), .3, coat=.6)
    with en(x, y, z): cil(m, 0, 0, 0, .13, .03, 24); tubo(m, [(0, 0, .03), (0, 0, .52)], .016, liso=False); tubo(m, [(0, 0, .5), (s * .14, -.03, .66), (s * .3, -.06, .62)], .016); torno(m, [(.03, .1), (.06, .07), (.13, -.03), (.12, -.03), (.05, .05)], s * .33, -.07, .55, 24); bola(foco, s * .33, -.07, .56, .035, n=12); luz('POINT', s * .33, -.09, .5, 9, (1, .7, .4), .06)
def tapete(x, y, w, d, c1, c2, z=0):
    caja(tela(base('tap' + c1, hexc(c1), .95, sheen=.35), 50, .7), x, y, z + .004, w, d, .03, .012); caja(tela(base('tap' + c2, hexc(c2), .95, sheen=.35), 50, .7), x, y, z + .01, w - .36, d - .36, .03, .012); fl = base('fleco', hexc('#efdcba'), .95)
    for s in (-1, 1):
        for i in range(int(d * 11)): yy = y - d / 2 + .04 + i * (d - .08) / max(1, int(d * 11) - 1); tubo(fl, [(x + s * w / 2, yy, z + .03), (x + s * (w / 2 + .15), yy, z + .012)], .012, 4, liso=False)
N = [0]
def escritorio(area, x, y, c1, c2, z=0, w=2.7, cosas=(), tap=True, hh=.9):
    """escritorio de frente: el agente se sienta atrás, mirando hacia nosotros"""
    N[0] += 1; n = f'mesa{N[0]}'
    if tap: tapete(x, y + .45, w + 1.0, 3.0, c1, c2, z)
    with en(x, y + 1.0, z): silla(0, 0)
    with en(x, y, z), grupo(n):
        caja(mesaM, 0, 0, hh, w, 1.12, .085, .025); caja(nogalZ, w / 2 - .42, .04, .03, .62, .92, hh - .04, .02)
        for q in range(3): caja(mesaM, w / 2 - .42, -.43, .09 + q * .26, .56, .035, .235, .012); caja(laton, w / 2 - .42, -.455, .21 + q * .26, .18, .03, .022, .008)
        for a, b in ((-1, -1), (-1, 1)): caja(negro, a * (w / 2 - .09), b * .46, 0, .075, .075, hh, .012)
        caja(nogal, -.3, .42, hh - .32, w - 1.0, .04, .3, .008); laptop(.3, -.02, hh + .085, 13); t = hh + .085
        for k in cosas:
            if k == 'lampI': lamparita(-w / 2 + .24, .18, t, c1)
            elif k == 'lampD': lamparita(w / 2 - .24, .2, t, c1, -1)
            elif k == 'taza': taza(-.42, -.28, t, c2 if c2 != '#efe0c4' else '#d9673a')
            elif k == 'libros': pila(-w / 2 + .42, -.2, t, 3, .46, .34)
            elif k == 'planta': maceta(blanco, w / 2 - .24, .12, t, .13, .19); planta(w / 2 - .24, .12, t + .16, .46, 18, k=0, ancho=.08)
            elif k == 'plantaI': maceta(terra, -w / 2 + .26, .16, t, .14, .2); planta(-w / 2 + .26, .16, t + .17, .5, 18, k=2, ancho=.085)
            elif k == 'farol': farol(-w / 2 + .3, .16, t, .85)
            elif k == 'monitor':
                with en(w / 2 - .55, .3, t, -16): torno(negro, [(.17, 0), (.17, .02), (.04, .035), (0, .035)], n=28); caja(negro, 0, .03, .02, .06, .05, .3, .01); caja(perla, 0, 0, .18, .98, .07, .62, .03, 4); estrella(limaE, 0, -.04, .48, .11)
            elif k == 'telefono': tel = base('tel', hexc('#e0503a'), .25, coat=.7); caja(tel, -w / 2 + .46, -.12, t, .42, .34, .1, .04, 4, r=10); tubo(tel, [(-w / 2 + .26, -.1, t + .17), (-w / 2 + .46, -.1, t + .21), (-w / 2 + .66, -.07, t + .17)], .045, 12)
            elif k == 'sobres':
                for i in range(4): caja(blanco, -.45 + i * .03, -.3 + i * .02, t + i * .02, .36, .24, .016, .004, r=R.uniform(-14, 14)); caja(base('sello', hexc('#e0503a'), .5), -.45 + .09, -.28, t + .08, .07, .07, .012, .003)
            elif k == 'lapices': cil(marino, -.05 - w * .22, .2, t, .08, .2, 24); [tubo(base('lz%d' % i, hexc(c), .5), [(-.05 - w * .22 + R.uniform(-.04, .04), .2, t + .1), (-.05 - w * .22 + R.uniform(-.1, .1), .2 + R.uniform(-.05, .05), t + .36)], .013, 6, liso=False) for i, c in enumerate(['#e0503a', '#f2b632', '#3a6ff0', '#2aa56a'])]
            elif k == 'cohete':
                cx = -w / 2 + .36; torno(blanco, [(.07, .1), (.12, .25), (.12, .45), (.06, .66), (0, .74)], cx, .08, t, 32, sub=1); rj = base('roj', hexc('#e0503a'), .3, coat=.6); torno(rj, [(.075, .6), (.05, .68), (0, .76)], cx, .08, t, 24)
                for i in range(3): a = i * 2.094 + .5; viga(rj, (cx + .09 * math.cos(a), .08 + .09 * math.sin(a), t + .3), (cx + .2 * math.cos(a), .08 + .2 * math.sin(a), t + .02), .03, .12, .01)
                bola(base('vid', hexc('#4fb7e0'), .1, coat=1), cx, -.03, t + .42, .05, n=16)
            elif k == 'camara': cm = base('cam', hexc('#23253a'), .35, coat=.5); caja(cm, -w / 2 + .46, -.1, t, .42, .22, .27, .04, 4, r=12); cil(cm, 0, 0, 0, .1, .2, 28).matrix_world = ST['M'] @ Matrix.Translation((-w / 2 + .44, -.2, t + .13)) @ Matrix.Rotation(math.pi / 2, 4, 'X'); bola(base('lente', hexc('#3b6fd0'), .05, coat=1), -w / 2 + .44, -.38, t + .13, .075, (1, .4, 1), 20)
            elif k == 'globo': tubo(laton, [(-w / 2 + .36, .05, t), (-w / 2 + .36, .05, t + .1)], .02); cil(nogal, -w / 2 + .36, .05, t, .14, .04, 28); bola(base('mar', hexc('#2f7fb0'), .25, coat=.7), -w / 2 + .36, .05, t + .32, .2, n=32); [bola(base('tierraV', hexc('#58b36a'), .5), -w / 2 + .36 + .15 * math.cos(a) * math.cos(b), .05 + .15 * math.sin(a) * math.cos(b), t + .32 + .15 * math.sin(b), .085, (1, 1, .8), 14) for a, b in ((-1.9, .3), (-.9, -.2), (-2.5, -.5), (-1.3, .8))]; dona(laton, -w / 2 + .36, .05, t + .32, .235, .01, 40, 8, Matrix.Rotation(1.2, 4, 'X'))
    choca(x, y + .5, w + .15, 2.1, 1 if z else 0); lugar(area, x, y + .98, z + .42, n=n, d=[round(x - w / 2 - .75, 2), round(y + .55, 2)], e=[round(x - w / 2 - .7, 2), round(y + 1.2, 2)])
VER, MOR, NAR, AZU, ROS, AMA = ('#4fa98a', '#cfeede'), ('#8a63d2', '#dcc8ff'), ('#e0812f', '#ffdca8'), ('#3d6fc4', '#bcd6ff'), ('#c9557f', '#ffd0e0'), ('#d1a02a', '#fff0b8')
# computadoras
escritorio('computo', -7.6, 2.6, *AZU, cosas=('lampI', 'taza', 'monitor')); escritorio('computo', -3.5, 2.6, *MOR, cosas=('libros', 'taza', 'planta'))
escritorio('computo', -7.9, -2.0, *VER, cosas=('plantaI', 'taza', 'monitor')); escritorio('computo', -3.8, -2.0, *NAR, cosas=('lampI', 'taza', 'planta'))
# mensajes
escritorio('mensajes', -17.4, -4.9, *ROS, cosas=('telefono', 'sobres', 'planta')); escritorio('mensajes', -13.0, -4.9, *AMA, cosas=('telefono', 'sobres', 'lampD'))
# publicación
escritorio('publicar', 13.0, -3.4, *NAR, cosas=('cohete', 'taza', 'monitor')); escritorio('publicar', 17.3, -3.4, *AZU, cosas=('globo', 'taza', 'planta'))
# estudio, debajo del tapanco
escritorio('estudio', 13.3, 2.9, *ROS, cosas=('camara', 'taza', 'monitor')); escritorio('estudio', 18.3, 2.9, *VER, cosas=('lampI', 'lapices', 'monitor'))
# arriba: biblioteca y observatorio
escritorio('biblioteca', 17.9, 4.0, *MOR, z=LZ, cosas=('libros', 'taza', 'lampD')); escritorio('observatorio', 13.6, 4.0, *AZU, z=LZ, cosas=('globo', 'taza', 'planta'))

# ── pizarrón y mesa de planeación ──
def pizarron(x, y, w=5.0):
    h = w * .5; z0 = 1.15
    with en(x, y):
        plano(imagen('pizM', T + 'pizarron.png', .25, coat=.5), w, h, x=0, y=-.05, z=z0); caja(perla, 0, 0, z0 - .02, w + .04, .08, h + .04, .01); caja(pino_, 0, 0, z0 + h, w + .34, .16, .17, .03); caja(pino_, 0, 0, z0 - .17, w + .34, .16, .17, .03); caja(pino_, 0, -.14, z0 - .1, w * .8, .2, .05, .015)
        for s in (-1, 1): caja(madera('pinoZ', hexc('#d08a4a'), hexc('#8f5226'), 'z'), s * (w / 2 + .08), 0, .1, .17, .17, z0 + h + .08, .03); caja(madera('pinoY', hexc('#d08a4a'), hexc('#8f5226'), 'y'), s * (w / 2 + .08), 0, .1, .18, 1.1, .14, .03)
        for i, c in enumerate(['#3a6ff0', '#e0503a', '#2aa56a']): tubo(base('plumon' + c, hexc(c), .35, coat=.4), [(-.5 + i * .24, -.17, z0 - .03), (-.32 + i * .24, -.15, z0 - .03)], .022, 8, liso=False)
        for q in (-.38, .4): maceta(terra, w * q, 0, z0 + h + .17, .15, .2); enreda(w * q, -.1, z0 + h + .34, 8, 1.0, .36, 2, r=.13)
    choca(x, y, w + .5, 1.3)
pizarron(1.9, 6.0); lugar('tablero', .2, 4.75, 0, d=[-1.2, 4.3]); lugar('tablero', 3.4, 4.75, 0, d=[2.0, 4.2])
with en(1.9, -.7):
    tapete(0, .5, 4.4, 3.6, *AMA)
    with grupo('planea'):
        torno(mesaM, [(0, .96), (1.35, .96), (1.38, .99), (1.38, 1.04), (1.35, 1.06), (0, 1.06)], n=72, bev=.01); torno(nogal, [(.5, 0), (.5, .06), (.16, .12), (.14, .8), (.4, .96), (0, .96)], n=48)
        for i, (px, py, c, r) in enumerate([(-.7, .1, '#ffce46', 8), (-.35, -.35, '#ff78a0', -12), (.1, .2, '#6eb4ff', 5), (.5, -.3, '#82e1aa', 14), (.85, .15, '#ffa05a', -6), (-.1, -.75, '#ffce46', 3)]): caja(base('nota' + c, hexc(c), .7), px, py, 1.06, .3, .3, .012, .003, r=r)
        taza(-.95, -.35, 1.06, '#8a63d2'); pila(.75, .55, 1.06, 2, .42, .3); caja(blanco, .2, -.15, 1.06, .7, .5, .008, .002, r=-8)
choca(1.9, -.7, 2.9, 2.5); lugar('tablero', .95, .65, .12, n='planea', d=[-.4, 1.0]); lugar('tablero', 2.85, .65, .12, n='planea', d=[4.2, 1.0])

# ── mostrador de entregas ──
with en(2.2, -5.0):
    with grupo('mostrador'):
        caja(nogal, 0, 0, 0, 4.4, .95, 1.0, .05, 4); caja(mesaM, 0, 0, 1.0, 4.7, 1.2, .1, .035, 4)
        for i in range(9): caja(vigaM, -1.96 + i * .49, -.5, .08, .4, .06, .84, .025)
        caja(negro, 0, -.54, .2, 1.5, .05, .62, .06, 4); estrella(brilla('limaF', '#c6f432', 5), 0, -.58, .51, .3); luz('POINT', 0, -1.0, .5, 14, (.75, 1, .2), .2)
        for i in range(3): [caja(negro, -1.55, 0, 1.12 + i * .17, .78, .6, .022, .008), caja(blanco, -1.53, -.02, 1.145 + i * .17, .62, .46, .03, .004, r=R.uniform(-4, 4))]; 
        for a in (-1, 1): caja(laton, -1.55 + a * .37, .26, 1.1, .025, .025, .42, .005)
        torno(laton, [(.13, 0), (.14, .03), (.12, .1), (.05, .15), (0, .16)], .95, -.2, 1.1, 36); bola(laton, .95, -.2, 1.28, .03, n=12); farol(1.85, .1, 1.1, 1.0)
choca(2.2, -5.0, 4.8, 1.5); lugar('entregas', 2.2, -3.75, .1, n='mostrador', d=[.4, -3.4])
tapete(2.2, -3.6, 5.0, 2.2, '#5c7a1c', '#dff29a')

# ── laboratorio ──
with en(8.5, -.5):
    tapete(0, .6, 5.0, 3.4, *VER)
    with grupo('labo'):
        caja(perla, 0, 0, .95, 4.5, 1.15, .09, .03, 4); [caja(marino, x, 0, .02, 1.2, .95, .93, .04, 4) for x in (-1.55, 1.55)]; [caja(laton, x + q, -.49, .6, .3, .03, .03, .01) for x in (-1.55, 1.55) for q in (-.3, .3)]
        caja(negro, 0, .4, .5, 1.9, .06, .4, .01); vid = base('vidrio', (.85, .95, 1), .04, alfa=.22, coat=1)
        for i, (px, c, hh) in enumerate([(-1.95, '#5dffb0', .5), (-1.6, '#ff9a3d', .38), (-1.25, '#b98bff', .6)]): li = base('liq' + c, hexc(c), .2, emi=hexc(c), fe=2.2); cil(li, px, .05, 1.06, .1, hh * .62, 28, .02); cil(vid, px, .05, 1.05, .125, hh, 28, .02); cil(perla, px, .05, 1.04, .15, .03, 28); cil(perla, px, .05, 1.04 + hh, .13, .04, 28)
        li = MAT['liq#5dffb0']; torno(vid, [(.2, 0), (.22, .04), (.07, .3), (.07, .42), (.09, .43)], -.62, -.15, 1.05, 32); torno(li, [(0, .012), (.19, .012), (.205, .04), (.14, .16), (0, .16)], -.62, -.15, 1.05, 32)
        laptop(.35, -.08, 1.04, 8)
        with en(1.65, .05, 1.04, -12): caja(perla, 0, 0, 0, .95, .55, .62, .05, 4); plano(imagen('p_barrasM', T + 'p_barras.png', emi=1.6), .62, .4, x=-.1, y=-.283, z=.13); [cil(laton, 0, 0, 0, .04, .03, 16).__setattr__('matrix_world', ST['M'] @ Matrix.Translation((.36, -.28, .17 + q * .15)) @ Matrix.Rotation(math.pi / 2, 4, 'X')) for q in range(3)]
choca(8.5, -.1, 4.7, 2.0); lugar('labo', 7.5, .62, .2, n='labo', d=[5.3, .9]); lugar('labo', 9.5, .62, .2, n='labo', d=[11.6, .9])

# ── tapanco con escalera ──
def tapanco():
    w, d = X1 + .6 - LX, YB - LY
    with grupo('losa'):
        caja(vigaM, LX + w / 2, LY + .14, LZ - .36, w, .3, .36, .04); caja(nogal, LX + w / 2, LY + d / 2, LZ - .1, w, d, .1, .01)
        for i in range(7): caja(nogalY, LX + .6 + i * w / 6.6, LY + d / 2, LZ - .3, .16, d, .22, .02)
        for x in (LX + .2, LX + 5.2): caja(nogalZ, x, LY + .16, 0, .3, .3, LZ - .34, .04); [viga(nogal, (x, LY + .16, LZ - 1.1), (x + s * .75, LY + .16, LZ - .36), .16, .16, .02) for s in (-1, 1)]
    for i in range(int(d / .36)): caja(MAT['pisoT'] if 'pisoT' in MAT else madera('pisoT', hexc('#b9743c'), hexc('#74401f'), 'x', .36, .35), LX + w / 2, LY + .18 + i * .36, LZ, w, .35, .03, .008)
    with grupo('baranda'):
        y = LY + .1
        for i in range(15): caja(nogalZ if i % 7 == 0 else negro, LX + .12 + i * (w - .2) / 14, y, LZ, .11 if i % 7 == 0 else .035, .11 if i % 7 == 0 else .035, .98, .01)
        caja(vigaM, LX + w / 2, y, LZ + .95, w, .15, .1, .03)
        for i, x in enumerate((LX + 1.1, LX + 4.3, LX + 8.6)): maceta(terra if i % 2 else cremaM, x, y - .02, LZ + 1.04, .13, .17); enreda(x, y - .1, LZ + 1.2, 9, 1.3, .5, [2, 0, 2][i], r=.13)
    n = 13; x0, x1 = 5.5, LX + .1; yy = 5.75
    for i in range(n): t = (i + 1) / n; caja(mesaM, x0 + (x1 - x0) * (i + .5) / n, yy, LZ * t - .07, (x1 - x0) / n + .08, 1.25, .08, .015)
    for s in (-1, 1): viga(vigaM, (x0 - .1, yy + s * .68, .08), (x1, yy + s * .68, LZ - .12), .1, .3, .02)
    tubo(negro, [(x0, yy + .66, 1.0), (x1, yy + .66, LZ + 1.0)], .03, liso=False); [tubo(negro, [(x0 + (x1 - x0) * t, yy + .66, LZ * t), (x0 + (x1 - x0) * t, yy + .66, LZ * t + 1.0)], .02, liso=False) for t in (0, .25, .5, .75, 1)]
    return [x0, x1, yy]
ESC_ = tapanco(); choca((ESC_[0] + ESC_[1]) / 2 + .3, ESC_[2], ESC_[1] - ESC_[0], 1.7); choca(LX + .2, LY + .16, .5, .5); choca(LX + 5.2, LY + .16, .5, .5)
def telescopio(x, y, z):
    with en(x, y, z):
        for a in (.5, 2.6, 4.7): viga(nogal, (.08 * math.cos(a), .08 * math.sin(a), 1.05), (.5 * math.cos(a), .5 * math.sin(a), 0), .06, .06, .01)
        bola(laton, 0, 0, 1.12, .11); q = Matrix.Translation((0, 0, 1.25)) @ Matrix.Rotation(math.radians(-58), 4, 'X') @ Matrix.Rotation(math.radians(14), 4, 'Y')
        for r, a, b, m in ((.13, -.55, .5, perla), (.17, .5, 1.05, perla), (.18, .98, 1.08, laton), (.14, -.1, .02, laton), (.07, -.78, -.55, negro)): torno(m, [(r, a), (r, b)], n=36).matrix_world = ST['M'] @ q
telescopio(15.7, 5.9, LZ); choca(15.7, 5.9, 1.0, 1.0, 1)
def librero(x, y, z, w=2.6, h=2.5, d=.5, r=0, n=4):
    with en(x, y, z, r):
        for s in (-1, 1): caja(nogalZ, s * w / 2, 0, 0, .1, d, h, .015)
        caja(nogal, 0, d / 2, 0, w, .04, h, .005)
        for i in range(n + 1): caja(nogal, 0, 0, i * (h - .08) / n + .02, w, d, .07, .012)
        for i in range(n):
            zz = i * (h - .08) / n + .09; hs = (h - .08) / n - .1
            if i % 3 == 2: libros(-w / 2 + .08, .0, .0, zz, hs, .32); maceta(cremaM, .45, -.02, zz, .13, .18); planta(.45, -.02, zz + .15, .36, 14, k=1, ancho=.065)
            else: libros(-w / 2 + .08, w / 2 - .08, 0, zz, hs, .32)
        maceta(terra, -.3 * w, 0, h, .17, .25); enreda(-.3 * w, -.16, h + .22, 9, 1.4, .5, 2, r=.14); maceta(cremaM, .3 * w, 0, h, .15, .22); enreda(.3 * w, -.16, h + .2, 7, 1.0, .35, 0, r=.13)
librero(18.9, 6.75, LZ, 3.4, 2.4, n=3); librero(12.3, 6.75, LZ, 1.9, 1.7, n=2); choca(15.5, 6.9, 11, 1.0, 1)
# estudio: fondo, luces y cámara
with en(15.8, 5.4):
    fo = tela(base('fondo', hexc('#e9a7c0'), .9), 30, .2); plano(fo, 2.5, 2.3, y=.9, z=.25); arco(fo, .5, .53, 180, 270, -1.25, 1.25, .004, 12).matrix_world = ST['M'] @ Matrix.Translation((0, .37, .53)) @ Matrix.Rotation(math.pi / 2, 4, 'Y') @ Matrix.Rotation(math.pi / 2, 4, 'Z'); cil(laton, 0, 0, 0, .04, 2.7, 16).matrix_world = ST['M'] @ Matrix.Translation((-1.35, .9, 2.56)) @ Matrix.Rotation(math.pi / 2, 4, 'Y')
    for s in (-1, 1):
        for a in (.5, 2.6, 4.7): viga(negro, (s * 1.75, .2, .5), (s * 1.75 + .32 * math.cos(a), .2 + .32 * math.sin(a), 0), .035, .035, .008)
        tubo(negro, [(s * 1.75, .2, .4), (s * 1.75, .2, 1.75)], .022, liso=False)
        with en(s * 1.75, .1, 1.5, -s * 24, 1, -12): caja(negro, 0, .1, 0, .74, .12, .74, .05, 4); caja(brilla('suave', '#fff1dc', 5), 0, 0, .05, .64, .05, .64, .02)
    luz('AREA', 0, -.6, 2.2, 60, (1, .9, .78), 1.4, mira=tuple(ST['M'] @ Vector((0, .6, .8))))
choca(15.8, 6.0, 4.6, 2.0)

# ── sala de espera ──
CX, CY = -18.1, 4.7; chimenea(CX, CY); choca(CX, CY, 4.0, 4.0)
plano(imagen('kilim', T + 'kilim.png', .92, sheen=.3), 7.6, 5.3, m=Matrix.Translation((-13.3, 2.9, .035)), parado=False); caja(base('tapeteL', hexc('#5c1a1e'), .95), -13.3, 2.9, 0, 7.6, 5.3, .033, .01)
def sofa(x, y, n, rr=0):
    w = n * 1.35
    with en(x, y, 0, rr):
        caja(nogal, 0, 0, .1, w + .5, 1.15, .14, .03)
        for i in range(n): a = -w / 2 + (i + .5) * 1.35; caja(naranja, a, -.08, .24, 1.33, 1.1, .34, .11, 6); caja(naranja, a, .42, .52, 1.31, .36, .78, .14, 6, rx=-7)
        caja(naranjaO, 0, .66, .2, w + .46, .26, 1.0, .1, 6)
        for s in (-1, 1): caja(naranjaO, s * (w / 2 + .2), -.02, .2, .36, 1.24, .72, .12, 6)
        for a in (-1, 1):
            for b in (-1, 1): cil(laton, a * (w / 2 + .1), b * .45, 0, .035, .12, 12)
ct = imagen('cojinT', T + 'cojin.png', .9, sheen=.3); cc = tela(base('cojinC', hexc('#f0dfc0'), .9, sheen=.3), 60, .3)
sofa(-13.3, 5.3, 4); cojin(ct, -15.75, 5.3, .92, .66, .66, .28, r=14, rx=14, ry=10); cojin(cc, -10.9, 5.3, .9, .6, .6, .26, r=-12, rx=14, ry=-8); choca(-13.3, 5.35, 6.3, 1.5)
for i in range(4): lugar('espera', -13.3 - 2.7 + (i + .5) * 1.35, 5.0, .56, s=1, e=[round(-13.3 - 2.7 + (i + .5) * 1.35, 2), 4.1], d=[round(-13.3 - 2.7 + (i + .5) * 1.35 + (1.3 if i % 2 == 0 else -1.3), 2), 3.95])
def puf(x, y, col):
    m = tela(base('puf' + col, hexc(col), .9, sheen=.4), 50, .5); torno(m, [(0, 0), (.5, 0), (.62, .08), (.66, .24), (.6, .4), (.4, .47), (0, .48)], x, y, .03, 48, sub=1); dona(naranjaO, x, y, .27, .655, .02, 48, 8); lugar('espera', x, y, .48, s=1, e=[round(x, 2), round(y - .95, 2)], d=[round(x + (1.5 if x < -13 else -1.5), 2), round(y - .9, 2)]); choca(x, y, 1.15, 1.0)
puf(-16.3, 1.7, '#4fa98a'); puf(-10.3, 1.7, '#8a63d2'); puf(-12.0, .1, '#d1a02a')
with en(-13.3, 2.45), grupo('tronco'):
    cor = bump(base('cortezaM', hexc('#6b4023'), .85), 5, .9, .08, (3, 3, .6)); vs, fs = [], []; n = 72
    for i in range(n):
        a = 2 * math.pi * i / n; w = .92 + .035 * math.sin(a * 5 + 1) + .03 * abs(math.sin(a * 13)) + .015 * math.sin(a * 29)
        for z, q in ((0, 1.07), (.1, 1.02), (.36, .98), (.43, .97), (.45, .93)): vs.append((w * q * math.cos(a), w * q * math.sin(a), z))
    for i in range(n):
        for j in range(4): b, c = i * 5 + j, (i + 1) % n * 5 + j; fs.append((b, c, c + 1, b + 1))
    pon(malla(vs, fs), cor, 'tronco', ang=50); m = torno(imagen('troncoT', T + 'tronco.png', .38, coat=.45), [(0, .454), (.9, .454)], n=64); me = m.data; u = me.uv_layers.new()
    for p in me.polygons:
        for li in p.loop_indices: v = me.vertices[me.loops[li].vertex_index].co; u.data[li].uv = (v.x / 1.84 + .5, v.y / 1.84 + .5)
    me.materials[0] = MAT['troncoT']; farol(-.34, .18, .46, 1.0); maceta(blanco, .3, .3, .46, .15, .2); planta(.3, .3, .63, .46, 20, k=0, ancho=.085); zz = pila(.34, -.22, .46, 2, .46, .34); taza(.38, -.22, zz, '#f3ead9', .075)
choca(-13.3, 2.45, 2.1, 1.9)
def gato(x, y):
    q = Matrix.Identity(4)
    with en(x, y, .17, -14, 1.35), grupo('gato'):
        g1 = tela(base('gatoG', hexc('#8c8996'), .8, sheen=.6), 60, .4); g2 = tela(base('gatoB', hexc('#f6efe8'), .8, sheen=.6), 60, .4); ro = base('rosa', hexc('#f0a0a0'), .5); ng = base('ojo', hexc('#3a2b33'), .5)
        bola(g1, .04, .04, .17, .33, (1.25, .92, .58)); bola(g2, .02, -.12, .12, .25, (1.25, .8, .5)); bola(g1, .3, .05, .16, .2, (1, 1, .8)); bola(g2, -.36, -.1, .15, .165, (1.08, 1, .86)); bola(g1, -.35, -.05, .2, .155, (1.06, .95, .8))
        for s in (-1, 1): torno(g1, [(.062, 0), (.035, .06), (0, .11)], -.36 + s * .085, -.05, .29, 16); torno(ro, [(.035, 0), (.02, .035), (0, .07)], -.36 + s * .085, -.075, .295, 12); tubo(ng, [(-.36 + s * .068 - .03, -.262, .165), (-.36 + s * .068, -.268, .152), (-.36 + s * .068 + .03, -.262, .165)], .007, 6)
        bola(ro, -.36, -.27, .135, .015, n=10); tubo(g1, [(.4, .1, .1), (.46, -.14, .09), (.28, -.33, .08), (.02, -.36, .08), (-.16, -.3, .08)], .065, 14); bola(g2, -.17, -.3, .08, .067, n=14); bola(g2, -.12, -.24, .06, .07, (1.5, .8, .7), 14)
        for i in range(4): tubo(base('gatoO', hexc('#5d5a69'), .85), [(-.12 + i * .14, .26 - abs(i - 1.5) * .03, .29 - abs(i - 1.3) * .02), (-.1 + i * .14, .1, .382 - abs(i - 1.1) * .03), (-.08 + i * .14, -.08, .345 - abs(i - 1.1) * .032)], .02, 6)

torno(tela(base('camita', hexc('#c9557f'), .9, sheen=.5), 50, .5), [(0, .05), (.62, .06), (.74, .16), (.84, .22), (.92, .14), (.9, .02), (0, .01)], -18.6, 1.35, .02, 56, sub=1); gato(-18.6, 1.4); choca(-18.6, 1.35, 2.0, 1.5)
with en(-20.0, 2.7): cil(laton, 0, 0, 0, .26, .05, 40); tubo(laton, [(0, 0, .04), (0, 0, 1.95)], .026, liso=False); bola(pantM, 0, 0, 2.2, .4, (1, 1, .78), 48); [dona(laton, 0, 0, 2.2 + z, math.sqrt(max(.0, 1 - (z / .31) ** 2)) * .405, .007, 48, 6) for z in (-.2, -.1, 0, .1, .2)]; luz('POINT', 0, 0, 2.2, 150, (1, .68, .36), .36)
librero(-20.3, -1.6, 0, 3.0, 3.3, .5, 62, 5); choca(-20.2, -1.6, 1.8, 3.0)
# casilleros del correo
with en(-15.2, -2.1):
    with grupo('correo'):
        caja(nogal, 0, .2, 0, 2.3, .06, 1.05, .01); [caja(nogal, -1.15 + i * .46, 0, 0, .05, .42, 1.05, .01) for i in range(6)]; [caja(nogal, 0, 0, i * .34, 2.35, .44, .05, .01) for i in range(4)]; caja(mesaM, 0, 0, 1.05, 2.5, .52, .07, .02)
        for i in range(5):
            for j in range(3):
                if R.random() < .62: [caja(base('sob' + c, hexc(c), .7), -.92 + i * .46 + R.uniform(-.04, .04), -.06 + k_ * .03, j * .34 + .05 + k_ * .02, .34, .3, .016, .003, r=R.uniform(-5, 5)) for k_, c in enumerate(R.sample(['#fbf7ee', '#ffd9a0', '#bcd6ff', '#ffc8d8'], R.randint(1, 3)))]
        maceta(cremaM, -.7, 0, 1.12, .14, .2); planta(-.7, 0, 1.28, .45, 18, k=0, ancho=.09); maceta(terra,   .75, 0, 1.12, .13, .18); enreda(.75, -.15, 1.28, 7, .9, .35, 2, r=.12)
choca(-15.2, -2.1, 2.8, 1.0)
# servidores junto al laboratorio
with en(12.0, .55):
    pass
for i, x in enumerate((6.1, )): pass
def rack(x, y):
    with en(x, y), grupo('rack'):
        caja(negro, 0, 0, 0, 1.0, .85, 2.15, .05, 4); leds = [brilla('led' + c, c, 7) for c in ('#5dffb0', '#58b7ff', '#ffb04a')]
        for i in range(8): caja(marino, 0, -.42, .14 + i * .245, .86, .04, .2, .012); [caja(leds[R.randrange(3)], -.33 + k_ * .085, -.445, .2 + i * .245, .04, .012, .04, .004) for k_ in range(R.randint(3, 8))]
rack(5.3, 3.2); choca(5.3, 3.2, 1.3, 1.1)

# ── plantas ──
def bp(x, y, alto, n, r, h, mat, tipo='palma', k=0, an=.2, z=0, g=None):
    if g: 
        with grupo(g): maceta(mat, x, y, z, r, h); planta(x, y, z + h * .85, alto, n, tipo, k, an)
    else: maceta(mat, x, y, z, r, h); planta(x, y, z + h * .85, alto, n, tipo, k, an)
    choca(x, y, r * 2 + .5, r * 2 + .5, 1 if z else 0)
bp(-9.9, 6.3, 1.5, 22, .32, .6, blanco); bp(-5.5, 6.2, 1.3, 20, .3, .5, terra, k=2); bp(-1.3, 6.3, 1.5, 20, .32, .6, cremaM, 'ancha', 1, .2); bp(-20.0, -7.0, 1.8, 15, .46, .62, terra, 'ancha', 1, .3, g='hoja1'); bp(20.0, -6.4, 1.8, 15, .46, .62, terra, 'ancha', 1, .3, g='hoja2'); bp(-10.2, -4.6, 1.4, 20, .34, .6, blanco, k=0, g='hoja3'); bp(10.5, -4.9, 1.5, 20, .34, .6, cremaM, k=2, g='hoja4'); bp(6.2, -6.9, 1.2, 15, .36, .5, terra, 'ancha', 0, .22, g='hoja5'); bp(-1.0, -7.2, 1.2, 15, .36, .5, blanco, 'ancha', 1, .22, g='hoja6'); bp(20.2, .6, 1.5, 20, .34, .6, blanco, k=1, g='hoja7'); bp(20.2, 5.9, 1.0, 18, .24, .4, terra, k=0, z=LZ)
# ── librero bajo con esfera de nieve ──
with en(15.2, -7.1), grupo('baja'):
    w, h, d = 4.2, 1.05, .8
    for s in (-1, 0, 1): caja(nogalZ, s * (w / 2 - .05), 0, 0, .1, d, h, .015)
    caja(mesaM, 0, -.03, h, w + .12, d + .1, .09, .025); caja(nogal, 0, d / 2 - .02, 0, w, .04, h, .005); [caja(nogal, 0, 0, z, w, d, .06, .01) for z in (.05, .52)]
    for z in (.11, .58): libros(-w / 2 + .1, -.05, -.16, z, .42, .44, .96); libros(.07, w / 2 - .1, -.16, z, .42, .44, .96)
    z = h + .09
    with en(-1.2, 0, z):
        torno(nogal, [(.34, 0), (.35, .04), (.3, .13), (.25, .17), (0, .17)], n=48, bev=.01); bola(base('nieveM', hexc('#eef4ff'), .7), 0, 0, .33, .245, (1, 1, .5)); vr = base('pinoG', hexc('#2f7d5a'), .6)
        for px, py, kk in ((0, 0, 1), (.13, .05, .6), (-.13, .06, .55)):
            for q in range(4): torno(vr if q % 2 == 0 else MAT['nieveM'], [(.1 * kk * (1 - q * .19), 0), (0, .15 * kk)], px, py, .41 + q * .07 * kk, 14)
        bola(cristal, 0, 0, .46, .31, n=48)
    zz = pila(.3, -.05, z, 4, .72, .5); taza(.3, -.05, zz, '#3e6f9e', .09); maceta(blanco, 1.5, .05, z, .2, .3); planta(1.5, .05, z + .26, .8, 20, k=0, ancho=.13)
choca(15.2, -7.1, 4.6, 1.2)
def redonda(x, y, rr):
    m = torno(imagen('redonda', T + 'redonda.png', .92, sheen=.3), [(0, .034), (rr, .034)], x, y, 0, 96); u = m.data.uv_layers.new()
    for p in m.data.polygons:
        for li in p.loop_indices: v = m.data.vertices[m.data.loops[li].vertex_index].co; u.data[li].uv = (v.x / rr / 2 + .5, v.y / rr / 2 + .5)
    cil(MAT['tapeteL'], x, y, 0, rr, .032, 96, .01)
redonda(8.0, -5.6, 1.6)

# ── afuera: nieve, pinos, montañas ──
dentro = set(bpy.data.objects)
def afuera():
    nv = base('pinoN', rug=.75); nt = nv.node_tree; p = nt.nodes['Principled BSDF']; g = nodo(nt, 'ShaderNodeNewGeometry'); s = nodo(nt, 'ShaderNodeSeparateXYZ'); nt.links.new(g.outputs['Normal'], s.inputs[0]); n = nodo(nt, 'ShaderNodeTexNoise', _Scale=7, _Detail=3); ob = nodo(nt, 'ShaderNodeTexCoord'); nt.links.new(ob.outputs['Object'], n.inputs['Vector']); a = nodo(nt, 'ShaderNodeMath', operation='MULTIPLY_ADD'); a.inputs[1].default_value = .8; nt.links.new(n.outputs[0], a.inputs[0]); nt.links.new(s.outputs['Z'], a.inputs[2]); r = nodo(nt, 'ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position = .40; e[0].color = (*hexc('#174a78'), 1); e[1].position = .66; e[1].color = (*hexc('#e2efff'), 1); a.use_clamp = False; d = nodo(nt, 'ShaderNodeMath', operation='MULTIPLY'); d.inputs[1].default_value = .55; nt.links.new(a.outputs[0], d.inputs[0]); nt.links.new(d.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], p.inputs['Base Color'])
    nieve = bump(base('nieve', hexc('#dbe9ff'), .7, sss=.1), 1.2, .5, .2); vs, fs = [], []; nx, ny = 90, 50
    for j in range(ny):
        for i in range(nx): x, y = -95 + 190 * i / (nx - 1), -12 + 75 * j / (ny - 1); dd = max(0, y - YB - 1); vs.append((x, y, -1.0 + min(1, dd / 7) * (1.1 * noise.noise(Vector((x * .11, y * .11, 0))) + .5) + max(0, y - 25) * .06))
    for j in range(ny - 1):
        for i in range(nx - 1): b = j * nx + i; fs.append((b, b + 1, b + nx + 1, b + nx))
    pon(malla(vs, fs), nieve, 'nieve', ang=180)
    mt = base('monte', rug=.8); nt = mt.node_tree; p = nt.nodes['Principled BSDF']; g = nodo(nt, 'ShaderNodeNewGeometry'); s = nodo(nt, 'ShaderNodeSeparateXYZ'); nt.links.new(g.outputs['Normal'], s.inputs[0]); n = nodo(nt, 'ShaderNodeTexNoise', _Scale=.5, _Detail=8, _Roughness=.65); ob = nodo(nt, 'ShaderNodeTexCoord'); nt.links.new(ob.outputs['Object'], n.inputs['Vector']); a = nodo(nt, 'ShaderNodeMath', operation='MULTIPLY_ADD'); a.inputs[1].default_value = .55; nt.links.new(n.outputs[0], a.inputs[0]); nt.links.new(s.outputs['Z'], a.inputs[2]); r = nodo(nt, 'ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position = .66; e[0].color = (*hexc('#4d7ab5'), 1); e[1].position = .8; e[1].color = (*hexc('#e6f0ff'), 1); nt.links.new(a.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], p.inputs['Base Color'])
    for yc, hm, sd in ((74, 27, 3), (106, 44, 12)):
        vs, fs = [], []; nx, ny = 420, 90
        for j in range(ny):
            for i in range(nx): x, v = -130 + 260 * i / (nx - 1), j / (ny - 1); env = math.sin(math.pi * v) ** 1.1; rg = 1 - abs(noise.fractal(Vector((x * .026 + sd, v * 1.3 + sd, sd)), 1.0, 2.1, 6)) * 1.15; vs.append((x, yc - 16 + 32 * v, -1 + hm * env * max(.1, rg) * (.72 + .4 * noise.noise(Vector((x * .03 + sd * 2, 0, 0)))) + env * 1.1 * noise.fractal(Vector((x * .4, v * 14, sd)), 1, 2, 4)))
        for j in range(ny - 1):
            for i in range(nx - 1): b = j * nx + i; fs.append((b, b + 1, b + nx + 1, b + nx))
        pon(malla(vs, fs), mt, 'monte', ang=180)
    def suelo(x, y): dd = max(0, y - YB - 1); return -1.0 + min(1, dd / 7) * (1.1 * noise.noise(Vector((x * .11, y * .11, 0))) + .5) + max(0, y - 25) * .06
    for _ in range(900):
        y = YB + 9 + 42 * R.random() ** .9; x = R.uniform(-1, 1) * (26 + y * 1.5); c = .5 + .5 * math.sin(x * .33 + 1)
        if R.random() > .12 + c * 1.5 or (c < .5 and y < YB + 24): continue
        pino(x, y, suelo(x, y) - .1, R.uniform(.55, 1.0) * (1 + .6 * min(1, c)), nv)
    for x in range(-34, 35, 3):
        if R.random() < .72: xx = x + R.uniform(-1, 1); yy = YB + R.uniform(7, 12); pino(xx, yy, suelo(xx, yy) - .1, R.uniform(.75, 1.35), nv)
afuera()
fuera = [o for o in bpy.data.objects if o not in dentro]

# ── luz general ──
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (.055, .11, .33, 1); bg.inputs[1].default_value = 1.0
def sol(rot, pot, col, ang=8): l = bpy.data.lights.new('sol', 'SUN'); l.energy = pot; l.color = col; l.angle = math.radians(ang); o = bpy.data.objects.new('sol', l); sc.collection.objects.link(o); o.rotation_euler = [math.radians(a) for a in rot]; return o
luna = sol((-52, 0, -24), .6, (.45, .68, 1)); auro = luz('AREA', 0, YB + 9, 15, 900, (.22, 1, .62), (44, 6), mira=(0, 0, 0))
for x in (-15, -5, 5, 15): luz('AREA', x, YF - 7, 13, 1750, (1, .82, .65), (11, 9), mira=(x, 1.5, 0))
luz('AREA', 15.8, .2, 2.9, 70, (1, .78, .55), (8, 1), mira=(15.8, 5, .8)); luz('AREA', 16, 1.0, 7.5, 260, (1, .78, .55), (9, 2), mira=(16, 5.5, LZ)); luz('AREA', -17, 0, 7, 260, (1, .74, .5), 5, mira=(-18, 4, 1))
if CAPA == 'afuera': luz('AREA', 0, YB - 3, 4, 420, (1, .58, .28), (40, 3), mira=(0, YB + 14, -2)); luna.data.energy = 1.5; luna.rotation_euler = [math.radians(a) for a in (48, 0, -38)]; luna.data.color = (.5, .68, 1); auro.location = (0, YB + 30, 34); auro.data.energy = 3600; bg.inputs[0].default_value = (.03, .09, .36, 1)
for o in bpy.data.objects:
    if o.type == 'LIGHT' or (o.type == 'MESH' and o.data.materials and o.data.materials[0] and o.data.materials[0].name == 'foco'): o.visible_glossy = o.type == 'LIGHT' and o.data.type in ('AREA', 'SUN')

# ── cámara: lejos y con lente largo, para recorrer el cuarto sin que se deforme ──
cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co; cam.sensor_fit = 'HORIZONTAL'; cam.clip_end = 400
co.location = (0, -46, 24.4); mira = Vector((0, 0, 3.05)); RX, RY = PX, round(PX * .368); cam.angle = math.radians(44.5)
if CAPA == 'afuera': co.location = (0, YB - 7, 3.1); mira = Vector((0, YB + 30, 7.4)); RX, RY = PX, round(PX * .215); cam.angle = math.radians(97)
co.rotation_mode = 'QUATERNION'; co.rotation_quaternion = (mira - co.location).to_track_quat('-Z', 'Y')
r = sc.render; r.engine = 'CYCLES'; r.resolution_x, r.resolution_y = RX, RY; r.film_transparent = True; r.threads_mode = 'AUTO'
c = sc.cycles; c.samples = SPP; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.use_adaptive_sampling = True; c.adaptive_threshold = .03; c.max_bounces = 6; c.diffuse_bounces = 3; c.glossy_bounces = 3; c.transmission_bounces = 4; c.transparent_max_bounces = 8; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 6; c.blur_glossy = 1
if BORDE: r.use_border = True; r.use_crop_to_border = False; r.border_min_x, r.border_min_y, r.border_max_x, r.border_max_y = BORDE
r.image_settings.file_format = 'OPEN_EXR'; r.image_settings.color_depth = '16'; r.image_settings.color_mode = 'RGBA'; bpy.context.view_layer.update()
def datos():
    dep = bpy.context.evaluated_depsgraph_get(); pm = co.calc_matrix_camera(dep, x=RX, y=RY) @ co.matrix_world.inverted(); gs = {}
    for n, obs in GR.items():
        ys = [(o.matrix_world @ Vector(v)) for o in obs for v in o.evaluated_get(dep).bound_box]; gs[n] = [round(min(v.y for v in ys), 2), round(min(v.z for v in ys), 2)]
    json.dump(dict(P=[[round(v, 6) for v in f] for f in pm], an=RX, al=RY, grupos=gs, lugares=LUG, obs=OBS, chim=[CX, CY], esc=ESC_, losa=[LX, LY, LZ], lim=[-X1 + .9, X1 - .9, -7.9, YB - .8]), open(OUT + 'plano.json', 'w')); print(json.dumps(gs))
t = time.time()
if CAPA == 'datos': datos(); sys.exit()
if CAPA in ('cuarto', 'fuego'):
    for o in fuera: o.visible_camera = False
    r.filepath = OUT + f'{CAPA}.exr'; bpy.ops.render.render(write_still=True); datos()
elif CAPA == 'afuera':
    for o in dentro: o.hide_render = True
    r.filepath = OUT + 'afuera.exr'; bpy.ops.render.render(write_still=True)
elif CAPA == 'mascaras':
    for o in bpy.data.objects:
        if o.type in ('MESH', 'CURVE', 'LIGHT'): o.hide_render = True
    c.samples = SPP; c.max_bounces = 0; c.use_denoising = False; c.use_adaptive_sampling = False
    for n, obs in GR.items():
        for o in obs: o.hide_render = o.type == 'LIGHT'
        r.filepath = OUT + f'm_{n}.exr'; bpy.ops.render.render(write_still=True)
        for o in obs: o.hide_render = True
print('TIEMPO', round(time.time() - t))
