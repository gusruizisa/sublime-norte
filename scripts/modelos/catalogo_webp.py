"""Convertir renders finales de Blender a las dos resoluciones de ProductoArte."""
from pathlib import Path
from PIL import Image

CARPETA = Path(__file__).resolve().parents[2] / "public" / "productos"
for png in sorted(CARPETA.glob("*.png")):
    with Image.open(png) as original:
        if original.width != original.height or original.width < 1000:
            print("Omitida la prueba de baja resolución", png.name)
            continue
        im = original.convert("RGB")
    for lado, sufijo, calidad in [(1000, "", 90), (520, "-chica", 87)]:
        destino = CARPETA / f"{png.stem}{sufijo}.webp"
        im.resize((lado, lado), Image.LANCZOS).save(destino, quality=calidad, method=6)
    png.unlink()
    print("Listo", png.stem)
