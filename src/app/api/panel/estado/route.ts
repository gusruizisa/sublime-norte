import { emailDelEquipo, supabaseServidor } from "@/lib/supabase/servidor";
import { cambiarEstado } from "@/lib/pedidos-servidor";
import { ESTADOS, type Estado } from "@/lib/pedido";

export async function POST(req: Request) {
  const sb = supabaseServidor();
  if (!sb) return Response.json({ error: "Falta configurar la clave secreta de Supabase." }, { status: 503 });
  const por = await emailDelEquipo(sb, req);
  if (!por) return Response.json({ error: "Tenés que entrar al panel de nuevo." }, { status: 401 });
  const b = (await req.json().catch(() => ({}))) as { id?: number; estado?: Estado };
  if (!b.id || !b.estado || !(b.estado in ESTADOS)) return Response.json({ error: "Datos inválidos." }, { status: 400 });
  const extra = b.estado === "pagado" ? { pagado_en: new Date().toISOString() } : undefined;
  const r = await cambiarEstado(sb, b.id, b.estado, { origen: new URL(req.url).origin, por, extra });
  if (!r.ok) return Response.json({ error: "No se pudo cambiar el estado." }, { status: 500 });
  return Response.json({ ok: true, mail: r.mail });
}
