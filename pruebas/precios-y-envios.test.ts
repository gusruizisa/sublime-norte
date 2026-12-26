import { test } from "node:test";
import assert from "node:assert/strict";
import { cotizar, TOPE_PRESUPUESTO, TRAMOS } from "@/lib/precios";
import { calcularLinea, limpiarOpciones, siguienteEstado, telefonoWhatsApp } from "@/lib/pedido";
import { productoPorSlug, productosPublicados } from "@/lib/productos";
import { costoEnvio, type Entrega } from "@/lib/envios";

test("el descuento por cantidad arranca justo en cada tramo", () => {
  for (const [cantidad, unitario] of [[1, 10000], [5, 10000], [6, 9200], [11, 9200], [12, 8800], [24, 8200], [50, 7800]]) {
    assert.equal(cotizar(10000, cantidad).unitario, unitario, `${cantidad} unidades`);
  }
});

test("avisa cuántas unidades faltan para el próximo descuento", () => {
  assert.deepEqual(cotizar(10000, 4).siguiente, { faltan: 2, descuento: 0.08 });
  assert.equal(cotizar(10000, 50).siguiente, null);
});

test("ningún producto se vende por debajo del costo, ni con el mayor descuento", () => {
  const mayor = Math.max(...TRAMOS.map((t) => t.desde));
  for (const p of productosPublicados()) assert.ok(cotizar(p.precio, mayor).unitario > p.costo, p.slug);
});

test("el servidor calcula el precio con las opciones reales e ignora las inventadas", () => {
  const l = calcularLinea("taza-ceramica-11oz", { Modelo: "Mágica (aparece con el calor)", Truco: "gratis" }, 1);
  assert.equal(l?.unitario, 11900 + 4500);
  assert.equal("Truco" in l!.opciones, false);
});

test("no acepta cantidades ni productos inválidos", () => {
  for (const n of [0, -1, 1.5, NaN, TOPE_PRESUPUESTO]) assert.equal(calcularLinea("mousepad", {}, n), null, String(n));
  assert.equal(calcularLinea("no-existe", {}, 1), null);
  assert.equal(calcularLinea("termo-aluminio-500", {}, 1), null, "un producto sin publicar no se vende");
});

test("el color de interior solo aplica a la taza de color", () => {
  const taza = productoPorSlug("taza-ceramica-11oz")!;
  assert.equal("Color de interior" in limpiarOpciones(taza, { Modelo: "Blanca", "Color de interior": "Azul" }), false);
  assert.equal(limpiarOpciones(taza, { Modelo: "Interior y asa de color", "Color de interior": "Azul" })["Color de interior"], "Azul");
});

const zonas = [{ id: 1, nombre: "Centro", precio: 2500 }];
const tarifas = [
  { region: "NOA", peso_hasta_g: 5000, precio_sucursal: 9000, precio_domicilio: 12000 },
  { region: "NOA", peso_hasta_g: 1000, precio_sucursal: 6000, precio_domicilio: 8000 },
];
const correo = (tipo: "sucursal" | "domicilio", provincia = "Salta"): Entrega => ({ metodo: "correo", tipo, provincia, localidad: "Capital", cp: "4400", direccion: "Calle 1" });

test("el correo cobra la tarifa más chica que alcanza para el peso", () => {
  assert.equal(costoEnvio(correo("sucursal"), 900, zonas, tarifas), 6000);
  assert.equal(costoEnvio(correo("domicilio"), 1001, zonas, tarifas), 12000);
});

test("si el envío no se puede calcular devuelve null, no cero", () => {
  assert.equal(costoEnvio(correo("sucursal"), 5001, zonas, tarifas), null, "demasiado peso");
  assert.equal(costoEnvio(correo("sucursal", "Narnia"), 100, zonas, tarifas), null, "provincia inexistente");
  assert.equal(costoEnvio({ metodo: "cadete", zonaId: 99, direccion: "x" }, 100, zonas, tarifas), null, "zona inexistente");
});

test("el pedido avanza en orden y no pasa de entregado", () => {
  assert.equal(siguienteEstado("pendiente_pago"), "pagado");
  assert.equal(siguienteEstado("entregado"), null);
  assert.equal(siguienteEstado("cancelado"), null);
});

test("el teléfono queda como lo pide WhatsApp, se escriba como se escriba", () => {
  for (const t of ["381 555 1234", "0381 15 555 1234", "+54 9 381 555-1234", "543815551234"]) assert.equal(telefonoWhatsApp(t), "5493815551234", t);
});
