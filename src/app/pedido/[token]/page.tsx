import type { Metadata } from "next";
import { TazaVapor } from "@/components/TazaVapor";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { supabaseServidor } from "@/lib/supabase/servidor";
import { leerPago, mpConfigurado } from "@/lib/mercadopago";
import { acreditarPagoMp } from "@/lib/pedidos-servidor";
import { ESTADOS, FLUJO, numeroPedido, textoOpciones, type Estado } from "@/lib/pedido";
import { describirEntrega, type Entrega } from "@/lib/envios";
import { linkWhatsApp, pesos, MARCA } from "@/lib/marca";
import { SubirComprobante } from "@/components/SubirComprobante";
import { BotonCopiar } from "@/components/BotonCopiar";

export const metadata: Metadata = { title: "Tu pedido", robots: { index: false } };

type Pedido = {
  id: number; token: string; creado: string; estado: Estado; cliente_nombre: string; entrega: Entrega;
  subtotal: number; envio: number; total: number; metodo_pago: "mercadopago" | "transferencia"; comprobante: string | null;
  pedido_items: { id: number; nombre: string; opciones: Record<string, string>; cantidad: number; total: number; diseno: string | null; vista: string | null }[];
};

export default function PedidoPagina(props: PageProps<"/pedido/[token]">) {
  return (
    <Suspense fallback={<div className="mx-auto max-w-3xl px-4 pt-10" aria-busy="true" />}>
      <Contenido {...props} />
    </Suspense>
  );
}

async function Contenido({ params, searchParams }: PageProps<"/pedido/[token]">) {
  const { token } = await params;
  const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(token)) notFound();
  const sb = supabaseServidor();
  if (!sb) return <p className="mx-auto max-w-3xl px-4 pt-10">La tienda todavía no está conectada a la base de datos.</p>;

  const leer = () =>
    sb.from("pedidos").select("id, token, creado, estado, cliente_nombre, entrega, subtotal, envio, total, metodo_pago, comprobante, pedido_items(id, nombre, opciones, cantidad, total, diseno, vista)")
      .eq("token", token).order("id", { referencedTable: "pedido_items" }).maybeSingle<Pedido>();
  let { data: p } = await leer();
  if (!p) notFound();

  // Vuelta de Mercado Pago: confirmamos el pago con la API sin esperar al webhook
  const pagoId = typeof sp.payment_id === "string" ? sp.payment_id : null;
  if (pagoId && p.estado === "pendiente_pago" && mpConfigurado()) {
    const pago = await leerPago(pagoId);
    if (pago && pago.external_reference === String(p.id)) {
      const h = await headers();
      const origen = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
      if (await acreditarPagoMp(sb, pago, origen)) ({ data: p } = await leer());
    }
  }
  if (!p) notFound();
  const rechazado = sp.status === "rejected" || sp.collection_status === "rejected";

  const vistas = p.pedido_items.filter((i) => i.vista).map((i) => i.vista!);
  const firmadas = vistas.length ? (await sb.storage.from("disenos").createSignedUrls(vistas, 3600)).data ?? [] : [];
  const urlVista = (path: string | null) => firmadas.find((f) => f.path === path)?.signedUrl ?? undefined;

  const paso = FLUJO.indexOf(p.estado);
  const sinDiseno = p.pedido_items.some((i) => !i.diseno);
  const wa = linkWhatsApp(`¡Hola! Les escribo por el pedido ${numeroPedido(p.id)}.`);
  const alias = process.env.TRANSFERENCIA_ALIAS;

  return (
    <section className="mx-auto max-w-3xl px-4 pb-16 pt-6">
      <div className="flex items-end gap-4">
        <div className="min-w-0 flex-1">
          <p className="text-sm text-tinta-suave">Pedido {numeroPedido(p.id)}</p>
          <h1 className="mt-1 text-3xl font-bold md:text-4xl">
            {p.estado === "pendiente_pago" ? `¡Gracias, ${p.cliente_nombre.split(" ")[0]}! Ya tenemos tu pedido.` : ESTADOS[p.estado].nombre}
          </h1>
        </div>
        {p.estado !== "cancelado" && <TazaVapor className="h-16 w-16 shrink-0 md:h-20 md:w-20" />}
      </div>

      {p.estado !== "cancelado" && (
        <ol className="mt-6 grid grid-cols-5 gap-1 text-center text-xs" aria-label="Estado del pedido">
          {FLUJO.map((e, i) => (
            <li key={e} aria-current={i === paso ? "step" : undefined}>
              <span className={`mb-2 block h-1.5 rounded-sm ${i <= paso ? "bg-selva" : "bg-linea"}`} />
              <span className={i === paso ? "font-medium" : "text-tinta-suave"}>{ESTADOS[e].nombre}</span>
            </li>
          ))}
        </ol>
      )}

      {p.estado === "pendiente_pago" && p.metodo_pago === "transferencia" && (
        <div className="mt-8 grid gap-4 rounded-2xl border border-linea bg-blanco p-5">
          <h2 className="text-xl">Transferí {pesos(p.total)}</h2>
          {alias ? (
            <dl className="grid gap-2 text-sm">
              <div className="flex items-center gap-3">
                <div className="min-w-0 flex-1"><dt className="text-tinta-suave">Alias</dt><dd className="break-all font-medium select-all">{alias}</dd></div>
                <BotonCopiar texto={alias} etiqueta="alias" />
              </div>
              {process.env.TRANSFERENCIA_CBU && (
                <div className="flex items-center gap-3">
                  <div className="min-w-0 flex-1"><dt className="text-tinta-suave">CBU/CVU</dt><dd className="break-all font-medium select-all">{process.env.TRANSFERENCIA_CBU}</dd></div>
                  <BotonCopiar texto={process.env.TRANSFERENCIA_CBU} etiqueta="CBU" />
                </div>
              )}
              {process.env.TRANSFERENCIA_TITULAR && <div><dt className="inline text-tinta-suave">Titular: </dt><dd className="inline">{process.env.TRANSFERENCIA_TITULAR}</dd></div>}
            </dl>
          ) : (
            <p className="text-sm">Te pasamos los datos de la cuenta por WhatsApp.</p>
          )}
          <SubirComprobante token={p.token} yaSubido={Boolean(p.comprobante)} />
        </div>
      )}
      {p.estado === "pendiente_pago" && p.metodo_pago === "mercadopago" && (
        <p className={`mt-8 rounded-2xl px-5 py-4 text-sm ${rechazado ? "bg-sol/15 text-sol-oscuro" : "bg-blanco"}`} role="status">
          {rechazado
            ? "El pago no se completó. Podés escribirnos y te mandamos otro link de pago, o pagar por transferencia."
            : "Si ya pagaste, Mercado Pago puede tardar unos minutos en avisarnos. Te llega un mail cuando se acredite."}
        </p>
      )}
      {sinDiseno && p.estado !== "entregado" && (
        <p className="mt-4 rounded-2xl bg-sol/10 px-5 py-4 text-sm">
          Hay productos sin diseño. Mandanos la imagen o la idea por WhatsApp{wa ? <> (<a href={wa} className="underline underline-offset-4">abrir chat</a>)</> : null} y te mostramos cómo queda antes de imprimir.
        </p>
      )}

      <h2 className="mt-10 text-xl">Lo que pediste</h2>
      <ul className="mt-3 grid gap-3">
        {p.pedido_items.map((i) => (
          <li key={i.id} className="flex items-center gap-4 rounded-2xl border border-linea bg-blanco p-3">
            <div className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-xl bg-papel text-xs text-tinta-suave">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {urlVista(i.vista) ? <img src={urlVista(i.vista)} alt="" className="h-full w-full object-contain" /> : "Sin diseño"}
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-medium">{i.cantidad} × {i.nombre}</p>
              {Object.keys(i.opciones).length > 0 && <p className="text-sm text-tinta-suave">{textoOpciones(i.opciones)}</p>}
            </div>
            <p className="cifra">{pesos(i.total)}</p>
          </li>
        ))}
      </ul>
      <dl className="mt-4 grid gap-1 text-sm">
        <div className="flex justify-between"><dt>Productos</dt><dd>{pesos(p.subtotal)}</dd></div>
        <div className="flex justify-between"><dt>Envío</dt><dd>{p.entrega.metodo === "uber" ? "A coordinar" : p.envio ? pesos(p.envio) : "Gratis"}</dd></div>
        <div className="flex justify-between border-t border-linea pt-2 cifra text-lg"><dt>Total</dt><dd>{pesos(p.total)}</dd></div>
      </dl>
      <p className="mt-6 text-sm text-tinta-suave">Entrega: {describirEntrega(p.entrega)}. Producción: {MARCA.plazo} desde que se acredita el pago.</p>
      <p className="mt-2 text-sm text-tinta-suave">Guardá esta página: acá ves siempre cómo va tu pedido.</p>
    </section>
  );
}
