import Link from "next/link";
import { LogoIcono } from "./Logo";
import { Filo } from "./Cerro";
import { MARCA, linkWhatsApp } from "@/lib/marca";

export function Footer() {
  const wa = linkWhatsApp("¡Hola Sublime Norte! Quería hacerles una consulta.");
  return (
    <footer className="mt-20 md:mt-28">
      <Filo color="var(--color-tinta)" />
      <div className="bg-tinta text-papel">
        <div className="mx-auto grid max-w-[var(--ancho-max)] gap-10 px-4 pb-12 pt-6 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)] md:px-8 md:pb-16">
          <div>
            <LogoIcono className="h-14 w-14" tinta="#eef0ec" />
            <p className="mt-4 font-display text-2xl font-extrabold uppercase [font-stretch:125%]">Sublime Norte</p>
            <p className="mt-1 text-sm text-papel/75">Estampados en {MARCA.ciudad}. Envíos a todo el país.</p>
          </div>
          <nav aria-label="Pie de página" className="grid content-start gap-1 text-sm">
            <Link href="/catalogo" className="py-1.5 hover:text-sol">Catálogo</Link>
            <Link href="/empresas" className="py-1.5 hover:text-sol">Empresas y egresados</Link>
            <Link href="/fechas" className="py-1.5 hover:text-sol">Fechas especiales</Link>
            <Link href="/links" className="py-1.5 hover:text-sol">Todos nuestros links</Link>
          </nav>
          <div className="grid content-start gap-1 text-sm">
            <a href={`https://instagram.com/${MARCA.instagram}`} className="py-1.5 hover:text-sol">Instagram @{MARCA.instagram}</a>
            {wa && <a href={wa} className="py-1.5 hover:text-sol">Escribinos por WhatsApp</a>}
            <p className="py-1.5 text-papel/75">Producción: {MARCA.plazo}.</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
