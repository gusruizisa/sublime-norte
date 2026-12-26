import type { Metadata } from "next";
import Link from "next/link";
import { LogoAnimado } from "@/components/Logo";
import { BannerFecha } from "@/components/BannerFecha";
import { CerroFranja } from "@/components/Cerro";
import { MARCA, linkWhatsApp } from "@/lib/marca";

export const metadata: Metadata = { title: "Links", description: "Todo Sublime Norte en un lugar." };

// Página "link en bio" para Instagram. Cada link lleva ?utm para saber qué vino de Instagram.
const utm = "utm_source=instagram&utm_medium=bio";

export default function Links() {
  const wa = linkWhatsApp("¡Hola! Vengo de Instagram y quería consultar.");
  const items = [
    { href: `/catalogo?${utm}`, texto: "Catálogo y precios" },
    { href: `/producto/taza-ceramica-11oz?${utm}`, texto: "Taza con tu foto" },
    { href: `/empresas?${utm}`, texto: "Empresas y egresados: pedí presupuesto" },
    { href: `/fechas?${utm}`, texto: "Regalos por fecha especial" },
  ];
  return (
    <>
      <div className="bg-cielo">
        <div className="mx-auto max-w-md px-4 pt-8 text-center">
          <span className="logo-vivo inline-block"><LogoAnimado className="mx-auto h-20 w-20" titulo="Sublime Norte" /></span>
          <h1 className="mt-3 text-[2rem]">Sublime Norte</h1>
          <p className="mt-2 text-tinta-suave">Estampados personalizados en {MARCA.ciudad}. Envíos a todo el país.</p>
        </div>
        <CerroFranja className="mt-6 block h-[64px] w-full" />
      </div>
      <section className="mx-auto max-w-md px-4">
        <BannerFecha />
        <ul className="mt-6 grid gap-3">
          {items.map((i) => (
            <li key={i.href}>
              <Link href={i.href} className="boton boton-linea min-h-14 w-full bg-blanco px-4 text-center text-tinta">
                {i.texto}
              </Link>
            </li>
          ))}
          {wa && (
            <li>
              <a href={wa} className="boton boton-tinta min-h-14 w-full">Escribinos por WhatsApp</a>
            </li>
          )}
        </ul>
      </section>
    </>
  );
}
