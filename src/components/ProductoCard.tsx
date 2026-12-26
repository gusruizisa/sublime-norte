import Link from "next/link";
import type { Producto } from "@/lib/productos";
import { pesos } from "@/lib/marca";
import { TRAMOS } from "@/lib/precios";
import { ProductoArte } from "./ProductoArte";

export function ProductoCard({ producto }: { producto: Producto }) {
  const mejor = TRAMOS[TRAMOS.length - 1];
  return (
    <Link href={`/producto/${producto.slug}`} className="levanta group flex h-full flex-col">
      <ProductoArte producto={producto} className="aspect-square overflow-hidden rounded-sm" />
      <div className="flex flex-1 flex-col gap-1 border-t-2 border-tinta pt-3 mt-3">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="text-lg group-hover:underline group-hover:underline-offset-4">{producto.nombre}</h3>
          <span className="cifra shrink-0 text-lg">{pesos(producto.precio)}</span>
        </div>
        <p className="text-sm text-tinta-suave">{producto.resumen}</p>
        <p className="mt-auto pt-1 text-sm font-medium text-selva">Hasta {Math.round(mejor.descuento * 100)} % menos por cantidad</p>
      </div>
    </Link>
  );
}
