import type { Metadata } from "next";
import { Suspense } from "react";
import { FormPresupuesto } from "@/components/FormPresupuesto";
import { CabezaPagina } from "@/components/CabezaPagina";
import { Escalera } from "@/components/Escalera";
import { TOPE_PRESUPUESTO } from "@/lib/precios";

export const metadata: Metadata = {
  title: "Empresas, eventos y egresados",
  description: "Regalos corporativos, merchandising y promos de egresados con precio por cantidad. Pedí presupuesto.",
};

const LOGO = [
  { titulo: "Mejor en PDF, SVG o PNG sin fondo.", texto: "Si tenés el logo en vector (PDF, SVG, AI), sale nítido a cualquier tamaño. Si es PNG, que tenga fondo transparente." },
  { titulo: "Que no se pixele.", texto: "Si al hacer zoom ves cuadraditos, se imprime igual. Si solo tenés una versión chica, mandala igual y te decimos si alcanza." },
  { titulo: "El blanco no se imprime.", texto: "La sublimación no usa tinta blanca: lo blanco queda del color del producto. Si tu logo es blanco, lo ponemos sobre un fondo de color." },
  { titulo: "Remeras y buzos, blancos o claros.", texto: "La tinta tiñe la tela, no la tapa: sobre telas oscuras no se ve." },
  { titulo: "Lo revisamos antes de producir.", texto: "Si algo puede salir mal, te avisamos y te mandamos la prueba digital para que la apruebes." },
];

export default function Empresas() {
  return (
    <>
      <CabezaPagina
        titulo="Pedidos por cantidad"
        bajada="Tazas con el logo, remeras para el evento, buzos para la promo. Contanos qué necesitás y te respondemos con precio y plazo en el día hábil."
      />
      <section className="mx-auto grid max-w-[var(--ancho-max)] gap-12 px-4 pt-10 md:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] md:gap-16 md:px-8 md:pt-14">
        <div>
          <h2 className="text-[clamp(1.6rem,3.4vw,2.4rem)]">Cuánto baja</h2>
          <div className="mt-6"><Escalera claro /></div>
          <ul className="mt-10 grid gap-0 border-t-2 border-tinta">
            <li className="border-b border-linea py-3">Hasta {TOPE_PRESUPUESTO - 1} unidades ves el precio con descuento directo en cada producto.</li>
            <li className="border-b border-linea py-3">Te mandamos una prueba digital antes de producir.</li>
            <li className="border-b border-linea py-3">Podemos poner un nombre distinto en cada unidad, sin costo extra.</li>
          </ul>

          <h2 className="mt-14 text-[clamp(1.6rem,3.4vw,2.4rem)]">Antes de mandar tu logo</h2>
          <ul className="mt-6 grid gap-0 border-t-2 border-tinta">
            {LOGO.map((l) => (
              <li key={l.titulo} className="border-b border-linea py-3">
                <strong className="font-medium">{l.titulo}</strong> <span className="text-tinta-suave">{l.texto}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-sm bg-blanco p-5 sm:p-8">
          <h2 className="text-[clamp(1.6rem,3.4vw,2.4rem)]">Pedí presupuesto</h2>
          <div className="mt-6">
            <Suspense>
              <FormPresupuesto />
            </Suspense>
          </div>
        </div>
      </section>
    </>
  );
}
