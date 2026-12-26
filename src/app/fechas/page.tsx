import type { Metadata } from "next";
import Link from "next/link";
import { FECHAS } from "@/lib/calendario";
import { TINTAS_FECHA } from "@/lib/temporadas";
import { CabezaPagina } from "@/components/CabezaPagina";

export const metadata: Metadata = {
  title: "Fechas especiales",
  description: "Regalos personalizados para cada fecha del año: Navidad, Día de la Madre, Día del Padre, egresados y más.",
};

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const ORD = ["", "primer", "segundo", "tercer", "cuarto"];

function cuando(r: (typeof FECHAS)[number]["regla"]) {
  if (r.tipo === "fija") return `${r.dia} de ${MESES[r.mes - 1]}`;
  if (r.tipo === "domingo") return `${ORD[r.n]} domingo de ${MESES[r.mes - 1]}`;
  if (r.tipo === "lunes") return `principios de ${MESES[r.mes - 1]}`;
  return "fecha variable";
}

export default function Fechas() {
  return (
    <>
      <CabezaPagina titulo="Fechas especiales" bajada="Cada fecha tiene su colección. Te conviene encargar unas dos semanas antes." angosta />
      <section className="mx-auto max-w-3xl px-4 pt-8 md:px-8">
        <ul className="border-t-2 border-tinta">
          {FECHAS.map((f) => {
            const t = TINTAS_FECHA[f.slug];
            return (
              <li key={f.slug} className="border-b border-linea">
                <Link href={`/fechas/${f.slug}`} className="group flex min-h-14 items-center gap-4 py-3">
                  {/* Las tintas de esa fecha, en chiquito */}
                  <span aria-hidden="true" className="flex h-6 w-10 shrink-0 overflow-hidden rounded-sm">
                    {t && [t.cielo, t.ladera, t.selva, t.sol].map((c) => <span key={c} className="flex-1" style={{ background: c }} />)}
                  </span>
                  <span className="flex flex-1 flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
                    <span className="text-xl font-bold [font-stretch:108%] group-hover:underline group-hover:underline-offset-4">{f.nombre}</span>
                    <span className="text-sm text-tinta-suave sm:text-right">{cuando(f.regla)}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}
