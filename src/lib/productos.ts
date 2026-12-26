// Catálogo. Los precios se editan acá por ahora (pasan al panel en un paso siguiente de la Fase 3).
// COSTOS: valores de ejemplo (40 % del precio) para esta copia pública. No son los del taller.
// Regla del equipo: todo diseño entra en una hoja A4 (210 × 297 mm) de la Epson F170.

export type Categoria = "tazas" | "ropa" | "gorras" | "hogar" | "oficina" | "souvenirs";

export type Opcion = { valor: string; extra?: number };
export type GrupoOpciones = { nombre: string; opciones: Opcion[] };

export type Producto = {
  slug: string;
  nombre: string;
  categoria: Categoria;
  resumen: string;
  detalle: string[];
  precio: number; // precio unitario de la variante base
  costo: number; // insumo en blanco + tinta y papel + embalaje (estimado)
  areaImpresion: { ancho: number; alto: number }; // en mm, siempre dentro de A4
  peso: number; // gramos con embalaje, para el envío por correo
  opciones: GrupoOpciones[];
  fechas: string[]; // slugs del calendario donde se destaca
  ilustracion: "taza" | "remera" | "buzo" | "gorra" | "almohadon" | "mousepad" | "iman";
  publicado: boolean;
};

export const CATEGORIAS: Record<Categoria, string> = {
  tazas: "Tazas",
  ropa: "Remeras y buzos",
  gorras: "Gorras",
  hogar: "Almohadones",
  oficina: "Mousepads",
  souvenirs: "Imanes y souvenirs",
};

export const PRODUCTOS: Producto[] = [
  {
    slug: "taza-ceramica-11oz",
    nombre: "Taza de cerámica 11 oz",
    categoria: "tazas",
    resumen: "La clásica de 325 ml. Tu foto o tu frase dando toda la vuelta.",
    detalle: [
      "Cerámica blanca calidad AAA, apta lavavajillas y microondas.",
      "Impresión envolvente de 20 × 9,5 cm.",
      "Los colores no se borran ni se descascaran: la tinta queda dentro del esmalte.",
    ],
    precio: 11900,
    costo: 4800,
    areaImpresion: { ancho: 200, alto: 95 },
    peso: 450,
    opciones: [
      {
        nombre: "Modelo",
        opciones: [
          { valor: "Blanca" },
          { valor: "Interior y asa de color", extra: 1800 },
          { valor: "Mágica (aparece con el calor)", extra: 4500 },
        ],
      },
      {
        nombre: "Color de interior",
        opciones: [{ valor: "Coral" }, { valor: "Negro" }, { valor: "Azul" }, { valor: "Verde" }, { valor: "Rosa" }, { valor: "Amarillo" }],
      },
    ],
    fechas: ["navidad", "reyes", "san-valentin", "vuelta-a-clases", "dia-del-padre", "dia-del-amigo", "dia-del-maestro", "dia-de-la-madre", "egresados"],
    ilustracion: "taza",
    publicado: true,
  },
  {
    slug: "remera-poliester",
    nombre: "Remera de poliéster",
    categoria: "ropa",
    resumen: "Remera blanca con estampa de hasta tamaño A4. Fresca y sin tacto de vinilo.",
    detalle: [
      "Tela 100 % poliéster tipo algodón, blanca.",
      "Estampa de hasta 20 × 28,7 cm en el frente (y opcional en la espalda).",
      "La tinta se funde con la tela: no se cuartea ni se siente al tacto.",
    ],
    precio: 24900,
    costo: 10000,
    areaImpresion: { ancho: 200, alto: 287 },
    peso: 220,
    opciones: [
      {
        nombre: "Talle",
        opciones: [
          { valor: "Niños 4", extra: -2000 }, { valor: "Niños 8", extra: -2000 }, { valor: "Niños 12", extra: -2000 },
          { valor: "S" }, { valor: "M" }, { valor: "L" }, { valor: "XL" }, { valor: "XXL", extra: 1500 },
        ],
      },
      { nombre: "Estampa", opciones: [{ valor: "Frente" }, { valor: "Frente y espalda", extra: 6000 }] },
    ],
    fechas: ["egresados", "dia-del-padre", "dia-del-amigo", "dia-del-estudiante", "dia-del-nino"],
    ilustracion: "remera",
    publicado: true,
  },
  {
    slug: "buzo-canguro",
    nombre: "Buzo canguro de poliéster",
    categoria: "ropa",
    resumen: "Buzo blanco con capucha y bolsillo. El clásico de las promos.",
    detalle: [
      "Friza de poliéster blanca, interior suave.",
      "Estampa de hasta 20 × 28,7 cm en el frente o la espalda.",
      "Ideal para egresados y equipos: pedí precio por cantidad.",
    ],
    precio: 46900,
    costo: 18800,
    areaImpresion: { ancho: 200, alto: 287 },
    peso: 650,
    opciones: [
      { nombre: "Talle", opciones: [{ valor: "S" }, { valor: "M" }, { valor: "L" }, { valor: "XL" }, { valor: "XXL", extra: 2500 }] },
      { nombre: "Estampa", opciones: [{ valor: "Frente" }, { valor: "Espalda" }, { valor: "Frente y espalda", extra: 7000 }] },
    ],
    fechas: ["egresados", "dia-del-padre"],
    ilustracion: "buzo",
    publicado: true,
  },
  {
    slug: "gorra-trucker",
    nombre: "Gorra trucker",
    categoria: "gorras",
    resumen: "Frente blanco con tu logo o tu frase, red de color atrás.",
    detalle: [
      "Frente de poliéster blanco, red trasera y regulador a presión.",
      "Estampa de 10 × 6 cm en el frente.",
      "Talle único de adulto.",
    ],
    precio: 12900,
    costo: 5200,
    areaImpresion: { ancho: 100, alto: 60 },
    peso: 150,
    opciones: [{ nombre: "Color de red", opciones: [{ valor: "Negra" }, { valor: "Azul" }, { valor: "Roja" }, { valor: "Blanca" }] }],
    fechas: ["dia-del-padre", "egresados", "dia-del-amigo"],
    ilustracion: "gorra",
    publicado: true,
  },
  {
    slug: "almohadon-40x40",
    nombre: "Almohadón 40 × 40 cm",
    categoria: "hogar",
    resumen: "Funda de tacto pana con tu foto en el centro. Con o sin relleno.",
    detalle: [
      "Funda de poliéster tacto pana, con cierre.",
      "Estampa central de hasta 20 × 28 cm.",
      "Relleno de vellón siliconado.",
    ],
    precio: 21900,
    costo: 8800,
    areaImpresion: { ancho: 200, alto: 280 },
    peso: 500,
    opciones: [{ nombre: "Relleno", opciones: [{ valor: "Con relleno" }, { valor: "Solo funda", extra: -4000 }] }],
    fechas: ["navidad", "san-valentin", "dia-de-la-madre", "dia-del-nino"],
    ilustracion: "almohadon",
    publicado: true,
  },
  {
    slug: "mousepad",
    nombre: "Mousepad",
    categoria: "oficina",
    resumen: "Base de goma antideslizante, impreso de borde a borde.",
    detalle: [
      "Superficie de tela de poliéster, base de goma de 3 mm.",
      "Rectangular de 22 × 18 cm o redondo de 20 cm.",
      "Un clásico para regalos de empresa con el logo.",
    ],
    precio: 7900,
    costo: 3200,
    areaImpresion: { ancho: 220, alto: 180 },
    peso: 180,
    opciones: [{ nombre: "Forma", opciones: [{ valor: "Rectangular 22 × 18 cm" }, { valor: "Redondo 20 cm" }] }],
    fechas: ["vuelta-a-clases", "dia-del-maestro", "dia-del-padre"],
    ilustracion: "mousepad",
    publicado: true,
  },
  {
    slug: "imanes-con-foto",
    nombre: "Imanes con foto",
    categoria: "souvenirs",
    resumen: "Imanes de heladera con tu foto o tu diseño. El souvenir que nadie tira.",
    detalle: [
      "Lámina imantada flexible con frente blanco brillante, impreso de borde a borde.",
      "Cuadrado de 6 × 6 cm o rectangular de 9 × 6 cm.",
      "Cada imán va en su bolsita. Ideal para cumpleaños, bautismos y egresados.",
      "El precio es por imán y baja con la cantidad: en una hoja entran 12 de 6 × 6 cm.",
    ],
    precio: 1600,
    costo: 600,
    areaImpresion: { ancho: 60, alto: 60 },
    peso: 15,
    opciones: [{ nombre: "Tamaño", opciones: [{ valor: "6 × 6 cm" }, { valor: "9 × 6 cm", extra: 400 }] }],
    fechas: ["dia-de-la-madre", "dia-del-nino", "egresados", "navidad", "dia-del-padre"],
    ilustracion: "iman",
    publicado: true,
  },
  // Pendientes de verificar con los accesorios de la plancha (no se muestran):
  {
    slug: "termo-aluminio-500",
    nombre: "Termo de aluminio 500 ml",
    categoria: "tazas",
    resumen: "Botella de aluminio blanca con tapa.",
    detalle: ["Pendiente: medir el accesorio de taza de la plancha."],
    precio: 0,
    costo: 0,
    areaImpresion: { ancho: 200, alto: 140 },
    peso: 350,
    opciones: [],
    fechas: [],
    ilustracion: "taza",
    publicado: false,
  },
];

export const productosPublicados = () => PRODUCTOS.filter((p) => p.publicado);
export const productoPorSlug = (slug: string) => PRODUCTOS.find((p) => p.slug === slug && p.publicado);

/** Precio unitario de una combinación de opciones (sin descuento por volumen). */
export function precioVariante(p: Producto, elegidas: Record<string, string>): number {
  return p.opciones.reduce((total, g) => {
    const op = g.opciones.find((o) => o.valor === elegidas[g.nombre]);
    return total + (op?.extra ?? 0);
  }, p.precio);
}

/** Las opciones que solo aplican según otra elección. */
export function grupoVisible(p: Producto, grupo: string, elegidas: Record<string, string>): boolean {
  if (p.slug === "taza-ceramica-11oz" && grupo === "Color de interior") {
    return elegidas["Modelo"] === "Interior y asa de color";
  }
  return true;
}

const COLORES_INTERIOR: Record<string, string> = {
  Coral: "#e8505b", Negro: "#222222", Azul: "#2563eb", Verde: "#2f9e5a", Rosa: "#f4a3c0", Amarillo: "#f6d34a",
};

/** Cómo se ve la taza según el modelo elegido (para el 3D). */
export function aspectoTaza(elegidas: Record<string, string>) {
  const conColor = elegidas["Modelo"] === "Interior y asa de color";
  const esMagica = !!elegidas["Modelo"]?.startsWith("Mágica");
  const colorInterior = conColor ? COLORES_INTERIOR[elegidas["Color de interior"]] ?? "#ffffff" : "#ffffff";
  return { conColor, esMagica, colorInterior };
}
