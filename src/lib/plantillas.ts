import type { Producto } from "./productos";

// Plantilla de personalización: el lienzo que ve el cliente es exactamente el área de impresión.
export type Plantilla = {
  ancho: number; // mm
  alto: number; // mm
  forma: "rect" | "circulo";
  vista: "taza3d" | "plano";
  ayuda: string;
};

export function plantillaPara(p: Producto, elegidas: Record<string, string>): Plantilla {
  const { ancho, alto } = p.areaImpresion;
  if (p.ilustracion === "taza")
    return { ancho, alto, forma: "rect", vista: "taza3d", ayuda: "El diseño da la vuelta a la taza. Los bordes izquierdo y derecho quedan al lado del asa." };
  if (p.slug === "mousepad" && elegidas["Forma"]?.startsWith("Redondo"))
    return { ancho: 200, alto: 200, forma: "circulo", vista: "plano", ayuda: "Mousepad redondo de 20 cm: lo que quede fuera del círculo no se imprime." };
  if (p.ilustracion === "iman") {
    const grande = elegidas["Tamaño"]?.startsWith("9");
    return { ancho: grande ? 90 : ancho, alto, forma: "rect", vista: "plano", ayuda: "Imán de heladera. Llevá la foto hasta el borde y dejá caras y textos a medio centímetro: el corte puede correrse un poquito." };
  }
  if (p.ilustracion === "gorra")
    return { ancho, alto, forma: "rect", vista: "plano", ayuda: "Frente de la gorra. Conviene un logo o una palabra corta." };
  return { ancho, alto, forma: "rect", vista: "plano", ayuda: "Dejá un margen de medio centímetro: lo que quede pegado al borde puede cortarse." };
}

export const MARGEN_SEGURO = 3; // mm desde el borde donde no conviene poner texto
