import { test } from "node:test";
import assert from "node:assert/strict";
import { A4, acomodarEnHoja, calidadImagen, conDpi, mmAPx, nombreArchivo } from "@/lib/impresion";
import { productosPublicados } from "@/lib/productos";
import { diaDeFecha, fechaPorSlug, fechasActivas } from "@/lib/calendario";

test("una hoja A4 a 300 dpi mide 2480 × 3508 píxeles", () => {
  assert.deepEqual([mmAPx(A4.ancho), mmAPx(A4.alto)], [2480, 3508]);
});

test("en una hoja entran 12 imanes de 6 × 6 cm", () => {
  assert.equal(acomodarEnHoja(60, 60).porHoja, 12);
});

test("todos los productos entran en la hoja, sin salirse ni pisarse", () => {
  for (const p of productosPublicados()) {
    const { ancho, alto } = p.areaImpresion;
    const cajas = acomodarEnHoja(ancho, alto).lugares.map((l) => ({ x: l.x, y: l.y, w: l.rotado ? alto : ancho, h: l.rotado ? ancho : alto }));
    for (const [i, a] of cajas.entries()) {
      assert.ok(a.x >= 0 && a.y >= 0 && a.x + a.w <= A4.ancho && a.y + a.h <= A4.alto, `${p.slug} se sale de la hoja`);
      for (const b of cajas.slice(i + 1)) {
        assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, `${p.slug} se pisa`);
      }
    }
  }
});

test("un diseño más grande que la hoja da error en vez de salir cortado", () => {
  assert.throws(() => acomodarEnHoja(300, 300), /no entra en una hoja A4/);
});

test("el PNG lleva grabados los 300 dpi", () => {
  // Firma y encabezado de un PNG (33 bytes) y algo más atrás
  const png = Uint8Array.from({ length: 40 }, (_, i) => i);
  const salida = conDpi(png);
  const v = new DataView(salida.buffer);
  assert.equal(String.fromCharCode(...salida.subarray(37, 41)), "pHYs");
  assert.equal(v.getUint32(41), 11811); // píxeles por metro = 300 dpi
  assert.deepEqual([...salida.subarray(0, 33)], [...png.subarray(0, 33)]);
  assert.deepEqual([...salida.subarray(salida.length - 7)], [...png.subarray(33)]);
});

test("avisa cuando la foto no alcanza para el tamaño elegido", () => {
  assert.equal(calidadImagen(2400, 200).nivel, "buena");
  assert.equal(calidadImagen(1200, 200).nivel, "aceptable");
  assert.equal(calidadImagen(600, 200).nivel, "baja");
});

test("el nombre del archivo no puede salir de su carpeta", () => {
  assert.equal(nombreArchivo("1043", "../../x", 1).includes("/"), false);
});

const dia = (slug: string, anio: number) => {
  const d = diaDeFecha(fechaPorSlug(slug)!, anio);
  return `${d.getDate()}/${d.getMonth() + 1}`;
};

test("calcula las fechas móviles", () => {
  assert.equal(dia("pascua", 2026), "5/4");
  assert.equal(dia("pascua", 2027), "28/3");
  assert.equal(dia("dia-de-la-madre", 2026), "18/10");
  assert.equal(dia("dia-del-padre", 2026), "21/6");
});

test("la colección de Reyes se activa en diciembre del año anterior", () => {
  assert.ok(fechasActivas(new Date(2026, 11, 28)).some((f) => f.slug === "reyes" && f.faltan === 9));
  assert.equal(fechasActivas(new Date(2026, 11, 20)).some((f) => f.slug === "reyes"), false);
});
