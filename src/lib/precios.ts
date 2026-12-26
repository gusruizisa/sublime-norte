// Descuento por volumen. Se aplica sobre el precio unitario de la variante elegida.
// A partir de TOPE_PRESUPUESTO unidades se pide presupuesto (precio a medida).
export type Tramo = { desde: number; descuento: number };

export const TRAMOS: Tramo[] = [
  { desde: 1, descuento: 0 },
  { desde: 6, descuento: 0.08 },
  { desde: 12, descuento: 0.12 },
  { desde: 24, descuento: 0.18 },
  { desde: 50, descuento: 0.22 },
];

export const TOPE_PRESUPUESTO = 100;

export function tramoPara(cantidad: number, tramos: Tramo[] = TRAMOS): Tramo {
  return [...tramos].reverse().find((t) => cantidad >= t.desde) ?? tramos[0];
}

/** Redondea a la centena, como se cobra en el mostrador. */
const redondear = (n: number) => Math.round(n / 100) * 100;

export function cotizar(unitario: number, cantidad: number, tramos: Tramo[] = TRAMOS) {
  const tramo = tramoPara(cantidad, tramos);
  const unitarioFinal = redondear(unitario * (1 - tramo.descuento));
  const siguiente = tramos.find((t) => t.desde > cantidad);
  return {
    tramo,
    unitario: unitarioFinal,
    total: unitarioFinal * cantidad,
    ahorro: (unitario - unitarioFinal) * cantidad,
    siguiente: siguiente ? { faltan: siguiente.desde - cantidad, descuento: siguiente.descuento } : null,
    pidePresupuesto: cantidad >= TOPE_PRESUPUESTO,
  };
}
