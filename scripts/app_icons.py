#!/usr/bin/env python3
"""Iconos de la app: los diez de Nova (robot con aro entre < >). El 5 es el predeterminado (también se guarda como «app-»).

Originales en icons/src/ (del 01 al 10):
  nova-NN.webp                con fondo (celular, iPhone, avisos en PC)
  nova-NN-maskable.webp       con fondo, acomodado para el recorte redondo de Android
  nova-NN-recorte.webp        sin fondo (PC: barra de tareas y escritorio)
  nova-NN-recorte-chico.webp  sin fondo, solo el robot (32 px: pestaña del navegador)
  nova-insignia.webp          el robot en blanco, sin fondo (barra de estado y avisos de Android)
Uso: python3 scripts/app_icons.py
"""
from pathlib import Path
from PIL import Image, ImageFilter

ICONS = Path(__file__).resolve().parents[1] / "icons"
SRC = ICONS / "src"
DEFAULT = 5


def fit(im, s):
    if im.mode == "RGBA":  # con el alfa ya multiplicado, para que no salgan orillas oscuras
        r = im.convert("RGBa").resize((s, s), Image.Resampling.LANCZOS).convert("RGBA")
    else:
        r = im.resize((s, s), Image.Resampling.LANCZOS)
    if s <= 64:  # en chico se afila un poco para que se distinga la cara
        f = r.filter(ImageFilter.UnsharpMask(0.6, 60, 0))
        if r.mode == "RGBA":
            f.putalpha(r.getchannel("A"))
        r = f
    return r


def src(name, mode):
    return Image.open(SRC / f"{name}.webp").convert(mode)


(ICONS / "pc").mkdir(exist_ok=True)
for n in range(1, 11):
    name = f"nova-{n:02d}"
    art, mk = src(name, "RGB"), src(f"{name}-maskable", "RGB")
    cut, chico = src(f"{name}-recorte", "RGBA"), src(f"{name}-recorte-chico", "RGBA")
    for pre in (f"app{n}",) + (("app",) if n == DEFAULT else ()):
        for f, im, s in (("192", art, 192), ("512", art, 512), ("launch-192", art, 192), ("apple-180", art, 180),
                         ("maskable-192", mk, 192), ("maskable-512", mk, 512)):
            fit(im, s).save(ICONS / f"{pre}-{f}.png", optimize=True)
        for s in (32, 48, 96, 192, 256, 512):
            fit(chico if s <= 32 else cut, s).save(ICONS / "pc" / f"{pre}-{s}.png", optimize=True)
ins = src("nova-insignia", "RGBA").getchannel("A").resize((96, 96), Image.Resampling.LANCZOS)
blanco = Image.new("RGBA", (96, 96), (255, 255, 255, 0))
blanco.putalpha(ins)
blanco.save(ICONS / "insignia-96.png", optimize=True)
print("Iconos listos")
