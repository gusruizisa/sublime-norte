import "server-only";

// Mercado Pago Checkout Pro por API (sin SDK: funciona igual en Cloudflare Workers).
const API = "https://api.mercadopago.com";

export const mpConfigurado = () => Boolean(process.env.MP_ACCESS_TOKEN);

type ItemMp = { title: string; quantity: number; unit_price: number };

export async function crearPreferencia(p: {
  id: number; email: string; items: ItemMp[]; origen: string; token: string;
}): Promise<string> {
  const vuelta = `${p.origen}/pedido/${p.token}`;
  const https = p.origen.startsWith("https://");
  const res = await fetch(`${API}/checkout/preferences`, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.MP_ACCESS_TOKEN}`, "Content-Type": "application/json", "X-Idempotency-Key": `pref-${p.id}` },
    body: JSON.stringify({
      items: p.items.map((i) => ({ ...i, currency_id: "ARS" })),
      payer: { email: p.email },
      external_reference: String(p.id),
      back_urls: { success: vuelta, pending: vuelta, failure: vuelta },
      ...(https ? { auto_return: "approved", notification_url: `${p.origen}/api/mp/webhook` } : {}),
      statement_descriptor: "SUBLIMENORTE",
      payment_methods: { installments: 6 },
    }),
  });
  if (!res.ok) throw new Error(`Mercado Pago respondió ${res.status}: ${await res.text()}`);
  const json = (await res.json()) as { init_point: string };
  return json.init_point;
}

export type PagoMp = { id: number; status: string; external_reference: string | null; transaction_amount: number; currency_id: string };

export async function leerPago(id: string): Promise<PagoMp | null> {
  if (!/^\d+$/.test(id)) return null;
  const res = await fetch(`${API}/v1/payments/${id}`, { headers: { Authorization: `Bearer ${process.env.MP_ACCESS_TOKEN}` } });
  return res.ok ? ((await res.json()) as PagoMp) : null;
}

/** Firma del webhook (x-signature). Si no hay clave configurada, se confía igual en la consulta a la API. */
export async function firmaValida(req: Request, dataId: string): Promise<boolean> {
  const secreto = process.env.MP_WEBHOOK_SECRET;
  if (!secreto) return true;
  const firma = req.headers.get("x-signature") ?? "";
  const partes = Object.fromEntries(firma.split(",").map((p) => p.trim().split("=") as [string, string]));
  if (!partes.ts || !partes.v1) return false;
  const manifiesto = `id:${dataId.toLowerCase()};request-id:${req.headers.get("x-request-id") ?? ""};ts:${partes.ts};`;
  const clave = await crypto.subtle.importKey("raw", new TextEncoder().encode(secreto), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", clave, new TextEncoder().encode(manifiesto));
  const hex = [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
  return hex === partes.v1;
}
