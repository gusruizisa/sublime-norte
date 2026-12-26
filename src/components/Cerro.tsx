import { useId, type CSSProperties } from "react";

// El Aconquija en planos de tinta plana: las mismas cuatro pasadas del logo "Capas de tinta",
// ahora rellenas, de la más lejana (nieve) a la más cercana (selva). Se recorta desde los
// costados para que la cumbre siempre quede a la vista.

/** Tintas de cada plano. Cada fecha comercial puede reimprimir el paisaje con otras. */
export type Tintas = { cielo: string; nieve: string; ladera: string; monte: string; selva: string; sol: string };

export const TINTAS_BASE: Tintas = {
  cielo: "var(--color-cielo)",
  nieve: "var(--color-papel)",
  ladera: "var(--color-ladera)",
  monte: "var(--color-monte)",
  selva: "var(--color-selva)",
  sol: "var(--color-sol)",
};

// Cumbres (de atrás hacia adelante). La línea más lejana repite la silueta del logo.
const PLANOS: { clave: keyof Omit<Tintas, "cielo" | "sol">; d: string }[] = [
  { clave: "nieve", d: "M0 330 L250 196 L420 268 L720 92 L980 236 L1180 178 L1440 252 V600 H0 Z" },
  { clave: "ladera", d: "M0 360 L250 226 L420 298 L720 122 L980 266 L1180 208 L1440 282 V600 H0 Z" },
  { clave: "monte", d: "M0 440 L310 318 L540 392 L860 270 L1150 372 L1440 318 V600 H0 Z" },
  { clave: "selva", d: "M0 520 L380 424 L660 486 L1000 400 L1440 484 V600 H0 Z" },
];

type Props = {
  tintas?: Tintas;
  className?: string;
  /** Anima los planos como pasadas de serigrafía (una sola vez, al cargar) */
  animado?: boolean;
};

/**
 * Sol de afiche: disco con dos halos en la misma tinta más rebajada y, si es grande,
 * franjas de cielo que lo cortan abajo (atardecer serigrafiado). Se dibuja antes de los
 * planos para que el cerro lo tape un poco.
 */
function Sol({ cx, cy, r, tintas, animado, franjas = true }: { cx: number; cy: number; r: number; tintas: Tintas; animado: boolean; franjas?: boolean }) {
  const id = useId().replace(/:/g, "");
  const cortes = [0.18, 0.42, 0.64];
  return (
    <g className={animado ? "sol-sale" : undefined}>
      <circle cx={cx} cy={cy} r={r * 2.1} fill={tintas.sol} opacity={0.1} />
      <circle cx={cx} cy={cy} r={r * 1.5} fill={tintas.sol} opacity={0.2} />
      <circle cx={cx} cy={cy} r={r} fill={tintas.sol} />
      {franjas && (
        <>
          <clipPath id={`sol-${id}`}><circle cx={cx} cy={cy} r={r} /></clipPath>
          <g clipPath={`url(#sol-${id})`} fill={tintas.cielo}>
            {cortes.map((c, i) => (
              <rect key={c} x={cx - r} y={cy + r * c} width={r * 2} height={r * (0.06 + i * 0.04)} />
            ))}
          </g>
        </>
      )}
    </g>
  );
}

/** La escena completa del afiche: sol y cuatro planos. Va sobre un fondo color cielo. */
export function CerroEscena({ tintas = TINTAS_BASE, className = "", animado = true }: Props) {
  return (
    <svg viewBox="0 0 1440 600" preserveAspectRatio="xMidYMax slice" className={className} aria-hidden="true" focusable="false">
      <Sol cx={1010} cy={286} r={58} tintas={tintas} animado={animado} />
      {/* Los planos ocupan la franja de abajo: en pantallas anchas se recorta solo cielo */}
      <g transform="translate(0 168) scale(1 0.72)">
      {PLANOS.map((p, i) => (
        <path
          key={p.clave}
          d={p.d}
          fill={tintas[p.clave]}
          className={animado ? "plano" : undefined}
          style={{ "--i": i, "--sube": `${18 + i * 10}px` } as CSSProperties}
        />
      ))}
      </g>
    </svg>
  );
}

/**
 * Filo de cerro para separar secciones: la parte de abajo se pinta con `color`
 * y lo de arriba queda del color de la sección anterior.
 */
export function Filo({ color, className = "", invertido = false }: { color: string; className?: string; invertido?: boolean }) {
  return (
    <svg
      viewBox="0 0 1440 80"
      preserveAspectRatio="none"
      className={`block h-10 w-full md:h-16 ${invertido ? "-scale-x-100" : ""} ${className}`}
      aria-hidden="true"
      focusable="false"
    >
      <path d="M0 64 L300 26 L470 50 L760 4 L1040 46 L1220 30 L1440 58 V80 H0 Z" fill={color} />
    </svg>
  );
}

/** Franja baja del afiche para la cabeza de cada página: la misma cordillera, comprimida. */
export function CerroFranja({ tintas = TINTAS_BASE, className = "", animado = true }: Props) {
  return (
    <svg viewBox="0 0 1440 170" preserveAspectRatio="xMidYMax slice" className={className} aria-hidden="true" focusable="false">
      <Sol cx={1080} cy={74} r={18} tintas={tintas} animado={animado} franjas={false} />
      <g transform="translate(0 44) scale(1 0.22)">
        {PLANOS.map((p, i) => (
          <path key={p.clave} d={p.d} fill={tintas[p.clave]} className={animado ? "plano" : undefined} style={{ "--i": i, "--sube": `${10 + i * 6}px` } as CSSProperties} />
        ))}
      </g>
    </svg>
  );
}
