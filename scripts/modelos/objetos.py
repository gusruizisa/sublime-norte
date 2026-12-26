"""Cerámica y placas de impresión. Los tamaños y radios siguen a los del personalizador."""
from math import cos, sin, pi, tau
import bpy
import bmesh
from mathutils import Vector

from mallas import perfil, superficie, cordon
import como_funciona as cf


def taza():
    seccion = [(.01,2.8),(31,2.8),(33,2.65),(34,1.6),(34.4,.5),(34.9,0),(36,0),
               (37.3,.2),(38.6,.8),(39.65,1.8),(40.4,3),(40.9,4.5),(41,6),(41,10),
               (41,88),(41,93.3)]
    for i in range(1,15):
        t = pi*i/14
        seccion.append((39.3+1.7*cos(t),93.3+1.7*sin(t)))
    seccion += [(37.6,91),(37.6,16),(37.4,14),(36.8,12),(35.5,10),(33,8.5),(30,8),(.01,8)]
    esmalte = cf.material_taza("taza.png")
    esmalte.node_tree.nodes["Principled BSDF"].inputs["Coat Roughness"].default_value = .105

    def torno(u,v):
        r,h = seccion[round(v*(len(seccion)-1))]
        return r*sin(tau*u),h,r*cos(tau*u)

    cuerpo = superficie("Taza",esmalte,160,len(seccion)-1,torno)
    cuerpo.rotation_euler.z = -.13
    blanco = cf.material("Porcelana", (1,1,1,1),.26,capa=.8,brillo_capa=.11)
    cuerpo.data.materials.append(blanco)
    for p in cuerpo.data.polygons:
        if p.index//160 >= 21:
            p.material_index = 1
    puntos = [(39.6,77,0),(47,78,0),(58,77,0),(67,69,0),(70,56,0),
              (68,42,0),(61,29,0),(50,21,0),(39.6,21,0)]
    asa = cordon("Asa",blanco,lambda t:perfil(puntos,t),lambda t:5.25+2.2*abs(2*t-1)**16,80,24)
    asa.scale.y = 1.19
    asa.rotation_euler.z = .055


def placa(nombre,ancho,alto,grosor,radio,imagen,x,y,angulo,brillo,trama):
    # Anillos concéntricos para que la cara y el bisel compartan contorno y coordenadas UV.
    goma = cf.material("Goma",cf.lin("#202125"),.85)
    cara = cf.material("Impresion",(1,1,1,1),.39 if brillo else .79,capa=.36 if brillo else 0,
                       brillo_capa=.22,imagen=imagen)
    trama(goma,1700,.49)
    if not brillo:
        trama(cara,2600,.32)
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new()
    anterior = []
    for h, margen, impreso in [(0,.36,False),(.12,.1,False),(.36,0,False),
                                (grosor-.57,0,False),(grosor-.5,.1,False),
                                (grosor-.33,.06,True),(grosor-.1,.18,True),(grosor,.39,True)]:
        fila = []
        for i,(sx,sy) in enumerate([(1,1),(-1,1),(-1,-1),(1,-1)]):
            for j in range(13):
                t = (i+j/12)*pi/2
                px = sx*(ancho/2-radio)+(radio-margen)*cos(t)
                py = sy*(alto/2-radio)+(radio-margen)*sin(t)
                fila.append(bm.verts.new((px*.001,py*.001,h*.001)))
        if anterior:
            for i in range(len(fila)):
                p = bm.faces.new((anterior[i-1],anterior[i],fila[i],fila[i-1]))
                p.material_index = int(impreso)
                p.smooth = True
        else:
            bm.faces.new(fila[::-1])
        anterior = fila
    bm.faces.new(fila).material_index = 1
    for p in bm.faces:
        for l in p.loops:
            l[uv].uv = (l.vert.co.x*1000/ancho+.5,l.vert.co.y*1000/alto+.5)
    ob = cf.objeto_de(bm,nombre,[goma,cara],suave=False)
    ob.rotation_euler.z = angulo*pi/180
    ob.location = (x*.001,y*.001,0)


def mousepad(trama):
    placa("Mousepad",220,180,3,12,"cat-mousepad.png",0,0,-7,False,trama)


def imanes(trama):
    for i,(x,y,a) in enumerate([(-39,24,6),(35,36,-12),(3,-36,3)]):
        placa("Iman",60,60,2.5,3,f"cat-iman-{i}.png",x,y,a,True,trama)
