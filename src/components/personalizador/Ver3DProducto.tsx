"use client";

// Página de producto: el modelo 3D girando solo, con el área de impresión real marcada
// en coral y su medida. El visitante puede subir su diseño y verlo puesto ahí mismo,
// abrirlo a pantalla completa y seguir al personalizador con esa imagen.

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { aspectoTaza, type Producto } from "@/lib/productos";
import { useOpciones } from "@/components/OpcionesProducto";
import { plantillaPara } from "@/lib/plantillas";
import { abrirImagen, componerEnArea, MENSAJE_ERROR_IMAGEN, pasarAlPersonalizador } from "@/lib/disenoSubido";
import type { Mando } from "./escena3d";
import { Visor3D } from "./Visor3D";

const Taza3D = dynamic(() => import("./Taza3D").then((m) => m.Taza3D), { ssr: false });
const Producto3D = dynamic(() => import("./Producto3D").then((m) => m.Producto3D), { ssr: false });
const PX_MM = 6;
let siguienteVersion = 1;
const CARA_TAZA = 90; // mm de ancho del diseño en la cara visible de la taza

function areaMarcada(ancho: number, alto: number, circular: boolean) {
  const c = document.createElement("canvas");
  c.width = ancho * PX_MM;
  c.height = alto * PX_MM;
  const g = c.getContext("2d")!;
  const m = 2 * PX_MM;
  g.fillStyle = "rgba(232, 80, 91, 0.12)";
  g.strokeStyle = "#e8505b";
  g.lineWidth = 1.2 * PX_MM;
  g.setLineDash([4 * PX_MM, 3 * PX_MM]);
  g.beginPath();
  if (circular) g.arc(c.width / 2, c.height / 2, c.width / 2 - m, 0, Math.PI * 2);
  else g.rect(m, m, c.width - 2 * m, c.height - 2 * m);
  g.fill();
  g.stroke();
  const cm = (n: number) => (n / 10).toLocaleString("es-AR", { maximumFractionDigits: 1 });
  g.fillStyle = "#b8323d";
  g.font = `600 ${Math.min(alto, ancho) * 0.09 * PX_MM}px sans-serif`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(`${cm(ancho)} × ${cm(alto)} cm`, c.width / 2, c.height / 2);
  return c;
}

const iconoSubir = (
  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
  </svg>
);

/** `children`: el dibujo del producto, que se ve mientras carga el 3D y sin JavaScript. */
export function Ver3DProducto({ producto, children }: { producto: Producto; children?: React.ReactNode }) {
  // Las mismas opciones que el Configurador: cambiar color, forma o lado cambia el modelo
  const [elegidas] = useOpciones(producto);
  const plantilla = plantillaPara(producto, elegidas);
  const { ancho, alto } = plantilla;
  const circular = plantilla.forma === "circulo";
  const esTaza = plantilla.vista === "taza3d";
  const taza = aspectoTaza(elegidas);
  const [caliente, setCaliente] = useState(false);
  const [subido, setSubido] = useState<{ archivo: File; img: HTMLImageElement } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cargado, setCargado] = useState(false);
  const archivo = useRef<HTMLInputElement>(null);

  // El dibujo queda hasta que el código del 3D llegó: así nunca hay un hueco en blanco
  useEffect(() => {
    let vivo = true;
    (esTaza ? import("./Taza3D") : import("./Producto3D")).then(() => vivo && setCargado(true));
    return () => {
      vivo = false;
    };
  }, [esTaza]);

  async function subir(f: File | undefined) {
    if (!f) return;
    setError(null);
    try {
      setSubido({ archivo: f, img: await abrirImagen(f) });
      setCaliente(true); // en la taza mágica, que se vea el diseño apenas lo subís
    } catch {
      setError(MENSAJE_ERROR_IMAGEN);
    }
  }

  // Se vuelve a componer si cambia el área (mousepad redondo, imán de 9 × 6…)
  const { diseno, version } = useMemo(() => {
    const version = siguienteVersion++;
    if (typeof document === "undefined") return { diseno: null, version };
    if (subido) return { diseno: componerEnArea(subido.img, ancho, alto, PX_MM, esTaza ? CARA_TAZA : ancho), version };
    return { diseno: areaMarcada(ancho, alto, circular), version };
  }, [subido, ancho, alto, circular, esTaza]);
  const enlace = `/personalizar/${producto.slug}?${new URLSearchParams(elegidas)}`;
  const modelo = (estado: { libre?: boolean; girando?: boolean; mando?: Mando | null }, calor = caliente) =>
    esTaza ? (
      <Taza3D {...estado} diseno={diseno} anchoDiseno={ancho} version={version} colorInterior={taza.colorInterior} asaDeColor={taza.conColor} magica={taza.esMagica && !calor} />
    ) : (
      <Producto3D {...estado} producto={producto} elegidas={elegidas} diseno={diseno} ancho={ancho} alto={alto} version={version} circular={circular} />
    );
  const ayuda = taza.esMagica && !caliente
    ? "La taza mágica es negra: el diseño aparece con algo caliente."
    : subido ? "Así queda con tu diseño. Arrastrá para girarlo." : "En coral, el área de impresión. Arrastrá para girarlo.";

  return (
    <div>
      <div className="relative aspect-square overflow-hidden rounded-2xl border border-linea bg-blanco">
        {cargado ? modelo({}) : children}
        {cargado && (
          <p className="pointer-events-none absolute inset-x-0 bottom-3 text-center text-xs text-tinta-suave">
            {ayuda}
          </p>
        )}
      </div>

      <input ref={archivo} type="file" accept="image/*" className="sr-only" tabIndex={-1} aria-hidden="true"
        onChange={(e) => { subir(e.target.files?.[0]); e.target.value = ""; }} />
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {subido ? (
          <Link
            href={enlace}
            onClick={() => pasarAlPersonalizador(subido.archivo)}
            className="boton inline-flex min-h-11 items-center rounded-sm bg-sol px-5 text-sm font-medium text-tinta hover:bg-tinta hover:text-papel"
          >
            Seguir con este diseño
          </Link>
        ) : (
          <button type="button" onClick={() => archivo.current?.click()}
            className="boton inline-flex min-h-11 items-center gap-2 rounded-sm bg-tinta px-4 text-sm font-medium text-papel hover:bg-selva">
            {iconoSubir}
            Subí tu diseño
          </button>
        )}
        {taza.esMagica && (
          <button type="button" onClick={() => setCaliente((c) => !c)} aria-pressed={caliente}
            className="boton inline-flex min-h-11 items-center rounded-sm border border-sol bg-blanco px-4 text-sm hover:bg-sol/10">
            {caliente ? "Dejar enfriar" : "Servir algo caliente"}
          </button>
        )}
        <Visor3D
          titulo={`${producto.nombre} en 3D`}
          conAsa={esTaza}
          magica={taza.esMagica}
          render={({ girando, mando, caliente: calorVisor }) => modelo({ libre: true, girando, mando }, calorVisor)}
        />
        {subido && (
          <button type="button" onClick={() => archivo.current?.click()}
            className="min-h-11 px-2 text-sm text-tinta-suave underline underline-offset-4 hover:text-tinta">
            Probar otra
          </button>
        )}
        {subido && (
          <button type="button" onClick={() => setSubido(null)}
            className="min-h-11 px-2 text-sm text-tinta-suave underline underline-offset-4 hover:text-tinta">
            Quitar
          </button>
        )}
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-sol-oscuro">{error}</p>}
    </div>
  );
}
