"use client";

import { useState } from "react";
import { supabaseNavegador } from "@/lib/supabase/navegador";

export function SubirComprobante({ token, yaSubido }: { token: string; yaSubido: boolean }) {
  const [estado, setEstado] = useState<"nada" | "subiendo" | "listo" | "error">(yaSubido ? "listo" : "nada");
  const [mensaje, setMensaje] = useState("");

  async function subir(f: File | undefined) {
    if (!f) return;
    setEstado("subiendo");
    try {
      const pedir = (cuerpo: object) =>
        fetch("/api/pedidos/comprobante", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, ...cuerpo }) }).then(async (r) => {
          const j = await r.json();
          if (!r.ok) throw new Error(j.error);
          return j;
        });
      const { path, token: permiso } = await pedir({ paso: "url", tipo: f.type });
      const { error } = await supabaseNavegador().storage.from("comprobantes").uploadToSignedUrl(path, permiso, f, { contentType: f.type });
      if (error) throw new Error("No se pudo subir el archivo.");
      await pedir({ paso: "listo", path });
      setEstado("listo");
    } catch (e) {
      setMensaje(e instanceof Error ? e.message : "No se pudo subir.");
      setEstado("error");
    }
  }

  if (estado === "listo") {
    return <p className="rounded-xl bg-selva/10 px-4 py-3 text-sm text-selva" role="status">Recibimos tu comprobante. Lo revisamos y te avisamos por mail cuando se acredite.</p>;
  }
  return (
    <div className="grid gap-2">
      <label className="boton inline-flex min-h-12 cursor-pointer items-center justify-center rounded-sm bg-tinta px-5 font-medium text-papel hover:bg-selva">
        {estado === "subiendo" ? "Subiendo…" : "Subir comprobante"}
        <input type="file" accept="image/*,application/pdf" className="sr-only" disabled={estado === "subiendo"} onChange={(e) => subir(e.target.files?.[0])} />
      </label>
      <p className="text-xs text-tinta-suave">Una captura de pantalla de la transferencia alcanza.</p>
      {estado === "error" && <p role="alert" className="text-sm text-sol-oscuro">{mensaje}</p>}
    </div>
  );
}
