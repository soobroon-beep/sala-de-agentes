"""Iconos de PC de la Sala: los robots solos, sin el fondo negro, recortados y llenando el lienzo
(barra de tareas, escritorio, pestaña y favoritos de Chrome), igual que VORTEX y Nova Hub.
En el celular se siguen usando icons/appN-*.png con su fondo.
Uso: python3 scripts/pc_icons.py   (regenera icons/pc/ desde icons/app{1,2,3}-512.png)"""
import sys, numpy as np
from PIL import Image
from scipy import ndimage

def extract(path, fill=0.96, hole_max=0.10):
    im = Image.open(path).convert('RGBA')
    a0 = np.asarray(im).astype(np.float32) / 255
    rgb = a0[..., :3] * a0[..., 3:4]           # esquinas transparentes = negro
    mx = rgb.max(axis=2)
    alpha = np.clip(mx / 0.55, 0, 1)            # brillo -> opacidad (conserva los brillos neón)
    col = np.where(alpha[..., None] > 0, rgb / np.maximum(alpha[..., None], 1e-6), 0)
    col = np.clip(col, 0, 1)
    # huecos oscuros pequeños dentro del símbolo (visor, ojos): se quedan opacos con su color
    fg = mx > 0.16
    holes = ndimage.binary_fill_holes(fg) & ~fg
    lab, n = ndimage.label(holes)
    H, W = mx.shape
    for i in range(1, n + 1):
        m = lab == i
        if m.sum() < hole_max * H * W:
            m = ndimage.binary_dilation(m, iterations=2) & ~(alpha >= 1)
            col[m] = rgb[m]; alpha[m] = 1
    out = np.dstack([col, alpha]) * 255
    img = Image.fromarray(out.astype(np.uint8), 'RGBA')
    bbox = img.getchannel('A').point(lambda v: 255 if v > 14 else 0).getbbox()
    img = img.crop(bbox)
    return img, fill

def save_sizes(img, fill, outpattern, sizes):
    for s in sizes:
        w, h = img.size; k = s * fill / max(w, h)
        r = img.resize((max(1, round(w * k)), max(1, round(h * k))), Image.LANCZOS)
        c = Image.new('RGBA', (s, s), (0, 0, 0, 0))
        c.paste(r, ((s - r.width) // 2, (s - r.height) // 2), r)
        c.save(outpattern.format(s), optimize=True)
        yield s, c

if __name__ == '__main__':
    from pathlib import Path
    root = Path(__file__).resolve().parents[1]
    out = root / 'icons' / 'pc'; out.mkdir(parents=True, exist_ok=True)
    for n in ('1', '2', '3'):
        img, fill = extract(root / 'icons' / f'app{n}-512.png')
        for name in (f'app{n}',) + (('app',) if n == '3' else ()):   # app- = el predeterminado (3)
            list(save_sizes(img, fill, str(out / (name + '-{}.png')), (32, 48, 96, 192, 256, 512)))
    print('Iconos de PC listos en icons/pc/')
