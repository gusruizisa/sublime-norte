# Fotos del catálogo renderizadas en Blender 5 (Cycles): cada producto solo, en el mismo
# estudio que el póster de la taza del inicio (fondo crema sin costura, luz principal a la
# izquierda) y con un diseño de ejemplo distinto. Antes: python scripts\modelos\texturas.py
# Uso (desde la carpeta web):
#   C:\blender.exe -b --python scripts\modelos\catalogo.py                 -> todos
#   C:\blender.exe -b --python scripts\modelos\catalogo.py -- rapido gorra -> uno, en baja
# Salida: public/productos/<slug>.png; después python scripts\modelos\catalogo_webp.py
# Tras modificar las mallas, ejecutar también prendas.py y accesorios.py en Blender
# para actualizar los archivos GLB del visor y la textura de la red.
import math
import os
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import como_funciona as cf
import accesorios
import objetos
from mallas import WEB as RAIZ
from prendas import prenda

AQUI = os.path.dirname(os.path.abspath(__file__))
WEB = os.path.abspath(os.path.join(AQUI, "..", ".."))
SALIDA = os.path.join(WEB, "public", "productos")
os.makedirs(SALIDA, exist_ok=True)
ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
RAPIDO = "rapido" in ARGS
BLANCO = (1, 1, 1, 1)


# ───────── estampa proyectada ─────────
def entrada(nodo, tipo):
    return next(s for s in nodo.inputs if s.type == tipo and s.enabled)


def salida(nodo, tipo):
    return next(s for s in nodo.outputs if s.type == tipo and s.enabled)


def estampar(mat, imagen, x0, z0, ancho, alto):
    """
    Imprime `imagen` sobre el material, en el rectángulo del frente (mirando a -Y) que va de
    (x0, z0) a (x0 + ancho, z0 + alto), en coordenadas del mundo. Como la tinta de sublimación:
    tiñe la tela (no es una capa encima) y solo del lado de adelante.
    """
    nt = mat.node_tree
    n, l = nt.nodes, nt.links
    bsdf = n.get("Principled BSDF")
    geo = n.new("ShaderNodeNewGeometry")
    pos = n.new("ShaderNodeSeparateXYZ")
    l.new(geo.outputs["Position"], pos.inputs[0])

    def escala(valor, origen, largo):
        a = n.new("ShaderNodeMath"); a.operation = "SUBTRACT"; a.inputs[1].default_value = origen
        l.new(valor, a.inputs[0])
        b = n.new("ShaderNodeMath"); b.operation = "DIVIDE"; b.inputs[1].default_value = largo
        l.new(a.outputs[0], b.inputs[0])
        return b.outputs[0]

    uv = n.new("ShaderNodeCombineXYZ")
    l.new(escala(pos.outputs["X"], x0, ancho), uv.inputs["X"])
    l.new(escala(pos.outputs["Z"], z0, alto), uv.inputs["Y"])
    tex = n.new("ShaderNodeTexImage")
    tex.image = bpy.data.images.load(os.path.join(cf.TEX, imagen))
    tex.extension = "CLIP"
    tex.interpolation = "Cubic"
    l.new(uv.outputs[0], tex.inputs["Vector"])

    # Solo las caras que miran hacia adelante (normal con Y negativa)
    nor = n.new("ShaderNodeSeparateXYZ")
    l.new(geo.outputs["Normal"], nor.inputs[0])
    frente = n.new("ShaderNodeMath"); frente.operation = "LESS_THAN"; frente.inputs[1].default_value = -0.25
    l.new(nor.outputs["Y"], frente.inputs[0])
    fac = n.new("ShaderNodeMath"); fac.operation = "MULTIPLY"
    l.new(tex.outputs["Alpha"], fac.inputs[0])
    l.new(frente.outputs[0], fac.inputs[1])

    mezcla = n.new("ShaderNodeMix")
    mezcla.data_type = "RGBA"
    mezcla.blend_type = "MULTIPLY"  # la tinta tiñe: se ven las sombras de la tela
    l.new(fac.outputs[0], mezcla.inputs["Factor"])
    entrada(mezcla, "RGBA").default_value = bsdf.inputs["Base Color"].default_value
    colores = [s for s in mezcla.inputs if s.type == "RGBA" and s.enabled]
    l.new(tex.outputs["Color"], colores[1])
    l.new(salida(mezcla, "RGBA"), bsdf.inputs["Base Color"])


def tela(nombre, color=BLANCO, rugosidad=0.9, brillo=0.6):
    m = cf.material(nombre, color, rugosidad)
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Sheen Weight"].default_value = brillo
    b.inputs["Sheen Roughness"].default_value = 0.5
    return m



def trama(mat, escala=1800, intensidad=.32):
    nt = mat.node_tree
    ruido = nt.nodes.new("ShaderNodeTexNoise")
    coord = nt.nodes.new("ShaderNodeTexCoord")
    nt.links.new(coord.outputs["Object"], ruido.inputs["Vector"])
    ruido.inputs["Scale"].default_value = escala
    ruido.inputs["Detail"].default_value = 2
    relieve = nt.nodes.new("ShaderNodeBump")
    relieve.inputs["Strength"].default_value = intensidad
    relieve.inputs["Distance"].default_value = .0006
    nt.links.new(ruido.outputs["Fac"], relieve.inputs["Height"])
    nt.links.new(relieve.outputs[0], nt.nodes["Principled BSDF"].inputs["Normal"])


def textil(tipo):
    if tipo == "gorra":
        accesorios.gorra()
        for nombre in ["red","banda"]:
            m = tela("material_"+nombre,cf.lin("#21242b"),.84,.13)
            if nombre == "red":
                textura = m.node_tree.nodes.new("ShaderNodeTexImage")
                textura.image = bpy.data.images.load(str(RAIZ/"public/modelos/red.png"))
                m.node_tree.links.new(textura.outputs["Color"],m.node_tree.nodes["Principled BSDF"].inputs["Alpha"])
            bpy.data.materials[nombre].user_remap(m)
    elif tipo == "almohadon":
        accesorios.almohadon()
    else:
        prenda(tipo == "buzo")
    tonos = {"canale":"#e8e7e3","costura":"#d9d7d2","etiqueta":"#bfbdb7",
             "metal":"#767674", "cuerpo":"#faf9f6", "tejido":"#faf9f6"}
    for nombre, tono in tonos.items():
        if nombre not in bpy.data.materials:
            continue
        m = tela("material_"+nombre,cf.lin(tono),.82,.19)
        if nombre == "metal":
            m = cf.material("cromo",cf.lin(tono),.24,metal=.84)
        else:
            trama(m,1350)
        if nombre == "cuerpo":
            if tipo == "gorra":
                estampar(m,"cat-gorra.png",-.05,.029,.1,.06)
            elif tipo == "almohadon":
                estampar(m,"cat-almohadon.png",-.1,-.14,.2,.28)
            elif tipo == "remera":
                estampar(m,"cat-remera.png",-.1,.029,.2,.2)
            else:
                estampar(m,"cat-buzo.png",-.1,.055,.2,.13)
        bpy.data.materials[nombre].user_remap(m)


# Producto, punto de enfoque, ancho de campo en metros, elevación y azimut.
PRODUCTOS = {
    "taza-ceramica-11oz": (objetos.taza, (.015,0,.041), .164, 19, -10),
    "mousepad": (lambda: objetos.mousepad(trama), (0,0,-.006), .311, 49, 9),
    "imanes-con-foto": (lambda: objetos.imanes(trama), (0,0,-.005), .19, 55, -6),
    "gorra-trucker": (lambda: textil("gorra"), (0,-.034,.047), .315, 16, -32),
    "almohadon-40x40": (lambda: textil("almohadon"), (0,0,-.017), .55, 10, -19),
    "remera-poliester": (lambda: textil("remera"), (0,0,-.017), .936, 4, -7),
    "buzo-canguro": (lambda: textil("buzo"), (0,0,.046), 1.066, 4, -7),
}


def render(slug):
    armar, mira, campo, elevacion, azimut = PRODUCTOS[slug]
    sc, objetivo = cf.estudio()
    armar()
    ropa = slug.startswith(("remera","buzo"))
    fondo = sc.objects["fondo"]
    fondo.data.materials[0].node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = cf.lin("#d8d6d0")
    fondo.scale = (3,3,3)
    if not ropa:
        # Iluminar la parte lejana del ciclorama sin perder la sombra de contacto.
        nt = fondo.data.materials[0].node_tree
        b = nt.nodes["Principled BSDF"]
        b.inputs["Base Color"].default_value = cf.lin("#bdbbb5")
        b.inputs["Emission Color"].default_value = cf.lin("#c3c1bb")
        pos = nt.nodes.new("ShaderNodeNewGeometry")
        xyz = nt.nodes.new("ShaderNodeSeparateXYZ")
        grad = nt.nodes.new("ShaderNodeMapRange")
        grad.interpolation_type = "SMOOTHSTEP"
        grad.inputs["From Min"].default_value = campo*.19
        grad.inputs["From Max"].default_value = campo*1.7
        grad.inputs["To Max"].default_value = 1.72
        nt.links.new(pos.outputs["Position"], xyz.inputs[0])
        nt.links.new(xyz.outputs["Y"],grad.inputs[0])
        nt.links.new(grad.outputs[0],b.inputs["Emission Strength"])
    if slug.startswith("almohadon"):
        fondo.location.z = -.187
    if slug.startswith("gorra"):
        fondo.location.z = -.006
    if ropa:
        fondo.rotation_euler.x = math.pi/2
        fondo.location.y = .22 if slug.startswith("buzo") else .143
    sc.world.node_tree.nodes["Background"].inputs["Strength"].default_value = .32
    for nombre, pos, potencia, tam in [
        ("principal",(-1.25,-1.1,1.75),90,1.55),
        ("relleno",(1.4,-1.5,.7),34,1.85),
        ("contra",(.72,.88,1.48),42,1.1)
    ]:
        luz = sc.objects[nombre]
        luz.location = Vector(mira)+Vector(pos)*campo
        luz.data.color = (1, .989, .974) if nombre == "principal" else (.95,.975,1)
        luz.data.energy = potencia*campo**2
        luz.data.size = tam*campo
    cf.camara(sc,objetivo,mira,campo*78/36,elevacion=elevacion,azimut=azimut,lente=78)
    sc.camera.data.dof.use_dof = False
    sc.camera.data.clip_start = .005
    sc.render.resolution_x = sc.render.resolution_y = 480 if RAPIDO else 1000
    sc.cycles.samples = 5 if RAPIDO else 14
    sc.cycles.max_bounces = 4
    sc.cycles.adaptive_threshold = .035
    sc.view_settings.view_transform = "Khronos PBR Neutral"
    sc.view_settings.look = "None"
    sc.view_settings.exposure = -.94
    sc.render.filepath = os.path.join(SALIDA, f"{slug}.png")
    bpy.ops.render.render(write_still=True)
    print("LISTO", slug, flush=True)


if __name__ == "__main__":
    pedidos = [s for s in PRODUCTOS if any(a in s for a in ARGS if a != "rapido")] or list(PRODUCTOS)
    for slug in pedidos:
        render(slug)
