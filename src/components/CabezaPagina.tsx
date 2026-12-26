import type { ReactNode } from "react";
import { CerroFranja, TINTAS_BASE, type Tintas } from "./Cerro";

type Props = {
  titulo: ReactNode;
  bajada?: ReactNode;
  /** Arriba del título: migas de pan o el nombre de la fecha */
  arriba?: ReactNode;
  tintas?: Tintas;
  /** El contenido de la página va en una columna angosta */
  angosta?: boolean;
};

/** La cabeza de cada página: el cielo del afiche con el título, y la cordillera abajo. */
export function CabezaPagina({ titulo, bajada, arriba, tintas = TINTAS_BASE, angosta = false }: Props) {
  const oscuro = tintas !== TINTAS_BASE && esOscuro(tintas.cielo);
  return (
    <div style={{ background: tintas.cielo }} className={oscuro ? "text-papel" : "text-tinta"}>
      <div className={`mx-auto px-4 pt-8 md:px-8 md:pt-12 ${angosta ? "max-w-3xl" : "max-w-[var(--ancho-max)]"}`}>
        {arriba}
        <h1 className="entrada max-w-[22ch] text-[clamp(2.1rem,6vw,4.4rem)]">{titulo}</h1>
        {bajada && <p className={`entrada mt-4 max-w-[38rem] md:text-lg ${oscuro ? "text-papel/85" : "text-tinta-suave"}`} style={{ "--i": 1 } as React.CSSProperties}>{bajada}</p>}
      </div>
      <CerroFranja tintas={tintas} className="mt-6 block h-[72px] w-full md:mt-8 md:h-[118px]" />
    </div>
  );
}

function esOscuro(hex: string) {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return false;
  const n = parseInt(m[1], 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 110;
}
