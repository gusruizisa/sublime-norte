// Envíos. Las tarifas viven en Supabase (tablas zonas_envio y tarifas_correo) y se editan desde el panel.

export type Region = "Tucumán" | "NOA" | "Centro" | "Cuyo" | "NEA" | "Patagonia";

export const PROVINCIAS: { nombre: string; region: Region }[] = [
  { nombre: "Tucumán (interior)", region: "Tucumán" },
  { nombre: "Salta", region: "NOA" }, { nombre: "Jujuy", region: "NOA" }, { nombre: "Catamarca", region: "NOA" },
  { nombre: "Santiago del Estero", region: "NOA" }, { nombre: "La Rioja", region: "NOA" },
  { nombre: "Córdoba", region: "Centro" }, { nombre: "Santa Fe", region: "Centro" }, { nombre: "Buenos Aires", region: "Centro" },
  { nombre: "CABA", region: "Centro" }, { nombre: "Entre Ríos", region: "Centro" }, { nombre: "La Pampa", region: "Centro" },
  { nombre: "Mendoza", region: "Cuyo" }, { nombre: "San Juan", region: "Cuyo" }, { nombre: "San Luis", region: "Cuyo" },
  { nombre: "Chaco", region: "NEA" }, { nombre: "Corrientes", region: "NEA" }, { nombre: "Misiones", region: "NEA" }, { nombre: "Formosa", region: "NEA" },
  { nombre: "Neuquén", region: "Patagonia" }, { nombre: "Río Negro", region: "Patagonia" }, { nombre: "Chubut", region: "Patagonia" },
  { nombre: "Santa Cruz", region: "Patagonia" }, { nombre: "Tierra del Fuego", region: "Patagonia" },
];

export type ZonaEnvio = { id: number; nombre: string; precio: number };
export type TarifaCorreo = { region: string; peso_hasta_g: number; precio_sucursal: number; precio_domicilio: number };

export type Entrega =
  | { metodo: "retiro" }
  | { metodo: "cadete"; zonaId: number; zona?: string; direccion: string; referencia?: string }
  | { metodo: "uber"; direccion: string; referencia?: string }
  | { metodo: "correo"; tipo: "sucursal" | "domicilio"; provincia: string; localidad: string; cp: string; direccion: string };

export const METODOS_ENTREGA: Record<Entrega["metodo"], string> = {
  retiro: "Retiro en el taller",
  cadete: "Cadete (Gran Tucumán)",
  uber: "Uber Moto (lo coordinamos por WhatsApp)",
  correo: "Correo al resto del país",
};

/** Precio del envío. null = no se puede calcular (más de 10 kg o falta un dato): se coordina aparte. */
export function costoEnvio(e: Entrega, pesoG: number, zonas: ZonaEnvio[], tarifas: TarifaCorreo[]): number | null {
  switch (e.metodo) {
    case "retiro":
    case "uber":
      return 0;
    case "cadete":
      return zonas.find((z) => z.id === e.zonaId)?.precio ?? null;
    case "correo": {
      const region = PROVINCIAS.find((p) => p.nombre === e.provincia)?.region;
      if (!region) return null;
      const t = tarifas
        .filter((x) => x.region === region && x.peso_hasta_g >= pesoG)
        .sort((a, b) => a.peso_hasta_g - b.peso_hasta_g)[0];
      if (!t) return null;
      return e.tipo === "sucursal" ? t.precio_sucursal : t.precio_domicilio;
    }
  }
}

export function describirEntrega(e: Entrega): string {
  switch (e.metodo) {
    case "retiro": return "Retiro en el taller";
    case "cadete": return `Cadete a ${e.zona ?? "zona"}: ${e.direccion}${e.referencia ? ` (${e.referencia})` : ""}`;
    case "uber": return `Uber Moto a ${e.direccion}${e.referencia ? ` (${e.referencia})` : ""}`;
    case "correo": return `Correo a ${e.tipo}: ${e.direccion}, ${e.localidad}, ${e.provincia} (CP ${e.cp})`;
  }
}
