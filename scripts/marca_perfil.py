"""Exporta la foto de perfil de Instagram de Sublime Norte, nítida y sin canal alfa.

Se dibuja a 6x y se achica con Lanczos (bordes suaves sin escalones). Sale en RGB
porque Instagram la pasa a JPG: así no hay conversión de transparencia.
Uso: python perfil.py <carpeta_salida>
"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw

TINTA = (0x14, 0x21, 0x1E)
PAPEL = (0xEE, 0xF0, 0xEC)
SOL = (0xE8, 0x50, 0x5B)
CIELO = (0xA9, 0xC8, 0xC4)

LINEAS = [
    [(8, 62), (34, 34), (48, 48), (68, 24), (92, 62)],
    [(8, 88), (34, 60), (48, 74), (68, 50), (92, 88)],
]
AGUJA = [(68, 2), (75, 15), (61, 15)]


def dibujar(lado, fondo, linea, ancho_logo=0.60, grosor=11, sobre=6):
    L = lado * sobre
    im = Image.new("RGB", (L, L), fondo)
    d = ImageDraw.Draw(im)
    # El logo ocupa x 3..97 (con el grosor) e y 2..93: se centra por su caja.
    caja_x0, caja_x1 = 8 - grosor / 2, 92 + grosor / 2
    caja_y0, caja_y1 = 2, 88 + grosor / 2
    esc = L * ancho_logo / (caja_x1 - caja_x0)
    ox = L / 2 - esc * (caja_x0 + caja_x1) / 2
    oy = L / 2 - esc * (caja_y0 + caja_y1) / 2
    P = lambda x, y: (ox + esc * x, oy + esc * y)
    w = grosor * esc
    for trazo in LINEAS:
        pts = [P(*p) for p in trazo]
        d.line(pts, fill=linea, width=round(w), joint="curve")
        for (x, y) in pts:  # puntas y quiebres redondos
            d.ellipse((x - w / 2, y - w / 2, x + w / 2, y + w / 2), fill=linea)
    d.polygon([P(*p) for p in AGUJA], fill=SOL)
    return im.resize((lado, lado), Image.LANCZOS)


def circulo(im, diam, fondo_app):
    """Simula cómo la muestra Instagram: recortada en círculo sobre el fondo de la app."""
    s = 4
    chico = im.resize((diam, diam), Image.LANCZOS)
    mask = Image.new("L", (diam * s, diam * s), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, diam * s - 1, diam * s - 1), fill=255)
    mask = mask.resize((diam, diam), Image.LANCZOS)
    base = Image.new("RGB", (diam, diam), fondo_app)
    base.paste(chico, (0, 0), mask)
    return base


if __name__ == "__main__":
    out = Path(sys.argv[1])
    out.mkdir(parents=True, exist_ok=True)
    oscuro_1080 = dibujar(1080, TINTA, PAPEL)
    oscuro_320 = dibujar(320, TINTA, PAPEL)
    cielo_1080 = dibujar(1080, CIELO, TINTA)
    oscuro_1080.save(out / "perfil-oscuro-1080.png", optimize=True)
    oscuro_320.save(out / "perfil-oscuro-320.png", optimize=True)
    cielo_1080.save(out / "perfil-cielo-1080.png", optimize=True)

    # Comparación: actual vs nueva vs cielo, a 150 px, en modo oscuro y claro de Instagram.
    actual = Image.open(sys.argv[2]).convert("RGB") if len(sys.argv) > 2 else None
    filas = [("oscuro", (0x0C, 0x10, 0x14)), ("claro", (0xFF, 0xFF, 0xFF))]
    cols = [x for x in (actual, oscuro_1080, cielo_1080) if x is not None]
    D, M = 150, 30
    hoja = Image.new("RGB", (M + len(cols) * (D + M), M + len(filas) * (D + M)), (0x80, 0x80, 0x80))
    for fi, (_, fondo_app) in enumerate(filas):
        y = M + fi * (D + M)
        ImageDraw.Draw(hoja).rectangle((0, y - M // 2, hoja.width, y + D + M // 2), fill=fondo_app)
        for ci, img in enumerate(cols):
            hoja.paste(circulo(img, D, fondo_app), (M + ci * (D + M), y))
    hoja.save(out / "comparacion.png")
    print("listo", out)
