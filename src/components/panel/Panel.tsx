"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { hayBase, supabaseNavegador } from "@/lib/supabase/navegador";
import { ESTADOS, FLUJO, siguienteEstado, type Estado } from "@/lib/pedido";
import { pesos } from "@/lib/marca";
import { TarjetaPedido, type PedidoPanel } from "./TarjetaPedido";

const PESTANAS: Estado[] = ["pagado", "en_produccion", "listo", "pendiente_pago", "entregado"];

export function Panel() {
  if (!hayBase) return <p className="mx-auto max-w-md px-4 py-16">El panel necesita la base de datos. Completá las claves de Supabase en <code>.env.local</code>.</p>;
  return <PanelConBase />;
}

function PanelConBase() {
  const sb = supabaseNavegador();
  const [sesion, setSesion] = useState<Session | null | undefined>(undefined);
  const [habilitado, setHabilitado] = useState<boolean | null>(null);
  const [pedidos, setPedidos] = useState<PedidoPanel[]>([]);
  const [pestana, setPestana] = useState<Estado>("pagado");
  const [cargando, setCargando] = useState(false);

  useEffect(() => {
    sb.auth.getSession().then(({ data }) => setSesion(data.session));
    const { data } = sb.auth.onAuthStateChange((_e, s) => setSesion(s));
    return () => data.subscription.unsubscribe();
  }, [sb]);

  const cargar = useCallback(async () => {
    setCargando(true);
    const { data: eq } = await sb.from("equipo").select("email").limit(1);
    setHabilitado(Boolean(eq?.length));
    const desde = new Date(Date.now() - 90 * 864e5).toISOString();
    const { data } = await sb
      .from("pedidos")
      .select("*, pedido_items(*)")
      .or(`estado.in.(pendiente_pago,pagado,en_produccion,listo),creado.gte.${desde}`)
      .order("creado", { ascending: true })
      .limit(300);
    setPedidos((data ?? []) as PedidoPanel[]);
    setCargando(false);
  }, [sb]);

  useEffect(() => {
    if (!sesion) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga inicial desde la base
    cargar();
    const t = setInterval(cargar, 60_000);
    const alVolver = () => document.visibilityState === "visible" && cargar();
    document.addEventListener("visibilitychange", alVolver);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", alVolver); };
  }, [sesion, cargar]);

  const porEstado = useMemo(() => {
    const m = Object.fromEntries(PESTANAS.map((e) => [e, [] as PedidoPanel[]])) as Record<Estado, PedidoPanel[]>;
    for (const p of pedidos) m[p.estado]?.push(p);
    m.entregado.reverse();
    return m;
  }, [pedidos]);

  const mes = useMemo(() => {
    const inicio = new Date(); inicio.setDate(1); inicio.setHours(0, 0, 0, 0);
    const pagos = pedidos.filter((p) => p.pagado_en && new Date(p.pagado_en) >= inicio && p.estado !== "cancelado");
    return { ventas: pagos.reduce((t, p) => t + p.subtotal, 0), ganancia: pagos.reduce((t, p) => t + p.subtotal - p.costo_insumos, 0), n: pagos.length };
  }, [pedidos]);

  async function cambiar(p: PedidoPanel, estado: Estado) {
    const token = (await sb.auth.getSession()).data.session?.access_token;
    const res = await fetch("/api/panel/estado", {
      method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ id: p.id, estado }),
    });
    const r = await res.json();
    if (!res.ok) throw new Error(r.error ?? "No se pudo cambiar.");
    setPedidos((xs) => xs.map((x) => (x.id === p.id ? { ...x, estado, pagado_en: estado === "pagado" ? new Date().toISOString() : x.pagado_en } : x)));
    return r.mail as boolean;
  }

  if (sesion === undefined) return <div className="mx-auto max-w-3xl px-4 pt-10" aria-busy="true" />;
  if (!sesion) return <Entrar />;
  if (habilitado === false) {
    return (
      <section className="mx-auto max-w-md px-4 pt-12 text-center">
        <h1 className="text-2xl">Tu mail no está habilitado</h1>
        <p className="mt-2 text-tinta-suave">Entraste como {sesion.user.email}. Pedile al taller que lo agregue al equipo.</p>
        <button onClick={() => sb.auth.signOut()} className="boton mt-6 min-h-12 rounded-sm border border-tinta px-6">Salir</button>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-3xl px-4 pb-20 pt-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Pedidos</h1>
        <div className="flex gap-2">
          <button onClick={cargar} className="boton min-h-11 rounded-sm border border-linea bg-blanco px-4 text-sm" aria-busy={cargando}>{cargando ? "Actualizando…" : "Actualizar"}</button>
          <button onClick={() => sb.auth.signOut()} className="boton min-h-11 rounded-sm px-3 text-sm text-tinta-suave">Salir</button>
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-3 gap-2 rounded-2xl bg-selva p-4 text-papel">
        <div><dt className="text-xs text-papel/70">Cobrados este mes</dt><dd className="font-display text-2xl">{mes.n}</dd></div>
        <div><dt className="text-xs text-papel/70">Ventas</dt><dd className="font-display text-xl">{pesos(mes.ventas)}</dd></div>
        <div><dt className="text-xs text-papel/70">Ganancia aprox.</dt><dd className="font-display text-xl">{pesos(mes.ganancia)}</dd></div>
      </dl>

      <div role="tablist" aria-label="Estado" className="-mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-1">
        {PESTANAS.map((e) => (
          <button key={e} role="tab" aria-selected={pestana === e} onClick={() => setPestana(e)}
            className={`boton min-h-12 shrink-0 rounded-sm border px-4 font-medium ${pestana === e ? "border-tinta bg-tinta text-papel" : "border-linea bg-blanco"}`}>
            {ESTADOS[e].corto}
            <span className={`ml-2 rounded-sm px-2 text-sm ${pestana === e ? "bg-papel/20" : "bg-papel"}`}>{porEstado[e].length}</span>
          </button>
        ))}
      </div>

      <div className="mt-4 grid gap-4">
        {porEstado[pestana].length === 0 && (
          <p className="rounded-2xl border border-dashed border-tinta/30 p-8 text-center text-tinta-suave">
            {pestana === "pagado" ? "No hay pedidos para hacer. ¡A descansar!" : "Nada por acá."}
          </p>
        )}
        {porEstado[pestana].map((p) => (
          <TarjetaPedido key={p.id} pedido={p} siguiente={siguienteEstado(p.estado)} onCambiar={cambiar} />
        ))}
      </div>
      <p className="mt-8 text-xs text-tinta-suave">Orden: {FLUJO.map((e) => ESTADOS[e].nombre).join(" → ")}. Los entregados se muestran de los últimos 90 días.</p>
    </section>
  );
}

function Entrar() {
  const [email, setEmail] = useState("");
  const [enviado, setEnviado] = useState(false);
  const [error, setError] = useState("");
  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/panel/entrar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
    if (!res.ok) setError((await res.json()).error ?? "No se pudo enviar.");
    else setEnviado(true);
  }
  return (
    <section className="mx-auto max-w-md px-4 pt-12">
      <h1 className="text-3xl font-bold">Panel de pedidos</h1>
      {enviado ? (
        <p className="mt-4 rounded-2xl bg-blanco p-5 text-lg">Si tu mail está habilitado, te llegó un link para entrar. Abrilo desde este mismo teléfono.</p>
      ) : (
        <form onSubmit={enviar} className="mt-6 grid gap-4">
          <label className="text-lg">Tu mail
            <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-2 block w-full rounded-2xl border border-linea bg-blanco px-4 py-4 text-lg" />
          </label>
          <button className="boton min-h-14 rounded-sm bg-tinta text-lg font-medium text-papel hover:bg-selva">Mandarme el link</button>
          {error && <p role="alert" className="text-sol-oscuro">{error}</p>}
        </form>
      )}
    </section>
  );
}
