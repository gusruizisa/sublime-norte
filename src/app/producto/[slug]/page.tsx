import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Configurador } from "@/components/Configurador";
import { OpcionesProducto } from "@/components/OpcionesProducto";
import { ProductoArte } from "@/components/ProductoArte";
import { Ver3DProducto } from "@/components/personalizador/Ver3DProducto";
import { CATEGORIAS, productoPorSlug, productosPublicados } from "@/lib/productos";
import { MARCA, pesos } from "@/lib/marca";

export function generateStaticParams() {
  return productosPublicados().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/producto/[slug]">): Promise<Metadata> {
  const p = productoPorSlug((await params).slug);
  if (!p) return {};
  // Precio + plazo + envío en la descripción: es lo que se lee en el resultado de Google.
  const desde = p.precio > 0 ? ` Desde ${pesos(p.precio)}.` : "";
  return { title: p.nombre, description: `${p.resumen}${desde} Hecho en Tucumán en ${MARCA.plazo}, con envío a todo el país.` };
}

export default function ProductoPagina({ params }: PageProps<"/producto/[slug]">) {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" aria-busy="true" />}>
      <ContenidoProducto params={params} />
    </Suspense>
  );
}

async function ContenidoProducto({ params }: { params: Promise<{ slug: string }> }) {
  const producto = productoPorSlug((await params).slug);
  if (!producto) notFound();

  return (
    <section className="pb-2">
      <div className="mx-auto max-w-[var(--ancho-max)] px-4 pt-5 md:px-8">
      <nav aria-label="Ubicación" className="text-sm text-tinta-suave">
        <Link href="/catalogo" className="underline underline-offset-4 hover:text-tinta">Catálogo</Link>
        <span aria-hidden="true" className="mx-2">/</span>
        {CATEGORIAS[producto.categoria]}
      </nav>
      <OpcionesProducto producto={producto}>
      <div className="mt-4 grid gap-8 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] md:gap-12">
        <div className="md:sticky md:top-20 md:self-start">
          <Ver3DProducto producto={producto}>
            <ProductoArte producto={producto} className="h-full w-full" sizes="(min-width: 768px) 560px, 100vw" />
          </Ver3DProducto>
        </div>
        <div>
          <h1 className="text-[clamp(2rem,4.4vw,3.4rem)]">{producto.nombre}</h1>
          <p className="mt-2 text-lg text-tinta-suave">{producto.resumen}</p>
          <ul className="mt-5 grid gap-1.5 text-[15px]">
            {producto.detalle.map((d) => (
              <li key={d} className="flex gap-3"><span aria-hidden="true" className="mt-[0.55em] h-2 w-2 shrink-0 bg-sol" />{d}</li>
            ))}
            <li className="flex gap-3"><span aria-hidden="true" className="mt-[0.55em] h-2 w-2 shrink-0 bg-sol" />Lo producimos en {MARCA.plazo}.</li>
          </ul>
          <div className="mt-8">
            <Configurador producto={producto} />
          </div>
        </div>
      </div>
      </OpcionesProducto>
      </div>
    </section>
  );
}
