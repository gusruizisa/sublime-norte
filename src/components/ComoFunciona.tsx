"use client";
/* eslint-disable @next/next/no-img-element -- el póster ya va en WebP con srcset; en Workers no hay optimizador de imágenes */

// "Cómo funciona" como un solo recorrido de cámara: un set 3D (render de Blender,
// scripts/modelos/recorrido.py) con los cuatro pasos, y el scroll elige el cuadro.
// No hay cortes: al bajar (o subir) la cámara viaja de un paso al otro y la plancha
// baja sobre la remera. Sin JavaScript se ve la primera foto y todos los textos;
// con "reducir movimiento" la imagen salta de paso en paso, sin recorrido.

import { useEffect, useRef, useState } from "react";

type Paso = { titulo: string; texto: string };

const CUADROS = 180;
// Cuadro que corresponde a cada paso (el centro de su "parada" en la animación)
const PARADAS = [5, 54, 113, 174];
const ruta = (chico: boolean, i: number) => `/como-funciona/recorrido/${chico ? "c" : "g"}-${String(i).padStart(3, "0")}.webp`;

/** Progreso de lectura (0 a 1) -> cuadro. Entre el centro de un paso y el siguiente, lineal. */
function cuadroPara(p: number, pasos: number) {
  const centros = PARADAS.map((_, k) => (k + 0.5) / pasos);
  if (p <= centros[0]) return (p / centros[0]) * PARADAS[0];
  for (let k = 0; k < PARADAS.length - 1; k++) {
    if (p <= centros[k + 1]) {
      const t = (p - centros[k]) / (centros[k + 1] - centros[k]);
      return PARADAS[k] + t * (PARADAS[k + 1] - PARADAS[k]);
    }
  }
  const ult = centros[centros.length - 1];
  return PARADAS[PARADAS.length - 1] + ((p - ult) / (1 - ult)) * (CUADROS - 1 - PARADAS[PARADAS.length - 1]);
}

export function ComoFunciona({ pasos }: { pasos: Paso[] }) {
  const [activo, setActivo] = useState(0);
  const [listo, setListo] = useState(false);
  const lista = useRef<HTMLOListElement>(null);
  const lienzo = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const ol = lista.current!, cv = lienzo.current!;
    const ctx = cv.getContext("2d")!;
    const chico = window.innerWidth < 768;
    const quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const imgs: (HTMLImageElement | null)[] = Array(CUADROS).fill(null);
    let vivo = true, cargando = false, raf = 0;
    let actual = -1, objetivo = 0, dibujado = -1, ultimoActivo = 0;

    // Carga: primero las cuatro paradas, después todo en orden (de a 6 en paralelo)
    const cargar = () => {
      if (cargando) return;
      cargando = true;
      const orden = [...PARADAS, ...Array.from({ length: CUADROS }, (_, i) => i).filter((i) => !PARADAS.includes(i))];
      let i = 0;
      const siguiente = () => {
        if (!vivo || i >= orden.length) return;
        const n = orden[i++];
        const im = new Image();
        im.decoding = "async";
        im.onload = () => {
          imgs[n] = im;
          if (dibujado < 0 || Math.abs(n - objetivo) < Math.abs(dibujado - objetivo)) pedir();
          siguiente();
        };
        im.onerror = siguiente;
        im.src = ruta(chico, n);
      };
      for (let k = 0; k < 6; k++) siguiente();
    };

    const cercano = (n: number) => {
      for (let d = 0; d < CUADROS; d++) {
        if (imgs[n - d]) return n - d;
        if (imgs[n + d]) return n + d;
      }
      return -1;
    };

    const leer = () => {
      const r = ol.getBoundingClientRect();
      const p = Math.min(Math.max((window.innerHeight * 0.5 - r.top) / r.height, 0), 1);
      const k = Math.min(pasos.length - 1, Math.floor(p * pasos.length));
      if (k !== ultimoActivo) setActivo((ultimoActivo = k));
      objetivo = quieto ? PARADAS[k] : cuadroPara(p, pasos.length);
    };

    const cuadro = () => {
      raf = 0;
      if (actual < 0 || quieto) actual = objetivo;
      else actual += (objetivo - actual) * 0.2; // suaviza la ruedita del mouse
      const n = cercano(Math.round(actual));
      if (n >= 0 && n !== dibujado) {
        const im = imgs[n]!;
        if (cv.width !== im.naturalWidth) {
          cv.width = im.naturalWidth;
          cv.height = im.naturalHeight;
        }
        ctx.drawImage(im, 0, 0);
        if (dibujado < 0) setListo(true);
        dibujado = n;
      }
      if (Math.abs(objetivo - actual) > 0.05) pedir();
    };
    const pedir = () => {
      if (!raf) raf = requestAnimationFrame(cuadro);
    };
    const alScroll = () => {
      leer();
      pedir();
    };

    // Empieza a cargar cuando la sección está por aparecer
    const cerca = new IntersectionObserver((e) => e[0].isIntersecting && cargar(), { rootMargin: "800px 0px" });
    cerca.observe(ol);
    window.addEventListener("scroll", alScroll, { passive: true });
    window.addEventListener("resize", alScroll);
    alScroll();
    return () => {
      vivo = false;
      cerca.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", alScroll);
      window.removeEventListener("resize", alScroll);
    };
  }, [pasos.length]);

  return (
    <div className="mt-8 grid gap-6 md:grid-cols-2 md:gap-12">
      <div className="sticky top-16 z-10 -mx-4 bg-papel px-4 pb-3 pt-2 md:top-24 md:mx-0 md:self-start md:p-0">
        <div className="relative mx-auto aspect-[4/3] max-h-[34vh] w-full overflow-hidden rounded-2xl bg-niebla md:max-h-none">
          <img
            src="/como-funciona/paso-1.webp"
            srcSet="/como-funciona/paso-1-chica.webp 720w, /como-funciona/paso-1.webp 1440w"
            sizes="(min-width: 768px) 560px, 100vw"
            width={1440}
            height={1080}
            alt=""
            loading="lazy"
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${listo ? "opacity-0" : "opacity-100"}`}
          />
          <canvas
            ref={lienzo}
            role="img"
            aria-label={`Paso ${activo + 1}: ${pasos[activo].titulo}`}
            className="absolute inset-0 h-full w-full object-cover"
          />
        </div>
        <div className="mt-3 flex justify-center gap-2" aria-hidden="true">
          {pasos.map((p, n) => (
            <span key={p.titulo} className={`h-1.5 rounded-sm transition-all duration-500 ${n === activo ? "w-8 bg-sol" : "w-3 bg-linea"}`} />
          ))}
        </div>
      </div>
      <ol ref={lista}>
        {pasos.map((paso, n) => (
          <li
            key={paso.titulo}
            className={`flex min-h-[38vh] flex-col justify-center border-t-2 py-8 transition-colors duration-500 md:min-h-[56vh] ${n === activo ? "border-tinta" : "border-linea"}`}
          >
            <span className={`font-display text-5xl font-bold transition-colors duration-500 ${n === activo ? "text-sol" : "text-linea"}`}>{n + 1}</span>
            <h3 className="mt-2 text-2xl">{paso.titulo}</h3>
            <p className="mt-2 max-w-[28rem] text-lg text-tinta-suave">{paso.texto}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
