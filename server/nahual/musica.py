"""Mezcla final: voces + base musical propia (hecha con código, sin derechos de nadie) + golpecitos en los cambios. Uso: python3 musica.py plan.json carpeta salida.wav"""
import json, sys
import numpy as np, soundfile as sf
plan, d, out = json.load(open(sys.argv[1])), sys.argv[2], sys.argv[3]; R = 48000; N = int(plan['T'] * R); t = np.arange(N) / R; rng = np.random.default_rng(7)
mix, voz = np.zeros(N), np.zeros(N)
for i, l in enumerate(plan['lineas']):
    a, _ = sf.read(f'{d}/l{i:02}.wav'); s = int(l['t0'] * R); a = a[:max(0, N - s)]; voz[s:s + len(a)] += a
bpm = 84; b = 60 / bpm; ch = [[110, 220, 261.6, 329.6], [87.3, 174.6, 220, 261.6], [130.8, 196, 261.6, 329.6], [98, 196, 246.9, 293.7]]
def tono(f, s, n, dec, amp, tipo='sin'):
    s = int(s); n = min(n, N - s)
    if n <= 0: return
    x = np.arange(n) / R; w = np.sin(2 * np.pi * f * x) + (.35 * np.sin(4 * np.pi * f * x) if tipo == 'pad' else 0); e = np.minimum(1, x / .02) * np.exp(-x / dec); mix[s:s + n] += amp * w * e
k = 0
while k * b < plan['T']:
    c = ch[(k // 8) % 4]
    if k % 8 == 0:
        for f in c: tono(f, k * b * R, int(9 * b * R), 3.2, .045, 'pad')
    tono(c[1 + (k * 3) % 3] * 2, (k + .5) * b * R, int(b * R), .22, .035)
    s = int(k * b * R); n = min(int(.22 * R), N - s)
    if n > 0:
        x = np.arange(n) / R
        if k % 2 == 0: mix[s:s + n] += .16 * np.sin(2 * np.pi * (48 * x + 9 * (1 - np.exp(-x * 30)))) * np.exp(-x * 16)
        else: mix[s:s + n] += .035 * rng.standard_normal(n) * np.exp(-x * 34)
    k += 1
for g in plan.get('golpes', []): # [segundo, tipo]
    s, tp = g; q = {'pop': (740, .07, .12), 'sube': (988, .12, .12), 'baja': (196, .25, .2), 'brillo': (1318, .3, .07)}.get(tp, (740, .07, .1)); tono(q[0], s * R, int(.5 * R), q[1], q[2]); 
    if tp in ('sube', 'brillo'): tono(q[0] * 1.5, (s + .07) * R, int(.5 * R), q[1], q[2])
m = np.ones(N); e = np.convolve(np.abs(voz), np.ones(4800) / 4800, 'same'); m -= .5 * np.minimum(1, e / .03)
y = voz * .95 + mix * m * .75; f = int(.8 * R); y[-f:] *= np.linspace(1, 0, f); y = np.tanh(y * 1.05); sf.write(out, np.stack([y, y], 1) * .92, R)
