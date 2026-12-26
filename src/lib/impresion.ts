// Archivo de impresión para la Epson SureColor F170 (hoja A4, tinta de sublimación).
// Todo se calcula en milímetros y se convierte a píxeles a 300 dpi.

export const DPI = 300;
export const PX_POR_MM = DPI / 25.4; // 11,811
export const A4 = { ancho: 210, alto: 297 }; // mm
export const MARGEN_HOJA = 4; // mm que la impresora no toca
export const SEPARACION = 4; // mm entre diseños en la misma hoja

export const mmAPx = (mm: number) => Math.round(mm * PX_POR_MM);

export type Ubicacion = { x: number; y: number; rotado: boolean }; // mm, esquina superior izquierda en la hoja

/** Acomoda la mayor cantidad posible de diseños en una hoja A4, probando derecho y girado 90°. */
export function acomodarEnHoja(ancho: number, alto: number) {
  const util = { ancho: A4.ancho - 2 * MARGEN_HOJA, alto: A4.alto - 2 * MARGEN_HOJA };
  const probar = (w: number, h: number) => {
    const cols = Math.floor((util.ancho + SEPARACION) / (w + SEPARACION));
    const filas = Math.floor((util.alto + SEPARACION) / (h + SEPARACION));
    return { cols, filas, total: cols * filas, w, h };
  };
  const derecho = probar(ancho, alto);
  const girado = probar(alto, ancho);
  const mejor = girado.total > derecho.total ? { ...girado, rotado: true } : { ...derecho, rotado: false };
  if (mejor.total === 0) throw new Error(`El diseño de ${ancho} × ${alto} mm no entra en una hoja A4.`);
  // Centrado en la hoja
  const bloqueW = mejor.cols * mejor.w + (mejor.cols - 1) * SEPARACION;
  const bloqueH = mejor.filas * mejor.h + (mejor.filas - 1) * SEPARACION;
  const x0 = (A4.ancho - bloqueW) / 2;
  const y0 = (A4.alto - bloqueH) / 2;
  const lugares: Ubicacion[] = [];
  for (let f = 0; f < mejor.filas; f++)
    for (let c = 0; c < mejor.cols; c++)
      lugares.push({ x: x0 + c * (mejor.w + SEPARACION), y: y0 + f * (mejor.h + SEPARACION), rotado: mejor.rotado });
  return { porHoja: mejor.total, lugares };
}

/** Arma las hojas A4 a 300 dpi con el diseño espejado (así lo necesita la sublimación). */
export function armarHojas(diseno: HTMLCanvasElement, anchoMm: number, altoMm: number, cantidad: number): HTMLCanvasElement[] {
  const { porHoja, lugares } = acomodarEnHoja(anchoMm, altoMm);
  const hojas: HTMLCanvasElement[] = [];
  let restantes = cantidad;
  while (restantes > 0) {
    const hoja = document.createElement("canvas");
    hoja.width = mmAPx(A4.ancho);
    hoja.height = mmAPx(A4.alto);
    const ctx = hoja.getContext("2d")!;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, hoja.width, hoja.height);
    const enEsta = Math.min(porHoja, restantes);
    for (let i = 0; i < enEsta; i++) {
      const l = lugares[i];
      const w = mmAPx(anchoMm), h = mmAPx(altoMm);
      ctx.save();
      ctx.translate(mmAPx(l.x), mmAPx(l.y));
      if (l.rotado) {
        ctx.translate(h, 0);
        ctx.rotate(Math.PI / 2);
      }
      // Espejo horizontal
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(diseno, 0, 0, w, h);
      ctx.restore();
      // Línea de corte muy suave (gris claro: casi no transfiere color)
      ctx.strokeStyle = "#e6e6e6";
      ctx.lineWidth = 2;
      ctx.strokeRect(mmAPx(l.x), mmAPx(l.y), l.rotado ? h : w, l.rotado ? w : h);
    }
    hojas.push(hoja);
    restantes -= enEsta;
  }
  return hojas;
}

// ---------- PNG con la resolución grabada (chunk pHYs) ----------
// Sin esto, el PNG no dice a cuántos dpi está y la impresora puede cambiar el tamaño.

const TABLA_CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(bytes: Uint8Array) {
  let c = 0xffffffff;
  for (const b of bytes) c = TABLA_CRC[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

export function conDpi(png: Uint8Array, dpi = DPI): Uint8Array {
  const ppm = Math.round(dpi / 0.0254);
  const datos = new Uint8Array(4 + 9); // tipo + datos
  const v = new DataView(datos.buffer);
  datos.set([0x70, 0x48, 0x59, 0x73], 0); // "pHYs"
  v.setUint32(4, ppm);
  v.setUint32(8, ppm);
  datos[12] = 1; // unidad: metro
  const chunk = new Uint8Array(4 + datos.length + 4);
  const cv = new DataView(chunk.buffer);
  cv.setUint32(0, 9);
  chunk.set(datos, 4);
  cv.setUint32(4 + datos.length, crc32(datos));
  // Firma (8) + IHDR (4 largo + 4 tipo + 13 datos + 4 crc = 25) => insertar en 33
  const salida = new Uint8Array(png.length + chunk.length);
  salida.set(png.subarray(0, 33), 0);
  salida.set(chunk, 33);
  salida.set(png.subarray(33), 33 + chunk.length);
  return salida;
}

export async function canvasAPng300(canvas: HTMLCanvasElement): Promise<Blob> {
  const blob = await new Promise<Blob>((ok, mal) => canvas.toBlob((b) => (b ? ok(b) : mal(new Error("No se pudo generar el PNG"))), "image/png"));
  const bytes = new Uint8Array(await blob.arrayBuffer());
  return new Blob([conDpi(bytes) as BlobPart], { type: "image/png" });
}

/** SN-<pedido>-<producto>-<hoja>.png, ej.: SN-1043-taza-ceramica-11oz-1.png */
export const nombreArchivo = (pedido: string, slug: string, hoja: number) =>
  `SN-${pedido}-${slug}-${hoja}.png`.replace(/[^\w.-]/g, "");

// ---------- Calidad de la imagen ----------
export type Calidad = { dpi: number; nivel: "buena" | "aceptable" | "baja"; mensaje: string };

/** dpi efectivo de una foto según el tamaño al que se va a imprimir. */
export function calidadImagen(pxAncho: number, mmAncho: number): Calidad {
  const dpi = Math.round(pxAncho / (mmAncho / 25.4));
  if (dpi >= 200) return { dpi, nivel: "buena", mensaje: "Buena calidad para imprimir." };
  if (dpi >= 130) return { dpi, nivel: "aceptable", mensaje: "Se va a ver bien de lejos; de cerca puede notarse algo borrosa. Si podés, achicala o usá una foto más grande." };
  return { dpi, nivel: "baja", mensaje: "Resolución baja: a este tamaño va a salir pixelada. Achicala o subí la foto original (no la de WhatsApp)." };
}
