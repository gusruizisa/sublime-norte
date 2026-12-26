// Un diseño que el visitante sube para probarlo en el 3D (inicio o página de producto).
// Se compone sobre el área de impresión real y, si sigue al personalizador, el archivo
// pasa en memoria: la navegación es del lado del cliente, así que no hace falta guardarlo.

let pendiente: File | null = null;

/** Deja el archivo listo para que lo tome el personalizador al abrirse. */
export const pasarAlPersonalizador = (f: File) => {
  pendiente = f;
};

/** Lo toma una sola vez (si se recarga la página, ya no está). */
export function tomarDisenoPendiente(): File | null {
  const f = pendiente;
  pendiente = null;
  return f;
}

export const MENSAJE_ERROR_IMAGEN =
  "No pudimos abrir esa imagen. Si es una foto de iPhone (HEIC), compartila como JPG o sacale una captura.";

export function abrirImagen(f: File): Promise<HTMLImageElement> {
  return new Promise((ok, mal) => {
    const url = URL.createObjectURL(f);
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => {
      URL.revokeObjectURL(url);
      mal(new Error("imagen"));
    };
    img.src = url;
  });
}

/**
 * Lienzo del tamaño del área de impresión (en mm × pxMm) con la imagen centrada, sin
 * deformarla. `caja` limita el ancho útil: en la taza el diseño va en la cara visible,
 * no dando la vuelta entera.
 */
export function componerEnArea(img: HTMLImageElement, anchoMm: number, altoMm: number, pxMm: number, cajaMm = anchoMm) {
  const c = document.createElement("canvas");
  c.width = Math.round(anchoMm * pxMm);
  c.height = Math.round(altoMm * pxMm);
  const g = c.getContext("2d")!;
  const margen = 0.06;
  const cw = Math.min(cajaMm, anchoMm) * pxMm * (1 - margen * 2);
  const ch = c.height * (1 - margen * 2);
  const k = Math.min(cw / img.naturalWidth, ch / img.naturalHeight);
  const w = img.naturalWidth * k, h = img.naturalHeight * k;
  g.imageSmoothingQuality = "high";
  g.drawImage(img, (c.width - w) / 2, (c.height - h) / 2, w, h);
  return c;
}
