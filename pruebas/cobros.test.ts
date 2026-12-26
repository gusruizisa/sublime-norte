import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { firmaValida } from "@/lib/mercadopago";
import { acreditarPagoMp } from "@/lib/pedidos-servidor";

type Pedido = { id: number; estado: string; total: number; token: string; cliente_nombre: string; cliente_email: string };
let pedido: Pedido;
let historial: unknown[];

beforeEach(() => {
  delete process.env.RESEND_API_KEY; // las pruebas no mandan mails
  pedido = { id: 7, estado: "pendiente_pago", total: 20000, token: "t", cliente_nombre: "Ana", cliente_email: "ana@example.com" };
  historial = [];
});

/** Lo mínimo de Supabase que usa el código: filtra, actualiza y anota. */
const base = () => ({
  from(tabla: string) {
    let cambios: object | null = null;
    let coincide = true;
    const q = {
      select: () => q,
      update: (c: object) => { cambios = c; return q; },
      insert: async (f: unknown) => { if (tabla === "historial_estados") historial.push(f); return {}; },
      eq: (campo: keyof Pedido, v: unknown) => { coincide &&= pedido[campo] === v; return q; },
      in: (campo: keyof Pedido, v: unknown[]) => { coincide &&= v.includes(pedido[campo]); return q; },
      maybeSingle: async () => { if (coincide && cambios) Object.assign(pedido, cambios); return { data: coincide ? pedido : null, error: null }; },
    };
    return q;
  },
}) as unknown as SupabaseClient;

const pago = (extra = {}) => ({ id: 1, status: "approved", external_reference: "7", transaction_amount: 20000, currency_id: "ARS", ...extra });
const acreditar = (extra = {}) => acreditarPagoMp(base(), pago(extra), "https://example.com");

test("un pago aprobado por el total acredita el pedido", async () => {
  assert.equal(await acreditar(), true);
  assert.equal(pedido.estado, "pagado");
  assert.equal(historial.length, 1);
});

test("el mismo aviso repetido no acredita dos veces", async () => {
  await acreditar();
  assert.equal(await acreditar(), false);
  assert.equal(historial.length, 1);
});

test("no acredita pagos de menos, en otra moneda, pendientes ni de otro pedido", async () => {
  for (const extra of [{ transaction_amount: 100 }, { currency_id: "USD" }, { status: "pending" }, { external_reference: "8" }, { external_reference: null }]) {
    assert.equal(await acreditar(extra), false, JSON.stringify(extra));
  }
  assert.equal(pedido.estado, "pendiente_pago");
});

test("un aviso tardío no hace retroceder un pedido en producción", async () => {
  pedido.estado = "en_produccion";
  assert.equal(await acreditar(), false);
  assert.equal(pedido.estado, "en_produccion");
});

test("solo acepta avisos con la firma correcta", async () => {
  process.env.MP_WEBHOOK_SECRET = "clave-de-prueba";
  const v1 = createHmac("sha256", "clave-de-prueba").update("id:123;request-id:r1;ts:1700000000;").digest("hex");
  const aviso = (firma: string) => new Request("https://example.com", { method: "POST", headers: { "x-signature": firma, "x-request-id": "r1" } });
  assert.equal(await firmaValida(aviso(`ts=1700000000,v1=${v1}`), "123"), true);
  assert.equal(await firmaValida(aviso(`ts=1700000000,v1=${v1}`), "124"), false, "otro pago");
  assert.equal(await firmaValida(aviso(`ts=1700000001,v1=${v1}`), "123"), false, "otra hora");
  assert.equal(await firmaValida(aviso(""), "123"), false, "sin firma");
  delete process.env.MP_WEBHOOK_SECRET;
});
