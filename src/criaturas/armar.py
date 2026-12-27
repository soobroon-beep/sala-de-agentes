"""Arma las criaturas desde el dibujo original de Víctor: recorta, separa ojos y boca, calcula el volumen y guarda criaturas/<id>.webp + src/criaturas/mallas.json + icons/nova/.
Uso: python3 src/criaturas/armar.py [id,id…] y luego build.mjs. En arte/ está el dibujo original, el mismo ampliado x4 (Real-ESRGAN) y el recorte de cada una. Necesita: opencv-python, numpy, pillow."""
import sys, os, json, base64
import cv2, numpy as np
from PIL import Image
AQUI = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.dirname(os.path.dirname(AQUI)); sys.path.insert(0, AQUI)
from piezas import C
W = AQUI + '/arte'; SOLO = sys.argv[1].split(',') if len(sys.argv) > 1 else list(C)
Z = 4; LADO = 640; TIRA = 128; CEL = LADO / 6; N = 48; LLENA = .87
FULL = cv2.imread(W + '/ampliado.webp').astype(np.float32)
sm = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def poli(p, sh, z=Z, bl=0):
    m = np.zeros(sh, np.float32); cv2.fillPoly(m, [np.round(np.array(p, np.float32) * z).astype(np.int32)], 1.); return cv2.GaussianBlur(m, (0, 0), bl * z) if bl else m
def elip(e, xx, yy): return ((xx - e[0]) / e[2]) ** 2 + ((yy - e[1]) / e[3]) ** 2
def fondo(I, lejos):
    """el fondo del dibujo es azul noche casi liso: se ajusta una superficie suave con lo que no es criatura"""
    h, w = I.shape[:2]; s = 8; ys, xs = np.mgrid[0:h:s, 0:w:s]; ok = lejos[::s, ::s]; x = xs[ok] / w; y = ys[ok] / h; A = np.stack([np.ones_like(x), x, y, x * x, y * y, x * y], 1); v = I[::s, ::s][ok]
    if len(x) < 60: return np.full_like(I, (38, 20, 13))
    c, *_ = np.linalg.lstsq(A, v, rcond=None); yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); xx /= w; yy /= h
    return np.clip(np.stack([c[0, i] + c[1, i] * xx + c[2, i] * yy + c[3, i] * xx * xx + c[4, i] * yy * yy + c[5, i] * xx * yy for i in range(3)], -1), (24, 12, 6), (50, 30, 22)).astype(np.float32)
def despega(I, B, osc=False):
    """color + transparencia de lo que está encima de B (exacto al volver a ponerlo encima)"""
    a = ((I - B) / np.maximum(255 - B, 1)).max(-1)
    if osc: a = np.maximum(a, ((B - I) / np.maximum(B, 1)).max(-1))
    a = np.clip(a, 0, 1); return I - B * (1 - a[..., None]), a
def hecha(k):
    q = C[k]; x0, y0, x1, y1 = [v * Z for v in q['celda']]; I = FULL[y0:y1, x0:x1].copy(); h, w = I.shape[:2]; m = cv2.imread(f'{W}/{k}.webp', 0).astype(np.float32) / 255
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); X, Y = xx / Z, yy / Z
    m = sm(m, .12, .8)
    for e in q['lleno']: m = np.maximum(m, sm(-elip(e, X, Y), -1.02, -.97))
    if 'capsula' in q:
        a, b, c, d = q['capsula']; r = (c - a) / 2; cy = np.clip(Y, b + r, d - r); m = np.maximum(m, sm(-np.hypot(X - (a + c) / 2, Y - cy), -r - .4, -r + .4))
    cerca = cv2.dilate((m > .4).astype(np.uint8), np.ones((3, 3)), iterations=1); dist = cv2.distanceTransform(1 - cerca, cv2.DIST_L2, 5) / Z; ym = np.where(m.max(1) > .5)[0].max() / Z; piso = q.get('piso', ym)
    B = fondo(I, (dist > 26) & (Y < piso - 16)); D = cv2.GaussianBlur(np.abs(I - B), (0, 0), 1.5).max(-1)
    for r in q.get('relleno', []): # partes oscuras: se reconocen por su diferencia con el fondo y se rellenan
        z = (cv2.GaussianBlur(I[..., 1] - B[..., 1], (0, 0), 1.5) * poli(r, (h, w)) > q.get('umbral', 9)).astype(np.uint8); z = cv2.morphologyEx(z, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13))); n, lab, st, _ = cv2.connectedComponentsWithStats(z); z = np.isin(lab, [i for i in range(1, n) if st[i, 4] > 900]).astype(np.float32); z = cv2.erode(z, np.ones((3, 3))); m = np.maximum(m, cv2.GaussianBlur(z, (0, 0), 1.2) * (dist < 9))
    if q.get('hueco'): # entre el aro y el cuerpo se ve el fondo: ahí va transparente
        den = np.zeros((h, w), np.float32)
        for e in q['cuerpo']: den = np.maximum(den, sm(-elip(e, X, Y), -1.06, -.98))
        m = m * np.maximum(den, sm(D, 7, 18))
    # brillo y piezas sueltas de alrededor, sin la luz ni la sombra del piso
    P, a = despega(np.maximum(I, B), B); quita = sm(a, .015, .07); a *= quita; P *= quita[..., None]; bajo = (1 - sm(Y, piso - 7, piso + 3)) if not q.get('suelo') else (1 - sm(Y, piso - 34, piso - 14)); suelta = np.zeros((h, w), np.float32)
    for r in q.get('flota', []): suelta = np.maximum(suelta, poli(r, (h, w), bl=1))
    luz = np.zeros((h, w), np.float32)
    for r in q.get('luz', []): luz = np.maximum(luz, poli(r, (h, w), bl=2))
    if not q.get('suelo'): bajo *= 1 - sm(Y, piso - 40, piso - 18) * sm(dist, 3, 13)
    fino = np.where(Y > piso - 30, sm(a, .16, .34), 1.); f = np.maximum(np.maximum(bajo, luz * sm(a, .10, .30)), suelta * fino); g = np.maximum(f, sm(-dist, -1.6, -.4) * .9); borde = np.minimum.reduce([X, Y, (w / Z) - X, (h / Z) - Y]); g = g * sm(borde, 0, 9); P *= g[..., None]; a *= g
    # ojos y boca aparte, para que se muevan
    S = []; base = I.copy()
    pts = [('ojo', o) for o in q['ojos']] + ([('boca', q['boca'] + (6, 'b'))] if 'boca' in q else [])
    for t, o in pts:
        cx, cy = o[0], o[1]; rx, ry = (o[2], o[3]) if t == 'ojo' else (o[2] + 2.5, 5.5); g2 = 1.0 if o[4] == 'n' else 3.2; mk = (((X - cx) / (rx + g2)) ** 2 + ((Y - cy) / (ry + g2)) ** 2 < 1).astype(np.uint8)
        yy0, yy1, xx0, xx1 = [int(v * Z) for v in (cy - ry - 9, cy + ry + 9, cx - rx - 9, cx + rx + 9)]; yy0, xx0 = max(0, yy0), max(0, xx0); T = base[yy0:yy1, xx0:xx1]; M = mk[yy0:yy1, xx0:xx1]; e = .25; t8 = cv2.resize(T, None, fx=e, fy=e, interpolation=cv2.INTER_AREA).clip(0, 255).astype(np.uint8); m8 = (cv2.resize(M.astype(np.float32), (t8.shape[1], t8.shape[0]), interpolation=cv2.INTER_AREA) > .02).astype(np.uint8)
        r = cv2.resize(cv2.GaussianBlur(cv2.inpaint(t8, m8, 4, cv2.INPAINT_TELEA), (0, 0), 1.3).astype(np.float32), (T.shape[1], T.shape[0]), interpolation=cv2.INTER_CUBIC); s = cv2.GaussianBlur(M.astype(np.float32), (0, 0), 2.4)[..., None]; s = np.clip(s * 1.9 - .45, 0, 1); base[yy0:yy1, xx0:xx1] = T * (1 - s) + r * s
    for t, o in pts:
        cx, cy = o[0], o[1]; osc = o[4] == 'n' or (k == 'brote' and t == 'boca'); L = (max(o[2], o[3]) if t == 'ojo' else o[2] + 1) + 6; n = int(L * 2 * Z); M2 = np.float32([[1, 0, n / 2 - cx * Z], [0, 1, n / 2 - cy * Z]]); q1 = cv2.warpAffine(I, M2, (n, n), borderMode=cv2.BORDER_REPLICATE); q0 = cv2.warpAffine(base, M2, (n, n), borderMode=cv2.BORDER_REPLICATE)
        p, al = despega(q1 if osc else np.maximum(q1, q0), q0, osc); lx, ly = np.meshgrid((np.arange(n) + .5) / Z - n / Z / 2, (np.arange(n) + .5) / Z - n / Z / 2); rx, ry = (o[2], o[3]) if t == 'ojo' else (o[2] + 2.5, 5.5); v = sm(-np.hypot(lx / (rx + 4.4), ly / (ry + 4.4)), -1, -.72); p *= v[..., None]; al = al * v
        S.append(dict(t=t, x=cx, y=cy, L=L, tipo=o[4], rx=o[2], ry=o[3] if t == 'ojo' else 3, p=p, a=al, osc=osc))
    def pinta(L, forma, col, osc): # ojo o boca con la misma luz del original
        n = int(L * 2 * Z); lx, ly = np.meshgrid((np.arange(n) + .5) / Z - L, (np.arange(n) + .5) / Z - L); d = forma(lx, ly); c = sm(-d, -.45, .45)
        if osc: return np.array(col, np.float32) * c[..., None], c
        halo = np.exp(-np.maximum(d, 0) / 1.7) * .42 * (1 - c) * sm(-np.hypot(lx, ly), -L, -L * .72); luz = np.clip(np.array(col, np.float32) + sm(-d, .3, 3)[..., None] * 24, 0, 255); return luz * c[..., None] + np.array(col, np.float32) * halo[..., None], np.clip(c + halo * .8, 0, 1)
    def arco(rx, ry, g):
        def f(x, y): y = y - ry * .42; r = np.hypot(x / rx, y / (ry * 1.25)); d = np.abs(r - 1) * min(rx, ry * 1.25) - g; e = np.minimum(np.hypot(x - rx, y), np.hypot(x + rx, y)) - g; return np.where(y < 0, d, e)
        return f
    def ovalo(rx, ry): return lambda x, y: (np.hypot(x / rx, y / ry) - 1) * min(rx, ry)
    def abierta(rx): return lambda x, y: np.maximum((np.hypot(x / rx, (y + 1.6) / (rx * .95)) - 1) * rx, -(y + 1.8))
    def color(s):
        if s['osc']: return np.array((40, 62, 12), np.float32)
        z = s['a'] > .8 * s['a'].max(); return np.median((s['p'] / np.maximum(s['a'], .01)[..., None])[z], 0)
    caras = []; ojos = [s for s in S if s['t'] == 'ojo']; boca = [s for s in S if s['t'] == 'boca']
    for s in ojos:
        c = color(s); L = s['L']
        if s['tipo'] == 'a': otro = pinta(L, ovalo(s['rx'] * .72, s['rx'] * 1.02), c, s['osc']); caras.append((s, 'abierto', otro)); caras.append((s, 'feliz', (s['p'], s['a'])))
        else: r = min(s['rx'] * 1.02, 9); otro = pinta(L, arco(r, r * .72, max(1.05, r * .19)), c, s['osc']); caras.append((s, 'abierto', (s['p'], s['a']))); caras.append((s, 'feliz', otro))
    for s in boca: caras.append((s, 'boca', (s['p'], s['a']))); caras.append((s, 'habla', pinta(s['L'], abierta(min(4.6, s['rx'] * .62)), color(s), s['osc'])))
    # se juntan cuerpo y brillo, y se centra en un cuadro
    A = np.clip(m + a * (1 - m), 0, 1); RGB = base * m[..., None] + P * (1 - m[..., None]); v = A > .3; ys = np.where(v.any(1))[0]; xs = np.where(v.any(0))[0]; bx0, bx1, by0, by1 = xs[0], xs[-1], ys[0], ys[-1]; esc = LLENA * LADO / max(bx1 - bx0, by1 - by0); cx, cy = (bx0 + bx1) / 2, (by0 + by1) / 2; M2 = np.float32([[esc, 0, LADO / 2 - cx * esc], [0, esc, LADO / 2 - cy * esc]])
    warp = lambda i, n=LADO: cv2.warpAffine(i.astype(np.float32), M2, (n, n), flags=cv2.INTER_AREA if esc < 1 else cv2.INTER_CUBIC, borderValue=0)
    if esc < 1: g3 = .35 / esc; suave = lambda i: cv2.GaussianBlur(i, (0, 0), g3)
    else: suave = lambda i: i
    rgb, al = warp(suave(RGB)), np.clip(warp(suave(A)), 0, 1); t = (np.arange(LADO) + .5) / LADO; bv = np.minimum(t, 1 - t); bv = sm(np.minimum.outer(bv, bv), 0, .03); al *= bv; rgb *= bv[..., None]; u = lambda x, y: ((x * Z * esc + M2[0, 2]) / LADO * 2 - 1, 1 - (y * Z * esc + M2[1, 2]) / LADO * 2); ku = Z * esc / LADO * 2
    hoja = np.zeros((LADO + TIRA, LADO, 4), np.float32); hoja[:LADO, :, :3] = rgb; hoja[:LADO, :, 3] = al * 255; partes = []
    for i, (s, n, (p, a2)) in enumerate(caras):
        tam = int(CEL) - 6; ox, oy = int(i * CEL) + 3, LADO + 12; hoja[oy:oy + tam, ox:ox + tam] = cv2.resize(np.dstack([p, a2 * 255]).astype(np.float32), (tam, tam), interpolation=cv2.INTER_AREA); px, py = u(s['x'], s['y']); partes.append(dict(n=n, x=round(px, 4), y=round(py, 4), r=round(s['L'] * ku, 4), uv=[round(ox / LADO, 5), round(oy / (LADO + TIRA), 5), round(tam / LADO, 5), round(tam / (LADO + TIRA), 5)]))
    guarda(hoja, f'{RAIZ}/criaturas/{k}.webp', 90)
    # retrato fijo: el dibujo completo
    comp = np.clip(m + a * (1 - m), 0, 1); r2 = np.dstack([warp(suave(I * m[..., None] + P * (1 - m[..., None]))) * bv[..., None], np.clip(warp(suave(comp)), 0, 1) * bv * 255]); guarda(cv2.resize(r2, (384, 384), interpolation=cv2.INTER_AREA), f'{RAIZ}/icons/nova/{k}.webp', 90)
    # volumen y huesos en una malla de N×N
    g1 = np.linspace(-1, 1, N); gx, gy = np.meshgrid(g1, -g1); ox = ((gx + 1) / 2 * LADO - M2[0, 2]) / esc / Z; oy = ((1 - gy) / 2 * LADO - M2[1, 2]) / esc / Z; mu = cv2.remap(cv2.GaussianBlur(m, (0, 0), 2), (ox * Z).astype(np.float32), (oy * Z).astype(np.float32), cv2.INTER_LINEAR)
    dt = cv2.distanceTransform((cv2.GaussianBlur(m, (0, 0), 3) > .5).astype(np.uint8), cv2.DIST_L2, 5) / Z; z = np.sqrt(np.clip(np.minimum(dt, 11), 0, None) * 11) * .9; z = cv2.remap(cv2.GaussianBlur(z, (0, 0), 6), (ox * Z).astype(np.float32), (oy * Z).astype(np.float32), cv2.INTER_LINEAR)
    for e in q['cuerpo']: z = np.maximum(z, e[4] * np.sqrt(np.clip(1 - elip(e, ox, oy), 0, 1)))
    z = cv2.GaussianBlur(z.astype(np.float32), (0, 0), .9); canales = [np.clip(z / 64, 0, 1)]
    muestra = lambda mm: cv2.remap(mm.astype(np.float32), (ox * Z).astype(np.float32), (oy * Z).astype(np.float32), cv2.INTER_LINEAR); huesos = []
    for (px, py, pol) in q['br']: d = np.hypot(X - px, Y - py); canales.append(muestra(poli(pol, (h, w), bl=2.2) * sm(d, 1, 16))); huesos.append([round(v, 4) for v in u(px, py)])
    while len(huesos) < 4: huesos.append([0, 0]); canales.append(np.zeros((N, N)))
    fl = np.zeros((N, N)); fase = np.zeros((N, N))
    for i, r in enumerate(q.get('flota', [])): z2 = muestra(poli(r, (h, w), bl=1.6)); fl = np.maximum(fl, z2); fase = np.where(z2 > .02, (i + 1) / 5, fase)
    fu = np.zeros((N, N))
    for (r, fx, fy, rad) in q.get('fuego', []): fu = np.maximum(fu, muestra(poli(r, (h, w), bl=3) * sm(np.hypot(X - fx, Y - fy), rad * .38, rad)))
    canales += [fl, fase, fu]; datos = np.stack([np.clip(c, 0, 1) for c in canales], -1); info = dict(z=round(64 * ku, 4), p=huesos, partes=partes, gira=[[*[round(v, 4) for v in u(g[0], g[1])], round(g[2] * ku, 4), g[3]] for g in q.get('gira', [])], piso=bool(q.get('suelo')), centro=[round(v, 4) for v in u(q['cuerpo'][0][0], q['cuerpo'][0][1])], v=base64.b64encode((datos * 255 + .5).astype(np.uint8).tobytes()).decode())
    return info, hoja
def guarda(pm, f, cal):
    os.makedirs(os.path.dirname(f), exist_ok=True); a = np.clip(pm[..., 3:4], 0, 255); c = np.where(a > .4, pm[..., :3] / np.maximum(a, .4) * 255, 0); Image.fromarray(np.dstack([np.clip(c[..., ::-1], 0, 255), a]).round().astype(np.uint8), 'RGBA').save(f, quality=cal, method=6, alpha_quality=100)
J = AQUI + '/mallas.json'; out = json.load(open(J)) if os.path.exists(J) else {}
for k in SOLO: out[k], _ = hecha(k); print(k, os.path.getsize(f'{RAIZ}/criaturas/{k}.webp') // 1024, 'KB', flush=True)
json.dump(out, open(J, 'w'), separators=(',', ':'))
