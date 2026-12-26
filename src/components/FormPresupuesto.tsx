"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { productosPublicados } from "@/lib/productos";
import { linkWhatsApp } from "@/lib/marca";

const TIPOS = ["Empresa", "Egresados", "Evento", "Otro"];
function MensajeError({ texto }: { texto?: string }) {
  return texto ? <p className="mt-1 text-sm text-sol-oscuro">{texto}</p> : null;
}

const campo = "mt-1 block min-h-12 w-full rounded-xl border border-linea bg-blanco px-4 py-2";

// Fase 1: la solicitud sale por WhatsApp con todo escrito.
// Fase 3: además se guarda en la base y llega por mail al panel.
export function FormPresupuesto() {
  const sp = useSearchParams();
  const productos = productosPublicados();
  const inicial = sp.get("producto");
  const [elegidos, setElegidos] = useState<string[]>(inicial && productos.some((p) => p.slug === inicial) ? [inicial] : []);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [listo, setListo] = useState(false);

  function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const v = (k: string) => String(d.get(k) ?? "").trim();
    const err: Record<string, string> = {};
    if (!v("nombre")) err.nombre = "Escribí tu nombre.";
    if (v("contacto").replace(/\D/g, "").length < 8) err.contacto = "Escribí un WhatsApp con código de área, por ejemplo 381 555 1234.";
    if (!elegidos.length) err.productos = "Elegí al menos un producto.";
    if (!(Number(v("cantidad")) > 0)) err.cantidad = "Indicá una cantidad aproximada.";
    setErrores(err);
    if (Object.keys(err).length) return;

    const nombres = productos.filter((p) => elegidos.includes(p.slug)).map((p) => p.nombre).join(", ");
    const mensaje = [
      "Hola, quiero pedir un presupuesto.",
      `Nombre: ${v("nombre")}`,
      v("organizacion") && `Empresa / curso: ${v("organizacion")}`,
      `Tipo: ${v("tipo")}`,
      `Productos: ${nombres}`,
      `Cantidad aproximada: ${v("cantidad")}`,
      v("fecha") && `Lo necesito para: ${v("fecha").split("-").reverse().join("/")}`,
      v("detalle") && `Detalle: ${v("detalle")}`,
      `Mi WhatsApp: ${v("contacto")}`,
    ].filter(Boolean).join("\n");

    const link = linkWhatsApp(mensaje);
    if (!link) {
      setErrores({ general: "Todavía no configuramos el WhatsApp del negocio. Escribinos por Instagram mientras tanto." });
      return;
    }
    setListo(true);
    window.open(link, "_blank", "noopener");
  }

  const limpiar = (k: string) => {
    if (errores[k]) setErrores((x) => Object.fromEntries(Object.entries(x).filter(([c]) => c !== k)));
  };

  return (
    <form onSubmit={enviar} noValidate className="grid gap-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="text-sm font-medium">Tu nombre
          <input name="nombre" autoComplete="name" className={campo} onChange={() => limpiar("nombre")} aria-invalid={!!errores.nombre} />
          <MensajeError texto={errores.nombre} />
        </label>
        <label className="text-sm font-medium">Tu WhatsApp
          <input name="contacto" type="tel" autoComplete="tel" placeholder="381 555 1234" className={campo} onChange={() => limpiar("contacto")} aria-invalid={!!errores.contacto} />
          <MensajeError texto={errores.contacto} />
        </label>
        <label className="text-sm font-medium">Empresa, escuela o curso <span className="font-normal text-tinta-suave">(opcional)</span>
          <input name="organizacion" autoComplete="organization" className={campo} />
        </label>
        <label className="text-sm font-medium">Es para
          <select name="tipo" className={campo} defaultValue="Empresa">
            {TIPOS.map((t) => <option key={t}>{t}</option>)}
          </select>
        </label>
      </div>

      <fieldset>
        <legend className="text-sm font-medium">Productos</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {productos.map((p) => {
            const on = elegidos.includes(p.slug);
            return (
              <button key={p.slug} type="button" aria-pressed={on}
                onClick={() => { limpiar("productos"); setElegidos((x) => (on ? x.filter((s) => s !== p.slug) : [...x, p.slug])); }}
                className={`min-h-11 rounded-sm border px-4 text-sm ${on ? "border-tinta bg-tinta text-papel" : "border-linea bg-blanco hover:border-tinta"}`}>
                {p.nombre}
              </button>
            );
          })}
        </div>
        <MensajeError texto={errores.productos} />
      </fieldset>

      <div className="grid gap-5 sm:grid-cols-2">
        <label className="text-sm font-medium">Cantidad aproximada
          <input name="cantidad" inputMode="numeric" defaultValue={sp.get("cantidad") ?? ""} className={campo} onChange={() => limpiar("cantidad")} aria-invalid={!!errores.cantidad} />
          <MensajeError texto={errores.cantidad} />
        </label>
        <label className="text-sm font-medium">¿Para cuándo lo necesitás? <span className="font-normal text-tinta-suave">(opcional)</span>
          <input name="fecha" type="date" className={campo} />
        </label>
      </div>

      <label className="text-sm font-medium">Contanos la idea <span className="font-normal text-tinta-suave">(opcional)</span>
        <textarea name="detalle" rows={4} placeholder="Logo a un color en la taza, nombres distintos en cada remera…" className={`${campo} min-h-28`} />
      </label>

      <MensajeError texto={errores.general} />
      <button type="submit" className="min-h-12 rounded-sm bg-tinta px-6 font-medium text-papel hover:bg-selva sm:justify-self-start">
        Enviar por WhatsApp
      </button>
      {listo && <p className="text-sm text-selva" role="status">Abrimos WhatsApp con tu pedido escrito. Solo falta tocar Enviar.</p>}
    </form>
  );
}
