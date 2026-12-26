// Deja que Node corra el código de la web sin compilarlo: resuelve "@/..." y los
// imports sin extensión, como hace Next.js.
import { registerHooks } from "node:module";
import { existsSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";

const SRC = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "src");

registerHooks({
  resolve(pedido, contexto, siguiente) {
    let ruta = null;
    if (pedido.startsWith("@/")) ruta = path.join(SRC, pedido.slice(2));
    else if (pedido.startsWith(".") && contexto.parentURL?.startsWith("file:")) ruta = path.resolve(path.dirname(fileURLToPath(contexto.parentURL)), pedido);
    if (ruta && existsSync(`${ruta}.ts`)) return siguiente(pathToFileURL(`${ruta}.ts`).href, contexto);
    return siguiente(pedido, contexto);
  },
});
