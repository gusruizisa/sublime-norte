import { Bebas_Neue, DM_Serif_Display, Inter, Pacifico, Space_Grotesk } from "next/font/google";
import type { Fuente } from "./tipos";

// Tipografías para el texto del diseño. Se auto-alojan con next/font.
const space = Space_Grotesk({ subsets: ["latin"], weight: ["700"], display: "swap" });
const inter = Inter({ subsets: ["latin"], weight: ["500"], display: "swap" });
const pacifico = Pacifico({ subsets: ["latin"], weight: "400", display: "swap" });
const bebas = Bebas_Neue({ subsets: ["latin"], weight: "400", display: "swap" });
const serif = DM_Serif_Display({ subsets: ["latin"], weight: "400", display: "swap" });

export const FUENTES: Fuente[] = [
  { nombre: "Moderna", familia: space.style.fontFamily },
  { nombre: "Simple", familia: inter.style.fontFamily },
  { nombre: "Manuscrita", familia: pacifico.style.fontFamily },
  { nombre: "Impacto", familia: bebas.style.fontFamily },
  { nombre: "Elegante", familia: serif.style.fontFamily },
];
