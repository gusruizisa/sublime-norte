"use client";

import { useState } from "react";
import { CATEGORIAS, type Categoria, type Producto } from "@/lib/productos";
import { ProductoCard } from "./ProductoCard";

export function CatalogoFiltrable({ productos }: { productos: Producto[] }) {
  const [cat, setCat] = useState<Categoria | "todas">("todas");
  const presentes = Object.entries(CATEGORIAS).filter(([k]) => productos.some((p) => p.categoria === k)) as [Categoria, string][];
  const visibles = cat === "todas" ? productos : productos.filter((p) => p.categoria === cat);

  return (
    <>
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 md:mx-0 md:flex-wrap md:px-0" role="group" aria-label="Filtrar por categoría">
        {[["todas", "Todo"] as const, ...presentes].map(([k, nombre]) => (
          <button
            key={k}
            type="button"
            aria-pressed={cat === k}
            onClick={() => setCat(k)}
            className={`min-h-11 shrink-0 rounded-sm border-[1.5px] px-4 text-sm font-medium transition-colors ${cat === k ? "border-tinta bg-tinta text-papel" : "border-tinta/25 hover:border-tinta"}`}
          >
            {nombre}
          </button>
        ))}
      </div>
      <div className="mt-8 grid grid-cols-[repeat(auto-fill,minmax(min(100%,16rem),1fr))] gap-x-4 gap-y-8">
        {visibles.map((p) => <ProductoCard key={p.slug} producto={p} />)}
      </div>
    </>
  );
}
