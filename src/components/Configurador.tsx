"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { agregarAlCarrito, nuevoIdItem } from "@/lib/carrito";
import { volarAlCarrito } from "@/lib/volar";
import { PrecioRodante } from "@/components/PrecioRodante";
import { useOpciones } from "@/components/OpcionesProducto";
import { type Producto, precioVariante, grupoVisible } from "@/lib/productos";
import { cotizar, TRAMOS, TOPE_PRESUPUESTO } from "@/lib/precios";
import { pesos, linkWhatsApp } from "@/lib/marca";

export function Configurador({ producto }: { producto: Producto }) {
  const [elegidas, setElegidas] = useOpciones(producto);
  const [cantidad, setCantidad] = useState(1);

  const unitario = precioVariante(producto, elegidas);
  const c = useMemo(() => cotizar(unitario, cantidad), [unitario, cantidad]);
  const grupos = producto.opciones.filter((g) => grupoVisible(producto, g.nombre, elegidas));

  const resumen = grupos.map((g) => `${g.nombre}: ${elegidas[g.nombre]}`).join(", ");
  const wa = linkWhatsApp(
    `¡Hola! Quiero ${cantidad} × ${producto.nombre}${resumen ? ` (${resumen})` : ""}. Total estimado: ${pesos(c.total)}. ¿Me ayudan con el diseño?`,
  );

  const router = useRouter();
  const sinDiseno = async (e: React.MouseEvent<HTMLElement>) => {
    const opciones = Object.fromEntries(grupos.map((g) => [g.nombre, elegidas[g.nombre]]));
    agregarAlCarrito({ id: nuevoIdItem(), slug: producto.slug, opciones, cantidad, conDiseno: false });
    await volarAlCarrito(e.currentTarget);
    router.push("/carrito");
  };

  const fijar = (n: number) => setCantidad(Math.max(1, Math.min(999, Math.round(n) || 1)));

  return (
    <div className="grid gap-6">
      {grupos.map((g) => (
        <fieldset key={g.nombre}>
          <legend className="mb-2 text-sm font-medium">{g.nombre}</legend>
          <div className="flex flex-wrap gap-2">
            {g.opciones.map((o) => {
              const activo = elegidas[g.nombre] === o.valor;
              return (
                <button
                  key={o.valor}
                  type="button"
                  aria-pressed={activo}
                  onClick={() => setElegidas((e) => ({ ...e, [g.nombre]: o.valor }))}
                  className={`min-h-11 rounded-sm border px-4 text-sm transition-colors ${
                    activo ? "border-tinta bg-tinta text-papel" : "border-linea bg-blanco hover:border-tinta"
                  }`}
                >
                  {o.valor}
                  {o.extra ? <span className="ml-1 opacity-70">{o.extra > 0 ? "+" : "−"}{pesos(Math.abs(o.extra))}</span> : null}
                </button>
              );
            })}
          </div>
        </fieldset>
      ))}

      <div>
        <label htmlFor="cantidad" className="mb-2 block text-sm font-medium">Cantidad</label>
        <div className="flex items-center gap-2">
          <button type="button" aria-label="Restar una" onClick={() => fijar(cantidad - 1)} className="h-11 w-11 rounded-sm border border-linea bg-blanco text-xl hover:border-tinta">−</button>
          <input
            id="cantidad"
            inputMode="numeric"
            value={cantidad}
            onChange={(e) => fijar(Number(e.target.value.replace(/\D/g, "")))}
            className="h-11 w-20 rounded-xl border border-linea bg-blanco text-center font-display text-lg"
          />
          <button type="button" aria-label="Sumar una" onClick={() => fijar(cantidad + 1)} className="h-11 w-11 rounded-sm border border-linea bg-blanco text-xl hover:border-tinta">+</button>
        </div>
      </div>

      {/* Tramos: el actual resaltado, para que se vea cuánto conviene sumar */}
      <ol className="grid grid-cols-5 overflow-hidden rounded-xl border border-linea text-center text-xs" aria-label="Descuentos por cantidad">
        {TRAMOS.map((t, i) => {
          const hasta = TRAMOS[i + 1] ? TRAMOS[i + 1].desde - 1 : TOPE_PRESUPUESTO - 1;
          const activo = c.tramo.desde === t.desde && !c.pidePresupuesto;
          return (
            <li key={t.desde} className={`px-1 py-2 ${activo ? "bg-selva text-papel" : "bg-blanco"} ${i ? "border-l border-linea" : ""}`}>
              <span className="block font-medium">{t.desde}–{hasta}</span>
              <span>{t.descuento ? `−${Math.round(t.descuento * 100)} %` : "lista"}</span>
            </li>
          );
        })}
      </ol>

      <div className="rounded-2xl bg-tinta p-5 text-papel" aria-live="polite">
        {c.pidePresupuesto ? (
          <>
            <p className="text-2xl font-bold [font-stretch:112%]">Desde {TOPE_PRESUPUESTO} unidades armamos un precio a medida</p>
            <Link href={`/empresas?producto=${producto.slug}&cantidad=${cantidad}`} className="mt-4 inline-flex min-h-12 items-center rounded-sm bg-sol px-6 font-medium text-tinta hover:bg-papel">
              Pedir presupuesto
            </Link>
          </>
        ) : (
          <>
            <p className="text-sm text-papel/70">{cantidad} × {pesos(c.unitario)}</p>
            <p className="cifra text-4xl"><PrecioRodante valor={c.total} /></p>
            {c.ahorro > 0 && <p className="text-sm text-sol">Ahorrás {pesos(c.ahorro)} por cantidad</p>}
            {c.siguiente && (
              <p className="mt-1 text-sm text-papel/80">
                Sumando {c.siguiente.faltan} más, cada una sale {Math.round(c.siguiente.descuento * 100)} % menos.
              </p>
            )}
            <p className="mt-1 text-xs text-papel/60">El envío se calcula al finalizar la compra.</p>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              <Link
                href={`/personalizar/${producto.slug}?${new URLSearchParams({ ...elegidas, cantidad: String(cantidad) })}`}
                className="boton inline-flex min-h-12 items-center justify-center rounded-sm bg-sol px-4 font-medium text-tinta hover:bg-papel"
              >
                Armar mi diseño
              </Link>
              <button type="button" onClick={sinDiseno}
                className="boton inline-flex min-h-12 items-center justify-center rounded-sm border border-papel/40 px-4 text-sm font-medium text-papel hover:bg-papel/10">
                Comprar y mandar el diseño después
              </button>
            </div>
            <p className="mt-4 text-sm text-papel/80">
              <strong className="font-medium text-papel">¿No sabés diseñar?</strong> En el editor alcanza con escribir un nombre o una frase. Si querés algo más armado,{" "}
              {wa ? (
                <a href={wa} className="underline underline-offset-4 hover:text-papel">contanos la idea por WhatsApp</a>
              ) : (
                "contanos la idea"
              )}{" "}
              y lo diseñamos con vos.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
