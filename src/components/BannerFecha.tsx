"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { fechasActivas } from "@/lib/calendario";

// La fecha de hoy se lee solo en el navegador (en el servidor no se muestra nada).
const sinSuscripcion = () => () => {};
const hoyNavegador = () => new Date().toDateString();
const hoyServidor = () => null;

/** Muestra la colección de la fecha festiva más cercana. Se calcula en el navegador para usar la fecha de hoy. */
export function BannerFecha() {
  const hoy = useSyncExternalStore(sinSuscripcion, hoyNavegador, hoyServidor);
  const fecha = hoy ? fechasActivas(new Date(hoy))[0] : null;
  if (!fecha) return null;
  const cuando = fecha.faltan === 0 ? "es hoy" : fecha.faltan === 1 ? "es mañana" : `faltan ${fecha.faltan} días`;
  return (
    <Link
      href={`/fechas/${fecha.slug}`}
      className="mt-8 flex flex-col gap-1 rounded-sm bg-sol px-5 py-4 text-tinta transition-colors hover:bg-tinta hover:text-papel sm:flex-row sm:items-center sm:justify-between"
    >
      <span>
        <span className="cifra text-xl">{fecha.nombre}: {cuando}.</span>{" "}
        <span>{fecha.titulo}</span>
      </span>
      <span className="font-medium underline underline-offset-4">Ver la colección</span>
    </Link>
  );
}
