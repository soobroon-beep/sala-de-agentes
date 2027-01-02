# Piezas para modelar el refugio: materiales, formas, plantas, libros, pinos.
import bpy, bmesh, math, random
from mathutils import Vector, Matrix, noise
R = random.Random(7)
ST = {'M': Matrix.Identity(4), 'g': None}          # transformación actual y grupo actual (para recortar lo que tapa a los agentes)
GR = {}                                            # grupo -> {'obs': [...], 'y': frente}

class en:
    """with en(x, y, z, rot): todo lo que se cree adentro queda en ese lugar"""
    def __init__(s, x=0, y=0, z=0, r=0, k=1, rx=0, ry=0): s.m = Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(r), 4, 'Z') @ Matrix.Rotation(math.radians(rx), 4, 'X') @ Matrix.Rotation(math.radians(ry), 4, 'Y') @ Matrix.Scale(k, 4)
    def __enter__(s): s.a = ST['M']; ST['M'] = s.a @ s.m
    def __exit__(s, *a): ST['M'] = s.a
class grupo:
    def __init__(s, n): s.n = n
    def __enter__(s): s.a = ST['g']; ST['g'] = s.n; GR.setdefault(s.n, [])
    def __exit__(s, *a): ST['g'] = s.a

# ───────── materiales ─────────
MAT = {}
def nodo(nt, t, **k):
    n = nt.nodes.new(t)
    for a, v in k.items():
        if a.startswith('_'): n.inputs[a[1:].replace('_', ' ')].default_value = v
        else: setattr(n, a, v)
    return n
def base(nombre, col=(.8, .8, .8), rug=.4, metal=0, coat=0, sheen=0, sss=0, emi=None, fe=0, trans=0, ior=1.45, alfa=1):
    if nombre in MAT: return MAT[nombre]
    m = bpy.data.materials.new(nombre); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    def s(k, v):
        if k in b.inputs: b.inputs[k].default_value = v
    s('Base Color', (*col, 1)); s('Roughness', rug); s('Metallic', metal); s('Coat Weight', coat); s('Coat Roughness', .08); s('IOR', ior); s('Transmission Weight', trans); s('Alpha', alfa)
    if sheen: s('Sheen Weight', sheen); s('Sheen Roughness', .45)
    if sss: s('Subsurface Weight', sss); s('Subsurface Radius', (.12, .08, .05))
    if emi: s('Emission Color', (*emi, 1)); s('Emission Strength', fe)
    MAT[nombre] = m; return m
def hexc(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c)
def bump(m, escala=30, fuerza=.2, dist=.02, estira=None, det=4):
    nt = m.node_tree; b = nt.nodes['Principled BSDF']; tc = nodo(nt, 'ShaderNodeTexCoord'); n = nodo(nt, 'ShaderNodeTexNoise', _Scale=escala, _Detail=det); bu = nodo(nt, 'ShaderNodeBump', _Strength=fuerza, _Distance=dist)
    src = tc.outputs['Object']
    if estira: mp = nodo(nt, 'ShaderNodeMapping'); mp.inputs['Scale'].default_value = estira; nt.links.new(src, mp.inputs[0]); src = mp.outputs[0]
    nt.links.new(src, n.inputs['Vector']); nt.links.new(n.outputs[0], bu.inputs['Height']); nt.links.new(bu.outputs[0], b.inputs['Normal']); return m
def madera(nombre, a, b, eje='x', rug=.42, coat=.25, esc=1.0):
    """madera con veta a lo largo del eje local"""
    if nombre in MAT: return MAT[nombre]
    m = base(nombre, rug=rug, coat=coat); nt = m.node_tree; p = nt.nodes['Principled BSDF']; tc = nodo(nt, 'ShaderNodeTexCoord'); oi = nodo(nt, 'ShaderNodeObjectInfo'); mp = nodo(nt, 'ShaderNodeMapping')
    k = [5, 5, 5]; k['xyz'.index(eje)] = .45; mp.inputs['Scale'].default_value = [x * esc for x in k]
    add = nodo(nt, 'ShaderNodeVectorMath', operation='ADD'); mul = nodo(nt, 'ShaderNodeMath', operation='MULTIPLY'); mul.inputs[1].default_value = 37
    nt.links.new(oi.outputs['Random'], mul.inputs[0]); nt.links.new(tc.outputs['Object'], mp.inputs[0]); nt.links.new(mp.outputs[0], add.inputs[0]); nt.links.new(mul.outputs[0], add.inputs[1])
    n1 = nodo(nt, 'ShaderNodeTexNoise', _Scale=1.3, _Detail=6, _Roughness=.62, _Distortion=1.1); n2 = nodo(nt, 'ShaderNodeTexNoise', _Scale=7, _Detail=3)
    nt.links.new(add.outputs[0], n1.inputs['Vector']); nt.links.new(add.outputs[0], n2.inputs['Vector'])
    mx = nodo(nt, 'ShaderNodeMath', operation='MULTIPLY_ADD'); mx.inputs[1].default_value = .3; nt.links.new(n2.outputs[0], mx.inputs[0]); nt.links.new(n1.outputs[0], mx.inputs[2])
    r = nodo(nt, 'ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position = .42; e[0].color = (*b, 1); e[1].position = .86; e[1].color = (*a, 1)
    nt.links.new(mx.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], p.inputs['Base Color'])
    bu = nodo(nt, 'ShaderNodeBump', _Strength=.22, _Distance=.02); nt.links.new(mx.outputs[0], bu.inputs['Height']); nt.links.new(bu.outputs[0], p.inputs['Normal']); return m
def imagen(nombre, ruta, rug=.5, emi=0, coat=0, sheen=0, gen=False):
    if nombre in MAT: return MAT[nombre]
    m = base(nombre, rug=rug, coat=coat, sheen=sheen); nt = m.node_tree; p = nt.nodes['Principled BSDF']; t = nodo(nt, 'ShaderNodeTexImage'); t.image = bpy.data.images.load(ruta, check_existing=True); t.extension = 'EXTEND'
    nt.links.new(t.outputs[0], p.inputs['Base Color'])
    if emi: nt.links.new(t.outputs[0], p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value = emi; p.inputs['Base Color'].default_value = (0, 0, 0, 1); nt.links.remove(p.inputs['Base Color'].links[0])
    return m
def tela(m, esc=90, f=.35): return bump(m, esc, f, .012, det=2)

# ───────── formas ─────────
def pon(me, mat, nombre='o', bev=0, seg=3, suave=True, sub=0, m=None, ang=35):
    o = bpy.data.objects.new(nombre, me); bpy.context.scene.collection.objects.link(o); o.matrix_world = ST['M'] @ (m or Matrix.Identity(4))
    for x in (mat if isinstance(mat, (list, tuple)) else [mat]): me.materials.append(x)
    if suave:
        me.shade_smooth()
    if bev:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bev; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(ang); b.harden_normals = True
    elif suave and not sub: me.set_sharp_from_angle(angle=math.radians(ang + 10))
    if sub: s = o.modifiers.new('s', 'SUBSURF'); s.levels = s.render_levels = sub
    if ST['g']: GR[ST['g']].append(o)
    return o
def malla(vs, fs, uv=None, nombre='m'):
    me = bpy.data.meshes.new(nombre); me.from_pydata(vs, [], fs); me.update()
    if uv:
        l = me.uv_layers.new()
        for p in me.polygons:
            for li in p.loop_indices: l.data[li].uv = uv[me.loops[li].vertex_index]
    return me
def caja(mat, x, y, z, w, d, h, bev=.03, seg=3, r=0, rx=0, ry=0, nombre='caja'):
    """caja de w×d×h con la base en z"""
    a, b = w / 2, d / 2; vs = [(-a, -b, 0), (a, -b, 0), (a, b, 0), (-a, b, 0), (-a, -b, h), (a, -b, h), (a, b, h), (-a, b, h)]
    fs = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    return pon(malla(vs, fs), mat, nombre, bev, seg, m=Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(r), 4, 'Z') @ Matrix.Rotation(math.radians(rx), 4, 'X') @ Matrix.Rotation(math.radians(ry), 4, 'Y'))
def torno(mat, perfil, x=0, y=0, z=0, n=48, sub=0, bev=0, nombre='torno', ang=40):
    """superficie de revolución: perfil = [(radio, altura)…]"""
    vs, fs = [], []; k = len(perfil)
    for i in range(n):
        a = 2 * math.pi * i / n
        for r, h in perfil: vs.append((r * math.cos(a), r * math.sin(a), h))
    for i in range(n):
        j = (i + 1) % n
        for q in range(k - 1): fs.append((i * k + q, j * k + q, j * k + q + 1, i * k + q + 1))
    me = malla(vs, fs); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary], sides=0) if perfil[0][0] > 0 and perfil[0] != perfil[-1] and nombre != 'abierto' else None
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    return pon(me, mat, nombre, bev, 3, sub=sub, m=Matrix.Translation((x, y, z)), ang=ang)
def cil(mat, x, y, z, r, h, n=40, bev=.02, r2=None, **k): return torno(mat, [(r, 0), (r if r2 is None else r2, h)], x, y, z, n, bev=bev, nombre='cil')
def bola(mat, x, y, z, r, ex=(1, 1, 1), n=32, rot=None):
    me = bpy.data.meshes.new('bola'); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=n, v_segments=n // 2, radius=r); bmesh.ops.scale(bm, vec=ex, verts=bm.verts); bm.to_mesh(me); bm.free()
    m = Matrix.Translation((x, y, z));  m = m @ rot if rot else m
    return pon(me, mat, 'bola', ang=80, m=m)
def dona(mat, x, y, z, R1, r, n=48, k=12, rot=None):
    vs = [((R1 + r * math.cos(2 * math.pi * j / k)) * math.cos(2 * math.pi * i / n), (R1 + r * math.cos(2 * math.pi * j / k)) * math.sin(2 * math.pi * i / n), r * math.sin(2 * math.pi * j / k)) for i in range(n) for j in range(k)]
    fs = [(i * k + j, (i + 1) % n * k + j, (i + 1) % n * k + (j + 1) % k, i * k + (j + 1) % k) for i in range(n) for j in range(k)]
    m = Matrix.Translation((x, y, z)); return pon(malla(vs, fs), mat, 'dona', ang=80, m=m @ rot if rot else m)
def tubo(mat, pts, r=.03, k=10, cerrado=False, liso=True):
    cu = bpy.data.curves.new('t', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = max(1, k // 4); cu.resolution_u = 8; cu.use_fill_caps = True
    sp = cu.splines.new('NURBS' if liso and len(pts) > 2 else 'POLY'); sp.points.add(len(pts) - 1)
    for p, q in zip(sp.points, pts): p.co = (*q, 1)
    if sp.type == 'NURBS': sp.order_u = min(4, len(pts)); sp.use_endpoint_u = True
    sp.use_cyclic_u = cerrado; o = bpy.data.objects.new('tubo', cu); bpy.context.scene.collection.objects.link(o); o.matrix_world = ST['M'].copy(); cu.materials.append(mat)
    if ST['g']: GR[ST['g']].append(o)
    return o
def viga(mat, a, b, w, d, bev=.05):
    """viga recta de a hasta b"""
    a, b = Vector(a), Vector(b); v = b - a; L = v.length; q = v.to_track_quat('X', 'Z').to_matrix().to_4x4(); vs = [(x, y, z) for x in (0, L) for y in (-w / 2, w / 2) for z in (-d / 2, d / 2)]
    fs = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    return pon(malla(vs, fs), mat, 'viga', bev, 3, m=Matrix.Translation(a) @ q)
def arco(mat, r0, r1, a0, a1, z0, z1, bev=.1, n=18, sub=0, onda=0):
    """caja curva (cojín de sillón) entre dos radios y dos ángulos"""
    vs, fs = [], []
    for i in range(n + 1):
        a = math.radians(a0 + (a1 - a0) * i / n); c, s = math.cos(a), math.sin(a)
        vs += [(r0 * c, r0 * s, z0), (r1 * c, r1 * s, z0), (r1 * c, r1 * s, z1), (r0 * c, r0 * s, z1)]
    for i in range(n):
        p, q = i * 4, i * 4 + 4
        for j in range(4): fs.append((p + j, p + (j + 1) % 4, q + (j + 1) % 4, q + j))
    fs += [(3, 2, 1, 0), (n * 4, n * 4 + 1, n * 4 + 2, n * 4 + 3)]; me = malla(vs, fs); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    return pon(me, mat, 'arco', bev, 6, ang=50)
def cojin(mat, x, y, z, w, h, g, r=0, rx=0, ry=0):
    """cojín inflado, parado sobre su orilla"""
    n = 22; vs, fs, uv = [], [], []
    for s in (1, -1):
        for i in range(n + 1):
            for j in range(n + 1):
                u, v = i / n * 2 - 1, j / n * 2 - 1; e = max(0, (1 - abs(u) ** 2.6) * (1 - abs(v) ** 2.6)) ** .42; k = 1 - .09 * (1 - abs(u * v)) * max(abs(u), abs(v)) ** 3
                vs.append((u * w / 2 * k, s * e * g / 2, v * h / 2 * k)); uv.append((i / n, j / n))
    N = (n + 1) ** 2
    for s in (0, 1):
        for i in range(n):
            for j in range(n): a = s * N + i * (n + 1) + j; f = (a, a + n + 1, a + n + 2, a + 1); fs.append(f if s else f[::-1])
    me = malla(vs, fs, uv); return pon(me, mat, 'cojin', m=Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(r), 4, 'Z') @ Matrix.Rotation(math.radians(rx), 4, 'X') @ Matrix.Rotation(math.radians(ry), 4, 'Y'), ang=100)
def plano(mat, w, h, m=None, x=0, y=0, z=0, parado=True, bev=0):
    vs = [(-w / 2, 0, 0), (w / 2, 0, 0), (w / 2, 0, h), (-w / 2, 0, h)] if parado else [(-w / 2, -h / 2, 0), (w / 2, -h / 2, 0), (w / 2, h / 2, 0), (-w / 2, h / 2, 0)]
    return pon(malla(vs, [(0, 1, 2, 3)], [(0, 0), (1, 0), (1, 1), (0, 1)]), mat, 'plano', m=m or Matrix.Translation((x, y, z)), suave=False)

# ───────── plantas ─────────
def hojas_mat():
    o = []
    for i, (a, b) in enumerate([('#2f7d3a', '#8fd14f'), ('#1f6a43', '#5cc26a'), ('#3d8b2e', '#b7e05a')]):
        n = f'hoja{i}'
        if n not in MAT:
            m = base(n, rug=.34, coat=.35, sss=.12); nt = m.node_tree; p = nt.nodes['Principled BSDF']; at = nodo(nt, 'ShaderNodeVertexColor', layer_name='v'); r = nodo(nt, 'ShaderNodeValToRGB'); r.color_ramp.elements[0].color = (*hexc(a), 1); r.color_ramp.elements[1].color = (*hexc(b), 1)
            nt.links.new(at.outputs[0], r.inputs[0]); nt.links.new(r.outputs[0], p.inputs['Base Color'])
        o.append(MAT[n])
    return o
def hoja(vs, fs, vc, org, dire, largo, ancho, caida, forma='palma', rol=0, tono=None):
    """agrega una hoja arqueada con nervio a la malla"""
    d = Vector(dire).normalized(); lado = d.cross(Vector((0, 0, 1))); lado = lado.normalized() if lado.length > .05 else Vector((1, 0, 0)); lado = (Matrix.Rotation(rol, 3, d) @ lado); p = Vector(org); n = 9; b = len(vs); t0 = R.uniform(.05, .5) if tono is None else tono
    for i in range(n + 1):
        t = i / n; an = ancho * ({'palma': math.sin(math.pi * min(1, t * .93 + .07)) ** .75, 'ancha': math.sin(math.pi * (t * .9 + .08)) ** .6 * (1.25 - .5 * t), 'corazon': (1 - t) ** .6 * min(1, t * 6 + .25) * 1.15}[forma])
        nor = lado.cross(d).normalized()
        for k in (-1, -.5, 0, .5, 1): vs.append(tuple(p + lado * an * k / 2 + nor * abs(k) * an * .2)); vc.append(min(1, t0 + .32 * t + (.28 if k == 0 else 0)))
        d = (d + Vector((0, 0, -caida / n))).normalized(); p = p + d * largo / n; lado = (lado - d * lado.dot(d)).normalized()
    for i in range(n):
        for k in range(4): a = b + i * 5 + k; fs.append((a, a + 1, a + 6, a + 5))
def arma_hojas(vs, fs, vc, mat):
    me = malla(vs, fs); a = me.color_attributes.new('v', 'FLOAT_COLOR', 'POINT')
    for i, v in enumerate(vc): a.data[i].color = (v, v, v, 1)
    o = pon(me, mat, 'hojas', ang=75); s = o.modifiers.new('g', 'SOLIDIFY'); s.thickness = .008; return o
def planta(x, y, z, alto=1.2, n=16, tipo='palma', k=0, ancho=.17):
    vs, fs, vc = [], [], []
    for i in range(n):
        a = i * 2.39996 + R.uniform(-.2, .2); t = (i + .5) / n; el = math.radians(86 - 58 * t + R.uniform(-6, 6)); d = (math.cos(a) * math.cos(el), math.sin(a) * math.cos(el), math.sin(el)); L = alto * R.uniform(.78, 1.08) * (1 - .18 * t)
        if tipo == 'palma': hoja(vs, fs, vc, (x + d[0] * .04, y + d[1] * .04, z), d, L, ancho * R.uniform(.8, 1.15), 1.5 + t, 'palma')
        else:
            q = Vector((x, y, z)); h = L * R.uniform(.45, .72); p = q + Vector(d) * h
            tubo(MAT.get('tallo') or base('tallo', hexc('#4f8a35'), .5), [tuple(q), tuple(q + Vector((0, 0, h * .45)) + Vector(d) * h * .25), tuple(p)], .012, 4); hoja(vs, fs, vc, tuple(p), (d[0] * 1.3, d[1] * 1.3, .25), L * .55, ancho * 2.3 * R.uniform(.85, 1.15), 1.5, 'ancha')
    return arma_hojas(vs, fs, vc, hojas_mat()[k])
def maceta(mat, x, y, z, r=.3, h=.5, tipo='cono'):
    p = {'cono': [(r * .72, 0), (r * .98, h * .84), (r * 1.06, h * .86), (r * 1.06, h), (r * .93, h), (r * .9, h * .84), (0, h * .84)], 'bola': [(r * .6, 0), (r * 1.02, h * .3), (r * 1.08, h * .6), (r * .86, h), (r * .76, h), (r * .8, h * .82), (0, h * .82)]}[tipo]
    torno(mat, p, x, y, z, 40, bev=.012); cil(base('tierra', hexc('#3a2418'), .95), x, y, z + h * .8, r * .84, .03, bev=0)
def enreda(x, y, z, n=7, largo=1.6, ab=.6, k=2, dy=0, r=.14, frente=(0, -1)):
    """enredadera que cuelga de una repisa"""
    vs, fs, vc = [], [], []; tm = MAT.get('tallo') or base('tallo', hexc('#4f8a35'), .5)
    for i in range(n):
        u = (i + .5) / n * 2 - 1; L = largo * R.uniform(.45, 1); lx = -frente[1]; ly = frente[0]; px, py = x + u * ab * lx + R.uniform(-.06, .06), y + u * ab * ly; pts = [(px, py, z)]; fx, fy = frente
        for j in range(1, 9):
            t = j / 8; pts.append((px + fx * (.18 * min(1, t * 4)) + math.sin(t * 5 + i) * .07 * lx, py + fy * (.18 * min(1, t * 4)) + math.sin(t * 5 + i) * .07 * ly, z + .1 * math.sin(min(1, t * 4) * math.pi) - L * max(0, t - .12)))
        tubo(tm, pts, .011, 4)
        m = int(L * 15)
        for q in range(m):
            t = (q + R.random()) / m * 7.99; a = int(t); p = Vector(pts[a]).lerp(Vector(pts[a + 1]), t - a); an = R.uniform(0, 6.28); hoja(vs, fs, vc, tuple(p), (math.cos(an) * .8 + fx * .7, math.sin(an) * .8 + fy * .7, R.uniform(-.5, .25)), r * R.uniform(1, 1.6), r * R.uniform(.85, 1.15), 1.3, 'corazon')
    return arma_hojas(vs, fs, vc, hojas_mat()[k])

# ───────── libros ─────────
CL = ['#b8433a', '#d9822b', '#2f6f8f', '#3a8a6e', '#e3c887', '#6b4aa0', '#c95f7b', '#27486b', '#7a3b2a', '#4f9bb5', '#eadfca', '#a9b64a']
def lomo(i): return base(f'libro{i}', hexc(CL[i]), .48, coat=.2)
def libros(x0, x1, y, z, hmax=.5, prof=.3, lleno=.92):
    """fila de libros parados mirando a -y"""
    x = x0; hoja_ = base('papel', hexc('#efe6d2'), .8); oro = base('oro', hexc('#e7b65c'), .3, 1)
    while x < x1 - .05:
        if R.random() > lleno: x += R.uniform(.05, .2); continue
        w = R.uniform(.05, .115); h = hmax * R.uniform(.72, .98); d = prof * R.uniform(.82, 1); i = R.randrange(len(CL)); incl = R.uniform(8, 15) if R.random() < .06 else 0
        if x + w > x1: break
        caja(lomo(i), x + w / 2, y - .0 - (prof - d) / 2 + .0, z, w, d, h, .012, 2, ry=incl);
        if R.random() < .6:
            for q in (.16, .78): caja(oro, x + w / 2, y - (prof - d) / 2 - d / 2 - .002, z + h * q, w * .9, .008, .016, 0, ry=incl)
        x += w + .006 + (.05 if incl else 0)
def pila(x, y, z, n=3, w=.5, d=.36):
    for q in range(n):
        h = R.uniform(.06, .1); i = R.randrange(len(CL)); r = R.uniform(-14, 14); k = 1 - q * .06; caja(base('papel', hexc('#efe6d2'), .8), x, y, z + .012, w * k * .96, d * k * .94, h - .024, 0, r=r)
        for zz in (0, h - .014): caja(lomo(i), x, y, z + zz, w * k, d * k, .014, .005, 2, r=r)
        with en(x, y, z, r): caja(lomo(i), -w * k / 2, 0, 0, .016, d * k, h, .005, 2)
        z += h
    return z
def taza(x, y, z, col='#f3ead9', r=.085, k=1):
    c = base('taza' + col, hexc(col), .2, coat=.6); torno(c, [(0, 0), (r * .8, 0), (r, r * .4), (r, r * 2), (r * .9, r * 2), (r * .88, r * .5), (0, r * .4)], x, y, z, 32); cil(base('cafe', hexc('#3a1d0e'), .15), x, y, z + r * 1.65, r * .88, .004, bev=0)
    dona(c, x + r * 1.2, y, z + r * 1.05, r * .52, r * .15, 24, 8, Matrix.Rotation(math.pi / 2, 4, 'X'))

# ───────── pinos nevados ─────────
_P = []
def pino_malla(seed):
    """capas de ramas caídas, con puntas irregulares y nieve encima"""
    q = random.Random(seed); vs, fs = [], []; H = 5.4; capas = 17
    for c in range(capas):
        t = c / capas; z = .5 + t * H * .95; r = 1.45 * (1 - t) ** .9 + .07; n = 15 + int(9 * (1 - t)); o = q.random() * 6; m = n * 4; an = 4; b = len(vs); alto = .62 * (1 - t * .55)
        punta = [q.uniform(.82, 1.14) for _ in range(n)]
        for k in range(an + 1):
            u = k / an
            for i in range(m):
                f = i / 4 % 1; d = abs(f - .5) * 2; pr = punta[i // 4]; ra = r * u ** .85 * (1 + (pr - 1) * u - .30 * u * u * (1 - d if False else d)); a = o + 2 * math.pi * i / m; zz = z + alto * (1 - u) - .24 * u ** 3 * (1 - t * .5) + (.1 * (1 - d) - .05) * u; vs.append((max(.01, ra) * math.cos(a), max(.01, ra) * math.sin(a), zz))
        for k in range(an):
            for i in range(m): p, s = b + k * m + i, b + k * m + (i + 1) % m; fs.append((p, p + m, s + m, s))
    me = malla(vs, fs, nombre='pino'); me.shade_smooth(); return me
def pino(x, y, z, k=1, mat=None):
    global _P
    if not _P:
        _P = [pino_malla(s) for s in range(5)]
        for m in _P: m.materials.append(mat)
    o = bpy.data.objects.new('pino', R.choice(_P)); bpy.context.scene.collection.objects.link(o); o.matrix_world = Matrix.Translation((x, y, z)) @ Matrix.Rotation(R.random() * 6.28, 4, 'Z') @ Matrix.Diagonal((k * R.uniform(.85, 1.1), k * R.uniform(.85, 1.1), k, 1)); return o
def luz(tipo, x, y, z, pot, col, tam=.1, mira=None, ang=None, sombra=True, nombre='luz'):
    l = bpy.data.lights.new(nombre, tipo); l.energy = pot; l.color = col; o = bpy.data.objects.new(nombre, l); bpy.context.scene.collection.objects.link(o); o.matrix_world = ST['M'] @ Matrix.Translation((x, y, z))
    if tipo in ('POINT', 'SPOT'): l.shadow_soft_size = tam
    if tipo == 'AREA': l.shape = 'RECTANGLE' if isinstance(tam, tuple) else 'DISK'; l.size = tam[0] if isinstance(tam, tuple) else tam; l.size_y = tam[1] if isinstance(tam, tuple) else tam
    if tipo == 'SPOT' and ang: l.spot_size = math.radians(ang); l.spot_blend = .7
    if mira: o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = (Vector(mira) - o.matrix_world.translation).to_track_quat('-Z', 'Y')
    o.visible_camera = False; return o
