"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/** La web se puede ver sin base de datos: en ese caso no hay pedidos ni panel. */
export const hayBase = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);

let cliente: SupabaseClient | null = null;

/** Cliente público (clave publicable). Solo ve lo que la seguridad por filas permite. */
export function supabaseNavegador(): SupabaseClient {
  cliente ??= createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { flowType: "implicit", detectSessionInUrl: true, persistSession: true },
  });
  return cliente;
}
