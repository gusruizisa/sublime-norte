# "Cómo funciona" como un solo recorrido: los cuatro pasos armados en el mismo set,
# separados 1 m, y la cámara que viaja de uno al otro. En el paso 3 la plancha baja
# sobre una remera lisa y, al subir, la remera ya tiene el diseño.
# La web muestra un cuadro según el scroll (ComoFunciona.tsx), así el movimiento sigue al dedo.
#
# Uso (desde la carpeta web), con las texturas ya generadas (python scripts\modelos\texturas.py):
#   C:\blender.exe -b --python scripts\modelos\recorrido.py -- prueba   -> 4 cuadros sueltos para revisar
#   C:\blender.exe -b --python scripts\modelos\recorrido.py             -> la secuencia completa
# Salida: scripts/modelos/recorrido/####.png  (después: python scripts\modelos\recorrido_webp.py)
import math
import os
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import como_funciona as cf  # noqa: E402

ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
PRUEBA = "prueba" in ARGS
SALIDA = os.path.join(os.path.dirname(os.path.abspath(__file__)), "recorrido")
os.makedirs(SALIDA, exist_ok=True)

SEPARACION = 1.0
# Cuadros clave: llega a cada paso, se queda un ratito y sigue
LLEGA = {1: 1, 2: 49, 3: 97, 4: 169}
SE_VA = {1: 12, 2: 60, 3: 132, 4: 180}
FIN = 180


def agrupar(x, construir):
    """Arma un paso y lo corre a su lugar en el set."""
    antes = set(bpy.data.objects)
    resultado = construir()
    grupo = bpy.data.objects.new("grupo", None)
    bpy.context.scene.collection.objects.link(grupo)
    for ob in set(bpy.data.objects) - antes:
        if ob is not grupo and ob.parent is None:
            ob.parent = grupo
    grupo.location.x = x
    return resultado


def paso_1():
    cf.taza((0.0, 0.0, 0), math.radians(-18))
    cf.remera_doblada((0.27, 0.14), math.radians(-24), 0.0075)
    pad = cf.caja("mousepad", (0.22, 0.18, 0.003), (-0.2, 0.1, 0.0016), cf.material("base_pad", cf.lin("#2a2a2a"), 0.9), bisel=0.006, rot=(0, 0, math.radians(14)))
    cara = cf.plano_imagen("cara_pad", 0.208, 0.168, (0, 0, 0.0016), cf.material("cara_pad", (1, 1, 1, 1), 0.7, imagen="cara.png"))
    cara.parent = pad
    for i, (x, y, r) in enumerate(((-0.13, -0.12, 8), (-0.06, -0.15, -12))):
        im = cf.caja(f"iman{i}", (0.06, 0.06, 0.003), (x, y, 0.0016), cf.material(f"base_iman{i}", cf.lin("#2a2a2a"), 0.9), bisel=0.002, rot=(0, 0, math.radians(r)))
        c = cf.plano_imagen(f"cara_iman{i}", 0.058, 0.058, (0, 0, 0.0016), cf.material(f"cara_iman{i}", (1, 1, 1, 1), 0.35, capa=0.6, imagen="cara.png"))
        c.parent = im


def paso_2():
    tel = cf.caja("celular", (0.075, 0.156, 0.008), (-0.03, 0, 0.0042), cf.material("carcasa", cf.lin("#1e2221"), 0.35, metal=0.6), bisel=0.008, segmentos=8, rot=(0, 0, math.radians(18)))
    pant = cf.plano_imagen("pantalla", 0.069, 0.148, (0, 0, 0.0041), cf.material("pantalla", (0, 0, 0, 1), 0.05, imagen="pantalla.png", emision=2.6))
    pant.parent = tel
    cf.taza((0.13, 0.05, 0), math.radians(-30), imagen=None)


def paso_3():
    """Devuelve la tapa (para animarla) y la estampa de la remera (para que aparezca al planchar)."""
    cf.plancha((0.0, 0.0, 0), math.radians(-8), bisagra=0.125)
    remera = cf.remera_doblada((0.0, -0.035), math.radians(-8), 0.078)
    cf.taza((0.32, -0.08, 0), math.radians(-30))
    tapa = next(o for o in bpy.data.objects if o.name.startswith("tapa") and o.type == "EMPTY")
    estampa = next(o for o in remera.children if o.name.startswith("estampa"))
    return tapa, estampa


def paso_4():
    kraft = cf.material("kraft", cf.lin("#C8A27A"), 0.8)
    cinta = cf.material("cinta", cf.CORAL, 0.5)
    caja_envio = cf.caja("caja", (0.24, 0.19, 0.12), (0.02, 0.06, 0.06), kraft, bisel=0.003, rot=(0, 0, math.radians(-10)))
    for nombre, tam, pos in (("cinta_arriba", (0.045, 0.194, 0.002), (0, 0, 0.0605)), ("cinta_frente", (0.045, 0.002, 0.07), (0, -0.0955, 0.025))):
        cf.caja(nombre, tam, pos, cinta, bisel=0.0008).parent = caja_envio
    cf.caja("etiqueta", (0.07, 0.05, 0.0008), (0.07, 0.03, 0.0606), cf.material("etiqueta", (1, 1, 1, 1), 0.7), bisel=0.0004).parent = caja_envio
    cf.taza((-0.14, -0.08, 0), math.radians(-24))


# Encuadre de cada paso (el mismo de las fotos sueltas): mira, distancia, elevación, azimut
TOMAS = {
    1: ((0.03, 0.03, 0.04), 1.0, 22, -14),
    2: ((0.045, 0.02, 0.035), 0.72, 40, -16),
    3: ((0.05, -0.02, 0.1), 1.35, 24, -20),
    4: ((-0.04, -0.01, 0.06), 0.95, 22, -18),
}


def posicion(n):
    mira, d, e, a = TOMAS[n]
    mira = Vector(mira) + Vector(((n - 1) * SEPARACION, 0, 0))
    e, a = math.radians(e), math.radians(a)
    return mira, mira + Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))) * d


sc, objetivo = cf.estudio()
# Las luces viajan con la cámara: cada paso queda iluminado igual
for ob in list(bpy.data.objects):
    if ob.type == "LIGHT":
        ob.parent = objetivo
# El fondo tiene que cubrir todo el recorrido
fondo = bpy.data.objects["fondo"]
fondo.location.x = 1.5

agrupar(0 * SEPARACION, paso_1)
agrupar(1 * SEPARACION, paso_2)
tapa, estampa = agrupar(2 * SEPARACION, paso_3)
agrupar(3 * SEPARACION, paso_4)

cf.camara(sc, objetivo, posicion(1)[0], 1.0)
cam = sc.camera
for n in (1, 2, 3, 4):
    mira, donde = posicion(n)
    for f in (LLEGA[n], SE_VA[n]):
        objetivo.location = mira
        objetivo.keyframe_insert("location", frame=f)
        cam.location = donde
        cam.keyframe_insert("location", frame=f)

# Plancha: baja, prensa y sube; la estampa aparece mientras está cerrada
abierta, cerrada = math.radians(-38), math.radians(0)
for f, ang in ((LLEGA[3] + 2, abierta), (LLEGA[3] + 10, cerrada), (LLEGA[3] + 22, cerrada), (LLEGA[3] + 32, abierta)):
    tapa.rotation_euler.x = ang
    tapa.keyframe_insert("rotation_euler", index=0, frame=f)
for f, oculta in ((1, True), (LLEGA[3] + 16, False)):
    estampa.hide_render = oculta
    estampa.keyframe_insert("hide_render", frame=f)

sc.frame_start, sc.frame_end = 1, FIN
sc.render.resolution_x, sc.render.resolution_y = (480, 360) if PRUEBA else (960, 720)
sc.cycles.samples = 16
sc.render.image_settings.file_format = "PNG"

if PRUEBA:
    for f in (6, 30, 110, 150):
        sc.frame_set(f)
        sc.render.filepath = os.path.join(SALIDA, f"prueba-{f:04d}.png")
        bpy.ops.render.render(write_still=True)
        print("LISTO cuadro", f)
else:
    import shutil
    # En las paradas 1, 2 y 4 la cámara está quieta: esos cuadros se copian, no se renderizan
    quietos = {f for n in (1, 2, 4) for f in range(LLEGA[n] + 1, SE_VA[n] + 1)}
    for f in range(1, FIN + 1):
        destino = os.path.join(SALIDA, f"{f:04d}.png")
        if os.path.exists(destino):
            continue  # si se cortó, retoma donde quedó
        if f in quietos:
            shutil.copyfile(os.path.join(SALIDA, f"{f - 1:04d}.png"), destino)
            continue
        sc.frame_set(f)
        sc.render.filepath = destino
        bpy.ops.render.render(write_still=True)
        print("cuadro", f, flush=True)
    print("LISTO recorrido")
