"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCarrito, cambiarCantidad, quitarDelCarrito, leerDiseno, vaciarCarrito, type ItemCarrito } from "@/lib/carrito";
import { calcularLinea, textoOpciones } from "@/lib/pedido";
import { costoEnvio, PROVINCIAS, METODOS_ENTREGA, type Entrega, type TarifaCorreo, type ZonaEnvio } from "@/lib/envios";
import { TOPE_PRESUPUESTO } from "@/lib/precios";
import { pesos, MARCA } from "@/lib/marca";
import { hayBase, supabaseNavegador } from "@/lib/supabase/navegador";
import { ProductoArte } from "./ProductoArte";
import { productoPorSlug } from "@/lib/productos";

const montado = () => true;
const sinMontar = () => false;
const nada = () => () => {};

const campo = "mt-1 block w-full rounded-xl border border-linea bg-blanco px-3 py-2.5 text-base focus:border-tinta";
const tarjeta = (activa: boolean) =>
  `flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition-colors ${activa ? "border-tinta bg-blanco" : "border-linea hover:border-tinta/50"}`;

export function Checkout() {
  const listo = useSyncExternalStore(nada, montado, sinMontar);
  const items = useCarrito();
  const router = useRouter();
  const [zonas, setZonas] = useState<ZonaEnvio[]>([]);
  const [tarifas, setTarifas] = useState<TarifaCorreo[]>([]);
  const [cliente, setCliente] = useState({ nombre: "", email: "", telefono: "" });
  const [metodo, setMetodo] = useState<Entrega["metodo"]>("retiro");
  const [dir, setDir] = useState({ zonaId: 0, direccion: "", referencia: "", provincia: "", localidad: "", cp: "", tipo: "sucursal" as "sucursal" | "domicilio" });
  const [pago, setPago] = useState<"mercadopago" | "transferencia">("mercadopago");
  const [notas, setNotas] = useState("");
  const [estado, setEstado] = useState<{ enviando: boolean; paso?: string; error?: string }>({ enviando: false });

  useEffect(() => {
    if (!hayBase) return;
    const sb = supabaseNavegador();
    sb.from("zonas_envio").select("id, nombre, precio").eq("activo", true).order("orden").then(({ data }) => setZonas((data ?? []) as ZonaEnvio[]));
    sb.from("tarifas_correo").select("region, peso_hasta_g, precio_sucursal, precio_domicilio").then(({ data }) => setTarifas((data ?? []) as TarifaCorreo[]));
  }, []);

  const lineas = useMemo(() => items.map((i) => ({ item: i, l: calcularLinea(i.slug, i.opciones, i.cantidad) })), [items]);
  const subtotal = lineas.reduce((t, x) => t + (x.l?.total ?? 0), 0);
  const peso = lineas.reduce((t, x) => t + (x.l ? x.l.producto.peso * x.l.cantidad : 0), 0);

  const entrega: Entrega = useMemo(() => {
    switch (metodo) {
      case "retiro": return { metodo };
      case "cadete": return { metodo, zonaId: dir.zonaId, direccion: dir.direccion, referencia: dir.referencia };
      case "uber": return { metodo, direccion: dir.direccion, referencia: dir.referencia };
      case "correo": return { metodo, tipo: dir.tipo, provincia: dir.provincia, localidad: dir.localidad, cp: dir.cp, direccion: dir.direccion };
    }
  }, [metodo, dir]);
  const envio = costoEnvio(entrega, peso, zonas, tarifas);
  const total = subtotal + (envio ?? 0);

  async function confirmar(e: React.FormEvent) {
    e.preventDefault();
    setEstado({ enviando: true, paso: "Guardando tu pedido…" });
    try {
      const res = await fetch("/api/pedidos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cliente, entrega, pago, notas,
          items: items.map((i) => ({ slug: i.slug, opciones: i.opciones, cantidad: i.cantidad, conDiseno: i.conDiseno, conVista: Boolean(i.vista) })),
        }),
      });
      const r = await res.json();
      if (!res.ok) throw new Error(r.error ?? "No pudimos guardar el pedido.");

      const sb = supabaseNavegador();
      const subidas = r.subidas as { item: number; tipo: "diseno" | "vista"; path: string; token: string }[];
      for (const [n, s] of subidas.entries()) {
        setEstado({ enviando: true, paso: `Subiendo tus diseños (${n + 1} de ${subidas.length})…` });
        const it: ItemCarrito = items[s.item];
        const blob = s.tipo === "diseno" ? await leerDiseno(it.id) : it.vista ? await (await fetch(it.vista)).blob() : undefined;
        if (!blob) continue;
        const { error } = await sb.storage.from("disenos").uploadToSignedUrl(s.path, s.token, blob, { contentType: s.tipo === "diseno" ? "image/png" : "image/jpeg" });
        if (error) await sb.storage.from("disenos").uploadToSignedUrl(s.path, s.token, blob, { contentType: s.tipo === "diseno" ? "image/png" : "image/jpeg" });
      }
      await vaciarCarrito();
      if (r.mpUrl) {
        setEstado({ enviando: true, paso: "Te llevamos a Mercado Pago…" });
        window.location.href = r.mpUrl;
      } else {
        router.push(`/pedido/${r.token}`);
      }
    } catch (err) {
      setEstado({ enviando: false, error: err instanceof Error ? err.message : "Algo falló. Probá de nuevo." });
    }
  }

  if (!listo) return <div className="mt-8 h-40 animate-pulse rounded-2xl bg-blanco" aria-busy="true" />;
  if (!items.length) {
    return (
      <div className="mt-8 rounded-2xl border border-dashed border-tinta/30 p-8 text-center">
        <p className="text-lg">Tu carrito está vacío.</p>
        <Link href="/catalogo" className="boton mt-4 inline-flex min-h-12 items-center rounded-sm bg-tinta px-6 font-medium text-papel hover:bg-selva">Ver el catálogo</Link>
      </div>
    );
  }

  const faltaDiseno = items.some((i) => !i.conDiseno);

  return (
    <form onSubmit={confirmar} className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
      <div className="grid content-start gap-10">
        {/* Productos */}
        <ul className="grid gap-3" aria-label="Productos">
          {lineas.map(({ item, l }) => {
            const p = productoPorSlug(item.slug);
            return (
              <li key={item.id} className="flex gap-4 rounded-2xl border border-linea bg-blanco p-3">
                <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-papel">
                  {item.vista ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.vista} alt="Tu diseño" className="h-full w-full object-contain" />
                  ) : p ? <ProductoArte producto={p} className="h-full w-full" etiqueta={false} sizes="96px" /> : null}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{p?.nombre ?? "Producto no disponible"}</p>
                  {Object.keys(item.opciones).length > 0 && <p className="text-sm text-tinta-suave">{textoOpciones(item.opciones)}</p>}
                  {!item.conDiseno && <p className="text-sm text-sol-oscuro">Sin diseño: nos lo mandás después de comprar.</p>}
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <button type="button" aria-label="Restar una" onClick={() => cambiarCantidad(item.id, Math.max(1, item.cantidad - 1))} className="boton h-9 w-9 rounded-sm border border-linea">−</button>
                    <span className="w-8 text-center cifra">{item.cantidad}</span>
                    <button type="button" aria-label="Sumar una" onClick={() => cambiarCantidad(item.id, Math.min(TOPE_PRESUPUESTO - 1, item.cantidad + 1))} className="boton h-9 w-9 rounded-sm border border-linea">+</button>
                    <button type="button" onClick={() => quitarDelCarrito(item.id)} className="ml-auto text-sm text-sol-oscuro underline underline-offset-4">Quitar</button>
                  </div>
                </div>
                <p className="cifra shrink-0 text-right">
                  {l ? pesos(l.total) : "—"}
                  {l && l.cantidad > 1 && <span className="block text-xs text-tinta-suave">{pesos(l.unitario)} c/u</span>}
                </p>
              </li>
            );
          })}
        </ul>

        {/* Datos */}
        <fieldset className="grid gap-4">
          <legend className="text-2xl font-bold [font-stretch:112%]">Tus datos</legend>
          <label className="text-sm font-medium">Nombre y apellido
            <input required autoComplete="name" className={campo} value={cliente.nombre} onChange={(e) => setCliente({ ...cliente, nombre: e.target.value })} />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium">Mail
              <input required type="email" autoComplete="email" className={campo} value={cliente.email} onChange={(e) => setCliente({ ...cliente, email: e.target.value })} />
              <span className="mt-1 block text-xs font-normal text-tinta-suave">Te avisamos por acá cómo va tu pedido.</span>
            </label>
            <label className="text-sm font-medium">WhatsApp
              <input required type="tel" autoComplete="tel" inputMode="tel" placeholder="381 555 1234" className={campo} value={cliente.telefono} onChange={(e) => setCliente({ ...cliente, telefono: e.target.value })} />
            </label>
          </div>
        </fieldset>

        {/* Entrega */}
        <fieldset className="grid gap-3">
          <legend className="text-2xl font-bold [font-stretch:112%]">¿Cómo te lo llevamos?</legend>
          {(Object.keys(METODOS_ENTREGA) as Entrega["metodo"][]).map((m) => (
            <label key={m} className={tarjeta(metodo === m)}>
              <input type="radio" name="entrega" value={m} checked={metodo === m} onChange={() => setMetodo(m)} className="mt-1 accent-[#14211e]" />
              <span className="grid flex-1 gap-3">
                <span className="flex justify-between gap-2">
                  <span className="font-medium">{METODOS_ENTREGA[m]}</span>
                  <span className="text-sm text-tinta-suave">{m === "retiro" ? "Gratis" : m === "uber" ? "A coordinar" : ""}</span>
                </span>
                {metodo === m && m === "cadete" && (
                  <>
                    <select required className={campo} value={dir.zonaId || ""} onChange={(e) => setDir({ ...dir, zonaId: Number(e.target.value) })}>
                      <option value="">Elegí tu zona</option>
                      {zonas.map((z) => <option key={z.id} value={z.id}>{z.nombre}: {pesos(z.precio)}</option>)}
                    </select>
                    <input required placeholder="Calle, número, barrio" autoComplete="street-address" className={campo} value={dir.direccion} onChange={(e) => setDir({ ...dir, direccion: e.target.value })} />
                    <input placeholder="Referencia (opcional)" className={campo} value={dir.referencia} onChange={(e) => setDir({ ...dir, referencia: e.target.value })} />
                  </>
                )}
                {metodo === m && m === "uber" && (
                  <>
                    <span className="text-sm text-tinta-suave">El viaje lo pagás vos en la app o te lo cotizamos por WhatsApp cuando esté listo.</span>
                    <input required placeholder="Calle, número, barrio" autoComplete="street-address" className={campo} value={dir.direccion} onChange={(e) => setDir({ ...dir, direccion: e.target.value })} />
                  </>
                )}
                {metodo === m && m === "retiro" && <span className="text-sm text-tinta-suave">Te avisamos cuando esté listo y coordinamos el horario.</span>}
                {metodo === m && m === "correo" && (
                  <>
                    <select required className={campo} value={dir.provincia} onChange={(e) => setDir({ ...dir, provincia: e.target.value })}>
                      <option value="">Provincia</option>
                      {PROVINCIAS.map((p) => <option key={p.nombre}>{p.nombre}</option>)}
                    </select>
                    <div className="grid grid-cols-[1fr_7rem] gap-2">
                      <input required placeholder="Localidad" className={campo} value={dir.localidad} onChange={(e) => setDir({ ...dir, localidad: e.target.value })} />
                      <input required placeholder="CP" inputMode="numeric" autoComplete="postal-code" className={campo} value={dir.cp} onChange={(e) => setDir({ ...dir, cp: e.target.value })} />
                    </div>
                    <div className="flex gap-2" role="radiogroup" aria-label="Tipo de envío">
                      {(["sucursal", "domicilio"] as const).map((t) => (
                        <button key={t} type="button" role="radio" aria-checked={dir.tipo === t} onClick={() => setDir({ ...dir, tipo: t })}
                          className={`boton min-h-11 flex-1 rounded-sm border px-3 text-sm ${dir.tipo === t ? "border-tinta bg-tinta text-papel" : "border-linea"}`}>
                          {t === "sucursal" ? "A sucursal" : "A domicilio"}
                        </button>
                      ))}
                    </div>
                    <input required={dir.tipo === "domicilio"} placeholder={dir.tipo === "domicilio" ? "Calle y número" : "Sucursal o dirección de referencia (opcional)"} className={campo} value={dir.direccion} onChange={(e) => setDir({ ...dir, direccion: e.target.value })} />
                  </>
                )}
              </span>
            </label>
          ))}
        </fieldset>

        {/* Pago */}
        <fieldset className="grid gap-3">
          <legend className="text-2xl font-bold [font-stretch:112%]">¿Cómo pagás?</legend>
          <label className={tarjeta(pago === "mercadopago")}>
            <input type="radio" name="pago" checked={pago === "mercadopago"} onChange={() => setPago("mercadopago")} className="mt-1 accent-[#14211e]" />
            <span><span className="font-medium">Mercado Pago</span><span className="block text-sm text-tinta-suave">Tarjeta de crédito o débito, dinero en cuenta. Hasta 6 cuotas.</span></span>
          </label>
          <label className={tarjeta(pago === "transferencia")}>
            <input type="radio" name="pago" checked={pago === "transferencia"} onChange={() => setPago("transferencia")} className="mt-1 accent-[#14211e]" />
            <span><span className="font-medium">Transferencia</span><span className="block text-sm text-tinta-suave">Te mostramos el alias y subís el comprobante en la página de tu pedido.</span></span>
          </label>
          <label className="text-sm font-medium">¿Algo más que tengamos que saber? (opcional)
            <textarea rows={2} className={campo} value={notas} onChange={(e) => setNotas(e.target.value)} placeholder="Ej.: un nombre distinto en cada taza" />
          </label>
        </fieldset>
      </div>

      {/* Resumen */}
      <aside className="lg:sticky lg:top-20 lg:self-start">
        <div className="rounded-2xl bg-tinta p-5 text-papel">
          <dl className="grid gap-2 text-sm">
            <div className="flex justify-between"><dt>Productos</dt><dd>{pesos(subtotal)}</dd></div>
            <div className="flex justify-between">
              <dt>Envío</dt>
              <dd>{metodo === "retiro" ? "Gratis" : metodo === "uber" ? "A coordinar" : envio === null ? "Completá los datos" : pesos(envio)}</dd>
            </div>
            <div className="mt-2 flex items-baseline justify-between border-t border-papel/20 pt-3">
              <dt className="text-base">Total</dt><dd className="cifra text-3xl">{pesos(total)}</dd>
            </div>
          </dl>
          {faltaDiseno && <p className="mt-3 text-xs text-papel/75">Los productos sin diseño los arrancamos cuando nos mandes la imagen.</p>}
          <button type="submit" disabled={estado.enviando || (envio === null && metodo !== "uber")}
            className="boton mt-5 inline-flex min-h-12 w-full items-center justify-center rounded-sm bg-sol px-4 font-medium text-tinta hover:bg-papel disabled:opacity-50">
            {estado.enviando ? estado.paso : pago === "mercadopago" ? "Pagar con Mercado Pago" : "Confirmar pedido"}
          </button>
          {estado.error && <p role="alert" className="mt-3 rounded-xl bg-sol/20 px-3 py-2 text-sm">{estado.error}</p>}
          <p className="mt-3 text-xs text-papel/60">Producción: {MARCA.plazo} desde que se acredita el pago.</p>
        </div>
      </aside>
    </form>
  );
}
