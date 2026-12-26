"""Superficies paramétricas del catálogo y del visor. Coordenadas en mm, X derecha, Y arriba, Z frente."""
from math import cos, sin, tau, exp
from pathlib import Path

import bpy
from mathutils import Vector

WEB = Path(__file__).resolve().parents[2]


def suave(t):
    t = max(0, min(1, t))
    return t*t*(3-2*t)


def campana(t):
    return exp(-t*t)


def perfil(tabla, t):
    """Interpolación cúbica entre secciones equidistantes."""
    x = min(max(t, 0), 1) * (len(tabla)-1)
    i = min(int(x), len(tabla)-2)
    s = x-i
    a, b, c, d = (Vector(tabla[min(max(j, 0), len(tabla)-1)]) for j in range(i-1, i+3))
    return b + 0.5*s*((c-a) + s*((2*a-5*b+4*c-d) + s*(3*(b-c)+d-a)))


def superficie(nombre, material, nu, nv, punto, invertir=False, uv=None):
    vertices, caras = [], []
    for j in range(nv+1):
        for i in range(nu+1):
            x, y, z = punto(i/nu, j/nv)
            vertices.append((x/1000, -z/1000, y/1000))
            if i and j:
                k = len(vertices)-1
                cara = (k-nu-2, k-nu-1, k, k-1)
                caras.append(cara[::-1] if invertir else cara)
    mesh = bpy.data.meshes.new(nombre)
    mesh.from_pydata(vertices, [], caras)
    mesh.update()
    for p in mesh.polygons:
        p.use_smooth = True
    if uv:
        capa = mesh.uv_layers.new()
        for l in mesh.loops:
            j, i = divmod(l.vertex_index, nu+1)
            capa.data[l.index].uv = uv(i/nu, j/nv)
    ob = bpy.data.objects.new(nombre, mesh)
    bpy.context.scene.collection.objects.link(ob)
    if isinstance(material, str):
        mat = bpy.data.materials.get(material) or bpy.data.materials.new(material)
        mat.diffuse_color = (0.94, 0.94, 0.94, 1)
        mat.use_backface_culling = False
    else:
        mat = material
    mesh.materials.append(mat)
    return ob


def cordon(nombre, material, camino, radio, pasos=48, lados=6):
    """Barrido con transporte paralelo para evitar torsiones en curvas cerradas."""
    centros = [Vector(camino(i/pasos)) for i in range(pasos+1)]
    ejes = []
    a = Vector((0, 0, 1))
    for i in range(pasos+1):
        t = (centros[min(pasos, i+1)] - centros[max(0, i-1)]).normalized()
        if abs(t.dot(a)) > 0.999:
            a = t.orthogonal()
        b = t.cross(a).normalized()
        a = b.cross(t).normalized()
        ejes.append((a, b))

    def tubo(u, v):
        i = round(v*pasos)
        a, b = ejes[i]
        r = radio(v) if callable(radio) else radio
        return centros[i] + r*(a*cos(tau*u) + b*sin(tau*u))
    return superficie(nombre, material, lados, pasos, tubo)


def exportar(tipo):
    ruta = WEB / "public" / "modelos" / (tipo + ".glb")
    bpy.ops.export_scene.gltf(filepath=str(ruta), export_format="GLB", export_yup=True,
                              export_normals=True, export_texcoords=True, export_cameras=False)
    print("GLB", ruta, flush=True)
