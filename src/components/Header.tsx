import Link from "next/link";
import { Logo } from "./Logo";
import { CarritoBoton } from "./CarritoBoton";

const LINKS = [
  { href: "/catalogo", texto: "Catálogo" },
  { href: "/empresas", texto: "Empresas" },
  { href: "/fechas", texto: "Fechas" },
  { href: "/#como-funciona", texto: "Cómo funciona" },
];

// El encabezado es el cielo del afiche: toda página arranca en el mismo color.
export function Header() {
  return (
    <header className="sticky top-0 z-30 bg-cielo">
      <div className="mx-auto flex max-w-[var(--ancho-max)] items-center justify-between gap-4 px-4 py-2.5 md:px-8">
        <Link href="/" aria-label="Sublime Norte, ir al inicio" className="-ml-1 rounded-sm p-1">
          <Logo animado />
        </Link>
        <nav aria-label="Principal" className="flex items-center gap-1 text-[15px]">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="hidden rounded-sm px-3 py-2 underline-offset-[6px] hover:underline md:inline-block">
              {l.texto}
            </Link>
          ))}
          <Link href="/catalogo" className="boton boton-tinta min-h-10 px-4 text-sm md:hidden">
            Catálogo
          </Link>
          <CarritoBoton />
        </nav>
      </div>
    </header>
  );
}
