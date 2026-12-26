"""Gorra trucker y almohadón para el visor y el estudio del catálogo.
Desde web ejecutar C:\\blender.exe -b --python scripts/modelos/accesorios.py
"""
from math import sin, cos, sqrt, pi, tau
from pathlib import Path
import sys
import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from mallas import superficie, perfil, cordon, suave, campana, exportar, WEB


def red():
    # Tesela de opacidad para los dos motores. Dos hileras de orificios alternados.
    mapa = bpy.data.images.new("red", width=64, height=96, alpha=False)
    pixeles = []
    for j in range(96):
        for i in range(64):
            r = min(((i-16+32)%64-32)**2 + ((j-24+48)%96-48)**2,
                    ((i-48+32)%64-32)**2 + ((j-72+48)%96-48)**2)
            pixeles.extend([suave((sqrt(r)-20)/4)]*3+[1])
    mapa.pixels = pixeles
    mapa.filepath_raw = str(WEB / "public/modelos/red.png")
    mapa.file_format = 'PNG'
    mapa.save()


def gorra():
    angulo = 1.13

    def copa(t,v):
        x,y,z = perfil([(90,5,100),(91,28,102),(90,53,101),(87,73,97),
                        (80,90,89),(69,103,75),(51,113,55),(28,119,30),(.2,121,.2)],v)
        frente = max(0,cos(t))
        hueco = sqrt(max(0,1-((t-pi)/.42)**2))
        y += 42*hueco*(1-suave(v/.55)) + 13*frente**4*(1-v)**2
        costura = 1+.012*sin(pi*v)*cos(6*t)
        return Vector((x*sin(t)*costura,y,z*cos(t)*costura))

    superficie("Frente","cuerpo",48,28,lambda u,v:copa((2*u-1)*angulo,v))
    arco = tau-2*angulo
    superficie("Red","red",112,36,lambda u,v:copa(angulo+arco*u,v),
               uv=lambda u,v:(u*104,v*28))
    for i in range(5):
        t = angulo + i*arco/4
        cordon("Union paneles","banda",lambda v:copa(t,v),2.25,32,8)
    cordon("Ribete","banda",lambda u:copa(angulo+arco*u,0),2.35,140,8)
    cordon("Frente inferior","costura",lambda u:copa((2*u-1)*angulo,.026),.56)
    superficie("Sudadera","banda",80,4,lambda u,v:copa((2*u-1)*(pi-.41),0)+
               Vector((-2*sin((2*u-1)*(pi-.41)),13*v,-2*cos((2*u-1)*(pi-.41)))))
    superficie("Regulador","banda",24,3,lambda u,v:copa(pi+.51*(2*u-1),0)*Vector((1,0,1))+Vector((0,4+14*v,0)))
    for i in range(-3,4):
        cordon("Broche","banda",lambda u: (i*9+2*cos(tau*u),11+2*sin(tau*u),-101+i*i*.5),1.2,12)
    superficie("Boton","banda",28,10,lambda u,v:(7*sin(tau*u)*sin(pi*v),121-4*cos(pi*v),7*cos(tau*u)*sin(pi*v)))

    # Visera de doble cara. El borde unido a la copa sigue el mismo arco que el panel.
    def visera(u,v):
        a = 2*u-1
        raiz = copa(a*angulo,0)
        x = raiz.x*(1+.055*sin(pi*v))
        y = raiz.y + v*(3-5*a*a) - v*v*(9-6*a*a)
        z = raiz.z*(1-v) + (77+101*sqrt(max(0,1-a*a)))*v
        return Vector((x,y,z))
    for cara in [0,1]:
        superficie("Visera","tejido",72,10,lambda u,v:visera(u,v)+Vector((0,-4*cara,0)),cara==0)
    for borde in [lambda t:visera(t,1),lambda t:visera(0,t),lambda t:visera(1,t),lambda t:visera(t,0)]:
        superficie("Canto","canale",72,3,lambda u,v:borde(u)+Vector((0,-4*v,0)))
        for h in [0,-4]:
            cordon("Bies","canale",lambda t:borde(t)+Vector((0,h,0)),.63,72)
    for i in range(6):
        cordon("Pespunte","costura",lambda t:visera(t,.94-i*.065)+Vector((0,.12,0)),.35,72)


def almohadon():
    def funda(u,v,lado):
        a,b = 2*u-1,2*v-1
        x = 194*a*(1-.092*(1-b*b))
        y = 191*b*(1-.071*(1-a*a))
        y -= 8*suave(-b)*(1-a*a)
        y = max(-184,y)
        borde = (1-a*a)*(1-b*b)
        pliegues = 0
        for s,t in [(a,b),(b,-a)]:
            for p,k in [(-.88,.42),(-.67,.64),(-.33,.22),(.21,.35),(.63,.6),(.86,.34)]:
                q = (s-p+k*(1-abs(t))*sin(p*8+lado*t))/(.026+.1*(1-abs(t)))
                pliegues += (3.5*campana(q-1.4)-6*campana(q))*campana((1-abs(t)-.07)/.16)
        z = 86*borde**.45 + pliegues*suave(borde/.09)
        return Vector((x,y,lado*z+3*sin(4*a+2*b)+2*cos(6*b-3*a)))

    for lado in [1,-1]:
        superficie("Frente" if lado==1 else "Espalda","cuerpo",68,68,
                   lambda u,v:funda(u,v,lado),lado<0)
    for i in [0,1]:
        cordon("Vivo","canale",lambda u:funda(u,i,1),2.75,68,8)
        cordon("Vivo","canale",lambda v:funda(i,v,1),2.75,68,8)


if __name__ == "__main__":
    for nombre,modelo in [("gorra",gorra),("almohadon",almohadon)]:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        modelo()
        exportar(nombre)
    red()
