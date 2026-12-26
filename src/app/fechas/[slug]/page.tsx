import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FECHAS, fechaPorSlug } from "@/lib/calendario";
import { productosPublicados } from "@/lib/productos";
import { ProductoCard } from "@/components/ProductoCard";
import { CabezaPagina } from "@/components/CabezaPagina";
import { TINTAS_FECHA } from "@/lib/temporadas";

export function generateStaticParams() {
  return FECHAS.map((f) => ({ slug: f.slug }));
}

export async function generateMetadata({ params }: PageProps<"/fechas/[slug]">): Promise<Metadata> {
  const f = fechaPorSlug((await params).slug);
  return f ? { title: `${f.nombre}: ${f.titulo}`, description: f.bajada } : {};
}

export default function FechaPagina({ params }: PageProps<"/fechas/[slug]">) {
  return (
    <Suspense fallback={<div className="min-h-[40vh] bg-cielo" aria-busy="true" />}>
      <ContenidoFecha params={params} />
    </Suspense>
  );
}

async function ContenidoFecha({ params }: { params: Promise<{ slug: string }> }) {
  const fecha = fechaPorSlug((await params).slug);
  if (!fecha) notFound();
  const productos = productosPublicados().filter((p) => p.fechas.includes(fecha.slug));

  return (
    <>
      <CabezaPagina
        tintas={TINTAS_FECHA[fecha.slug]}
        arriba={<p className="mb-3 text-sm"><Link href="/fechas" className="underline underline-offset-4">Todas las fechas</Link></p>}
        titulo={fecha.titulo}
        bajada={<><strong className="font-semibold">{fecha.nombre}.</strong> {fecha.bajada}</>}
      />
      <section className="mx-auto max-w-[var(--ancho-max)] px-4 pt-10 md:px-8">
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,16rem),1fr))] gap-x-4 gap-y-8">
          {productos.map((p) => <ProductoCard key={p.slug} producto={p} />)}
        </div>
      </section>
    </>
  );
}
