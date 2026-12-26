# Pasa los cuadros del recorrido (recorrido.py) a WebP para la web, en dos tamaños.
# Uso (desde la carpeta web):  python scripts\modelos\recorrido_webp.py
import glob
import os

from PIL import Image

AQUI = os.path.dirname(os.path.abspath(__file__))
ENTRADA = os.path.join(AQUI, "recorrido")
SALIDA = os.path.abspath(os.path.join(AQUI, "..", "..", "public", "como-funciona", "recorrido"))
os.makedirs(SALIDA, exist_ok=True)

cuadros = sorted(glob.glob(os.path.join(ENTRADA, "[0-9][0-9][0-9][0-9].png")))
for i, ruta in enumerate(cuadros):
    im = Image.open(ruta).convert("RGB")
    im.save(os.path.join(SALIDA, f"g-{i:03d}.webp"), quality=74, method=6)
    im.resize((640, 480), Image.LANCZOS).save(os.path.join(SALIDA, f"c-{i:03d}.webp"), quality=72, method=6)
total = sum(os.path.getsize(os.path.join(SALIDA, f)) for f in os.listdir(SALIDA))
print(len(cuadros), "cuadros,", round(total / 1e6, 1), "MB en", SALIDA)
