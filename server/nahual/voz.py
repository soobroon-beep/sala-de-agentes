"""Voces de la miniserie (gratis, Kokoro): la receta del episodio piloto. C = Criptonahual (grave) · P = Nexus Pixel (agudo).
Uso: python3 voz.py guion.json carpeta   (KOKORO = carpeta con kokoro-v1.0.onnx y voices-v1.0.bin)
Deja lNN.wav por línea y voz.json con la duración y el volumen de cada cuadro (30 por segundo) para mover la boca."""
import json, os, re, subprocess, sys
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
guion, out = json.load(open(sys.argv[1])), sys.argv[2]; os.makedirs(out, exist_ok=True)
K = os.environ.get('KOKORO', '.'); k = Kokoro(f'{K}/kokoro-v1.0.onnx', f'{K}/voices-v1.0.bin')
DICE = [(r'stop loss', 'estop los'), (r'VORTEX', 'Vórtex'), (r'Pixel', 'Píxel'), (r'take profit', 'teik prófit'), (r'\bBTC\b', 'Bitcoin'), (r'\bETH\b', 'Ethereum'), (r'(\d+)x\b', r'\1 equis'), (r'%', ' por ciento'), (r'\bFOMO\b', 'fomo'), (r'Fibonacci', 'Fibonachi'), (r'\bRSI\b', 'erre ese i')]
FPS, res = 30, []
for i, l in enumerate(guion['lineas']):
    say = l.get('d') or l['t']
    for a, b in DICE: say = re.sub(a, b, say, flags=re.I if a.islower() else 0)
    say = re.sub(r'(\d),(\d{3})\b', r'\1\2', say).replace('*', '')
    c = l['w'] == 'C'; v, st = ('em_alex', -1.8) if c else ('em_santa', 4.2)
    a, r = k.create(say, voice=v, speed=l.get('v', .92 if c else 1.02), lang='es-419'); raw = f'{out}/r.wav'; sf.write(raw, a, r)
    ex = 'bass=g=3:f=130,' if c else 'highpass=f=170,treble=g=2:f=5000,chorus=0.7:0.6:18:0.25:0.3:1.2,'
    f = f'{out}/l{i:02}.wav'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-af', f'rubberband=pitch={2 ** (st / 12)}:formant=shifted,{ex}acompressor=threshold=-20dB:ratio=3:attack=5:release=80,loudnorm=I=-16:TP=-2:LRA=7,aresample=48000', '-ac', '1', f], check=True)
    a, r = sf.read(f); e = np.abs(a) > .012; s, z = int(np.argmax(e)), len(e) - int(np.argmax(e[::-1])); a = a[max(0, s - 960):z + 2400]; sf.write(f, a, r)
    n = r // FPS; env = [round(float(np.sqrt(np.mean(a[j:j + n] ** 2))), 4) for j in range(0, len(a), n)]
    res.append({'dur': round(len(a) / r, 3), 'env': env})
if os.path.exists(f'{out}/r.wav'): os.remove(f'{out}/r.wav')
json.dump(res, open(f'{out}/voz.json', 'w'))
print('voces:', len(res), 'líneas,', round(sum(x['dur'] for x in res), 1), 's')
