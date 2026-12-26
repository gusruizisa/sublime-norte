import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/** Cliente con la clave secreta: solo en el servidor, salta la seguridad por filas. */
export function supabaseServidor(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const clave = process.env.SUPABASE_SECRET_KEY;
  if (!url || !clave) return null;
  return createClient(url, clave, { auth: { persistSession: false, autoRefreshToken: false } });
}

/** Revisa que quien llama sea del equipo (token de sesión del panel). Devuelve su mail o null. */
export async function emailDelEquipo(sb: SupabaseClient, req: Request): Promise<string | null> {
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return null;
  const { data } = await sb.auth.getUser(token);
  const email = data.user?.email?.toLowerCase();
  if (!email) return null;
  const { data: fila } = await sb.from("equipo").select("email").eq("email", email).maybeSingle();
  return fila ? email : null;
}
