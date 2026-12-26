"use client";

import dynamic from "next/dynamic";
import type { Producto } from "@/lib/productos";
import { FUENTES } from "./fuentes";
import { LogoAnimado } from "../Logo";

// El editor usa canvas y WebGL: solo corre en el navegador.
const Personalizador = dynamic(() => import("./Personalizador").then((m) => m.Personalizador), {
  ssr: false,
  loading: () => (
    <div className="grid min-h-[60vh] place-content-center justify-items-center gap-3 rounded-2xl border border-linea bg-blanco text-sm text-tinta-suave" aria-busy="true">
      <LogoAnimado cargando className="h-14 w-14 text-tinta" />
      Preparando el editor…
    </div>
  ),
});

export function PersonalizadorCliente({ producto }: { producto: Producto }) {
  return <Personalizador producto={producto} fuentes={FUENTES} />;
}
