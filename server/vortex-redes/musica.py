"""Música y efectos de los videos de VORTEX: todo hecho con código, sin derechos de nadie. Uso: python3 musica.py plan.json salida.wav"""
import json, sys, wave
import numpy as np
P = json.load(open(sys.argv[1])); R = 48000; N = int(P['T'] * R); rng = np.random.default_rng(5); L, D = np.zeros(N), np.zeros(N); k0 = 2 ** (P.get('tono', 0) / 12)
def pon(x, s, pan=0., amp=1.):
    i = int(s * R); n = min(len(x), N - i)
    if i < 0 or n <= 0: return
    L[i:i + n] += x[:n] * amp * (1 - max(0, pan)); D[i:i + n] += x[:n] * amp * (1 + min(0, pan))
def lp(x, f):  # paso bajo sencillo por FFT
    X = np.fft.rfft(x); q = np.fft.rfftfreq(len(x), 1 / R); return np.fft.irfft(X / (1 + (q / f) ** 4), len(x))
def t(d): return np.arange(int(d * R)) / R
def bombo(): x = t(.34); return np.sin(2 * np.pi * (46 * x + 6.5 * (1 - np.exp(-x * 34)))) * np.exp(-x * 11)
def plato(d=.05): x = t(d * 4); y = rng.standard_normal(len(x)); return (y - lp(y, 7000)) * np.exp(-x / d * 1.4)
def palma(): x = t(.2); y = rng.standard_normal(len(x)); y = lp(y, 5200) - lp(y, 900); return y * np.exp(-x * 26)
def nota(f, d, br=2600):
    x = t(d); y = sum(np.sin(2 * np.pi * f * h * (1 + e) * x) / h ** 1.4 for h in (1, 2, 3, 4) for e in (-.0016, .0016)); return lp(y, br) * np.minimum(1, x / .006) * np.exp(-x * 5.2)
def colchon(fs, d):
    x = t(d); y = sum(np.sin(2 * np.pi * f * (1 + e) * x + e * 900) for f in fs for e in (-.002, 0, .002)); return lp(y, 1500) * np.minimum(1, x / .5) * np.minimum(1, (d - x) / .6)
B = 60 / P.get('tempo', 96); AC = [[57, 64, 69, 72, 76], [53, 60, 69, 72, 77], [48, 60, 67, 72, 76], [55, 62, 67, 71, 74]]; hz = lambda m: 440 * 2 ** ((m - 69) / 12) * k0; fin = P['fin']; b = 0
while b * B < P['T'] - .1:
    s = b * B; c = AC[(b // 4) % 4]; cierre = s >= fin - .05
    if b % 4 == 0: pon(colchon([hz(m) for m in c[1:]], 4 * B + .5), s, 0, .028)
    if not cierre:
        if b >= 2: pon(bombo(), s, 0, .62)
        if b % 2 and b >= 4: pon(palma(), s, .1, .3)
        for h in (0, .5): pon(plato(.03 if h == 0 else .05), s + h * B, .3, .05 if b >= 2 else .02)
        x = t(B * .9); pon(np.sin(2 * np.pi * hz(c[0] - 12) * x) * np.minimum(1, x / .01) * np.exp(-x * 3.5), s + (.5 if b % 2 else 0) * B, 0, .26)
        for j in range(4):
            if (b * 4 + j) % 3 != 2 or b < 2: pon(nota(hz(c[1 + (b * 3 + j * 2) % 4] + 12), .5), s + j * B / 4, (-.45, .4, -.2, .5)[j], .036)
    b += 1
def sube(s, d=.7): x = t(d); y = rng.standard_normal(len(x)); pon((lp(y, 6000) - lp(y, 500)) * (x / d) ** 2.6, s - d, 0, .16)
for s, q in P['golpes']:
    if q == 'toque': x = t(.09); pon(np.sin(2 * np.pi * (1500 * x - 3800 * x ** 2)) * np.exp(-x * 60), s, 0, .22)
    if q == 'brillo':
        for i, m in enumerate((81, 84, 88, 93)): pon(nota(hz(m), 1.1, 6000), s + i * .055, (-.4, .4, -.2, .2)[i], .06)
for s, d in P['cambios']:  # cada movimiento de cámara suena: un soplo que va y viene, y un golpe grave al llegar
    if s < fin - 1:
        x = t(d + .25); e = np.sin(np.pi * np.minimum(1, x / (d + .25))) ** 3; y = rng.standard_normal(len(x)); pon((lp(y, 2600) - lp(y, 260)) * e, s, 0, .2)
        x = t(.7); pon(np.sin(2 * np.pi * (41 * x + 4 * (1 - np.exp(-x * 20)))) * np.exp(-x * 6), s + d * .72, 0, .34)
sube(fin, 1.3); x = t(2.2); pon(np.sin(2 * np.pi * (38 * x + 7 * (1 - np.exp(-x * 14)))) * np.exp(-x * 2.4), fin, 0, .8)
for i, m in enumerate((69, 76, 81, 84)): pon(nota(hz(m), 2.4, 4200), fin + i * .06, (-.4, .4, -.2, .2)[i], .11)
Y = np.stack([L, D], 1); e = np.zeros_like(Y)
for d, g in ((.19, .2), (.31, .14), (.47, .09)): i = int(d * R); e[i:] += Y[:-i, ::-1] * g  # eco corto
Y = np.tanh((Y + e) * 1.15); f = int(.9 * R); Y[-f:] *= np.linspace(1, 0, f)[:, None]; Y *= .89 / max(1e-6, np.abs(Y).max())
w = wave.open(sys.argv[2], 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(R); w.writeframes((Y * 32767).astype('<i2').tobytes()); w.close()
