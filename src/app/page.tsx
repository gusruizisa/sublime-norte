import Link from "next/link";
import { HeroTransfer } from "@/components/HeroTransfer";
import { BannerFecha } from "@/components/BannerFecha";
import { ProductoCard } from "@/components/ProductoCard";
import { productosPublicados, productoPorSlug } from "@/lib/productos";
import { TRAMOS, TOPE_PRESUPUESTO } from "@/lib/precios";
import { MARCA, pesos } from "@/lib/marca";
import { ComoFunciona } from "@/components/ComoFunciona";
import { Escalera } from "@/components/Escalera";
import { Filo } from "@/components/Cerro";

const PASOS = [
  { titulo: "Elegís el producto", texto: "Taza, remera, buzo, gorra, almohadón, mousepad o imanes. Ves el precio al toque, también por cantidad." },
  { titulo: "Nos pasás tu diseño", texto: "Una foto, un dibujo, una frase o el logo de tu empresa. Si no tenés nada armado, lo diseñamos con vos." },
  { titulo: "Lo imprimimos y planchamos", texto: `Imprimimos con tinta de sublimación y la fijamos con calor. Tarda ${MARCA.plazo}.` },
  { titulo: "Te llega o lo retirás", texto: "Cadete o Uber Moto en Gran Tucumán, y correo al resto del país." },
];

const PREGUNTAS = [
  { p: "¿Se borra con los lavados?", r: "No. En la sublimación la tinta se vuelve gas y entra en el material: no queda una capa encima que se pueda pelar o cuartear. Las tazas se pueden lavar en lavavajillas." },
  { p: "¿Qué calidad tiene que tener mi foto?", r: "Con una foto sacada con el celular alcanza. Si la imagen es muy chica para el tamaño de impresión, te avisamos antes de imprimir." },
  { p: "¿Por qué las remeras son blancas o claras?", r: "La sublimación tiñe la tela, no la tapa. Sobre blanco los colores salen tal cual; sobre telas oscuras no se ven. Por eso usamos poliéster blanco." },
  { p: "¿Hacen pedidos para empresas o egresados?", r: `Sí. Hasta ${TOPE_PRESUPUESTO - 1} unidades ves el precio con descuento en la web; desde ${TOPE_PRESUPUESTO}, te armamos un presupuesto a medida.` },
  { p: "¿Lo tienen para mañana?", r: `Lo producimos en ${MARCA.plazo}. Si lo necesitás antes, escribinos por WhatsApp antes de comprar: según cómo venga la semana a veces se puede, pero no lo prometemos sin confirmarlo.` },
  { p: "¿Cómo pago?", r: "Con Mercado Pago (tarjeta, débito o dinero en cuenta) o por transferencia." },
];

export default function Inicio() {
  const productos = productosPublicados();
  const maximo = Math.round(TRAMOS[TRAMOS.length - 1].descuento * 100);
  const taza = productoPorSlug("taza-ceramica-11oz");

  return (
    <>
      <HeroTransfer
        titulo="Estampalo en Tucumán."
        bajada="Tazas, remeras, buzos y regalos con tu foto, tu frase o tu logo. Lo ves en 3D antes de pagar."
        precio={taza ? `La taza sale ${pesos(taza.precio)} y baja hasta ${maximo} % por cantidad.` : `Hasta ${maximo} % menos por cantidad.`}
      />
      <Filo color="var(--color-papel)" className="-mt-px bg-tinta" />

      <div className="mx-auto max-w-[var(--ancho-max)] px-4 md:px-8">
        <BannerFecha />
      </div>

      <section className="mx-auto max-w-[var(--ancho-max)] px-4 pt-14 md:px-8 md:pt-20" aria-labelledby="productos">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
          <h2 id="productos" className="text-[clamp(1.9rem,5vw,3.6rem)]">Qué estampamos</h2>
          <Link href="/catalogo" className="mb-1 shrink-0 text-sm font-medium underline underline-offset-4 hover:text-sol-oscuro">Todo el catálogo</Link>
        </div>
        <p className="mt-3 max-w-[40rem] text-tinta-suave">Cada producto con la medida real de la estampa. En la página de cada uno lo girás en 3D con tu diseño.</p>
        <div className="mt-8 grid grid-cols-[repeat(auto-fill,minmax(min(100%,16rem),1fr))] gap-x-4 gap-y-8">
          {productos.map((p) => (
            <ProductoCard key={p.slug} producto={p} />
          ))}
        </div>
      </section>

      <section id="como-funciona" className="mx-auto max-w-[var(--ancho-max)] scroll-mt-20 px-4 pt-20 md:px-8 md:pt-28" aria-labelledby="pasos">
        <h2 id="pasos" className="text-[clamp(1.9rem,5vw,3.6rem)]">Cómo funciona</h2>
        <ComoFunciona pasos={PASOS} />
      </section>

      <Filo color="var(--color-selva)" className="mt-20 md:mt-28" />
      <section className="bg-selva text-papel" aria-labelledby="empresas">
        <div className="mx-auto grid max-w-[var(--ancho-max)] gap-10 px-4 pb-16 pt-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] md:items-end md:px-8 md:pb-24">
          <div>
            <h2 id="empresas" className="text-[clamp(1.9rem,5vw,3.6rem)]">Empresas, eventos y egresados</h2>
            <p className="mt-5 max-w-[32rem] text-papel/85">
              Tazas con el logo para el equipo, remeras para el evento, buzos para la promo. El descuento se aplica solo según la cantidad, y desde {TOPE_PRESUPUESTO} unidades te armamos un precio a medida.
            </p>
            <Link href="/empresas" className="boton boton-papel mt-7">Pedir presupuesto</Link>
          </div>
          <Escalera />
        </div>
      </section>
      <Filo color="var(--color-papel)" className="bg-selva" invertido />

      <section className="mx-auto grid max-w-[var(--ancho-max)] gap-12 px-4 pt-12 md:grid-cols-2 md:gap-16 md:px-8 md:pt-16" aria-label="Envíos y preguntas frecuentes">
        <div>
          <h2 id="envios" className="text-[clamp(1.8rem,4vw,2.8rem)]">Envíos</h2>
          <dl className="mt-6 grid gap-6">
            <div className="border-t-2 border-tinta pt-4">
              <dt className="text-xl font-bold [font-stretch:108%]">Gran Tucumán</dt>
              <dd className="mt-1 text-tinta-suave">Cadete con tarifa fija por zona (San Miguel, Yerba Buena, Tafí Viejo, Lules y alrededores). Si lo necesitás ya, lo mandamos por Uber Moto.</dd>
            </div>
            <div className="border-t-2 border-tinta pt-4">
              <dt className="text-xl font-bold [font-stretch:108%]">Resto del país</dt>
              <dd className="mt-1 text-tinta-suave">Por correo, a domicilio o a sucursal. El costo se calcula al finalizar la compra según tu provincia.</dd>
            </div>
          </dl>
        </div>
        <div>
          <h2 className="text-[clamp(1.8rem,4vw,2.8rem)]">Preguntas frecuentes</h2>
          <div className="mt-6 divide-y divide-linea border-y-2 border-tinta">
            {PREGUNTAS.map((q) => (
              <details key={q.p} className="group py-4">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 font-semibold">
                  {q.p}
                  <svg viewBox="0 0 20 20" className="h-5 w-5 shrink-0 transition-transform duration-300 group-open:rotate-45" aria-hidden="true">
                    <path d="M10 3v14M3 10h14" stroke="currentColor" strokeWidth="2" />
                  </svg>
                </summary>
                <p className="mt-2 max-w-[36rem] text-tinta-suave">{q.r}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
