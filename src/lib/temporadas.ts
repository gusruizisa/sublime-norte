import type { Tintas } from "@/components/Cerro";

// Cada fecha comercial reimprime el afiche del cerro con otras tintas (la estación del año
// en Tucumán). Las fechas que no están acá usan las tintas de la marca.
const NOCHE_DE_VERANO: Tintas = { cielo: "#22304a", nieve: "#e7ebee", ladera: "#4f6a80", monte: "#33495d", selva: "#1a2636", sol: "#f2c14e" };
const PRIMAVERA: Tintas = { cielo: "#f1dcae", nieve: "#f7f4ea", ladera: "#8fb07a", monte: "#567e4f", selva: "#2e4c34", sol: "#e8505b" };
const INVIERNO: Tintas = { cielo: "#c9d7de", nieve: "#ffffff", ladera: "#9bb1ad", monte: "#5b736e", selva: "#2d3f3b", sol: "#e8505b" };
const OTONO: Tintas = { cielo: "#e9d6ab", nieve: "#f4efe2", ladera: "#a8a462", monte: "#6a7448", selva: "#394430", sol: "#e8505b" };
const ATARDECER: Tintas = { cielo: "#f2b48c", nieve: "#fbe9dc", ladera: "#7f8f78", monte: "#4b5e4f", selva: "#24352f", sol: "#b8323d" };
const AMOR: Tintas = { cielo: "#f2cdc7", nieve: "#fbf1ee", ladera: "#6f9a8c", monte: "#3d6658", selva: "#1f3a33", sol: "#b8323d" };
const CHICOS: Tintas = { cielo: "#8fcfe3", nieve: "#ffffff", ladera: "#6fae7e", monte: "#3f7d57", selva: "#1f4a36", sol: "#f5c400" };

export const TINTAS_FECHA: Record<string, Tintas> = {
  navidad: NOCHE_DE_VERANO,
  reyes: NOCHE_DE_VERANO,
  "san-valentin": AMOR,
  "vuelta-a-clases": OTONO,
  pascua: OTONO,
  "dia-del-padre": INVIERNO,
  "dia-del-amigo": INVIERNO,
  "dia-del-nino": CHICOS,
  "dia-del-maestro": PRIMAVERA,
  "dia-del-estudiante": PRIMAVERA,
  "dia-de-la-madre": PRIMAVERA,
  egresados: ATARDECER,
};
