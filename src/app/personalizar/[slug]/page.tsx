import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PersonalizadorCliente } from "@/components/personalizador/PersonalizadorCliente";
import { productoPorSlug, productosPublicados } from "@/lib/productos";

export function generateStaticParams() {
  return productosPublicados().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/personalizar/[slug]">): Promise<Metadata> {
  const p = productoPorSlug((await params).slug);
  return p ? { title: `Personalizá: ${p.nombre}`, description: `Subí tu foto o escribí tu texto y mirá cómo queda antes de pedir: ${p.nombre.toLowerCase()}.` } : {};
}

export default function PersonalizarPagina({ params }: PageProps<"/personalizar/[slug]">) {
  return (
    <Suspense fallback={<div className="mx-auto max-w-6xl px-4 pt-10" aria-busy="true" />}>
      <Contenido params={params} />
    </Suspense>
  );
}

async function Contenido({ params }: { params: Promise<{ slug: string }> }) {
  const producto = productoPorSlug((await params).slug);
  if (!producto) notFound();
  return (
    <section className="mx-auto max-w-6xl px-4 pb-16 pt-6">
      <nav aria-label="Ubicación" className="text-sm text-tinta-suave">
        <Link href="/catalogo" className="underline underline-offset-4">Catálogo</Link>
        <span aria-hidden> / </span>
        <Link href={`/producto/${producto.slug}`} className="underline underline-offset-4">{producto.nombre}</Link>
      </nav>
      <h1 className="mt-3 text-3xl font-bold md:text-4xl">Armá tu diseño</h1>
      <p className="mt-2 max-w-prose text-tinta-suave">Lo que ves acá es lo que imprimimos, a tamaño real.</p>
      <div className="mt-6">
        <Suspense>
          <PersonalizadorCliente producto={producto} />
        </Suspense>
      </div>
    </section>
  );
}
