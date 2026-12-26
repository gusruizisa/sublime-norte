import type { Producto } from "@/lib/productos";

const cm = (mm: number) => (mm / 10).toLocaleString("es-AR", { maximumFractionDigits: 1 });

// Cada producto se dibuja en línea, con el área de impresión real marcada en coral.
// Cuando haya fotos propias, se reemplaza por la foto y se mantiene la etiqueta de medidas.
const FORMAS: Record<Producto["ilustracion"], { cuerpo: React.ReactNode; area: [number, number, number, number] }> = {
  taza: {
    cuerpo: (
      <>
        <path d="M150 82 h12 a22 22 0 0 1 0 44 h-12" fill="none" strokeWidth="9" />
        <rect x="46" y="58" width="106" height="110" rx="8" />
        <ellipse cx="99" cy="58" rx="53" ry="7" />
      </>
    ),
    area: [56, 74, 86, 78],
  },
  remera: {
    cuerpo: <path d="M70 34 Q100 52 130 34 L172 56 L158 90 L140 82 V172 H60 V82 L42 90 L28 56 Z" />,
    area: [74, 64, 52, 74],
  },
  buzo: {
    cuerpo: (
      <>
        <path d="M74 38 Q100 8 126 38 L170 60 L160 168 H140 V104 H60 V168 H40 L30 60 Z" />
        <path d="M74 38 Q100 60 126 38" fill="none" />
        <path d="M74 130 H126 L118 160 H82 Z" fill="none" />
      </>
    ),
    area: [76, 56, 48, 66],
  },
  gorra: {
    cuerpo: (
      <>
        <path d="M40 120 Q40 50 100 46 Q160 50 160 120 Z" />
        <path d="M100 46 Q132 52 160 120" fill="none" strokeDasharray="4 5" />
        <path d="M28 124 Q100 104 186 132 Q140 152 34 136 Z" />
      </>
    ),
    area: [56, 70, 52, 34],
  },
  almohadon: {
    cuerpo: <path d="M36 40 Q100 30 164 40 Q174 100 164 160 Q100 170 36 160 Q26 100 36 40 Z" />,
    area: [70, 52, 60, 84],
  },
  mousepad: {
    cuerpo: <rect x="30" y="52" width="140" height="114" rx="12" />,
    area: [36, 58, 128, 102],
  },
  iman: {
    cuerpo: (
      <>
        <rect x="112" y="36" width="58" height="58" rx="4" transform="rotate(8 141 65)" />
        <rect x="40" y="62" width="104" height="104" rx="5" />
      </>
    ),
    area: [50, 72, 84, 84],
  },
};

type Props = { producto: Producto; className?: string; diseno?: string; circular?: boolean; etiqueta?: boolean; sizes?: string };

// Fotos de estudio (render de Blender: scripts/modelos/catalogo.py) en public/productos/.
// Cuando haya fotos propias, se reemplazan esos archivos y la etiqueta de medidas se mantiene.
const CON_FOTO = new Set([
  "taza-ceramica-11oz", "remera-poliester", "buzo-canguro", "gorra-trucker", "almohadon-40x40", "mousepad", "imanes-con-foto",
]);

/**
 * La foto del producto con la medida de la estampa. Sin foto (o con `diseno`, la imagen del
 * personalizador) se dibuja en línea con el área de impresión real marcada en coral.
 */
export function ProductoArte({ producto, className = "", diseno, circular = false, etiqueta = true, sizes = "(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw" }: Props) {
  const { ancho, alto } = producto.areaImpresion;
  const medida = etiqueta && (
    <figcaption className="absolute bottom-2 left-2 rounded-sm bg-papel px-2 py-0.5 text-xs font-medium text-tinta">
      Estampa {cm(ancho)} × {cm(alto)} cm
    </figcaption>
  );
  if (!diseno && CON_FOTO.has(producto.slug)) {
    const ruta = `/productos/${producto.slug}`;
    return (
      <figure className={`relative overflow-hidden bg-niebla ${className}`}>
        {/* eslint-disable-next-line @next/next/no-img-element -- WebP ya optimizado, sin optimizador en Workers */}
        <img
          src={`${ruta}.webp`}
          srcSet={`${ruta}-chica.webp 520w, ${ruta}.webp 1000w`}
          sizes={sizes}
          width={1000}
          height={1000}
          loading="lazy"
          decoding="async"
          alt={`${producto.nombre} con un diseño de ejemplo. Área de impresión de ${cm(ancho)} por ${cm(alto)} centímetros.`}
          className="h-full w-full object-cover"
        />
        {medida}
      </figure>
    );
  }
  const f = FORMAS[producto.ilustracion];
  const [x, y, w, h] = f.area;
  return (
    <figure className={`relative ${className}`}>
      <svg viewBox="0 0 200 200" className="h-full w-full" role="img" aria-label={`${producto.nombre}, área de impresión ${cm(ancho)} por ${cm(alto)} centímetros`}>
        <g fill="#ffffff" stroke="#14211e" strokeWidth="3" strokeLinejoin="round">
          {f.cuerpo}
        </g>
        {diseno ? (
          <>
            <clipPath id={`area-${producto.slug}`}>
              {circular ? <circle cx={x + w / 2} cy={y + h / 2} r={Math.min(w, h) / 2} /> : <rect x={x} y={y} width={w} height={h} />}
            </clipPath>
            <image href={diseno} x={x} y={y} width={w} height={h} preserveAspectRatio="xMidYMid meet" clipPath={`url(#area-${producto.slug})`} style={{ mixBlendMode: "multiply" }} />
          </>
        ) : (
          <rect x={x} y={y} width={w} height={h} rx="2" fill="#e8505b" fillOpacity="0.1" stroke="#e8505b" strokeWidth="1.5" strokeDasharray="5 4" />
        )}
        {/* marcas de corte en las esquinas del área */}
        <g stroke="#e8505b" strokeWidth="1.5" opacity={diseno ? 0 : 1}>
          <path d={`M${x - 6} ${y} h4 M${x} ${y - 6} v4 M${x + w + 2} ${y} h4 M${x + w} ${y - 6} v4`} />
          <path d={`M${x - 6} ${y + h} h4 M${x} ${y + h + 2} v4 M${x + w + 2} ${y + h} h4 M${x + w} ${y + h + 2} v4`} />
        </g>
      </svg>
      {medida}
    </figure>
  );
}
