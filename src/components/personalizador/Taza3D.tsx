"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { prepararEstudio, sombraContacto } from "./estudio";

// Taza de 11 oz: 82 mm de diámetro y 95 mm de alto. El área de impresión (200 mm)
// queda centrada al frente; el hueco sin imprimir va del lado del asa.
const RADIO = 41;
const ALTO = 95;
const CIRCUNFERENCIA = 2 * Math.PI * RADIO; // ≈ 257,6 mm

export type VistaCamara = "frente" | "asa" | "costado" | "arriba";
export type Mando = { vista: VistaCamara; n: number }; // n cambia para repetir la misma vista

type Props = {
  diseno: HTMLCanvasElement | null; // área de impresión renderizada
  anchoDiseno: number; // mm
  version: number; // cambia cada vez que se actualiza el diseño
  colorInterior: string;
  asaDeColor: boolean;
  magica?: boolean; // taza mágica: negra hasta que se calienta
  libre?: boolean; // visor grande: se acerca, se aleja y se mira desde cualquier ángulo
  girando?: boolean;
  mando?: Mando | null;
};

const GIRO_TAZA = -0.27;

export function Taza3D({ diseno, anchoDiseno, version, colorInterior, asaDeColor, magica = false, libre = false, girando = true, mando = null }: Props) {
  const contenedor = useRef<HTMLDivElement>(null);
  const escena = useRef<{
    renderer: THREE.WebGLRenderer;
    textura: THREE.CanvasTexture;
    lienzo: HTMLCanvasElement;
    interior: THREE.MeshStandardMaterial;
    asa: THREE.MeshStandardMaterial;
    pedir: () => void;
    controles: OrbitControls;
    camara: THREE.PerspectiveCamera;
    objetivo: { v: { theta: number; phi: number } | null };
    girar: { quiere: boolean };
  } | null>(null);

  // Montaje de la escena (una sola vez)
  useEffect(() => {
    const el = contenedor.current!;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camara = new THREE.PerspectiveCamera(32, 1, 1, 2000);
    camara.position.set(0, 75, 256);

    prepararEstudio(renderer, scene);

    const lienzo = document.createElement("canvas");
    lienzo.width = 2048;
    lienzo.height = Math.round((2048 * ALTO) / CIRCUNFERENCIA);
    const textura = new THREE.CanvasTexture(lienzo);
    textura.colorSpace = THREE.SRGBColorSpace;
    textura.anisotropy = renderer.capabilities.getMaxAnisotropy();

    // Cerámica esmaltada: base mate-satinada con una capa de brillo encima
    const ceramica = (extra: THREE.MeshPhysicalMaterialParameters = {}) =>
      new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.14, ...extra });

    const taza = new THREE.Group();
    // Un único perfil de revolución, desde el pie hasta el fondo interior.
    // Las UV usan altura real para que el redondeo no estire la estampa.
    const seccion = [
      [0, 2.8], [31, 2.8], [33, 2.65], [34, 1.6], [34.4, 0.5], [34.9, 0], [36, 0],
      [37.3, 0.2], [38.6, 0.8], [39.65, 1.8], [40.4, 3], [40.9, 4.5], [RADIO, 6],
      [RADIO, 10], [RADIO, 88], [RADIO, 93.3],
    ];
    for (let i = 1; i <= 14; i++) {
      const a = (Math.PI * i) / 14;
      seccion.push([39.3 + 1.7 * Math.cos(a), 93.3 + 1.7 * Math.sin(a)]);
    }
    seccion.push([37.6, 91], [37.6, 16], [37.4, 14], [36.8, 12], [35.5, 10], [33, 8.5], [30, 8], [0, 8]);
    const puntos = seccion.map(([r, h]) => new THREE.Vector2(r, h - ALTO / 2));
    const pared = new THREE.LatheGeometry(puntos.slice(6, 23), 128, Math.PI);
    for (let i = 0; i < pared.attributes.uv.count; i++) {
      pared.attributes.uv.setY(i, (pared.attributes.position.getY(i) + ALTO / 2) / ALTO);
    }
    const exterior = new THREE.Mesh(pared, ceramica({ map: textura }));
    const interior = ceramica();
    const paredInterna = new THREE.Mesh(new THREE.LatheGeometry(puntos.slice(22), 128), interior);
    const base = new THREE.Mesh(new THREE.LatheGeometry(puntos.slice(0, 7), 128), ceramica());

    const asa = ceramica();
    const curva = new THREE.CatmullRomCurve3([
      [39.6, 77], [47, 78], [58, 77], [67, 69], [70, 56],
      [68, 42], [61, 29], [50, 21], [39.6, 21],
    ].map(([r, h]) => new THREE.Vector3(r, h - ALTO / 2, 0)));
    const asaMesh = new THREE.Mesh(new THREE.TubeGeometry(curva, 96, 5.25, 24, false), asa);
    asaMesh.scale.z = 1.19;
    const grupoAsa = new THREE.Group();
    grupoAsa.add(asaMesh);
    grupoAsa.rotation.y = Math.PI / 2; // el asa queda atrás, en el hueco sin imprimir

    taza.add(exterior, paredInterna, base, grupoAsa);
    const sombra = sombraContacto(RADIO * 4.2, RADIO * 3.2);
    sombra.position.y = -ALTO / 2 - 0.2;
    scene.add(sombra);
    taza.rotation.y = GIRO_TAZA;
    scene.add(taza);

    const controles = new OrbitControls(camara, renderer.domElement);
    controles.enablePan = false;
    controles.enableDamping = true;
    if (libre) {
      controles.enableZoom = true;
      controles.minDistance = 140;
      controles.maxDistance = 460;
      controles.minPolarAngle = 0.05;
      controles.maxPolarAngle = Math.PI - 0.05;
      camara.position.set(0, 60, 300);
    } else {
      controles.enableZoom = false;
      controles.minPolarAngle = Math.PI / 3;
      controles.maxPolarAngle = Math.PI / 1.9;
    }
    const quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const girar = { quiere: !quieto };
    controles.autoRotate = girar.quiere;
    controles.autoRotateSpeed = libre ? 1.4 : 2.2;
    // Mientras la tocan no gira sola; retoma un rato después de soltarla
    let reanudar = 0;
    const objetivo: { v: { theta: number; phi: number } | null } = { v: null };
    controles.addEventListener("start", () => {
      window.clearTimeout(reanudar);
      controles.autoRotate = false;
      objetivo.v = null;
    });
    controles.addEventListener("end", () => {
      reanudar = window.setTimeout(() => (controles.autoRotate = girar.quiere), 2500);
    });

    const ajustar = () => {
      const w = el.clientWidth, h = el.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
      camara.aspect = w / h;
      camara.updateProjectionMatrix();
      if (libre) {
        // Que la taza entera (con el asa) entre en pantalla, sea apaisada o vertical
        const mitad = THREE.MathUtils.degToRad(camara.fov / 2);
        const alto = 150 / 2 / Math.tan(mitad);
        const ancho = 190 / 2 / (Math.tan(mitad) * camara.aspect);
        const d = Math.max(alto, ancho);
        controles.maxDistance = d * 1.8;
        camara.position.setLength(d);
      }
    };
    const obs = new ResizeObserver(ajustar);
    obs.observe(el);
    ajustar();

    let raf = 0;
    const loop = () => {
      if (objetivo.v) {
        // Gira alrededor de la taza (sin acercarse): interpola los ángulos, no la posición
        const esf = new THREE.Spherical().setFromVector3(camara.position);
        let dTheta = objetivo.v.theta - esf.theta;
        dTheta = Math.atan2(Math.sin(dTheta), Math.cos(dTheta));
        const dPhi = objetivo.v.phi - esf.phi;
        esf.theta += dTheta * 0.12;
        esf.phi += dPhi * 0.12;
        camara.position.setFromSpherical(esf);
        if (Math.abs(dTheta) < 0.002 && Math.abs(dPhi) < 0.002) objetivo.v = null;
      }
      controles.update();
      renderer.render(scene, camara);
      raf = requestAnimationFrame(loop);
    };
    loop();

    escena.current = { renderer, textura, lienzo, interior, asa, pedir: () => (textura.needsUpdate = true), controles, camara, objetivo, girar };
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(reanudar);
      obs.disconnect();
      controles.dispose();
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose();
          (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose());
        }
      });
      textura.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      escena.current = null;
    };
  }, [libre]);

  // Girar sola o quedarse quieta
  useEffect(() => {
    const e = escena.current;
    if (!e) return;
    const quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    e.girar.quiere = girando && !quieto;
    e.controles.autoRotate = e.girar.quiere;
  }, [girando]);

  // Llevar la cámara a una vista (frente, asa, costado o desde arriba)
  useEffect(() => {
    const e = escena.current;
    if (!e || !mando) return;
    // theta: ángulo alrededor de la taza (0 = frente del diseño); phi: 0 = desde arriba
    const angulos = {
      frente: { theta: 0, phi: 1.42 },
      costado: { theta: -Math.PI / 2, phi: 1.42 },
      asa: { theta: Math.PI, phi: 1.42 },
      arriba: { theta: 0, phi: 0.35 },
    }[mando.vista];
    e.controles.autoRotate = false;
    e.objetivo.v = { theta: angulos.theta + GIRO_TAZA, phi: angulos.phi };
  }, [mando]);

  // Dibujar el diseño sobre la vuelta completa de la taza
  useEffect(() => {
    const e = escena.current;
    if (!e) return;
    const ctx = e.lienzo.getContext("2d")!;
    ctx.fillStyle = magica ? "#1c1c1c" : "#ffffff";
    ctx.fillRect(0, 0, e.lienzo.width, e.lienzo.height);
    if (diseno && !magica) {
      const w = (anchoDiseno / CIRCUNFERENCIA) * e.lienzo.width;
      ctx.drawImage(diseno, (e.lienzo.width - w) / 2, 0, w, e.lienzo.height);
    }
    e.pedir();
  }, [diseno, anchoDiseno, version, magica]);

  useEffect(() => {
    const e = escena.current;
    if (!e) return;
    e.interior.color.set(colorInterior);
    e.asa.color.set(magica ? "#1c1c1c" : asaDeColor ? colorInterior : "#ffffff");
  }, [colorInterior, asaDeColor, magica]);

  return (
    <div
      ref={contenedor}
      className={`w-full cursor-grab active:cursor-grabbing ${libre ? "h-full touch-none" : "aspect-square touch-pan-y"}`}
      role="img"
      aria-label={libre ? "Taza en 3D. Arrastrá para girarla y pellizcá o usá la rueda para acercarla." : "Vista previa de la taza en 3D. Arrastrá para girarla."}
    />
  );
}
