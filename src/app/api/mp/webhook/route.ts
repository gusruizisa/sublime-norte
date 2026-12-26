import { supabaseServidor } from "@/lib/supabase/servidor";
import { firmaValida, leerPago, mpConfigurado } from "@/lib/mercadopago";
import { acreditarPagoMp } from "@/lib/pedidos-servidor";

// Mercado Pago avisa acá cada vez que cambia un pago. Siempre se consulta el pago a la API:
// el estado nunca se toma del aviso.
export async function POST(req: Request) {
  const url = new URL(req.url);
  let cuerpo: { type?: string; data?: { id?: string | number } } = {};
  try {
    cuerpo = await req.json();
  } catch {}
  const tipo = url.searchParams.get("type") ?? url.searchParams.get("topic") ?? cuerpo.type;
  const dataId = String(url.searchParams.get("data.id") ?? cuerpo.data?.id ?? "");
  if (tipo !== "payment" || !dataId) return new Response("ignorado", { status: 200 });
  if (!(await firmaValida(req, dataId))) return new Response("firma inválida", { status: 401 });

  const sb = supabaseServidor();
  if (!sb || !mpConfigurado()) return new Response("sin configurar", { status: 503 });
  const pago = await leerPago(dataId);
  if (pago) await acreditarPagoMp(sb, pago, url.origin);
  return new Response("ok", { status: 200 });
}
