import type { Metadata } from "next";
import { Checkout } from "@/components/Checkout";
import { CabezaPagina } from "@/components/CabezaPagina";

export const metadata: Metadata = { title: "Tu carrito", robots: { index: false } };

export default function CarritoPagina() {
  return (
    <>
      <CabezaPagina titulo="Tu carrito" />
      <section className="mx-auto max-w-[var(--ancho-max)] px-4 pb-16 pt-2 md:px-8">
        <Checkout />
      </section>
    </>
  );
}
