"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { DecalGeometry } from "three/examples/jsm/geometries/DecalGeometry.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { Producto } from "@/lib/productos";
import { montarEscena, type Mando } from "./escena3d";

// Las mallas de Blender vienen en metros. Las plantillas y el visor usan milímetros.
type Props = {
  producto: Producto;
  elegidas: Record<string, string>;
  diseno: HTMLCanvasElement | null;
  ancho: number; // mm del área de impresión
  alto: number;
  version: number;
  circular?: boolean;
  libre?: boolean;
  girando?: boolean;
  mando?: Mando | null;
};

const COLOR_RED: Record<string, number> = { Negra: 0x21242b, Azul: 0x1d4ed8, Roja: 0xc81e1e, Blanca: 0xf2f2f2 };

/** Material para el diseño: se dibuja encima de la superficie sin pelearse con ella. */
function materialDiseno(textura: THREE.Texture) {
  return new THREE.MeshStandardMaterial({
    map: textura, transparent: true, roughness: 0.85,
    polygonOffset: true, polygonOffsetFactor: -4, depthWrite: false,
  });
}

type Textil = "remera" | "buzo" | "gorra" | "almohadon";

// Cada pieza conserva el nombre que recibe en scripts/modelos. Solo los paneles
// imprimibles reciben la proyección, sin tocar cordones, capucha ni mangas.
function textil(
  tipo: Textil, ancho: number, alto: number, textura: THREE.Texture,
  opciones: Record<string, string>, listo: () => void, error: () => void,
) {
  const grupo = new THREE.Group();
  let vivo = true;
  grupo.userData.soltar = () => { vivo = false; };
  new GLTFLoader().load(`/modelos/${tipo}.glb`, ({ scene: cuerpo }) => {
    if (!vivo) {
      liberar(cuerpo);
      return;
    }
    const colorRed = COLOR_RED[opciones["Color de red"]] ?? COLOR_RED.Negra;
    const tonos: Record<string, number> = {
      canale: 0xdad9d6, costura: 0xd1cfc9, etiqueta: 0xc1bfbb, metal: 0x777777,
      banda: colorRed, red: colorRed,
    };
    const materiales = new Set<THREE.MeshStandardMaterial>();
    cuerpo.traverse((o) => {
      if (o instanceof THREE.Mesh) materiales.add(o.material);
    });
    for (const m of materiales) {
      m.color.setHex(tonos[m.name] ?? 0xebeae8);
      m.side = THREE.DoubleSide;
      m.roughness = m.name === "metal" ? 0.3 : 0.88;
      m.metalness = m.name === "metal" ? 0.75 : 0;
      if (m.name === "red") {
        const red = new THREE.TextureLoader().load("/modelos/red.png");
        red.wrapS = red.wrapT = THREE.RepeatWrapping;
        red.anisotropy = 4;
        m.alphaMap = red;
        m.alphaTest = 0.43;
        m.alphaToCoverage = true;
      }
    }
    cuerpo.scale.setScalar(1000);
    if (tipo === "almohadon" && opciones.Relleno === "Solo funda") cuerpo.scale.z = 90;
    grupo.add(cuerpo);
    grupo.updateMatrixWorld(true);
    const proyectar = (atras: boolean) => {
      const panel = cuerpo.getObjectByName(atras ? "Espalda" : "Frente");
      if (!(panel instanceof THREE.Mesh)) return;
      const centro = tipo === "gorra" ? 59 : tipo === "almohadon" ? 0 :
        (atras ? 258 : tipo === "buzo" ? 215 : 240) - alto / 2;
      const geo = new DecalGeometry(panel, new THREE.Vector3(0, centro, 0),
        new THREE.Euler(0, atras ? Math.PI : 0, 0), new THREE.Vector3(ancho, alto, 320));
      grupo.add(new THREE.Mesh(geo, materialDiseno(textura)));
    };
    if (opciones.Estampa !== "Espalda") proyectar(false);
    if (opciones.Estampa === "Espalda" || opciones.Estampa === "Frente y espalda") proyectar(true);
    listo();
  }, undefined, () => { if (vivo) error(); });
  return grupo;
}

function liberar(obj: THREE.Object3D) {
  const materiales = new Set<THREE.MeshStandardMaterial>();
  obj.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.geometry.dispose();
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) materiales.add(m);
  });
  for (const m of materiales) {
    m.alphaMap?.dispose();
    m.map?.dispose();
    m.dispose();
  }
}

/** Mousepad (rectangular o redondo) e imán: placas finas con el diseño de borde a borde. */
function placa(ancho: number, alto: number, grosor: number, textura: THREE.Texture, opciones: { circular: boolean; base: number; radio: number }) {
  const g = new THREE.Group();
  const base = new THREE.MeshStandardMaterial({ color: opciones.base, roughness: 0.9 });
  const iman = grosor === 2.5;
  const blanco = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: iman ? 0.49 : 0.85 });
  const impreso = materialDiseno(textura);
  impreso.roughness = blanco.roughness;
  const s = new THREE.Shape();
  if (opciones.circular) {
    s.absarc(0, 0, ancho / 2, 0, Math.PI * 2, false);
  } else {
    const x = ancho / 2, y = alto / 2, r = opciones.radio;
    s.moveTo(-x + r, -y);
    s.lineTo(x - r, -y);
    s.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false);
    s.lineTo(x, y - r);
    s.absarc(x - r, y - r, r, 0, Math.PI / 2, false);
    s.lineTo(-x + r, y);
    s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false);
    s.lineTo(-x, -y + r);
    s.absarc(-x + r, -y + r, r, Math.PI, 1.5 * Math.PI, false);
  }
  const segmentos = opciones.circular ? 64 : 8;
  // El bisel queda dentro de las medidas de corte.
  function capa(z: number, espesor: number, bisel: number, material: THREE.Material) {
    const geo = new THREE.ExtrudeGeometry(s, {
      curveSegments: segmentos, depth: espesor - 2 * bisel,
      bevelSize: bisel, bevelThickness: bisel, bevelOffset: -bisel, bevelSegments: 3,
    });
    const parte = new THREE.Mesh(geo, material);
    parte.position.z = z + bisel;
    g.add(parte);
  }
  capa(-grosor, grosor - 0.48, 0.18, base);
  capa(-0.48, 0.48, 0.09, blanco);
  // La cara impresa: plano con la misma forma, UV de 0 a 1
  const geo = new THREE.ShapeGeometry(s, segmentos);
  const pos = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + ancho / 2) / ancho, (pos.getY(i) + alto / 2) / alto);
  const cara = new THREE.Mesh(geo, impreso);
  cara.position.z = 0.015;
  g.add(cara);
  g.rotation.x = 0.21;
  return g;
}

export function Producto3D({ producto, elegidas, diseno, ancho, alto, version, circular = false, libre = false, girando = true, mando = null }: Props) {
  const contenedor = useRef<HTMLDivElement>(null);
  const escena = useRef<ReturnType<typeof montarEscena> | null>(null);
  const modelo = useRef<{ obj: THREE.Object3D; textura: THREE.CanvasTexture; lienzo: HTMLCanvasElement } | null>(null);

  useEffect(() => {
    const placaPlana = producto.ilustracion === "iman" || producto.ilustracion === "mousepad";
    const angulo = producto.ilustracion === "gorra" ? -0.56 : placaPlana ? -0.32 : -0.12;
    const e = montarEscena(contenedor.current!, { libre, angulo });
    escena.current = e;
    return () => {
      e.destruir();
      escena.current = null;
      modelo.current = null;
    };
  }, [libre, producto.ilustracion]);

  // Armar el modelo cuando cambian el producto o sus opciones
  const clave = `${producto.slug}|${JSON.stringify(elegidas)}|${ancho}x${alto}|${circular}`;
  useEffect(() => {
    const e = escena.current;
    if (!e) return;
    const lienzo = document.createElement("canvas");
    const textura = new THREE.CanvasTexture(lienzo);
    textura.colorSpace = THREE.SRGBColorSpace;
    textura.anisotropy = e.renderer.capabilities.getMaxAnisotropy();

    let obj: THREE.Object3D;
    switch (producto.ilustracion) {
      case "remera":
      case "buzo":
      case "gorra":
      case "almohadon":
        obj = textil(producto.ilustracion, ancho, alto, textura, elegidas,
          () => e.encuadrarObjeto(obj), () => {
            // Conservar la vista de la estampa si falla la descarga de la malla.
            obj.add(placa(ancho, alto, 1, textura, { circular: false, base: 0xffffff, radio: 1 }));
            e.encuadrarObjeto(obj);
          });
        break;
      case "iman":
        obj = placa(ancho, alto, 2.5, textura, { circular: false, base: 0x2a2a2a, radio: 3 });
        break;
      default:
        obj = placa(ancho, alto, 3, textura, { circular, base: 0x1f1f1f, radio: 12 });
    }
    e.scene.add(obj);
    e.encuadrarObjeto(obj);
    modelo.current = { obj, textura, lienzo };
    return () => {
      obj.userData.soltar?.();
      e.scene.remove(obj);
      liberar(obj);
      textura.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave, libre]);

  // Pasar el diseño a la textura
  useEffect(() => {
    const m = modelo.current;
    if (!m) return;
    m.lienzo.width = diseno?.width ?? 1;
    m.lienzo.height = diseno?.height ?? 1;
    m.textura.needsUpdate = true;
    if (!diseno) return;
    const ctx = m.lienzo.getContext("2d")!;
    ctx.clearRect(0, 0, diseno.width, diseno.height);
    if (circular) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(diseno.width / 2, diseno.height / 2, Math.min(diseno.width, diseno.height) / 2, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(diseno, 0, 0);
      ctx.restore();
    } else ctx.drawImage(diseno, 0, 0);
  }, [diseno, version, clave, circular, libre]);

  useEffect(() => escena.current?.setGirando(girando), [girando]);
  useEffect(() => {
    if (mando) escena.current?.irA(mando.vista);
  }, [mando]);

  return (
    <div
      ref={contenedor}
      className={`w-full cursor-grab active:cursor-grabbing ${libre ? "h-full touch-none" : "aspect-square touch-pan-y"}`}
      role="img"
      aria-label={`${producto.nombre} en 3D con tu diseño. Arrastrá para girarlo.`}
    />
  );
}
