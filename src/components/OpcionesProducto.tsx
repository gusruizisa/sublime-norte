"use client";

// Las opciones elegidas en la página de producto (color, estampa, forma…), compartidas
// entre el Configurador y la vista 3D: cambiás una opción y el modelo cambia al toque.

import { createContext, useContext, useState, type Dispatch, type SetStateAction } from "react";
import type { Producto } from "@/lib/productos";

type Estado = [Record<string, string>, Dispatch<SetStateAction<Record<string, string>>>];
const Contexto = createContext<Estado | null>(null);

const iniciales = (p: Producto) => Object.fromEntries(p.opciones.map((g) => [g.nombre, g.opciones[0].valor]));

export function OpcionesProducto({ producto, children }: { producto: Producto; children: React.ReactNode }) {
  const estado = useState(() => iniciales(producto));
  return <Contexto.Provider value={estado}>{children}</Contexto.Provider>;
}

/** Dentro de <OpcionesProducto> usa las compartidas; afuera, unas propias. */
export function useOpciones(producto: Producto): Estado {
  const compartidas = useContext(Contexto);
  const propias = useState(() => iniciales(producto));
  return compartidas ?? propias;
}
