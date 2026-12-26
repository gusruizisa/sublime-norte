import type { Metadata } from "next";
import { CatalogoFiltrable } from "@/components/CatalogoFiltrable";
import { CabezaPagina } from "@/components/CabezaPagina";
import { productosPublicados } from "@/lib/productos";

export const metadata: Metadata = {
  title: "Catálogo y precios",
  description: "Tazas, remeras, buzos, gorras, almohadones, mousepads e imanes personalizados, con precio por cantidad.",
};

export default function Catalogo() {
  return (
    <>
      <CabezaPagina titulo="Catálogo" bajada="Precios por unidad. Dentro de cada producto ves cuánto baja si pedís más." />
      <section className="mx-auto max-w-[var(--ancho-max)] px-4 pt-8 md:px-8 md:pt-10">
        <CatalogoFiltrable productos={productosPublicados()} />
      </section>
    </>
  );
}
