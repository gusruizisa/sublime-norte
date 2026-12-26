// Calendario comercial: cada fecha arma una colección en la web y su plan en Instagram.
// La colección se muestra desde `anticipacion` días antes hasta el día de la fecha.

type Regla =
  | { tipo: "fija"; mes: number; dia: number } // mes 1-12
  | { tipo: "domingo"; mes: number; n: number } // n-ésimo domingo del mes
  | { tipo: "lunes"; mes: number; n: number }
  | { tipo: "pascua" };

export type Fecha = {
  slug: string;
  nombre: string;
  regla: Regla;
  anticipacion: number;
  titulo: string;
  bajada: string;
};

export const FECHAS: Fecha[] = [
  { slug: "navidad", nombre: "Navidad", regla: { tipo: "fija", mes: 12, dia: 25 }, anticipacion: 28, titulo: "Regalos de Navidad con nombre propio", bajada: "Tazas y almohadones con la foto de la familia. Pedí antes del 18 de diciembre y llega para la Nochebuena." },
  { slug: "reyes", nombre: "Reyes", regla: { tipo: "fija", mes: 1, dia: 6 }, anticipacion: 12, titulo: "Para dejar en los zapatos", bajada: "Tazas con dibujos y nombres para los más chicos." },
  { slug: "san-valentin", nombre: "San Valentín", regla: { tipo: "fija", mes: 2, dia: 14 }, anticipacion: 21, titulo: "Una foto de ustedes dos, todos los días", bajada: "Tazas mágicas que revelan la foto con el café caliente, y almohadones para la cama." },
  { slug: "vuelta-a-clases", nombre: "Vuelta a clases", regla: { tipo: "lunes", mes: 3, n: 1 }, anticipacion: 21, titulo: "Vuelta al cole con nombre", bajada: "Tazas y mousepads para docentes, estudiantes y la oficina." },
  { slug: "pascua", nombre: "Pascua", regla: { tipo: "pascua" }, anticipacion: 14, titulo: "Pascua en familia", bajada: "Tazas para acompañar el huevo de chocolate." },
  { slug: "dia-del-padre", nombre: "Día del Padre", regla: { tipo: "domingo", mes: 6, n: 3 }, anticipacion: 21, titulo: "Para el que se la banca todo el año", bajada: "Tazas, gorras y remeras con la foto o la frase que lo define." },
  { slug: "dia-del-amigo", nombre: "Día del Amigo", regla: { tipo: "fija", mes: 7, dia: 20 }, anticipacion: 18, titulo: "Para el grupo de siempre", bajada: "Tazas y remeras con la foto del grupo. Por cantidad, sale menos." },
  { slug: "dia-del-nino", nombre: "Día del Niño", regla: { tipo: "domingo", mes: 8, n: 3 }, anticipacion: 21, titulo: "Su dibujo, en una remera de verdad", bajada: "Mandanos el dibujo de tu hijo y lo estampamos tal cual." },
  { slug: "dia-del-maestro", nombre: "Día del Maestro", regla: { tipo: "fija", mes: 9, dia: 11 }, anticipacion: 18, titulo: "Gracias, seño", bajada: "Tazas con el nombre de la seño y la firma de todo el grado." },
  { slug: "dia-del-estudiante", nombre: "Día del Estudiante", regla: { tipo: "fija", mes: 9, dia: 21 }, anticipacion: 18, titulo: "Primavera con estampa", bajada: "Remeras para el picnic del curso." },
  { slug: "dia-de-la-madre", nombre: "Día de la Madre", regla: { tipo: "domingo", mes: 10, n: 3 }, anticipacion: 28, titulo: "La foto que ella guarda en el celular, en su taza", bajada: "Tazas, almohadones y mucho cariño. Es la fecha más pedida: encargá con tiempo." },
  { slug: "egresados", nombre: "Egresados", regla: { tipo: "fija", mes: 12, dia: 15 }, anticipacion: 45, titulo: "Promo con buzos, remeras y tazas", bajada: "Precios por cantidad para todo el curso. Pedí presupuesto y te respondemos en el día." },
];

function pascua(anio: number): Date {
  // Algoritmo de Meeus/Jones/Butcher (calendario gregoriano)
  const a = anio % 19, b = Math.floor(anio / 100), c = anio % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mes = Math.floor((h + l - 7 * m + 114) / 31), dia = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(anio, mes - 1, dia);
}

function nesimo(anio: number, mes: number, diaSemana: number, n: number): Date {
  const primero = new Date(anio, mes - 1, 1);
  const offset = (diaSemana - primero.getDay() + 7) % 7;
  return new Date(anio, mes - 1, 1 + offset + (n - 1) * 7);
}

export function diaDeFecha(f: Fecha, anio: number): Date {
  const r = f.regla;
  if (r.tipo === "fija") return new Date(anio, r.mes - 1, r.dia);
  if (r.tipo === "domingo") return nesimo(anio, r.mes, 0, r.n);
  if (r.tipo === "lunes") return nesimo(anio, r.mes, 1, r.n);
  return pascua(anio);
}

/** Próxima ocurrencia (hoy incluido). */
export function proximaOcurrencia(f: Fecha, hoy: Date): Date {
  const base = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
  const esteAnio = diaDeFecha(f, base.getFullYear());
  return esteAnio >= base ? esteAnio : diaDeFecha(f, base.getFullYear() + 1);
}

const DIA = 86_400_000;

/** Fechas cuya colección está activa hoy, la más cercana primero. */
export function fechasActivas(hoy: Date) {
  return FECHAS.map((f) => {
    const dia = proximaOcurrencia(f, hoy);
    const faltan = Math.round((dia.getTime() - new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate()).getTime()) / DIA);
    return { ...f, dia, faltan };
  })
    .filter((f) => f.faltan <= f.anticipacion)
    .sort((a, b) => a.faltan - b.faltan);
}

export const fechaPorSlug = (slug: string) => FECHAS.find((f) => f.slug === slug);
