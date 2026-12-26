import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { mailEstado } from "./mail";
import type { Estado } from "./pedido";

type FilaPedido = { id: number; token: string; cliente_nombre: string; cliente_email: string; total: number };

/** Cambia el estado, deja registro y avisa por mail. `desde` evita pisar un estado que ya cambió. */
export async function cambiarEstado(
  sb: SupabaseClient,
  id: number,
  estado: Estado,
  opciones: { origen: string; por?: string; desde?: Estado[]; extra?: Record<string, unknown> },
): Promise<{ ok: boolean; mail: boolean; pedido?: FilaPedido }> {
  let q = sb.from("pedidos").update({ estado, ...opciones.extra }).eq("id", id);
  if (opciones.desde) q = q.in("estado", opciones.desde);
  const { data, error } = await q.select("id, token, cliente_nombre, cliente_email, total").maybeSingle<FilaPedido>();
  if (error || !data) return { ok: false, mail: false };
  await sb.from("historial_estados").insert({ pedido_id: id, estado, por: opciones.por ?? "sistema" });
  const mail = await mailEstado({
    id, nombre: data.cliente_nombre, email: data.cliente_email, estado, total: data.total, link: `${opciones.origen}/pedido/${data.token}`,
  });
  return { ok: true, mail, pedido: data };
}

/** Pago aprobado de Mercado Pago (webhook o vuelta del checkout). Revisa monto y moneda. */
export async function acreditarPagoMp(
  sb: SupabaseClient,
  pago: { id: number; status: string; external_reference: string | null; transaction_amount: number; currency_id: string },
  origen: string,
) {
  if (pago.status !== "approved" || pago.currency_id !== "ARS" || !pago.external_reference) return false;
  const id = Number(pago.external_reference);
  const { data } = await sb.from("pedidos").select("total").eq("id", id).maybeSingle<{ total: number }>();
  if (!data || pago.transaction_amount + 1 < data.total) return false;
  const r = await cambiarEstado(sb, id, "pagado", {
    origen, por: "Mercado Pago", desde: ["pendiente_pago", "cancelado"],
    extra: { mp_pago_id: String(pago.id), pagado_en: new Date().toISOString() },
  });
  return r.ok;
}
