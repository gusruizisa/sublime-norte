"use client";

import { useState } from "react";
import { supabaseNavegador } from "@/lib/supabase/navegador";
import { ESTADOS, MENSAJES, numeroPedido, telefonoWhatsApp, textoOpciones, type Estado } from "@/lib/pedido";
import { describirEntrega, type Entrega } from "@/lib/envios";
import { pesos } from "@/lib/marca";
import { armarHojas, canvasAPng300, nombreArchivo } from "@/lib/impresion";

export type ItemPanel = {
  id: number; producto_slug: string; nombre: string; opciones: Record<string, string>; cantidad: number;
  total: number; ancho_mm: number; alto_mm: number; diseno: string | null; vista: string | null;
};
export type PedidoPanel = {
  id: number; token: string; creado: string; estado: Estado; cliente_nombre: string; cliente_email: string; cliente_telefono: string;
  entrega: Entrega; subtotal: number; envio: number; total: number; metodo_pago: string; comprobante: string | null;
  notas: string | null; costo_insumos: number; pagado_en: string | null; pedido_items: ItemPanel[];
};

const BOTON_SIGUIENTE: Partial<Record<Estado, string>> = {
  pagado: "Marcar como pagado",
  en_produccion: "Empezar a hacerlo",
  listo: "Ya está listo",
  entregado: "Ya lo entregué",
};

const hace = (f: string) => {
  const h = Math.round((Date.now() - new Date(f).getTime()) / 36e5);
  return h < 1 ? "hace un rato" : h < 24 ? `hace ${h} h` : `hace ${Math.round(h / 24)} días`;
};

export function TarjetaPedido({ pedido: p, siguiente, onCambiar }: {
  pedido: PedidoPanel; siguiente: Estado | null; onCambiar: (p: PedidoPanel, e: Estado) => Promise<boolean>;
}) {
  const sb = supabaseNavegador();
  const [abierto, setAbierto] = useState(false);
  const [vistas, setVistas] = useState<Record<string, string>>({});
  const [trabajando, setTrabajando] = useState("");
  const [aviso, setAviso] = useState<{ estado: Estado; mail: boolean } | null>(null);
  const [error, setError] = useState("");

  const wa = (estado: Estado) =>
    `https://wa.me/${telefonoWhatsApp(p.cliente_telefono)}?text=${encodeURIComponent(`${MENSAJES[estado](p.cliente_nombre.split(" ")[0])} (Pedido ${numeroPedido(p.id)})`)}`;

  async function abrir() {
    setAbierto((a) => !a);
    const paths = p.pedido_items.map((i) => i.vista).filter(Boolean) as string[];
    if (!abierto && paths.length && !Object.keys(vistas).length) {
      const { data } = await sb.storage.from("disenos").createSignedUrls(paths, 3600);
      setVistas(Object.fromEntries((data ?? []).flatMap((d) => (d.signedUrl && d.path ? [[d.path, d.signedUrl]] : []))));
    }
  }

  async function avanzar(estado: Estado) {
    setError("");
    setTrabajando(estado);
    try {
      const mail = await onCambiar(p, estado);
      setAviso({ estado, mail });
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo.");
    } finally {
      setTrabajando("");
    }
  }

  async function hojas(i: ItemPanel, n: number) {
    if (!i.diseno) return;
    setTrabajando(`hojas-${i.id}`);
    setError("");
    try {
      const { data, error } = await sb.storage.from("disenos").download(i.diseno);
      if (error || !data) throw new Error("Falta el archivo del diseño (no se llegó a subir). Pedíselo al cliente.");
      const img = await createImageBitmap(data);
      const c = document.createElement("canvas");
      c.width = img.width; c.height = img.height;
      c.getContext("2d")!.drawImage(img, 0, 0);
      const hojas = armarHojas(c, Number(i.ancho_mm), Number(i.alto_mm), i.cantidad);
      for (let h = 0; h < hojas.length; h++) {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(await canvasAPng300(hojas[h]));
        a.download = nombreArchivo(`${p.id}`, `${i.producto_slug}-${n}`, h + 1);
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudieron armar las hojas.");
    } finally {
      setTrabajando("");
    }
  }

  async function verComprobante() {
    if (!p.comprobante) return;
    const { data } = await sb.storage.from("comprobantes").createSignedUrl(p.comprobante, 600);
    if (data) window.open(data.signedUrl, "_blank", "noopener");
  }

  const faltaDiseno = p.pedido_items.some((i) => !i.diseno);

  return (
    <article className="rounded-3xl border border-linea bg-blanco p-5">
      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-tinta-suave">{numeroPedido(p.id)} · {hace(p.creado)}</p>
          <h2 className="text-2xl">{p.cliente_nombre}</h2>
        </div>
        <p className="font-display text-2xl">{pesos(p.total)}</p>
      </header>
      <ul className="mt-3 grid gap-1 text-lg">
        {p.pedido_items.map((i) => (
          <li key={i.id}><strong className="font-medium">{i.cantidad} ×</strong> {i.nombre}
            {Object.keys(i.opciones).length > 0 && <span className="block text-base text-tinta-suave">{textoOpciones(i.opciones)}</span>}
          </li>
        ))}
      </ul>
      <p className="mt-2 text-tinta-suave">{describirEntrega(p.entrega)}</p>
      <div className="mt-2 flex flex-wrap gap-2 text-sm">
        <span className="rounded-sm bg-papel px-3 py-1">{p.metodo_pago === "mercadopago" ? "Mercado Pago" : "Transferencia"}</span>
        {p.metodo_pago === "transferencia" && p.estado === "pendiente_pago" && (
          <span className={`rounded-sm px-3 py-1 ${p.comprobante ? "bg-selva/15 text-selva" : "bg-sol/15 text-sol-oscuro"}`}>
            {p.comprobante ? "Subió comprobante" : "Sin comprobante"}
          </span>
        )}
        {faltaDiseno && <span className="rounded-sm bg-sol/15 px-3 py-1 text-sol-oscuro">Falta diseño</span>}
      </div>
      {p.notas && <p className="mt-3 rounded-xl bg-papel px-3 py-2">“{p.notas}”</p>}

      {aviso && (
        <div className="mt-4 grid gap-2 rounded-2xl bg-selva/10 p-4" role="status">
          <p className="font-medium text-selva">Listo: quedó en “{ESTADOS[aviso.estado].nombre}”. {aviso.mail ? "Le mandamos un mail." : "El mail automático no está activo."}</p>
          <a href={wa(aviso.estado)} target="_blank" rel="noopener" className="boton inline-flex min-h-12 items-center justify-center rounded-sm bg-[#25d366] px-5 font-medium text-tinta">Avisarle por WhatsApp</a>
        </div>
      )}

      <div className="mt-4 grid gap-2">
        {siguiente && !aviso && (
          <button onClick={() => avanzar(siguiente)} disabled={Boolean(trabajando)}
            className="boton min-h-14 rounded-sm bg-tinta px-5 text-lg font-medium text-papel hover:bg-selva disabled:opacity-60">
            {trabajando === siguiente ? "Guardando…" : BOTON_SIGUIENTE[siguiente]}
          </button>
        )}
        <button onClick={abrir} className="boton min-h-12 rounded-sm border border-linea px-5 font-medium" aria-expanded={abierto}>
          {abierto ? "Cerrar" : "Ver detalle y archivos"}
        </button>
      </div>
      {error && <p role="alert" className="mt-3 text-sol-oscuro">{error}</p>}

      {abierto && (
        <div className="mt-5 grid gap-4 border-t border-linea pt-5">
          {p.pedido_items.map((i, n) => (
            <div key={i.id} className="flex flex-wrap items-center gap-4">
              <div className="grid h-24 w-24 place-items-center overflow-hidden rounded-xl bg-papel text-xs text-tinta-suave">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {i.vista && vistas[i.vista] ? <img src={vistas[i.vista]} alt="" className="h-full w-full object-contain" /> : "Sin vista"}
              </div>
              <div className="flex-1">
                <p className="font-medium">{i.cantidad} × {i.nombre}</p>
                <p className="text-sm text-tinta-suave">{i.ancho_mm / 10} × {i.alto_mm / 10} cm</p>
              </div>
              {i.diseno ? (
                <button onClick={() => hojas(i, n + 1)} disabled={Boolean(trabajando)} className="boton min-h-12 rounded-sm bg-sol px-5 font-medium text-tinta disabled:opacity-60">
                  {trabajando === `hojas-${i.id}` ? "Armando hojas…" : "Descargar hojas A4"}
                </button>
              ) : (
                <span className="text-sm text-sol-oscuro">Pedir el diseño al cliente</span>
              )}
            </div>
          ))}
          <dl className="grid gap-1 text-sm">
            <div className="flex justify-between"><dt>Teléfono</dt><dd><a className="underline" href={`https://wa.me/${telefonoWhatsApp(p.cliente_telefono)}`} target="_blank" rel="noopener">{p.cliente_telefono}</a></dd></div>
            <div className="flex justify-between"><dt>Mail</dt><dd>{p.cliente_email}</dd></div>
            <div className="flex justify-between"><dt>Productos / envío</dt><dd>{pesos(p.subtotal)} + {pesos(p.envio)}</dd></div>
            <div className="flex justify-between"><dt>Costo de insumos (aprox.)</dt><dd>{pesos(p.costo_insumos)}</dd></div>
            <div className="flex justify-between font-medium"><dt>Ganancia aprox.</dt><dd>{pesos(p.subtotal - p.costo_insumos)}</dd></div>
          </dl>
          <div className="flex flex-wrap gap-2">
            {p.comprobante && <button onClick={verComprobante} className="boton min-h-11 rounded-sm border border-linea px-4">Ver comprobante</button>}
            <a href={wa(p.estado)} target="_blank" rel="noopener" className="boton inline-flex min-h-11 items-center rounded-sm border border-linea px-4">Escribirle por WhatsApp</a>
            <a href={`/pedido/${p.token}`} target="_blank" rel="noopener" className="boton inline-flex min-h-11 items-center rounded-sm border border-linea px-4">Ver lo que ve el cliente</a>
            {p.estado !== "cancelado" && p.estado !== "entregado" && (
              <button onClick={() => confirm(`¿Cancelar el pedido ${numeroPedido(p.id)}? Se le avisa al cliente.`) && avanzar("cancelado")}
                className="boton min-h-11 rounded-sm px-4 text-sol-oscuro">Cancelar pedido</button>
            )}
          </div>
        </div>
      )}
    </article>
  );
}
