# El refugio polar: cabaña de cristal con aurora, chimenea, sillón, escritorios y pizarrón.
# Uso: escena.py <ancha|alta> <capa> <ancho_px> <muestras> [x0 y0 x1 y1]   capas: cuarto, encendido, fuego, afuera, mascaras, datos
import sys, json, time, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
A = sys.argv[1:]; FORMA, CAPA, PX, SPP = A[0], A[1], int(A[2]), int(A[3]); BORDE = list(map(float, A[4:8])) if len(A) > 7 else None
ALTA = FORMA == 'alta'; T = os.path.dirname(os.path.abspath(__file__)) + '/tex/'; OUT = os.path.dirname(os.path.abspath(__file__)) + '/out/'; os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
import addon_utils
try: addon_utils.enable('cycles')
except Exception as e: print(e)

# ── medidas de cada forma ──
if ALTA: W2, YB, YF = 6.2, 9.6, -9.5; POS = dict(mesas=(0, 8.3, .98), chim=(-4.35, 5.0), sofa=(-2.7, -1.5), libro=(-5.75, 2.3, 58), piz=(4.5, 3.4, -50, 4.3), baja=(3.5, -5.9), red=(2.15, -6.5), lamp=(-5.4, 1.2), pend=((-1.9, 4.2), (1.9, 4.2)), tras=6.5, pl=(-4.75, -7.3))
else: W2, YB, YF = 9.6, 7.3, -8.5; POS = dict(mesas=(0, 6.1, 1.28), chim=(-6.75, 3.5), sofa=(-4.95, -2.5), libro=(-9.15, 1.5, 62), piz=(7.55, 1.9, -50, 5.4), baja=(7.55, -5.3), red=(5.1, -5.7), lamp=(-8.45, .1), pend=((-3.0, 2.6), (3.0, 2.6)), tras=6.5, pl=(-8.7, -5.9))

# ── materiales ──
pino_ = madera('pino', hexc('#d08a4a'), hexc('#8f5226')); nogal = madera('nogal', hexc('#a2602f'), hexc('#5b2f17')); nogalY = madera('nogalY', hexc('#a2602f'), hexc('#5b2f17'), 'y'); nogalZ = madera('nogalZ', hexc('#a2602f'), hexc('#5b2f17'), 'z'); vigaM = madera('viga', hexc('#a8622f'), hexc('#552b14'), 'x', .45, .3, .8); mesaM = madera('mesa', hexc('#e0a05c'), hexc('#a9652f'), 'x', .32, .5)
cobre = base('cobre', hexc('#e0814a'), .24, 1, coat=.3); cobreO = base('cobreO', hexc('#9a4f2b'), .34, 1); laton = base('laton', hexc('#f0b45e'), .22, 1); negro = base('negro', hexc('#15151f'), .35, coat=.5); marino = base('marino', hexc('#232a4d'), .32, coat=.6); perla = base('perla', hexc('#eee6e6'), .25, coat=.7); gris = base('gris', hexc('#6a6f86'), .4, .6)
piedra = [bump(base(f'piedra{i}', hexc(c), .75), 7, .5, .05) for i, c in enumerate(['#9a8f88', '#84796f', '#aaa095', '#746a66'])]; hollin = base('hollin', hexc('#1c130f'), .9)
naranja = tela(base('naranja', hexc('#d9591f'), .95, sheen=.25), 45, .8); naranjaO = tela(base('naranjaO', hexc('#bd491b'), .95, sheen=.25), 45, .8); blanco = base('blancoM', hexc('#f4efe6'), .3, coat=.5); terra = base('terra', hexc('#c9683c'), .55); cremaM = base('crema', hexc('#efe0c4'), .5, coat=.2); azulM = base('azulM', hexc('#3e6f9e'), .3, coat=.5)
def brilla(n, c, f): return base(n, (0, 0, 0), .5, emi=hexc(c), fe=f)
foco = brilla('foco', '#ffb765', 42); velaM = brilla('vela', '#ffae4e', 26); pantM = base('pantalla', hexc('#ffe3ae'), .5, emi=hexc('#ffc06a'), fe=3.4); brasa = brilla('brasa', '#ff5a14', 9); cristal = base('cristal', (.8, .92, 1), .03, alfa=.13, coat=1)
ON = CAPA == 'encendido'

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
    plano(m, 46, 30 + YB, x=0, y=(YB - 30) / 2, parado=False)
piso()

# ── estructura: gran ventanal al fondo y vigas inclinadas ──
H = 11.5
def estructura():
    y = YB; zoc = .42
    caja(nogal, 0, y, 0, 30, .34, zoc, .03)
    n = 7 if not ALTA else 5; ap = (4.5 if ALTA else 5.6) / ((n - 1) / 2)
    for i in range(-6, 7):
        x = i * ap; viga(negro, (x, y, zoc), (x, y, H + 2), .12, .12, .02)
    for z in (3.15, 5.9, 8.6): viga(negro, (-16, y, z), (16, y, z), .11, .11, .02)
    # cerchas grandes del fondo
    bx, tx = (5.15, 1.5) if ALTA else (7.0, 1.9)
    for s in (-1, 1):
        viga(vigaM, (s * bx, y - .32, 0), (s * tx, y - .32, H), .42, .52, .05); viga(vigaM, (s * (bx + (2.6 if ALTA else 3.2)), y - .6, 0), (s * (tx + (2.9 if ALTA else 3.5)), y - .6, H), .38, .46, .05)
        # laterales: marcos que vienen hacia nosotros, con largueros y cristal
        ys = [y - 3.4, y - 7.0, y - 10.6]; X0, X1 = W2 + (2.1 if ALTA else 2.9), (2.9 if ALTA else 4.0)
        for yy in ys: viga(vigaM, (s * X0, yy, 0), (s * X1, yy, H), .4, .5, .05)
        for z in (2.9, 5.4, 7.9):
            t = z / H; x = X0 + (X1 - X0) * t; viga(vigaM, (s * x, y, z), (s * x, y - 26, z), .26, .26, .04)
        for yy in (y - 1.7, y - 5.2, y - 8.8): viga(negro, (s * X0, yy, 0), (s * X1, yy, H), .1, .1, .02)
        caja(nogalY, s * (X0 - .05), y - 12, 0, .3, 25, .5, .03)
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
for x, y in POS['pend']: colgante(x, y, 4.5 if not ALTA else 4.7)
for s in (-1, 1): aplique(s * (POS['mesas'][0] + (4.35 if ALTA else 5.55)), YB - .75, 3.2)

# ── escritorios ──
ESC = ['p_codigo', 'p_montana', 'p_barras', 'p_tablero']; PUESTOS = []
def silla(x, y, r):
    with en(x, y, 0, r):
        for i in range(5): a = i * 72 + 10; c, s = math.cos(math.radians(a)), math.sin(math.radians(a)); viga(negro, (0, 0, .13), (c * .36, s * .36, .09), .06, .05, .015); bola(negro, c * .36, s * .36, .05, .05, n=12)
        cil(gris, 0, 0, .12, .035, .36, 16); caja(negro, 0, 0, .46, .3, .3, .05, .02); caja(marino, 0, .02, .5, .62, .6, .13, .06, 5)
        for s in (-1, 1): tubo(negro, [(s * .3, .1, .52), (s * .39, .1, .56), (s * .39, .1, .74), (s * .37, 0, .78)], .022); caja(negro, s * .37, .06, .77, .07, .32, .04, .015)
        # respaldo hacia nosotros (-y)
        vs = []; n = 12
        me = arco(marino, .95, 1.05, 270 - 19, 270 + 19, .62, 1.42, .05, 14); me.matrix_world = ST['M'] @ Matrix.Translation((0, .72, 0)); arco(negro, 1.05, 1.08, 270 - 7, 270 + 7, .5, 1.2, .014, 6).matrix_world = ST['M'] @ Matrix.Translation((0, .72, 0))
def mesas():
    cx, cy, k = POS['mesas']; L = 2.1 * k; n = 4; x0 = cx - L * 2; hh = .98
    caja(mesaM, cx, cy, hh, L * n + .2, 1.05, .09, .025)
    for i in range(n + 1): caja(nogalZ, x0 + i * L + (.09 if i == 0 else -.09 if i == n else 0), cy, 0, .1, .95, hh, .015)
    caja(nogal, cx, cy + .46, .25, L * n, .05, hh - .3, .01)
    for i in range(n):
        x = x0 + (i + .5) * L; gx = x + (L * .5 - .36) * (1 if i % 2 else -1)
        caja(nogal, gx, cy - .05, .04, .56, .86, hh - .06, .02)
        for q in range(3): caja(mesaM, gx, cy - .49, .1 + q * .285, .5, .035, .255, .012); caja(laton, gx, cy - .52, .24 + q * .285, .18, .03, .022, .008)
        # monitor
        mw = min(1.28, L * .6); mh = mw * .6; z = hh + .09
        with en(x, cy + .18, z):
            torno(negro, [(.2, 0), (.2, .02), (.05, .035), (0, .035)], n=32); caja(negro, 0, .03, .02, .07, .05, .34, .012); caja(negro, 0, 0, .2, mw + .07, .07, mh + .07, .028, 4); m = imagen(ESC[i] + 'M', T + ESC[i] + '.png', emi=(2.3 if ON else .42)); plano(m, mw, mh, x=0, y=-.037, z=.235)
            if ON: luz('AREA', 0, -.12, .6, 20, (.55, .68, 1), (mw, mh), mira=tuple(ST['M'] @ Vector((0, -3, 0))))
        caja(perla, x - .06, cy - .27, z, .56, .19, .022, .01); [caja(gris, x - .06, cy - .33 + q * .055, z + .02, .5, .035, .008, .003) for q in range(3)]; bola(perla, x + .36, cy - .27, z + .02, .05, (1, 1.4, .5), 16)
        PUESTOS.append((x, cy, L))
        with grupo(f'silla{i}'): silla(x + (.1 if i % 2 else -.06), cy - 1.02, [12, -16, 9, -10][i])
    z = hh + .09
    for i, q in enumerate([0, 1, 2, 3, 4]): # entre monitores
        x = x0 + q * L + (.24 if q == 0 else -.24 if q == 4 else 0)
        if q in (1, 3): farol(x - .1, cy + .2, z, .95); pila(x + .22, cy + .1, z, 2, .3, .24) if not ALTA else None
        elif q == 2: libros(x - .3, x - .02, cy + .22, z, .42, .26, 1); maceta(terra, x + .22, cy + .2, z, .14, .22); planta(x + .22, cy + .2, z + .18, .5, 18, k=0, ancho=.085)
        else: maceta(cremaM, x, cy + .18, z, .15, .22); planta(x, cy + .18, z + .18, .58, 18, k=2, ancho=.09)
    taza(x0 + .5 * L + .52, cy - .1, z, '#e9e2d6'); taza(x0 + 2.5 * L - .52, cy - .15, z, '#d9673a'); caja(base('libreta', hexc('#f2e6cf'), .7), x0 + 3.5 * L - .62 * L * .6, cy - .2, z, .26, .34, .02, .006, r=12)
mesas()

# ── chimenea de cobre ──
def chimenea():
    x, y = POS['chim']; k = .86 if ALTA else 1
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
chimenea()

# ── librero alto de la izquierda ──
def librero():
    x, y, r = POS['libro']; w, h, d = (2.1, 3.5, .5) if ALTA else (2.7, 3.7, .55)
    with en(x, y, 0, r):
        for s in (-1, 1): caja(nogalZ, s * w / 2, 0, 0, .1, d, h, .015)
        caja(nogal, 0, d / 2, 0, w, .04, h, .005); n = 5
        for i in range(n + 1): caja(nogal, 0, 0, i * (h - .08) / n + .02, w, d, .07, .012)
        for i in range(n):
            z = i * (h - .08) / n + .09; hs = (h - .08) / n - .1
            if i == 3: libros(-w / 2 + .08, .1, .0, z, hs, .34); maceta(cremaM, .5, -.02, z, .15, .2); planta(.5, -.02, z + .17, .4, 14, k=1, ancho=.07); pila(.95, -.02, z, 3, .36, .26)
            elif i == 1: libros(-w / 2 + .5, w / 2 - .08, 0, z, hs, .34); torno(azulM, [(.06, 0), (.15, .1), (.16, .2), (.07, .32), (.06, .38), (.08, .42)], -w / 2 + .28, -.03, z, 32)
            else: libros(-w / 2 + .08, w / 2 - .08, 0, z, hs, .34)
        maceta(terra, -.35, 0, h, .2, .3); enreda(-.35, -.18, h + .26, 13, 2.3, .62, 2, r=.16); maceta(cremaM, .7, 0, h, .18, .26); enreda(.72, -.16, h + .22, 8, 1.5, .4, 0, r=.14)
librero()

# ── sillón curvo, mesa de tronco, tapete ──
ASI = []
def sala_():
    x, y = POS['sofa']; k = .84 if ALTA else 1; a0, a1 = 18, 226
    with en(x, y, 0, 0, k):
        plano(imagen('kilim', T + 'kilim.png', .92, sheen=.3), 6.3, 4.4, m=Matrix.Translation((.75, -.75, .035)), parado=False); caja(base('tapeteL', hexc('#5c1a1e'), .95), .75, -.75, 0, 6.3, 4.4, .033, .01)
        fl = base('fleco', hexc('#efdcba'), .95)
        for s in (-1, 1):
            for i in range(54): yy = -.75 - 2.15 + i * 4.3 / 53; tubo(fl, [(.75 + s * 3.15, yy, .03), (.75 + s * 3.36, yy + R.uniform(-.03, .03), .012)], .014, 4, liso=False)
        arco(nogal, 1.95, 3.3, a0, a1, .1, .26, .03, 40); n = 4; da = (a1 - a0) / n
        for i in range(n):
            b0, b1 = a0 + i * da + .5, a0 + (i + 1) * da - .5; arco(naranja, 1.72, 2.86, b0, b1, .25, .56, .1, 16); arco(naranja, 2.72, 3.12, b0 + .4, b1 - .4, .52, 1.2, .15, 16); arco(naranjaO, 3.05, 3.38, b0 - .5, b1 + .5, .2, 1.1, .1, 16)
        for a, s in ((a0, -1), (a1, 1)): arco(naranjaO, 1.72, 3.36, a if s > 0 else a - 7, a + 7 if s > 0 else a, .2, .86, .11, 6)
        for a in range(a0 + 8, a1, 40):
            for r in (2.0, 3.2): cil(laton, r * math.cos(math.radians(a)), r * math.sin(math.radians(a)), 0, .035, .12, 12)
        ct = imagen('cojinT', T + 'cojin.png', .9, sheen=.3); cn = tela(base('cojinN', hexc('#e8762e'), .85, sheen=.4), 60, .3); cc = tela(base('cojinC', hexc('#f0dfc0'), .9, sheen=.3), 60, .3)
        def co(a, r, m, t=.72, z=.86, g=0, rr=0): q = math.radians(a); cojin(m, r * math.cos(q), r * math.sin(q), z, t, t, .3, r=a + 90 + 180 + g, rx=17, ry=rr)
        co(118, 2.56, cn, .74, g=6, rr=8); co(146, 2.5, naranjaO, .78, g=-6, rr=-9); co(191, 2.5, ct, .8, .88, 8, 12); co(205, 2.36, cc, .62, .8, -14, -12); co(70, 2.6, ct, .66, .84, -8, -6)
        # manta sobre el asiento y el respaldo
        prof = [(3.42, .75), (3.4, 1.12), (3.2, 1.235), (2.92, 1.22), (2.74, 1.05), (2.7, .7), (2.62, .6), (2.2, .59), (1.82, .59), (1.69, .53), (1.67, .28), (1.66, .14)]; vs, fs, uv = [], [], []; m_ = 16; am, da_ = 166, 17
        for i in range(m_ + 1):
            for j, (r, z) in enumerate(prof): a = math.radians(am + da_ * i / m_ + .6 * math.sin(j * 1.3)); rr = r + .015 * math.sin(i * 1.5 + j); vs.append((rr * math.cos(a), rr * math.sin(a), z + .012 * math.sin(i * 1.9 + j * .7) + .012)); uv.append((i / m_, j / len(prof) * 1.2))
        for i in range(m_):
            for j in range(len(prof) - 1): b = i * len(prof) + j; fs.append((b, b + 1, b + len(prof) + 1, b + len(prof)))
        o = pon(malla(vs, fs, uv), imagen('manta', T + 'manta.png', .9, sheen=.4), 'manta', ang=180); so = o.modifiers.new('s', 'SOLIDIFY'); so.thickness = .03; so.offset = 1; su = o.modifiers.new('u', 'SUBSURF'); su.render_levels = su.levels = 2
        for i in range(26): a = math.radians(am + da_ * (i + .5) / 26); tubo(fl, [(1.655 * math.cos(a), 1.655 * math.sin(a), .16), (1.64 * math.cos(a + .005), 1.64 * math.sin(a + .005), .03)], .011, 4, liso=False)
        for a in (82, 127): q = math.radians(a); ASI.append(tuple((ST['M'] @ Vector((2.2 * math.cos(q), 2.2 * math.sin(q), .56)))))
        # mesa de tronco
        with grupo('tronco'), en(.2, -.55):
            cor = bump(base('cortezaM', hexc('#6b4023'), .85), 5, .9, .08, (3, 3, .6)); vs, fs = [], []; n = 72
            for i in range(n):
                a = 2 * math.pi * i / n; w = .92 + .035 * math.sin(a * 5 + 1) + .03 * abs(math.sin(a * 13)) + .015 * math.sin(a * 29)
                for z, q in ((0, 1.07), (.1, 1.02), (.5, .98), (.58, .97), (.6, .93)): vs.append((w * q * math.cos(a), w * q * math.sin(a), z))
            for i in range(n):
                for j in range(4): b, c = i * 5 + j, (i + 1) % n * 5 + j; fs.append((b, c, c + 1, b + 1))
            pon(malla(vs, fs), cor, 'tronco', ang=50); m = torno(imagen('troncoT', T + 'tronco.png', .38, coat=.45), [(0, .604), (.9, .604)], n=64); me = m.data; u = me.uv_layers.new()
            for p in me.polygons:
                for li in p.loop_indices: v = me.vertices[me.loops[li].vertex_index].co; u.data[li].uv = (v.x / 1.84 + .5, v.y / 1.84 + .5)
            me.materials[0] = MAT['troncoT']; farol(-.34, .18, .61, 1.15); maceta(blanco, .3, .3, .61, .15, .2); planta(.3, .3, .78, .5, 20, k=0, ancho=.085); zz = pila(.34, -.22, .61, 2, .46, .34); taza(.38, -.22, zz, '#f3ead9', .075); cil(cremaM, -.18, -.45, .61, .13, .02)
        # gato dormido
        gato(1.9, 1.28) 
def gato(x, y):
    q = Matrix.Identity(4)
    with en(x, y, .56, -20, 1.3), grupo('gato'):
        g1 = tela(base('gatoG', hexc('#8c8996'), .8, sheen=.6), 60, .4); g2 = tela(base('gatoB', hexc('#f6efe8'), .8, sheen=.6), 60, .4); ro = base('rosa', hexc('#f0a0a0'), .5); ng = base('ojo', hexc('#3a2b33'), .5)
        bola(g1, .04, .04, .17, .33, (1.25, .92, .58)); bola(g2, .02, -.12, .12, .25, (1.25, .8, .5)); bola(g1, .3, .05, .16, .2, (1, 1, .8)); bola(g2, -.36, -.1, .15, .165, (1.08, 1, .86)); bola(g1, -.35, -.05, .2, .155, (1.06, .95, .8))
        for s in (-1, 1): torno(g1, [(.062, 0), (.035, .06), (0, .11)], -.36 + s * .085, -.05, .29, 16); torno(ro, [(.035, 0), (.02, .035), (0, .07)], -.36 + s * .085, -.075, .295, 12); tubo(ng, [(-.36 + s * .068 - .03, -.262, .165), (-.36 + s * .068, -.268, .152), (-.36 + s * .068 + .03, -.262, .165)], .007, 6)
        bola(ro, -.36, -.27, .135, .015, n=10); tubo(g1, [(.4, .1, .1), (.46, -.14, .09), (.28, -.33, .08), (.02, -.36, .08), (-.16, -.3, .08)], .065, 14); bola(g2, -.17, -.3, .08, .067, n=14); bola(g2, -.12, -.24, .06, .07, (1.5, .8, .7), 14)
        for i in range(4): tubo(base('gatoO', hexc('#5d5a69'), .85), [(-.12 + i * .14, .26 - abs(i - 1.5) * .03, .29 - abs(i - 1.3) * .02), (-.1 + i * .14, .1, .382 - abs(i - 1.1) * .03), (-.08 + i * .14, -.08, .345 - abs(i - 1.1) * .032)], .02, 6)
sala_()

# ── lámpara de pie ──
with en(*POS['lamp']):
    cil(laton, 0, 0, 0, .26, .05, 40); tubo(laton, [(0, 0, .04), (0, 0, 1.75)], .026, liso=False); bola(pantM, 0, 0, 2.0, .38, (1, 1, .78), 48); [dona(laton, 0, 0, 2.0 + z, math.sqrt(max(.0, 1 - (z / .3) ** 2)) * .385, .007, 48, 6) for z in (-.2, -.1, 0, .1, .2)]; cil(laton, 0, 0, 2.27, .07, .05, 24); luz('POINT', 0, 0, 2.0, 150, (1, .68, .36), .36)
if not ALTA:
    with en(-7.75, 1.05): cil(nogal, 0, 0, .5, .42, .06, 40); [viga(nogalZ, (.3 * math.cos(a), .3 * math.sin(a), 0), (.22 * math.cos(a), .22 * math.sin(a), .5), .05, .05, .01) for a in (0, 2.1, 4.2)]; pila(0, 0, .56, 3, .5, .36)

# ── pizarrón ──
def pizarron():
    x, y, r, w = POS['piz']; h = w * .5; z0 = 1.05
    with en(x, y, 0, r), grupo('pizarron'):
        with en(0, 0, 0):
            plano(imagen('pizM', T + 'pizarron.png', .25, coat=.5), w, h, x=0, y=-.05, z=z0); caja(perla, 0, 0, z0 - .02, w + .04, .08, h + .04, .01)
            caja(pino_, 0, 0, z0 + h, w + .34, .16, .17, .03); caja(pino_, 0, 0, z0 - .17, w + .34, .16, .17, .03); caja(pino_, 0, -.14, z0 - .1, w * .8, .2, .05, .015)
            for s in (-1, 1): caja(madera('pinoZ', hexc('#d08a4a'), hexc('#8f5226'), 'z'), s * (w / 2 + .08), 0, .22, .17, .17, z0 + h - .04, .03); caja(madera('pinoY', hexc('#d08a4a'), hexc('#8f5226'), 'y'), s * (w / 2 + .08), 0, .16, .18, 1.2, .14, .03); [cil(negro, s * (w / 2 + .08) - .04, yy, .09, .09, .08, 24).__setattr__('matrix_world', ST['M'] @ Matrix.Translation((s * (w / 2 + .08) - .04, yy, .09)) @ Matrix.Rotation(math.pi / 2, 4, 'Y')) for yy in (-.5, .5)]
            for i, c in enumerate(['#3a6ff0', '#e0503a', '#2aa56a']): tubo(base('plumon' + c, hexc(c), .35, coat=.4), [(-.5 + i * .24, -.17, z0 - .03), (-.32 + i * .24, -.15, z0 - .03)], .022, 8, liso=False)
            caja(negro, .5, -.16, z0 - .05, .28, .12, .08, .02)
            maceta(terra, w * .36, 0, z0 + h + .17, .15, .2); enreda(w * .36, -.1, z0 + h + .34, 9, 1.25, .4, 2, r=.13)
pizarron()

# ── plantas de piso y mueble de atrás ──
def bp(x, y, alto, n, r, h, mat, tipo='palma', k=0, an=.2): maceta(mat, x, y, 0, r, h); planta(x, y, h * .85, alto, n, tipo, k, an)
if ALTA:
    bp(-5.3, 8.5, 1.3, 20, .28, .5, blanco, k=0); bp(5.25, 8.4, 1.5, 20, .3, .55, cremaM, k=1); bp(5.9, 6.4, 1.3, 16, .3, .5, blanco, 'ancha', 0, .2); bp(5.1, -1.6, 1.3, 18, .32, .55, terra, 'ancha', 1, .2)
else:
    with en(-5.95, 6.1): caja(nogal, 0, 0, 0, 1.15, .6, .95, .02); caja(nogalZ, 0, -.31, .08, 1.0, .03, .8, .01); maceta(cremaM, -.25, 0, .95, .2, .28); planta(-.25, 0, 1.18, .85, 20, k=0, ancho=.12); maceta(blanco, .3, 0, .95, .14, .2); planta(.3, 0, 1.12, .5, 16, k=2, ancho=.08)
    bp(6.35, 6.0, 1.35, 22, .3, .55, blanco, k=0); bp(7.35, 5.0, 1.7, 22, .34, .8, cremaM, k=1); bp(9.9, 3.2, 1.9, 22, .4, .7, terra, 'ancha', 1, .22); bp(9.7, -1.6, 1.5, 18, .36, .6, blanco, k=2)
with grupo('planta'): x, y = POS['pl']; bp(x, y, 1.75 if not ALTA else 1.45, 15, .46, .62, terra, 'ancha', 1, .3)

# ── librero bajo con esfera de nieve y tapete redondo ──
def bajo():
    x, y = POS['baja']; w, h, d = (3.0, 1.2, .8) if ALTA else (3.9, 1.28, .9)
    with en(x, y, 0, -7), grupo('baja'):
        for s in (-1, 0, 1): caja(nogalZ, s * (w / 2 - .05), 0, 0, .1, d, h, .015)
        caja(mesaM, 0, -.03, h, w + .12, d + .1, .09, .025); caja(nogal, 0, d / 2 - .02, 0, w, .04, h, .005)
        for z in (.05, .62): caja(nogal, 0, 0, z, w, d, .06, .01)
        for i, z in enumerate((.11, .68)):
            for s in (-1, 1): a, b = (-w / 2 + .1, -.05) if s < 0 else (.07, w / 2 - .1); libros(a, b - (.35 if (i + s) % 2 else 0), -.16, z, .5, .44, .96)
        z = h + .09
        with en(-w * .3, 0, z):
            torno(nogal, [(.34, 0), (.35, .04), (.3, .13), (.25, .17), (0, .17)], n=48, bev=.01); bola(base('nieveM', hexc('#eef4ff'), .7), 0, 0, .33, .245, (1, 1, .5)); vr = base('pinoG', hexc('#2f7d5a'), .6)
            for px, py, kk in ((0, 0, 1), (.13, .05, .6), (-.13, .06, .55)):
                for q in range(4): torno(vr if q % 2 == 0 else MAT['nieveM'], [(.1 * kk * (1 - q * .19), 0), (0, .15 * kk)], px, py, .41 + q * .07 * kk, 14)
            bola(cristal, 0, 0, .46, .31, n=48); [bola(MAT['nieveM'], R.uniform(-.2, .2), R.uniform(-.2, .2), R.uniform(.5, .7), .01, n=6) for _ in range(20)]
        zz = pila(w * .08, -.05, z, 4, .72, .5); taza(w * .08, -.05, zz, '#3e6f9e', .09); maceta(blanco, w * .36, .05, z, .22, .34); planta(w * .36, .05, z + .3, 1.0, 20, k=0, ancho=.15)
bajo()
x, y = POS['red']; rr = 1.75 if ALTA else 2.25; m = torno(imagen('redonda', T + 'redonda.png', .92, sheen=.3), [(0, .034), (rr, .034)], x, y, 0, 96); u = m.data.uv_layers.new()
for p in m.data.polygons:
    for li in p.loop_indices: v = m.data.vertices[m.data.loops[li].vertex_index].co; u.data[li].uv = (v.x / rr / 2 + .5, v.y / rr / 2 + .5)
cil(base('tapeteL', hexc('#5c1a1e'), .95), x, y, 0, rr, .032, 96, .01)

# ── afuera: nieve, pinos, montañas ──
dentro = set(bpy.data.objects)
def afuera():
    nv = base('pinoN', rug=.75); nt = nv.node_tree; p = nt.nodes['Principled BSDF']; g = nodo(nt, 'ShaderNodeNewGeometry'); s = nodo(nt, 'ShaderNodeSeparateXYZ'); nt.links.new(g.outputs['Normal'], s.inputs[0]); n = nodo(nt, 'ShaderNodeTexNoise', _Scale=7, _Detail=3); ob = nodo(nt, 'ShaderNodeTexCoord'); nt.links.new(ob.outputs['Object'], n.inputs['Vector']); a = nodo(nt, 'ShaderNodeMath', operation='MULTIPLY_ADD'); a.inputs[1].default_value = .8; nt.links.new(n.outputs[0], a.inputs[0]); nt.links.new(s.outputs['Z'], a.inputs[2]); r = nodo(nt, 'ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position = .40; e[0].color = (*hexc('#174a78'), 1); e[1].position = .66; e[1].color = (*hexc('#e2efff'), 1); a.use_clamp = False; d = nodo(nt, 'ShaderNodeMath', operation='MULTIPLY'); d.inputs[1].default_value = .55; nt.links.new(a.outputs[0], d.inputs[0]); nt.links.new(d.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], p.inputs['Base Color'])
    nieve = bump(base('nieve', hexc('#dbe9ff'), .7, sss=.1), 1.2, .5, .2); vs, fs = [], []; nx, ny = 90, 50
    for j in range(ny):
        for i in range(nx): x, y = -60 + 120 * i / (nx - 1), -12 + 75 * j / (ny - 1); dd = max(0, max(abs(x) - 13, y - YB - 1)); vs.append((x, y, -1.0 + min(1, dd / 7) * (1.1 * noise.noise(Vector((x * .11, y * .11, 0))) + .5) + max(0, y - 25) * .06))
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
    def suelo(x, y): dd = max(0, max(abs(x) - 13, y - YB - 1)); return -1.0 + min(1, dd / 7) * (1.1 * noise.noise(Vector((x * .11, y * .11, 0))) + .5) + max(0, y - 25) * .06
    for _ in range(620):
        y = YB + 9 + 42 * R.random() ** .9; x = R.uniform(-1, 1) * (16 + y * 1.1); c = abs(x) / (y * .62)
        if R.random() > .12 + c * 1.5 or (c < .55 and y < YB + 26): continue
        pino(x, y, suelo(x, y) - .1, R.uniform(.55, 1.0) * (1 + .6 * min(1, c)), nv)
    for s_ in (-1, 1):
        for x, y, k in ((7.6, 12, 1.25), (10.5, 14, 1.5), (13.5, 12.5, 1.35), (6.6, 17, .85), (16.5, 15, 1.7), (9, 18, 1.3), (19, 13, 1.5)): pino(s_ * x + R.uniform(-.5, .5), YB + y - 6, suelo(x, YB + y - 6) - .1, k, nv)
afuera()
fuera = [o for o in bpy.data.objects if o not in dentro]

# ── luz general ──
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (.055, .11, .33, 1); bg.inputs[1].default_value = .75
def sol(rot, pot, col, ang=8): l = bpy.data.lights.new('sol', 'SUN'); l.energy = pot; l.color = col; l.angle = math.radians(ang); o = bpy.data.objects.new('sol', l); sc.collection.objects.link(o); o.rotation_euler = [math.radians(a) for a in rot]; return o
luna = sol((-52, 0, -24), .65, (.45, .68, 1)); auro = luz('AREA', 0, YB + 9, 15, 650, (.22, 1, .62), (26, 6), mira=(0, 0, 0))
luz('AREA', -2, YF - 6, 13, 2500, (1, .8, .62), (18, 9), mira=(0, 2, 0)); luz('AREA', 8, -4, 9, 300, (1, .7, .46), 5, mira=(4, 1, 0)); luz('AREA', -3, -2, 8.5, 300, (1, .74, .5), 5, mira=(-8, 3, 1.5))
if CAPA == 'afuera': luz('AREA', 0, YB - 3, 4, 260, (1, .58, .28), (18, 3), mira=(0, YB + 14, -2)); luna.data.energy = 1.5; luna.rotation_euler = [math.radians(a) for a in (48, 0, -38)]; luna.data.color = (.5, .68, 1); auro.location = (0, YB + 30, 34); auro.data.energy = 2200; bg.inputs[0].default_value = (.03, .09, .36, 1)

for o in bpy.data.objects:
    if o.type == 'LIGHT' or (o.type == 'MESH' and o.data.materials and o.data.materials[0] and o.data.materials[0].name == 'foco'): o.visible_glossy = o.type == 'LIGHT' and o.data.type in ('AREA', 'SUN')
# ── cámara ──
cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co
if ALTA: co.location = (0, -27.5, 21.5); mira = Vector((0, .75, .75)); RX, RY = PX, round(PX * 1.56); cam.sensor_fit = 'HORIZONTAL'; cam.angle = math.radians(19.2)
else: co.location = (0, -22.6, 11.0); mira = Vector((0, 0, 1.75)); RX, RY = PX, round(PX / 1.5); cam.sensor_fit = 'HORIZONTAL'; cam.angle = math.radians(47.5)
if CAPA == 'afuera': co.location = (0, YB - 7, 3.1); mira = Vector((0, YB + 30, 8.0)); RX, RY = PX, round(PX * .42); cam.angle = math.radians(66)
co.rotation_mode = 'QUATERNION'; co.rotation_quaternion = (mira - co.location).to_track_quat('-Z', 'Y'); cam.clip_end = 400
r = sc.render; r.engine = 'CYCLES'; r.resolution_x, r.resolution_y = RX, RY; r.film_transparent = True; r.threads_mode = 'AUTO'
c = sc.cycles; c.samples = SPP; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.use_adaptive_sampling = True; c.adaptive_threshold = .02; c.max_bounces = 7; c.diffuse_bounces = 3; c.glossy_bounces = 3; c.transmission_bounces = 6; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 6; c.sample_clamp_direct = 0; c.blur_glossy = 1
if BORDE: r.use_border = True; r.use_crop_to_border = False; r.border_min_x, r.border_min_y, r.border_max_x, r.border_max_y = BORDE
r.image_settings.file_format = 'OPEN_EXR'; r.image_settings.color_depth = '16'; r.image_settings.color_mode = 'RGBA'
bpy.context.view_layer.update()

from bpy_extras.object_utils import world_to_camera_view as wc
def datos():
    pm = co.calc_matrix_camera(bpy.context.evaluated_depsgraph_get(), x=RX, y=RY) @ co.matrix_world.inverted()
    dep = bpy.context.evaluated_depsgraph_get(); gs = {}
    for n, obs in GR.items():
        ys = [(o.matrix_world @ Vector(v)) for o in obs for v in o.evaluated_get(dep).bound_box]; gs[n] = [round(min(v.y for v in ys), 2), round(min(v.x for v in ys), 2), round(max(v.x for v in ys), 2), round(max(v.y for v in ys), 2)]
    json.dump(dict(P=[[round(v, 6) for v in f] for f in pm], an=RX, al=RY, grupos=gs, asientos=ASI, puestos=PUESTOS, pos={k: v for k, v in POS.items()}), open(OUT + f'{FORMA}.json', 'w')); print(json.dumps(gs))
t = time.time()
if CAPA == 'datos': datos(); sys.exit()
if CAPA in ('cuarto', 'encendido', 'fuego'):
    for o in fuera: o.visible_camera = False
    r.filepath = OUT + f'{FORMA}_{CAPA}.exr'; bpy.ops.render.render(write_still=True); datos()
elif CAPA == 'afuera':
    for o in dentro:
        if o.type in ('MESH', 'CURVE'): o.hide_render = True
        elif o.type == 'LIGHT': o.hide_render = True
    r.filepath = OUT + f'{FORMA}_afuera.exr'; bpy.ops.render.render(write_still=True)
elif CAPA == 'mascaras':
    for o in bpy.data.objects:
        if o.type in ('MESH', 'CURVE', 'LIGHT'): o.hide_render = True
    c.samples = 24; c.max_bounces = 0; c.use_denoising = False; c.use_adaptive_sampling = False
    for n, obs in GR.items():
        for o in obs: o.hide_render = o.type == 'LIGHT'
        r.filepath = OUT + f'{FORMA}_m_{n}.exr'; bpy.ops.render.render(write_still=True)
        for o in obs: o.hide_render = True
print('TIEMPO', round(time.time() - t))
