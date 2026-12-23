#!/usr/bin/env python3
"""Iconos de la app con los cuatro agentes (robot, fuego, planeta y cometa).

  4 = agentes        fondo morado · PREDETERMINADO (también se guarda como «app-»)
  5 = agentes-negro  fondo negro, en blanco y negro
Los anteriores (1, 2 y 3) ya están hechos y aquí no se tocan.

Originales en icons/src/:
  <id>.png               con fondo (celular, iPhone)
  <id>-maskable.png      con fondo, acomodado para el recorte redondo de Android
  <id>-recorte.png       sin fondo (PC: barra de tareas, escritorio, pestaña)
  <id>-recorte-chico.png sin fondo, agentes más grandes y juntos (48 px o menos)
Uso: python3 scripts/app_icons.py
"""
from pathlib import Path
from PIL import Image, ImageFilter

ICONS = Path(__file__).resolve().parents[1] / "icons"
SRC = ICONS / "src"
TODOS = {"4": "agentes", "5": "agentes-negro"}
DEFAULT = "4"


def fit(im, s):
    r = im.resize((s, s), Image.Resampling.LANCZOS)
    if s <= 64:  # en chico se afila un poco para que se distingan las caras
        f = r.filter(ImageFilter.UnsharpMask(0.6, 70, 0))
        if r.mode == "RGBA":
            f.putalpha(r.getchannel("A"))
        r = f
    return r


def cut(name, s):
    art = Image.open(SRC / f"{name}-recorte{'-chico' if s <= 48 else ''}.png").convert("RGBA")
    k = s if s <= 32 else round(s * 0.97)
    can = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    can.paste(fit(art, k), ((s - k) // 2, (s - k) // 2))
    return can


(ICONS / "pc").mkdir(exist_ok=True)
for n, name in TODOS.items():
    art = Image.open(SRC / f"{name}.png").convert("RGB")
    mk = Image.open(SRC / f"{name}-maskable.png").convert("RGB")
    for pre in (f"app{n}",) + (("app",) if n == DEFAULT else ()):
        for f, im, s in (("192", art, 192), ("512", art, 512), ("launch-192", art, 192), ("apple-180", art, 180),
                         ("maskable-192", mk, 192), ("maskable-512", mk, 512)):
            fit(im, s).save(ICONS / f"{pre}-{f}.png", optimize=True)
        for s in (32, 48, 96, 192, 256, 512):
            cut(name, s).save(ICONS / "pc" / f"{pre}-{s}.png", optimize=True)
fit(Image.open(SRC / "agentes-insignia.png").convert("RGBA"), 96).save(ICONS / "insignia-96.png", optimize=True)
print("Iconos listos")
