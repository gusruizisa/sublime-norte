import { supabaseServidor } from "@/lib/supabase/servidor";

// Solo manda el link de acceso a los mails cargados en la tabla "equipo".
// La respuesta es siempre la misma, para no revelar quién está.
export async function POST(req: Request) {
  const sb = supabaseServidor();
  if (!sb) return Response.json({ error: "Falta configurar la clave secreta de Supabase." }, { status: 503 });
  const { email } = (await req.json().catch(() => ({}))) as { email?: string };
  const mail = email?.trim().toLowerCase() ?? "";
  if (mail) {
    const { data } = await sb.from("equipo").select("email").eq("email", mail).maybeSingle();
    if (data) {
      const { error } = await sb.auth.signInWithOtp({ email: mail, options: { emailRedirectTo: `${new URL(req.url).origin}/panel` } });
      if (error) console.error("panel/entrar", error.message);
    }
  }
  return Response.json({ ok: true });
}
