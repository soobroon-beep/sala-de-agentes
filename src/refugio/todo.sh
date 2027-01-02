set -x
python3 escena.py ancha mascaras 2520 16
python3 escena.py alta mascaras 1300 16
python3 escena.py ancha cuarto 2520 80
python3 escena.py alta cuarto 1300 80
python3 escena.py ancha fuego 1260 48 0 .15 .5 .85
python3 escena.py alta fuego 650 48 0 .25 .7 .85
python3 escena.py ancha encendido 2520 64 .25 .46 .75 .74
python3 escena.py alta encendido 1300 64 .1 .56 .9 .84
python3 escena.py ancha afuera 2400 64
echo LISTO
