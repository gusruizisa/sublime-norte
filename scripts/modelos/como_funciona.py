# Escenas de "Cómo funciona" renderizadas en Blender 5 (Cycles): fondo crema sin costura,
# luz de estudio y productos con la paleta de la marca. Antes: python scripts\modelos\texturas.py
# Uso (desde la carpeta web):
#   C:\blender.exe -b --python scripts\modelos\como_funciona.py              -> las 4 escenas
#   C:\blender.exe -b --python scripts\modelos\como_funciona.py -- 3 rapido  -> solo la 3, en baja
# Salida: public/como-funciona/paso-N.png (después se pasan a WebP).
import math
import os
import sys

import bmesh
import bpy
from mathutils import Vector

AQUI = os.path.dirname(os.path.abspath(__file__))
TEX = os.path.join(AQUI, "texturas")
SALIDA = os.path.abspath(os.path.join(AQUI, "..", "..", "public", "como-funciona"))
os.makedirs(SALIDA, exist_ok=True)

ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
RAPIDO = "rapido" in ARGS
PASOS = [int(a) for a in ARGS if a.isdigit()] or [1, 2, 3, 4]


def lin(h):
    """Hex sRGB -> RGBA lineal (lo que espera Blender)."""
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c) + (1,)


CREMA, TINTA, CORAL, VERDE = lin("#F4F3EF"), lin("#1C2321"), lin("#E8505B"), lin("#2F6F62")


# ───────── materiales ─────────
def material(nombre, color, rugosidad=0.5, metal=0.0, capa=0.0, brillo_capa=0.05, imagen=None, emision=0.0):
    m = bpy.data.materials.new(nombre)
    m.use_nodes = True
    n = m.node_tree.nodes
    b = n.get("Principled BSDF")
    b.inputs["Base Color"].default_value = color
    b.inputs["Roughness"].default_value = rugosidad
    b.inputs["Metallic"].default_value = metal
    b.inputs["Coat Weight"].default_value = capa
    b.inputs["Coat Roughness"].default_value = brillo_capa
    if imagen:
        t = n.new("ShaderNodeTexImage")
        t.image = bpy.data.images.load(os.path.join(TEX, imagen))
        m.node_tree.links.new(t.outputs["Color"], b.inputs["Base Color"])
        if emision:
            m.node_tree.links.new(t.outputs["Color"], b.inputs["Emission Color"])
            b.inputs["Emission Strength"].default_value = emision
    return m


def material_taza(imagen):
    """Cerámica esmaltada con el diseño envuelto (mapeo cilíndrico por coordenadas del objeto)."""
    m = material("taza_" + (imagen or "lisa"), (1, 1, 1, 1), 0.32, capa=1.0)
    if not imagen:
        return m
    n, l = m.node_tree.nodes, m.node_tree.links
    coord = n.new("ShaderNodeTexCoord")
    sep = n.new("ShaderNodeSeparateXYZ")
    menos_y = n.new("ShaderNodeMath"); menos_y.operation = "MULTIPLY"; menos_y.inputs[1].default_value = -1
    ang = n.new("ShaderNodeMath"); ang.operation = "ARCTAN2"
    u = n.new("ShaderNodeMath"); u.operation = "MULTIPLY_ADD"; u.inputs[1].default_value = 1 / (2 * math.pi); u.inputs[2].default_value = 0.5
    v = n.new("ShaderNodeMath"); v.operation = "DIVIDE"; v.inputs[1].default_value = 0.095
    comb = n.new("ShaderNodeCombineXYZ")
    tex = n.new("ShaderNodeTexImage")
    tex.image = bpy.data.images.load(os.path.join(TEX, imagen))
    tex.extension = "EXTEND"
    l.new(coord.outputs["Object"], sep.inputs[0])
    l.new(sep.outputs["Y"], menos_y.inputs[0])
    # ARCTAN2 = atan2(inputs[0], inputs[1]); atan2(x, -y) vale 0 al frente (-Y)
    l.new(sep.outputs["X"], ang.inputs[0])
    l.new(menos_y.outputs[0], ang.inputs[1])
    l.new(ang.outputs[0], u.inputs[0])
    l.new(sep.outputs["Z"], v.inputs[0])
    l.new(u.outputs[0], comb.inputs["X"])
    l.new(v.outputs[0], comb.inputs["Y"])
    l.new(comb.outputs[0], tex.inputs["Vector"])
    l.new(tex.outputs["Color"], n.get("Principled BSDF").inputs["Base Color"])
    return m


# ───────── utilidades de objetos ─────────
def objeto_de(bm, nombre, mats, suave=True):
    malla = bpy.data.meshes.new(nombre)
    bm.to_mesh(malla)
    bm.free()
    ob = bpy.data.objects.new(nombre, malla)
    bpy.context.scene.collection.objects.link(ob)
    for m in mats:
        malla.materials.append(m)
    if suave:
        bpy.context.view_layer.objects.active = ob
        ob.select_set(True)
        bpy.ops.object.shade_auto_smooth(angle=math.radians(35))
        ob.select_set(False)
    return ob


def caja(nombre, tam, pos, mat, bisel=0.004, segmentos=4, rot=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts:
        v.co = Vector((v.co.x * tam[0], v.co.y * tam[1], v.co.z * tam[2]))
    ob = objeto_de(bm, nombre, [mat], suave=False)
    if bisel:
        b = ob.modifiers.new("bisel", "BEVEL")
        b.width = bisel
        b.segments = segmentos
        b.limit_method = "ANGLE"
    ob.location = pos
    ob.rotation_euler = rot
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    bpy.ops.object.shade_smooth()
    ob.select_set(False)
    return ob


def plano_imagen(nombre, ancho, alto, pos, mat, rot=(0, 0, 0)):
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new()
    vs = [bm.verts.new((x * ancho / 2, y * alto / 2, 0)) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    f = bm.faces.new(vs)
    for loop, (a, b) in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))):
        loop[uv].uv = (a, b)
    ob = objeto_de(bm, nombre, [mat], suave=False)
    ob.location = pos
    ob.rotation_euler = rot
    return ob


def taza(pos, giro=0.0, imagen="taza.png", interior=CORAL, asa_color=(1, 1, 1, 1)):
    """Taza de 11 oz real (82 × 95 mm): perfil girado con pie, labio redondeado y asa en C."""
    padre = bpy.data.objects.new("taza", None)
    bpy.context.scene.collection.objects.link(padre)
    R = 0.041
    perfil = [(0.0005, 0.004), (0.035, 0.004), (0.0362, 0.0012), (0.0385, 0.0), (0.0402, 0.0008), (R, 0.0035),
              (R, 0.0925), (0.0407, 0.0943), (0.0398, 0.095), (0.0389, 0.0943), (0.0385, 0.0925),
              (0.0385, 0.012), (0.037, 0.0095), (0.034, 0.0088), (0.0005, 0.0088)]
    bm = bmesh.new()
    vs = [bm.verts.new((x, 0, z)) for x, z in perfil]
    for a, b in zip(vs, vs[1:]):
        bm.edges.new((a, b))
    bmesh.ops.spin(bm, geom=bm.verts[:] + bm.edges[:], axis=(0, 0, 1), cent=(0, 0, 0), angle=2 * math.pi, steps=128, use_merge=True)
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-5)
    for f in bm.faces:
        c = f.calc_center_median()
        if math.hypot(c.x, c.y) < 0.0388 and c.z > 0.0086:
            f.material_index = 1
    cuerpo = objeto_de(bm, "taza_cuerpo", [material_taza(imagen), material("interior", interior, 0.3, capa=1.0)])
    cuerpo.parent = padre

    curva = bpy.data.curves.new("asa", "CURVE")
    curva.dimensions = "3D"
    curva.bevel_depth = 0.0052
    curva.bevel_resolution = 6
    s = curva.splines.new("NURBS")
    pts = [(0.039, 0, 0.081), (0.053, 0, 0.083), (0.066, 0, 0.071), (0.0685, 0, 0.049), (0.063, 0, 0.028), (0.051, 0, 0.018), (0.039, 0, 0.02)]
    s.points.add(len(pts) - 1)
    for p, c in zip(s.points, pts):
        p.co = (*c, 1)
    s.order_u = 4
    s.use_endpoint_u = True
    asa = bpy.data.objects.new("asa", curva)
    bpy.context.scene.collection.objects.link(asa)
    asa.data.materials.append(material("asa", asa_color, 0.32, capa=1.0))
    asa.scale = (1, 0.78, 1)
    asa.parent = padre
    padre.location = pos
    padre.rotation_euler = (0, 0, giro)
    return padre


# ───────── estudio ─────────
def estudio():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = 24 if RAPIDO else 96
    sc.cycles.use_adaptive_sampling = True
    sc.cycles.use_denoising = True
    sc.render.resolution_x, sc.render.resolution_y = (640, 480) if RAPIDO else (1440, 1080)
    sc.render.image_settings.file_format = "PNG"
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.look = "AgX - Punchy"
    sc.view_settings.exposure = -1.0

    mundo = bpy.data.worlds.new("mundo")
    mundo.use_nodes = True
    mundo.node_tree.nodes["Background"].inputs["Color"].default_value = lin("#EDEBE4")
    mundo.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.08
    sc.world = mundo

    # Fondo crema sin costura: piso que sube en curva hacia la pared
    bm = bmesh.new()
    perfil = [(-3.0, 0.0)] + [(0.6 + 0.5 * math.sin(t * math.pi / 2 / 16), 0.5 - 0.5 * math.cos(t * math.pi / 2 / 16)) for t in range(17)] + [(1.1, 3.0)]
    filas = []
    for y, z in perfil:
        filas.append((bm.verts.new((-4, y, z)), bm.verts.new((4, y, z))))
    for (a1, b1), (a2, b2) in zip(filas, filas[1:]):
        bm.faces.new((a1, b1, b2, a2))
    objeto_de(bm, "fondo", [material("fondo", lin("#EFE9DC"), 0.85)])

    objetivo = bpy.data.objects.new("objetivo", None)
    sc.collection.objects.link(objetivo)

    def luz(nombre, pos, potencia, tam, color=(1, 1, 1)):
        d = bpy.data.lights.new(nombre, "AREA")
        d.energy, d.size, d.color = potencia, tam, color
        ob = bpy.data.objects.new(nombre, d)
        sc.collection.objects.link(ob)
        ob.location = pos
        c = ob.constraints.new("TRACK_TO")
        c.target = objetivo
        return ob

    luz("principal", (-1.1, -0.6, 0.85), 120, 0.45, (1.0, 0.96, 0.9))
    luz("relleno", (1.3, -0.9, 0.5), 9, 1.6, (0.93, 0.96, 1.0))
    luz("contra", (0.5, 1.0, 1.0), 35, 0.8)
    return sc, objetivo


def camara(sc, objetivo, mira, distancia, elevacion=26, azimut=-22, lente=70):
    objetivo.location = mira
    cam = bpy.data.cameras.new("cam")
    cam.lens = lente
    cam.dof.use_dof = True
    cam.dof.focus_object = objetivo
    cam.dof.aperture_fstop = 5.6
    ob = bpy.data.objects.new("cam", cam)
    sc.collection.objects.link(ob)
    e, a = math.radians(elevacion), math.radians(azimut)
    ob.location = Vector(mira) + Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))) * distancia
    c = ob.constraints.new("TRACK_TO")
    c.target = objetivo
    sc.camera = ob


def guardar(sc, n):
    sc.render.filepath = os.path.join(SALIDA, f"paso-{n}.png")
    bpy.ops.render.render(write_still=True)
    print("LISTO paso", n)


# ───────── escenas ─────────
def gorra(pos, giro):
    padre = bpy.data.objects.new("gorra", None)
    bpy.context.scene.collection.objects.link(padre)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=64, v_segments=32, radius=1)
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, 0), plane_no=(0, 0, 1), clear_inner=True)
    for v in bm.verts:
        v.co = Vector((v.co.x * 0.092, v.co.y * 0.1, v.co.z * 0.1))
    # Corte limpio entre el frente blanco y la red de color
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, -0.03, 0), plane_no=(0, 1, 0))
    for f in bm.faces:
        f.material_index = 0 if f.calc_center_median().y < -0.03 else 1
    copa = objeto_de(bm, "copa", [material("frente", (1, 1, 1, 1), 0.7), material("red", VERDE, 0.9)])
    m = copa.modifiers.new("grosor", "SOLIDIFY"); m.thickness = 0.002
    copa.parent = padre
    boton = caja("boton", (0.012, 0.012, 0.006), (0, 0, 0.1), material("boton", VERDE, 0.6), bisel=0.005)
    boton.parent = padre
    # Visera: media corona elíptica al frente, que cae un poco hacia los costados
    bm = bmesh.new()
    n = 32
    afuera, adentro = [], []
    for i in range(n + 1):
        t = math.pi * i / n
        afuera.append(bm.verts.new((0.098 * math.cos(t), -0.175 * math.sin(t), 0)))
        adentro.append(bm.verts.new((0.09 * math.cos(t), -0.098 * math.sin(t), 0)))
    for i in range(n):
        bm.faces.new((adentro[i], afuera[i], afuera[i + 1], adentro[i + 1]))
    for v in bm.verts:
        v.co.z = -2.2 * v.co.x ** 2
    visera = objeto_de(bm, "visera", [material("visera", (1, 1, 1, 1), 0.6)])
    m = visera.modifiers.new("grosor", "SOLIDIFY"); m.thickness = 0.003
    visera.location = (0, 0.0, 0.004)
    visera.rotation_euler = (math.radians(-6), 0, 0)
    visera.parent = padre
    padre.location = pos
    padre.rotation_euler = (0, 0, giro)
    return padre


def escena_1():
    sc, obj = estudio()
    taza((0.0, 0.0, 0), math.radians(-18))
    remera_doblada((0.27, 0.14), math.radians(-24), 0.0075)
    pad = caja("mousepad", (0.22, 0.18, 0.003), (-0.2, 0.1, 0.0016), material("base_pad", lin("#2a2a2a"), 0.9), bisel=0.006, rot=(0, 0, math.radians(14)))
    cara = plano_imagen("cara_pad", 0.208, 0.168, (0, 0, 0.0016), material("cara_pad", (1, 1, 1, 1), 0.7, imagen="cara.png"))
    cara.parent = pad
    for i, (x, y, r) in enumerate(((-0.13, -0.12, 8), (-0.06, -0.15, -12))):
        im = caja(f"iman{i}", (0.06, 0.06, 0.003), (x, y, 0.0016), material(f"base_iman{i}", lin("#2a2a2a"), 0.9), bisel=0.002, rot=(0, 0, math.radians(r)))
        c = plano_imagen(f"cara_iman{i}", 0.058, 0.058, (0, 0, 0.0016), material(f"cara_iman{i}", (1, 1, 1, 1), 0.35, capa=0.6, imagen="cara.png"))
        c.parent = im
    camara(sc, obj, (0.03, 0.03, 0.04), 1.0, elevacion=22, azimut=-14)
    guardar(sc, 1)


def escena_2():
    sc, obj = estudio()
    tel = caja("celular", (0.075, 0.156, 0.008), (-0.03, 0, 0.0042), material("carcasa", lin("#1e2221"), 0.35, metal=0.6), bisel=0.008, segmentos=8, rot=(0, 0, math.radians(18)))
    pant = plano_imagen("pantalla", 0.069, 0.148, (0, 0, 0.0041), material("pantalla", (0, 0, 0, 1), 0.05, imagen="pantalla.png", emision=2.6))
    pant.parent = tel
    taza((0.13, 0.05, 0), math.radians(-30), imagen=None)
    camara(sc, obj, (0.045, 0.02, 0.035), 0.72, elevacion=40, azimut=-16)
    guardar(sc, 2)


def plancha(pos, giro, bisagra=0.17):
    padre = bpy.data.objects.new("plancha", None)
    bpy.context.scene.collection.objects.link(padre)
    negro = material("plancha_negro", lin("#202322"), 0.45, capa=0.3)
    goma = material("goma", lin("#3b3f3e"), 0.95)
    alu = material("aluminio", (0.82, 0.82, 0.84, 1), 0.28, metal=1.0)
    partes = [
        caja("base", (0.42, 0.40, 0.055), (0, 0, 0.0275), negro, bisel=0.008),
        caja("cama", (0.38, 0.30, 0.012), (0, -0.03, 0.061), goma, bisel=0.004),
        caja("columna", (0.09, 0.07, 0.17), (0, 0.17, 0.11), negro, bisel=0.01),
        caja("tablero", (0.13, 0.012, 0.04), (0, -0.2, 0.03), material("tablero", lin("#111413"), 0.2), bisel=0.003),
    ]
    # Pantallita con la temperatura
    txt = bpy.data.curves.new("temp", "FONT")
    txt.body = "200°C"
    txt.size = 0.018
    txt.align_x = "CENTER"
    t = bpy.data.objects.new("temp", txt)
    bpy.context.scene.collection.objects.link(t)
    t.data.materials.append(material("led", CORAL, 0.4))
    t.data.materials[0].node_tree.nodes["Principled BSDF"].inputs["Emission Color"].default_value = CORAL
    t.data.materials[0].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 6
    t.location = (0, -0.2065, 0.024)
    t.rotation_euler = (math.radians(90), 0, 0)
    partes.append(t)
    # Placa caliente abierta, con bisagra atrás
    tapa = bpy.data.objects.new("tapa", None)
    bpy.context.scene.collection.objects.link(tapa)
    tapa.location = (0, 0.15, bisagra)
    for p in (
        caja("placa", (0.38, 0.30, 0.03), (0, -0.17, -0.02), alu, bisel=0.004),
        caja("carcasa", (0.32, 0.24, 0.045), (0, -0.16, 0.017), negro, bisel=0.012),
        caja("brazo", (0.05, 0.22, 0.03), (0, -0.30, 0.03), negro, bisel=0.008),
    ):
        p.parent = tapa
    bpy.ops.mesh.primitive_cylinder_add(radius=0.014, depth=0.2, location=(0, -0.42, 0.045), rotation=(0, math.radians(90), 0))
    mango = bpy.context.active_object
    mango.data.materials.append(material("mango", lin("#121413"), 0.6))
    bpy.ops.object.shade_smooth()
    mango.parent = tapa
    tapa.rotation_euler = (math.radians(-38), 0, 0)
    for p in partes + [tapa]:
        p.parent = padre
    padre.location = pos
    padre.rotation_euler = (0, 0, giro)
    return padre


def remera_doblada(pos, giro, z):
    """Remera doblada como en un local: cuerpo, la capa de arriba con las mangas dobladas y el cuello."""
    tela = material("remera", (1, 1, 1, 1), 0.92)
    tela.node_tree.nodes["Principled BSDF"].inputs["Sheen Weight"].default_value = 0.5
    r = caja("remera", (0.23, 0.27, 0.014), (pos[0], pos[1], z), tela, bisel=0.007, segmentos=6, rot=(0, 0, giro))
    arriba = caja("capa", (0.2, 0.25, 0.01), (0, -0.006, 0.011), tela, bisel=0.005, segmentos=6)
    arriba.parent = r
    c = plano_imagen("estampa", 0.14, 0.115, (0, -0.01, 0.0162), material("estampa", (1, 1, 1, 1), 0.9, imagen="cara.png"))
    c.parent = r
    bpy.ops.mesh.primitive_torus_add(major_radius=0.04, minor_radius=0.006, major_segments=64, minor_segments=16, location=(0, 0.1, 0.0165))
    cuello = bpy.context.active_object
    cuello.scale = (1, 0.62, 0.55)
    hueco = plano_imagen("hueco", 0.074, 0.044, (0, 0.1, 0.0163), material("hueco", lin("#d8d6d0"), 0.95))
    hueco.parent = r
    cuello.data.materials.append(tela)
    bpy.ops.object.shade_smooth()
    cuello.parent = r
    return r


def escena_3():
    sc, obj = estudio()
    plancha((0.0, 0.0, 0), math.radians(-8))
    remera_doblada((0.0, -0.035), math.radians(-8), 0.078)
    taza((0.32, -0.08, 0), math.radians(-30))
    camara(sc, obj, (0.05, -0.02, 0.1), 1.35, elevacion=24, azimut=-20)
    guardar(sc, 3)


def escena_4():
    sc, obj = estudio()
    kraft = material("kraft", lin("#C8A27A"), 0.8)
    cinta = material("cinta", CORAL, 0.5)
    caja_envio = caja("caja", (0.24, 0.19, 0.12), (0.02, 0.06, 0.06), kraft, bisel=0.003, rot=(0, 0, math.radians(-10)))
    for nombre, tam, pos in (("cinta_arriba", (0.045, 0.194, 0.002), (0, 0, 0.0605)), ("cinta_frente", (0.045, 0.002, 0.07), (0, -0.0955, 0.025))):
        c = caja(nombre, tam, pos, cinta, bisel=0.0008)
        c.parent = caja_envio
    etiqueta = caja("etiqueta", (0.07, 0.05, 0.0008), (0.07, 0.03, 0.0606), material("etiqueta", (1, 1, 1, 1), 0.7), bisel=0.0004)
    etiqueta.parent = caja_envio
    taza((-0.14, -0.08, 0), math.radians(-24))
    camara(sc, obj, (-0.04, -0.01, 0.06), 0.95, elevacion=22, azimut=-18)
    guardar(sc, 4)


def escena_5():
    """Póster del hero: la taza sola, fondo transparente con su sombra; la misma vista que la 3D."""
    sc, obj = estudio()
    sc.render.film_transparent = True
    sc.render.resolution_x = sc.render.resolution_y = 500 if RAPIDO else 1100
    bpy.data.objects["fondo"].is_shadow_catcher = True
    taza((0, 0, 0), math.radians(28), asa_color=CORAL)
    sc.view_settings.exposure = -0.45
    camara(sc, obj, (0, 0, 0.0475), 0.40, elevacion=19.5, azimut=0, lente=62.8)
    sc.camera.data.dof.use_dof = False
    sc.render.filepath = os.path.join(SALIDA, "..", "taza-hero.png")
    bpy.ops.render.render(write_still=True)
    print("LISTO taza")


if __name__ == "__main__":
    for n in PASOS:
        {1: escena_1, 2: escena_2, 3: escena_3, 4: escena_4, 5: escena_5}[n]()
