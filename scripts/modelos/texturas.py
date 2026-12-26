# Texturas para las escenas de "Cómo funciona" (las usa como_funciona.py).
# Uso (desde la carpeta web):  python scripts\modelos\texturas.py
import os
from PIL import Image, ImageDraw, ImageFont

AQUI = os.path.dirname(os.path.abspath(__file__))
SALIDA = os.path.join(AQUI, "texturas")
os.makedirs(SALIDA, exist_ok=True)

TINTA = (20, 33, 30)
CAPAS_LOGO = [
    [(10, 52), (36, 26), (48, 38), (66, 18), (90, 52)],
    [(10, 64), (36, 38), (48, 50), (66, 30), (90, 64)],
    [(10, 76), (36, 50), (48, 62), (66, 42), (90, 76)],
    [(10, 88), (36, 62), (48, 74), (66, 54), (90, 88)],
]
CORAL = (232, 80, 91)
VERDE = (47, 111, 98)
CREMA = (244, 243, 239)
FUENTE = "C:/Windows/Fonts/segoeuib.ttf"
FUENTE_REG = "C:/Windows/Fonts/segoeui.ttf"


def diseno(d: ImageDraw.ImageDraw, cx: float, cy: float, s: float, nombre="Ana"):
    """El logo "Capas de tinta" y la frase (igual que el hero de la web). s = píxeles por mm."""
    k = 0.52 * s  # el logo se dibuja en una caja de 100 × 100 unidades
    ox, oy = cx - 26 * s, cy - 47 * s
    for capa in CAPAS_LOGO:
        pts = [(ox + x * k, oy + y * k) for x, y in capa]
        d.line(pts, fill=TINTA, width=max(1, round(5.5 * k)), joint="curve")
        for x, y in (pts[0], pts[-1]):
            r = 5.5 * k / 2
            d.ellipse([x - r, y - r, x + r, y + r], fill=TINTA)
    d.polygon([(ox + 66 * k, oy + 1 * k), (ox + 71.5 * k, oy + 12 * k), (ox + 60.5 * k, oy + 12 * k)], fill=CORAL)
    f1 = ImageFont.truetype(FUENTE_REG, int(8 * s))
    f2 = ImageFont.truetype(FUENTE, int(15 * s))
    d.text((cx, cy + 10 * s), "Feliz cumple,", fill=TINTA, font=f1, anchor="mm")
    d.text((cx, cy + 25 * s), nombre, fill=TINTA, font=f2, anchor="mm")


# 1. Envoltorio de la taza: 257,6 × 95 mm. El centro (u = 0,5) queda mirando a cámara.
s = 8
taza = Image.new("RGB", (int(257.6 * s), int(95 * s)), (255, 255, 255))
diseno(ImageDraw.Draw(taza), taza.width / 2, taza.height / 2 + 4 * s, s * 0.82)
taza.save(os.path.join(SALIDA, "taza.png"))

# 2. Pantalla del celular: el diseño elegido, como en un chat
pantalla = Image.new("RGB", (700, 1500), CREMA)
d = ImageDraw.Draw(pantalla)
d.rectangle([0, 0, 700, 170], fill=(255, 255, 255))
d.ellipse([40, 60, 110, 130], fill=VERDE)
d.text((135, 95), "Sublime Norte", fill=TINTA, font=ImageFont.truetype(FUENTE, 40), anchor="lm")
d.rounded_rectangle([170, 260, 660, 760], radius=40, fill=(255, 255, 255))
diseno(d, 415, 500, 5.2)
d.rounded_rectangle([60, 820, 520, 960], radius=40, fill=(255, 255, 255))
d.text((100, 890), "¡Quiero este para Ana!", fill=TINTA, font=ImageFont.truetype(FUENTE_REG, 34), anchor="lm")
d.rounded_rectangle([200, 1000, 660, 1140], radius=40, fill=VERDE)
d.text((240, 1070), "Listo, lo armamos :)", fill=(255, 255, 255), font=ImageFont.truetype(FUENTE_REG, 34), anchor="lm")
pantalla.save(os.path.join(SALIDA, "pantalla.png"))

# 3. Hoja impresa: el diseño espejado, como sale de la impresora
hoja = Image.new("RGB", (840, 1188), (255, 255, 255))
diseno(ImageDraw.Draw(hoja), 420, 560, 7)
hoja = hoja.transpose(Image.FLIP_LEFT_RIGHT)
hoja.save(os.path.join(SALIDA, "hoja.png"))
# 4. Cara del mousepad y de los imanes / pecho de la remera: el diseño sobre blanco
cara = Image.new("RGB", (1100, 900), (255, 255, 255))
diseno(ImageDraw.Draw(cara), 550, 430, 9)
cara.save(os.path.join(SALIDA, "cara.png"))

# 5. Diseños del catálogo (catalogo.py): uno distinto por producto, para regalos y para empresas.
#    Los de prenda, gorra y almohadón son PNG transparentes: la tela se ve alrededor.
def lienzo(ancho_mm, alto_mm, s=10, fondo=(0, 0, 0, 0)):
    im = Image.new("RGBA", (int(ancho_mm * s), int(alto_mm * s)), fondo)
    return im, ImageDraw.Draw(im)


def cerros(d, x0, y0, ancho, alto, color=VERDE, sol=CORAL):
    """El Aconquija simplificado con el sol: la firma gráfica de la marca."""
    d.ellipse([x0 + ancho * 0.56, y0, x0 + ancho * 0.56 + alto * 0.42, y0 + alto * 0.42], fill=sol)
    d.polygon([(x0, y0 + alto), (x0 + ancho * 0.25, y0 + alto * 0.45), (x0 + ancho * 0.38, y0 + alto * 0.68),
               (x0 + ancho * 0.6, y0 + alto * 0.25), (x0 + ancho, y0 + alto)], fill=color)


def f(px, negrita=True):
    return ImageFont.truetype(FUENTE if negrita else FUENTE_REG, int(px))


# Remera: escudo de egresados
im, d = lienzo(200, 200)
d.ellipse([100, 100, 1900, 1900], fill=VERDE)
d.ellipse([170, 170, 1830, 1830], outline=CREMA, width=14)
d.text((1000, 640), "EGRESADOS", fill=CREMA, font=f(170), anchor="mm")
d.text((1000, 1000), "2026", fill=CORAL, font=f(430), anchor="mm")
d.text((1000, 1340), "Promo Aconquija", fill=CREMA, font=f(120, False), anchor="mm")
im.save(os.path.join(SALIDA, "cat-remera.png"))

# Buzo: nombre de promo grande
im, d = lienzo(200, 130)
d.text((1000, 380), "PROMO", fill=TINTA, font=f(330), anchor="mm")
d.text((1000, 860), "XXVI", fill=CORAL, font=f(420), anchor="mm")
im.save(os.path.join(SALIDA, "cat-buzo.png"))

# Gorra: logo de un emprendimiento inventado
im, d = lienzo(100, 60, s=16)
cerros(d, 150, 90, 380, 330)
d.text((1000, 260), "Del Cerro", fill=TINTA, font=f(190), anchor="mm")
d.text((1000, 470), "café de altura", fill=VERDE, font=f(110, False), anchor="mm")
im.save(os.path.join(SALIDA, "cat-gorra.png"))

# Almohadón: frase de regalo
im, d = lienzo(200, 280)
cerros(d, 300, 300, 1400, 1000)
d.text((1000, 1700), "Hogar", fill=TINTA, font=f(330), anchor="mm")
d.text((1000, 2080), "dulce hogar", fill=CORAL, font=f(220, False), anchor="mm")
d.text((1000, 2450), "Familia Gómez", fill=VERDE, font=f(140), anchor="mm")
im.save(os.path.join(SALIDA, "cat-almohadon.png"))

# Mousepad: ilustración de borde a borde
im, d = lienzo(220, 180, fondo=(255, 255, 255, 255))
d.rectangle([0, 0, 2200, 1800], fill=(246, 226, 205, 255))
d.ellipse([1300, 260, 1750, 710], fill=CORAL)
d.polygon([(0, 1800), (0, 1150), (520, 640), (820, 980), (1320, 420), (2200, 1300), (2200, 1800)], fill=VERDE)
d.polygon([(0, 1800), (0, 1500), (700, 1180), (1400, 1500), (2200, 1350), (2200, 1800)], fill=(36, 84, 74, 255))
d.text((140, 220), "Tafí del Valle", fill=TINTA, font=f(170), anchor="lm")
d.text((140, 400), "Escapada 2026", fill=TINTA, font=f(110, False), anchor="lm")
im.save(os.path.join(SALIDA, "cat-mousepad.png"))

# Imanes: tres cuadrados de 6 × 6 cm
for i, (fondo, tinta, linea1, linea2) in enumerate((
    (CORAL, CREMA, "Ana", "1 añito"), (VERDE, CREMA, "Gracias", "por venir"), (CREMA, TINTA, "Bauti", "15.03.26"),
)):
    im, d = lienzo(60, 60, s=20, fondo=fondo + (255,))
    if i == 2:
        cerros(d, 260, 170, 680, 460)
    else:
        d.ellipse([480, 130, 720, 370], fill=CREMA if fondo == CORAL else CORAL)
    d.text((600, 820), linea1, fill=tinta, font=f(230), anchor="mm")
    d.text((600, 1030), linea2, fill=tinta, font=f(110, False), anchor="mm")
    im.save(os.path.join(SALIDA, f"cat-iman-{i}.png"))

print("texturas listas en", SALIDA)
