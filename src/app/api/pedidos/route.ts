import { supabaseServidor } from "@/lib/supabase/servidor";
import { calcularLinea, textoOpciones } from "@/lib/pedido";
import { costoEnvio, PROVINCIAS, type Entrega, type TarifaCorreo, type ZonaEnvio } from "@/lib/envios";
import { crearPreferencia, mpConfigurado } from "@/lib/mercadopago";
import { mailEstado } from "@/lib/mail";

type Cuerpo = {
  cliente: { nombre: string; email: string; telefono: string };
  entrega: Entrega;
  pago: "mercadopago" | "transferencia";
  notas?: string;
  items: { slug: string; opciones: Record<string, string>; cantidad: number; conDiseno: boolean; conVista: boolean }[];
};

const error = (mensaje: string, status = 400) => Response.json({ error: mensaje }, { status });
const texto = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function POST(req: Request) {
  const sb = supabaseServidor();
  if (!sb) return error("La tienda todavía no está conectada a la base de datos. Escribinos por WhatsApp.", 503);

  let b: Cuerpo;
  try {
    b = await req.json();
  } catch {
    return error("Datos inválidos.");
  }

  const nombre = texto(b.cliente?.nombre, 80);
  const email = texto(b.cliente?.email, 120).toLowerCase();
  const telefono = texto(b.cliente?.telefono, 30);
  if (nombre.length < 2) return error("Falta tu nombre.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return error("Revisá el mail.");
  if (telefono.replace(/\D/g, "").length < 8) return error("Revisá el teléfono.");
  if (b.pago !== "mercadopago" && b.pago !== "transferencia") return error("Elegí cómo pagar.");
  if (b.pago === "mercadopago" && !mpConfigurado()) return error("El pago con Mercado Pago todavía no está activo. Elegí transferencia.", 503);
  if (!Array.isArray(b.items) || !b.items.length || b.items.length > 20) return error("El carrito está vacío.");

  const lineas = b.items.map((i) => calcularLinea(i.slug, i.opciones ?? {}, Number(i.cantidad)));
  if (lineas.some((l) => !l)) return error("Hay un producto o una cantidad que no es válida. Revisá el carrito.");
  const ls = lineas as NonNullable<(typeof lineas)[number]>[];

  // Entrega: se arma de nuevo con solo los campos válidos
  const e = b.entrega;
  let entrega: Entrega;
  switch (e?.metodo) {
    case "retiro": entrega = { metodo: "retiro" }; break;
    case "cadete": entrega = { metodo: "cadete", zonaId: Number(e.zonaId), direccion: texto(e.direccion, 160), referencia: texto(e.referencia, 160) }; break;
    case "uber": entrega = { metodo: "uber", direccion: texto(e.direccion, 160), referencia: texto(e.referencia, 160) }; break;
    case "correo":
      if (!PROVINCIAS.some((p) => p.nombre === e.provincia)) return error("Elegí la provincia.");
      entrega = { metodo: "correo", tipo: e.tipo === "domicilio" ? "domicilio" : "sucursal", provincia: e.provincia, localidad: texto(e.localidad, 80), cp: texto(e.cp, 10), direccion: texto(e.direccion, 160) };
      if (!entrega.localidad || !entrega.cp) return error("Completá localidad y código postal.");
      break;
    default: return error("Elegí cómo te lo llevamos.");
  }
  if ((entrega.metodo === "cadete" || entrega.metodo === "uber" || (entrega.metodo === "correo" && entrega.tipo === "domicilio")) && !("direccion" in entrega && entrega.direccion)) {
    return error("Falta la dirección.");
  }

  const [{ data: zonas }, { data: tarifas }] = await Promise.all([
    sb.from("zonas_envio").select("id, nombre, precio").eq("activo", true),
    sb.from("tarifas_correo").select("region, peso_hasta_g, precio_sucursal, precio_domicilio"),
  ]);
  const peso = ls.reduce((t, l) => t + l.producto.peso * l.cantidad, 0);
  const envio = costoEnvio(entrega, peso, (zonas ?? []) as ZonaEnvio[], (tarifas ?? []) as TarifaCorreo[]);
  if (envio === null) return error("No pudimos calcular el envío (zona no disponible o más de 10 kg). Escribinos y lo cotizamos.");
  if (entrega.metodo === "cadete") entrega.zona = (zonas as ZonaEnvio[]).find((z) => z.id === entrega.zonaId)?.nombre;

  const subtotal = ls.reduce((t, l) => t + l.total, 0);
  const total = subtotal + envio;

  const { data: pedido, error: errPedido } = await sb
    .from("pedidos")
    .insert({
      cliente_nombre: nombre, cliente_email: email, cliente_telefono: telefono, entrega, subtotal, envio, total,
      metodo_pago: b.pago, notas: texto(b.notas, 600) || null, costo_insumos: ls.reduce((t, l) => t + l.costo, 0),
    })
    .select("id, token")
    .single<{ id: number; token: string }>();
  if (errPedido || !pedido) return error("No pudimos guardar el pedido. Probá de nuevo en un rato.", 500);

  const { id, token } = pedido;
  const filas = ls.map((l, n) => ({
    pedido_id: id, producto_slug: l.producto.slug, nombre: l.producto.nombre, opciones: l.opciones, cantidad: l.cantidad,
    unitario: l.unitario, total: l.total, costo_unitario: l.producto.costo, ancho_mm: l.ancho, alto_mm: l.alto,
    diseno: b.items[n].conDiseno ? `${id}/SN-${id}-${l.producto.slug}-${n + 1}.png` : null,
    vista: b.items[n].conVista ? `${id}/vista-${n + 1}.jpg` : null,
  }));
  await sb.from("pedido_items").insert(filas);
  await sb.from("historial_estados").insert({ pedido_id: id, estado: "pendiente_pago", por: "cliente" });

  // Permisos de subida (válidos 2 horas) para que el navegador suba los diseños
  const subidas: { item: number; tipo: "diseno" | "vista"; path: string; token: string }[] = [];
  for (const [n, f] of filas.entries()) {
    for (const tipo of ["diseno", "vista"] as const) {
      const path = f[tipo];
      if (!path) continue;
      const { data } = await sb.storage.from("disenos").createSignedUploadUrl(path, { upsert: true });
      if (data) subidas.push({ item: n, tipo, path, token: data.token });
    }
  }

  const origen = new URL(req.url).origin;
  let mpUrl: string | null = null;
  if (b.pago === "mercadopago") {
    try {
      mpUrl = await crearPreferencia({
        id, email, token, origen,
        items: [
          ...ls.map((l) => ({ title: `${l.producto.nombre}${Object.keys(l.opciones).length ? ` (${textoOpciones(l.opciones)})` : ""}`.slice(0, 250), quantity: l.cantidad, unit_price: l.unitario })),
          ...(envio > 0 ? [{ title: "Envío", quantity: 1, unit_price: envio }] : []),
        ],
      });
    } catch (err) {
      console.error(err);
    }
  }
  await mailEstado({ id, nombre, email, estado: "pendiente_pago", total, link: `${origen}/pedido/${token}` });

  return Response.json({ id, token, subidas, mpUrl });
}
