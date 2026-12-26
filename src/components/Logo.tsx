type Props = { className?: string; reducido?: boolean; tinta?: string; titulo?: string };

/** Ícono "Capas de tinta": cuatro pasadas que dibujan el Aconquija y la aguja del norte. */
export function LogoIcono({ className, reducido = false, tinta = "currentColor", titulo }: Props) {
  return (
    <svg viewBox="0 0 100 100" className={className} role={titulo ? "img" : undefined} aria-hidden={titulo ? undefined : true}>
      {titulo && <title>{titulo}</title>}
      {reducido ? (
        <>
          <g fill="none" stroke={tinta} strokeWidth="10" strokeLinejoin="round" strokeLinecap="round">
            <path d="M8 62 L34 34 L48 48 L68 24 L92 62" />
            <path d="M8 88 L34 60 L48 74 L68 50 L92 88" />
          </g>
          <path d="M68 2 L75 15 L61 15 Z" fill="#e8505b" />
        </>
      ) : (
        <>
          <g fill="none" stroke={tinta} strokeWidth="4.5" strokeLinejoin="round" strokeLinecap="round">
            <path d="M10 52 L36 26 L48 38 L66 18 L90 52" />
            <path d="M10 64 L36 38 L48 50 L66 30 L90 64" />
            <path d="M10 76 L36 50 L48 62 L66 42 L90 76" />
            <path d="M10 88 L36 62 L48 74 L66 54 L90 88" />
          </g>
          <path d="M66 2 L70 11 L62 11 Z" fill="#e8505b" />
        </>
      )}
    </svg>
  );
}

// Las cuatro pasadas de la impresora: cian, magenta, amarillo y negro.
const CAPAS = [
  { d: "M10 52 L36 26 L48 38 L66 18 L90 52", c: "#00a0dc" },
  { d: "M10 64 L36 38 L48 50 L66 30 L90 64", c: "#e4007c" },
  { d: "M10 76 L36 50 L48 62 L66 42 L90 76", c: "#f5c400" },
  { d: "M10 88 L36 62 L48 74 L66 54 L90 88", c: "#14211e" },
];

/**
 * Ícono animado: cada capa se imprime en su color (C, M, Y, K), se funden en tinta
 * y la aguja cae al final. Al pasar el mouse las capas se corren como un registro desalineado.
 * Con `cargando` repite el dibujo en loop (para pantallas de espera).
 */
export function LogoAnimado({ className = "", cargando = false, titulo }: { className?: string; cargando?: boolean; titulo?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={`logo-capas ${cargando ? "logo-cargando" : ""} ${className}`} role={titulo ? "img" : undefined} aria-hidden={titulo ? undefined : true}>
      {titulo && <title>{titulo}</title>}
      <g fill="none" strokeWidth="6.5" strokeLinejoin="round" strokeLinecap="round">
        {CAPAS.map((capa, i) => (
          <path key={i} d={capa.d} stroke="currentColor" style={{ "--c": capa.c, "--i": i } as React.CSSProperties} />
        ))}
      </g>
      <path className="logo-aguja" d="M66 1 L71.5 12 L60.5 12 Z" fill="#e8505b" />
    </svg>
  );
}

export function Logo({ className = "", animado = false }: { className?: string; animado?: boolean }) {
  return (
    <span className={`logo-vivo inline-flex items-center gap-2 ${className}`}>
      {animado ? <LogoAnimado className="h-9 w-9" /> : <LogoIcono className="h-8 w-8" reducido />}
      <span className="whitespace-nowrap font-display text-[17px] font-bold [font-stretch:112%] sm:text-lg sm:[font-stretch:118%]">Sublime Norte</span>
    </span>
  );
}
