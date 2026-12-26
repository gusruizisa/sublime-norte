// Lógica de pedidos compartida entre navegador y servidor.
import { productoPorSlug, precioVariante, grupoVisible, type Producto } from "./productos";
import { cotizar, TOPE_PRESUPUESTO } from "./precios";
import { plantillaPara } from "./plantillas";
import { MARCA } from "./marca";

export type Estado = "pendiente_pago" | "pagado" | "en_produccion" | "listo" | "entregado" | "cancelado";

export const ESTADOS: Record<Estado, { nombre: string; corto: string }> = {
  pendiente_pago: { nombre: "Esperando el pago", corto: "Por cobrar" },
  pagado: { nombre: "Pago recibido", corto: "Para hacer" },
  en_produccion: { nombre: "En producción", corto: "En producción" },
  listo: { nombre: "Listo", corto: "Listos" },
  entregado: { nombre: "Entregado", corto: "Entregados" },
  cancelado: { nombre: "Cancelado", corto: "Cancelados" },
};

/** Orden normal del pedido. El panel ofrece siempre "el siguiente paso". */
export const FLUJO: Estado[] = ["pendiente_pago", "pagado", "en_produccion", "listo", "entregado"];
export const siguienteEstado = (e: Estado): Estado | null => {
  const i = FLUJO.indexOf(e);
  return i >= 0 && i < FLUJO.length - 1 ? FLUJO[i + 1] : null;
};

/** Solo deja las opciones que existen en el producto y aplican a esta combinación. */
export function limpiarOpciones(p: Producto, opciones: Record<string, string>): Record<string, string> {
  const elegidas: Record<string, string> = {};
  for (const g of p.opciones) {
    const v = opciones[g.nombre];
    elegidas[g.nombre] = g.opciones.some((o) => o.valor === v) ? v : g.opciones[0].valor;
  }
  for (const g of p.opciones) if (!grupoVisible(p, g.nombre, elegidas)) delete elegidas[g.nombre];
  return elegidas;
}

export type LineaCalculada = {
  producto: Producto;
  opciones: Record<string, string>;
  cantidad: number;
  unitario: number;
  total: number;
  costo: number;
  ancho: number;
  alto: number;
};

/** Precio real de una línea. El servidor lo recalcula siempre: nunca se confía en el precio que manda el navegador. */
export function calcularLinea(slug: string, opciones: Record<string, string>, cantidad: number): LineaCalculada | null {
  const producto = productoPorSlug(slug);
  if (!producto || !Number.isInteger(cantidad) || cantidad < 1 || cantidad >= TOPE_PRESUPUESTO) return null;
  const elegidas = limpiarOpciones(producto, opciones);
  const c = cotizar(precioVariante(producto, elegidas), cantidad);
  const pl = plantillaPara(producto, elegidas);
  return { producto, opciones: elegidas, cantidad, unitario: c.unitario, total: c.total, costo: producto.costo * cantidad, ancho: pl.ancho, alto: pl.alto };
}

export const textoOpciones = (o: Record<string, string>) =>
  Object.entries(o).map(([k, v]) => `${k}: ${v}`).join(" · ");

export const numeroPedido = (id: number) => `SN-${id}`;

/** Texto del aviso de cada estado (mail y WhatsApp). */
export const MENSAJES: Record<Estado, (nombre: string) => string> = {
  pendiente_pago: (n) => `¡Hola ${n}! Recibimos tu pedido. Apenas se acredite el pago empezamos a prepararlo.`,
  pagado: (n) => `¡Hola ${n}! Ya recibimos tu pago. Tu pedido entra en la fila de producción (${MARCA.plazo}).`,
  en_produccion: (n) => `¡Hola ${n}! Tu pedido ya está en producción: estamos imprimiendo y planchando.`,
  listo: (n) => `¡Hola ${n}! Tu pedido está listo. Te escribimos para coordinar la entrega.`,
  entregado: (n) => `¡Hola ${n}! Tu pedido figura como entregado. ¡Gracias por elegirnos! Si te gustó, etiquetanos en Instagram @${MARCA.instagram}.`,
  cancelado: (n) => `Hola ${n}, tu pedido fue cancelado. Si es un error, respondé este mail o escribinos por WhatsApp.`,
};

/** Teléfono argentino para wa.me: 549 + área + número, sin 0 ni 15. */
export function telefonoWhatsApp(t: string): string {
  let d = t.replace(/\D/g, "");
  if (d.startsWith("54")) d = d.slice(2);
  if (d.startsWith("9")) d = d.slice(1);
  if (d.startsWith("0")) d = d.slice(1);
  if (d.length === 12) d = d.replace(/^(\d{2,4})15(\d{6,8})$/, "$1$2");
  return `549${d}`;
}
