# Sublime Norte: tienda web con personalizador en 3D

Tienda de un taller familiar de sublimación de Tucumán, Argentina. El cliente sube una foto o escribe un texto, lo ve sobre el producto en 3D y compra. El taller recibe la hoja lista para imprimir.

[![Pruebas](https://github.com/gusruizisa/sublime-norte/actions/workflows/pruebas.yml/badge.svg)](https://github.com/gusruizisa/sublime-norte/actions/workflows/pruebas.yml)
![Next.js 16](https://img.shields.io/badge/Next.js-16-14211e)
![TypeScript](https://img.shields.io/badge/TypeScript-3178c6)
![En desarrollo](https://img.shields.io/badge/estado-en%20desarrollo-e8505b)

> **In English:** Storefront for a family-run print shop, with a live 3D product customizer, server-side pricing and Mercado Pago checkout. Next.js, TypeScript, Three.js and Supabase. Work in progress.

![Personalizador con una imagen de ejemplo aplicada a una taza en 3D](docs/capturas/personalizar.png)

## El problema

Vender productos personalizados por mensaje obliga a ir y venir: qué foto, qué tamaño, cómo queda, cuánto sale, cuánto el envío. Y si la foto tiene poca calidad, se nota recién al imprimir.

## Qué hace

- **Personalizador:** foto, texto y fondo sobre el área real de impresión, con aviso si la resolución no alcanza y vista en 3D.
- **Archivo para imprimir:** arma una hoja A4 a 300 dpi, espejada, con la medida exacta de la estampa.
- **Precios por cantidad** y costo de envío por zona, peso y provincia.
- **Cobro** con Mercado Pago o transferencia, con carga del comprobante.
- **Panel del taller:** pedidos por estado, ventas y ganancia del mes. Se entra con un enlace que llega por mail.
- **Páginas por fecha** (Navidad, Reyes, San Valentín y otras) que cambian según el calendario.

<table>
  <tr>
    <td width="50%"><img src="docs/capturas/inicio.png" alt="Inicio con una taza en 3D sobre cerros ilustrados"></td>
    <td width="50%"><img src="docs/capturas/catalogo.png" alt="Catálogo con taza, remera, buzo y gorra"></td>
  </tr>
</table>

## Probarlo

Hace falta [Node.js](https://nodejs.org) 22.18 o superior.

```bash
git clone https://github.com/gusruizisa/sublime-norte.git
cd sublime-norte
npm install
npm run dev      # abre en http://localhost:3000
```

Sin claves funcionan el catálogo, el personalizador, el 3D y el carrito. Los pedidos y el panel necesitan un proyecto de Supabase; las variables están explicadas en [`.env.example`](.env.example).

## Pruebas

```bash
npm test             # 24 pruebas: precios, envíos, impresión, fechas y cobros
npm run typecheck
npm run lint
```

## Decisiones

| Decisión | Por qué |
|---|---|
| El servidor recalcula precio y envío | El navegador solo dice qué producto y cuántos. Un importe modificado no sirve de nada. |
| El aviso de pago nunca se toma como prueba | El webhook solo indica qué pago mirar: el estado y el monto se consultan a la API de Mercado Pago. |
| Seguridad por filas en la base | El navegador usa una clave pública que solo ve lo permitido. La clave secreta queda en el servidor. |
| Modelos 3D propios, hechos en Blender | Livianos y con el área de estampa ubicada donde va. El código que los genera está en `scripts/modelos/`. |

## Dónde está cada cosa

| Carpeta | Contenido |
|---|---|
| `src/lib/` | Reglas del negocio: precios, envíos, impresión, fechas y cobros |
| `src/components/personalizador/` | Editor (Konva) y escena 3D (Three.js) |
| `src/app/api/` | Pedidos, comprobantes, aviso de pago y panel |
| `pruebas/` | Pruebas de las reglas del negocio |

## Estado

- Falta probar una compra completa con credenciales de producción.
- Las imágenes del catálogo son renders: faltan las fotos reales.
- El esquema de la base no está incluido en este repositorio.
- Los costos que figuran en el código son de ejemplo.

## Créditos

Lo dirigí yo, [Gustavo Ruiz Isa](https://github.com/gusruizisa): definí el negocio, los precios, el recorrido de compra y probé cada parte. El código se escribió con asistencia de IA (Claude Code).

Se puede ver y ejecutar para evaluarlo; no es de uso libre. Ver [LICENSE](LICENSE).
