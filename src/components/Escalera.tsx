import { TRAMOS, TOPE_PRESUPUESTO } from "@/lib/precios";
import { Contador } from "./Contador";

// Los descuentos por cantidad como una ladera que sube: cada tramo es un escalón
// más alto. El último escalón (presupuesto) lleva el sol.
export function Escalera({ claro = false }: { claro?: boolean }) {
  const pasos = [
    ...TRAMOS.map((t, i) => ({
      unidades: `${t.desde} a ${TRAMOS[i + 1] ? TRAMOS[i + 1].desde - 1 : TOPE_PRESUPUESTO - 1}`,
      descuento: Math.round(t.descuento * 100),
    })),
    { unidades: `${TOPE_PRESUPUESTO} o más`, descuento: -1 },
  ];
  const tinta = claro ? "text-tinta" : "text-papel";
  return (
    <figure>
      <figcaption className="sr-only">
        Descuento por cantidad: {pasos.map((p) => `${p.unidades} unidades, ${p.descuento < 0 ? "precio a medida" : p.descuento === 0 ? "precio de lista" : `${p.descuento} % menos`}`).join("; ")}.
      </figcaption>
      <ol className="grid grid-cols-6 items-end gap-1 sm:gap-1.5" aria-hidden="true">
        {pasos.map((p, i) => {
          const ultimo = p.descuento < 0;
          return (
            <li key={p.unidades} className="flex flex-col justify-end">
              <span className={`cifra mb-2 block text-[clamp(1rem,3.4vw,2rem)] leading-none ${tinta}`}>
                {ultimo ? "A medida" : p.descuento === 0 ? "Lista" : <>−<Contador hasta={p.descuento} />%</>}
              </span>
              <span
                className={`block rounded-t-sm ${ultimo ? "bg-sol" : i % 2 ? "bg-ladera" : "bg-cielo"}`}
                style={{ height: `${2.2 + i * 1.6}rem` }}
              />
              <span className={`mt-2 block text-xs sm:text-sm ${claro ? "text-tinta-suave" : "text-papel/75"}`}>{p.unidades}</span>
            </li>
          );
        })}
      </ol>
    </figure>
  );
}
