"""Editor Pro: genera las texturas y medidas de letra de server/pro/recursos/ (se corre a mano solo si cambian).
   Uso: python3 scripts/pro_recursos.py <carpeta con @fontsource>   ·   necesita numpy, opencv y fonttools con brotli."""
import sys, os, json, shutil, numpy as np, cv2
from fontTools.ttLib import TTFont
OUT = os.path.join(os.path.dirname(__file__), '..', 'server', 'pro', 'recursos'); SRC = sys.argv[1]
os.makedirs(OUT, exist_ok=True)
FW, FH, N = 216, 384, 20  # cada máscara: 20 cuadros apilados
def noise(h, w, cell, rng, oct=4, sx=1.0, sy=1.0):
    o = np.zeros((h, w), np.float32); amp = 1; tot = 0
    for k in range(oct):
        c = max(2, cell / 2 ** k); g = rng.random((int(h / (c * sy)) + 3, int(w / (c * sx)) + 3)).astype(np.float32)
        o += amp * cv2.resize(g, (w, h), interpolation=cv2.INTER_CUBIC); tot += amp; amp *= .55
    return o / tot
def norm(a): return (a - a.min()) / (a.max() - a.min())
yy, xx = np.mgrid[0:FH, 0:FW].astype(np.float32)
def sprite(name, T, soft):
    T = norm(T); rows = []
    for i in range(N):
        p = i / (N - 1) * (1 + 2 * soft) - soft; a = np.clip((p - T) / soft * .5 + .5, 0, 1); a = a * a * (3 - 2 * a)
        if i == 0: a[:] = 0
        if i == N - 1: a[:] = 1
        rows.append(a)
    A = (np.vstack(rows) * 255).astype(np.uint8); im = np.zeros(A.shape + (4,), np.uint8); im[..., 3] = A
    cv2.imwrite(os.path.join(OUT, name + '.webp'), im, [cv2.IMWRITE_WEBP_QUALITY, 80])
for k, seed in (('tinta1', 3), ('tinta2', 11)):  # la tinta se extiende desde varias gotas
    r = np.random.default_rng(seed); n = noise(FH, FW, 70, r, 5); fine = noise(FH, FW, 14, r, 3); T = np.full((FH, FW), 9e9, np.float32)
    for i in range(6): cx, cy, t0 = r.uniform(.15, .85) * FW, r.uniform(.12, .88) * FH, 0 if i == 0 else r.uniform(20, 90); T = np.minimum(T, np.hypot(xx - cx, yy - cy) + t0)
    for i in range(46): cx, cy, rad = r.uniform(0, FW), r.uniform(0, FH), r.uniform(1.5, 7); d = np.hypot(xx - cx, yy - cy); T = np.where(d < rad, np.minimum(T, T[int(cy) % FH, int(cx) % FW] - r.uniform(12, 45)), T)
    sprite(k, T + (n - .5) * 150 + (fine - .5) * 34, .035)
r = np.random.default_rng(5); T = np.zeros((FH, FW), np.float32); B = 5; br = noise(FH, FW, 26, r, 4, 7, .22); wob = (noise(FH, FW, 60, r, 3) - .5) * 26  # brochazos
band = np.clip(((yy + wob + (xx - FW / 2) * .16) / FH * B).astype(int), 0, B - 1); X = xx / FW
T = band * .62 + np.where(band % 2 == 0, X, 1 - X) + (br - .5) * .75; sprite('brocha', T, .02)
r = np.random.default_rng(8); sprite('humo', noise(FH, FW, 110, r, 5) * 1.5 + (1 - yy / FH) * .55, .16)
r = np.random.default_rng(2); g = r.random((16, 9)).astype(np.float32); gy, gx = np.mgrid[0:16, 0:9]; g += np.hypot((gx - 4) / 4, (gy - 7.5) / 8) * .9; sprite('mosaico', cv2.resize(g, (FW, FH), interpolation=cv2.INTER_NEAREST), .03)
n_ = 7; tira = np.floor((xx + (yy - FH / 2) * .1) / FW * n_).clip(0, n_ - 1); den = ((xx + (yy - FH / 2) * .1) / FW * n_) % 1; sprite('persiana', tira * .11 + den * .55, .012)  # persianas inclinadas
# brochazo que va detrás de una palabra
r = np.random.default_rng(21); h, w = 220, 1000; y, x = np.mgrid[0:h, 0:w].astype(np.float32); e = noise(h, w, 40, r, 4, 9, .25); top = 22 + 20 * noise(1, w, 160, r, 3)[0]; bot = h - 24 - 22 * noise(1, w, 130, r, 3)[0]
a = np.clip((y - top) / 5, 0, 1) * np.clip((bot - y) / 5, 0, 1); L = 30 + 70 * e[:, :1]; R_ = w - 40 - 190 * noise(h, w, 18, r, 3, 3, .3)[:, :1]; a *= np.clip((x - L) / 14, 0, 1) * np.clip((R_ - x) / 26, 0, 1); dry = np.clip((x / w - .45) * 1.7, 0, 1); a *= 1 - dry * (e > .56) * .85
im = np.zeros((h, w, 4), np.uint8); im[..., 3] = (cv2.GaussianBlur(a, (0, 0), .9) * 255).astype(np.uint8); cv2.imwrite(os.path.join(OUT, 'pincel.webp'), im, [cv2.IMWRITE_WEBP_QUALITY, 88])
r = np.random.default_rng(1); g = r.normal(0, 1, (300, 300)); im = np.zeros((300, 300, 4), np.uint8); im[..., :3] = (g > 0)[..., None] * 255; im[..., 3] = np.clip(np.abs(g) * 60, 0, 255); cv2.imwrite(os.path.join(OUT, 'grano.png'), im)
# letras: archivo + ancho de cada letra (para acomodar títulos sin abrir un navegador)
F = {'anton': ('anton', 'anton-latin-400-normal', 'Anton', 400), 'bebas': ('bebas-neue', 'bebas-neue-latin-400-normal', 'Bebas Neue', 400), 'mont': ('montserrat', 'montserrat-latin-900-normal', 'Montserrat', 900), 'mont8': ('montserrat', 'montserrat-latin-800-normal', 'Montserrat', 800), 'montl': ('montserrat', 'montserrat-latin-600-normal', 'Montserrat', 600), 'oswald': ('oswald', 'oswald-latin-700-normal', 'Oswald', 700), 'serif': ('cinzel', 'cinzel-latin-700-normal', 'Cinzel', 700), 'marker': ('permanent-marker', 'permanent-marker-latin-400-normal', 'Permanent Marker', 400)}
M = {}
for k, (d, f, fam, wt) in F.items():
    p = os.path.join(SRC, d, 'files', f + '.woff2'); shutil.copy(p, os.path.join(OUT, k + '.woff2')); t = TTFont(p); cm, hm, u = t.getBestCmap(), t['hmtx'], t['head'].unitsPerEm
    M[k] = {'fam': fam, 'peso': wt, 'm': {chr(c): round(hm[g][0] / u, 3) for c, g in cm.items() if 32 <= c < 384 or c in (8211, 8212, 8220, 8221, 8230)}}
json.dump(M, open(os.path.join(OUT, 'letras.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
import glob
from fontTools import subset
for p in glob.glob(os.path.join(SRC, 'noto-serif-jp', 'files', '*-900-normal.woff2')):  # solo el sello 彫
    if 0x5F6B in TTFont(p).getBestCmap():
        o = subset.Options(); o.flavor = 'woff2'; f = subset.load_font(p, o); s = subset.Subsetter(o); s.populate(unicodes=[0x5F6B]); s.subset(f); subset.save_font(f, os.path.join(OUT, 'sello.woff2'), o); break
