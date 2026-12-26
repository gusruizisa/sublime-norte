"use client";

// El momento distintivo de la marca: una taza 3D que gira sola con un diseño de regalo.
// El visitante escribe un nombre y lo ve estampado al instante; al cargar, el diseño
// aparece de a poco, como cuando sale de la plancha.

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { CerroEscena } from "./Cerro";
import { abrirImagen, componerEnArea, MENSAJE_ERROR_IMAGEN, pasarAlPersonalizador } from "@/lib/disenoSubido";

const NOMBRE_INICIAL = "Ana";
const ANCHO_TAZA = 200; // mm de área de impresión
const ALTO_TAZA = 95;
const PX_MM = 8;
const SLUG_TAZA = "taza-ceramica-11oz";

/** Foto de la misma taza (render de Blender): se ve mientras carga la 3D y sin JavaScript. */
function TazaFoto() {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- póster liviano en WebP, sin optimizador en Workers
    <img src="/taza-hero.webp" width={1100} height={1100} alt="" fetchPriority="high" className="h-full w-full object-contain" />
  );
}

const Taza3D = dynamic(() => import("./personalizador/Taza3D").then((m) => m.Taza3D), {
  ssr: false,
  loading: () => <TazaFoto />,
});

const CAPAS_LOGO = [
  "M10 52 L36 26 L48 38 L66 18 L90 52",
  "M10 64 L36 38 L48 50 L66 30 L90 64",
  "M10 76 L36 50 L48 62 L66 42 L90 76",
  "M10 88 L36 62 L48 74 L66 54 L90 88",
];

const tamNombre = (nombre: string) => Math.min(15, 70 / Math.max(nombre.length * 0.62, 1));

/** El mismo diseño pintado en el lienzo que se envuelve en la taza. */
function pintar(lienzo: HTMLCanvasElement, nombre: string, opacidad: number) {
  const ctx = lienzo.getContext("2d")!;
  const fuente = getComputedStyle(document.body).getPropertyValue("--font-archivo") || "sans-serif";
  ctx.clearRect(0, 0, lienzo.width, lienzo.height);
  ctx.save();
  ctx.globalAlpha = opacidad;
  ctx.translate(lienzo.width / 2, lienzo.height / 2 + 4 * PX_MM);
  ctx.scale(PX_MM * 0.8, PX_MM * 0.8); // ~60 mm de ancho: entra en la cara visible de la taza
  // El logo "Capas de tinta": cuatro pasadas que dibujan el Aconquija y la aguja coral
  ctx.save();
  ctx.translate(-26, -47);
  ctx.scale(0.52, 0.52);
  ctx.strokeStyle = "#14211e";
  ctx.lineWidth = 5.5;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  for (const d of CAPAS_LOGO) ctx.stroke(new Path2D(d));
  ctx.fillStyle = "#e8505b";
  ctx.fill(new Path2D("M66 1 L71.5 12 L60.5 12 Z"));
  ctx.restore();
  ctx.fillStyle = "#14211e";
  ctx.textAlign = "center";
  ctx.font = `500 8px ${fuente}`;
  ctx.fillText("Feliz cumple,", 0, 14);
  const tam = tamNombre(nombre);
  ctx.font = `700 ${tam}px ${fuente}`;
  ctx.fillText(nombre, 0, 16 + tam, 76);
  ctx.restore();
}

export function HeroTransfer({ titulo, bajada, precio }: { titulo: string; bajada: string; precio: string }) {
  const [nombre, setNombre] = useState(NOMBRE_INICIAL);
  const [version, setVersion] = useState(0);
  const [lienzo] = useState(() => {
    if (typeof document === "undefined") return null;
    const c = document.createElement("canvas");
    c.width = ANCHO_TAZA * PX_MM;
    c.height = ALTO_TAZA * PX_MM;
    return c;
  });
  const nombreActual = useRef(nombre);
  const [subido, setSubido] = useState<{ archivo: File; lienzo: HTMLCanvasElement } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const archivo = useRef<HTMLInputElement>(null);

  async function subir(f: File | undefined) {
    if (!f) return;
    setError(null);
    try {
      const img = await abrirImagen(f);
      // En la cara que mira al frente: unos 9 cm de ancho, como una taza real
      setSubido({ archivo: f, lienzo: componerEnArea(img, ANCHO_TAZA, ALTO_TAZA, PX_MM, 90) });
      setVersion((v) => v + 1);
    } catch {
      setError(MENSAJE_ERROR_IMAGEN);
    }
  }

  // Primera vez: el diseño "pasa" a la taza de a poco, como con el calor de la plancha
  useEffect(() => {
    if (!lienzo) return;
    let cuadro = 0;
    let vivo = true;
    const quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.fonts.ready.then(() => {
      if (!vivo) return;
      if (quieto) {
        pintar(lienzo, nombreActual.current, 1);
        setVersion((v) => v + 1);
        return;
      }
      const inicio = performance.now() + 700;
      const paso = (t: number) => {
        if (!vivo) return;
        const k = Math.min(Math.max((t - inicio) / 1400, 0), 1);
        pintar(lienzo, nombreActual.current, k * k * (3 - 2 * k));
        setVersion((v) => v + 1);
        if (k < 1) cuadro = requestAnimationFrame(paso);
      };
      cuadro = requestAnimationFrame(paso);
    });
    return () => {
      vivo = false;
      cancelAnimationFrame(cuadro);
    };
  }, [lienzo]);

  const cambiar = (valor: string) => {
    setNombre(valor);
    nombreActual.current = valor;
    if (lienzo) {
      pintar(lienzo, valor, 1);
      setVersion((v) => v + 1);
    }
  };

  const prueba = subido ? (
    <div className="grid gap-3">
      <div className="flex flex-wrap gap-2">
        <Link href={`/personalizar/${SLUG_TAZA}`} onClick={() => pasarAlPersonalizador(subido.archivo)} className="boton boton-sol">
          Pedila con este diseño
        </Link>
        <button type="button" onClick={() => archivo.current?.click()} className="boton boton-linea text-papel">
          Probar otra imagen
        </button>
      </div>
      <button type="button" onClick={() => { setSubido(null); setVersion((v) => v + 1); }}
        className="justify-self-start text-sm text-papel/80 underline underline-offset-4 hover:text-papel">
        Volver al nombre
      </button>
    </div>
  ) : (
    <div className="grid gap-3">
      <div className="flex flex-col gap-2 sm:flex-row">
        <label className="flex min-h-12 min-w-0 flex-1 items-center gap-3 rounded-sm bg-papel pl-4 pr-2 text-tinta focus-within:outline focus-within:outline-3 focus-within:outline-sol">
          <span className="shrink-0 text-sm text-tinta-suave">Probá con un nombre</span>
          <input
            value={nombre}
            onChange={(e) => cambiar(e.target.value.slice(0, 16))}
            maxLength={16}
            autoComplete="off"
            spellCheck={false}
            className="cifra min-h-10 w-full min-w-0 bg-transparent text-lg outline-none"
          />
        </label>
        <Link href={`/personalizar/${SLUG_TAZA}`} className="boton boton-sol shrink-0">
          Diseñá tu taza
        </Link>
      </div>
      <button type="button" onClick={() => archivo.current?.click()}
        className="inline-flex min-h-11 items-center gap-2 justify-self-start text-sm font-medium text-papel underline-offset-4 hover:underline">
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
        </svg>
        O subí tu diseño y mirá cómo queda
      </button>
    </div>
  );

  return (
    <section aria-labelledby="titulo-inicio" className="bg-tinta text-papel">
      {/* La escena del afiche: cielo, sol y cuatro planos del Aconquija; la taza parada en el cerro */}
      <div className="relative h-[clamp(250px,37svh,360px)] overflow-hidden bg-cielo md:h-[clamp(340px,47svh,560px)]">
        <CerroEscena className="absolute inset-0 h-full w-full" />
        <figure className="absolute inset-x-0 bottom-[-2%] mx-auto aspect-square h-[86%] max-w-full md:bottom-[-3%] md:h-[88%]">
          <Taza3D diseno={subido?.lienzo ?? lienzo} anchoDiseno={ANCHO_TAZA} version={version} colorInterior="#E8505B" asaDeColor />
          <figcaption className="sr-only">
            {subido ? "Taza de cerámica con tu diseño." : <>Taza de cerámica con el diseño &quot;Feliz cumple, {nombre}&quot;.</>} Arrastrala para girarla.
          </figcaption>
        </figure>
      </div>
      {/* La leyenda del afiche: una sola orden y la prueba en vivo */}
      <div className="mx-auto grid max-w-[var(--ancho-max)] gap-6 px-4 py-7 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] md:items-center md:gap-12 md:px-8 md:py-8">
        <div>
          <h1 id="titulo-inicio" className="entrada text-[clamp(2.2rem,4.6vw,4.8rem)] [hyphens:manual]">{titulo}</h1>
          <p className="entrada mt-3 max-w-[34rem] text-papel/80 md:text-lg" style={{ "--i": 1 } as CSSProperties}>{bajada}</p>
        </div>
        <div className="entrada" style={{ "--i": 2 } as CSSProperties}>
          <input ref={archivo} type="file" accept="image/*" className="sr-only" tabIndex={-1} aria-hidden="true"
            onChange={(e) => { subir(e.target.files?.[0]); e.target.value = ""; }} />
          {prueba}
          {error && <p role="alert" className="mt-2 text-sm text-sol">{error}</p>}
          <p className="mt-3 text-sm text-papel/75">{precio}</p>
        </div>
      </div>
    </section>
  );
}
