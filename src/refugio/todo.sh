# El refugio, de cero: necesita Blender para Python (bpy 5), numpy, opencv y Pillow. Tarda cerca de una hora en 2 núcleos.
# Lo que sale va a out/ (no se sube) y arma.py lo deja listo en ../../refugio/
set -ex
python3 cielo.py
python3 fuego.py
python3 cosas.py
python3 escena.py mascaras 4400 10
python3 escena.py cuarto 4400 72
python3 escena.py fuego 1467 48 0 .28 .34 1
python3 escena.py afuera 3600 56
python3 arma.py
python3 fondo.py
