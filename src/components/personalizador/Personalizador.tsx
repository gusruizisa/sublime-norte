"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { MENSAJE_ERROR_IMAGEN, tomarDisenoPendiente } from "@/lib/disenoSubido";
import { agregarAlCarrito, guardarDiseno, nuevoIdItem } from "@/lib/carrito";
import { volarAlCarrito } from "@/lib/volar";
import { PrecioRodante } from "@/components/PrecioRodante";
import { limpiarOpciones } from "@/lib/pedido";
import { Lienzo, type LienzoApi } from "./Lienzo";
import { Taza3D } from "./Taza3D";
import { Visor3D } from "./Visor3D";
import { Producto3D } from "./Producto3D";
import { nuevoId, type Elemento, type Fuente } from "./tipos";
import { type Producto, aspectoTaza, precioVariante, grupoVisible } from "@/lib/productos";
import { plantillaPara, MARGEN_SEGURO } from "@/lib/plantillas";
import { PX_POR_MM, acomodarEnHoja, armarHojas, calidadImagen, canvasAPng300, nombreArchivo } from "@/lib/impresion";
import { cotizar } from "@/lib/precios";
import { linkWhatsApp, pesos } from "@/lib/marca";

const PALETA = ["#14211e", "#ffffff", "#e8505b", "#1f3a33", "#2563eb", "#f6d34a", "#f4a3c0", "#7c3aed"];
const btn = "inline-flex min-h-11 items-center justify-center gap-1 rounded-sm border border-linea bg-blanco px-4 text-sm hover:border-tinta active:scale-[.96] transition-transform";

export function Personalizador({ producto, fuentes }: { producto: Producto; fuentes: Fuente[] }) {
  const sp = useSearchParams();
  const elegidas = useMemo(
    () => Object.fromEntries(producto.opciones.map((g) => [g.nombre, sp.get(g.nombre) ?? g.opciones[0].valor])),
    [producto, sp],
  );
  const plantilla = plantillaPara(producto, elegidas);
  const [elementos, setElementos] = useState<Elemento[]>([]);
  const [fondo, setFondo] = useState("#ffffff");
  const [sel, setSel] = useState<string | null>(null);
  const [cantidad, setCantidad] = useState(() => Math.max(1, Number(sp.get("cantidad")) || 1));
  const [error, setError] = useState<string | null>(null);
  const [generando, setGenerando] = useState(false);
  const [agregando, setAgregando] = useState(false);
  const router = useRouter();
  const [vista, setVista] = useState<{ canvas: HTMLCanvasElement | null; url: string | null; version: number }>({ canvas: null, url: null, version: 0 });
  const lienzo = useRef<LienzoApi>(null);
  const archivo = useRef<HTMLInputElement>(null);

  const elegido = elementos.find((e) => e.id === sel) ?? null;
  const cambiar = useCallback((id: string, c: Partial<Elemento>) => {
    setElementos((xs) => xs.map((e) => (e.id === id ? ({ ...e, ...c } as Elemento) : e)));
  }, []);

  // Vista previa: se regenera un ratito después de cada cambio
  useEffect(() => {
    const t = setTimeout(() => {
      requestAnimationFrame(() => {
        const c = lienzo.current?.exportar(4);
        if (!c) return;
        setVista((v) => ({ canvas: c, url: plantilla.vista === "plano" ? c.toDataURL("image/png") : null, version: v.version + 1 }));
      });
    }, 180);
    return () => clearTimeout(t);
  }, [elementos, fondo, plantilla.vista, plantilla.ancho, plantilla.alto]);

  // Las tipografías tienen que estar cargadas antes de dibujar el texto
  useEffect(() => {
    Promise.all(fuentes.map((f) => document.fonts.load(`40px ${f.familia}`))).then(() => setElementos((xs) => [...xs]));
  }, [fuentes]);

  // Avisar antes de salir si hay un diseño sin guardar
  useEffect(() => {
    if (!elementos.length) return;
    const avisar = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", avisar);
    return () => window.removeEventListener("beforeunload", avisar);
  }, [elementos.length]);

  // Si viene del 3D del inicio o del producto con una imagen ya elegida, arranca con ella
  const subirFotoRef = useRef<(f: File | undefined) => void>(() => {});
  useEffect(() => {
    subirFotoRef.current = subirFoto;
  });
  useEffect(() => {
    const f = tomarDisenoPendiente();
    if (f) subirFotoRef.current(f);
  }, []);

  function subirFoto(f: File | undefined) {
    if (!f) return;
    setError(null);
    const url = URL.createObjectURL(f);
    const img = new window.Image();
    img.onload = () => {
      const px = { ancho: img.naturalWidth, alto: img.naturalHeight };
      const m = MARGEN_SEGURO;
      const ancho = Math.min(plantilla.ancho - 2 * m, ((plantilla.alto - 2 * m) * px.ancho) / px.alto);
      const nuevo: Elemento = { id: nuevoId(), tipo: "imagen", img, px, x: plantilla.ancho / 2, y: plantilla.alto / 2, ancho, rot: 0 };
      setElementos((xs) => [...xs, nuevo]);
      setSel(nuevo.id);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setError(MENSAJE_ERROR_IMAGEN);
    };
    img.src = url;
  }

  function agregarTexto() {
    const nuevo: Elemento = {
      id: nuevoId(), tipo: "texto", texto: "Tu texto", fuente: fuentes[0].familia, color: "#14211e",
      tam: Math.min(14, plantilla.alto * 0.18), x: plantilla.ancho / 2, y: plantilla.alto / 2, rot: 0,
    };
    setElementos((xs) => [...xs, nuevo]);
    setSel(nuevo.id);
  }

  const escalar = (k: number) => {
    if (!elegido) return;
    if (elegido.tipo === "imagen") cambiar(elegido.id, { ancho: Math.max(8, elegido.ancho * k) });
    else cambiar(elegido.id, { tam: Math.max(2, elegido.tam * k) });
  };
  const mover = (d: number) =>
    elegido && setElementos((xs) => {
      const i = xs.findIndex((e) => e.id === elegido.id), j = i + d;
      if (j < 0 || j >= xs.length) return xs;
      const c = [...xs];
      [c[i], c[j]] = [c[j], c[i]];
      return c;
    });

  const vistaPrevia = useRef<HTMLElement>(null);

  async function agregar() {
    const disenio = lienzo.current?.exportar(PX_POR_MM);
    const chico = lienzo.current?.exportar(2.5);
    if (!disenio || !chico) return;
    setAgregando(true);
    setError(null);
    try {
      const png = await new Promise<Blob | null>((ok) => disenio.toBlob(ok, "image/png"));
      if (!png) throw new Error("No pudimos guardar el diseño.");
      const id = nuevoIdItem();
      await guardarDiseno(id, png);
      const fondoBlanco = document.createElement("canvas");
      fondoBlanco.width = chico.width;
      fondoBlanco.height = chico.height;
      const g = fondoBlanco.getContext("2d")!;
      g.fillStyle = "#fff";
      g.fillRect(0, 0, chico.width, chico.height);
      g.drawImage(chico, 0, 0);
      agregarAlCarrito({ id, slug: producto.slug, opciones: limpiarOpciones(producto, elegidas), cantidad, vista: fondoBlanco.toDataURL("image/jpeg", 0.8), conDiseno: true });
      await volarAlCarrito(vistaPrevia.current, fondoBlanco.toDataURL("image/jpeg", 0.8));
      setElementos([]);
      router.push("/carrito");
    } catch (e) {
      setError(e instanceof Error ? e.message : "No pudimos guardar el diseño. Probá de nuevo.");
      setAgregando(false);
    }
  }

  async function descargarArchivo() {
    const c = lienzo.current?.exportar(PX_POR_MM);
    if (!c) return;
    setGenerando(true);
    try {
      const hojas = armarHojas(c, plantilla.ancho, plantilla.alto, cantidad);
      const ahora = new Date();
      const pedido = `PRUEBA${String(ahora.getMonth() + 1).padStart(2, "0")}${String(ahora.getDate()).padStart(2, "0")}${String(ahora.getHours()).padStart(2, "0")}${String(ahora.getMinutes()).padStart(2, "0")}`;
      for (let i = 0; i < hojas.length; i++) {
        const blob = await canvasAPng300(hojas[i]);
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = nombreArchivo(pedido, producto.slug, i + 1);
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo generar el archivo.");
    } finally {
      setGenerando(false);
    }
  }

  const unitario = precioVariante(producto, elegidas);
  const c = cotizar(unitario, cantidad);
  const { porHoja } = acomodarEnHoja(plantilla.ancho, plantilla.alto);
  const hojas = Math.ceil(cantidad / porHoja);
  const calidades = elementos.filter((e) => e.tipo === "imagen").map((e) => ({ id: e.id, ...calidadImagen(e.px.ancho, e.ancho) }));
  const peor = calidades.find((q) => q.nivel === "baja") ?? calidades.find((q) => q.nivel === "aceptable");
  const resumen = producto.opciones.filter((g) => grupoVisible(producto, g.nombre, elegidas)).map((g) => `${g.nombre}: ${elegidas[g.nombre]}`).join(", ");
  const wa = linkWhatsApp(`¡Hola! Armé un diseño en la web: ${cantidad} × ${producto.nombre}${resumen ? ` (${resumen})` : ""}. Total estimado ${pesos(c.total)}. Les mando la imagen por acá.`);
  const { conColor, esMagica, colorInterior } = aspectoTaza(elegidas);

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      {/* Editor */}
      <section aria-label="Editor del diseño" className="grid content-start gap-4">
        <div className="rounded-2xl border border-linea bg-[repeating-conic-gradient(#ecebe6_0_25%,#f7f6f2_0_50%)] bg-[length:16px_16px] p-3">
          <Lienzo
            ref={lienzo}
            plantilla={plantilla}
            elementos={elementos}
            fondo={fondo}
            seleccionado={sel}
            onSeleccionar={setSel}
            onCambiar={cambiar}
          />
        </div>
        <p className="text-sm text-tinta-suave">
          {plantilla.ayuda} La línea punteada marca el margen seguro. Medida real: {plantilla.ancho / 10} × {plantilla.alto / 10} cm.
        </p>

        <div className="flex flex-wrap gap-2">
          <button type="button" className={`${btn} border-tinta bg-tinta text-papel hover:bg-selva`} onClick={() => archivo.current?.click()}>
            Subir foto o logo
          </button>
          <input ref={archivo} type="file" accept="image/*" className="sr-only" onChange={(e) => { subirFoto(e.target.files?.[0]); e.target.value = ""; }} />
          <button type="button" className={btn} onClick={agregarTexto}>Agregar texto</button>
          <label className={`${btn} cursor-pointer`}>
            Fondo
            <input type="color" value={fondo} onChange={(e) => setFondo(e.target.value)} className="h-6 w-6 cursor-pointer rounded-sm border-0 bg-transparent p-0" />
          </label>
        </div>
        {error && <p role="alert" className="text-sm text-sol-oscuro">{error}</p>}

        {elegido && (
          <div className="grid gap-4 rounded-2xl border border-linea bg-blanco p-4" aria-label="Opciones del elemento elegido">
            {elegido.tipo === "texto" && (
              <>
                <label className="text-sm font-medium">Texto
                  <textarea
                    rows={2}
                    value={elegido.texto}
                    onChange={(e) => cambiar(elegido.id, { texto: e.target.value })}
                    className="mt-1 block w-full rounded-xl border border-linea px-3 py-2 text-base"
                  />
                </label>
                <div className="flex flex-wrap gap-2" role="group" aria-label="Tipografía">
                  {fuentes.map((f) => (
                    <button key={f.nombre} type="button" aria-pressed={elegido.fuente === f.familia}
                      onClick={() => cambiar(elegido.id, { fuente: f.familia })}
                      className={`${btn} ${elegido.fuente === f.familia ? "border-tinta bg-tinta text-papel" : ""}`}
                      style={{ fontFamily: f.familia }}>
                      {f.nombre}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Color del texto">
                  {PALETA.map((col) => (
                    <button key={col} type="button" aria-label={`Color ${col}`} aria-pressed={elegido.color === col}
                      onClick={() => cambiar(elegido.id, { color: col })}
                      className={`h-9 w-9 rounded-sm border ${elegido.color === col ? "ring-2 ring-tinta ring-offset-2" : "border-linea"}`}
                      style={{ background: col }} />
                  ))}
                  <input type="color" aria-label="Otro color" value={elegido.color} onChange={(e) => cambiar(elegido.id, { color: e.target.value })} className="h-9 w-9 cursor-pointer" />
                </div>
              </>
            )}
            {elegido.tipo === "imagen" && (() => {
              const q = calidadImagen(elegido.px.ancho, elegido.ancho);
              const tono = q.nivel === "buena" ? "bg-selva/10 text-selva" : q.nivel === "aceptable" ? "bg-amber-100 text-amber-900" : "bg-sol/15 text-sol-oscuro";
              return (
                <p className={`rounded-xl px-3 py-2 text-sm ${tono}`} role="status">
                  <strong className="font-medium">{q.nivel === "buena" ? "Calidad buena" : q.nivel === "aceptable" ? "Calidad aceptable" : "Calidad baja"} ({q.dpi} dpi).</strong> {q.mensaje}
                </p>
              );
            })()}
            <div className="flex flex-wrap gap-2">
              <button type="button" className={btn} onClick={() => escalar(1 / 1.1)} aria-label="Achicar">Achicar</button>
              <button type="button" className={btn} onClick={() => escalar(1.1)} aria-label="Agrandar">Agrandar</button>
              <button type="button" className={btn} onClick={() => cambiar(elegido.id, { rot: elegido.rot - 15 })}>Girar ↺</button>
              <button type="button" className={btn} onClick={() => cambiar(elegido.id, { rot: elegido.rot + 15 })}>Girar ↻</button>
              <button type="button" className={btn} onClick={() => cambiar(elegido.id, { x: plantilla.ancho / 2, y: plantilla.alto / 2 })}>Centrar</button>
              <button type="button" className={btn} onClick={() => mover(1)}>Traer adelante</button>
              <button type="button" className={btn} onClick={() => mover(-1)}>Mandar atrás</button>
              <button type="button" className={`${btn} text-sol-oscuro`} onClick={() => { setElementos((xs) => xs.filter((e) => e.id !== elegido.id)); setSel(null); }}>
                Borrar
              </button>
            </div>
          </div>
        )}
        {!elementos.length && (
          <p className="rounded-2xl border border-dashed border-tinta/30 p-4 text-sm text-tinta-suave">
            Empezá subiendo una foto o agregando un texto. Después lo movés con el dedo y lo agrandás desde las esquinas.
          </p>
        )}
      </section>

      {/* Vista previa y pedido */}
      <aside ref={vistaPrevia} aria-label="Vista previa" className="grid content-start gap-4 lg:sticky lg:top-20 lg:self-start">
        <div className="overflow-hidden rounded-2xl border border-linea bg-blanco">
          {plantilla.vista === "taza3d" ? (
            <Taza3D diseno={vista.canvas} anchoDiseno={plantilla.ancho} version={vista.version} colorInterior={colorInterior} asaDeColor={conColor} />
          ) : (
            <Producto3D
              producto={producto}
              elegidas={elegidas}
              diseno={vista.canvas}
              ancho={plantilla.ancho}
              alto={plantilla.alto}
              version={vista.version}
              circular={plantilla.forma === "circulo"}
            />
          )}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-tinta-suave">Gira sola. Arrastralo para verlo de otro lado.</p>
          <Visor3D
            titulo={`${producto.nombre} en 3D`}
            magica={esMagica}
            render={({ girando, mando, caliente }) =>
              plantilla.vista === "taza3d" ? (
                <Taza3D
                  libre
                  girando={girando}
                  mando={mando}
                  magica={esMagica && !caliente}
                  diseno={vista.canvas}
                  anchoDiseno={plantilla.ancho}
                  version={vista.version}
                  colorInterior={colorInterior}
                  asaDeColor={conColor}
                />
              ) : (
                <Producto3D
                  libre
                  girando={girando}
                  mando={mando}
                  producto={producto}
                  elegidas={elegidas}
                  diseno={vista.canvas}
                  ancho={plantilla.ancho}
                  alto={plantilla.alto}
                  version={vista.version}
                  circular={plantilla.forma === "circulo"}
                />
              )
            }
          />
        </div>
        {elegidas["Modelo"]?.startsWith("Mágica") && (
          <p className="text-sm text-tinta-suave">La taza mágica es negra: el diseño aparece cuando le servís algo caliente.</p>
        )}
        {peor && (
          <p className="rounded-xl bg-amber-100 px-3 py-2 text-sm text-amber-900" role="status">
            Revisá la calidad de las fotos antes de pedir: hay una con {peor.dpi} dpi.
          </p>
        )}

        <div className="rounded-2xl bg-tinta p-5 text-papel">
          <div className="flex items-center justify-between gap-4">
            <label htmlFor="cant" className="text-sm">Cantidad</label>
            <input id="cant" inputMode="numeric" value={cantidad}
              onChange={(e) => setCantidad(Math.max(1, Math.min(999, Number(e.target.value.replace(/\D/g, "")) || 1)))}
              className="h-11 w-20 rounded-xl bg-papel text-center font-display text-lg text-tinta" />
          </div>
          <p className="mt-3 font-display text-3xl font-bold"><PrecioRodante valor={c.total} /></p>
          <p className="text-sm text-papel/70">{cantidad} × {pesos(c.unitario)}{resumen ? ` · ${resumen}` : ""}</p>
          <div className="mt-4 grid gap-2">
            {c.pidePresupuesto ? (
              <Link href={`/empresas?producto=${producto.slug}&cantidad=${cantidad}`} className="boton inline-flex min-h-12 items-center justify-center rounded-sm bg-sol px-4 font-medium text-tinta hover:bg-papel">
                Pedir presupuesto
              </Link>
            ) : (
              <button type="button" onClick={agregar} disabled={agregando || !elementos.length}
                className="boton inline-flex min-h-12 items-center justify-center rounded-sm bg-sol px-4 font-medium text-tinta hover:bg-papel disabled:opacity-50">
                {agregando ? "Guardando tu diseño…" : "Agregar al carrito"}
              </button>
            )}
            {!elementos.length && <p className="text-xs text-papel/70">Agregá una foto o un texto para poder sumarlo al carrito.</p>}
            {wa && (
              <a href={wa} className="boton inline-flex min-h-11 items-center justify-center rounded-sm border border-papel/30 px-4 text-sm text-papel hover:bg-papel/10">
                Prefiero pedir por WhatsApp
              </a>
            )}
          </div>
        </div>

        <details className="rounded-2xl border border-linea bg-blanco p-4 text-sm">
          <summary className="cursor-pointer font-medium">Archivo de impresión (prueba del taller)</summary>
          <p className="mt-2 text-tinta-suave">
            PNG a 300 dpi, espejado, en hoja A4 para la Epson F170. Entran {porHoja} por hoja: para {cantidad} hacen falta {hojas} {hojas === 1 ? "hoja" : "hojas"}.
          </p>
          <button type="button" onClick={descargarArchivo} disabled={generando || !elementos.length}
            className={`${btn} mt-3 disabled:opacity-50`}>
            {generando ? "Generando…" : "Descargar archivo de impresión"}
          </button>
        </details>

        <Link href={`/producto/${producto.slug}`} className="text-sm underline underline-offset-4">Volver al producto</Link>
      </aside>
    </div>
  );
}
