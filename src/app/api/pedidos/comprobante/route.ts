import { supabaseServidor } from "@/lib/supabase/servidor";

const TIPOS: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "application/pdf": "pdf" };

// Comprobante de transferencia: paso "url" da permiso de subida; paso "listo" lo deja anotado en el pedido.
export async function POST(req: Request) {
  const sb = supabaseServidor();
  if (!sb) return Response.json({ error: "Sin conexión a la base de datos." }, { status: 503 });
  const b = (await req.json().catch(() => ({}))) as { token?: string; paso?: string; tipo?: string; path?: string };
  if (!b.token || !/^[0-9a-f-]{36}$/i.test(b.token)) return Response.json({ error: "Pedido no encontrado." }, { status: 404 });
  const { data: p } = await sb.from("pedidos").select("id, metodo_pago, estado").eq("token", b.token).maybeSingle<{ id: number; metodo_pago: string; estado: string }>();
  if (!p) return Response.json({ error: "Pedido no encontrado." }, { status: 404 });

  if (b.paso === "url") {
    const ext = TIPOS[b.tipo ?? ""];
    if (!ext) return Response.json({ error: "Subí una foto (JPG o PNG) o un PDF." }, { status: 400 });
    const path = `${p.id}/comprobante-${Date.now()}.${ext}`;
    const { data } = await sb.storage.from("comprobantes").createSignedUploadUrl(path);
    if (!data) return Response.json({ error: "No pudimos preparar la subida." }, { status: 500 });
    return Response.json({ path, token: data.token });
  }
  if (b.paso === "listo" && b.path?.startsWith(`${p.id}/comprobante-`)) {
    await sb.from("pedidos").update({ comprobante: b.path }).eq("id", p.id);
    return Response.json({ ok: true });
  }
  return Response.json({ error: "Pedido inválido." }, { status: 400 });
}
