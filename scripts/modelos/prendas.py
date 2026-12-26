"""Moldería compartida entre Blender y Three.js.
Desde web ejecutar C:\\blender.exe -b --python scripts/modelos/prendas.py
"""
import sys
from pathlib import Path
from math import cos, sin, pi, tau, sqrt
import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from mallas import superficie, cordon, perfil, suave, campana, exportar


def prenda(buzo):
    ancho = 265 if buzo else 238
    escote = 0.4
    bajo = -278 if buzo else -338
    sisa = 0.65

    def panel(u, v, lado=1):
        a = abs(u)
        cuello = sqrt(max(0, 1-(a/escote)**2))
        cima = 340 - (70 if lado == 1 else 19)*cuello - 46*max(0, (a-escote)/(1-escote))
        caida = 5*sin(5*u+0.8) + 3*sin(10*u-0.8) + 5*u*u
        y = bajo + (cima-bajo)*v + caida*(1-v)**5
        b = suave((v-sisa)/(1-sisa))
        cintura = (18*campana(v/0.052) if buzo else -4*(1-v)**2)
        x = u*(ancho - cintura - 8*sin(pi*v) - 12*b) + 2.5*a**3*sin(v*12+u)
        volumen = (81 if buzo else 62) + 10*sin(v*4-1.4)
        borde = max(0, 1-a**5)**0.47
        profundidad = volumen*borde
        # Pliegues radiales entre la axila y el pecho, y pliegues largos en la caída.
        arrugas = 0
        for centro, fase, amplitud in [(-.84,1,11),(-.64,4,9),(-.42,2,6),(-.13,3,5),
                                        (.28,4,7),(.56,1,8),(.76,3,12),(.91,2,9)]:
            q = (u-centro-.057*sin(fase+6*v)-.09*centro*(v-.5)) / (.064+.027*v)
            arrugas += amplitud*(campana(q)-.7*campana(q+1.35))*(.49+.43*cos(6*v+fase))
        diagonal = (v-.645-(.33+u*.083)*(1-a))/.034
        arrugas += (7*campana(diagonal)-6*campana(diagonal+1.45))*suave((a-.34)/.55)
        if buzo:
            w = (v-.057-.035*sin(7*u+1))/.032
            arrugas += (6*campana(w)-4*campana(w+1.3))*(.23+1.4*a)
        profundidad += borde*arrugas
        # El último tramo del panel se abre para coser las mangas.
        profundidad += (58 if buzo else 47)*a**9*sin(pi*max(0,(v-sisa)/(1-sisa)))**.7
        profundidad *= 1-suave((v-.82)/.18)*(1-cuello)
        profundidad += 5*campana((v-.95)/.065)*campana((a-.47)/.12) * (1-v)*15
        return Vector((x, y, lado*profundidad))

    for lado in [1, -1]:
        superficie("Frente" if lado == 1 else "Espalda", "cuerpo", 80, 60,
                   lambda u,v: panel(2*u-1,v,lado), lado < 0)
        if not buzo:
            for v in [.025, .032]:
                cordon("Pespunte", "costura", lambda t: panel(2*t-1,v,lado), .78, 80)
        else:
            def cintura(u,v):
                x,y,z = panel(2*u-1,0,lado)
                return x*(.954+.046*v), y-61*(1-v), z*(.86+.14*v)+lado*2*sin(pi*v)
            superficie("Cintura", "canale", 80, 7, cintura, lado < 0)
            cordon("Union cintura", "costura", lambda u: cintura(u,1), 1.7,80)

        def cuello(u,v):
            t = pi*u
            p = panel(-escote*cos(t), 1, lado)
            return p + Vector((13*v*cos(t), (3+14*sin(t))*v, lado*(1.6*sin(t)+sin(pi*v))))
        superficie("Cuello", "canale", 48, 6, cuello, lado < 0)
        for v in (0, 1):
            cordon("Ribete", "costura", lambda t: cuello(t,v), 1.65)
        for signo in [-1,1]:
            manga(panel, sisa, signo, lado, buzo)

    if buzo:
        bolsillo(panel)
        capucha()
    else:
        superficie("Etiqueta", "etiqueta", 8, 3, lambda u,v: (-22+44*u, 298+24*v, -58+3*v))


def manga(panel, sisa, signo, lado, buzo):
    def forma(u,v):
        raiz = panel(signo, sisa+(1-sisa)*u, lado)
        a = cos(pi*u)
        h = sin(pi*u)
        if buzo:
            cx,cy,rx,ry,rz = perfil([(273,179,42,102,59),(304,126,68,65,67),
                                      (333,35,76,39,67),(351,-59,75,26,62),
                                      (364,-149,69,18,58),(366,-217,67,13,54),
                                      (360,-264,52,10,45)], v)
            q = 32*v+4*u+signo*.65+1.8*sin(8*u+3*v)
            pliegue = (5*sin(q)+3*sin(1.77*q))*suave((v-.26)/.47)*suave((1-v)*14)
        else:
            cx,cy = 250+72*v, 195-96*v
            rx,ry,rz = 47+11*v, 94-20*v, 53-12*v
            pliegue = 3*sin(13*v+7*u)*sin(pi*v)
        d = 7*sin(4*pi*u+2*v+signo)+pliegue
        fin = Vector((signo*(cx-a*(rx+pliegue)),cy-ry*a+pliegue*.35, lado*h*(rz+d)))
        return raiz.lerp(fin, suave(v/(.32 if buzo else .53)))

    superficie("Manga","tejido",21,40 if buzo else 16,forma,signo > 0 if lado==1 else signo < 0)
    cordon("Sisa","costura",lambda u: forma(u,0),1.35,21)
    if buzo:
        def puno(u,v):
            p = forma(u,1)
            return (p.x-signo*13*v+signo*cos(pi*u)*6*v, p.y-64*v, p.z*(1-.14*v))
        superficie("Puno","canale",21,6,puno,signo==lado)
        cordon("Remate","costura",lambda u:puno(u,0),1.6,21)
    else:
        for v in [.89,.92]:
            cordon("Dobladillo","costura",lambda u:forma(u,v),.82,21)


def bolsillo(panel):
    def forma(u,v):
        a = 2*u-1
        x = a*(176-79*suave((v-.25)/.8))
        y = -251+160*v-4*cos(a*pi/2)
        # Recuperar la profundidad del delantero bajo la pieza superpuesta.
        s = x/260
        t = (y+278)/600
        for _ in range(3):
            p = panel(s,t)
            s += (x-p.x)/260
            t += (y-p.y)/600
        return Vector((x,y,p.z+7+sin(pi*v)*(10+7*a*a)+2*sin(8*a)))
    superficie("Bolsillo","tejido",36,20,forma)
    for a in [0,1]:
        cordon("Boca","canale",lambda v:forma(a,v),3,30)
        cordon("Pespunte bolsillo","costura",lambda v:forma(.035+.93*a,v),1,30)
        cordon("Union bolsillo","costura",lambda u:forma(u,a),1.35,36)


def capucha():
    # Capucha en reposo, con la abertura volcada hacia el pecho y el fondo caído atrás.
    def forma(u,v):
        t = tau*u
        c,s = cos(t),sin(t)
        x,y,z,r,h = perfil([(94,294,-7,73,19),(141,326,-15,113,46),
                            (151,369,-27,136,83),(137,407,-32,152,126),
                            (115,425,-28,146,146),(107,418,-29,139,144)],v)
        onda = sin(3*t+10*v)+.45*sin(6*t-8*v)
        return Vector(((x+4*onda)*s, y-h*(.5*c+.5*c**3)*(.7+.3*c)+4*onda, z+(r+7*onda)*c))
    superficie("Capucha","tejido",80,28,forma)
    cordon("Cordoncillo capucha","canale",lambda t:forma(t,.94),5,80,9)
    cordon("Costura capucha","costura",lambda t:forma(t,.78),1.5,80)
    for signo in [-1,1]:
        p = forma(signo*.046,.84)
        p.z += 5
        cordon("Ojal","metal",lambda t:p+Vector((7*cos(tau*t),7*sin(tau*t),0)),1.9,24)
        def cinta(v):
            return perfil([p,(p.x+signo*12,p.y-9,p.z+16),(signo*58,249,128),
                           (signo*97,207,118),(signo*118,152,107),
                           (signo*120,85+14*signo,99)], v)
        cordon("Cordon","canale",cinta,4.3,50,9)
        cordon("Puntera","metal",lambda v:cinta(.90+.10*v),4.65,6,10)


if __name__ == "__main__":
    for tipo in ("remera","buzo"):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        prenda(tipo == "buzo")
        exportar(tipo)
